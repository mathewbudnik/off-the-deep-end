// Runs: POST /runs/start hands out the one daily ticket (UNIQUE(account_id, day) settles races). env.SIM_VERSION is authoritative: a client on
// another version gets reload, and the day row follows the Worker (a ticket between ET midnight and the rollover deploy pinned the day to
// yesterday's sim; the deploy moves it on). Each run records its own sim_version, which the verifier replays it on.
// POST /runs/:id/checkpoint {seq, tier, killed, timeAlive, clearTime, build, chunk} and POST /runs/:id/finish {seq, result, chunk}:
// owner only; chunk = base64 of encodeLog for the entries since the previous seq. A seen seq with the same bytes changes nothing,
// with other bytes it is a 409 conflict. A checkpoint that fails the time checks rejects the run; a finish stores its chunk once and
// closes the run as passed or rejected (checks.js), and a retried finish gets the stored verdict. The run keeps its ticket's day.
import { route, json } from './router.js';
import { authed } from './accounts.js';
import { checkRun, timeCheck } from './checks.js';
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
  if (simVersion !== env.SIM_VERSION) return json({ reload: true }, 409);
  await env.DB.prepare('INSERT OR IGNORE INTO days (day, sim_version) VALUES (?, ?)').bind(day, env.SIM_VERSION).run();
  await env.DB.prepare('UPDATE days SET sim_version = ? WHERE day = ? AND sim_version != ?').bind(env.SIM_VERSION, day, env.SIM_VERSION).run();

  const runId = crypto.randomUUID();
  try {
    await env.DB.prepare("INSERT INTO runs (id, account_id, day, sim_version, ticket_at, status) VALUES (?, ?, ?, ?, ?, 'started')")
      .bind(runId, acc.id, day, env.SIM_VERSION, now.getTime()).run();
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

const verdictOf = (status, reason) => (reason ? { status, reason } : { status });

// Shared by both routes: auth, the body, the owner's open run, and the decoded chunk. Returns { error: Response } or { run, body, bytes }.
// For a finish (retry = true), a run already passed or rejected answers with its stored verdict.
async function openRun({ request, env, params }, retry = false) {
  const acc = await authed(request, env);
  if (!acc) return { error: json({ error: 'unauthorized' }, 401) };
  let body;
  try { body = await request.json(); } catch { return { error: json({ error: 'invalid' }, 400) }; }
  const run = await env.DB.prepare('SELECT * FROM runs WHERE id = ?')
    .bind(params.id).first();
  if (!run) return { error: json({ error: 'not_found' }, 404) };
  if (run.account_id !== acc.id) return { error: json({ error: 'forbidden' }, 403) };
  if (retry && (run.status === 'passed' || run.status === 'rejected')) return { error: json(verdictOf(run.status, run.reason)) };
  if (run.status !== 'started') return { error: json({ error: 'closed' }, 409) };
  const bytes = body && Number.isInteger(body.seq) && body.seq >= 0 ? chunkBytes(body.chunk) : null;
  if (!bytes) return { error: json({ error: 'invalid' }, 400) };
  return { run, body, bytes };
}

// Stores the chunk unless its seq is taken: 'new', 'same' (the stored bytes match) or 'conflict'.
async function storeChunk(env, runId, seq, bytes) {
  const put = await env.DB.prepare('INSERT OR IGNORE INTO run_chunks (run_id, seq, data) VALUES (?, ?, ?)').bind(runId, seq, bytes).run();
  if (put.meta.changes) return 'new';
  const had = new Uint8Array(await env.DB.prepare('SELECT data FROM run_chunks WHERE run_id = ? AND seq = ?').bind(runId, seq).first('data'));
  return had.length === bytes.length && had.every((b, i) => b === bytes[i]) ? 'same' : 'conflict';
}
const conflict = () => json({ error: 'conflict' }, 409);

route('POST', '/runs/:id/checkpoint', async (ctx) => {
  const o = await openRun(ctx);
  if (o.error) return o.error;
  const { run, body, bytes } = o, { env, now } = ctx;
  const { tier, killed, timeAlive, clearTime, build } = body;
  if (!tierOk(tier) || typeof killed !== 'boolean' || !num(timeAlive) || !(clearTime == null || num(clearTime))
    || build == null || typeof build !== 'object' || (killed && tier === 6 && clearTime == null)) return json({ error: 'invalid' }, 400);
  const put = await storeChunk(env, run.id, body.seq, bytes);
  if (put === 'conflict') return conflict();
  if (put === 'same') return { ok: true };  // a repeated seq: already stored
  const [t, k, tb] = rankOf({ tier, killed, timeAlive, clearTime });
  const reason = timeCheck(run, tier, timeAlive, now);
  await env.DB.prepare("UPDATE runs SET tier = ?, killed = ?, tiebreak = ?, time_alive = ?, clear_time = ?, build = ?, status = ?, reason = ? WHERE id = ? AND status = 'started'")
    .bind(t, k, tb, timeAlive, clearTime ?? null, JSON.stringify(build), reason ? 'rejected' : 'started', reason, run.id).run();
  return reason ? { status: 'rejected', reason } : { ok: true };
});

route('POST', '/runs/:id/finish', async (ctx) => {
  const o = await openRun(ctx, true);
  if (o.error) return o.error;
  const { run, body, bytes } = o, { env, now } = ctx, result = body.result;
  if (!resultOk(result) || (result.cleared === true && result.clearTime == null)) return json({ error: 'invalid' }, 400);
  if (await storeChunk(env, run.id, body.seq, bytes) === 'conflict') return conflict();  // the same bytes again: the finish still closes the run
  const verdict = checkRun({ ...run, result }, now);
  const status = verdict.ok ? 'passed' : 'rejected';
  const [t, k, tb] = rankOfResult(result);
  const done = await env.DB.prepare("UPDATE runs SET status = ?, reason = ?, finished_at = ?, tier = ?, killed = ?, tiebreak = ?, time_alive = ?, clear_time = ?, kills = ?, build = ? WHERE id = ? AND status = 'started'")
    .bind(status, verdict.reason ?? null, now.getTime(), t, k, tb, result.stats.time, result.clearTime ?? null, result.stats.kills, JSON.stringify(result.stats.levels), run.id).run();
  if (done.meta.changes === 0) return json({ error: 'closed' }, 409);  // a concurrent finish won
  return verdictOf(status, verdict.reason);
});
