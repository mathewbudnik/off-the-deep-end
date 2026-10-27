// Game feel helpers (pure): frame freeze and earned screen shake offsets. Boss hits freeze 60 ms at most once per 1 s and never within 0.5 s of a kill freeze; player damage has no border, freeze or shake.
export const FREEZE = { normal: 0.033, elite: 0.1, cap: 0.1, gap: 0.12 };
export const SHAKE = { amp: 4, dur: 0.25, burst: 5 };
const HIT_FREEZE = { dur: 0.06, gap: 1.0 }; // Start-to-start gap: at most 6% hit-freeze duty cycle; also refused within 0.5 s of a kill freeze.

// state {until, lastAt} -> new state. Skips (returns state) when there are no kills or the last freeze began under FREEZE.gap ago.
export function freezeAfter(state, events, now) {
  if (!events || !events.length || now - state.lastAt < FREEZE.gap) return state;
  const dur = events.some((k) => k.elite) ? FREEZE.elite : FREEZE.normal;
  return { until: Math.min(Math.max(state.until, now + dur), now + FREEZE.cap), lastAt: now };
}

// Staged for main integration before event drain. State adds optional lastHitAt (seconds, like now).
export function freezeForFrame(state, kills, damage, enemies, now) {
  if (kills?.length) {
    const next = freezeAfter(state, kills, now);
    return next === state ? state : { ...state, ...next };
  }
  if (now < state.until || now - (state.lastHitAt ?? -Infinity) < HIT_FREEZE.gap ||
      now - state.lastAt < 0.5) return state;
  const hit = damage?.some((ev) => ev.source === "hit" && ev.amount > 0 &&
    enemies.some((e) => e.id === ev.targetId && e.type === "boss" && !e.dead && e.hp > 0));
  // Combat classifies only type "boss" as elite; augment/reaction status damage is never a direct hit.
  return hit ? { ...state, until: now + HIT_FREEZE.dur, lastHitAt: now } : state;
}

// Shake only for an elite/boss kill or 5+ kills in one frame; never for player damage.
export function shakeFor(events) {
  if (!events || !events.length) return null;
  return events.some((k) => k.elite) || events.length >= SHAKE.burst ? { amp: SHAKE.amp, dur: SHAKE.dur } : null;
}

// Decaying random offset for an active shake {amp, dur, at} at time `now`; null once decayed. rng is a seeded mulberry.
export function shakeOffset(shake, now, rng) {
  const k = 1 - (now - shake.at) / shake.dur;
  if (!(k > 0)) return null;
  return { x: (rng() * 2 - 1) * shake.amp * k, y: (rng() * 2 - 1) * shake.amp * k };
}
