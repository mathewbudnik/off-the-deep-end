// Friend labs (viral loop V5, docs/2026-11-15-viral-loop-design.md): a private board for a group, the way a Wordle group chat or a
// Strava club sits beside the public ranking. A lab is a 6-character code; anyone with the code (the invite link, ?lab=CODE) can join.
//   POST /labs                       (authed) -> 201 { code, owner, members }        409 too_many: already in LABS_PER_ACCOUNT labs
//   POST /labs/:code/join            (authed) -> 200 { code, owner, members }        404 not_found, 409 full | too_many (a member: 200)
//   POST /labs/:code/leave           (authed) -> 200 { ok: true }                    404 not_found (not a member); the last one out closes it
//   GET  /me/labs                    (authed) -> [{ code, owner, members }]          oldest joined first
//   GET  /labs/:code/days/:day/board          -> { code, owner, members, rows, waiting }
//     rows: the members' counted runs that day, ranked like the board (with runId, so a friend's run can be watched: V3);
//     waiting: the members with no counted run yet that day (a Wordle group's "still to play").
import { route, json } from './router.js';
import { authed } from './accounts.js';
import { COUNTED, BOARD_ORDER, numbered } from './board.js';

export const LAB_MAX_MEMBERS = 50, LABS_PER_ACCOUNT = 5;
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I: read aloud, typed from a screenshot
const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
export const normalCode = (s) => (typeof s === 'string' ? s.trim().toUpperCase() : '');

function newCode() {
  const b = new Uint8Array(6);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => CODE_ALPHABET[x % CODE_ALPHABET.length]).join(''); // 256 % 32 == 0: no bias
}

const labOf = (env, code) => env.DB.prepare(
  `SELECT l.id, l.code, a.username AS owner, (SELECT COUNT(*) FROM lab_members m WHERE m.lab_id = l.id) AS members
   FROM labs l LEFT JOIN accounts a ON a.id = l.owner_id WHERE l.code = ?`).bind(code).first();
const view = (l) => ({ code: l.code, owner: l.owner, members: l.members });
const labsOf = async (env, accountId) => (await env.DB.prepare('SELECT COUNT(*) AS n FROM lab_members WHERE account_id = ?').bind(accountId).first()).n;
const isMember = (env, labId, accountId) => env.DB.prepare('SELECT 1 AS y FROM lab_members WHERE lab_id = ? AND account_id = ?').bind(labId, accountId).first();

route('POST', '/labs', async ({ request, env, now }) => {
  const acc = await authed(request, env);
  if (!acc) return json({ error: 'unauthorized' }, 401);
  if (await labsOf(env, acc.id) >= LABS_PER_ACCOUNT) return json({ error: 'too_many' }, 409);
  const id = crypto.randomUUID();
  for (let tries = 0; tries < 5; tries++) {
    const code = newCode();
    try {
      await env.DB.prepare('INSERT INTO labs (id, code, owner_id, created_at) VALUES (?, ?, ?, ?)').bind(id, code, acc.id, now.getTime()).run();
    } catch (e) {
      if (String(e && e.message).includes('UNIQUE constraint failed')) continue; // a code collision: draw again
      throw e;
    }
    await env.DB.prepare('INSERT INTO lab_members (lab_id, account_id, joined_at) VALUES (?, ?, ?)').bind(id, acc.id, now.getTime()).run();
    return json({ code, owner: acc.username, members: 1 }, 201);
  }
  return json({ error: 'server_error' }, 500);
});

route('POST', '/labs/:code/join', async ({ request, env, params, now }) => {
  const acc = await authed(request, env);
  if (!acc) return json({ error: 'unauthorized' }, 401);
  const code = normalCode(params.code);
  const lab = CODE_RE.test(code) ? await labOf(env, code) : null;
  if (!lab) return json({ error: 'not_found' }, 404);
  if (await isMember(env, lab.id, acc.id)) return view(lab);
  if (lab.members >= LAB_MAX_MEMBERS) return json({ error: 'full' }, 409);
  if (await labsOf(env, acc.id) >= LABS_PER_ACCOUNT) return json({ error: 'too_many' }, 409);
  await env.DB.prepare('INSERT OR IGNORE INTO lab_members (lab_id, account_id, joined_at) VALUES (?, ?, ?)').bind(lab.id, acc.id, now.getTime()).run();
  return view({ ...lab, members: lab.members + 1 });
});

route('POST', '/labs/:code/leave', async ({ request, env, params }) => {
  const acc = await authed(request, env);
  if (!acc) return json({ error: 'unauthorized' }, 401);
  const lab = await labOf(env, normalCode(params.code));
  if (!lab || !(await isMember(env, lab.id, acc.id))) return json({ error: 'not_found' }, 404);
  await env.DB.prepare('DELETE FROM lab_members WHERE lab_id = ? AND account_id = ?').bind(lab.id, acc.id).run();
  if (lab.members <= 1) await env.DB.prepare('DELETE FROM labs WHERE id = ?').bind(lab.id).run();
  return { ok: true };
});

route('GET', '/me/labs', async ({ request, env }) => {
  const acc = await authed(request, env);
  if (!acc) return json({ error: 'unauthorized' }, 401);
  const { results } = await env.DB.prepare(
    `SELECT l.code, a.username AS owner, (SELECT COUNT(*) FROM lab_members x WHERE x.lab_id = l.id) AS members
     FROM lab_members m JOIN labs l ON l.id = m.lab_id LEFT JOIN accounts a ON a.id = l.owner_id
     WHERE m.account_id = ? ORDER BY m.joined_at, l.code`).bind(acc.id).all();
  return results.map(view);
});

route('GET', '/labs/:code/days/:day/board', async ({ env, params }) => {
  const lab = await labOf(env, normalCode(params.code));
  if (!lab) return json({ error: 'not_found' }, 404);
  const { results } = await env.DB.prepare(
    `SELECT r.id, a.username, a.clearance, a.feats, a.title, a.suit, r.score, r.tier, r.killed, r.tiebreak, r.time_alive, r.clear_time, r.build
     FROM lab_members m JOIN runs r ON r.account_id = m.account_id AND r.day = ? JOIN accounts a ON a.id = m.account_id
     WHERE m.lab_id = ? AND ${COUNTED} ORDER BY ${BOARD_ORDER}`).bind(params.day, lab.id).all();
  const { results: waiting } = await env.DB.prepare(
    `SELECT a.username FROM lab_members m JOIN accounts a ON a.id = m.account_id
     WHERE m.lab_id = ? AND NOT EXISTS (SELECT 1 FROM runs r WHERE r.account_id = m.account_id AND r.day = ? AND ${COUNTED})
     ORDER BY a.username_lc`).bind(lab.id, params.day).all();
  return { ...view(lab), rows: numbered(results, (r) => ({ runId: r.id })), waiting: waiting.map((w) => w.username) };
});
