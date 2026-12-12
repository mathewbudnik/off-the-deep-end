// Counting the loop (viral loop V9, src/counts.js has the kinds): day counters, no personal data.
//   POST /counts {kind, src}   adds one to (board day, kind, src). No account needed. 200 { counted: true | false }; 400 for an unknown kind.
//        Bounded per network: at most COUNT_NET_CAP of one (kind, src) a day from one network, keyed like the ranked cap (runs.js netKey:
//        a salted hash of the day and the network, never the address). Without IP_SALT or an address there is no cap. Over it: counted false.
//   GET  /admin/counts?days=14 behind the admin token: the last `days` board days (cap 90), newest first:
//        { days: [{ day, dives, returns, returnRate, shares: { dare, clip, invite, total }, opens: { r, lab, watch, total },
//                   linkDives: { r, lab, watch, total }, orient: { done, skip, total }, depth3, ends: { 1..6, clear, total }, again }] }   returnRate: returns / the day before's dives (3 places), null with none.
//   count_nets rows are only good for their day's cap: POST /admin/days/:day/close deletes the ones before it (admin.js).
import { route, json } from './router.js';
import { isAdmin } from './admin.js';
import { netKey } from './runs.js';
import { boardDayKey } from '../../src/clock.js';
import { COUNT_KINDS, validCount, prevDay } from '../../src/counts.js';

export const COUNT_NET_CAP = 20;
export const COUNT_DAYS_CAP = 90;

route('POST', '/counts', async ({ request, env, now }) => {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'invalid' }, 400); }
  const kind = body?.kind, src = body?.src ?? '';
  if (typeof kind !== 'string' || typeof src !== 'string' || !validCount(kind, src)) return json({ error: 'invalid' }, 400);
  const day = boardDayKey(now);
  const ip = request.headers.get('cf-connecting-ip');
  if (env.IP_SALT && ip) {
    const key = `${await netKey(env.IP_SALT, day, ip)}|${kind}|${src}`;
    const n = await env.DB.prepare('SELECT n FROM count_nets WHERE day = ? AND key = ?').bind(day, key).first('n');
    if ((n ?? 0) >= COUNT_NET_CAP) return { counted: false };
    await env.DB.prepare('INSERT INTO count_nets (day, key, n) VALUES (?, ?, 1) ON CONFLICT(day, key) DO UPDATE SET n = n + 1').bind(day, key).run();
  }
  await env.DB.prepare('INSERT INTO day_counts (day, kind, src, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, kind, src) DO UPDATE SET n = n + 1')
    .bind(day, kind, src).run();
  return { counted: true };
});

const group = (kind, at) => {
  const out = Object.fromEntries(COUNT_KINDS[kind].map((s) => [s, at(kind, s)]));
  return { ...out, total: Object.values(out).reduce((a, b) => a + b, 0) };
};

route('GET', '/admin/counts', async ({ request, env, now, url }) => {
  if (!isAdmin(request, env)) return json({ error: 'unauthorized' }, 401);
  const q = url.searchParams.get('days');
  const n = q === null ? 14 : Number(q);
  if (!Number.isInteger(n) || n < 1) return json({ error: 'invalid' }, 400);
  const days = [boardDayKey(now)];
  while (days.length < Math.min(n, COUNT_DAYS_CAP) + 1) days.push(prevDay(days.at(-1))); // one more: the oldest day's return rate needs its day before
  const { results } = await env.DB.prepare('SELECT day, kind, src, n FROM day_counts WHERE day >= ? AND day <= ?').bind(days.at(-1), days[0]).all();
  const at = (day) => (kind, src) => results.find((r) => r.day === day && r.kind === kind && r.src === src)?.n ?? 0;
  return {
    days: days.slice(0, -1).map((day) => {
      const c = at(day), dives = c('dive', ''), returns = c('return', ''), before = at(prevDay(day))('dive', '');
      return { day, dives, returns, returnRate: before ? Math.round((returns / before) * 1000) / 1000 : null,
        shares: group('share', c), opens: group('open', c), linkDives: group('link_dive', c), orient: group('orient', c), depth3: c('depth', '3'), ends: group('end', c), again: c('again', '') };
    }),
  };
});
