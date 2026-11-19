// Live liquid for the HUD's containers (playtest 2026-11-19: "fluid dynamics for the heart containers and the xp bar"). It follows
// Gemini's slosh model (tools/craft_dynamic_slosh_and_elements.py: a tilting meniscus, a foam line, rising bubbles) but runs it
// live instead of as a fixed 6-frame loop. The liquid tilts when the diver speeds up or turns, rings down like a spring, gets a kick
// when you are hit, and each heart drains when lost and refills when healed. Liquid globes that react to play are the Diablo and
// Path of Exile health orbs, and Hollow Knight's soul vessel ripples as it fills.
// Provisional, for the next phone playtest. Drawing only: render state per player, nothing touches the sim.
import { getSheet } from "./assets.js";

export const SLOSH = Object.freeze({ k: 38, damp: 4.2, gain: 0.035, hitKick: 3.5, max: 1 });
export const HEART_FLOW = Object.freeze({ drain: 6, fill: 4 }); // per second, eased: a lost heart empties in about half a second

// One step of the tilt spring. vx is the diver's horizontal velocity this frame; a change in it pushes the liquid the other way.
export function sloshStep(st, vx, dt, hit = false) {
  if (!(dt > 0)) return st;
  const ax = (vx - (st.vx ?? vx)) / dt;
  st.vx = vx;
  st.tv = (st.tv ?? 0) + (-SLOSH.k * (st.tilt ?? 0) - SLOSH.damp * (st.tv ?? 0) - ax * SLOSH.gain) * dt;
  if (hit) st.tv += (st.tilt ?? 0) >= 0 ? -SLOSH.hitKick : SLOSH.hitKick;
  st.tilt = Math.max(-SLOSH.max, Math.min(SLOSH.max, (st.tilt ?? 0) + st.tv * dt));
  return st;
}

// Each heart's liquid level eases toward full (1) or empty (0).
export function heartLevels(levels, slots, dt) {
  return slots.map((s, i) => {
    const target = s === "full" ? 1 : 0, now = levels[i] ?? target, rate = target < now ? HEART_FLOW.drain : HEART_FLOW.fill;
    return now + (target - now) * (1 - Math.exp(-dt * rate));
  });
}

const state = new WeakMap();
// The liquid state for this world's diver, stepped once per sim time. The hearts row passes its slots; the XP tube reads only the tilt.
export function liquidFor(world, slots = null) {
  const p = world.player, t = world.t ?? 0;
  let st = state.get(p);
  if (!st) state.set(p, st = { t, x: p.x, hp: p.hp, levels: (slots ?? []).map((s) => (s === "full" ? 1 : 0)), tilt: 0, tv: 0 });
  const dt = Math.min(0.1, Math.max(0, t - st.t));
  if (dt > 0) { sloshStep(st, (p.x - st.x) / dt, dt, p.hp < st.hp); st.t = t; st.x = p.x; st.hp = p.hp; st.dt = dt; }
  if (slots && st.lt !== t) { st.levels = heartLevels(st.levels, slots, st.dt ?? 0); st.lt = t; }
  return st;
}

// ---- the heart vial: the empty vial, with the full vial's painted liquid under a live surface ----
const HEART = Object.freeze({ top: 58, bottom: 99, surge: 14, ripple: 1.6, foam: 2.5 }); // art px of the 64x100 vial
const FOAM = [255, 186, 204], DEEP = [150, 14, 32], RICH = [226, 28, 48];
let parts = null; // per-pixel classes of the vial art, built once in the browser

