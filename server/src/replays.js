// Replays (viral loop V3, docs/2026-11-15-viral-loop-design.md): GET /runs/:id/replay is public, so a shared link plays the run.
//   -> { runId, day, username, simVersion, status, finished, tier, killed, timeAlive, clearTime, chunks: [base64 of the gzipped run-log chunk] }
// Only a run that counts (passed, verified or abandoned at a checkpoint; never rejected) and still has its chunks (admin.js keeps them
// REPLAY_DAYS) answers; anything else is 404. The client gunzips and decodes the chunks (runlog.js decodeLog) and joins their entries.
// Whether today's run may be watched yet is the client's call (after the viewer's own dive): spoilers are not security, the board is public.
import { route, json } from './router.js';

function base64(data) {
  const bytes = new Uint8Array(data);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

route('GET', '/runs/:id/replay', async ({ env, params }) => {
  const r = await env.DB.prepare(
    `SELECT r.id, r.day, r.sim_version, r.status, r.finished_at, r.tier, r.killed, r.time_alive, r.clear_time, a.username
     FROM runs r JOIN accounts a ON a.id = r.account_id WHERE r.id = ? AND r.status IN ('passed', 'verified', 'abandoned')`).bind(params.id).first();
  if (!r) return json({ error: 'not_found' }, 404);
  const { results } = await env.DB.prepare('SELECT seq, data FROM run_chunks WHERE run_id = ? ORDER BY seq').bind(r.id).all();
  if (!results.length || !results.every((c, i) => c.seq === i)) return json({ error: 'not_found' }, 404);
  return {
    runId: r.id, day: r.day, username: r.username, simVersion: r.sim_version, status: r.status, finished: r.finished_at != null,
    tier: r.tier, killed: !!r.killed, timeAlive: r.time_alive, clearTime: r.clear_time, chunks: results.map((c) => base64(c.data)),
  };
});
