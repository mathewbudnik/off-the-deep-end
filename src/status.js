// Status buildup (design 2026-11-02 §3 V2), after Elden Ring: each hit from a status item fills that status's meter on
// the enemy; a full meter triggers the status (combat.js applies what it does), empties, and needs STATUS.rise more next
// time. Grunts' meters drain between hits; a boss's never do, but a boss starts STATUS.bossResist harder to fill.
// e.meters = { rupture: { v, need }, toxin: { v, need } }. Pure: no world, no randomness.

export const BASE_THRESHOLD = 100;
export const STATUS = {
  rise: 1.5,       // threshold growth per trigger
  decay: 12,       // meter drained per second on a grunt
  bossResist: 2,   // a boss's first threshold, x BASE_THRESHOLD
  rupture: { pct: 0.35, bossPct: 0.05 },   // a trigger takes this share of max hp (a boss: of the current layer's)
  // A trigger poisons for dur s at dmgMult x the diver's damage per second, and puffs `amount` toxin buildup onto foes
  // within `radius` (contagion: toxin is the crowd status, rupture the single-target burst). A puffed trigger never puffs.
  toxin: { dur: 6, dmgMult: 2.5, puff: { radius: 40, amount: 50 } },
  burn: { dur: 3, dmgMult: 2.0 }, // baseline percentage of player damage per second
};
export const STATUS_KINDS = ["rupture", "toxin"];

const meter = (e, kind) => {
  e.meters ??= {};
  return (e.meters[kind] ??= { v: 0, need: BASE_THRESHOLD * (e.boss ? STATUS.bossResist : 1) });
};

// Adds buildup; returns true on the hit that fills the meter (which then empties and raises its threshold).
export function buildUp(e, kind, amount) {
  const m = meter(e, kind);
  m.v += amount;
  if (m.v < m.need) return false;
  m.v = 0;
  m.need *= STATUS.rise;
  return true;
}

export function decayMeters(e, dt) {
  if (e.boss || !e.meters) return;
  for (const m of Object.values(e.meters)) m.v = Math.max(0, m.v - STATUS.decay * dt);
}

export const meterFrac = (e, kind) => {
  const m = e.meters?.[kind];
  return m ? m.v / m.need : 0;
};
