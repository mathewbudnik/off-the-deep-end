// Accounts: POST /accounts makes a username + device secret (only the SHA-256 is stored); authed() checks `Authorization: Bearer <id>.<secret>`.
// { given: true } marks a name the game gave a guest (Subject_1234, viral loop V1): no one has to name themself before their first dive.
// POST /me/name { username } renames a given name, once; a chosen name is kept (409 named).
import { route, json } from './router.js';
import { blocklist } from './blocklist.js';

const SECRET_RE = /^[0-9a-f]{64}$/;

export function validUsername(name) {
  if (typeof name !== 'string' || !/^[A-Za-z0-9_]{3,16}$/.test(name)) return false;
  const lc = name.toLowerCase();
  return !blocklist.some((w) => lc.includes(w));
}

async function sha256Hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function authed(request, env) {
  const m = /^Bearer ([^.\s]+)\.([0-9a-f]{64})$/.exec(request.headers.get('authorization') || '');
  if (!m) return null;
  const acc = await env.DB.prepare('SELECT id, username, created_at, key_hash FROM accounts WHERE id = ?').bind(m[1]).first();
  if (!acc || !safeEqual(acc.key_hash, await sha256Hex(m[2]))) return null;
  return { id: acc.id, username: acc.username, created_at: acc.created_at };
}

route('POST', '/accounts', async ({ request, env, now }) => {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'invalid' }, 400); }
  const { username, secret, given } = body || {};
  if (!validUsername(username) || typeof secret !== 'string' || !SECRET_RE.test(secret)) {
    return json({ error: 'invalid' }, 400);
  }
  const id = crypto.randomUUID();
  try {
    await env.DB.prepare('INSERT INTO accounts (id, username, username_lc, key_hash, created_at, named) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, username, username.toLowerCase(), await sha256Hex(secret), now.getTime(), given === true ? 0 : 1).run();
  } catch (e) {
    if (String(e && e.message).includes('UNIQUE constraint failed')) return json({ error: 'taken' }, 409);
    throw e;
  }
  return json({ id, username }, 201);
});

route('POST', '/me/name', async ({ request, env }) => {
  const acc = await authed(request, env);
  if (!acc) return json({ error: 'unauthorized' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'invalid' }, 400); }
  const username = body?.username;
  if (!validUsername(username)) return json({ error: 'invalid' }, 400);
  const row = await env.DB.prepare('SELECT named FROM accounts WHERE id = ?').bind(acc.id).first();
  if (row?.named !== 0) return json({ error: 'named' }, 409);
  try {
    await env.DB.prepare('UPDATE accounts SET username = ?, username_lc = ?, named = 1 WHERE id = ?').bind(username, username.toLowerCase(), acc.id).run();
  } catch (e) {
    if (String(e && e.message).includes('UNIQUE constraint failed')) return json({ error: 'taken' }, 409);
    throw e;
  }
  return { username };
});
