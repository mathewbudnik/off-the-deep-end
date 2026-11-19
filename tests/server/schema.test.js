// Worker scaffold: the schema applies, one run per account per day, and /health answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';
import './route-fixture.js';

test('schema creates and enforces one run per account per day', async () => {
  const DB = d1();
  const ins = (id) => DB.prepare(
    "INSERT INTO runs (id, account_id, day, status) VALUES (?, 'a1', '2026-11-05', 'started')").bind(id);
  assert.equal((await ins('r1').run()).success, true);
  await assert.rejects(() => ins('r2').run(), /UNIQUE constraint failed/);
  const row = await DB.prepare('SELECT COUNT(*) AS n FROM runs').first();
  assert.equal(row.n, 1);
  assert.equal(await DB.prepare('SELECT COUNT(*) AS n FROM runs').first('n'), 1);
});

test('GET /health returns ok', async () => {
  const res = await handle(new Request('https://x.test/health'), { DB: d1() });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test('CORS: preflight and headers for the Pages origin; unknown route 404', async () => {
  const env = { DB: d1(), ORIGIN: 'https://lab.pages.dev' };
  const pre = await handle(new Request('https://x.test/health', { method: 'OPTIONS' }), env);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), 'https://lab.pages.dev');
  const nf = await handle(new Request('https://x.test/nope'), env);
  assert.equal(pre.headers.get('access-control-allow-methods'), 'GET, POST, OPTIONS');
  assert.equal(pre.headers.get('access-control-allow-headers'), 'authorization, content-type');
  assert.equal(nf.status, 404);
  assert.equal(nf.headers.get('access-control-allow-origin'), 'https://lab.pages.dev');
});

test('batch runs statements together', async () => {
  const DB = d1();
  const r = await DB.batch([
    DB.prepare("INSERT INTO days (day, sim_version) VALUES (?, ?)").bind('d1', 'v'),
    DB.prepare("SELECT * FROM days"),
  ]);
  assert.equal(r[0].meta.changes, 1);
  assert.equal(r[1].results.length, 1);
});

test('CORS: no allow-origin header when ORIGIN is unset (never *)', async () => {
  const res = await handle(new Request('https://x.test/health'), { DB: d1() });
  assert.equal(res.headers.get('access-control-allow-origin'), null);
});

test('a route module importing router.js works alongside index.js (no import cycle)', async () => {
  const res = await handle(new Request('https://x.test/fixture/abc'), { DB: d1() });
  assert.deepEqual(await res.json(), { id: 'abc' });
});

test('CORS: a list of origins; a tunnel wildcard allows one subdomain; anything else gets the first exact origin', async () => {
  const { corsOrigin } = await import('../../server/src/router.js');
  const list = 'https://daily-lab.pages.dev,https://*.trycloudflare.com';
  assert.equal(corsOrigin(list, 'https://tan-derby.trycloudflare.com'), 'https://tan-derby.trycloudflare.com');
  assert.equal(corsOrigin(list, 'https://daily-lab.pages.dev'), 'https://daily-lab.pages.dev');
  assert.equal(corsOrigin(list, 'https://evil.com'), 'https://daily-lab.pages.dev');
  assert.equal(corsOrigin(list, 'https://a.b.trycloudflare.com'), 'https://daily-lab.pages.dev', 'one label only');
  assert.equal(corsOrigin(list, 'http://x.trycloudflare.com'), 'https://daily-lab.pages.dev', 'https only');
  assert.equal(corsOrigin(list, 'https://trycloudflare.com.evil.com'), 'https://daily-lab.pages.dev');
  const res = await handle(new Request('https://x.test/health', { headers: { origin: 'https://q-r.trycloudflare.com' } }), { DB: d1(), ORIGIN: list });
  assert.equal(res.headers.get('access-control-allow-origin'), 'https://q-r.trycloudflare.com');
});
