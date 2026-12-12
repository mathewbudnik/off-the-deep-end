// Board reads: rank for a finished score, the day's board, player search and a player's day. All of them leave out rejected runs
// (which keep their claimed rank columns) and started runs with no checkpoint yet (tier NULL). Rank order is score, then tier, killed, tiebreak,
// higher first (Mathew 2026-11-16: rank by score, docs/2026-11-16-score-and-board-design.md §3.3); a run from before the score (NULL) sorts
// under every scored run, by its depth rank.
import { route, json } from './router.js';
import { wornBy } from './career.js';

export const COUNTED = "r.status <> 'rejected' AND r.tier IS NOT NULL";
export const SCORE = 'COALESCE(r.score, -1)';
export const BOARD_ORDER = `${SCORE} DESC, r.tier DESC, r.killed DESC, r.tiebreak DESC, r.id`;  // the board's row order (admin.js lists the top runs the same way)
const invalid = () => json({ error: 'invalid' }, 400);

const parseBuild = (s) => { try { return JSON.parse(s); } catch { return null; } };
// title and suit are the career's, checked against its unlocks (career.js wornBy).
const rowOf = (r, position) => ({
  position, ...(r.id ? { runId: r.id } : {}), username: r.username, ...wornBy(r), score: r.score ?? null, kills: r.kills ?? null, bestChain: r.best_chain ?? null, tier: r.tier, killed: !!r.killed, timeAlive: r.time_alive, clearTime: r.clear_time, build: parseBuild(r.build),
});

// Strictly above (score, tier, killed, tiebreak) in BOARD_ORDER, as SQL and its binds (score null = a run from before the score).
export const ABOVE = `(${SCORE} > ? OR (${SCORE} = ? AND (r.tier > ? OR (r.tier = ? AND (r.killed > ? OR (r.killed = ? AND r.tiebreak > ?))))))`;
export const aboveBinds = (score, tier, killed, tiebreak) => { const sc = score ?? -1; return [sc, sc, tier, tier, killed, killed, tiebreak]; };
// 1 + the number of counted runs on the day ranking strictly higher.
const positionOf = async (env, day, score, tier, killed, tiebreak) => 1 + (await env.DB.prepare(
  `SELECT COUNT(*) AS n FROM runs r WHERE r.day = ? AND ${COUNTED} AND ${ABOVE}`)
  .bind(day, ...aboveBinds(score, tier, killed, tiebreak)).first()).n;

// The percentile's histogram (score design §3.3): today's scores in HIST_BINS equal bins from 0 to the day's best, and the bin a score
// falls in. Runs from before the score are left out.
export const HIST_BINS = 12;
export function histogram(scores, mine) {
  const max = Math.max(1, ...scores, mine ?? 0);
  const bin = (v) => Math.min(HIST_BINS - 1, Math.floor((v / max) * HIST_BINS));
  const bins = Array(HIST_BINS).fill(0);
  for (const v of scores) bins[bin(v)]++;
  return { bins, max, mine: mine == null ? null : bin(mine) };
}

