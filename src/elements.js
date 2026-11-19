import * as M from "./dmath.js";
export const ELEMENTS = Object.freeze({
  PLASMA: "plasma",
  RADIATION: "radiation",
  NANITES: "nanites",
  GRAVITY: "gravity",
  CRYO: "cryo",
  KINETIC: "kinetic",
});

export const LAYERS = Object.freeze({
  FLESH: "flesh",
  PLATING: "plating",
  BARRIER: "barrier",
  SWARM: "swarm",
});

// Color-blind geometric glyphs (Roadmap Phase 0.5): every element and layer wears a distinct geometric shape
// so the boss puzzle is completely readable in greyscale or without color cues.
export const ELEMENT_GLYPHS = Object.freeze({
  plasma: "▲",      // Fire / Upward Triangle
  radiation: "❖",   // Biohazard / Diamond-Cross
  nanites: "◇",     // Hologram / Hollow Diamond
  gravity: "●",     // Singularity / Swarm Core
  cryo: "⬡",        // Snowflake / Hexagon
  kinetic: "⟫",     // Double Chevron
});

export const LAYER_GLYPHS = Object.freeze({
  flesh: "▲",       // Countered by Plasma
  plating: "❖",     // Countered by Radiation
  barrier: "◇",     // Countered by Nanites
  swarm: "●",       // Countered by Gravity
});

const MULTIPLIERS = {
  [ELEMENTS.PLASMA]: { [LAYERS.FLESH]: 1.5, [LAYERS.BARRIER]: 0.75 },
  [ELEMENTS.RADIATION]: { [LAYERS.PLATING]: 1.5, [LAYERS.SWARM]: 0.75 },
  [ELEMENTS.NANITES]: { [LAYERS.BARRIER]: 1.5, [LAYERS.FLESH]: 0.75 },
  [ELEMENTS.GRAVITY]: { [LAYERS.SWARM]: 1.5, [LAYERS.PLATING]: 0.75 },
  [ELEMENTS.CRYO]: {},
  [ELEMENTS.KINETIC]: {},
};

/**
 * Calculates damage for an elemental matchup.
 * @param {string} element - Value from ELEMENTS.
 * @param {string} layer - Value from LAYERS.
 * @param {number} baseDamage - Base damage amount.
 * @returns {{ finalDamage: number, multiplier: number, isStrong: boolean, isWeak: boolean }}
 */
export function calculateDamage(element, layer, baseDamage) {
  const multiplier = MULTIPLIERS[element][layer] ?? 1;
  return {
    finalDamage: baseDamage * multiplier,
    multiplier,
    isStrong: multiplier === 1.5,
    isWeak: multiplier === 0.75,
  };
}

// The element that is strong against a layer (plasma > flesh, radiation > plating, nanites > barrier, gravity > swarm).
export const counterElement = (layer) => Object.keys(MULTIPLIERS).find((el) => MULTIPLIERS[el][layer] > 1) ?? null;

export const STATUS_PAYLOADS = Object.freeze({
  plasma: Object.freeze({
    dps: 6.0,                // 6 damage per second
    duration: 3.0,           // Lasts 3.0 seconds (18 total DoT)
    tickInterval: 0.5,       // Ticks every 0.5s
    vfx: "burn_orange"
  }),
  radiation: Object.freeze({
    decayPctPerSec: 0.25,    // Decays 25% of current Plating armor per second
    duration: 4.0,           // Lasts 4.0 seconds
    tickInterval: 0.5,
    vfx: "decay_lime"
  }),
  nanites: Object.freeze({
    leechPerSec: 15.0,       // Drains 15 Barrier shield HP per second into player
    chainTargetCount: 2,     // Arcs to 2 adjacent foes within 80 units
    chainDamagePct: 0.5,     // Deals 50% damage to chain targets
    duration: 3.0,
    tickInterval: 0.5,
    vfx: "arc_violet"
  }),
  gravity: Object.freeze({
    vortexRadius: 90,        // Pulls enemies within 90 units
    pullForce: 120,          // 120 units/s pull speed toward epicenter
    staggerDuration: 0.35,   // Micro-stuns swarms
    duration: 2.0,
    vfx: "vortex_navy"
  }),
  cryo: Object.freeze({
    speedMultiplier: 0.65,   // Slows enemy movement by 35%
    duration: 2.0,           // Slow lasts 2.0 seconds
    stackThreshold: 3,       // 3 stacks within 2s triggers SHATTER
    shatterFreezeDuration: 2.0, // 2.0s complete immobility
    shatterBurstDamage: 30,  // 30 instant flat damage on freeze trigger
    vfx: "frost_cyan"
  })
});

