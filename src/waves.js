// BALANCE (v2 stage 1). Autopilot over 30 days x seeds 1,2,3 (90 runs per strategy; the first rounds R1-R7 used seeds 1,2 = 60 runs), dt 1/20.
//   Targets (tests/balance.test.js): random clears <= 3%; greedyCheap and saveForBig each 3-30%; pooled median distinct augments 6-10
//   (good strategies, runs reaching tier 6+); challenge gold 35-60% of finite-run earned gold (tiers 1-8, endless excluded: it has no challenges);
//   no build >= 36 levels; a mythic-3 god build clears >= 3 of 10 days, reaches the first endless boss (tier 13) on >= 3 of 10, and dies in endless before 600 s.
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
//   R7  SHOP_BASE 70/100/100/250 (commons and rares scarcer, prismatics cheaper for saveForBig).   (superseded by the FINAL at the end of this block)
//          clear random 1.7% / greedyCheap 10% / saveForBig 10%; median augments (tier 6+) 11 / 9 / 7; challenge share 0.31 (1.8 won per run);
//          max build 23 levels of 36; god build clears 10 of 10 days, endless 96-258 s; median clear 245 s.
//   Review round (3 seeds = 90 runs per strategy; real price ladder rare < prismatic >= 1.25x rare; pooled augments median; income test):
//   F1  SHOP_BASE 70/95/130/250.  clear 1.1% / 11% / 2.2% (saveForBig too low).  F2  reroll cost 10 -> 6 helped (4.4%) but broke the
//       pinned rerollCost(1) = 10 test, reverted.  F3  SHOP_BASE 65/90/120/250: 0 / 13% / 2.2%; greedy augments 10 (on the bound).
//   F4  SHOP_BASE 75/92/125/250 + PRICE_GROWTH 1.12: 1.1% / 14% / 5.6%; augments 12 / 10 / 7.  F5  COIN_GROWTH 1.24: random 4.4%, reverted.
//   F6  SHOP_BASE 85/100/135/270, 105/115/150/300: pricier commons did not lower greedy augments (pods and lab fill) and starved saveForBig.
//   F7  START_CREDITS 8: saveForBig 3.3%, augments 5; reverted.  COIN_GROWTH 1.14: saveForBig 0%; reverted to 1.2.
//   F8  PRICE_GROWTH 1.06: random 2.2% (2 of 90, on the bound).   (superseded) SHOP_BASE 95/110/145/290, PRICE_GROWTH 1.08, COIN_GROWTH 1.2,
//       dmg growth 1.12, rerollCost 10 x scale, START_CREDITS 10:
//       clear random 1.1% (1 of 90) / greedyCheap 11% / saveForBig 5.6%; median augments (tier 6+) 10 / 9 / 7 (random / greedy / saveForBig, n 16/23/15),
//       pooled good 8; challenge share 0.32; median tier income (tiers 1-4) 139, a tier-4 mythic costs 365 = 2.6 tiers; max build 23 levels;
//       god build 10 of 10 clears, endless 207-264 s.
//   Shape of the funnel (greedyCheap, tier died in): 2:2 3:22 4:17 5:4 6:2 7:2 8:5 cleared:6. Early death is decided by the lab build (damage or not);
//   the autopilot underestimates a human, so Mathew's playtest sets the final clear rate.
//   Final review fixes: (1) endless hp/dmg multipliers no longer compound past FINAL_TIER (they were x1.40^(tier-1), so the god build died at endless tier ~16-17
//       to tier scaling alone); endlessPressure carries the ramp. God build now reaches endless tiers 20-23 (3 endless bosses), dies at 350-410 s of endless.
//       (2) lungers moved out of the grunt mix into their own spawn channel (LUNGER_SHARE 0.4 of the grunt rate, added on top), which made runs harder.
//       (3) gold split: challenge share (finite gold) was 0.32 with endless counted, 0.39 without. Rewards x1.4 (holdZone 140, noDash 110, untouched 140, hunt 180,
//       frenzy 140, collector 155, closeCall 155, keepAway 180), boss coins 40 -> 25. Easier runs kill more, so share barely moved until prices rose:
//       PRICE_GROWTH 1.08 -> 1.18 (1.11 / 1.15 / 1.22 swept: augments 10-11 at <= 1.15, saveForBig 2.2% at >= 1.20; lunger coins stay 2, a test pins them).
//       Rounds tried: rewards x1.25 + lunger share 0.3: share 0.396, random 5.6%; x1.15 + boss 25 + PG 1.08: share 0.41 but augments 16; lunger share 0.5: greedy augments 15.
//       (superseded by the hit-feedback retune below) seeds 1-3, 90 runs: clear random 1.1% / greedyCheap 8.9% / saveForBig 5.6%; pooled median augments 10 (greedy 11, saveForBig 8);
//       finite challenge share 0.424; median tier income 195 (mythic at tier 4 costs ~2.3 tiers); max build 31 levels; god build 10 of 10 clears,
//       endless tier 21-23, endless 353-411 s.
//   Hit feedback (art Task 5): shot hits now flinch (0.08 s stop) and knock back 4 units, which made the player stronger. Measured (seeds 1-3, 90 runs) before -> after:
//       clear random 2.2% -> 5.6% (over the 3% bound) / greedyCheap 8.9% -> 15.6% / saveForBig 5.6% -> 7.8%. Retune: tier hp growth 1.40 -> 1.45 gave 2.2% / 11% / 7.8% (n6 saveForBig fell to 20); 1.42 gave
//       FINAL 2.2% / 11% / 6.7%; median augments (tier 6+) 10 / 10 / 6. Only hpMult changed (final-tier hp x1.42^7).
//   Fast-loop retune (Task 14; 25 s floors, 3-card reels, pods, synergy/firstCard/random strategies; seeds 1-3 x 30 days = 90 runs per strategy, dt 1/20).
//       The untouched numbers (base 1.0 + 0.15/tier, hp 1.42^, boss x1) gave clear random 21% / firstCard 36% / synergy 57% and a 150 s clear (the boss died inside the floor clock).
//       Final: spawn base 1.0 + 0.35 per tier, hpMult 1.65^(tier-1) (since retuned, see below), dmgMult 1.12^ (unchanged), boss hp x8 (world.js BOSS_HP_MULT, since retuned), LAYER_RESIST 0.5, event rewards unchanged.
//       Measured: clear random 3.3% / firstCard 8.9% / synergy 14.4%; median clear time 196 s (synergy); median distinct augments of tier-5+ synergy runs 9;
//       god build dies in endless before 600 s. Sweeps that failed: base 1.5+0.25 / hp 1.5 (synergy 47%); hp 1.6 + boss x8 + base 1.5 (random 1.7% but 27% of runs die in floor 2);
//       reward weights pick 1 / heal 2 / levelUp 2 made synergy stronger (24%, 11 augments), reverted.
//   Hearts retune (playtest fixes Task 11; 5 hearts, 1 per hit, 1.0 s i-frames, open/build/surge floors, nearest-enemy aim, bot no longer flick-aims; same 90 runs, dt 1/20).
//       Before (hp 1.65, boss x8): clear random 8.9% / firstCard 15.6% / synergy 27.8%; median synergy clear 204 s.
//       Final: tier hp growth 1.65 -> 1.70, BOSS_HP_MULT 8 -> 7 (hp 1.70 alone: synergy 20% but a 211 s median; 1.75: 13% / 218 s; spawn base slope 0.40/0.45 only moved noise).
//       After: clear random 10% / firstCard 16.7% / synergy 22.2%; median synergy clear 201 s; random floor 1 deaths 0%.
//   Quick fixes round 2 (kill-heal 8 s cooldown that only starts on a real heal, swarmer 90 / lunger 65, reaction hits capped at 50% max hp): same 90 runs.
//       Before retune: clear random 5.6% / firstCard 8.9% / synergy 14.4%; median synergy clear 183 s.
//       Current: tier hp growth 1.70 -> 1.68, BOSS_HP_MULT 7 -> 7.5 (hp alone pushed the clear under 180 s); dmgMult stays 1.12^(tier-1).
//       After: clear random 5.6% / firstCard 7.8% / synergy 20.0%; median synergy clear 191 s; random floor 1 deaths 0%.
//   Boss-floor adds (design 2026-11-02 §2; 270 runs): BOSS_ADDS 0.35 of the floor rate, BOSS_CAP 9, 4 grunts per layer break.
//       Adds alone: clear random 7.8% / firstCard 17.8% / synergy 18.9%, median clear 212 s (auto-aim spends shots on adds).
//       Final: BOSS_HP_MULT 6.7 -> 6.1: random 7.4% / firstCard 17.0% / synergy 22.2%, median clear 208 s (was 12.6 / 33 / 29.3, 203 s).
//   Status buildup, 5 items (design 2026-11-02 V2; 270 runs): first cut synergy 6.7%: Meltdown Core and Plague Pustule were taken as
//       Plating counters with no starter (dead cards). Hades-style `requires` (offers.js offerable): synergy 19.3%, median 211 s.
//       Status kills fuel on-kill items like dart kills; BOSS_HP_MULT 6.1 -> 5.8 (median sat 2 s under the bound, pool reshuffles
//       move it +-4 s): random 3.7% / firstCard 13.7% / synergy 19.6%, median clear 206 s. One or two status items: synergy
//       ~12.5% (half a build-around is weak); three: 22%, level with non-status builds.
//   Dash (V2b): burn, streak and black-hole dps scale with damage, Skid Marks 0.4 -> 1.5x damage/s, Quake Boots 1.5 -> 3x,
//       Barnacle Boots (dash builds rupture). Median clear sat at 210.4 s; BOSS_HP_MULT 5.8 -> 5.5 barely moved it (210.3,
//       newly clearing runs are slow ones), 5.0 gave 199 s, 5.2: random 5.2% / firstCard 20.0% / synergy 24.4%, median 202 s.
//   Gemini's faster boss attacks (gaps about a third shorter, shorter recoveries; kept by Mathew 2026-11-02) made the fight
//       easier: synergy 28.5%, median 196 s (a boss roots while it winds up, so it chases less). BOSS_HP_MULT 5.6 broke the
//       6-10 augments bound (median 11: a longer boss fight drops more pods). Final 5.2 -> 5.4: random 6.7% / firstCard
//       19.6% / synergy 26.7%, median clear 203 s, augments in bounds.
//   Breach spawns (C-04) + boss movesets (M2-M5), measured together on 540 runs per seed set (seeds 1-6, 7-12, 13-18): the
//       merge sat at 210.8 / 210.9 / 212.9 s median clear (each alone was under 210). BOSS_HP_MULT 5.4 -> 5.2: synergy 29.3 /
//       28.3 / 27.6%, random 7.8 / 10.2 / 8.0%, median clear 208.7 / 206.7 / 209.0 s, augments 10. 5.3 and 5.0 each broke a bound on one set.
//   Daily mutations (M6) and the enraged boss ignoring slows (3f9d7a8): median clear 207.8 / 211.0 / 214.1 s on the same three
//       seed sets. BOSS_HP_MULT 5.2 -> 5.0: synergy 29.1 / 28.1 / 26.9%, random 10.9 / 9.3 / 8.5%, median clear 208.5 / 208.0 /
//       207.0 s, augments 10. 4.9 held but put synergy at 29.8%; 4.8 broke synergy and clear time on seeds 13-18.
//   dmath swap (sim on exact-op sin/cos/atan2/pow, last-bit differences only, max pow error 1e-15): median clear 208.5 -> 210.75 s (bound 210), reshuffled runs.
//       BOSS_HP_MULT 5.0 -> 4.9: median 208.1 s, all bounds hold; benchmark kills 9286 -> 10037 (10/10 tier 3+).
//   Solo bosses, movement items (5f2a245) and element statuses on every hit (71f5ee4): synergy 33.0 / 33.0 / 30.6% (bound 30),
//       median clear 207 / 202 / 203 s. Not the solo boss: the old grunt trickle put synergy at 39% (its kills feed on-kill items).
//       BOSS_HP_MULT 4.9 -> 5.5 (the day's boss only; endless bosses keep 4.9: at 5.5 a god build outlived 600 s of endless) and
//       world.js LAYER_BREAK_HEAL 2 -> 1 (2026-11-09): synergy 27.2 / 27.4 / 27.0%, random 8.9 / 10.2 /
//       8.3%, median clear 211 / 205 / 210 s, augments 10 on seeds 1-6 / 7-12 / 13-18.
//   R1 item merge + rarity is power (2026-11-09; 51 cards -> 33 offered, exact per-level numbers, a higher-tier reel gives +1 level).
//       Untuned on the pre-element-status main (2 seeds): random 15.6% / synergy ~44% (that main: 9.4 / 27.8%). No single part explains
//       it: ablating each part alone leaves synergy at 39-47%. Damage multipliers do nothing (whole-heart damage) and boss-floor
//       density does nothing (solo bosses). Regular-floor spawn slope 0.42 -> 0.60, BOSS_HP_MULT 5.5 -> 6.2 (day's boss only).
//       Merged with element statuses + LAYER_BREAK_HEAL 1 (probe: Jul days, 6 seeds): random 7.4% / synergy 32.8%, median clear 211 s.
//       6.4 gave 33.0% / 215 s and 6.6 gave 29.8% / 217 s: boss hp barely moves synergy here, so 6.2 keeps the time margin.
//       With the Scald Aura / Barnacle Orbit buffs (435cd97): random 8.5% / synergy 34.3%, median clear 210 s. Synergy margin is thin.
//   Stronger item levels (2026-11-18, Mathew: upgrades must be felt): level factor L2 x2, L3 x2.6 and bigger per-level numbers. Median clear fell to 168.7 s,
//       so BOSS_HP_MULT 6.2 -> 7 (day's boss only): random 11.7% / synergy 25.9%, median clear 171.5 s (Jul days, 6 seeds).
//       Then Scald fire / Barnacle rupture buildup (b700140) put main at synergy 36.9% (6 seeds, Jul days; the test failed at 36.9%).
//       Reaction hp cap 0.4/0.35/0.3/0.25, CHAIN_PROC 0.25 and boss 6.4/6.6 all stayed at 34-35% or broke the clear time / endless.
//       Fix (offers.js offerGain): the extra level only when the card is two or more rarities below its reel (common in a prismatic reel).
//       Random 6.7% / synergy 33.3%, median clear 214 s; synergy builds end at 13 levels (was 15). No extra level at all: 31.9% but 226 s.
//       Endless: the stronger merged cards let the mythic god build sit out a solo endless boss for ~3 minutes (656 s on day 6).
//       Endless boss tiers now escalate after ENDLESS_GRACE_SECONDS 45 (finale keeps 90): god build 413-555 s.
//       Speed/cap/doubling-rate tweaks and a lower endless boss hp did not move it (the stall, not the pressure, was the cause).
// Waves: tier plans, boss waves and endless pressure. Pure data plus rate functions.
//
// Shapes (documented decision):
//   tierPlan(key, tier)  -> { spawnRate(t), lungerRate(t), mix: {type: weight}, hpMult, dmgMult, cap, burst }
//                           hpMult/dmgMult stop compounding at FINAL_TIER; endless growth comes from endlessPressure.
//   bossWave(key, tier)  -> same shape with every spawn rate 0 and no burst, plus `spawns: [{type:"boss", at}]`.
//                           Exactly one boss, scheduled at BOSS_AT; the boss is never in `mix`.
//   isBossTier(tier)     -> true for the final tier and every ENDLESS_BOSS_EVERY tiers after it.
//   lungerFrom(key)      -> first tier (2..4) with lungers (plan.lungerRate > 0): their own spawn channel, on top of the grunts.
//   endlessPressure(t)   -> { mult, capBonus, speedMult } for t = seconds of endless: flat until ENDLESS_HARD_AFTER, then hp/damage double every 45 s and speed rises 15% per 45 s up to x1.6.
//   pickType(rng, mix)   -> weighted pick of a type key from a {type: weight} mix.
//
// spawnRate(t) is enemies per second, t in seconds since the start of the wave.
// Tier plans use seed rngFor(key, "waves"+tier), which only decides the mix (day-to-day variety);
// rates and multipliers are fixed per tier.
import { rngFor } from "./rng.js";
import * as M from "./dmath.js";

