// Runs: POST /runs/start hands out the one daily ticket (UNIQUE(account_id, day) settles races).
// POST /runs/:id/checkpoint {seq, tier, killed, timeAlive, clearTime, build, chunk} and POST /runs/:id/finish {seq, result, chunk}:
// owner only; chunk = base64 of encodeLog for the entries since the previous seq. A checkpoint with a seen seq changes nothing;
// a finish stores its chunk once and closes the run as passed or rejected (checks.js). The run keeps its ticket's day.
import { route, json } from './router.js';
import { authed } from './accounts.js';
import { checkRun } from './checks.js';
import { boardDayKey } from '../../src/clock.js';
import { decodeLog } from '../../src/runlog.js';
import { rankOf, rankOfResult } from '../../src/rank.js';

route('POST', '/runs/start', async ({ request, env, now }) => {
  if (!env.SIM_VERSION) return json({ error: 'unavailable' }, 503);  // unset until the promote workflow runs
  const acc = await authed(request, env);
  if (!acc) return json({ error: 'unauthorized' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'invalid' }, 400); }
  const simVersion = body && body.simVersion;
  if (typeof simVersion !== 'string') return json({ error: 'invalid' }, 400);

  const day = boardDayKey(now);
  await env.DB.prepare('INSERT OR IGNORE INTO days (day, sim_version) VALUES (?, ?)').bind(day, env.SIM_VERSION).run();
  const row = await env.DB.prepare('SELECT sim_version FROM days WHERE day = ?').bind(day).first();
  if (row.sim_version !== simVersion) return json({ reload: true }, 409);

  const runId = crypto.randomUUID();
  try {
    await env.DB.prepare("INSERT INTO runs (id, account_id, day, sim_version, ticket_at, status) VALUES (?, ?, ?, ?, ?, 'started')")
      .bind(runId, acc.id, day, row.sim_version, now.getTime()).run();
  } catch (e) {
    if (String(e && e.message).includes('UNIQUE constraint failed: runs.account_id')) return json({ practice: true }, 409);
    throw e;
  }
  return json({ runId, day }, 201);
});

const num = (v) => typeof v === 'number' && Number.isFinite(v);
const tierOk = (v) => Number.isInteger(v) && v >= 1;

// The chunk's bytes, or null if it is not base64 of a run log whose steps are quantized as the recorder does (dt to 1/4096 s, stick to 1/64).
function chunkBytes(chunk) {
  if (typeof chunk !== 'string') return null;
  let bytes, log;
  try {
    bytes = Uint8Array.from(atob(chunk), (c) => c.charCodeAt(0));
    log = decodeLog(bytes);
  } catch { return null; }
  if (!log || !Array.isArray(log.entries)) return null;
  for (const e of log.entries) {
    if (!Array.isArray(e)) return null;
    if (e[0] !== 's') continue;
    if (!num(e[1]) || !Number.isInteger(e[1] * 4096)) return null;
    if (e[2] === null && e.length === 3) continue;
    if (!num(e[2]) || !num(e[3]) || !Number.isInteger(e[2] * 64) || !Number.isInteger(e[3] * 64)) return null;
  }
  return bytes;
}

// The finish result, if it has the fields the checks and rank read (src/game.js finish() shape).
function resultOk(r) {
  const s = r && r.stats;
  return !!s && typeof s === 'object' && tierOk(r.tierReached) && num(s.time) && s.time >= 0 && Number.isInteger(s.kills)
    && s.levels && typeof s.levels === 'object' && !Array.isArray(s.levels)
    && Array.isArray(r.build) && r.build.every((id) => typeof id === 'string') && Array.isArray(r.path)
    && (r.clearTime == null || num(r.clearTime)) && (r.endless == null || tierOk(r.endless.tier));
}

// Shared by both routes: auth, the body, the owner's open run, and the decoded chunk. Returns { error: Response } or { run, body, bytes }.
async function openRun({ request, env, params }) {
  const acc = await authed(request, env);
  if (!acc) return { error: json({ error: 'unauthorized' }, 401) };
  let body;
  try { body = await request.json(); } catch { return { error: json({ error: 'invalid' }, 400) }; }
  const run = await env.DB.prepare('SELECT r.*, d.sim_version AS day_version FROM runs r LEFT JOIN days d ON d.day = r.day WHERE r.id = ?')
    .bind(params.id).first();
  if (!run) return { error: json({ error: 'not_found' }, 404) };
  if (run.account_id !== acc.id) return { error: json({ error: 'forbidden' }, 403) };
  if (run.status !== 'started') return { error: json({ error: 'closed' }, 409) };
  const bytes = body && Number.isInteger(body.seq) && body.seq >= 0 ? chunkBytes(body.chunk) : null;
  if (!bytes) return { error: json({ error: 'invalid' }, 400) };
  return { run, body, bytes };
}

const storeChunk = (env, runId, seq, bytes) =>
  env.DB.prepare('INSERT OR IGNORE INTO run_chunks (run_id, seq, data) VALUES (?, ?, ?)').bind(runId, seq, bytes).run();

route('POST', '/runs/:id/checkpoint', async (ctx) => {
  const o = await openRun(ctx);
  if (o.error) return o.error;
  const { run, body, bytes } = o, { env } = ctx;
  const { tier, killed, timeAlive, clearTime, build } = body;
  if (!tierOk(tier) || typeof killed !== 'boolean' || !num(timeAlive) || !(clearTime == null || num(clearTime))
    || build == null || typeof build !== 'object') return json({ error: 'invalid' }, 400);
  const put = await storeChunk(env, run.id, body.seq, bytes);
  if (put.meta.changes === 0) return { ok: true };  // a repeated seq: already stored
  const [t, k, tb] = rankOf({ tier, killed, timeAlive, clearTime });
  await env.DB.prepare("UPDATE runs SET tier = ?, killed = ?, tiebreak = ?, time_alive = ?, clear_time = ?, build = ? WHERE id = ? AND status = 'started'")
    .bind(t, k, tb, timeAlive, clearTime ?? null, JSON.stringify(build), run.id).run();
  return { ok: true };
});

route('POST', '/runs/:id/finish', async (ctx) => {
  const o = await openRun(ctx);
  if (o.error) return o.error;
  const { run, body, bytes } = o, { env, now } = ctx, result = body.result;
  if (!resultOk(result)) return json({ error: 'invalid' }, 400);
  await storeChunk(env, run.id, body.seq, bytes);  // a repeated seq keeps the first chunk; the finish still closes the run
  const verdict = checkRun({ ...run, result }, now);
  const status = verdict.ok ? 'passed' : 'rejected';
  const [t, k, tb] = rankOfResult(result);
  const done = await env.DB.prepare("UPDATE runs SET status = ?, reason = ?, finished_at = ?, tier = ?, killed = ?, tiebreak = ?, time_alive = ?, clear_time = ?, kills = ?, build = ? WHERE id = ? AND status = 'started'")
    .bind(status, verdict.reason ?? null, now.getTime(), t, k, tb, result.stats.time, result.clearTime ?? null, result.stats.kills, JSON.stringify(result.stats.levels), run.id).run();
  if (done.meta.changes === 0) return json({ error: 'closed' }, 409);  // a concurrent finish won
  return verdict.ok ? { status } : { status, reason: verdict.reason };
});