export const AUGMENT_ELEMENT_MAP = Object.freeze({
  // 🔥 PLASMA AUGMENTS (Fire / Heat / Explosive Trail):
  "smoldering-spit": ELEMENTS.PLASMA,
  "pilot-light": ELEMENTS.PLASMA,
  "volcano-burp": ELEMENTS.PLASMA,
  "skid-marks": ELEMENTS.PLASMA,

  // ☢️ RADIATION AUGMENTS (Decay / Blood / Biological Overcharge):
  "overcharged-spleen": ELEMENTS.RADIATION,
  "fountain-fangs": ELEMENTS.RADIATION,
  "bloodlust-meter": ELEMENTS.RADIATION,
  "desperado-dose": ELEMENTS.RADIATION,
  "wrecking-skull": ELEMENTS.RADIATION,
  "toxic-drool": ELEMENTS.RADIATION,
  "plague-pustule": ELEMENTS.RADIATION,
  "meltdown-core": ELEMENTS.RADIATION,

  // 🦠 NANITES AUGMENTS (Chaining / Piercing / Cybernetic Swarms):
  "daisy-zapper": ELEMENTS.NANITES,
  "chain-gang-grin": ELEMENTS.NANITES,
  "needle-nose": ELEMENTS.NANITES,
  "skewer-storm": ELEMENTS.NANITES,
  "mini-me-maker": ELEMENTS.NANITES,
  "healer-drone": ELEMENTS.KINETIC,
  "echo-of-violence": ELEMENTS.NANITES,

  // 🕳️ GRAVITY AUGMENTS (Shockwaves / Black Holes / Blast Waves):
  "pocket-boom": ELEMENTS.GRAVITY,
  "quake-boots": ELEMENTS.GRAVITY,
  "phase-stomp": ELEMENTS.GRAVITY,
  "black-hole-burps": ELEMENTS.GRAVITY,
  "boing-bullets": ELEMENTS.GRAVITY,

  // 🧊 CRYO AUGMENTS (Slow / Shatter / Shards / Effervescence):
  "frostbite-fang": ELEMENTS.CRYO,
  "glass-cannon-heart": ELEMENTS.CRYO,
  "prism-splitter": ELEMENTS.CRYO,
  "fizzy-legs": ELEMENTS.CRYO,
  "bubble-bladder": ELEMENTS.CRYO,

  // ⚙️ KINETIC (Stat / Utility / Currency — Deals pure Kinetic damage):
  "rage-juice": ELEMENTS.KINETIC,
  "battle-scars": ELEMENTS.KINETIC,
  "rusty-hook": ELEMENTS.KINETIC,
  "barnacle-boots": ELEMENTS.KINETIC,
  "popped-rivets": ELEMENTS.KINETIC,
  "beefcake-gland": ELEMENTS.KINETIC,
  "rewind-rift": ELEMENTS.KINETIC,
  "deadeye-stance": ELEMENTS.KINETIC,
  "scald-aura": ELEMENTS.PLASMA,
  "slip-wake": ELEMENTS.CRYO,
  "barnacle-orbit": ELEMENTS.NANITES,
  "bloodrush": ELEMENTS.KINETIC,
  "callus-patch": ELEMENTS.KINETIC,
  "thick-hide": ELEMENTS.KINETIC,
  "slick-mucus": ELEMENTS.KINETIC,
  "heavy-heart": ELEMENTS.KINETIC,
  "retaliation-gland": ELEMENTS.KINETIC,
  "plant-and-charge": ELEMENTS.KINETIC,
  "sentry-spawn": ELEMENTS.KINETIC,
  "possession-spores": ELEMENTS.KINETIC,
  "drone-dock": ELEMENTS.KINETIC,
  "body-slam": ELEMENTS.KINETIC,
  "colossus-gland": ELEMENTS.KINETIC,
  "cheetah-glands": ELEMENTS.KINETIC,
  "lucky-tooth": ELEMENTS.KINETIC,
  "revenge-pinata": ELEMENTS.KINETIC,
  "veterans-itch": ELEMENTS.KINETIC,
  "bullet-hose-gland": ELEMENTS.KINETIC,
  "crit-cathedral": ELEMENTS.KINETIC,
  "ricochet-rapture": ELEMENTS.KINETIC,
  "level-up-lunacy": ELEMENTS.KINETIC,
  "kill-spree-fever": ELEMENTS.KINETIC,
  "last-gasp-glory": ELEMENTS.KINETIC,
  "midas-apocalypse": ELEMENTS.KINETIC,
  "shadow-legion": ELEMENTS.KINETIC,
  "immortal-meat-pact": ELEMENTS.KINETIC
});

