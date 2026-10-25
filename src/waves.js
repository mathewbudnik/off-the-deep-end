// BALANCE (v2 stage 1, Task 11). Autopilot over 30 days x seeds 1,2 (60 runs per strategy), dt 1/20. Targets: random clears <= 3%;
//   greedyCheap and saveForBig each 3-30%; median distinct augments 6-10 (runs reaching tier 6+); challenge gold 25-60% of earned
//   (greedyCheap + saveForBig); no build >= 36 levels; a mythic-3 god build clears >= 3 of 10 days and dies in endless before 600 s.
//   Start: 30 s tiers, hp x1.45 / dmg x1.18 per tier (final: 1.40 / 1.12), boss hp 1500, kill coins swarmer 2 runner 2 lunger 4, challenge rewards 25-40,
//          SHOP_BASE 60/95/150/260, PRICE_GROWTH 1.2.   Measured: clear random 0 / greedy 10% / saveForBig 0; median augments 11 / 5;
//          challenge share 0.07 (1.7 won per run). Too little challenge gold, saveForBig starved.
//   R1  challenge rewards 80-130 (holdZone 100, noDash 80, untouched 100, hunt 130, frenzy 100, collector 110, closeCall 110, keepAway 130).
//          clear 1.7% / 18% / 1.7%; augments 13 / 12 / 5; share 0.17 (income doubled, too many augments).
//   R2  kill coins swarmer 1, runner 1, lunger 2.   clear 0 / 6.7% / 0; augments 11 / 9 / 4; share 0.39.
//   R3  SHOP_BASE 55/85/110/220.   clear 0 / 1.7% / 0; tier 8 (the boss) was the wall: 11 of 60 greedy runs died there.
//   R4  boss hp 900 (1500 made the final wall too steep), hp growth 1.40 per tier.   clear 1.7% / 10% / 0; share 0.35.
//   R5  dmg growth 1.14 per tier.   clear 1.7% / 13% / 1.7%; augments 12 / 10 / 5; share 0.34 (saveForBig still starves on rerolls and prices).
//   R6  PRICE_GROWTH 1.15.   clear 3.3% / 22% / 3.3%; augments 12 / 11 / 7; share 0.27 (random over the limit, greedy has too many augments).
//   R7  SHOP_BASE 70/100/100/250 (commons and rares scarcer, prismatics cheaper for saveForBig).   FINAL:
//          clear random 1.7% / greedyCheap 10% / saveForBig 10%; median augments (tier 6+) 11 / 9 / 7; challenge share 0.31 (1.8 won per run);
//          max build 23 levels of 36; god build clears 10 of 10 days, endless 96-258 s; median clear 245 s.
//   Review round (3 seeds = 90 runs per strategy; real price ladder rare < prismatic >= 1.25x rare; pooled augments median; income test):
//   F1  SHOP_BASE 70/95/130/250.  clear 1.1% / 11% / 2.2% (saveForBig too low).  F2  reroll cost 10 -> 6 helped (4.4%) but broke the
//       pinned rerollCost(1) = 10 test, reverted.  F3  SHOP_BASE 65/90/120/250: 0 / 13% / 2.2%; greedy augments 10 (on the bound).
//   F4  SHOP_BASE 75/92/125/250 + PRICE_GROWTH 1.12: 1.1% / 14% / 5.6%; augments 12 / 10 / 7.  F5  COIN_GROWTH 1.24: random 4.4%, reverted.
//   F6  SHOP_BASE 85/100/135/270, 105/115/150/300: pricier commons did not lower greedy augments (pods and lab fill) and starved saveForBig.
//   F7  START_CREDITS 8: saveForBig 3.3%, augments 5; reverted.  COIN_GROWTH 1.14: saveForBig 0%; reverted to 1.2.
//   F8  PRICE_GROWTH 1.06: random 2.2% (2 of 90, on the bound).   FINAL: SHOP_BASE 95/110/145/290, PRICE_GROWTH 1.08, COIN_GROWTH 1.2,
//       dmg growth 1.12, rerollCost 10 x scale, START_CREDITS 10:
//       clear random 1.1% (1 of 90) / greedyCheap 11% / saveForBig 5.6%; median augments (tier 6+) 10 / 9 / 7 (random / greedy / saveForBig, n 16/23/15),
//       pooled good 8; challenge share 0.32; median tier income (tiers 1-4) 139, a tier-4 mythic costs 365 = 2.6 tiers; max build 23 levels;
//       god build 10 of 10 clears, endless 207-264 s.
//   Shape of the funnel (greedyCheap, tier died in): 2:2 3:22 4:17 5:4 6:2 7:2 8:5 cleared:6. Early death is decided by the lab build (damage or not);
//   the autopilot underestimates a human, so Mathew's playtest sets the final clear rate.
// Waves: tier plans, boss waves and endless pressure. Pure data plus rate functions.
//
// Shapes (documented decision):
//   tierPlan(key, tier)  -> { spawnRate(t), mix: {type: weight}, hpMult, dmgMult, cap, burst }
//   bossWave(key, tier)  -> same shape, plus `spawns: [{type:"boss", at}]`.
//                           Exactly one boss, scheduled at BOSS_AT; the boss is never in `mix`.
//   isBossTier(tier)     -> true for the final tier and every ENDLESS_BOSS_EVERY tiers after it.
//   lungerFrom(key)      -> first tier (2..4) whose mix includes lungers.
//   endlessPressure(t)   -> { mult, capBonus, speedMult } for t = seconds of endless: flat until ENDLESS_HARD_AFTER, then hp/damage double every 45 s and speed rises 15% per 45 s up to x1.6.
//   pickType(rng, mix)   -> weighted pick of a type key from a {type: weight} mix.
//
// spawnRate(t) is enemies per second, t in seconds since the start of the wave.
// Tier plans use seed rngFor(key, "waves"+tier), which only decides the mix (day-to-day variety);
// rates and multipliers are fixed per tier.
import { rngFor } from "./rng.js";

