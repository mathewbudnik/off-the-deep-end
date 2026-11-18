// Shared weapon and projectile composition. This module has no world/combat dependencies.
// A fired shot keeps the returned record frozen; only its position, velocity and collision state mutate.
import { getAugment, hookAt, factorFor } from "./augments.js";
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
export const LANCE_BOLT = freeze({ form: "bolt", rays: 1, dmg: 1, reach: 1, width: 0.75, life: 0.2 }); // Needle Nose's laser on a plain gun (see lanceShape)
export const BASE_SHOT = freeze({
  lance: LANCE_BOLT,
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
// burst: see PISTOL_BURST. procEvery: only every Nth trigger runs on-hit effects (the rifle's stream would otherwise proc twice as often as any other gun).
// gun is the held sprite and its muzzle point in sprite pixels (span: the drawn length bound, default 28). "dart" is the pre-weapon default (unit tests, bare worlds).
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
// A burst gun fires n rounds `rate` times the build's fire rate apart (20 a second at the base 3), then waits `reload` more of those gaps
// (40 gaps: 2 s at base) before the next burst. Fire-rate items shorten both. burstRate: the average trigger rate, as a rateMult.
export const PISTOL_BURST = freeze({ n: 17, rate: 20 / 3, reload: 40 });
// Needle Nose converts the gun's shot into a laser (Mathew 2026-11-18). Lance damage is the gun's own damage per shot x dmg, so a slow heavy
// gun already hits harder per laser and a fast gun lands more of them: fire rate balances itself. Provisional, borrowed from Enter the
// Gungeon's and Nuclear Throne's laser guns: a heavy gun is one long beam, a spread gun is a fan of thin ones, an automatic is a held stream.
//   rays: lasers per trigger, in the gun's own even fan. dmg: x the shot's damage, per laser. reach, width: x the item's. maxReach: the
//   gun's range caps it. life: seconds a laser stays lit.
// The laser this gun makes of a Needle Nose hook at its level.
export function lanceShape(hook, gun) {
  const l = gun.lance ?? LANCE_BOLT;
  return { form: l.form, rays: l.rays, dmg: l.dmg, life: l.life, reach: Math.min(hook.reach * l.reach, l.maxReach ?? Infinity), width: hook.width * l.width };
}
export const burstRate = (b) => b.rate * b.n / (b.n + b.reload);
export const WEAPONS = freeze({
  dart: BASE_SHOT,
  // Burst pistol (Mathew 2026-11-12): PISTOL_BURST rounds fast, then a reload. rateMult is the average over a whole cycle (gunDps, the
  // "sniper is slowest" rule); damageMult keeps the old single-shot pistol's damage per second (2.4 x 1.6/3), so only the rhythm changed.
  // Small fast rounds: the pistol's own bolt drawn at visual.spriteScale, so a burst reads as a stream of bullets, not a wall of arrows.
  pistol: { ...BASE_SHOT, weaponId: "plasma-pistol", burst: PISTOL_BURST, rateMult: burstRate(PISTOL_BURST), damageMult: (2.4 * 1.6 / 3) / burstRate(PISTOL_BURST),
    procEvery: 2, speed: 620, length: 12, width: 5,
    visual: { ...BASE_SHOT.visual, scale: 1.2, spriteScale: 0.6 }, gun: { sprite: "hero/hero_weapon_plasma_pistol", tip: [55, 12], span: 26 } },
  rifle: { ...BASE_SHOT, lance: freeze({ form: "stream", rays: 1, dmg: 1, reach: 1, width: 0.75, life: 0.26 }), weaponId: "plasma-rifle", rateMult: 5.5 / 3, damageMult: 0.6, procEvery: 2, speed: 560, length: 16, width: 5, sway: 6 * DEG, falloff: RIFLE_FALLOFF,
    visual: { ...BASE_SHOT.visual, scale: 1.2 }, gun: { sprite: "hero/hero_weapon_plasma_rifle", tip: [55, 5], span: 34 } },
  shotgun: { ...BASE_SHOT, lance: freeze({ form: "barrage", rays: 6, dmg: 0.5, reach: 1, maxReach: 260, width: 0.75, life: 0.26 }), weaponId: "trench-shotgun", rateMult: 1.3 / 3, damageMult: 0.95, count: 6, spread: 30 * DEG, speed: 450, range: 260, length: 12, width: 6, falloff: SHOTGUN_FALLOFF,
    visual: { ...BASE_SHOT.visual, scale: 1.1 }, gun: { sprite: "hero/hero_weapon_trench_shotgun", tip: [55, 9], span: 34 } },
  // Bolt sniper (provisional, Mathew decides by playtest): one round per bolt cycle that kills a floor-1 regular in one hit and
  // goes through into the foe behind it. Slower than any gun, so a pack that closes in is its weakness (Nuclear Throne's sniper,
  // Brotato's sniper rifle: big single hits, low rate). Its own pierce stacks with pierce items.
  sniper: { ...BASE_SHOT, lance: freeze({ form: "beam", rays: 1, dmg: 1.6, reach: 1.4, width: 1.5, life: 0.4 }), weaponId: "bolt-sniper", rateMult: 0.85 / 3, damageMult: 4.6, pierce: 1, speed: 1100, length: 30, width: 4,
    visual: { ...BASE_SHOT.visual, sprite: "hero/shot_bolt_sniper", scale: 1, colour: "#F2F7F0" }, gun: { sprite: "hero/hero_weapon_bolt_sniper", tip: [73, 10], span: 50, bolt: { at: 0.3, dur: 0.32 } } },
});
export const WEAPON_IDS = ["pistol", "rifle", "shotgun", "sniper"];
export const WEAPON_NAMES = { dart: "DART GUN", pistol: "PLASMA PISTOL", rifle: "PLASMA RIFLE", shotgun: "TRENCH SHOTGUN", sniper: "BOLT SNIPER" };
// The bolt-cycle beat after each shot (render and sound only): starts gun.bolt.at seconds after the shot and lasts gun.bolt.dur,
// squeezed to fit inside the fire interval when fire-rate items make it short. null for guns without a bolt.
export function boltWindow(spec, interval) {
  const b = spec?.gun?.bolt;
  if (!b) return null;
  const k = Math.min(1, (0.9 * interval) / (b.at + b.dur));
  return { at: b.at * k, dur: b.dur * k };
}
export const weaponForDay = (key) => WEAPON_IDS[Math.floor(rngFor(key, "weapon")() * WEAPON_IDS.length)];

// Collision counts are additive and capped; levels keep the existing damage-factor rule.
// Sources are sorted so map insertion order cannot change the result.
export function composeShotSpec(owned, base = BASE_SHOT) {
  const behaviors = [];
  for (const [id, level] of owned) {
    const augment = getAugment(id);
    for (const hook of augment?.hooks || []) {
      if (hook.hook === "onHit" && ["pierce", "bounce", "split"].includes(hook.effect)) {
        behaviors.push({ id, level, f: factorFor(augment, level), ...hookAt(hook, level) });
      }
    }
  }
  behaviors.sort((a, b) => a.id.localeCompare(b.id) || a.effect.localeCompare(b.effect));
  const sum = (effect) => behaviors.filter((b) => b.effect === effect).reduce((n, b) => n + b.n, 0);
  const maxFactor = behaviors.length ? Math.max(...behaviors.map((b) => b.f)) : 1; // a merged card's levels are its counts, not power
  // Real follow-ups can miss unlike the old instant hits; 2.5x is the measured balance-suite compensation.
  const followupDamage = behaviors.length ? maxFactor * 2.5 : 1;
  const maxLevel = behaviors.length ? Math.max(...behaviors.map((b) => b.level)) : 1;
  const split = behaviors.filter((b) => b.effect === "split");
  const splitDamageMult = split.length ? Math.max(...split.map((b) => b.dmgMult * b.f)) : 0;
  return freeze({
    ...base,
    pierce: Math.min(SHOT_CAPS.pierce, base.pierce + sum("pierce")), // the gun's own pierce (the sniper's) plus items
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
