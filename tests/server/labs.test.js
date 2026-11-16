// Friend labs (viral loop V5): make, join, leave, list, and a lab's board of its members' runs with who's still to dive.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';
import { CODE_ALPHABET, LAB_MAX_MEMBERS, LABS_PER_ACCOUNT } from '../../server/src/labs.js';

const SECRET = 'ab'.repeat(32);
const NOW = new Date('2026-11-15T15:00:00Z');
const DAY = '2026-11-15';
const env = () => ({ DB: d1(), ORIGIN: 'https://x.test' });
const get = (e, path, auth) => handle(new Request('https://w.test' + path, { headers: auth ? { authorization: auth } : {} }), e, NOW);
const post = (e, path, auth, body) => handle(new Request('https://w.test' + path, {
  method: 'POST', body: body ? JSON.stringify(body) : undefined, headers: auth ? { authorization: auth } : {} }), e, NOW);
async function account(e, username) {
  const { id } = await (await post(e, '/accounts', null, { username, secret: SECRET })).json();
  return { id, username, auth: `Bearer ${id}.${SECRET}` };
}
let n = 0;
const run = (e, acc, { tier, killed = 0, tiebreak = 100, status = 'passed', day = DAY }) => e.DB.prepare(
  'INSERT INTO runs (id, account_id, day, status, tier, killed, tiebreak, time_alive, clear_time, build) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
  .bind('run' + n++, acc.id, day, status, tier, killed, tiebreak, tiebreak, killed ? 200 : null, '{}').run();

test('start a lab: a readable 6-character code, its owner, one member; it needs an account', async () => {
  const e = env(), mat = await account(e, 'Mat');
  assert.equal((await post(e, '/labs', null)).status, 401);
  const r = await post(e, '/labs', mat.auth);
  assert.equal(r.status, 201);
  const lab = await r.json();
  assert.match(lab.code, /^[A-Z2-9]{6}$/);
  assert.ok([...lab.code].every((c) => CODE_ALPHABET.includes(c)) && !/[01OI]/.test(lab.code), 'no look-alike characters');
  assert.deepEqual({ owner: lab.owner, members: lab.members }, { owner: 'Mat', members: 1 });
  assert.deepEqual(await (await get(e, '/me/labs', mat.auth)).json(), [lab]);
});

test('join by code (any case, twice is fine), not a made-up code; leave, and the last one out closes it', async () => {
  const e = env(), mat = await account(e, 'Mat'), kim = await account(e, 'Kim');
  const { code } = await (await post(e, '/labs', mat.auth)).json();
  assert.equal((await post(e, '/labs/ZZZZZZ/join', kim.auth)).status, 404);
  assert.equal((await post(e, '/labs/not-a-code/join', kim.auth)).status, 404);
  assert.equal((await post(e, `/labs/${code}/join`, null)).status, 401);
  const j = await post(e, `/labs/${code.toLowerCase()}/join`, kim.auth);
  assert.equal(j.status, 200);
  assert.deepEqual(await j.json(), { code, owner: 'Mat', members: 2 });
  assert.deepEqual(await (await post(e, `/labs/${code}/join`, kim.auth)).json(), { code, owner: 'Mat', members: 2 }, 'joining again changes nothing');
  assert.equal((await post(e, `/labs/${code}/leave`, mat.auth)).status, 200);
  assert.deepEqual((await (await get(e, '/me/labs', kim.auth)).json()).map((l) => l.members), [1], 'the owner left; the lab stays');
  assert.equal((await post(e, `/labs/${code}/leave`, mat.auth)).status, 404, 'not a member now');
  assert.equal((await post(e, `/labs/${code}/leave`, kim.auth)).status, 200);
  assert.equal((await get(e, `/labs/${code}/days/${DAY}/board`)).status, 404, 'closed');
});

test('limits: a full lab, and too many labs for one account', async () => {
  const e = env(), owner = await account(e, 'Owner');
  const { code } = await (await post(e, '/labs', owner.auth)).json();
  const { id: labId } = await e.DB.prepare('SELECT id FROM labs WHERE code = ?').bind(code).first();
  for (let i = 1; i < LAB_MAX_MEMBERS; i++) await e.DB.prepare('INSERT INTO lab_members (lab_id, account_id, joined_at) VALUES (?, ?, 0)').bind(labId, 'x' + i).run();
  const late = await account(e, 'Late');
  const full = await post(e, `/labs/${code}/join`, late.auth);
  assert.equal(full.status, 409);
  assert.deepEqual(await full.json(), { error: 'full' });
  for (let i = 0; i < LABS_PER_ACCOUNT; i++) assert.equal((await post(e, '/labs', late.auth)).status, 201);
  const more = await post(e, '/labs', late.auth);
  assert.equal(more.status, 409);
  assert.deepEqual(await more.json(), { error: 'too_many' });
  const other = await (await post(e, '/labs', owner.auth)).json();
  assert.deepEqual(await (await post(e, `/labs/${other.code}/join`, late.auth)).json(), { error: 'too_many' });
});

test("a lab's board: only its members' counted runs, ranked like the board, with run ids, and who is still to dive", async () => {
  const e = env();
  const [mat, kim, ana, zed, out] = await Promise.all(['Mat', 'Kim', 'ana', 'Zed', 'Outsider'].map((u) => account(e, u)));
  const { code } = await (await post(e, '/labs', mat.auth)).json();
  for (const a of [kim, ana, zed]) await post(e, `/labs/${code}/join`, a.auth);
  await run(e, mat, { tier: 4 });
  await run(e, kim, { tier: 6, killed: 1, tiebreak: -200 });
  await run(e, ana, { tier: 5, status: 'rejected' }); // a rejected run counts as not dived
  await run(e, zed, { tier: 3, day: '2026-11-14' }); // yesterday's
  await run(e, out, { tier: 6, killed: 1, tiebreak: 0 }); // not a member
  const b = await (await get(e, `/labs/${code}/days/${DAY}/board`)).json();
  assert.deepEqual({ code: b.code, owner: b.owner, members: b.members }, { code, owner: 'Mat', members: 4 });
  assert.deepEqual(b.rows.map((r) => [r.position, r.username, r.tier, r.killed]), [[1, 'Kim', 6, true], [2, 'Mat', 4, false]]);
  assert.ok(b.rows.every((r) => typeof r.runId === 'string' && r.runId.length), 'each row can be watched');
  assert.deepEqual(b.waiting, ['ana', 'Zed']);
});

test('the schema and its migration both make the lab tables', () => {
  const schema = readFileSync(new URL('../../server/schema.sql', import.meta.url), 'utf8');
  const mig = readFileSync(new URL('../../server/migrations/2026-11-15-labs.sql', import.meta.url), 'utf8');
  for (const t of ['labs', 'lab_members']) {
    assert.match(schema, new RegExp(`CREATE TABLE IF NOT EXISTS ${t} \\(`));
    assert.match(mig, new RegExp(`CREATE TABLE IF NOT EXISTS ${t} \\(`));
  }
});
