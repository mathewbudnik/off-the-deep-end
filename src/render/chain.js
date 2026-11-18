// The chain and score on the fight HUD (docs/2026-11-16-score-and-board-design.md §3.1, slice S1). Reads world.score; never writes it.
//   chainHud(world) -> { score, stage, mult, fill, timer, top }   what the HUD shows this frame
//   chainFeel(memo, world) -> { up, broke, drop }                 a stage gained, a stage lost to a hit, a stage lost to the timer
//   showPoints(pts) -> whether a kill's +points float off it
// Arcade games put the score and its multiplier in a fixed corner (Geometry Wars, Devil May Cry's rank on the right); here it sits in the
// left column under the event tracker, clear of the top-right buttons and the boss bar. The vial is code-drawn until its art lands
// (docs/2026-11-16-art-brief-score-and-board.md A1: ui/hud/chain_gauge, one frame per stage).
import { CHAIN, breakdown } from "../score.js";

export const CHAIN_HUD = Object.freeze({ x: 8, y: 64, vialW: 8, vialH: 16, barW: 56 });
export const POINTS_MIN = 30; // a kill floats its points from here up: a special at x2, a swarmer at x3 (fewer numbers in the swarm)

export function chainHud(world) {
  const s = world.score;
  if (!s) return null;
  const top = s.stage === CHAIN.stages.length - 1;
  return {
    score: breakdown(world).total,
    stage: s.stage,
    mult: CHAIN.stages[s.stage],
    fill: top ? 1 : (s.chain - s.stage * CHAIN.per) / CHAIN.per, // progress to the next stage
    timer: s.lastKillT == null ? 0 : Math.max(0, 1 - (world.t - s.lastKillT) / CHAIN.timer), // the time left before a stage drops
    top,
  };
}

// memo is the caller's (main.js), carried frame to frame. A drop in a frame where the diver lost a heart is a break; any other drop is
// the timer running out. A new floor's world (or a restart) resets the memo without a sound.
export function chainFeel(memo, world) {
  const s = world.score, out = { up: false, broke: false, drop: false };
  if (!s) return out;
  if (memo.world === world && memo.stage != null) {
    if (s.stage > memo.stage) out.up = true;
    else if (s.stage < memo.stage) {
      if (world.heartsLost > memo.hearts) out.broke = true;
      else out.drop = true;
    }
  }
  memo.world = world; memo.stage = s.stage; memo.hearts = world.heartsLost;
  return out;
}

export const showPoints = (pts) => (pts ?? 0) >= POINTS_MIN;

// The stage's warm colour: dim peach at x1 to crit gold at the top (the brief's palette; never the diver's mint or danger yellow).
const WARM = ["#C98F7A", "#FFB59A", "#FFC58A", "#FFD27A", "#FFDA5A", "#FFE03A"];
export const stageColour = (stage) => WARM[Math.max(0, Math.min(WARM.length - 1, stage))];
