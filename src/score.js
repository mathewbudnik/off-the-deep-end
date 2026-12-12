// The run's score (docs/2026-11-16-score-and-board-design.md §3.1; ranked on the board). Three parts, each bounded so no single way of
// playing can farm it:
//   progress  how far you got, as a ladder of rungs: depths survived, boss layers broken, endless floors and bosses. Rung r is worth
//             RUNG x r, and kills plus mastery are capped below the next rung, so getting further always outranks scoring more on the way
//             (Call of Duty Zombies: the round you reached comes first; Mathew 2026-11-18). A floor survived on fewer than FLOOR_QUOTA kills
//             climbs no rung, so living without fighting earns nothing.
//   combat    kills x the chain multiplier. The chain climbs a stage every CHAIN.per kills, drops a stage when CHAIN.timer seconds pass
//             without a kill, and keeps half its stages (rounded down) when a hit costs a heart (Hi-Fi Rush: a hit costs part, never all).
//             On a boss floor a kill is worth less the longer the floor runs past its stall clock (STALL), so kiting a boss to farm its
//             adds never pays.
//   mastery   playing well, not just surviving: floors cleared without losing a heart, floor events won, and the boss killed fast.
// Everything is counted in the sim from frames, so the same day and inputs give the same score, and the board's replay recomputes it.
//   createScore() -> the world's score state      scoreKill(world, enemy)  scoreHurt(world)  tickChain(world)
//   scoreFloorStart(world)  scoreFloorEnd(world)  scoreBossDown(world)    breakdown(world) -> { progress, combat, mastery, total, ... }
import * as M from "./dmath.js";
import { ruleOf } from "./rules.js";
import { FINAL_GRACE_SECONDS, ENDLESS_GRACE_SECONDS, FINAL_TIER, TIER_SECONDS, isBossTier } from "./waves.js";

export const CHAIN = Object.freeze({ per: 20, timer: 2.5, stages: Object.freeze([1, 1.5, 2, 2.5, 3, 4]) });
// Kill value by foe: about its health, so a tough foe is worth more. The boss itself scores through progress (layers, clear) and mastery.
export const KILL_POINTS = Object.freeze({ swarmer: 10, runner: 10, lunger: 15, spitter: 15, eel: 20, puffer: 25, bloater: 20, shieldbearer: 25, brood: 40, marked: 40, boss: 0 });
// Rung r pays RUNG x r. Provisional: at 10000 the cap on kills and mastery touched 1 of 270 audited bot runs.
export const RUNG = 10000;
// Kills a survived floor needs to climb its rung. Provisional, from 90 bot runs: the weakest defence-only build still made 4 on a daily floor
// and fighting builds make 100+ on an endless floor.
export const FLOOR_QUOTA = Object.freeze({ dive: 5, endless: 15 });
const ladder = (rungs) => RUNG * rungs * (rungs + 1) / 2;
export const MASTERY = Object.freeze({ cleanFloor: 1000, event: 800, bossPar: TIER_SECONDS + FINAL_GRACE_SECONDS, bossPerSecond: 100 });
// Past the stall clock a boss floor's kills halve every STALL.halfLife seconds.
export const STALL = Object.freeze({ halfLife: 15 });

export const createScore = () => ({ combat: 0, chain: 0, stage: 0, lastKillT: null, bestChain: 0, bestStage: 0, cleanFloors: 0, floorHearts: 0, floorKills: 0, stalledFloors: 0, stalledDive: 0, bossTime: null, endlessFloors: 0 });

const par = (world) => TIER_SECONDS + (world.endless ? ENDLESS_GRACE_SECONDS : FINAL_GRACE_SECONDS);
// The value left in a kill on this floor: 1, halving every STALL.halfLife seconds past a boss floor's stall clock.
export const stallFactor = (world) => {
  if (!isBossTier(world.tier)) return 1;
  const over = world.tierT - par(world);
  return over > 0 ? M.pow(0.5, over / STALL.halfLife) : 1;
};
export const multiplier = (s) => CHAIN.stages[s.stage];

