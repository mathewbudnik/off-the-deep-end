// Lab depth: the one score a player says and shares (Mathew 2026-11-03). A fraction of the six floors, like Wordle's "4/6", so a
// near miss shows ("5/6"), beating the boss is "6/6", and endless counts on past it ("6/6 +3"). Code still calls a floor a tier.
import { FINAL_TIER } from "./waves.js";

export const depthOf = (tier) => (tier <= FINAL_TIER ? `${tier}/${FINAL_TIER}` : `${FINAL_TIER}/${FINAL_TIER} +${tier - FINAL_TIER}`);

// A finished run's depth: the endless tier if it went on, else the floor reached (a clear is the full six).
export const labDepth = (result) =>
  depthOf(result.endless ? result.endless.tier : result.cleared ? FINAL_TIER : Math.min(result.tierReached ?? 1, FINAL_TIER));
