// Hidden reactions: named two-augment synergies the player is never told about.
// Never shown in UI before one fires (Tasks 8 and 10). combat.js (Task 6) interprets `effect`.
//
// effect = { on, effect, colour, chance?, ...params }
//   on     : "onHit" | "onKill" | "onDash"  (when it may trigger)
//   chance : 0-1 proc chance per trigger (omitted = always)
//   colour : warm hex (orange/red/pink/yellow/cream); purple only when a mythic is in the pair
//   dmgMult is a multiple of the player's current hit damage; these are the biggest numbers in the game.
// Effect vocabulary:
//   nova{radius,dmgMult}              instant ring blast around the trigger point
//   firestorm{radius,dmgMult,dps,dur} blast that leaves burning ground / burn on everything hit
//   lightning{n,dmgMult}              n instant arc strikes on nearby foes
//   shatter{radius,dmgMult}           blast; slowed foes in range take double
//   burst{n,dmgMult}                  n shards fired radially
//   beam{length,dmgMult}              piercing line along the shot direction
//   lifeNova{radius,dmgMult,heal}     blast that also heals the player
//   singularity{radius,dur,dps}       black hole that pulls and grinds foes
import { AUGMENTS, getAugment } from "./augments.js";

const R = (id, name, a, b, effect) => ({ id, name, needs: [a, b], effect });

