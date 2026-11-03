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

// A boss attack phase and seconds into it, or null between attacks. The Warden and Lens reset t to 0 as each phase starts,
// so a once-played sheet (a brace, a pound) starts at frame 1 of every attack.
export function bossPhase(e) {
  const p = e.warden ?? e.lens;
  return p && p.phase !== "idle" ? { name: p.phase, t: p.t } : null;
}

// Enemy animation state: flinch > lunger mode > move > idle. Entry time, last position and facing are tracked here (render layer), keyed by the enemy.
// Call once per drawn frame: movement is judged against the position seen on the previous call. flip = last horizontal move was leftward.
const enemyState = new WeakMap();
export function enemyAnim(e, world) {
  const now = world.t || 0;
  let st = enemyState.get(e);
  if (!st) enemyState.set(e, st = { name: "", start: now, px: e.x, py: e.y, flip: false, attackEnd: 0, attackNext: 0 });
  const dx = e.x - st.px, moved = Math.hypot(dx, e.y - st.py) > 0.05;
  if (Math.abs(dx) > 0.05) st.flip = dx < 0;
  st.px = e.x; st.py = e.y;
  
  // Melee attack cycle for basic swarmers & runners when closing into strike distance
  let isAttacking = false;
  if (world.player && (world.player.hp > 0 || world.player.hp == null) && (e.type === "runner" || e.type === "swarmer")) {
    const dist = Math.hypot(e.x - world.player.x, e.y - world.player.y);
    const strikeRange = (e.radius || 10) + 14;
    if (dist <= strikeRange) {
      if (now >= st.attackNext) {
        st.attackEnd = now + 0.36;
        st.attackNext = now + 0.90;
      }
    }
    if (now < st.attackEnd) {
      isAttacking = true;
      st.flip = world.player.x < e.x;
    }
  }

  const name = (e.stunT || 0) > 0 ? "flinch" : e.mode && e.mode !== "chase" ? e.mode : isAttacking ? "attack" : moved ? "move" : "idle";
  if (st.name !== name) { st.name = name; st.start = now; }
  return { name, t: Math.max(0, now - st.start), flip: st.flip };
}
