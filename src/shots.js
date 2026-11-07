// Shared weapon and projectile composition. This module has no world/combat dependencies.
// A fired shot keeps the returned record frozen; only its position, velocity and collision state mutate.
import { getAugment, levelFactor } from "./augments.js";
import { rngFor } from "./rng.js";
import * as M from "./dmath.js";

export const SHOT_CAPS = Object.freeze({ pierce: 8, bounce: 8, split: 8, generation: 1 });
export const BOUNCE_RANGE = 150, SPLIT_RANGE = 100, SPLIT_FLIGHT_RANGE = 180;

const freeze = (value) => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
};

// Gun of the Day's current base dart. Future weapons/items modify this same record.
export const BASE_SHOT = freeze({
  weaponId: "gun-of-the-day-dart",
  body: "dart",
  path: "straight",
  count: 1,
  spread: 0,
  speed: 520,
  length: 18,
  width: 6,
  range: M.hypot(450, 800),
  pierce: 0,
  bounce: 0,
  bounceRange: BOUNCE_RANGE,
  split: 0,
  splitRange: SPLIT_RANGE,
  splitFlightRange: SPLIT_FLIGHT_RANGE,
  splitSpread: 0.55,
  damageMult: 1,
  secondaryDamageMult: 1,
  splitDamageMult: 0,
  proc: { coefficient: 1, generation: 0 },
  visual: { sprite: "hero/shot_player", scale: 1.5, colour: "#7CF5D0" },
  rateMult: 1,
  sway: 0,
  gun: { sprite: "hero/hero_weapon_dartgun", tip: [22, 12] },
  sources: [],
});

// Gun of the Day (Mathew, 2026-10-27; docs/2026-10-27 GDD): the day's weapon is the base record every augment modifies.
// rateMult scales the build's fire rate, damageMult the build's damage per projectile. count projectiles leave per trigger in an
// even fan `spread` radians wide (only the first one procs on-hit effects). sway is a deterministic per-trigger aim wobble.
// procEvery: only every Nth trigger runs on-hit effects (the rifle's stream would otherwise proc twice as often as any other gun).
// gun is the held sprite and its muzzle point in sprite pixels. "dart" is the pre-weapon default (unit tests, bare worlds).
const DEG = Math.PI / 180;
// Range identity (cycle 2, provisional; Enter the Gungeon and Nuclear Throne guns set where you stand): a gun's first hit scales
// from at[0] at `near` flight distance to at[1] at `far`, linear between, clamped outside. The shotgun pulls you in, the rifle keeps you out.
export const SHOTGUN_FALLOFF = freeze({ near: 50, far: 250, at: [1.1, 0.6] });
export const RIFLE_FALLOFF = freeze({ near: 60, far: 200, at: [0.85, 1.2] });
export function rangeMult(spec, flown) {
  const f = spec.falloff;
  if (!f) return 1;
  const k = Math.min(1, Math.max(0, (flown - f.near) / (f.far - f.near)));
  return f.at[0] + (f.at[1] - f.at[0]) * k;
}
export const WEAPONS = freeze({
  dart: BASE_SHOT,
  pistol: { ...BASE_SHOT, weaponId: "plasma-pistol", rateMult: 1.6 / 3, damageMult: 2.4, speed: 360, length: 22, width: 9,
    visual: { ...BASE_SHOT.visual, scale: 2.4 }, gun: { sprite: "hero/hero_weapon_plasma_pistol", tip: [43, 12] } },
  rifle: { ...BASE_SHOT, weaponId: "plasma-rifle", rateMult: 5.5 / 3, damageMult: 0.6, procEvery: 2, speed: 560, length: 16, width: 5, sway: 6 * DEG, falloff: RIFLE_FALLOFF,
    visual: { ...BASE_SHOT.visual, scale: 1.2 }, gun: { sprite: "hero/hero_weapon_plasma_rifle", tip: [47, 12] } },
  shotgun: { ...BASE_SHOT, weaponId: "trench-shotgun", rateMult: 1.3 / 3, damageMult: 0.95, count: 6, spread: 30 * DEG, speed: 450, range: 260, length: 12, width: 6, falloff: SHOTGUN_FALLOFF,
    visual: { ...BASE_SHOT.visual, scale: 1.1 }, gun: { sprite: "hero/hero_weapon_trench_shotgun", tip: [47, 11] } },
});
export const WEAPON_IDS = ["pistol", "rifle", "shotgun"];
export const WEAPON_NAMES = { dart: "DART GUN", pistol: "PLASMA PISTOL", rifle: "PLASMA RIFLE", shotgun: "TRENCH SHOTGUN" };
export const weaponForDay = (key) => WEAPON_IDS[Math.floor(rngFor(key, "weapon")() * WEAPON_IDS.length)];

// Collision counts are additive and capped; levels keep the existing damage-factor rule.
// Sources are sorted so map insertion order cannot change the result.
export function composeShotSpec(owned, base = BASE_SHOT) {
  const behaviors = [];
  for (const [id, level] of owned) {
    const augment = getAugment(id);
    for (const hook of augment?.hooks || []) {
      if (hook.hook === "onHit" && ["pierce", "bounce", "split"].includes(hook.effect)) {
        behaviors.push({ id, level, ...hook });
      }
    }
  }
  behaviors.sort((a, b) => a.id.localeCompare(b.id) || a.effect.localeCompare(b.effect));
  const sum = (effect) => behaviors.filter((b) => b.effect === effect).reduce((n, b) => n + b.n, 0);
  const maxFactor = behaviors.length ? Math.max(...behaviors.map((b) => levelFactor(b.level))) : 1;
  // Real follow-ups can miss unlike the old instant hits; 2.5x is the measured balance-suite compensation.
  const followupDamage = behaviors.length ? maxFactor * 2.5 : 1;
  const maxLevel = behaviors.length ? Math.max(...behaviors.map((b) => b.level)) : 1;
  const split = behaviors.filter((b) => b.effect === "split");
  const splitDamageMult = split.length ? Math.max(...split.map((b) => b.dmgMult * levelFactor(b.level))) : 0;
  return freeze({
    ...base,
    pierce: Math.min(SHOT_CAPS.pierce, sum("pierce")),
    bounce: Math.min(SHOT_CAPS.bounce, sum("bounce")),
    split: Math.min(SHOT_CAPS.split, sum("split")),
    secondaryDamageMult: followupDamage * base.damageMult,
    splitDamageMult: splitDamageMult * base.damageMult,
    proc: { ...base.proc },
    visual: { ...base.visual, scale: base.visual.scale * (1 + 0.08 * (maxLevel - 1)) },
    sources: behaviors.map(({ id, level, effect }) => ({ id, level, effect })),
  });
}

// Split children are real projectiles but cannot proc, pierce, bounce or split again.
export function splitShotSpec(parent) {
  return freeze({
    ...parent,
    body: "shard",
    speed: parent.speed * 1.25,
    length: parent.length * 0.85,
    width: parent.width * 0.85,
    range: parent.splitFlightRange,
    pierce: 0,
    bounce: 0,
    split: 0,
    damageMult: parent.splitDamageMult,
    secondaryDamageMult: parent.splitDamageMult,
    splitDamageMult: 0,
    proc: { coefficient: 0, generation: Math.min(SHOT_CAPS.generation, parent.proc.generation + 1) },
    visual: { ...parent.visual, scale: parent.visual.scale * 0.75 },
    sources: parent.sources,
  });
}
