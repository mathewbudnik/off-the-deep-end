// Tickets: one run per account per day, on the Worker's sim version (env.SIM_VERSION is authoritative; the day row follows it).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';
import { boardDayKey } from '../../src/clock.js';

const SECRET = 'ab'.repeat(32);
const NOW = new Date('2026-11-05T15:00:00Z');
const env = () => ({ DB: d1(), ORIGIN: 'https://x.test', SIM_VERSION: 'abc123def456' });

async function account(e, username = 'Mat') {
  const r = await handle(new Request('https://w.test/accounts', {
    method: 'POST', body: JSON.stringify({ username, secret: SECRET }),
    headers: { 'content-type': 'application/json' } }), e, NOW);
  const { id } = await r.json();
  return `Bearer ${id}.${SECRET}`;
}
const start = (e, auth, body, now = NOW) => handle(new Request('https://w.test/runs/start', {
  method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body ?? { simVersion: 'abc123def456', day: boardDayKey(now) }),
  headers: auth ? { authorization: auth } : {} }), e, now);

test('a good ticket returns 201 with the board day and stores a started run', async () => {
  const e = env(); const auth = await account(e);
  const r = await start(e, auth);
  assert.equal(r.status, 201);
  const body = await r.json();
  assert.equal(body.day, boardDayKey(NOW));
  const run = await e.DB.prepare('SELECT * FROM runs WHERE id = ?').bind(body.runId).first();
  assert.equal(run.status, 'started');
  assert.equal(run.day, body.day);
  assert.equal(run.sim_version, 'abc123def456');
  assert.equal(run.ticket_at, NOW.getTime());
  const day = await e.DB.prepare('SELECT * FROM days WHERE day = ?').bind(body.day).first();
  assert.equal(day.sim_version, 'abc123def456');
});

test('a second start for the same account and day is practice', async () => {
  const e = env(); const auth = await account(e);
  assert.equal((await start(e, auth)).status, 201);
  const r = await start(e, auth);
  assert.equal(r.status, 409);
  assert.deepEqual(await r.json(), { practice: true });
});

test('two concurrent starts give exactly one 201', async () => {
  const e = env(); const auth = await account(e);
  const rs = await Promise.all([start(e, auth), start(e, auth)]);
  assert.deepEqual(rs.map((r) => r.status).sort(), [201, 409]);
  const lose = rs.find((r) => r.status === 409);
  assert.deepEqual(await lose.json(), { practice: true });
});

test('a stale simVersion gets reload', async () => {
  const e = env(); const auth = await account(e);
  assert.equal((await start(e, auth)).status, 201);
  const other = await account(e, 'Other');
  const r = await start(e, other, { simVersion: 'old000000000' });
  assert.equal(r.status, 409);
  assert.deepEqual(await r.json(), { reload: true });
  const n = await e.DB.prepare('SELECT COUNT(*) AS n FROM runs WHERE account_id = ? AND day = ?')
    .bind(other.slice(7).split('.')[0], boardDayKey(NOW)).first();
  assert.equal(n.n, 0);
});

test('a day pinned to an older sim follows the Worker: a new client gets a ticket, an old one reload', async () => {
  const e = env(); e.SIM_VERSION = 'new';
  await e.DB.prepare('INSERT INTO days (day, sim_version) VALUES (?, ?)').bind(boardDayKey(NOW), 'old').run(); // a ticket before the rollover deploy
  const r = await start(e, await account(e), { simVersion: 'new', day: boardDayKey(NOW) });
  assert.equal(r.status, 201);
  const { runId } = await r.json();
  assert.equal((await e.DB.prepare('SELECT sim_version FROM days WHERE day = ?').bind(boardDayKey(NOW)).first()).sim_version, 'new');
  assert.equal((await e.DB.prepare('SELECT sim_version FROM runs WHERE id = ?').bind(runId).first()).sim_version, 'new');
  const old = await start(e, await account(e, 'Other'), { simVersion: 'old', day: boardDayKey(NOW) });
  assert.equal(old.status, 409);
  assert.deepEqual(await old.json(), { reload: true });
});

test('no auth is 401; bad JSON or a non-string simVersion is 400', async () => {
  const e = env(); const auth = await account(e);
  assert.equal((await start(e, null)).status, 401);
  for (const body of ['{nope', {}, { simVersion: 5 }]) {
    const r = await start(e, auth, body);
    assert.equal(r.status, 400);
    assert.deepEqual(await r.json(), { error: 'invalid' });
  }
});

test('a ticket just before midnight ET belongs to the day that is ending', async () => {
  const e = env(); const auth = await account(e);
  const r = await start(e, auth, undefined, new Date('2026-11-06T04:59:30Z'));
  assert.equal((await r.json()).day, '2026-11-05');
});

test('an unset or empty SIM_VERSION is 503 and writes nothing', async () => {
  for (const v of ['', undefined]) {
    const e = env(); const auth = await account(e);
    e.SIM_VERSION = v;
    const r = await start(e, auth, { simVersion: '' });
    assert.equal(r.status, 503);
    assert.deepEqual(await r.json(), { error: 'unavailable' });
    assert.equal((await e.DB.prepare('SELECT COUNT(*) AS n FROM days').first()).n, 0);
    assert.equal((await e.DB.prepare('SELECT COUNT(*) AS n FROM runs').first()).n, 0);
  }
});

test('a non-UNIQUE failure on the runs insert is a 500, not practice', async () => {
  const e = env(); const auth = await account(e);
  const real = e.DB;
  e.DB = { prepare: (sql) => /INSERT INTO runs/.test(sql)
    ? { bind: () => ({ run: async () => { throw new Error('D1_ERROR: disk on fire'); } }) }
    : real.prepare(sql) };
  const r = await start(e, auth);
  assert.equal(r.status, 500);
});

test("a client whose day is not the server's gets reload before anything is written", async () => {
  const e = env(); const auth = await account(e);
  for (const day of ['2026-11-04', '2026-11-06', undefined]) {
    const r = await start(e, auth, { simVersion: 'abc123def456', day });
    assert.equal(r.status, 409, String(day));
    assert.deepEqual(await r.json(), { reload: true });
  }
  assert.equal((await e.DB.prepare('SELECT COUNT(*) AS n FROM days').first()).n, 0);
  assert.equal((await e.DB.prepare('SELECT COUNT(*) AS n FROM runs').first()).n, 0);
  assert.equal((await start(e, auth)).status, 201, 'the day is still unspent');
});
