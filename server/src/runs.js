// Runs: POST /runs/start {simVersion, day} hands out the one daily ticket (UNIQUE(account_id, day) settles races). env.SIM_VERSION is authoritative: a client on
// another version gets reload, and the day row follows the Worker (a ticket between ET midnight and the rollover deploy pinned the day to
// yesterday's sim; the deploy moves it on). A client whose day (its board key) is not the server's day also gets reload, before anything
// is written, so a page left open over midnight never spends the new day's ticket on yesterday's seed. Each run records its own
// sim_version, which the verifier replays it on.
// POST /runs/:id/checkpoint {seq, tier, killed, timeAlive, clearTime, build, score?, kills?, bestChain?, chunk} and POST /runs/:id/finish {seq, result, chunk}:
// owner only; chunk = base64 of encodeLog for the entries since the previous seq. A seen seq with the same bytes changes nothing,
// with other bytes it is a 409 conflict. A checkpoint that fails the time checks rejects the run; a finish stores its chunk once and
// closes the run as passed or rejected (checks.js), and a retried finish gets the stored verdict. The run keeps its ticket's day.
// Chunks are stored gzipped (chunks.js); one over MAX_CHUNK_BYTES compressed, or a seq past MAX_SEQS, is 413 too_large (a run that hits
// the cap ranks at its last checkpoint). The chunk insert and the run update commit together (env.DB.batch).
// A checkpoint's build is { augmentId: level 1-3 }, at most MAX_BUILD entries, as the finish's stats.levels.
import { route, json } from './router.js';
import { authed } from './accounts.js';
import { checkRun, timeCheck } from './checks.js';
import { gzip, gunzip } from './chunks.js';
import { getAugment } from '../../src/augments.js';
import { boardDayKey } from '../../src/clock.js';
import { decodeLog } from '../../src/runlog.js';
import { rankOf, rankOfResult } from '../../src/rank.js';
import { awardRun } from './career.js';

// The per-network cap (Mathew 2026-11-11): one phone in several browsers (or incognito tabs) is several accounts, and a website can't tell
// they're one device. So at most NET_CAP accounts get a ranked ticket from one network a day; past that, the run is practice. The network
// is cf-connecting-ip (an IPv6 address by its /64, which one home or phone holds), stored only as sha256(IP_SALT|day|network), so it can't
// be read back or linked across days. Without the IP_SALT secret, or an address, there is no cap. Shared wifi can hit it; that's accepted.
export const NET_CAP = 3;
export async function netKey(salt, day, ip) {
  let net = ip.trim().toLowerCase();
  if (net.includes(':')) { // IPv6: expand '::', keep the first four groups
    const [head, tail = ''] = net.split('::');
    const h = head ? head.split(':') : [], t = tail ? tail.split(':') : [];
    const groups = net.includes('::') ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t] : h;
    net = groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':') + '::/64';
  }
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}|${day}|${net}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

route('POST', '/runs/start', async ({ request, env, now }) => {
  if (!env.SIM_VERSION) return json({ error: 'unavailable' }, 503);  // unset until the promote workflow runs
  const acc = await authed(request, env);
  if (!acc) return json({ error: 'unauthorized' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'invalid' }, 400); }
  const simVersion = body && body.simVersion;
  if (typeof simVersion !== 'string') return json({ error: 'invalid' }, 400);

  const day = boardDayKey(now);
  if (simVersion !== env.SIM_VERSION || body.day !== day) return json({ reload: true }, 409);
  await env.DB.prepare('INSERT OR IGNORE INTO days (day, sim_version) VALUES (?, ?)').bind(day, env.SIM_VERSION).run();
  await env.DB.prepare('UPDATE days SET sim_version = ? WHERE day = ? AND sim_version != ?').bind(env.SIM_VERSION, day, env.SIM_VERSION).run();

  const ip = request.headers.get('cf-connecting-ip');
  const net = env.IP_SALT && ip ? await netKey(env.IP_SALT, day, ip) : null;
  if (net) {
    const mine = await env.DB.prepare('SELECT 1 FROM runs WHERE account_id = ? AND day = ?').bind(acc.id, day).first();
    const used = await env.DB.prepare('SELECT COUNT(*) AS n FROM runs WHERE day = ? AND net = ?').bind(day, net).first();
    if (!mine && used.n >= NET_CAP) return json({ practice: true }, 409);
  }
  const runId = crypto.randomUUID();
  try {
    await env.DB.prepare("INSERT INTO runs (id, account_id, day, sim_version, ticket_at, status, net) VALUES (?, ?, ?, ?, ?, 'started', ?)")
      .bind(runId, acc.id, day, env.SIM_VERSION, now.getTime(), net).run();
  } catch (e) {
    if (String(e && e.message).includes('UNIQUE constraint failed: runs.account_id')) return json({ practice: true }, 409);
    throw e;
  }
  return json({ runId, day }, 201);
});

const num = (v) => typeof v === 'number' && Number.isFinite(v);
const tierOk = (v) => Number.isInteger(v) && v >= 1;
// The run's score (src/score.js): a whole number, or absent from a client on a sim from before it. The verifier's replay checks it.
const scoreOk = (v) => v == null || (Number.isInteger(v) && v >= 0);
export const MAX_CHUNK_BYTES = 256 * 1024, MAX_SEQS = 400, MAX_BUILD = 64;
const tooLarge = () => json({ error: 'too_large' }, 413);
const buildOk = (b) => !!b && typeof b === 'object' && !Array.isArray(b) && Object.keys(b).length <= MAX_BUILD
  && Object.entries(b).every(([id, lvl]) => getAugment(id) && Number.isInteger(lvl) && lvl >= 1 && lvl <= 3);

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
    && (r.clearTime == null || num(r.clearTime)) && (r.endless == null || tierOk(r.endless.tier)) && scoreOk(r.score?.total) && scoreOk(r.score?.bestChain);
}

