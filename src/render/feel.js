// Game feel helpers (pure): kill freeze and earned screen shake, both derived from a frame's kill events [{x,y,type,elite}].
export const FREEZE = { normal: 0.033, elite: 0.08, cap: 0.1, gap: 0.12 };
export const SHAKE = { amp: 4, dur: 0.25, burst: 5 };

// state {until, lastAt} -> new state. Skips (returns state) when there are no kills or the last freeze began under FREEZE.gap ago.
export function freezeAfter(state, events, now) {
  if (!events || !events.length || now - state.lastAt < FREEZE.gap) return state;
  const dur = events.some((k) => k.elite) ? FREEZE.elite : FREEZE.normal;
  return { until: Math.min(Math.max(state.until, now + dur), now + FREEZE.cap), lastAt: now };
}

// Shake only for an elite/boss kill or 5+ kills in one frame; never for player damage.
export function shakeFor(events) {
  if (!events || !events.length) return null;
  return events.some((k) => k.elite) || events.length >= SHAKE.burst ? { amp: SHAKE.amp, dur: SHAKE.dur } : null;
}