export const REACTIONS = [
  // ---- two commons (cheap builds can find these) ----
  R("pinball-blast", "PINBALL BLAST", "boing-bullets", "pocket-boom",
    { on: "onKill", effect: "nova", radius: 90, dmgMult: 4, chance: 0.35, colour: "#ff7a45" }),
  R("afterburner", "AFTERBURNER", "cheetah-glands", "skid-marks",
    { on: "onDash", effect: "firestorm", radius: 80, dmgMult: 3, dps: 10, dur: 3, colour: "#ff5a36" }),
  R("shish-kebab", "SHISH KEBAB", "needle-nose", "smoldering-spit",
    { on: "onHit", effect: "firestorm", radius: 55, dmgMult: 3, dps: 8, dur: 3, chance: 0.2, colour: "#ff8c42" }),
  R("blood-bloom", "BLOOD BLOOM", "fountain-fangs", "mini-me-maker", // R1: rehomed off Pocket Boom (max 3 reactions per card)
    { on: "onKill", effect: "lifeNova", radius: 80, dmgMult: 3.5, heal: 4, chance: 0.3, colour: "#ff4d6d" }),
  R("sugar-rush", "SUGAR RUSH", "rage-juice", "bullet-hose-gland", // R1: Overcharged Spleen folded into Rage Juice
    { on: "onHit", effect: "burst", n: 6, dmgMult: 1.5, chance: 0.2, colour: "#ffd166" }),
  R("soda-geyser", "SODA GEYSER", "bubble-bladder", "pocket-boom", // 2026-11-22 cut: was Fizzy Legs (folded into Bubble Bladder)
    { on: "onDash", effect: "nova", radius: 100, dmgMult: 4, colour: "#ffb3c1" }),
  R("bloodbath", "BLOODBATH", "bloodlust-meter", "daisy-zapper",
    { on: "onKill", effect: "lightning", n: 4, dmgMult: 3, chance: 0.4, colour: "#ff3b3b" }),
  R("dead-eye", "DEAD EYE", "lucky-tooth", "needle-nose",
    { on: "onHit", effect: "beam", length: 320, dmgMult: 4, chance: 0.15, colour: "#fff1d0" }),

  // ---- rares and commons ----
  R("flash-freeze", "FLASH FREEZE", "frostbite-fang", "body-slam", // 2026-11-22 cut: rehomed off Quake Boots
    { on: "onDash", effect: "shatter", radius: 130, dmgMult: 5, colour: "#ffe8b0" }),
  R("sonic-boom", "SONIC BOOM", "cheetah-glands", "bubble-bladder", // 2026-11-22 cut: rehomed off Quake Boots
    { on: "onDash", effect: "nova", radius: 140, dmgMult: 5, colour: "#ffd24a" }),
  R("phantom-quake", "PHANTOM QUAKE", "shadow-legion", "body-slam", // 2026-11-22 cut: rehomed off Quake Boots
    { on: "onDash", effect: "nova", radius: 120, dmgMult: 5, colour: "#ff9e6b" }),
  R("napalm-pinata", "NAPALM PINATA", "smoldering-spit", "pocket-boom",
    { on: "onKill", effect: "firestorm", radius: 120, dmgMult: 5, dps: 18, dur: 4, chance: 0.4, colour: "#ff6a1a" }),
  R("thunder-crit", "THUNDER CRIT", "daisy-zapper", "lucky-tooth",
    { on: "onHit", effect: "lightning", n: 5, dmgMult: 3, chance: 0.2, colour: "#ffe066" }),
  R("echo-storm", "ECHO STORM", "echo-of-violence", "daisy-zapper",
    { on: "onHit", effect: "lightning", n: 6, dmgMult: 4, chance: 0.2, colour: "#a855f7" }),

  // ---- prismatics ----
  R("kaleidoscope", "KALEIDOSCOPE", "frostbite-fang", "boing-bullets", // R1: Prism Splitter retired; its cryo element carries on
    { on: "onHit", effect: "burst", n: 10, dmgMult: 2, chance: 0.2, colour: "#ff9fb2" }),
  // The big reaction of a pair takes over from its small one once both cards are level 2 (level 3 until 2026-11-17: 4 of 94 bot runs holding a pair ever got there).
  { ...R("pinball-apocalypse", "PINBALL APOCALYPSE", "boing-bullets", "pocket-boom",
    { on: "onKill", effect: "nova", radius: 160, dmgMult: 6, chance: 0.4, colour: "#ff5a1f" }), minLevel: 2, supersedes: "pinball-blast" },
  { ...R("perfect-storm", "PERFECT STORM", "lucky-tooth", "needle-nose",
    { on: "onHit", effect: "beam", length: 420, dmgMult: 6, chance: 0.15, colour: "#ffe9b8" }), minLevel: 2, supersedes: "dead-eye" },
  R("last-stand", "LAST STAND", "last-gasp-glory", "skid-marks", // 2026-11-22 cut: rehomed off Rewind Rift (R1: off Quake Boots)
    { on: "onDash", effect: "nova", radius: 180, dmgMult: 7, colour: "#ff2d2d" }),

  // ---- mythics ----
  R("absolute-zero", "ABSOLUTE ZERO", "frostbite-fang", "black-hole-burps",
    { on: "onKill", effect: "singularity", radius: 90, dur: 3, dps: 35, chance: 0.25, colour: "#c084fc" }),
  R("event-horizon", "EVENT HORIZON", "black-hole-burps", "bloodrush", // R1: rehomed off Pocket Boom (max 3 per card)
    { on: "onKill", effect: "singularity", radius: 110, dur: 3, dps: 45, chance: 0.2, colour: "#a855f7" }),
  { ...R("eclipse", "ECLIPSE", "shadow-legion", "body-slam", // 2026-11-22 cut: rehomed off Quake Boots
    { on: "onDash", effect: "nova", radius: 220, dmgMult: 9, colour: "#b983ff" }), minLevel: 2, supersedes: "phantom-quake" },
  R("golden-age", "GOLDEN AGE", "midas-apocalypse", "rage-juice",
    { on: "onKill", effect: "nova", radius: 130, dmgMult: 6, chance: 0.35, colour: "#ffc233" }),
  R("blood-opera", "BLOOD OPERA", "fountain-fangs", "immortal-meat-pact",
    { on: "onKill", effect: "lifeNova", radius: 140, dmgMult: 6, heal: 10, chance: 0.35, colour: "#ff3d6e" }),
];

// owned: Map id -> level. A reaction with minLevel needs every card at that level; one that supersedes another replaces it when both are on.
export function activeReactions(owned) {
  const on = REACTIONS.filter((r) => r.needs.every((id) => (owned.get(id) || 0) >= (r.minLevel ?? 1)));
  const replaced = new Set(on.map((r) => r.supersedes).filter(Boolean));
  return on.filter((r) => !replaced.has(r.id));
}

export function reachableReactions(ids) {
  const set = new Set(ids);
  return REACTIONS.filter((r) => r.needs.every((id) => set.has(id))).length;
}
