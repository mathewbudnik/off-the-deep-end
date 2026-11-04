// Specimens (docs/2026-11-03-hit-word-deduction-design.md, slice D1): on depths 1-5 a few grunts wear one of today's boss
// layers, in the boss's order (depths 1-2 layer 1, 3-4 layer 2, 5 layer 3). They take the boss's layer multiplier, and the
// first hit on a layer reads the build against it in one word (Pokémon's "super effective", Borderlands' damage words).
//   specimenLayer(key, tier) -> layer | null        specimenOrdinals(seedKey, tier) -> Set of grunt-spawn ordinals
import { rngFor } from "./rng.js";
import { ALL_BOSS_LAYERS, bossForDay } from "./bosses.js";
import { FINAL_TIER } from "./waves.js";

export const SPECIMENS_PER_TIER = 3;
const FIRST = 2, SPAN = 14; // specimens are grunt spawns FIRST..FIRST+SPAN-1 of the floor: early enough to meet, never the opener
export const WORDS = { strong: "VULNERABLE", resist: "RESISTED" };
export const SPECIMEN_HP = 2; // a specimen is a tougher grunt, so the layer multiplier is a real test: x1.5 clears it near normal pace, x0.5 struggles

export function specimenLayer(key, tier) {
  if (!(tier >= 1 && tier < FINAL_TIER)) return null;
  return ALL_BOSS_LAYERS[bossForDay(key)][tier <= 2 ? 0 : tier <= 4 ? 1 : 2];
}

// Seeded per day and floor, on its own stream, so no other draw moves.
export function specimenOrdinals(seedKey, tier) {
  const rng = rngFor(seedKey, "specimen" + tier), pool = Array.from({ length: SPAN }, (_, i) => FIRST + i), out = new Set();
  while (out.size < SPECIMENS_PER_TIER) out.add(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}
