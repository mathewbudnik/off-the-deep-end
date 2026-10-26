// Sprite animation timing. frameAt maps seconds into an animation to a frame index.
export function frameAt(sheet, t) {
  const f = Math.floor(Math.max(0, t) * (sheet.fps || 1));
  return sheet.loop ? f % sheet.frames : Math.min(f, sheet.frames - 1);
}

// Hero animation state in priority order; t = seconds in that state (the render layer tracks player.animName/animStart).
export function heroAnim(world) {
  const p = world.player;
  const name = p.hp <= 0 ? "death" : p.hurtT < 0.2 ? "hit" : world.dashLeft > 0 ? "dash" : p.moving ? "walk" : "idle";
  return { name, t: p.animName === name ? Math.max(0, world.t - p.animStart) : 0 };
}
