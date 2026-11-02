import { LAYERS, calculateDamage } from "./elements.js";

export const BOSS_BASE_HP = 900;
export const PHASE_HP_SHARE = Object.freeze([300, 300, 300]);
export const BOSS_LAYERS = Object.freeze({
  sentinel: Object.freeze([LAYERS.PLATING, LAYERS.BARRIER, LAYERS.FLESH]),
  hive_mother: Object.freeze([LAYERS.SWARM, LAYERS.FLESH, LAYERS.BARRIER]),
  prism_core: Object.freeze([LAYERS.BARRIER, LAYERS.PLATING, LAYERS.FLESH]),
});

export const ALL_BOSS_LAYERS = Object.freeze({
  ...BOSS_LAYERS,
  dread_maw: Object.freeze([LAYERS.FLESH, LAYERS.SWARM, LAYERS.PLATING]),
  pyroclast: Object.freeze([LAYERS.PLATING, LAYERS.FLESH, LAYERS.BARRIER]),
  vector: Object.freeze([LAYERS.SWARM, LAYERS.BARRIER, LAYERS.PLATING]),
  rime_stalker: Object.freeze([LAYERS.BARRIER, LAYERS.SWARM, LAYERS.FLESH]),
});

// Calendar keys have no timezone; use UTC arithmetic to avoid DST shifts.
export function bossForDay(key) {
  const date = new Date(`${key}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== key) {
    throw new RangeError(`Invalid daily key: ${key}`);
  }
  const firstDay = new Date(`${key.slice(0, 4)}-01-01T00:00:00Z`);
  const index = Math.round((date - firstDay) / 86400000);
  return ["sentinel", "hive_mother", "prism_core"][index % 3];
}

export function getBossPhaseHp(phaseIndex, tier = 1) {
  const base = PHASE_HP_SHARE[phaseIndex] || 300;
  return Math.round(base * Math.pow(1.42, Math.max(0, tier - 1)));
}

// hp/maxHp describe the current layer; phaseIndex is zero-based.
// hpScale (default 1) multiplies every layer's hp; it is only stored when it is not 1.
export function createBoss(strainId, tier = 1, hpScale = 1) {
  const layerList = ALL_BOSS_LAYERS[strainId] || BOSS_LAYERS[strainId];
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
    const layerList = ALL_BOSS_LAYERS[boss.strainId] || BOSS_LAYERS[boss.strainId];
    boss.layer = layerList[boss.phaseIndex];
    boss.hp = boss.maxHp = Math.round(getBossPhaseHp(boss.phaseIndex, boss.tier) * (boss.hpScale ?? 1));
    boss.transitionRemaining = 0.5;
  }
  return result;
}
