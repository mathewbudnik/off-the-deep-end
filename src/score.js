// The run's score (docs/2026-11-16-score-and-board-design.md §3.1; ranked on the board). Three parts, each bounded so no single way of
// playing can farm it:
//   progress  how deep you got: depths survived, boss layers broken, the clear, endless floors and bosses. The backbone.
//   combat    kills x the chain multiplier. The chain climbs a stage every CHAIN.per kills, drops a stage when CHAIN.timer seconds pass
//             without a kill, and keeps half its stages (rounded down) when a hit costs a heart (Hi-Fi Rush: a hit costs part, never all).
//             On a boss floor a kill is worth less the longer the floor runs past its stall clock (STALL), so kiting a boss to farm its
//             adds never pays.
//   mastery   playing well, not just surviving: floors cleared without losing a heart, floor events won, and the boss killed fast.
// Everything is counted in the sim from frames, so the same day and inputs give the same score, and the board's replay recomputes it.
//   createScore() -> the world's score state      scoreKill(world, enemy)  scoreHurt(world)  tickChain(world)
//   scoreFloorStart(world)  scoreFloorEnd(world)  scoreBossDown(world)    breakdown(world) -> { progress, combat, mastery, total, ... }
import * as M from "./dmath.js";
import { FINAL_GRACE_SECONDS, ENDLESS_GRACE_SECONDS, FINAL_TIER, TIER_SECONDS, isBossTier } from "./waves.js";

export const CHAIN = Object.freeze({ per: 20, timer: 2.5, stages: Object.freeze([1, 1.5, 2, 2.5, 3, 4]) });
// Kill value by foe: about its health, so a tough foe is worth more. The boss itself scores through progress (layers, clear) and mastery.
export const KILL_POINTS = Object.freeze({ swarmer: 10, runner: 10, lunger: 15, spitter: 15, eel: 20, puffer: 25, marked: 40, boss: 0 });
export const PROGRESS = Object.freeze({ depth: 2500, layer: 3000, clear: 6000, endlessFloor: 4000, endlessBoss: 10000 });
export const MASTERY = Object.freeze({ cleanFloor: 1000, event: 800, bossPar: TIER_SECONDS + FINAL_GRACE_SECONDS, bossPerSecond: 100 });
// Past the stall clock a boss floor's kills halve every STALL.halfLife seconds.
export const STALL = Object.freeze({ halfLife: 15 });

export const createScore = () => ({ combat: 0, chain: 0, stage: 0, lastKillT: null, bestChain: 0, bestStage: 0, cleanFloors: 0, floorHearts: 0, bossTime: null, endlessFloors: 0 });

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
  if (!s) return 0;
  s.chain++;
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
  s.stage = Math.floor(s.stage / 2);
  s.chain = s.stage * CHAIN.per;
}

// The chain's clock: with no kill for CHAIN.timer seconds it drops a stage, and the clock starts again.
export function tickChain(world) {
  const s = world.score;
  if (!s || s.lastKillT == null || world.t - s.lastKillT < CHAIN.timer) return;
  s.lastKillT = s.stage > 0 ? world.t : null;
  if (s.stage > 0) { s.stage--; s.chain = s.stage * CHAIN.per; } else s.chain = 0;
}

export function scoreFloorStart(world) { if (world.score) world.score.floorHearts = world.heartsLost; }
// A regular floor survived (its clock ran out): clean when it cost no heart. Endless floors count as they roll over.
export function scoreFloorEnd(world) {
  const s = world.score;
  if (!s) return;
  if (world.heartsLost === s.floorHearts) s.cleanFloors++;
  if (world.endless) s.endlessFloors++;
  s.floorHearts = world.heartsLost;
}
export function scoreBossDown(world) { if (world.score && !world.endless && world.score.bossTime == null) world.score.bossTime = world.tierT; }

// The score of a world now (live on the HUD, final at the result). Depths survived: floors whose clock ran out, plus the boss floor once it
// is cleared; reaching a floor is not surviving it.
export function breakdown(world) {
  const s = world.score ?? createScore();
  const cleared = world.clearTime != null;
  const depths = Math.min(FINAL_TIER - 1, world.tiersSurvived ?? 0) + (cleared ? 1 : 0);
  const layers = Math.min(3, world.layersBroken ?? 0), endlessBosses = Math.max(0, (world.bossesBeaten ?? 0) - 1);
  const dive = depths * PROGRESS.depth + layers * PROGRESS.layer + (cleared ? PROGRESS.clear : 0); // the daily dive's part; endless is the rest
  const endless = s.endlessFloors * PROGRESS.endlessFloor + endlessBosses * PROGRESS.endlessBoss;
  const progress = dive + endless;
  const speed = s.bossTime != null ? Math.max(0, Math.round((MASTERY.bossPar - s.bossTime) * MASTERY.bossPerSecond)) : 0;
  const mastery = s.cleanFloors * MASTERY.cleanFloor + (world.eventsWon ?? 0) * MASTERY.event + speed;
  return { progress, combat: s.combat, mastery, total: progress + s.combat + mastery, depths, cleanFloors: s.cleanFloors, events: world.eventsWon ?? 0,
    bossSpeed: speed, bestChain: s.bestChain, bestMultiplier: CHAIN.stages[s.bestStage],
    // the tally's lines (ui/tally.js): the dive's progress and endless's apart, and what each counted
    dive, endless, layers, cleared, endlessFloors: s.endlessFloors, endlessBosses, bossTime: s.bossTime };
}
