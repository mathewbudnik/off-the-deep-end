// Section doors (ROADMAP 3.1, docs/2026-11-16-section-doors-design.md; Hades' chamber doors, the Slay the Spire map): after reels 1-4 the
// diver picks one of two seeded doors into the next floor, each with a hazard and a reward.
//   DOORS[kind]            the door's numbers: speed (foe speed on that floor), grateEvery and grateFree (the grate clock, and whether the
//                          stream pays for its pack), pods (banked picks added), reelUp (rarity steps for the next reel).
//   doorsFor(day, floor)   -> [kindA, kindB] for the floor the doors lead to (2-5), or null (floor 1, the boss floor). Same day, same doors.
//   raisedTier(tier, n)    the reel rarity n steps up, never past prismatic (a mythic reel stays mythic).
import { rngFor, shuffle } from "./rng.js";
import { FINAL_TIER } from "./waves.js";

// Parked (Mathew 2026-11-22): the door screen was one screen too many between floors, so the game skips it. The doors stay defined and
// tested; game.js offers them only while this is true.
export const DOORS_ON = false;

export const DOORS = Object.freeze({
  flooded: Object.freeze({ name: "FLOODED", speed: 1.2, pods: 1 }),
  vents: Object.freeze({ name: "VENTS", grateEvery: 3.5, grateFree: true, reelUp: 1 }),
  quiet: Object.freeze({ name: "QUIET" }),
});
export const DOOR_KINDS = Object.keys(DOORS);
export const DOOR_FLOORS = [2, 3, 4, 5];

const RARITY_UP = ["common", "rare", "prismatic"];
export const raisedTier = (tier, n = 1) => (RARITY_UP.includes(tier) ? RARITY_UP[Math.min(RARITY_UP.length - 1, RARITY_UP.indexOf(tier) + n)] : tier);

// The reel after floor `floor` is reel `floor`; VENTS only leads somewhere its reward is real.
export function doorsFor(day, floor) {
  if (!DOOR_FLOORS.includes(floor) || floor >= FINAL_TIER) return null;
  const reel = day.reelTiers?.[floor - 1];
  const kinds = DOOR_KINDS.filter((k) => k !== "vents" || raisedTier(reel) !== reel);
  return shuffle(rngFor(day.seedKey ?? day.key, "doors" + floor), kinds).slice(0, 2);
}

// What a door says, in real numbers, for the door screen and the watch view.
export function doorLines(kind, reelTier) {
  if (kind === "flooded") return { hazard: "foes +20% speed", reward: "+1 pod" };
  if (kind === "vents") return { hazard: "a breach every 3.5 s", reward: `next reel ${raisedTier(reelTier).toUpperCase()}` };
  return { hazard: "no hazard", reward: "no reward" };
}