export const TIER_SECONDS = 25;
export const SURGE_SECONDS = 6; // the last seconds of a regular floor: the spawn rate surges
export const OPEN_SECONDS = 5; // the first seconds of a regular floor: the opening pack, then a low spawn rate, no events
export const BUILD_END = TIER_SECONDS - SURGE_SECONDS; // the build window is OPEN_SECONDS..BUILD_END (the only time events and pods start)
export const FINAL_TIER = 6; // the boss floor; floors 1-5 are the regular ones
export const FINAL_GRACE_SECONDS = 45; // final tier: escalation starts this long after TIER_SECONDS (was 90; Mathew 2026-11-15: kiting a boss for 5+ minutes must not win)
export const ENDLESS_GRACE_SECONDS = 30; // endless boss tiers: a shorter grace (45 until the harder bosses, 2026-11-15), so a god build can't sit out a solo boss (R1: 3-minute stalls at tier 21)
export const BOSS_AT = 2;
export const ENDLESS_BOSS_EVERY = 5;
export const ENDLESS_HARD_AFTER = 180;
export const LUNGER_INTRO = 0.5; // the first tier with lungers brings them at half rate: an introduction, not a wall
export const LUNGER_SHARE = 0.4; // lunger spawns per second as a share of the grunt rate, added on top of it
const SPECIAL_SHARE = 0.4; // special (ranged/pattern) spawns per second as a share of the base grunt rate, their own channel
// Mutant hp per floor. 1.68 was tuned when area reactions did most of the killing; with smaller areas and denser floors it is flatter.
export const HP_GROWTH = 1.4;
// Specials unlock by floor (spitter 2+, eel 3+, puffer 4+); at most specialCap of them are alive at once so a floor never turns into bullet hell.
export const SPECIALS = [{ type: "spitter", from: 2, weight: 3 }, { type: "eel", from: 3, weight: 2 }, { type: "puffer", from: 4, weight: 2 }];
// Fight plan stage 1 (2026-12-03, Mathew: the fight's depth comes from the enemies). Heavies are a third channel beside the lungers and the
// specials, with their own live cap, so the shooters' cap above still bounds the bullets. They spawn at HEAVY_SHARE of the special rate.
// Each heavy has its own live cap, max(tier) (stage 2): the shield-bearer can soak every dart while it is nearest, so two at most; one brood.
export const HEAVIES = [
  { type: "bloater", from: 3, weight: 3, max: (tier) => Math.min(3, tier - 1) },
  { type: "shieldbearer", from: 4, weight: 2, max: () => 2 },
  { type: "brood", from: 5, weight: 1, max: () => 1 },
];
const HEAVY_SHARE = 0.45;
// One lesson a floor: a floor's new type opens it as a pair inside the opening burst (no event or pod can start in those 5 s), and a second
// type new to that floor waits until LATE_AT s. Regular floors only.
export const ARRIVALS = { 2: { open: "spitter", late: "lunger" }, 3: { open: "bloater", late: "eel" }, 4: { open: "shieldbearer", late: "puffer" }, 5: { open: "brood", n: 1 } };
export const LATE_AT = 12, OPENING_PAIR = 2;