// Returns the points the kill scored (0 with no score), which the kill event carries for the floating +points.
export function scoreKill(world, enemy) {
  const s = world.score;
  if (!s || enemy.hatched) return 0; // a brood's hatchling pays no score and builds no chain (fight plan stage 2)
  s.chain++;
  s.floorKills++;
  s.lastKillT = world.t;
  s.stage = Math.min(CHAIN.stages.length - 1, Math.max(s.stage, Math.floor(s.chain / CHAIN.per)));
  s.bestChain = Math.max(s.bestChain, s.chain);
  s.bestStage = Math.max(s.bestStage, s.stage);
  const pts = Math.round((KILL_POINTS[enemy.type] ?? 10) * multiplier(s) * stallFactor(world));
  s.combat += pts;
  return pts;
}

// A hit that cost a heart: the chain keeps half its stages (rounded down), and its count restarts at that stage.
export function scoreHurt(world) {
  const s = world.score;
  if (!s) return;
  s.stage = ruleOf(world.day)?.fragileChain ? 0 : Math.floor(s.stage / 2); // FRAGILE CHAIN (rules.js): a hit drops it to x1
  s.chain = s.stage * CHAIN.per;
}

// The chain's clock: with no kill for chainTimer(world) seconds it drops a stage, and the clock starts again. LONG CHAIN doubles it (rules.js).
export const chainTimer = (world) => CHAIN.timer * (ruleOf(world.day)?.chainTimer ?? 1);
export function tickChain(world) {
  const s = world.score;
  if (!s || s.lastKillT == null || world.t - s.lastKillT < chainTimer(world)) return;
  s.lastKillT = s.stage > 0 ? world.t : null;
  if (s.stage > 0) { s.stage--; s.chain = s.stage * CHAIN.per; } else s.chain = 0;
}

export function scoreFloorStart(world) { if (world.score) { world.score.floorHearts = world.heartsLost; world.score.floorKills = 0; } }
// A floor survived (its clock ran out). Under its kill quota it was stalled: no rung and no clean floor. Otherwise it is clean when it cost no
// heart, and an endless floor counts as it rolls over.
export function scoreFloorEnd(world) {
  const s = world.score;
  if (!s) return;
  if (s.floorKills < (world.endless ? FLOOR_QUOTA.endless : FLOOR_QUOTA.dive)) {
    s.stalledFloors++;
    if (!world.endless) s.stalledDive++;
  } else {
    if (world.heartsLost === s.floorHearts) s.cleanFloors++;
    if (world.endless) s.endlessFloors++;
  }
  s.floorHearts = world.heartsLost;
  s.floorKills = 0;
}
export function scoreBossDown(world) { if (world.score && !world.endless && world.score.bossTime == null) world.score.bossTime = world.tierT; }

// The score of a world now (live on the HUD, final at the result). Depths survived: floors whose clock ran out, plus the boss floor once it
// is cleared; reaching a floor is not surviving it.
export function breakdown(world) {
  const s = world.score ?? createScore();
  const cleared = world.clearTime != null;
  const depths = Math.min(FINAL_TIER - 1, world.tiersSurvived ?? 0) + (cleared ? 1 : 0);
  const layers = Math.min(3, world.layersBroken ?? 0), endlessBosses = Math.max(0, (world.bossesBeaten ?? 0) - 1);
  const diveRungs = Math.max(0, depths + layers - s.stalledDive);
  const rungs = diveRungs + s.endlessFloors + endlessBosses;
  const dive = ladder(diveRungs), progress = ladder(rungs), endless = progress - dive; // the tally's two lines
  const speed = s.bossTime != null ? Math.max(0, Math.round((MASTERY.bossPar - s.bossTime) * MASTERY.bossPerSecond)) : 0;
  const mastery = s.cleanFloors * MASTERY.cleanFloor + (world.eventsWon ?? 0) * MASTERY.event + speed;
  // Everything but progress stays under the next rung's worth, so one rung further always scores more.
  const cap = RUNG * (rungs + 1) - 1, masteryCounted = Math.min(cap, mastery), combat = Math.min(cap - masteryCounted, s.combat);
  return { progress, combat, mastery: masteryCounted, total: progress + combat + masteryCounted, depths, rungs, stalledFloors: s.stalledFloors, cleanFloors: s.cleanFloors, events: world.eventsWon ?? 0,
    bossSpeed: speed, bestChain: s.bestChain, bestMultiplier: CHAIN.stages[s.bestStage],
    // the tally's lines (ui/tally.js): the dive's progress and endless's apart, and what each counted
    dive, endless, layers, cleared, endlessFloors: s.endlessFloors, endlessBosses, bossTime: s.bossTime };
}
