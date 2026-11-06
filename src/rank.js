// Daily leaderboard sort key. Dependency-free so the Cloudflare Worker can import it too. Higher tier ranks higher; on the
// boss floor a filed report (killed) beats a death, and a faster clear beats a slower one; otherwise longer alive wins.
// Tiers 1-6 are the main floors (6 is the boss floor), 7+ are endless (6/6 +N is tier 6+N).

// [tier, killedFlag, tiebreak]: each slot compares higher-is-better.
export function rankOf({ tier, killed, timeAlive, clearTime }) {
  if (tier >= 7) return [tier, 1, timeAlive];
  if (tier === 6 && killed) return [6, 1, -clearTime];
  return [tier, 0, timeAlive];
}

// Negative when a ranks higher than b, positive when lower, 0 when tied.
export function compareRank(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return b[i] - a[i];
  return 0;
}

// A finished run's sort key (see src/game.js finish() for the result shape).
export function rankOfResult(result) {
  return rankOf({
    tier: result.endless?.tier ?? result.tierReached,
    killed: result.clearTime != null,
    timeAlive: result.stats.time,
    clearTime: result.clearTime,
  });
}