// Mutant colours from the art-spec palette (src/render/palette.js): muted violets and greys, never mint or warm.
// radius is the hurtbox (shots, contact); push is the pushbox (separation, defaults to radius); lunge.cone is the lunge reach (handoff 4.1).
// Specials (world.js moveEnemies): spitter is ranged (stops inside range x0.8 and spits a slow shot every fireEvery s, backs off inside keep, no touch damage);
// eel aims a beam for beam.windup s (it tracks the player until beam.lock s before firing, then the line locks), fires it for beam.fire s (1 heart if the player is on the line), then recovers;
// puffer drifts after the player and every burst.every s swells for burst.windup s, then rings out burst.n shots. Every enemy shot costs 1 heart.
// Heavies: the bloater chases in the pack; bloat.fuse s after it dies it bursts (world.js tickFuses) on every mutant in bloat.radius for
// dmgMult x player damage (the plasma barrel's numbers) and on the diver for 1 heart: back off, or dash through, so it dies inside the pack.
// The shield-bearer's front stops darts: a dart arriving within shield.arc degrees of its facing (e.fx, e.fy) is spent for nothing. It turns
// toward the diver at shield.turn rad/s, so circling it up close, or a dash through it, shows its back. Darts only: areas and statuses go through.
// The brood sits where it spawned, far from the diver (world.js broodSpot), and hatches brood.n swarmers every brood.every s (the first after
// brood.first s) until it dies. Touching it costs nothing. Shots go to the nearest mutant, so it is only shot once the diver has swum to it.
export const ENEMY_TYPES = {
  swarmer: { hp: 25, speed: 90, damage: 8, radius: 10, push: 9, xp: 1, colour: "#6F5A86" },
  runner: { hp: 18, speed: 115, damage: 6, radius: 8, push: 7, xp: 2, colour: "#5E6B8A" },
  lunger: { hp: 30, speed: 65, damage: 6, radius: 14, push: 12, xp: 3, colour: "#9C93B5", lunge: { range: 140, windup: 0.6, speed: 430, time: 0.32, recover: 0.9, damage: 22, cone: 26 } },
  marked: { hp: 120, speed: 70, damage: 0, radius: 11, xp: 5, colour: "#B08F8A", flees: true },
  spitter: { hp: 22, speed: 70, damage: 6, radius: 9, xp: 3, colour: "#CDBFAE", ranged: true, range: 220, keep: 110, fireEvery: 2.0 },
  eel: { hp: 34, speed: 60, damage: 6, radius: 11, xp: 4, colour: "#5E6B8A", beam: { range: 210, windup: 1.0, lock: 0.45, fire: 0.4, recover: 1.5, length: 320, width: 12 } },
  puffer: { hp: 48, speed: 38, damage: 6, radius: 13, push: 12, xp: 4, colour: "#4D3F63", burst: { every: 3.4, windup: 0.6, n: 8, speed: 105 } },
  bloater: { hp: 60, speed: 80, damage: 6, radius: 15, push: 13, xp: 4, colour: "#B08F8A", bloat: { fuse: 0.5, radius: 60, dmgMult: 4, push: 35 } },
  shieldbearer: { hp: 70, speed: 55, damage: 6, radius: 14, push: 13, xp: 5, colour: "#5E6B8A", shield: { arc: 140, turn: 1.4 } },
  brood: { hp: 110, speed: 0, damage: 0, radius: 16, push: 16, xp: 6, colour: "#CDBFAE", brood: { every: 4, n: 2, first: 2.5 } },
  boss: { hp: 900, speed: 45, damage: 25, radius: 40, xp: 50, colour: "#4D3F63" },
};

