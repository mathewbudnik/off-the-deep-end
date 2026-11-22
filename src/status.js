// Status buildup (design 2026-11-02 §3 V2), after Elden Ring: each hit from a status item fills that status's meter on
// the enemy; a full meter triggers the status (combat.js applies what it does), empties, and needs STATUS.rise more next
// time. Grunts' meters drain between hits; a boss's never do, but a boss starts STATUS.bossResist harder to fill.
// e.meters = { rupture: { v, need }, toxin: { v, need } }. Pure: no world, no randomness.

export const BASE_THRESHOLD = 100;
export const STATUS = {
  rise: 1.5,       // threshold growth per trigger
  decay: 12,       // meter drained per second on a grunt
  bossResist: 2,   // a boss's first threshold, x BASE_THRESHOLD
  gruntFirst: 0.75, // a grunt's first threshold, x BASE_THRESHOLD (tuning pass 2026-11-19, Mathew: status items felt weak on common foes; was 1; 0.6 cleared too fast)
  rupture: { pct: 0.35, bossPct: 0.05 },   // a trigger takes this share of max hp (a boss: of the current layer's)
  // A trigger poisons for dur s at dmgMult x the diver's damage per second, and puffs `amount` toxin buildup onto foes
  // within `radius` (contagion: toxin is the crowd status, rupture the single-target burst). A puffed trigger never puffs.
  toxin: { dur: 6, dmgMult: 2.5, puff: { radius: 40, amount: 50 } },
  burn: { dur: 3, dmgMult: 2.0 }, // baseline percentage of player damage per second
};
export const STATUS_KINDS = ["rupture", "toxin"];

// A rupture trigger's share of max hp. Endless (2026-11-20): from RUPTURE_FADE[0] s a grunt's share fades to the boss share by RUPTURE_FADE[1] s.
// Endless health doubles every 45 s, but a share of max hp ignores health, so a status build never died: a firstCard bot sat at 9/9 hearts on endless
// tier 216. This follows Colossus's heart cap, which also lapses in hard endless. Pure: the caller passes world.endless ? world.endlessT : 0.
export const RUPTURE_FADE = [180, 900];
// A rupture burst never deals more than RUPTURE_DMG_CAP x the diver's damage (Mathew 2026-11-22: "normal damage was a few thousand ...
// red rupture numbers for millions"). Before the cap it was a share of max hp, so it grew with the foe, not the build: the top board builds'
// bursts hit 1,050x (median) to 11,500x (p90) a dart. 15x keeps floors 1-6 as they were (the bot's p90 burst there is 14x) and makes it
// scale with your build in endless. The cap holds after every multiplier (Meltdown Core, gold, chill), so no burst reads in the millions.
export const RUPTURE_DMG_CAP = 15;
export function rupturePct(boss, endlessT = 0) {
  const { pct, bossPct } = STATUS.rupture;
  if (boss) return bossPct;
  const k = Math.min(1, Math.max(0, (endlessT - RUPTURE_FADE[0]) / (RUPTURE_FADE[1] - RUPTURE_FADE[0])));
  return k >= 1 ? bossPct : pct + (bossPct - pct) * k;
}

const meter = (e, kind) => {
  e.meters ??= {};
  return (e.meters[kind] ??= { v: 0, need: BASE_THRESHOLD * (e.boss ? STATUS.bossResist : STATUS.gruntFirst) });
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
