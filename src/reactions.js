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
  R("afterburner", "AFTERBURNER", "jet-heels", "skid-marks",
    { on: "onDash", effect: "firestorm", radius: 80, dmgMult: 3, dps: 10, dur: 3, colour: "#ff5a36" }),
  R("shish-kebab", "SHISH KEBAB", "needle-nose", "smoldering-spit",
    { on: "onHit", effect: "firestorm", radius: 55, dmgMult: 3, dps: 8, dur: 3, chance: 0.2, colour: "#ff8c42" }),
  R("blood-bloom", "BLOOD BLOOM", "gut-snack", "pocket-boom",
    { on: "onKill", effect: "lifeNova", radius: 80, dmgMult: 3.5, heal: 4, chance: 0.3, colour: "#ff4d6d" }),
  R("sugar-rush", "SUGAR RUSH", "rage-juice", "twitch-finger",
    { on: "onHit", effect: "burst", n: 6, dmgMult: 1.5, chance: 0.2, colour: "#ffd166" }),
  R("soda-geyser", "SODA GEYSER", "fizzy-legs", "pocket-boom",
    { on: "onDash", effect: "nova", radius: 100, dmgMult: 4, colour: "#ffb3c1" }),
  R("bloodbath", "BLOODBATH", "bloodlust-meter", "daisy-zapper",
    { on: "onKill", effect: "lightning", n: 4, dmgMult: 3, chance: 0.4, colour: "#ff3b3b" }),
  R("dead-eye", "DEAD EYE", "eagle-eyeballs", "needle-nose",
    { on: "onHit", effect: "beam", length: 320, dmgMult: 4, chance: 0.15, colour: "#fff1d0" }),

  // ---- rares and commons ----
  R("flash-freeze", "FLASH FREEZE", "frostbite-fang", "quake-boots",
    { on: "onDash", effect: "shatter", radius: 130, dmgMult: 5, colour: "#ffe8b0" }),
  R("sonic-boom", "SONIC BOOM", "cheetah-glands", "quake-boots",
    { on: "onDash", effect: "nova", radius: 140, dmgMult: 5, colour: "#ffd24a" }),
  R("phantom-quake", "PHANTOM QUAKE", "mirage-mojo", "quake-boots",
    { on: "onDash", effect: "nova", radius: 120, dmgMult: 5, colour: "#ff9e6b" }),
  R("napalm-pinata", "NAPALM PINATA", "pilot-light", "revenge-pinata",
    { on: "onKill", effect: "firestorm", radius: 120, dmgMult: 5, dps: 18, dur: 4, chance: 0.4, colour: "#ff6a1a" }),
  R("cash-cow", "CASH COW", "loot-goblin", "hoarders-hunger",
    { on: "onKill", effect: "nova", radius: 90, dmgMult: 4, chance: 0.3, colour: "#ffd700" }),
  R("thunder-crit", "THUNDER CRIT", "daisy-zapper", "lucky-tooth",
    { on: "onHit", effect: "lightning", n: 5, dmgMult: 3, chance: 0.2, colour: "#ffe066" }),
  R("echo-storm", "ECHO STORM", "echo-of-violence", "chain-gang-grin",
    { on: "onHit", effect: "lightning", n: 6, dmgMult: 4, chance: 0.2, colour: "#a855f7" }),

  // ---- prismatics ----
  R("kaleidoscope", "KALEIDOSCOPE", "prism-splitter", "ricochet-rapture",
    { on: "onHit", effect: "burst", n: 10, dmgMult: 2, chance: 0.2, colour: "#ff9fb2" }),
  R("pinball-apocalypse", "PINBALL APOCALYPSE", "ricochet-rapture", "volcano-burp",
    { on: "onKill", effect: "nova", radius: 160, dmgMult: 6, chance: 0.4, colour: "#ff5a1f" }),
  R("perfect-storm", "PERFECT STORM", "crit-cathedral", "skewer-storm",
    { on: "onHit", effect: "beam", length: 420, dmgMult: 6, chance: 0.15, colour: "#ffe9b8" }),
  R("last-stand", "LAST STAND", "last-gasp-glory", "phase-stomp",
    { on: "onDash", effect: "nova", radius: 180, dmgMult: 7, colour: "#ff2d2d" }),

  // ---- mythics ----
  R("absolute-zero", "ABSOLUTE ZERO", "frostbite-fang", "black-hole-burps",
    { on: "onKill", effect: "singularity", radius: 120, dur: 4, dps: 60, chance: 0.4, colour: "#c084fc" }),
  R("event-horizon", "EVENT HORIZON", "black-hole-burps", "volcano-burp",
    { on: "onKill", effect: "singularity", radius: 160, dur: 5, dps: 90, chance: 0.35, colour: "#a855f7" }),
  R("eclipse", "ECLIPSE", "shadow-legion", "phase-stomp",
    { on: "onDash", effect: "nova", radius: 220, dmgMult: 9, colour: "#b983ff" }),
  R("golden-age", "GOLDEN AGE", "midas-apocalypse", "wrecking-skull",
    { on: "onKill", effect: "nova", radius: 130, dmgMult: 6, chance: 0.35, colour: "#ffc233" }),
  R("blood-opera", "BLOOD OPERA", "fountain-fangs", "immortal-meat-pact",
    { on: "onKill", effect: "lifeNova", radius: 140, dmgMult: 6, heal: 10, chance: 0.35, colour: "#ff3d6e" }),
];

export function activeReactions(owned) {
  return REACTIONS.filter((r) => r.needs.every((id) => owned.has(id)));
}

export function reachableReactions(ids) {
  const set = new Set(ids);
  return REACTIONS.filter((r) => r.needs.every((id) => set.has(id))).length;
}

// The first reaction (in REACTIONS order) this id would complete with an owned partner and that is not active yet, as display names.
export function comboFor(id, owned) {
  for (const r of REACTIONS) {
    if (!r.needs.includes(id)) continue;
    const others = r.needs.filter((n) => n !== id);
    if (!others.every((n) => owned.has(n)) || r.needs.every((n) => owned.has(n))) continue;
    return { partner: getAugment(others[0]).name, reaction: r.name };
  }
  return null;
}
