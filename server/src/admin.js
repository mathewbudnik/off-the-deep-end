// Admin routes for the nightly verifier (tools/verify-board.mjs), all behind `Authorization: Bearer ${env.ADMIN_TOKEN}` (unset: always 401).
//   GET  /admin/days/:day/top?n=50   the day's counted runs in board order, at most n (cap 200), each with its chunks as base64 in seq order:
//        [{ runId, simVersion, status, finished, tier, killed, tiebreak, timeAlive, chunks: [{ seq, data: base64 }] }]   finished = the run has a finish (else it is
//        ranked at its last checkpoint).
//   POST /admin/runs/:id/verdict {verdict: "verified" | "mismatch", detail}   verified sets verified; a mismatch sets rejected once
//        env.REPLAY_PROVEN is "true", else review, keeping detail as the reason. Rejected runs keep their status.
//   POST /admin/days/:day/close   started runs (no finish) become abandoned, ranked at their last checkpoint; the day is marked closed;
//        then the chunks of every run outside the day's top 200 are deleted (only top runs are ever replayed).
import { route, json } from './router.js';
import { COUNTED, BOARD_ORDER } from './board.js';

const TOP_CAP = 200;
const enc = new TextEncoder();

// Constant time in the token's length: every byte of the longer string is compared.
function isAdmin(request, env) {
  if (!env.ADMIN_TOKEN) return false;
  const h = request.headers.get('authorization') ?? '';
  const got = enc.encode(h.startsWith('Bearer ') ? h.slice(7) : ''), want = enc.encode(env.ADMIN_TOKEN);
  let diff = got.length ^ want.length;
  for (let i = 0; i < Math.max(got.length, want.length); i++) diff |= (got[i] ?? 0) ^ (want[i] ?? 0);
  return diff === 0;
}

function admin(handler) {
  return (ctx) => (isAdmin(ctx.request, ctx.env) ? handler(ctx) : json({ error: 'unauthorized' }, 401));
}

function base64(data) {
  const bytes = new Uint8Array(data);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

route('GET', '/admin/days/:day/top', admin(async ({ env, params, url }) => {
  const q = url.searchParams.get('n');
  const n = q === null ? 50 : Number(q);
  if (!Number.isInteger(n) || n < 1) return json({ error: 'invalid' }, 400);
  const { results } = await env.DB.prepare(
    `SELECT r.id, r.sim_version, r.status, r.finished_at, r.tier, r.killed, r.tiebreak, r.time_alive FROM runs r
     WHERE r.day = ? AND ${COUNTED} ORDER BY ${BOARD_ORDER} LIMIT ?`).bind(params.day, Math.min(n, TOP_CAP)).all();
  const out = [];
  for (const r of results) {
    const chunks = (await env.DB.prepare('SELECT seq, data FROM run_chunks WHERE run_id = ? ORDER BY seq').bind(r.id).all()).results;
    out.push({
      runId: r.id, simVersion: r.sim_version, status: r.status, finished: r.finished_at != null,
      tier: r.tier, killed: r.killed, tiebreak: r.tiebreak, timeAlive: r.time_alive, chunks: chunks.map((c) => ({ seq: c.seq, data: base64(c.data) })),
    });
  }
  return out;
}));

route('POST', '/admin/runs/:id/verdict', admin(async ({ request, env, params }) => {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'invalid' }, 400); }
  const verdict = body && body.verdict;
  if (verdict !== 'verified' && verdict !== 'mismatch') return json({ error: 'invalid' }, 400);
  const run = await env.DB.prepare('SELECT status, reason FROM runs WHERE id = ?').bind(params.id).first();
  if (!run) return json({ error: 'not_found' }, 404);
  if (run.status === 'rejected') return { status: 'rejected' };
  const status = verdict === 'verified' ? 'verified' : env.REPLAY_PROVEN === 'true' ? 'rejected' : 'review';
  const reason = verdict === 'verified' ? run.reason : String(body.detail ?? '').slice(0, 200);
  await env.DB.prepare('UPDATE runs SET status = ?, reason = ? WHERE id = ?').bind(status, reason, params.id).run();
  return { status };
}));

route('POST', '/admin/days/:day/close', admin(async ({ env, params }) => {
  const day = params.day;
  const done = await env.DB.prepare("UPDATE runs SET status = 'abandoned' WHERE day = ? AND status IN ('started', 'passed') AND finished_at IS NULL")
    .bind(day).run();
  await env.DB.prepare('INSERT OR IGNORE INTO days (day) VALUES (?)').bind(day).run();
  await env.DB.prepare('UPDATE days SET closed = 1 WHERE day = ?').bind(day).run();
  await env.DB.prepare(
    `DELETE FROM run_chunks WHERE run_id IN (SELECT id FROM runs WHERE day = ?)
     AND run_id NOT IN (SELECT r.id FROM runs r WHERE r.day = ? AND ${COUNTED} ORDER BY ${BOARD_ORDER} LIMIT ${TOP_CAP})`).bind(day, day).run();
  return { abandoned: done.meta.changes };
}));
