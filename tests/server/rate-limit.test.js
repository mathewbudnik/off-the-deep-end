// Rate limits (launch plan L6): each kind of request goes through its own limiter, keyed by the caller's address; a refused call is a 429
// with CORS headers, and no binding, no address or a limiter error means no limit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';

const limiter = (allow) => { const keys = []; return { keys, limit: async ({ key }) => { keys.push(key); return { success: allow(keys.length) }; } }; };
const env = (extra) => ({ DB: d1(), ORIGIN: 'https://x.test', SIM_VERSION: 'abc123def456', ...extra });
const get = (e, ip = '203.0.113.7') => handle(new Request('https://w.test/health', { headers: { origin: 'https://x.test', ...(ip ? { 'cf-connecting-ip': ip } : {}) } }), e);
const newAccount = (e, ip = '203.0.113.7') => handle(new Request('https://w.test/accounts', { method: 'POST',
  body: JSON.stringify({ username: 'diver1', secret: 'ab'.repeat(32) }), headers: { 'cf-connecting-ip': ip } }), e);

test('a read over the limit is a 429 with retry-after and CORS; under it passes', async () => {
  const RL_READ = limiter((n) => n <= 2);
  const e = env({ RL_READ });
  assert.equal((await get(e)).status, 200);
  assert.equal((await get(e)).status, 200);
  const r = await get(e);
  assert.equal(r.status, 429);
  assert.equal(r.headers.get('retry-after'), '60');
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://x.test');
  assert.deepEqual(RL_READ.keys, ['203.0.113.7', '203.0.113.7', '203.0.113.7']);
});

test('POST /accounts uses its own limiter, not the write or read one', async () => {
  const RL_ACCOUNTS = limiter(() => false), RL_WRITE = limiter(() => true), RL_READ = limiter(() => true);
  const r = await newAccount(env({ RL_ACCOUNTS, RL_WRITE, RL_READ }));
  assert.equal(r.status, 429);
  assert.equal(RL_ACCOUNTS.keys.length, 1);
  assert.equal(RL_WRITE.keys.length + RL_READ.keys.length, 0);
});

test('no binding, no address or a limiter that throws: no limit', async () => {
  assert.equal((await get(env({}))).status, 200);
  assert.equal((await get(env({ RL_READ: limiter(() => false) }), null)).status, 200);
  assert.equal((await get(env({ RL_READ: { limit: async () => { throw new Error('down'); } } }))).status, 200);
});
