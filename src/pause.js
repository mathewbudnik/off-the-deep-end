// Pause (docs/2026-11-11-polish-audit.md P1). A paused fight takes no steps, so the run, its replay log and the ranked
// time (world.runTime, a sum of steps) are untouched: pausing is allowed in the daily (Spelunky 2's daily allows it).
// A resume counts the player back in on the wall clock before steps start again (Brotato, Enter the Gungeon).
//   createPause() -> { paused, resumeAt }        pausable(gameState) -> bool (only a running fight or endless)
//   pause(p)   resume(p, nowSec, { countdown })   tickPause(p, nowSec) -> true when the sim may step this frame
//   countLeft(p, nowSec) -> 3 | 2 | 1 | null      buildModel(owned) -> the pause sheet's item rows
import { getAugment } from "./augments.js";
import { effectLine } from "./ui/augment-copy.js";

export const RESUME_COUNT = 3; // seconds of 3-2-1 before the fight runs again

export const createPause = () => ({ paused: false, resumeAt: null });
export const pausable = (state) => state === "fight" || state === "endless";

export function pause(p) {
  p.paused = true;
  p.resumeAt = null; // pausing again during a count stops the count
  return p;
}

export function resume(p, now, { countdown = true } = {}) {
  if (p.paused && p.resumeAt == null) p.resumeAt = countdown ? now + RESUME_COUNT : now;
  return p;
}

// Called once a frame. Clears the pause when its count has run out.
export function tickPause(p, now) {
  if (!p.paused) return true;
  if (p.resumeAt != null && now >= p.resumeAt) { p.paused = false; p.resumeAt = null; return true; }
  return false;
}

export const countLeft = (p, now) => (p.paused && p.resumeAt != null ? Math.min(RESUME_COUNT, Math.max(1, Math.ceil(p.resumeAt - now))) : null);

// The build as the pause sheet lists it, in pick order: name, level, rarity and the item's rule at its level (real numbers, no advice).
export function buildModel(owned) {
  return [...(owned ?? new Map())].map(([id, level]) => {
    const a = getAugment(id);
    return a ? { id, name: a.name, level, tier: a.tier, line: effectLine(id, Math.max(1, level)) } : null;
  }).filter(Boolean);
}
