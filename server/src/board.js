// Board reads: rank for a finished score, the day's board, player search and a player's day. All of them leave out rejected runs
// (which keep their claimed rank columns) and started runs with no checkpoint yet (tier NULL). Rank order is tier, killed, tiebreak, higher first.
import { route, json } from './router.js';
import { wornBy } from './career.js';

export const COUNTED = "r.status <> 'rejected' AND r.tier IS NOT NULL";
export const BOARD_ORDER = 'r.tier DESC, r.killed DESC, r.tiebreak DESC, r.id';  // the board's row order (admin.js lists the top runs the same way)
const invalid = () => json({ error: 'invalid' }, 400);

const parseBuild = (s) => { try { return JSON.parse(s); } catch { return null; } };
// title and suit are the career's, checked against its unlocks (career.js wornBy).
const rowOf = (r, position) => ({
  position, username: r.username, ...wornBy(r), tier: r.tier, killed: !!r.killed, timeAlive: r.time_alive, clearTime: r.clear_time, build: parseBuild(r.build),
});

// 1 + the number of counted runs on the day ranking strictly higher than (tier, killed, tiebreak).
const positionOf = async (env, day, tier, killed, tiebreak) => 1 + (await env.DB.prepare(
  `SELECT COUNT(*) AS n FROM runs r WHERE r.day = ? AND ${COUNTED}
   AND (r.tier > ? OR (r.tier = ? AND (r.killed > ? OR (r.killed = ? AND r.tiebreak > ?))))`)
  .bind(day, tier, tier, killed, killed, tiebreak).first()).n;

route('GET', '/days/:day/rank', async ({ env, params, url }) => {
  const q = url.searchParams;
  // Clients must send tiebreak exactly as stored (String(x), round-trippable), not rounded, or ties compare wrong.
  const [tier, killed, tiebreak] = ['tier', 'killed', 'tiebreak'].map((k) => (q.get(k) ?? '').trim() === '' ? NaN : Number(q.get(k)));
  if (!Number.isInteger(tier) || !Number.isInteger(killed) || !Number.isFinite(tiebreak)) return invalid();
  const total = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM runs r WHERE r.day = ? AND ${COUNTED}`).bind(params.day).first()).n;
  if (total === 0) return { percentile: null, position: 1, total: 0, top: null };
  const position = Math.min(await positionOf(env, params.day, tier, killed, tiebreak), total);  // the queries can straddle a write
  const t = await env.DB.prepare(
    `SELECT a.username, r.tier, r.time_alive, r.killed FROM runs r JOIN accounts a ON a.id = r.account_id
     WHERE r.day = ? AND ${COUNTED} ORDER BY r.tier DESC, r.killed DESC, r.tiebreak DESC LIMIT 1`).bind(params.day).first();
  return {
    percentile: Math.ceil(position / total * 100), position, total,
    top: { username: t.username, tier: t.tier, timeAlive: t.time_alive, killed: !!t.killed },
  };
});

route('GET', '/days/:day/board', async ({ env, params, url }) => {
  const raw = Number(url.searchParams.get('limit'));
  const limit = url.searchParams.get('limit') === null || !Number.isFinite(raw) ? 50 : Math.min(100, Math.max(1, Math.trunc(raw)));
  const { results } = await env.DB.prepare(
    `SELECT a.username, a.clearance, a.feats, a.title, a.suit, r.tier, r.killed, r.tiebreak, r.time_alive, r.clear_time, r.build FROM runs r JOIN accounts a ON a.id = r.account_id
     WHERE r.day = ? AND ${COUNTED} ORDER BY ${BOARD_ORDER} LIMIT ?`).bind(params.day, limit).all();
  // Competition ranking, matching /rank: rows are sorted best first, so a row's position is 1 + the rows before it unless it ties the previous row.
  let pos = 0, prev = null;
  return results.map((r, i) => {
    const same = prev && prev.tier === r.tier && prev.killed === r.killed && prev.tiebreak === r.tiebreak;
    if (!same) pos = i + 1;
    prev = r;
    return rowOf(r, pos);
  });
});

route('GET', '/players', async ({ env, url }) => {
  const q = url.searchParams.get('q') ?? '';
  if (!/^[A-Za-z0-9_]{1,16}$/.test(q)) return invalid();
  const { results } = await env.DB.prepare("SELECT username FROM accounts WHERE username_lc LIKE ? ESCAPE '\\' ORDER BY username_lc LIMIT 20")
    .bind(q.toLowerCase().replace(/_/g, '\\_') + '%').all();
  return results.map((r) => r.username);
});

route('GET', '/players/:name/days/:day', async ({ env, params }) => {
  const r = await env.DB.prepare(
    `SELECT a.username, a.clearance, a.feats, a.title, a.suit, r.tier, r.killed, r.tiebreak, r.time_alive, r.clear_time, r.build FROM runs r JOIN accounts a ON a.id = r.account_id
     WHERE a.username_lc = ? AND r.day = ? AND ${COUNTED}`).bind(params.name.toLowerCase(), params.day).first();
  if (!r) return json({ error: 'not_found' }, 404);
  return rowOf(r, await positionOf(env, params.day, r.tier, r.killed, r.tiebreak));
});
