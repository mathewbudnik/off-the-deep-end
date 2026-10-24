// Waves: tier plans, the final boss wave and overtime escalation. Pure data plus rate functions.
//
// Shapes (documented decision):
//   tierPlan(key, tier)  -> { spawnRate(t), mix: {type: weight}, hpMult, dmgMult }
//   finalWave(key)       -> same shape, tier FINAL_TIER, plus `spawns: [{type:"boss", at}]`.
//                           Exactly one boss, scheduled at a fixed time; the boss is never in `mix`.
//   overtimePlan(t)      -> { spawnRate(t), hpMult, dmgMult } where t = seconds of overtime.
//   pickType(rng, mix)   -> weighted pick of a type key from a {type: weight} mix.
//
// spawnRate(t) is enemies per second, t in seconds since the start of the wave or overtime.
// Tier plans use seed rngFor(key, "waves"+tier), which only decides the mix (day-to-day variety);
// rates and multipliers are fixed per tier. Numbers are starting values; Task 12 tunes them.
import { rngFor } from "./rng.js";

export const TIER_SECONDS = 40;
export const FINAL_TIER = 8;
export const OVERTIME_MAX_SECONDS = 180;

const OVERTIME_DOUBLE_SECONDS = 30;
const BOSS_AT = TIER_SECONDS / 2;

// Cool colours only (green, teal, cyan): no warm or purple hues.
export const ENEMY_TYPES = {
  swarmer: { hp: 20, speed: 70, damage: 8, radius: 9, coins: 1, xp: 1, colour: "#5ee89a" },
  runner: { hp: 14, speed: 130, damage: 6, radius: 7, coins: 1, xp: 2, colour: "#3fd6c8" },
  tank: { hp: 90, speed: 40, damage: 15, radius: 16, coins: 3, xp: 5, colour: "#2fb3d6" },
  shooter: { hp: 30, speed: 55, damage: 7, radius: 10, coins: 2, xp: 3, colour: "#7cf5b0", ranged: true, range: 220, fireEvery: 1.8 },
  boss: { hp: 2500, speed: 45, damage: 25, radius: 34, coins: 30, xp: 50, colour: "#18a8a0" },
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Weighted choice. Iterates keys in insertion order so the result depends only on rng and mix.
export function pickType(rng, mix) {
  const types = Object.keys(mix);
  const total = types.reduce((s, type) => s + mix[type], 0);
  let r = rng() * total;
  for (const type of types) {
    r -= mix[type];
    if (r < 0 && mix[type] > 0) return type;
  }
  return types.filter((type) => mix[type] > 0).pop();
}

// Mix for a tier: swarmers throughout, other types unlock by tier with seeded weights.
function mixFor(rng, tier) {
  const mix = { swarmer: tier === 1 ? 8 : Math.max(3, 7 - tier) };
  if (tier >= 2) mix.runner = 1 + Math.floor(rng() * 3);
  if (tier >= 3) mix.shooter = 1 + Math.floor(rng() * 2);
  if (tier >= 4) mix.tank = 1 + Math.floor(rng() * 2);
  return mix;
}

export function tierPlan(key, tier) {
  const rng = rngFor(key, "waves" + tier);
  const base = 0.8 + 0.25 * (tier - 1);
  return {
    spawnRate: (t) => base * (1 + 0.5 * clamp(t, 0, TIER_SECONDS) / TIER_SECONDS),
    mix: mixFor(rng, tier),
    hpMult: Math.pow(1.35, tier - 1),
    dmgMult: Math.pow(1.15, tier - 1),
  };
}

export function finalWave(key) {
  return { ...tierPlan(key, FINAL_TIER), spawns: [{ type: "boss", at: BOSS_AT }] };
}

// t = seconds into overtime. Rate rises with t and ramps gently with s (seconds since this plan's t).
export function overtimePlan(t) {
  const scale = Math.pow(2, t / OVERTIME_DOUBLE_SECONDS);
  return {
    spawnRate: (s) => (2 + t / 15) * (1 + clamp(s, 0, 60) / 60),
    hpMult: scale,
    dmgMult: scale,
  };
}
