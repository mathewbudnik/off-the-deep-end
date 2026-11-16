import { LAYERS, calculateDamage } from "./elements.js";
import { rngFor } from "./rng.js";
import * as M from "./dmath.js";

export const BOSS_BASE_HP = 900;
export const PHASE_HP_SHARE = Object.freeze([300, 300, 300]);
// Every strain, in weekday order from Monday: since M7 each one is a daily boss (bossForDay), and endless cycles all seven.
export const BOSS_LAYERS = Object.freeze({
  sentinel: Object.freeze([LAYERS.PLATING, LAYERS.BARRIER, LAYERS.FLESH]),
  hive_mother: Object.freeze([LAYERS.SWARM, LAYERS.FLESH, LAYERS.BARRIER]),
  prism_core: Object.freeze([LAYERS.BARRIER, LAYERS.PLATING, LAYERS.FLESH]),
  dread_maw: Object.freeze([LAYERS.FLESH, LAYERS.SWARM, LAYERS.PLATING]),
  pyroclast: Object.freeze([LAYERS.PLATING, LAYERS.FLESH, LAYERS.BARRIER]),
  vector: Object.freeze([LAYERS.SWARM, LAYERS.BARRIER, LAYERS.PLATING]),
  rime_stalker: Object.freeze([LAYERS.BARRIER, LAYERS.SWARM, LAYERS.FLESH]),
});
export const ALL_BOSS_LAYERS = BOSS_LAYERS; // kept for the modules that import it by that name

