// The screen earns its layers (viral loop V7, docs/2026-11-15-viral-loop-design.md, call 5): the sim is the same for everyone; only
// labels and explanations wait until the player has met what they explain (Hades unlocks its systems as you reach them; Celeste keeps
// the screen quiet so every tell reads).
//   disclosure(history, { deepNow }) -> { stage, reactions, layers, featured, variant, anomaly }
//     history: storage.history() records ({ tierReached, cleared }); deepNow: the dive in progress is on the boss floor.
//     dive 1-2: the gun, hearts, and item cards with one line and numbers (stage "first")
//     dive 3 on: reaction names, the first-reaction banner (stage "regular")
//     reaching the boss: elements against layers (stage "boss", and everything before it)
//     first clear: featured items, the boss's variant name, the Anomaly class (stage "cleared")
// A veteran's saved history already qualifies for everything. Every label that waits reads this; nothing in the sim does.
import { FINAL_TIER } from "./waves.js";

export const REACTIONS_FROM_DIVE = 3;
export const STAGES = ["first", "regular", "boss", "cleared"];

export function disclosure(history = [], { deepNow = false } = {}) {
  const cleared = history.some((r) => r.cleared);
  const boss = cleared || deepNow || history.some((r) => (r.tierReached ?? 0) >= FINAL_TIER);
  const reactions = boss || history.length >= REACTIONS_FROM_DIVE - 1; // two dives filed: this is the third
  return {
    stage: cleared ? "cleared" : boss ? "boss" : reactions ? "regular" : "first",
    reactions, layers: boss, featured: cleared, variant: cleared, anomaly: cleared,
  };
}
// Everything shown: tools, tests and anything with no history to read.
export const ALL = Object.freeze(disclosure([{ cleared: true, tierReached: FINAL_TIER }]));
