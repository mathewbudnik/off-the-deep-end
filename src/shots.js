// Shared weapon and projectile composition. This module has no world/combat dependencies.
// A fired shot keeps the returned record frozen; only its position, velocity and collision state mutate.
import { getAugment, levelFactor } from "./augments.js";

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
  range: Math.hypot(450, 800),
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
  sources: [],
});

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
    secondaryDamageMult: followupDamage,
    splitDamageMult,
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
