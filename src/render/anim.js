// Sprite animation timing. frameAt maps seconds into an animation to a frame index.
export function frameAt(sheet, t) {
  const f = Math.floor(Math.max(0, t) * (sheet.fps || 1));
  return sheet.loop ? f % sheet.frames : Math.min(f, sheet.frames - 1);
}

// Hero animation state in priority order; t = seconds in that state. Entry time is tracked here (render layer), not on the sim's player.
const animState = new WeakMap();
export function heroAnim(world) {
  const p = world.player, now = world.t || 0;
  const name = p.hp <= 0 ? "death" : p.hurtT < 0.2 ? "hit" : world.dashLeft > 0 ? "dash" : p.moving ? "walk" : "idle";
  let st = animState.get(p);
  if (!st || st.name !== name) animState.set(p, st = { name, start: now });
  return { name, t: Math.max(0, now - st.start) };
}
