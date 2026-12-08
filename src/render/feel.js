// Game feel helpers (pure): frame freeze and earned screen shake offsets. Boss hits freeze 60 ms at most once per 1 s and never within 0.5 s of a kill freeze; a player hurt freezes 0.07 s (ignoring the hit budget, like a layer break) but never shakes the screen or draws a border.
export const FREEZE = { normal: 0.033, elite: 0.1, cap: 0.1, gap: 0.12 };
export const SHAKE = { amp: 4, dur: 0.25, burst: 5 };
const HURT_FREEZE = 0.07, LAYER_BREAK_FREEZE = 0.15, LAYER_BREAK_SHAKE = 6;
const HIT_FREEZE = { dur: 0.06, crit: 0.07, gap: 1.0 }; // a crit stops a touch longer than a hit (Mathew 2026-12-07: crits should land harder) // Start-to-start gap: at most 6% hit-freeze duty cycle; also refused within 0.5 s of a kill freeze.
const CRIT_SHAKE = { amp: 2.5, dur: 0.15, gap: 0.5 };

// state {until, lastAt} -> new state. Skips (returns state) when there are no kills or the last freeze began under FREEZE.gap ago.
export function freezeAfter(state, events, now) {
  if (!events || !events.length || now - state.lastAt < FREEZE.gap) return state;
  const dur = events.some((k) => k.elite) ? FREEZE.elite : FREEZE.normal;
  return { until: Math.min(Math.max(state.until, now + dur), now + FREEZE.cap), lastAt: now };
}

// Staged for main integration before event drain. State adds optional lastHitAt (seconds, like now).
// A layer break (6th arg, world.events.layerBreak) freezes 0.15 s and a player hurt (7th arg, world.events.hurt) 0.07 s, both ignoring the gap and the hit budget.
export function freezeForFrame(state, kills, damage, enemies, now, layerBreak, hurt) {
  let next = freezeBase(state, kills, damage, enemies, now);
  // Applied last so the kill freeze cap (0.1 s) can never shorten them.
  if (hurt?.length) next = { ...next, until: Math.max(next.until, now + HURT_FREEZE) };
  return layerBreak?.length ? { ...next, until: Math.max(next.until, now + LAYER_BREAK_FREEZE) } : next;
}

function freezeBase(state, kills, damage, enemies, now) {
  if (kills?.length) {
    const next = freezeAfter(state, kills, now);
    return next === state ? state : { ...state, ...next };
  }
  if (now < state.until || now - (state.lastHitAt ?? -Infinity) < HIT_FREEZE.gap ||
      now - state.lastAt < 0.5) return state;
  const hit = damage?.some((ev) => ev.source === "hit" && ev.amount > 0 &&
    enemies.some((e) => e.id === ev.targetId && e.type === "boss" && !e.dead && e.hp > 0));
  // Combat classifies only type "boss" as elite; augment/reaction status damage is never a direct hit.
  if (hit) return { ...state, until: now + HIT_FREEZE.dur, lastHitAt: now };
  // A crit hit-stop shares the same budget (gap and kill-freeze rules above).
  const crit = damage?.some((ev) => ev.crit && ev.amount > 0);
  return crit ? { ...state, until: now + HIT_FREEZE.crit, lastHitAt: now } : state;
}

// Shake only for an elite/boss kill or 5+ kills in one frame; never for player damage.
export function shakeFor(events, layerBreak) {
  if (layerBreak?.length) return { amp: LAYER_BREAK_SHAKE, dur: SHAKE.dur };
  if (!events || !events.length) return null;
  return events.some((k) => k.elite) || events.length >= SHAKE.burst ? { amp: SHAKE.amp, dur: SHAKE.dur } : null;
}

// A small shake for a crit, at most once per 0.5 s: returns {amp, dur} or null. lastAt is the time of the previous crit shake.
export function critShakeFor(damage, now, lastAt = -Infinity) {
  if (now - lastAt < CRIT_SHAKE.gap || !damage?.some((ev) => ev.crit && ev.amount > 0)) return null;
  return { amp: CRIT_SHAKE.amp, dur: CRIT_SHAKE.dur };
}

// Decaying random offset for an active shake {amp, dur, at} at time `now`; null once decayed. rng is a seeded mulberry.
export function shakeOffset(shake, now, rng) {
  const k = 1 - (now - shake.at) / shake.dur;
  if (!(k > 0)) return null;
  return { x: (rng() * 2 - 1) * shake.amp * k, y: (rng() * 2 - 1) * shake.amp * k };
}

// World art plan C-01: a pod tearing through the wall stops the frame and shakes hard; its landing thumps. {shake, freeze} from
// world.events.pod (either may be null). The warning itself is sound and light only.
export const POD_FEEL = { breach: { amp: 5, dur: 0.3, freeze: 0.08 }, land: { amp: 3, dur: 0.2 }, burst: { amp: 2, dur: 0.15 } }; // burst: a spawn grate blowing open (world.events.grate, C-04)
export function podFeel(events) {
  let shake = null, freeze = 0;
  for (const e of events ?? []) {
    const f = POD_FEEL[e.kind];
    if (!f) continue;
    if (!shake || f.amp > shake.amp) shake = { amp: f.amp, dur: f.dur };
    freeze = Math.max(freeze, f.freeze ?? 0);
  }
  return { shake, freeze: freeze || null };
}

// A heavy gun's recoil kick on every shot (the bolt sniper: one round per bolt, so each one should land like a hit). {amp, dur} or null.
// The burst pistol rattles: a slight, short kick on every round (Mathew 2026-11-12; 1.1 was too much once fire rate stacked).
export const SHOT_KICK = { "bolt-sniper": { amp: 3, dur: 0.14 }, "trench-shotgun": { amp: 2, dur: 0.1 }, "plasma-pistol": { amp: 0.5, dur: 0.04 } }; // heavy guns kick (Mathew 2026-12-07)
export const shotKickFor = (spec) => SHOT_KICK[spec?.weaponId] ?? null;
