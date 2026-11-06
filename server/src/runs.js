// Runs: POST /runs/start hands out the one daily ticket (UNIQUE(account_id, day) settles races).
import { route, json } from './router.js';
import { authed } from './accounts.js';
import { boardDayKey } from '../../src/clock.js';

route('POST', '/runs/start', async ({ request, env, now }) => {
  if (!env.SIM_VERSION) return json({ error: 'unavailable' }, 503);  // unset until the promote workflow runs
  const acc = await authed(request, env);
  if (!acc) return json({ error: 'unauthorized' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'invalid' }, 400); }
  const simVersion = body && body.simVersion;
  if (typeof simVersion !== 'string') return json({ error: 'invalid' }, 400);

  const day = boardDayKey(now);
  await env.DB.prepare('INSERT OR IGNORE INTO days (day, sim_version) VALUES (?, ?)').bind(day, env.SIM_VERSION).run();
  const row = await env.DB.prepare('SELECT sim_version FROM days WHERE day = ?').bind(day).first();
  if (row.sim_version !== simVersion) return json({ reload: true }, 409);

  const runId = crypto.randomUUID();
  try {
    await env.DB.prepare("INSERT INTO runs (id, account_id, day, sim_version, ticket_at, status) VALUES (?, ?, ?, ?, ?, 'started')")
      .bind(runId, acc.id, day, row.sim_version, now.getTime()).run();
  } catch (e) {
    if (String(e && e.message).includes('UNIQUE constraint failed: runs.account_id')) return json({ practice: true }, 409);
    throw e;
  }
  return json({ runId, day }, 201);
});