const TIME_EPSILON = 1e-9;
const PERIODIC_ELEMENTS = [ELEMENTS.PLASMA, ELEMENTS.RADIATION, ELEMENTS.NANITES];
const living = entity => entity.hp > 0 && !entity.dead;
const distance = (a, b) => M.hypot(a.x - b.x, a.y - b.y);
const countdown = (remaining, dt) => remaining - dt <= TIME_EPSILON ? 0 : remaining - dt;

function hurt(entity, damage) {
  const dealt = Math.min(entity.hp, damage);
  entity.hp -= dealt;
  return dealt;
}

function pruneCryo(effect) {
  effect.stackTimes = effect.stackTimes.filter(time => effect.elapsed - time <= STATUS_PAYLOADS.cryo.duration + TIME_EPSILON);
}

/**
 * Registers one hit. Call tickStatusEffects(entity, 0) after hits to resolve an
 * instant queued Cryo burst; otherwise it resolves at the start of the next tick.
 * All times are simulation seconds, never wall-clock timestamps.
 *
 * State is a plain entity.statusEffects object keyed by element:
 * - Periodic: { remaining, elapsed }; elapsed is the fractional tick accumulator.
 * - Nanites additionally retains source (the player object, with hp and maxHp).
 * - Cryo: { remaining, elapsed, stackTimes, freezeRemaining }; elapsed is its
 *   local simulation clock and stackTimes are hit times on that clock.
 * - Gravity: { remaining, center, enemies }; center is copied, foes are references.
 * - Internal stagger: { remaining }, advanced by that foe's own status tick.
 *
 * Reapplication refreshes duration and preserves periodic progress. Cryo's window
 * includes exactly 2s; consumed stacks clear, and hits during freeze are ignored.
 * HP damage clamps at zero. hp <= 0 or dead entities are never changed.
 * Defense fields are distinct: plating is armor, shield is Barrier HP, layer is
 * a LAYERS identifier (used for swarm stagger). Neither defense aliases hp.
 *
 * Optional context: { source, enemies, baseDamage, center }.
 * Nanites chains once per application from entity's x/y to the nearest two unique
 * living other foes within 80; ties retain input order. Chain damage is raw
 * baseDamage * 0.5, with no status application or recursive chain. Omit enemies
 * or baseDamage to skip chaining. Leech drains shield even without a source;
 * healing requires a living source and caps at source.maxHp.
 * Gravity requires center and enemies for pulling. Swarms initially within its
 * radius get one stagger; each foe must be ticked separately to expire it.
 * @param {object} entity
 * @param {string} element
 * @param {{ source?: object, enemies?: object[], baseDamage?: number, center?: {x: number, y: number} }} context
 */
export function applyStatusEffect(entity, element, context = {}) {
  if (!living(entity) || element === ELEMENTS.KINETIC) return;
  const payload = STATUS_PAYLOADS[element];
  const effects = entity.statusEffects ??= {};
  if (PERIODIC_ELEMENTS.includes(element)) {
    const effect = effects[element] ??= { remaining: payload.duration, elapsed: 0 };
    effect.remaining = payload.duration;
    if (element === ELEMENTS.NANITES) {
      effect.source = context.source;
      if (context.enemies && context.baseDamage !== undefined) {
        const targets = [...new Set(context.enemies)]
          .filter(foe => foe !== entity && living(foe) && distance(entity, foe) <= 80)
          .sort((a, b) => distance(entity, a) - distance(entity, b))
          .slice(0, payload.chainTargetCount);
        for (const foe of targets) hurt(foe, context.baseDamage * payload.chainDamagePct);
      }
    }
  } else if (element === ELEMENTS.CRYO) {
    const effect = effects.cryo ??= { remaining: 0, elapsed: 0, stackTimes: [], freezeRemaining: 0 };
    if (effect.freezeRemaining > 0) return;
    pruneCryo(effect);
    effect.remaining = payload.duration;
    if (effect.stackTimes.length < payload.stackThreshold) effect.stackTimes.push(effect.elapsed);
  } else if (element === ELEMENTS.GRAVITY) {
    const enemies = [...new Set(context.enemies ?? [])];
    const center = context.center ? { ...context.center } : null;
    effects.gravity = { remaining: payload.duration, center, enemies };
    if (center) {
      for (const foe of enemies) {
        if (living(foe) && foe.layer === LAYERS.SWARM && distance(center, foe) <= payload.vortexRadius) {
          (foe.statusEffects ??= {}).stagger = { remaining: payload.staggerDuration };
        }
      }
    }
  }
}

