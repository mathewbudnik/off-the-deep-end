// The per-network cap (Mathew 2026-11-11): at most NET_CAP accounts get a ranked ticket from one network a day, so a second browser or an
// incognito tab can't keep re-rolling the board. Only a salted hash of the network is stored, keyed by the day; without IP_SALT there is no cap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';
import { NET_CAP, netKey } from '../../server/src/runs.js';
import { boardDayKey } from '../../src/clock.js';

const SECRET = 'ab'.repeat(32);
const NOW = new Date('2026-11-05T15:00:00Z');
const env = (salt = 'pepper') => ({ DB: d1(), ORIGIN: 'https://x.test', SIM_VERSION: 'abc123def456', ...(salt ? { IP_SALT: salt } : {}) });

async function account(e, username) {
  const r = await handle(new Request('https://w.test/accounts', {
    method: 'POST', body: JSON.stringify({ username, secret: SECRET }),
    headers: { 'content-type': 'application/json' } }), e, NOW);
  const { id } = await r.json();
  return `Bearer ${id}.${SECRET}`;
}
const start = (e, auth, ip, now = NOW) => handle(new Request('https://w.test/runs/start', {
  method: 'POST', body: JSON.stringify({ simVersion: 'abc123def456', day: boardDayKey(now) }),
  headers: { authorization: auth, ...(ip ? { 'cf-connecting-ip': ip } : {}) } }), e, now);

test(`NET_CAP accounts on one network get tickets; the next is practice; another network still gets one`, async () => {
  const e = env();
  for (let i = 0; i < NET_CAP; i++) assert.equal((await start(e, await account(e, `diver${i}`), '203.0.113.7')).status, 201);
  const extra = await start(e, await account(e, 'reroll'), '203.0.113.7');
  assert.equal(extra.status, 409);
  assert.deepEqual(await extra.json(), { practice: true });
  assert.equal((await start(e, await account(e, 'neighbour'), '198.51.100.2')).status, 201);
});

test('IPv6 addresses in the same /64 are one network', async () => {
  const e = env();
  for (let i = 0; i < NET_CAP; i++) assert.equal((await start(e, await account(e, `six${i}`), `2001:db8:1:2::${i + 1}`)).status, 201);
  assert.equal((await start(e, await account(e, 'sixmore'), '2001:db8:1:2:ffff::9')).status, 409);
  assert.equal(await netKey('pepper', 'd', '2001:db8:1:2::1'), await netKey('pepper', 'd', '2001:0db8:0001:0002:aaaa::1'));
});

test('the cap is per day, and the stored value is a salted hash, never the address', async () => {
  const e = env();
  for (let i = 0; i < NET_CAP; i++) await start(e, await account(e, `day${i}`), '203.0.113.7');
  const rows = (await e.DB.prepare('SELECT net FROM runs').all()).results;
  assert.ok(rows.every((r) => /^[0-9a-f]{64}$/.test(r.net) && !r.net.includes('203')));
  assert.notEqual(await netKey('pepper', '2026-11-05', '203.0.113.7'), await netKey('other', '2026-11-05', '203.0.113.7'));
  const tomorrow = new Date(NOW.getTime() + 864e5);
  assert.equal((await start(e, await account(e, 'nextday'), '203.0.113.7', tomorrow)).status, 201);
});

test('without IP_SALT, or without an address, there is no cap', async () => {
  const e = env(null);
  for (let i = 0; i <= NET_CAP; i++) assert.equal((await start(e, await account(e, `nosalt${i}`), '203.0.113.7')).status, 201);
  const f = env();
  for (let i = 0; i <= NET_CAP; i++) assert.equal((await start(f, await account(f, `noip${i}`), null)).status, 201);
});
