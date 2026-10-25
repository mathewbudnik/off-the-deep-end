// BALANCE: v2 stage 1 starting values, see Task 11 (retune there; the shapes are fixed).
//   30 s tiers, hp x1.45 and damage x1.18 per tier, spawn base 1.0 + 0.15 per tier, enemy cap 12 -> 20, burst of 5.
// Waves: tier plans, boss waves and overtime escalation. Pure data plus rate functions.
//
// Shapes (documented decision):
//   tierPlan(key, tier)  -> { spawnRate(t), mix: {type: weight}, hpMult, dmgMult, cap, burst }
//   bossWave(key, tier)  -> same shape, plus `spawns: [{type:"boss", at}]`.
//                           Exactly one boss, scheduled at BOSS_AT; the boss is never in `mix`.
//   finalWave(key)       -> bossWave(key, FINAL_TIER) (alias until Task 8).
//   isBossTier(tier)     -> true for the final tier and every ENDLESS_BOSS_EVERY tiers after it.
//   lungerFrom(key)      -> first tier (2..4) whose mix includes lungers.
//   overtimePlan(t)      -> { spawnRate(), hpMult, dmgMult } where t = seconds of overtime.
//   pickType(rng, mix)   -> weighted pick of a type key from a {type: weight} mix.
//
// spawnRate(t) is enemies per second, t in seconds since the start of the wave or overtime.
// Tier plans use seed rngFor(key, "waves"+tier), which only decides the mix (day-to-day variety);
// rates and multipliers are fixed per tier.
import { rngFor } from "./rng.js";

export const TIER_SECONDS = 30;
export const FINAL_TIER = 8;
export const OVERTIME_MAX_SECONDS = 180;

const OVERTIME_DOUBLE_SECONDS = 16;
export const FINAL_GRACE_SECONDS = 90; // final tier: escalation starts this long after TIER_SECONDS
export const BOSS_AT = 15;
export const ENDLESS_BOSS_EVERY = 5;

// Cool colours only (green, teal, cyan): no warm or purple hues.
export const ENEMY_TYPES = {
  swarmer: { hp: 25, speed: 75, damage: 8, radius: 9, coins: 2, xp: 1, colour: "#5ee89a" },
  runner: { hp: 18, speed: 135, damage: 6, radius: 7, coins: 2, xp: 2, colour: "#3fd6c8" },
  lunger: { hp: 30, speed: 55, damage: 6, radius: 10, coins: 4, xp: 3, colour: "#2fd6b8", lunge: { range: 140, windup: 0.6, speed: 430, time: 0.32, recover: 0.9, damage: 22 } },
  marked: { hp: 120, speed: 70, damage: 0, radius: 11, coins: 10, xp: 5, colour: "#b8fff0", flees: true },
  boss: { hp: 1500, speed: 45, damage: 25, radius: 34, coins: 40, xp: 50, colour: "#18a8a0" },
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

export const lungerFrom = (key) => 2 + Math.floor(rngFor(key, "lunger")() * 3);

// Mix for a tier: swarmers and runners throughout, lungers unlock at lungerFrom(key), all with seeded weights.
function mixFor(key, rng, tier) {
  const mix = tier === 1 ? { swarmer: 6, runner: 2 } : { swarmer: Math.max(3, 7 - tier), runner: 1 + Math.floor(rng() * 3) };
  if (tier >= lungerFrom(key)) mix.lunger = 2 + Math.floor(rng() * 3);
  return mix;
}

export function tierPlan(key, tier) {
  const rng = rngFor(key, "waves" + tier);
  const base = 1.0 + 0.15 * (tier - 1);
  return {
    spawnRate: (t) => base * (1 + 0.5 * clamp(t, 0, TIER_SECONDS) / TIER_SECONDS),
    mix: mixFor(key, rng, tier),
    hpMult: Math.pow(1.45, tier - 1),
    dmgMult: Math.pow(1.18, tier - 1),
    cap: Math.min(20, 12 + 2 * (tier - 1)),
    burst: 5,
  };
}

export function bossWave(key, tier) {
  return { ...tierPlan(key, tier), spawns: [{ type: "boss", at: BOSS_AT }] };
}

export const finalWave = (key) => bossWave(key, FINAL_TIER);

export const isBossTier = (tier) => tier === FINAL_TIER || (tier > FINAL_TIER && (tier - FINAL_TIER) % ENDLESS_BOSS_EVERY === 0);

// Final-tier time backstop: once the final tier's clock passes TIER_SECONDS + FINAL_GRACE_SECONDS (boss still
// alive), newly spawned enemies get hp and damage multiplied by 2^(seconds past that point / 16), the same
// doubling as overtime, so a stalled boss fight always ends. Returns 1 before then.
export function finalEscalation(tierT) {
  const over = tierT - (TIER_SECONDS + FINAL_GRACE_SECONDS);
  return over > 0 ? Math.pow(2, over / OVERTIME_DOUBLE_SECONDS) : 1;
}

// t = seconds into overtime. The spawn rate is a function of t alone (the world rebuilds the plan every
// frame), so it ramps once, linearly; hp and damage double every OVERTIME_DOUBLE_SECONDS.
// spawnRate takes no argument.
export function overtimePlan(t) {
  const scale = Math.pow(2, t / OVERTIME_DOUBLE_SECONDS);
  const rate = 3 + t / 8;
  return {
    spawnRate: () => rate,
    hpMult: scale,
    dmgMult: scale,
  };
}