function pullGravity(effect, dt) {
  if (!effect.center) return;
  const payload = STATUS_PAYLOADS.gravity;
  for (const foe of effect.enemies) {
    const range = distance(effect.center, foe);
    if (!living(foe) || range === 0 || range > payload.vortexRadius) continue;
    const travel = Math.min(range, payload.pullForce * dt);
    if (travel === range) {
      foe.x = effect.center.x;
      foe.y = effect.center.y;
    } else {
      foe.x += (effect.center.x - foe.x) * travel / range;
      foe.y += (effect.center.y - foe.y) * travel / range;
    }
  }
}

/**
 * Advances supported status state by nonnegative finite dt seconds, mutating
 * hp/plating/shield/positions. Processes periodic events chronologically, including
 * ticks exactly at expiry, so large steps match small steps. At simultaneous ticks
 * Plasma precedes Radiation then Nanites; death stops further processing.
 * tickDamage is actual HP lost, excluding armor/shield drain and application-time
 * chains. shattered is a one-call event. speedMultiplier describes the end state:
 * freeze/stagger 0, Cryo slow 0.65, otherwise 1. Zero dt advances no timers but can
 * resolve a queued Cryo shatter. Expired entries are removed.
 * @returns {{ tickDamage: number, speedMultiplier: number, shattered: boolean }}
 */
export function tickStatusEffects(entity, dt) {
  const result = { tickDamage: 0, speedMultiplier: 1, shattered: false };
  if (!living(entity)) return result;
  const effects = entity.statusEffects ?? {};
  const cryo = effects.cryo;
  if (cryo) {
    pruneCryo(cryo);
    if (cryo.freezeRemaining === 0 && cryo.stackTimes.length >= STATUS_PAYLOADS.cryo.stackThreshold) {
      cryo.stackTimes = [];
      cryo.freezeRemaining = STATUS_PAYLOADS.cryo.shatterFreezeDuration;
      result.tickDamage += hurt(entity, STATUS_PAYLOADS.cryo.shatterBurstDamage);
      result.shattered = true;
    }
  }

  let remaining = dt;
  while (remaining > 0 && living(entity)) {
    let step = remaining;
    for (const element of PERIODIC_ELEMENTS) {
      const effect = effects[element];
      if (effect?.remaining > 0) {
        step = Math.min(step, effect.remaining, STATUS_PAYLOADS[element].tickInterval - effect.elapsed);
      }
    }
    if (effects.gravity?.remaining > 0) step = Math.min(step, effects.gravity.remaining);
    if (effects.gravity) pullGravity(effects.gravity, step);

    for (const element of PERIODIC_ELEMENTS) {
      const effect = effects[element];
      if (!effect) continue;
      const payload = STATUS_PAYLOADS[element];
      const active = Math.min(step, effect.remaining);
      effect.elapsed += active;
      effect.remaining = countdown(effect.remaining, step);
      if (effect.elapsed + TIME_EPSILON >= payload.tickInterval) {
        effect.elapsed = Math.max(0, effect.elapsed - payload.tickInterval);
        if (element === ELEMENTS.PLASMA) {
          result.tickDamage += hurt(entity, payload.dps * payload.tickInterval);
        } else if (element === ELEMENTS.RADIATION && entity.plating > 0) {
          entity.plating *= 1 - payload.decayPctPerSec * payload.tickInterval;
        } else if (element === ELEMENTS.NANITES && entity.shield > 0) {
          const drained = Math.min(entity.shield, payload.leechPerSec * payload.tickInterval);
          entity.shield -= drained;
          if (effect.source && living(effect.source)) {
            effect.source.hp = Math.min(effect.source.maxHp, effect.source.hp + drained);
          }
        }
      }
      if (effect.remaining === 0) delete effects[element];
      if (!living(entity)) break;
    }
    if (effects.cryo) {
      effects.cryo.elapsed += step;
      effects.cryo.remaining = countdown(effects.cryo.remaining, step);
      effects.cryo.freezeRemaining = countdown(effects.cryo.freezeRemaining, step);
      pruneCryo(effects.cryo);
      if (!effects.cryo.remaining && !effects.cryo.freezeRemaining && !effects.cryo.stackTimes.length) delete effects.cryo;
    }
    for (const element of ['gravity', 'stagger']) {
      if (effects[element]) {
        effects[element].remaining = countdown(effects[element].remaining, step);
        if (effects[element].remaining === 0) delete effects[element];
      }
    }
    remaining = countdown(remaining, step);
  }
  if (living(entity)) {
    if (effects.cryo?.freezeRemaining > 0 || effects.stagger?.remaining > 0) result.speedMultiplier = 0;
    else if (effects.cryo?.remaining > 0) result.speedMultiplier = STATUS_PAYLOADS.cryo.speedMultiplier;
  }
  return result;
}
