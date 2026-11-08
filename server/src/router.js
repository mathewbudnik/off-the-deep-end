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

function withCors(res, env) {
  const h = new Headers(res.headers);
  if (env.ORIGIN) h.set('access-control-allow-origin', env.ORIGIN);
  h.set('access-control-allow-methods', 'GET, POST, OPTIONS');
  h.set('access-control-allow-headers', 'authorization, content-type');
  h.set('vary', 'Origin');
  return new Response(res.body, { status: res.status, headers: h });
}

route('GET', '/health', () => ({ ok: true }));

export async function handle(request, env, now = new Date()) {
  if (request.method === 'OPTIONS') return withCors(new Response(null, { status: 204 }), env);
  const url = new URL(request.url);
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
  return withCors(res, env);
}
