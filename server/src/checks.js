// Cheap checks on a finished run, before any replay (the replay is Task 12's). Dependency-free beyond the shared sim tables.
//   checkRun(run, now) -> { ok: true } | { ok: false, reason }
//   run = { ticket_at (ms), sim_version, day_version (the days row's sim_version), result (src/game.js finish() shape) }
// Rules, in order: the run's sim version is the day's (sim_version); time alive fits in the wall time since the ticket, plus 5 s
// of slack (wall_time); time alive covers the floors reached, 25 s each below the boss floor plus 25 s per endless floor past the
// first (too_fast); every build id is a real augment (unknown_id) at level 1-3 (bad_level); the levels add up to no more than
// the picks in result.path plus 1 (too_many_levels).
import { getAugment } from '../../src/augments.js';
import { TIER_SECONDS, FINAL_TIER } from '../../src/waves.js';

const SLACK_SECONDS = 5;

export function checkRun(run, now) {
  const r = run.result, stats = r.stats;
  if (run.sim_version !== run.day_version) return { ok: false, reason: 'sim_version' };
  if (stats.time > (now.getTime() - run.ticket_at) / 1000 + SLACK_SECONDS) return { ok: false, reason: 'wall_time' };
  const tier = r.endless?.tier ?? r.tierReached;
  const floor = (Math.min(tier, FINAL_TIER) - 1) * TIER_SECONDS + (tier > FINAL_TIER ? (tier - FINAL_TIER - 1) * TIER_SECONDS : 0);
  if (stats.time < floor) return { ok: false, reason: 'too_fast' };
  const levels = stats.levels;
  const ids = new Set([...r.build, ...Object.keys(levels)]);
  let total = 0;
  for (const id of ids) {
    if (!getAugment(id)) return { ok: false, reason: 'unknown_id' };
    const lvl = levels[id];
    if (!Number.isInteger(lvl) || lvl < 1 || lvl > 3) return { ok: false, reason: 'bad_level' };
    total += lvl;
  }
  const picks = r.path.filter((p) => p && p.pick != null).length;
  if (total > picks + 1) return { ok: false, reason: 'too_many_levels' };
  return { ok: true };
}
