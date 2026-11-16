// Accounts: unique case-insensitive usernames, a hashed device secret, bearer auth.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';
import { authed, validUsername } from '../../server/src/accounts.js';
import { blocklist } from '../../server/src/blocklist.js';

const secret = 'ab'.repeat(32);
const mk = (body) => new Request('https://w.test/accounts', {
  method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body),
  headers: { 'content-type': 'application/json' } });
const env = () => ({ DB: d1(), ORIGIN: 'https://x.test' });

test('Mat is accepted, then mat is taken', async () => {
  const e = env();
  const a = await handle(mk({ username: 'Mat', secret }), e);
  assert.equal(a.status, 201);
  const body = await a.json();
  assert.equal(body.username, 'Mat');
  assert.ok(body.id);
  const b = await handle(mk({ username: 'mat', secret: 'cd'.repeat(32) }), e);
  assert.equal(b.status, 409);
  assert.deepEqual(await b.json(), { error: 'taken' });
});

test('invalid usernames, secrets and bodies get 400', async () => {
  const e = env();
  for (const username of ['ab', 'a b', 'x'.repeat(17), `my${blocklist[0].toUpperCase()}name`]) {
    const r = await handle(mk({ username, secret }), e);
    assert.equal(r.status, 400, username);
    assert.deepEqual(await r.json(), { error: 'invalid' });
  }
  assert.equal((await handle(mk({ username: 'okname', secret: 'short' }), e)).status, 400);
  assert.equal((await handle(mk({ username: 'okname', secret: 'AB'.repeat(32) }), e)).status, 400);
  assert.equal((await handle(mk('{nope'), e)).status, 400);
  assert.equal(validUsername('Mat_1-x'), false);
  assert.equal(validUsername('Mat_1x'), true);
});

test('authed returns the account for the right secret, null otherwise', async () => {
  const e = env();
  const { id } = await (await handle(mk({ username: 'Mat', secret }), e)).json();
  const req = (auth) => new Request('https://w.test/x', { headers: auth ? { authorization: auth } : {} });
  const acc = await authed(req(`Bearer ${id}.${secret}`), e);
  assert.equal(acc.id, id);
  assert.equal('key_hash' in acc, false);
  assert.equal(await authed(req(`Bearer ${id}.${'cd'.repeat(32)}`), e), null);
  assert.equal(await authed(req(`Bearer nope.${secret}`), e), null);
  assert.equal(await authed(req('Bearer garbage'), e), null);
  assert.equal(await authed(req(), e), null);
});

test('the secret is never stored in plain text', async () => {
  const e = env();
  await handle(mk({ username: 'Mat', secret }), e);
  const row = await e.DB.prepare('SELECT key_hash FROM accounts').first();
  assert.notEqual(row.key_hash, secret);
  assert.match(row.key_hash, /^[0-9a-f]{64}$/);
});

// Viral loop V1: a guest dives under a given name (Subject_1234) and may swap it for a chosen one, once.
test('a given name can be renamed once; a chosen name cannot', async () => {
  const e = env();
  const named = (id, s, username) => handle(new Request('https://w.test/me/name', { method: 'POST', body: JSON.stringify({ username }),
    headers: { 'content-type': 'application/json', authorization: `Bearer ${id}.${s}` } }), e);
  const guest = await (await handle(mk({ username: 'Subject_1234', secret, given: true }), e)).json();
  const other = await (await handle(mk({ username: 'Taken', secret: 'cd'.repeat(32) }), e)).json();
  assert.equal((await named(guest.id, secret, 'taken')).status, 409, 'a name someone holds');
  assert.equal((await named(guest.id, secret, 'a b')).status, 400);
  const r = await named(guest.id, secret, 'Diver_Ace');
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { username: 'Diver_Ace' });
  assert.deepEqual(await (await named(guest.id, secret, 'Again')).json(), { error: 'named' }, 'only once');
  assert.equal((await named(other.id, 'cd'.repeat(32), 'Renamed')).status, 409, 'a chosen name stays');
  assert.equal((await named(other.id, secret, 'Renamed')).status, 401);
  const row = await e.DB.prepare('SELECT username_lc FROM accounts WHERE id = ?').bind(guest.id).first();
  assert.equal(row.username_lc, 'diver_ace');
});
