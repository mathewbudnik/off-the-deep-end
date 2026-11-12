// The career on the board: a passed finish pays Clearance and feats once, a rejected run pays nothing, /me and /me/wear, board rows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';
import { encodeLog } from '../../src/runlog.js';
import { toBase64 } from '../../src/board.js';
import { clearanceFor, levelFor } from '../../src/career.js';
import { createStorage } from '../../src/storage.js';

const SECRET = 'ab'.repeat(32), SIM = 'abc123def456', TOKEN = 'admin-' + 'z'.repeat(24), ADMIN = `Bearer ${TOKEN}`;
const env = () => ({ DB: d1(), ORIGIN: 'https://x.test', SIM_VERSION: SIM, ADMIN_TOKEN: TOKEN });
const at = (day, plus = 0) => new Date(Date.parse(`${day}T15:00:00Z`) + plus * 1000); // 15:00 UTC is that day in US Eastern
const call = (e, method, path, auth, body, now) => handle(new Request('https://w.test' + path, {
  method, body: body ? JSON.stringify(body) : undefined, headers: auth ? { authorization: auth } : {} }), e, now ?? at('2026-11-05'));
const post = (e, path, auth, body, now) => call(e, 'POST', path, auth, body, now);
const get = async (e, path, auth, now) => (await call(e, 'GET', path, auth, null, now)).json();
async function account(e, username = 'Mat') {
  const { id } = await (await post(e, '/accounts', null, { username, secret: SECRET })).json();
  return { id, auth: `Bearer ${id}.${SECRET}` };
}
const chunk = (day) => toBase64(encodeLog({ v: 1, key: day, simVersion: SIM, firstMeet: false, entries: [['s', 1 / 16, 0.5, -0.25, false]] }));
const death = (over = {}) => ({ tierReached: 3, cleared: false, layersBroken: 0, eventsWon: 1, build: ['rage-juice'], reactionIds: [],
  path: [{ source: 'draft', offers: ['rage-juice'], pick: 'rage-juice' }], stats: { kills: 40, time: 70, weapon: 'pistol', levels: { 'rage-juice': 1 }, dashes: 6, heartsLost: 5 }, ...over });
const clear = (over = {}) => death({ tierReached: 6, cleared: true, clearTime: 200, layersBroken: 3, cracked: [2, 4, null], eventsWon: 2,
  stats: { kills: 200, time: 200, weapon: 'pistol', levels: { 'rage-juice': 1 }, dashes: 9, heartsLost: 3 }, ...over });
// One ranked dive on `day`: ticket, then the finish `secs` later.
async function dive(e, auth, day, result, secs = 260) {
  const { runId } = await (await post(e, '/runs/start', auth, { simVersion: SIM, day }, at(day))).json();
  const r = await post(e, `/runs/${runId}/finish`, auth, { seq: 0, result, chunk: chunk(day) }, at(day, secs));
  return { runId, verdict: await r.json() };
}
const acct = (e, id) => e.DB.prepare('SELECT clearance, feats, found, title, suit FROM accounts WHERE id = ?').bind(id).first();

test('a passed finish pays the same Clearance the client computes, once, and records its feats', async () => {
  const e = env(), a = await account(e);
  const { runId, verdict } = await dive(e, a.auth, '2026-11-05', clear());
  assert.deepEqual(verdict, { status: 'passed' });
  // The client's own sum: 60 + 45 + 50 + 20, 3 new Archive entries (item, specimen, gun), streak day 1 (+2%).
  const want = clearanceFor({ ...clear(), key: '2026-11-05' }, { streak: 1, newEntries: 3 }).total;
  assert.equal(want, 255);
  const row = await acct(e, a.id);
  assert.equal(row.clearance, want);
  assert.deepEqual(JSON.parse(row.feats), { 'first-file': '2026-11-05', minimalist: '2026-11-05' }); // a one-item clear
  assert.deepEqual(JSON.parse(row.found).sort(), ['gun:pistol', 'mutation:rage-juice', 'specimen:dread_maw']);
  const again = await post(e, `/runs/${runId}/finish`, a.auth, { seq: 0, result: clear(), chunk: chunk('2026-11-05') }, at('2026-11-05', 300));
  assert.deepEqual(await again.json(), { status: 'passed' });
  assert.equal((await acct(e, a.id)).clearance, want, 'a retried finish pays nothing more');
});

