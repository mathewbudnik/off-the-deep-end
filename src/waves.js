// BALANCE (Task 12, tuned with src/harness.js, tests/balance.test.js: 30 days from 2026-10-01 x 2 seeds, dt 1/20)
//   Tuned values: PRICES common 2 / rare 3 / prismatic 6 / mythic 250 (rare and prismatic augments carry their own
//   prices of 3-4 and 6-7, so only common and mythic follow PRICES); coins swarmer 1, runner 1, tank 2, shooter 1,
//   boss 10; boss hp 1500; tier spawn base 1.5 + 0.2 per tier; hpMult 2^(tier-1); dmgMult 1.22^(tier-1) (was 1.2 before the level-scaling fix made augments stronger).
//   Overtime: spawn rate 3 + t/8 per second (single ramp), hp and damage double every 16 s.
//   Measured: random median tier 3, 0% clear; clear rate greedyCheap 22%, saveForBig 37%;
//   median session (clearTime + 40 s lab + 7 x 10 s shops) about 450-455 s; overtime deaths (cap lifted to 2000 s)
//   at about 105-152 s for all clearing builds including the god build; the 180 s cap is only a backstop.
// Waves: tier plans, the final boss wave and overtime escalation. Pure data plus rate functions.
//
// Shapes (documented decision):
//   tierPlan(key, tier)  -> { spawnRate(t), mix: {type: weight}, hpMult, dmgMult }
//   finalWave(key)       -> same shape, tier FINAL_TIER, plus `spawns: [{type:"boss", at}]`.
//                           Exactly one boss, scheduled at a fixed time; the boss is never in `mix`.
//   overtimePlan(t)      -> { spawnRate(), hpMult, dmgMult } where t = seconds of overtime.
//   pickType(rng, mix)   -> weighted pick of a type key from a {type: weight} mix.
//
// spawnRate(t) is enemies per second, t in seconds since the start of the wave or overtime.
// Tier plans use seed rngFor(key, "waves"+tier), which only decides the mix (day-to-day variety);
// rates and multipliers are fixed per tier. Numbers are starting values; Task 12 tunes them.
import { rngFor } from "./rng.js";

export const TIER_SECONDS = 40;
export const FINAL_TIER = 8;
export const OVERTIME_MAX_SECONDS = 180;

const OVERTIME_DOUBLE_SECONDS = 16;
export const FINAL_GRACE_SECONDS = 90; // final tier: escalation starts this long after TIER_SECONDS
const BOSS_AT = TIER_SECONDS / 2;

// Cool colours only (green, teal, cyan): no warm or purple hues.
export const ENEMY_TYPES = {
  swarmer: { hp: 20, speed: 70, damage: 8, radius: 9, coins: 1, xp: 1, colour: "#5ee89a" },
  runner: { hp: 14, speed: 130, damage: 6, radius: 7, coins: 1, xp: 2, colour: "#3fd6c8" },
  tank: { hp: 90, speed: 40, damage: 15, radius: 16, coins: 2, xp: 5, colour: "#2fb3d6" },
  shooter: { hp: 30, speed: 55, damage: 7, radius: 10, coins: 1, xp: 3, colour: "#7cf5b0", ranged: true, range: 220, fireEvery: 1.8 },
  boss: { hp: 1500, speed: 45, damage: 25, radius: 34, coins: 10, xp: 50, colour: "#18a8a0" },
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
  const base = 1.5 + 0.2 * (tier - 1);
  return {
    spawnRate: (t) => base * (1 + 0.5 * clamp(t, 0, TIER_SECONDS) / TIER_SECONDS),
    mix: mixFor(rng, tier),
    hpMult: Math.pow(2, tier - 1),
    dmgMult: Math.pow(1.24, tier - 1),
  };
}

export function finalWave(key) {
  return { ...tierPlan(key, FINAL_TIER), spawns: [{ type: "boss", at: BOSS_AT }] };
}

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
