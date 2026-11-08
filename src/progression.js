import * as M from "./dmath.js";
// Progression: XP curve, automatic player levels, and per-level stat bonuses.
//
// xpForLevel(L) is the total XP needed to *reach* level L. Level 1 is the
// starting level and needs no XP, so levelFromXp(0) === 1 even though
// xpForLevel(1) === 20 (the formula is not used for level 1).

const MAX_LEVEL = 200;

// Total XP needed to reach `level`.
export function xpForLevel(level) {
  return Math.round(20 * M.pow(level, 1.5));
}

// Highest level whose threshold is at or below `xp`. Level 1 needs 0 XP.
export function levelFromXp(xp) {
  let level = 1;
  while (level < MAX_LEVEL && xpForLevel(level + 1) <= xp) level++;
  return level;
}

// Mods granted by the player's level: +4% damage and no health (hearts come from augments).
export function levelStats(level) {
  const n = Math.max(0, (level | 0) - 1);
  return { damagePct: 0.04 * n, maxHp: 0 };
}

// Default XP per enemy type, used when an enum string is passed instead of an enemy object.
const DEFAULT_XP = { swarmer: 1, runner: 2, tank: 5, shooter: 3, boss: 50 };

// XP awarded for killing an enemy. Accepts an enemy-type string or an object with an `xp` field.
export function xpForKill(enemyType) {
  if (enemyType && typeof enemyType === "object") return enemyType.xp ?? 1;
  return DEFAULT_XP[enemyType] ?? 1;
}
