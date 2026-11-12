// The lab career on the board (career design §6): the server scores each passed run with the client's own functions, so a title or
// suit on the board can't be forged from local storage.
//   awardRun(env, run, result)  after a finish that passed: adds the run's Clearance and first-earned feats to its account, once.
//   revokeRun(env, runId)       when a run is rejected later (admin verdict): takes them back.
//   GET /me                     the account's career: { username, clearance, level, into, need, title, suit, titles, suits, feats, chosen }
//   POST /me/wear { title?, suit? }   wears an earned title / an issued suit; 400 for one the career hasn't unlocked.
// Honesty is the board's own: every run passes the cheap checks (checks.js) and top runs are replayed. The fields only the client
// knows (events won, dashes, hearts lost, reactions) are clamped here, not proven.
import { route, json } from './router.js';
import { authed } from './accounts.js';
import { COUNTED } from './board.js';
import { clearanceFor } from '../../src/career.js';
import { featsFor, unlocksFor } from '../../src/feats.js';
import { bossForDay } from '../../src/bosses.js';
import { getAugment } from '../../src/augments.js';
import { REACTIONS } from '../../src/reactions.js';
import { WEAPON_IDS } from '../../src/shots.js';
import { streak } from '../../src/journey.js';

const parse = (s, fallback) => { try { return JSON.parse(s) ?? fallback; } catch { return fallback; } };
const int = (v, lo, hi) => (Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : 0);
const REACTION_IDS = new Set(REACTIONS.map((r) => r.id));

// The posted result, on the run's own day, with the client-only fields clamped to what a run can hold.
function sane(run, r) {
  const reactionIds = [...new Set(Array.isArray(r.reactionIds) ? r.reactionIds.filter((id) => REACTION_IDS.has(id)) : [])];
  const cracked = Array.isArray(r.cracked) && r.cracked.length === 3 ? r.cracked.map((d) => (Number.isInteger(d) && d >= 1 && d <= 6 ? d : null)) : null;
  const st = r.stats ?? {};
  return { ...r, key: run.day, cleared: r.cleared === true, layersBroken: r.cleared === true ? 3 : int(r.layersBroken, 0, 2), eventsWon: int(r.eventsWon, 0, 5),
    build: r.build.filter((id) => getAugment(id)), reactionIds, cracked,
    stats: { ...st, dashes: Number.isInteger(st.dashes) && st.dashes >= 0 ? st.dashes : null, heartsLost: Number.isInteger(st.heartsLost) && st.heartsLost >= 0 ? st.heartsLost : null } };
}
// Archive entries a result holds, as storage.logDiscoveries records them.
const entriesOf = (r) => [...r.reactionIds.map((id) => 'reaction:' + id), ...r.build.map((id) => 'mutation:' + id), 'specimen:' + bossForDay(r.key),
  ...(WEAPON_IDS.includes(r.stats.weapon) ? ['gun:' + r.stats.weapon] : [])];

export async function awardRun(env, run, posted) {
  const r = sane(run, posted);
  const acc = await env.DB.prepare('SELECT clearance, feats, found FROM accounts WHERE id = ?').bind(run.account_id).first();
  if (!acc) return null;
  const { results } = await env.DB.prepare(`SELECT r.day, r.tier, r.killed FROM runs r WHERE r.account_id = ? AND ${COUNTED}`).bind(run.account_id).all();
  const history = results.map((x) => ({ key: x.day, cleared: !!x.killed && x.tier >= 6 }));
  const found = new Set(parse(acc.found, [])), fresh = entriesOf(r).filter((e) => !found.has(e));
  for (const e of fresh) found.add(e);
  const points = clearanceFor(r, { streak: streak(history, r.key), newEntries: fresh.length }).total;
  const had = parse(acc.feats, {});
  const discoveries = [...found].map((e) => ({ kind: e.slice(0, e.indexOf(':')), id: e.slice(e.indexOf(':') + 1) }));
  const earned = featsFor(r, history, discoveries).filter((id) => !had[id]);
  const paid = await env.DB.prepare('UPDATE runs SET clearance = ?, feats = ? WHERE id = ? AND clearance IS NULL').bind(points, JSON.stringify(earned), run.id).run();
  if (paid.meta.changes === 0) return null; // already paid
  for (const id of earned) had[id] = r.key;
  await env.DB.prepare('UPDATE accounts SET clearance = COALESCE(clearance, 0) + ?, feats = ?, found = ? WHERE id = ?')
    .bind(points, JSON.stringify(had), JSON.stringify([...found]), run.account_id).run();
  return { points, feats: earned };
}

export async function revokeRun(env, runId) {
  const run = await env.DB.prepare('SELECT account_id, clearance, feats FROM runs WHERE id = ?').bind(runId).first();
  if (!run || run.clearance == null) return;
  const acc = await env.DB.prepare('SELECT feats FROM accounts WHERE id = ?').bind(run.account_id).first();
  const feats = parse(acc?.feats, {});
  for (const id of parse(run.feats, [])) delete feats[id];
  await env.DB.batch([
    env.DB.prepare('UPDATE accounts SET clearance = MAX(0, COALESCE(clearance, 0) - ?), feats = ? WHERE id = ?').bind(run.clearance, JSON.stringify(feats), run.account_id),
    env.DB.prepare('UPDATE runs SET clearance = NULL, feats = NULL WHERE id = ?').bind(runId)]);
}

// The board's view of an account row { clearance, feats, title, suit }: what it wears, after checking it is still unlocked.
export function wornBy(a) {
  const u = unlocksFor(a.clearance ?? 0, parse(a.feats, {}), { title: a.title, suit: a.suit });
  return { title: u.title, suit: u.suit };
}

const careerRow = (env, id) => env.DB.prepare('SELECT username, clearance, feats, title, suit FROM accounts WHERE id = ?').bind(id).first();

route('GET', '/me', async ({ request, env }) => {
  const acc = await authed(request, env);
  if (!acc) return json({ error: 'unauthorized' }, 401);
  const a = await careerRow(env, acc.id), feats = parse(a.feats, {});
  const u = unlocksFor(a.clearance ?? 0, feats, { title: a.title, suit: a.suit });
  return { username: a.username, clearance: a.clearance ?? 0, level: u.level, into: u.into, need: u.need, title: u.title, suit: u.suit, titles: u.titles, suits: u.suits, feats,
    chosen: { title: a.title ?? null, suit: a.suit ?? null } }; // what the player picked (null: never picked, so the title follows the rank)
});

route('POST', '/me/wear', async ({ request, env }) => {
  const acc = await authed(request, env);
  if (!acc) return json({ error: 'unauthorized' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'invalid' }, 400); }
  const a = await careerRow(env, acc.id), u = unlocksFor(a.clearance ?? 0, parse(a.feats, {}));
  const { title, suit } = body || {};
  if (title === undefined && suit === undefined) return json({ error: 'invalid' }, 400);
  if (title !== undefined && !u.titles.includes(title)) return json({ error: 'locked' }, 400);
  if (suit !== undefined && !u.suits.includes(suit)) return json({ error: 'locked' }, 400);
  await env.DB.prepare('UPDATE accounts SET title = COALESCE(?, title), suit = COALESCE(?, suit) WHERE id = ?').bind(title ?? null, suit ?? null, acc.id).run();
  return wornBy({ ...a, title: title ?? a.title, suit: suit ?? a.suit });
});
