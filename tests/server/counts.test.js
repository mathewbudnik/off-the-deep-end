// Counting the loop (viral loop V9): POST /counts, the per-network cap, the admin read and the day close's cleanup.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';
import { COUNT_NET_CAP, COUNT_DAYS_CAP } from '../../server/src/counts.js';

const TOKEN = 'admin-token-' + 'x'.repeat(20);
const env = (over = {}) => ({ DB: d1(), ORIGIN: 'https://x.test', ADMIN_TOKEN: TOKEN, ...over });
const NOV16 = new Date('2026-11-16T17:00:00Z'), NOV15 = new Date('2026-11-15T17:00:00Z'), NOV14 = new Date('2026-11-14T17:00:00Z');
const count = (e, body, { now = NOV16, ip = null } = {}) => handle(new Request('https://w.test/counts', {
  method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: ip ? { 'cf-connecting-ip': ip } : {} }), e, now);
const read = (e, q = '', auth = `Bearer ${TOKEN}`, now = NOV16) =>
  handle(new Request('https://w.test/admin/counts' + q, { headers: auth ? { authorization: auth } : {} }), e, now);
const rows = (e) => e.DB.prepare('SELECT day, kind, src, n FROM day_counts ORDER BY day, kind, src').all().then((r) => r.results);

test('a count adds one to its board day, kind and src; no account needed', async () => {
  const e = env();
  for (let i = 0; i < 3; i++) assert.deepEqual(await (await count(e, { kind: 'share', src: 'dare' })).json(), { counted: true });
  assert.deepEqual(await (await count(e, { kind: 'dive' })).json(), { counted: true }, 'src defaults to none');
  await count(e, { kind: 'open', src: 'lab' }, { now: new Date('2026-11-16T03:00:00Z') }); // 22:00 the 15th in New York: the board day is the 15th
  assert.deepEqual(await rows(e), [
    { day: '2026-11-15', kind: 'open', src: 'lab', n: 1 },
    { day: '2026-11-16', kind: 'dive', src: '', n: 1 },
    { day: '2026-11-16', kind: 'share', src: 'dare', n: 3 },
  ]);
});

test('an unknown kind or src, or a bad body, is 400 and counts nothing', async () => {
  const e = env();
  for (const body of [{ kind: 'nope' }, { kind: 'share', src: 'tweet' }, { kind: 'share' }, { kind: 'dive', src: 'r' }, { kind: 1 }, { kind: 'toString' }, '{bad', null]) {
    const r = await count(e, body);
    assert.equal(r.status, 400, JSON.stringify(body));
  }
  assert.deepEqual(await rows(e), []);
});

test('one network counts at most COUNT_NET_CAP of a kind a day; others and other kinds still count; no address is stored', async () => {
  const e = env({ IP_SALT: 'salt' });
  for (let i = 0; i < COUNT_NET_CAP + 5; i++) await count(e, { kind: 'open', src: 'r' }, { ip: '203.0.113.7' });
  assert.deepEqual(await (await count(e, { kind: 'open', src: 'r' }, { ip: '203.0.113.7' })).json(), { counted: false });
  await count(e, { kind: 'open', src: 'r' }, { ip: '2001:db8:1:2:aaaa::1' });
  await count(e, { kind: 'open', src: 'r' }, { ip: '2001:db8:1:2:bbbb::9' }); // the same /64: the same network
  await count(e, { kind: 'open', src: 'lab' }, { ip: '203.0.113.7' });
  await count(e, { kind: 'open', src: 'r' }, { ip: '203.0.113.7', now: new Date('2026-11-17T17:00:00Z') }); // a new day, a new cap
  assert.deepEqual(await rows(e), [
    { day: '2026-11-16', kind: 'open', src: 'lab', n: 1 },
    { day: '2026-11-16', kind: 'open', src: 'r', n: COUNT_NET_CAP + 2 },
    { day: '2026-11-17', kind: 'open', src: 'r', n: 1 },
  ]);
  const keys = (await e.DB.prepare('SELECT key FROM count_nets').all()).results.map((r) => r.key).join(' ');
  assert.doesNotMatch(keys, /203\.0|2001:db8/, 'only salted hashes');
  const plain = env(); // no IP_SALT: no cap
  for (let i = 0; i < COUNT_NET_CAP + 1; i++) await count(plain, { kind: 'open', src: 'r' }, { ip: '203.0.113.7' });
  assert.equal((await rows(plain))[0].n, COUNT_NET_CAP + 1);
});