export const TIER_SECONDS = 30;
export const FINAL_TIER = 8;
export const FINAL_GRACE_SECONDS = 90; // final tier: escalation starts this long after TIER_SECONDS
export const BOSS_AT = 15;
export const ENDLESS_BOSS_EVERY = 5;
export const ENDLESS_HARD_AFTER = 180;

// Cool colours only (green, teal, cyan): no warm or purple hues.
export const ENEMY_TYPES = {
  swarmer: { hp: 25, speed: 75, damage: 8, radius: 9, coins: 1, xp: 1, colour: "#5ee89a" },
  runner: { hp: 18, speed: 135, damage: 6, radius: 7, coins: 1, xp: 2, colour: "#3fd6c8" },
  lunger: { hp: 30, speed: 55, damage: 6, radius: 10, coins: 2, xp: 3, colour: "#2fd6b8", lunge: { range: 140, windup: 0.6, speed: 430, time: 0.32, recover: 0.9, damage: 22 } },
  marked: { hp: 120, speed: 70, damage: 0, radius: 11, coins: 10, xp: 5, colour: "#b8fff0", flees: true },
  boss: { hp: 900, speed: 45, damage: 25, radius: 34, coins: 40, xp: 50, colour: "#18a8a0" },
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
    hpMult: Math.pow(1.40, tier - 1),
    dmgMult: Math.pow(1.12, tier - 1),
    cap: Math.min(20, 12 + 2 * (tier - 1)),
    burst: 5,
  };
}

export function bossWave(key, tier) {
  return { ...tierPlan(key, tier), spawns: [{ type: "boss", at: BOSS_AT }] };
}

export const isBossTier = (tier) => tier === FINAL_TIER || (tier > FINAL_TIER && (tier - FINAL_TIER) % ENDLESS_BOSS_EVERY === 0);

// Final-tier time backstop: once the final tier's clock passes TIER_SECONDS + FINAL_GRACE_SECONDS (boss still
// alive), newly spawned enemies get hp and damage multiplied by 2^(seconds past that point / 16), the same
// doubling, so a stalled boss fight always ends. Returns 1 before then.
export function finalEscalation(tierT) {
  const over = tierT - (TIER_SECONDS + FINAL_GRACE_SECONDS);
  return over > 0 ? Math.pow(2, over / 16) : 1;
}

// t = seconds of endless. Applies to every endless spawn's hp and damage; capBonus raises the enemy cap; speedMult scales its movement.
export function endlessPressure(t) {
  const over = t - ENDLESS_HARD_AFTER;
  if (over <= 0) return { mult: 1, capBonus: 0, speedMult: 1 };
  return { mult: Math.pow(2, over / 45), capBonus: Math.min(20, Math.floor(over / 20)), speedMult: Math.min(1.6, 1 + 0.15 * over / 45) };
}