// Calendar keys have no timezone; use UTC arithmetic to avoid DST shifts.
export function bossForDay(key) {
  const date = new Date(`${key}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== key) {
    throw new RangeError(`Invalid daily key: ${key}`);
  }
  return bossOverride ?? WEEKDAY_BOSSES[date.getUTCDay()];
}
// Dev kit only (dev.js): every day's boss is this one until cleared with null, so the briefing, fight, mutation and counters all follow it.
let bossOverride = null;
export const setBossOverride = (strain) => { bossOverride = strain; };
// One boss per weekday (movesets design §5.2), Sunday first as getUTCDay counts: a daily player meets each once a week.
const WEEKDAY_BOSSES = ["rime_stalker", "sentinel", "hive_mother", "prism_core", "dread_maw", "pyroclast", "vector"];

// Epithets for the entrance band (movesets design §5.3, after Enter the Gungeon's intro subtitles): words only, never a hint.
export const EPITHETS = Object.freeze({
  sentinel: "keeper of the sealed wing",
  hive_mother: "the floor that feeds",
  prism_core: "the light that bends",
  dread_maw: "the hunger below",
  pyroclast: "the vent that walks",
  vector: "the line that never turns",
  rime_stalker: "the cold that follows",
});

// The daily mutation (movesets design §5.1, after Hades' Extreme Measures and Monster Hunter's variants): one twist per day,
// the same for everyone. `set` overrides the boss's own constants (WARDEN, AMALGAM, LENS) for that fight only; see each
// module's tune(e). Provisional until a playtest: each one makes its fight a little harder.
export const MUTATIONS = Object.freeze({
  sentinel: Object.freeze([
    { id: "twin_charge", name: "TWIN CHARGE", set: { chargeRepeat: 2 } }, // every charge and ricochet runs twice
    { id: "iron_rain", name: "IRON RAIN", set: { plates: 5 } },
    { id: "aftershock", name: "AFTERSHOCK", set: { pounds: 2 } }, // every pound rings twice, the gap turning
    { id: "long_shield", name: "LONG SHIELD", set: { bashReach: 85 } },
  ]),
  hive_mother: Object.freeze([
    { id: "teeming_brood", name: "TEEMING BROOD", set: { sacs: 5 } },
    { id: "deep_burrow", name: "DEEP BURROW", set: { burrowTrail: 1.8 } },
    { id: "many_arms", name: "MANY ARMS", set: { slamExtra: 1 } }, // one more tentacle per slam
    { id: "long_arm", name: "LONG ARM", set: { sweepLen: 320 } },
  ]),
  prism_core: Object.freeze([
    { id: "third_crystal", name: "THIRD CRYSTAL", set: { crystals: 3 } },
    { id: "starburst", name: "STARBURST", set: { spiralArms: 6 } },
    { id: "wide_sweep", name: "WIDE SWEEP", set: { sweepArc: (Math.PI * 2) / 3 } },
    { id: "quick_beam", name: "QUICK BEAM", set: { sweep: 1.5 } },
  ]),
  dread_maw: Object.freeze([
    { id: "twin_prowl", name: "TWIN PROWL", set: { prowlRepeat: 2 } }, // every prowl rushes twice before it beaches
    { id: "deep_lure", name: "DEEP LURE", set: { lurePull: 160 } },
    { id: "long_prowl", name: "LONG PROWL", set: { prowlLen: 230 } },
    { id: "feeding_frenzy", name: "FEEDING FRENZY", set: { bites: 4 } },
  ]),
  pyroclast: Object.freeze([
    { id: "wide_vent", name: "WIDE VENT", set: { ventReach: 52 } },
    { id: "geyser_field", name: "GEYSER FIELD", set: { geysers: 4 } }, // 4 since the base went to 3 (harder bosses 2026-11-15)
    { id: "slow_cooling", name: "SLOW COOLING", set: { poolLife: 5 } },
    { id: "magma_rain", name: "MAGMA RAIN", set: { globs: 5 } },
  ]),
  vector: Object.freeze([
    { id: "dense_fire", name: "DENSE FIRE", set: { globs: 5 } },
    { id: "long_wires", name: "LONG WIRES", set: { wireHalf: 100 } },
    { id: "wide_nova", name: "WIDE NOVA", set: { novaR: 105 } },
    { id: "live_wires", name: "LIVE WIRES", set: { gridTime: 2.6 } },
  ]),
  rime_stalker: Object.freeze([
    { id: "deep_frost", name: "DEEP FROST", set: { spikes: 4 } },
    { id: "long_scythe", name: "LONG SCYTHE", set: { scytheReach: 46 } },
    { id: "wide_cleave", name: "WIDE CLEAVE", set: { blinkArc: Math.PI } },
    { id: "quick_blink", name: "QUICK BLINK", set: { blinkTell: 0.6 } },
  ]),
});

// The day's mutation: one of its boss's four, seeded from the day.
export function mutationForDay(key) {
  const list = MUTATIONS[bossForDay(key)];
  return list[Math.floor(rngFor(key, "mutation")() * list.length)];
}

export function getBossPhaseHp(phaseIndex, tier = 1) {
  const base = PHASE_HP_SHARE[phaseIndex] || 300;
  return Math.round(base * M.pow(1.42, Math.max(0, tier - 1)));
}

// hp/maxHp describe the current layer; phaseIndex is zero-based.
// hpScale (default 1) multiplies every layer's hp; it is only stored when it is not 1.
export function createBoss(strainId, tier = 1, hpScale = 1) {
  const layerList = BOSS_LAYERS[strainId];
  if (!layerList) throw new RangeError(`Unknown boss strain: ${strainId}`);
  const hp = Math.round(getBossPhaseHp(0, tier) * hpScale);
  const boss = { strainId, tier, phaseIndex: 0, layer: layerList[0], hp, maxHp: hp, transitionRemaining: 0, dead: false };
  if (hpScale !== 1) boss.hpScale = hpScale;
  return boss;
}

// Advance explicitly in simulation seconds; never consult the wall clock.
export function tickBoss(boss, dt) {
  boss.transitionRemaining = Math.max(0, boss.transitionRemaining - Math.max(0, dt));
  if (boss.transitionRemaining < 1e-12) boss.transitionRemaining = 0;
}

export function damageBoss(boss, baseDamage, element) {
  const result = { damageDealt: 0, layerBroken: false, phaseTransition: false, isDead: boss.dead };
  if (boss.dead || boss.transitionRemaining > 0) return result;
  const { finalDamage } = calculateDamage(element, boss.layer, baseDamage);
  result.damageDealt = Math.min(boss.hp, Math.max(0, finalDamage));
  boss.hp -= result.damageDealt;
  if (boss.hp > 0) return result;

  // Every layer break emits the specified phase event, including final defeat.
  result.layerBroken = true;
  result.phaseTransition = true;
  if (boss.phaseIndex === 2) {
    boss.dead = true;
    result.isDead = true;
  } else {
    boss.phaseIndex++;
    const layerList = BOSS_LAYERS[boss.strainId];
    boss.layer = layerList[boss.phaseIndex];
    boss.hp = boss.maxHp = Math.round(getBossPhaseHp(boss.phaseIndex, boss.tier) * (boss.hpScale ?? 1));
    boss.transitionRemaining = 0.5;
  }
  return result;
}