test('the admin read: newest day first, grouped, with the return rate against the day before', async () => {
  const e = env();
  for (let i = 0; i < 4; i++) await count(e, { kind: 'dive' }, { now: NOV15 });
  for (let i = 0; i < 2; i++) await count(e, { kind: 'dive' }, { now: NOV14 });
  for (const [kind, src, n] of [['dive', '', 5], ['return', '', 3], ['share', 'dare', 2], ['share', 'clip', 1], ['open', 'r', 6], ['open', 'watch', 1], ['link_dive', 'r', 2], ['orient', 'done', 4], ['orient', 'skip', 1], ['depth', '3', 2], ['end', '2', 3], ['end', 'clear', 1], ['again', '', 2]])
    for (let i = 0; i < n; i++) await count(e, { kind, src });
  await count(e, { kind: 'return' }, { now: NOV15 });
  const r = await read(e, '?days=3');
  assert.equal(r.status, 200);
  const { days } = await r.json();
  assert.deepEqual(days.map((d) => d.day), ['2026-11-16', '2026-11-15', '2026-11-14']);
  assert.deepEqual(days[0], { day: '2026-11-16', dives: 5, returns: 3, returnRate: 0.75,
    shares: { dare: 2, clip: 1, invite: 0, total: 3 }, opens: { r: 6, lab: 0, watch: 1, total: 7 }, linkDives: { r: 2, lab: 0, watch: 0, total: 2 },
    orient: { done: 4, skip: 1, start: 0, total: 5 }, depth3: 2,
    ends: { 1: 0, 2: 3, 3: 0, 4: 0, 5: 0, 6: 0, clear: 1, total: 4 }, again: 2 });
  assert.equal(days[1].returnRate, 0.5);
  assert.equal(days[2].returnRate, null, 'no dives the day before');
  assert.equal((await (await read(e)).json()).days.length, 14, '14 days by default');
  assert.equal((await (await read(e, '?days=500')).json()).days.length, COUNT_DAYS_CAP);
  assert.equal((await read(e, '?days=0')).status, 400);
});

test('the admin read needs the admin token', async () => {
  const e = env();
  for (const auth of [null, 'Bearer nope', TOKEN]) assert.equal((await read(e, '', auth)).status, 401, String(auth));
  assert.equal((await read(env({ ADMIN_TOKEN: undefined }), '', `Bearer ${TOKEN}`)).status, 401);
});

test('closing a day drops its count_nets and earlier ones; the counts stay', async () => {
  const e = env({ IP_SALT: 'salt' });
  await count(e, { kind: 'dive' }, { ip: '203.0.113.7', now: NOV15 });
  await count(e, { kind: 'dive' }, { ip: '203.0.113.7', now: NOV16 });
  const r = await handle(new Request('https://w.test/admin/days/2026-11-15/close', { method: 'POST', headers: { authorization: `Bearer ${TOKEN}` } }), e, NOV16);
  assert.equal(r.status, 200);
  assert.deepEqual((await e.DB.prepare('SELECT day FROM count_nets').all()).results, [{ day: '2026-11-16' }]);
  assert.equal((await rows(e)).length, 2);
});

test('schema.sql and the migration both create the count tables', () => {
  const schema = readFileSync(new URL('../../server/schema.sql', import.meta.url), 'utf8');
  const mig = readFileSync(new URL('../../server/migrations/2026-11-16-counts.sql', import.meta.url), 'utf8');
  for (const t of ['day_counts', 'count_nets']) {
    assert.match(schema, new RegExp(`CREATE TABLE IF NOT EXISTS ${t} \\(`));
    assert.match(mig, new RegExp(`CREATE TABLE IF NOT EXISTS ${t} \\(`));
  }
});