const verdictOf = (status, reason) => (reason ? { status, reason } : { status });

// Shared by both routes: auth, the body, the owner's open run, and the decoded chunk. Returns { error: Response } or { run, body, bytes, packed }
// (packed = the gzipped bytes as stored).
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
  if (body.seq >= MAX_SEQS) return { error: tooLarge() };
  const packed = await gzip(bytes);
  if (packed.length > MAX_CHUNK_BYTES) return { error: tooLarge() };
  return { run, body, bytes, packed };
}

// The chunk already stored at this seq: null (none), 'same' (its bytes match) or 'conflict'.
async function storedChunk(env, runId, seq, bytes) {
  const data = await env.DB.prepare('SELECT data FROM run_chunks WHERE run_id = ? AND seq = ?').bind(runId, seq).first('data');
  if (data == null) return null;
  const had = await gunzip(data);
  return had.length === bytes.length && had.every((b, i) => b === bytes[i]) ? 'same' : 'conflict';
}
// Inserts the chunk and runs `update` in one batch: the update's result, or null when a concurrent post took the seq first (nothing written).
async function storeWith(env, o, update) {
  try {
    const [, done] = await env.DB.batch([
      env.DB.prepare('INSERT INTO run_chunks (run_id, seq, data) VALUES (?, ?, ?)').bind(o.run.id, o.body.seq, o.packed), update]);
    return done;
  } catch (e) {
    if (String(e && e.message).includes('UNIQUE constraint failed: run_chunks')) return null;
    throw e;
  }
}
const conflict = () => json({ error: 'conflict' }, 409);

route('POST', '/runs/:id/checkpoint', async (ctx) => {
  const o = await openRun(ctx);
  if (o.error) return o.error;
  const { run, body, bytes } = o, { env, now } = ctx;
  const { tier, killed, timeAlive, clearTime, build, score, kills, bestChain } = body;
  if (!tierOk(tier) || typeof killed !== 'boolean' || !num(timeAlive) || !(clearTime == null || num(clearTime))
    || !buildOk(build) || !scoreOk(score) || !scoreOk(kills) || !scoreOk(bestChain) || (killed && tier === 6 && clearTime == null)) return json({ error: 'invalid' }, 400);
  const had = await storedChunk(env, run.id, body.seq, bytes);
  if (had === 'conflict') return conflict();
  if (had === 'same') return { ok: true };  // a repeated seq: already stored
  const [t, k, tb] = rankOf({ tier, killed, timeAlive, clearTime });
  const reason = timeCheck(run, tier, timeAlive, now);
  const update = env.DB.prepare("UPDATE runs SET score = ?, kills = ?, best_chain = ?, tier = ?, killed = ?, tiebreak = ?, time_alive = ?, clear_time = ?, build = ?, status = ?, reason = ? WHERE id = ? AND status = 'started'")
    .bind(score ?? null, kills ?? null, bestChain ?? null, t, k, tb, timeAlive, clearTime ?? null, JSON.stringify(build), reason ? 'rejected' : 'started', reason, run.id);
  if (!await storeWith(env, o, update)) return await storedChunk(env, run.id, body.seq, bytes) === 'same' ? { ok: true } : conflict();
  return reason ? { status: 'rejected', reason } : { ok: true };
});

route('POST', '/runs/:id/finish', async (ctx) => {
  const o = await openRun(ctx, true);
  if (o.error) return o.error;
  const { run, body, bytes } = o, { env, now } = ctx, result = body.result;
  if (!resultOk(result) || (result.cleared === true && result.clearTime == null)) return json({ error: 'invalid' }, 400);
  const had = await storedChunk(env, run.id, body.seq, bytes);
  if (had === 'conflict') return conflict();  // the same bytes again: the finish still closes the run
  const verdict = checkRun({ ...run, result }, now);
  const status = verdict.ok ? 'passed' : 'rejected';
  const [t, k, tb] = rankOfResult(result);
  const update = env.DB.prepare("UPDATE runs SET status = ?, reason = ?, finished_at = ?, score = ?, best_chain = ?, tier = ?, killed = ?, tiebreak = ?, time_alive = ?, clear_time = ?, kills = ?, build = ? WHERE id = ? AND status = 'started'")
    .bind(status, verdict.reason ?? null, now.getTime(), result.score?.total ?? null, result.score?.bestChain ?? null, t, k, tb, result.stats.time, result.clearTime ?? null, result.stats.kills, JSON.stringify(result.stats.levels), run.id);
  const done = had === 'same' ? await update.run() : await storeWith(env, o, update);
  if (!done) return await storedChunk(env, run.id, body.seq, bytes) === 'same' ? json({ error: 'closed' }, 409) : conflict();  // a concurrent post took the seq
  if (done.meta.changes === 0) return json({ error: 'closed' }, 409);  // a concurrent finish won
  if (verdict.ok) await awardRun(env, run, result);  // the career: Clearance and feats for a passed run (career.js)
  return verdictOf(status, verdict.reason);
});
