// Sprite animation timing. frameAt maps seconds into an animation to a frame index.
export function frameAt(sheet, t) {
  if (sheet.durations) { // uneven timing: walk the per-frame milliseconds
    const total = sheet.durations.reduce((a, b) => a + b, 0);
    let ms = Math.max(0, t) * 1000;
    if (sheet.loop) ms %= total; else if (ms >= total) return sheet.frames - 1;
    for (let i = 0; i < sheet.frames; i++) { ms -= sheet.durations[i]; if (ms < 0) return i; }
    return sheet.frames - 1;
  }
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

// A boss attack phase and seconds into it, or null between attacks. The Warden and Lens reset t to 0 as each phase starts,
// so a once-played sheet (a brace, a pound) starts at frame 1 of every attack.
export function bossPhase(e) {
  const p = e.warden ?? e.lens ?? e.amalgam;
  return p && p.phase !== "idle" ? { name: p.phase, t: p.t } : null;
}

// Enemy animation state: flinch > lunger mode > move > idle. Entry time, last position and facing are tracked here (render layer), keyed by the enemy.
// Call once per drawn frame: movement is judged against the position seen on the previous call. flip = last horizontal move was leftward.
const enemyState = new WeakMap();
export function enemyAnim(e, world) {
  const now = world.t || 0;
  let st = enemyState.get(e);
  if (!st) enemyState.set(e, st = { name: "", start: now, px: e.x, py: e.y, flip: false, walkDist: 0 });
  const dx = e.x - st.px, dy = e.y - st.py, distMoved = Math.hypot(dx, dy);
  const moved = distMoved > 0.05;
  if (Math.abs(dx) > 0.05) st.flip = dx < 0;
  if (moved) st.walkDist = (st.walkDist || 0) + distMoved;
  st.px = e.x; st.py = e.y;
  const name = (e.stunT || 0) > 0 ? "flinch" : e.mode && e.mode !== "chase" ? e.mode : moved ? "move" : "idle";
  if (st.name !== name) { st.name = name; st.start = now; }
  return { name, t: Math.max(0, now - st.start), flip: st.flip, walkDist: st.walkDist || 0, dx, dy };
}