// Floor 1 opener: 5 swarmers placed at the bulkheads on frame 0 ([edge, along] as spawnEnemy: 0 left, 1 right, 2 top, 3 bottom).
// Fixed positions, so the opener draws nothing from spawnRng. The first one comes from the top, into the starting heading.
export const OPENING_PACK = [[2, 0.5], [0, 0.3], [1, 0.3], [0, 0.7], [1, 0.7]].map(([edge, along]) => ({ type: "swarmer", edge, along }));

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

export const lungerFrom = () => 2; // every day (fight plan stage 1; was seeded 2-4): the floor that teaches the sidestep

// Mix for a tier: swarmers and runners with seeded weights. Lungers are a separate channel (plan.lungerRate), never in the mix.
function mixFor(key, rng, tier) {
  const mix = tier === 1 ? { swarmer: 6, runner: 2 } : { swarmer: Math.max(3, 7 - tier), runner: 1 + Math.floor(rng() * 3) };
  return mix;
}

export function tierPlan(key, tier) {
  const rng = rngFor(key, "waves" + tier);
  // Regular floors are denser than before (0.42/floor, was 0.35; Mathew 2026-10-28: not enough enemies); boss floors keep the old crowd so the boss stays the fight.
  const base = 1.0 + (tier < FINAL_TIER ? 0.60 : 0.35) * (tier - 1);
  const grow = (t) => base * (1 + 0.5 * clamp(t, 0, TIER_SECONDS) / TIER_SECONDS);
  // Regular floors: x0.6 open, x0.8 rising linearly to x1.3 across the build window, x2.6 in the surge. Boss floors and endless tiers keep the old ramp (no surge).
  const regular = (t) => {
    const phase = phaseAt(tier, t);
    if (phase === "open") return base * 0.6;
    if (phase === "surge") return base * 2.6;
    return base * (0.8 + 0.5 * (t - OPEN_SECONDS) / (BUILD_END - OPEN_SECONDS));
  };
  const arrival = tier < FINAL_TIER ? ARRIVALS[tier] : null, held = arrival?.late ? { [arrival.late]: LATE_AT } : {};
  const heavies = HEAVIES.filter((h) => tier >= h.from && !isBossTier(tier));
  return {
    spawnRate: tier < FINAL_TIER ? regular : grow,
    mix: mixFor(key, rng, tier),
    opening: arrival ? { type: arrival.open, n: arrival.n ?? OPENING_PAIR } : null,
    heldUntil: held, // type -> the floor second it may first spawn at (world.js spawnWave; the lunger's is in its rate below)
    heavyMix: Object.fromEntries(heavies.map((h) => [h.type, h.weight])),
    heavyShare: heavies.length ? HEAVY_SHARE : 0,
    heavyMax: Object.fromEntries(heavies.map((h) => [h.type, h.max(tier)])), // type -> the most alive at once
    lungerRate: (t) => (tier >= lungerFrom(key) && t >= (held.lunger ?? 0) ? (tier === lungerFrom(key) ? LUNGER_INTRO : 1) * LUNGER_SHARE * base * (1 + 0.5 * clamp(t, 0, TIER_SECONDS) / TIER_SECONDS) : 0),
    specialMix: Object.fromEntries(SPECIALS.filter((s) => tier >= s.from).map((s) => [s.type, s.weight])),
    specialRate: () => (tier >= SPECIALS[0].from ? SPECIAL_SHARE * base : 0),
    specialCap: tier >= SPECIALS[0].from ? (isBossTier(tier) ? 2 : 2 + Math.floor(tier / 2)) : 0, // middle floors carry the dodging; the boss floor keeps 2 so the boss stays the threat
    hpMult: M.pow(HP_GROWTH, Math.min(tier, FINAL_TIER) - 1),
    dmgMult: M.pow(1.12, Math.min(tier, FINAL_TIER) - 1),
    cap: tier < FINAL_TIER ? Math.min(24, 13 + 2.5 * (tier - 1)) : 20,
    burst: 5,
  };
}