route('GET', '/days/:day/rank', async ({ env, params, url }) => {
  const q = url.searchParams;
  // Clients must send tiebreak exactly as stored (String(x), round-trippable), not rounded, or ties compare wrong.
  const [tier, killed, tiebreak] = ['tier', 'killed', 'tiebreak'].map((k) => (q.get(k) ?? '').trim() === '' ? NaN : Number(q.get(k)));
  const score = (q.get('score') ?? '').trim() === '' ? null : Number(q.get('score'));  // optional: a client from before the score sends none
  if (!Number.isInteger(tier) || !Number.isInteger(killed) || !Number.isFinite(tiebreak) || (score != null && !(Number.isInteger(score) && score >= 0))) return invalid();
  const total = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM runs r WHERE r.day = ? AND ${COUNTED}`).bind(params.day).first()).n;
  if (total === 0) return { percentile: null, position: 1, total: 0, top: null, histogram: null, rival: null };
  const position = Math.min(await positionOf(env, params.day, score, tier, killed, tiebreak), total);  // the queries can straddle a write
  const t = await env.DB.prepare(
    `SELECT a.username, r.score, r.tier, r.time_alive, r.killed FROM runs r JOIN accounts a ON a.id = r.account_id
     WHERE r.day = ? AND ${COUNTED} ORDER BY ${BOARD_ORDER} LIMIT 1`).bind(params.day).first();
  // The rival (score design §3.3): the lowest-ranked run still above you, and how far ahead it is. None when you are first.
  const rv = await env.DB.prepare(
    `SELECT a.username, r.score FROM runs r JOIN accounts a ON a.id = r.account_id WHERE r.day = ? AND ${COUNTED} AND ${ABOVE}
     ORDER BY ${SCORE} ASC, r.tier ASC, r.killed ASC, r.tiebreak ASC, r.id DESC LIMIT 1`).bind(params.day, ...aboveBinds(score, tier, killed, tiebreak)).first();
  const { results: scored } = await env.DB.prepare(`SELECT r.score FROM runs r WHERE r.day = ? AND ${COUNTED} AND r.score IS NOT NULL`).bind(params.day).all();
  return {
    percentile: Math.ceil(position / total * 100), position, total,
    top: { username: t.username, score: t.score ?? null, tier: t.tier, timeAlive: t.time_alive, killed: !!t.killed },
    histogram: scored.length ? histogram(scored.map((r) => r.score), score) : null,
    rival: rv ? { username: rv.username, score: rv.score ?? null, ahead: rv.score != null && score != null ? rv.score - score : null } : null,
  };
});

// The stat tabs (score design §3.3, S4; Spelunky 2 and Trackmania keep one board per stat): ?by= orders the day's runs by one stat.
// Each row keeps its score; its position is its place on that stat (ties share it). A run without the stat (from before it) is left off.
export const STATS = {
  score: { where: '', order: BOARD_ORDER, value: null },
  chain: { where: 'AND r.best_chain IS NOT NULL', order: `r.best_chain DESC, ${BOARD_ORDER}`, value: (r) => r.best_chain },
  kills: { where: 'AND r.kills IS NOT NULL', order: `r.kills DESC, ${BOARD_ORDER}`, value: (r) => r.kills },
  clear: { where: 'AND r.killed = 1 AND r.clear_time IS NOT NULL', order: 'r.clear_time ASC, r.id', value: (r) => r.clear_time },
  deep: { where: '', order: 'r.tier DESC, r.killed DESC, r.tiebreak DESC, r.id', value: (r) => `${r.tier}|${r.killed}|${r.tiebreak}` },
};

route('GET', '/days/:day/board', async ({ env, params, url }) => {
  const raw = Number(url.searchParams.get('limit'));
  const limit = url.searchParams.get('limit') === null || !Number.isFinite(raw) ? 50 : Math.min(100, Math.max(1, Math.trunc(raw)));
  const by = url.searchParams.get('by') ?? 'score';
  if (!Object.hasOwn(STATS, by)) return invalid();
  const stat = STATS[by];
  const { results } = await env.DB.prepare(
    `SELECT r.id, a.username, a.clearance, a.feats, a.title, a.suit, r.score, r.kills, r.best_chain, r.tier, r.killed, r.tiebreak, r.time_alive, r.clear_time, r.build FROM runs r JOIN accounts a ON a.id = r.account_id
     WHERE r.day = ? AND ${COUNTED} ${stat.where} ORDER BY ${stat.order} LIMIT ?`).bind(params.day, limit).all();
  return numbered(results, undefined, stat.value);
});

// Competition ranking, matching /rank: rows are sorted best first, so a row's position is 1 + the rows before it unless it ties the previous row.
// value(r): rank by that one stat instead (the stat tabs), so equal values share a place.
export function numbered(results, extra = () => ({}), value = null) { // (labs.js ranks a lab's rows the same way)
  let pos = 0, prev = null;
  return results.map((r, i) => {
    const same = prev && (value ? value(prev) === value(r)
      : (prev.score ?? null) === (r.score ?? null) && prev.tier === r.tier && prev.killed === r.killed && prev.tiebreak === r.tiebreak);
    if (!same) pos = i + 1;
    prev = r;
    return { ...rowOf(r, pos), ...extra(r) };
  });
}

// All time (docs/2026-11-10-board-views-design.md): each account's best counted run over every day of the season, as `r`, so COUNTED and
// BOARD_ORDER apply. The season (Mathew 2026-11-22: runs from different versions all competing felt messy) starts on env.SEASON_START,
// an ET board day: older runs stay in the database but leave the all-time board. Move it forward when a balance update ships.
export const BEST = `WITH ranked AS (SELECT r.*, ROW_NUMBER() OVER (PARTITION BY r.account_id ORDER BY ${BOARD_ORDER}) AS nth FROM runs r WHERE ${COUNTED} AND r.day >= ?),
  best AS (SELECT * FROM ranked WHERE nth = 1)`;
export const seasonStart = (env) => (/^\d{4}-\d{2}-\d{2}$/.test(env.SEASON_START ?? '') ? env.SEASON_START : '0000-00-00');
const BEST_ROW = 'a.username, a.clearance, a.feats, a.title, a.suit, r.day, r.score, r.tier, r.killed, r.tiebreak, r.time_alive, r.clear_time, r.build';
const withDay = (r) => ({ day: r.day });
export const SEASON_CACHE_MS = 60_000;
const seasonCache = new WeakMap(); // database -> Map("seasonStart:limit" -> { at, rows })

route('GET', '/board/all-time', async ({ env, url }) => {
  const raw = Number(url.searchParams.get('limit'));
  const limit = url.searchParams.get('limit') === null || !Number.isFinite(raw) ? 50 : Math.min(100, Math.max(1, Math.trunc(raw)));
  // Held for a minute per isolate (launch costs, 2026-11-23): this view ranks every run of the season, so at 1,000 players a day each
  // uncached view reads about 30,000 rows. A minute-old season board is fine; today's board and a player's own rank are never cached.
  const cache = seasonCache.get(env.DB) ?? seasonCache.set(env.DB, new Map()).get(env.DB), key = `${seasonStart(env)}:${limit}`, hit = cache.get(key);
  if (hit && Date.now() - hit.at < SEASON_CACHE_MS) return hit.rows;
  const { results } = await env.DB.prepare(
    `${BEST} SELECT ${BEST_ROW} FROM best r JOIN accounts a ON a.id = r.account_id ORDER BY ${BOARD_ORDER} LIMIT ?`).bind(seasonStart(env), limit).all();
  const rows = numbered(results, withDay);
  cache.set(key, { at: Date.now(), rows });
  return rows;
});

route('GET', '/players/:name/best', async ({ env, params }) => {
  const r = await env.DB.prepare(
    `${BEST} SELECT ${BEST_ROW} FROM best r JOIN accounts a ON a.id = r.account_id WHERE a.username_lc = ?`).bind(seasonStart(env), params.name.toLowerCase()).first();
  if (!r) return json({ error: 'not_found' }, 404);
  const { n } = await env.DB.prepare(
    `${BEST} SELECT COUNT(*) AS n FROM best r WHERE ${ABOVE}`).bind(seasonStart(env), ...aboveBinds(r.score, r.tier, r.killed, r.tiebreak)).first();
  return { ...rowOf(r, 1 + n), ...withDay(r) };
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
    `SELECT r.id, a.username, a.clearance, a.feats, a.title, a.suit, r.score, r.kills, r.best_chain, r.tier, r.killed, r.tiebreak, r.time_alive, r.clear_time, r.build FROM runs r JOIN accounts a ON a.id = r.account_id
     WHERE a.username_lc = ? AND r.day = ? AND ${COUNTED}`).bind(params.name.toLowerCase(), params.day).first();
  if (!r) return json({ error: 'not_found' }, 404);
  return rowOf(r, await positionOf(env, params.day, r.score, r.tier, r.killed, r.tiebreak));
});
