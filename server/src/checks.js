// Cheap checks on a finished run, before any replay (the replay is Task 12's). Dependency-free beyond the shared sim tables.
//   checkRun(run, now) -> { ok: true } | { ok: false, reason }
//   run = { ticket_at (ms), result (src/game.js finish() shape) }
//   timeCheck(run, tier, timeAlive, now) -> reason | null   the two time rules alone (checkpoints run these on their own values)
// The run's sim version is not checked here: the ticket was on the Worker's version, and the verifier replays each run on its own.
// Rules, in order: time alive fits in the wall time since the ticket, plus 5 s
// of slack (wall_time); time alive covers the floors below the one reached, 25 s for each timed floor and nothing for a boss floor
// (6 and the endless boss tiers end when the boss dies) (too_fast); every build id is a real augment (unknown_id) at level 1-3
// (bad_level); the levels add up to no more than the picks in result.path plus 1, a reel pick counting 2 since a
// higher-tier reel gives up to one extra level (rarity is power, src/offers.js offerGain) (too_many_levels).
import { getAugment } from '../../src/augments.js';
import { TIER_SECONDS, isBossTier } from '../../src/waves.js';

const SLACK_SECONDS = 5;

// The least time alive that reaches `tier`: TIER_SECONDS per non-boss floor below it.
function minTime(tier) {
  let t = 0;
  for (let f = 1; f < tier; f++) if (!isBossTier(f)) t += TIER_SECONDS;
  return t;
}

export function timeCheck(run, tier, timeAlive, now) {
  if (timeAlive > (now.getTime() - run.ticket_at) / 1000 + SLACK_SECONDS) return 'wall_time';
  if (timeAlive < minTime(tier)) return 'too_fast';
  return null;
}

export function checkRun(run, now) {
  const r = run.result, stats = r.stats;
  const late = timeCheck(run, r.endless?.tier ?? r.tierReached, stats.time, now);
  if (late) return { ok: false, reason: late };
  const levels = stats.levels;
  const ids = new Set([...r.build, ...Object.keys(levels)]);
  let total = 0;
  for (const id of ids) {
    if (!getAugment(id)) return { ok: false, reason: 'unknown_id' };
    const lvl = levels[id];
    if (!Number.isInteger(lvl) || lvl < 1 || lvl > 3) return { ok: false, reason: 'bad_level' };
    total += lvl;
  }
  const picks = r.path.filter((p) => p && p.pick != null);
  const most = picks.reduce((n, p) => n + (p.source === 'reel' ? 2 : 1), 0);
  if (total > most + 1) return { ok: false, reason: 'too_many_levels' };
  return { ok: true };
}