// The full vial is a solid painted body; the empty one is only the frame, the plunger and the outline. So the glass's inside is
// where the full art is opaque and the empty art is not; the empty art's own pixels always draw on top.
function classify() {
  const full = getSheet("ui/hud/heart_pneumatic_full"), empty = getSheet("ui/hud/heart_pneumatic_empty");
  if (!full || !empty || typeof document === "undefined") return null;
  const W = full.frameW, H = full.frameH, read = (img) => {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H, 0, 0, W, H);
    return g.getImageData(0, 0, W, H).data;
  };
  const f = read(full.img), e = read(empty.img), inside = new Uint8Array(W * H), shine = new Uint8Array(W * H);
  const glass = [0, 0, 0]; let n = 0;
  for (let i = 0; i < W * H; i++) {
    const y = Math.floor(i / W), o = i * 4;
    if (f[o + 3] > 200 && e[o + 3] < 160 && y >= HEART.top - HEART.surge) inside[i] = 1;
    if (!inside[i]) continue;
    const lum = (f[o] + f[o + 1] + f[o + 2]) / 3;
    if (lum > 150) shine[i] = 1; // the painted glass glints stay
    else if (y < HEART.top) { glass[0] += f[o]; glass[1] += f[o + 1]; glass[2] += f[o + 2]; n++; }
  }
  const tint = n ? glass.map((v) => v / n) : [30, 60, 66];
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  return { W, H, f, e, inside, shine, tint, c, g: c.getContext("2d"), img: c.getContext("2d").createImageData(W, H) };
}

// Where the surface sits at column x (art px) for a liquid level, the shared tilt and time; phase offsets each heart a little.
export function heartSurface(x, W, level, tilt, t, phase = 0) {
  const rel = (x - W / 2) / (W / 2);
  return HEART.bottom - level * (HEART.bottom - HEART.top) - tilt * rel * HEART.surge * Math.min(1, level * 3)
    + HEART.ripple * Math.sin(rel * Math.PI * 1.5 + t * 3.2 + phase) * Math.min(1, level * 4);
}

// The vial centred on (cx, cy), h units tall. false when the art is not loaded (draw.js then draws the pixel heart).
export function drawLiquidHeart(ctx, cx, cy, h, level, tilt, t, phase) {
  parts ??= classify();
  if (!parts) return false;
  const { W, H, f, e, inside, shine, tint, c, g, img } = parts, d = img.data;
  const surf = new Float32Array(W);
  for (let x = 0; x < W; x++) surf[x] = heartSurface(x, W, level, tilt, t, phase);
  const put = (o, r, gg, b, a) => { d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = a; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 4, s = surf[x];
    if (!inside[i]) { put(o, e[o], e[o + 1], e[o + 2], e[o + 3]); continue; } // frame, plunger, outline: the empty vial's own
    if (shine[i] && y < s) { put(o, f[o], f[o + 1], f[o + 2], 255); continue; }
    if (level < 0.02 || y < s - HEART.foam / 2) { put(o, tint[0], tint[1], tint[2], 120); continue; } // air: the glass, see-through
    if (y <= s + HEART.foam / 2) { put(o, FOAM[0], FOAM[1], FOAM[2], 255); continue; } // the meniscus foam
    if (y >= HEART.top) { put(o, f[o], f[o + 1], f[o + 2], 255); continue; } // the painted liquid, its own shading
    const k = Math.min(1, (y - s) / 30); // surged above the painted line
    put(o, RICH[0] + (DEEP[0] - RICH[0]) * k, RICH[1] + (DEEP[1] - RICH[1]) * k, RICH[2] + (DEEP[2] - RICH[2]) * k, 255);
  }
  for (let b = 0; b < 3; b++) { // bubbles rising through the liquid, drifting with the tilt
    const k = (t * 0.45 + b * 0.37 + phase * 0.1) % 1, bx = Math.round(W / 2 + (b - 1) * 7 + tilt * 4), by = Math.round(HEART.bottom - 6 - k * (HEART.bottom - HEART.top));
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const x = bx + dx, y = by + dy, i = y * W + x;
      if (x >= 0 && x < W && y >= 0 && y < H && inside[i] && y > surf[x] + HEART.foam) { const o = i * 4; d[o] = 255; d[o + 1] = 222; d[o + 2] = 232; d[o + 3] = 255; }
    }
  }
  g.putImageData(img, 0, 0);
  const w = h * W / H;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(c, 0, 0, W, H, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
  return true;
}