test('the server total equals an honest client total over consecutive days', async () => {
  const e = env(), a = await account(e), local = createStorage();
  const days = ['2026-11-05', '2026-11-06', '2026-11-07', '2026-11-08'];
  for (const [i, day] of days.entries()) {
    const result = i % 2 ? death() : clear();
    assert.deepEqual((await dive(e, a.auth, day, result)).verdict, { status: 'passed' }, day);
    local.awardDive({ ...result, key: day });
  }
  const me = await get(e, '/me', a.auth);
  assert.equal(me.clearance, local.getCareer().total);
  assert.deepEqual([me.level, me.into, me.need], [local.getCareer().level, local.getCareer().into, local.getCareer().need]);
  assert.deepEqual(me.feats, local.getCareer().feats);
});

test('a rejected finish pays nothing; a run rejected later by a verdict gives its points and feats back', async () => {
  const e = env(), a = await account(e);
  const fast = await dive(e, a.auth, '2026-11-05', clear(), 30); // 200 s alive in 30 s of wall time
  assert.equal(fast.verdict.status, 'rejected');
  assert.equal((await acct(e, a.id)).clearance, 0);
  const ok = await dive(e, a.auth, '2026-11-06', clear());
  assert.ok((await acct(e, a.id)).clearance > 0);
  assert.deepEqual(await (await post(e, `/admin/runs/${ok.runId}/verdict`, ADMIN, { verdict: 'reject', detail: 'forged' })).json(), { status: 'rejected' });
  const row = await acct(e, a.id);
  assert.equal(row.clearance, 0);
  assert.deepEqual(JSON.parse(row.feats), {});
  assert.equal((await e.DB.prepare('SELECT clearance FROM runs WHERE id = ?').bind(ok.runId).first()).clearance, null);
});

test('client-only fields are clamped: forged events, layers and reactions pay no more than a run can hold', async () => {
  const e = env(), a = await account(e);
  await dive(e, a.auth, '2026-11-05', death({ eventsWon: 999, layersBroken: 99, reactionIds: ['nope', 'nope2'], build: ['rage-juice'], endless: undefined }));
  // depth 30 + events capped at 5 (50) + layers capped at 2 without a clear (30) + 3 entries (75) = 185, +2% = 189
  assert.equal((await acct(e, a.id)).clearance, 189);
  assert.deepEqual(JSON.parse((await acct(e, a.id)).found).filter((x) => x.startsWith('reaction:')), []);
});

test('GET /me needs the account; a new account is an INTERN in mint', async () => {
  const e = env(), a = await account(e);
  assert.equal((await call(e, 'GET', '/me', null)).status, 401);
  assert.deepEqual(await get(e, '/me', a.auth), { username: 'Mat', clearance: 0, level: 1, into: 0, need: 100, title: 'INTERN', suit: 'mint', titles: ['INTERN'], suits: ['mint'], feats: {}, chosen: { title: null, suit: null } });
});

test('POST /me/wear: only an earned title or an issued suit; the board row shows what is worn', async () => {
  const e = env(), a = await account(e);
  await dive(e, a.auth, '2026-11-05', clear());
  const wear = (body, auth = a.auth) => post(e, '/me/wear', auth, body);
  assert.equal((await wear({ title: 'ON FILE' }, null)).status, 401);
  assert.equal((await wear({})).status, 400);
  assert.deepEqual([(await wear({ title: 'CHIEF OF THE DEEP' })).status, (await wear({ suit: 'glitch' })).status, (await wear({ suit: 'nope' })).status], [400, 400, 400]);
  assert.deepEqual(await (await wear({ title: 'ON FILE' })).json(), { title: 'ON FILE', suit: 'mint' });
  const [row] = await get(e, '/days/2026-11-05/board');
  assert.deepEqual([row.username, row.title, row.suit], ['Mat', 'ON FILE', 'mint']);
  assert.equal((await get(e, '/players/Mat/days/2026-11-05')).title, 'ON FILE');
  // Enough Clearance for level 5 issues BURN TEAM; a suit set in the row by hand without the level falls back to mint on the board.
  await e.DB.prepare('UPDATE accounts SET clearance = ? WHERE id = ?').bind(550, a.id).run();
  assert.deepEqual(await (await wear({ suit: 'burn-team' })).json(), { title: 'ON FILE', suit: 'burn-team' });
  assert.equal(levelFor(550).level, 5);
  await e.DB.prepare("UPDATE accounts SET clearance = 0, suit = 'glitch', title = 'CHIEF OF THE DEEP' WHERE id = ?").bind(a.id).run();
  const [forged] = await get(e, '/days/2026-11-05/board');
  assert.deepEqual([forged.title, forged.suit], ['INTERN', 'mint']);
});
