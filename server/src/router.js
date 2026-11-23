// Daily board router (no imports from index.js, so route modules can import it without a cycle): a small method+path router, JSON helpers and CORS for the Pages origin (env.ORIGIN).
// Route modules push [method, pattern, handler] into `routes`; patterns support `:param` segments. A handler gets
// ({ request, env, now, params, url }) and returns a Response (use json()) or a plain object (sent as 200 JSON).

export const routes = [];

export function route(method, pattern, handler) {
  routes.push([method, pattern, handler]);
}

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
}

function match(pattern, path) {
  const a = pattern.split('/'), b = path.split('/');
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) {
      if (!b[i]) return null;
      try { params[a[i].slice(1)] = decodeURIComponent(b[i]); } catch { return null; }
    } else if (a[i] !== b[i]) return null;
  }
  return params;
}

// env.ORIGIN is a comma list of allowed origins; an entry like https://*.trycloudflare.com allows any one subdomain there (the playtest
// tunnel's address changes each restart, 2026-11-19). A listed origin is echoed back; any other request gets the first exact entry, so a
// browser on an unlisted site is still refused. Never *.
export function corsOrigin(allowed, origin) {
  const list = String(allowed || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = (e) => {
    if (!origin) return false;
    if (!e.includes('*.')) return e === origin;
    const [scheme, host] = e.split('://*.');
    const m = /^([a-z]+):\/\/([a-z0-9-]+)\.(.+)$/i.exec(origin);
    return !!m && m[1] === scheme && m[3] === host;
  };
  if (list.some(ok)) return origin;
  return list.find((e) => !e.includes('*')) ?? null;
}

function withCors(res, env, request) {
  const h = new Headers(res.headers);
  const allow = corsOrigin(env.ORIGIN, request?.headers?.get('origin'));
  if (allow) h.set('access-control-allow-origin', allow);
  h.set('access-control-allow-methods', 'GET, POST, OPTIONS');
  h.set('access-control-allow-headers', 'authorization, content-type');
  h.set('vary', 'Origin');
  return new Response(res.body, { status: res.status, headers: h });
}

route('GET', '/health', () => ({ ok: true }));

// Rate limits (launch plan L6, 2026-11-23): Workers rate-limit bindings keyed by the caller's address, one per kind of request.
// New accounts are the tightest (name squatting, account farming), other writes next (a run posts a checkpoint per floor), reads loosest.
// Limits live in wrangler.toml [[ratelimits]]; a missing binding (tests, local dev) or a missing address means no limit.
export function limiterFor(env, method, path) {
  if (method === 'POST' && path === '/accounts') return env.RL_ACCOUNTS;
  if (method === 'POST') return env.RL_WRITE;
  return env.RL_READ;
}
async function limited(request, env, path) {
  const rl = limiterFor(env, request.method, path), ip = request.headers.get('cf-connecting-ip');
  if (!rl || !ip) return false;
  try { return !(await rl.limit({ key: ip })).success; } catch { return false; } // a limiter outage never takes the board down
}

export async function handle(request, env, now = new Date()) {
  if (request.method === 'OPTIONS') return withCors(new Response(null, { status: 204 }), env, request);
  const url = new URL(request.url);
  if (await limited(request, env, url.pathname)) return withCors(json({ error: 'rate_limited' }, 429, { 'retry-after': '60' }), env, request);
  let res = json({ error: 'not_found' }, 404);
  for (const [method, pattern, handler] of routes) {
    if (method !== request.method) continue;
    const params = match(pattern, url.pathname);
    if (!params) continue;
    try {
      const out = await handler({ request, env, now, params, url });
      res = out instanceof Response ? out : json(out);
    } catch (e) {
      console.error(e);
      res = json({ error: 'server_error' }, 500);
    }
    break;
  }
  return withCors(res, env, request);
}