// The boss floor: the boss alone (Mathew 2026-11-08, after Isaac: a hard boss fights by itself; the trickle of floor grunts at 0.35 of the
// rate, design 2026-11-02 §2, made it two fights at once). The only grunts are the ones the boss brings itself: world.js BREAK_ADDS at each
// layer break and its own summons (the Amalgam's sacs). No lungers, specials or opening burst. BOSS_CAP counts the boss.
export const BOSS_ADDS = 0, BOSS_CAP = 9;
export function bossWave(key, tier) {
  const plan = tierPlan(key, tier);
  return { ...plan, spawnRate: () => 0, lungerRate: () => 0, specialRate: () => 0, heavyShare: 0, opening: null, burst: 0, cap: BOSS_CAP, spawns: [{ type: "boss", at: BOSS_AT }] };
}

export const isBossTier = (tier) => tier === FINAL_TIER || (tier > FINAL_TIER && (tier - FINAL_TIER) % ENDLESS_BOSS_EVERY === 0);

// The floor's arc: "open" (0-5 s), "build" (5-19 s), "surge" (the last 6 s). Boss floors and endless tiers are always "build".
export function phaseAt(tier, t) {
  if (tier >= FINAL_TIER) return "build";
  return t < OPEN_SECONDS ? "open" : t >= BUILD_END ? "surge" : "build";
}

// Final-tier time backstop: once the final tier's clock passes TIER_SECONDS + FINAL_GRACE_SECONDS (boss still
// alive), newly spawned enemies get hp and damage multiplied by 2^(seconds past that point / 16), the same
// doubling, so a stalled boss fight always ends. Returns 1 before then.
export function finalEscalation(tierT, grace = FINAL_GRACE_SECONDS) {
  const over = tierT - (TIER_SECONDS + grace);
  return over > 0 ? M.pow(2, over / 16) : 1;
}

// t = seconds of endless. Applies to every endless spawn's hp and damage; capBonus raises the enemy cap; speedMult scales its movement.
export function endlessPressure(t) {
  const over = t - ENDLESS_HARD_AFTER;
  if (over <= 0) return { mult: 1, capBonus: 0, speedMult: 1 };
  return { mult: M.pow(2, over / 45), capBonus: Math.min(20, Math.floor(over / 20)), speedMult: Math.min(1.6, 1 + 0.15 * over / 45) };
}
