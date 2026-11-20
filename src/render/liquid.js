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
// Art px of the 64x100 vial (re-measured on Gemini's 2026-11-19 refresh): the glass runs rows 27-83 and the art paints red from row 47,
// so a full heart fills the glass to its top, with the art's own red below `painted` and a matching red above it.
const HEART = Object.freeze({ top: 29, painted: 47, bottom: 84, surge: 10, ripple: 1.6, foam: 2.5 });
const FOAM = [255, 186, 204], DEEP = [150, 14, 32], RICH = [226, 28, 48];
let parts = null; // per-pixel classes of the vial art, built once in the browser

// Which pixels of the vial are its inside (liquid or air). The full vial paints red liquid under glass; the empty one paints the same
// frame, plunger and outline, and since Gemini's 2026-11-19 refresh its glass is opaque lavender too (before, it was clear). So the
// inside is where the full art is opaque and the empty art is clear, glass, or a different colour; the parts both draw the same stay.
// Pure (RGBA arrays in, mask out) so it is tested. The 2026-11-20 phone playtest caught every heart drawing as empty lavender.
export function vialMask(f, e, W, H) {
  const inside = new Uint8Array(W * H), shine = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const y = Math.floor(i / W), o = i * 4;
    if (f[o + 3] <= 200 || y < HEART.top - HEART.surge) continue;
    const clear = e[o + 3] < 160;
    const differs = Math.abs(f[o] - e[o]) + Math.abs(f[o + 1] - e[o + 1]) + Math.abs(f[o + 2] - e[o + 2]) > 60;
    if (!clear && !differs && !isGlass(e, o)) continue; // frame, plunger, outline
    inside[i] = 1;
    if ((f[o] + f[o + 1] + f[o + 2]) / 3 > 150 && !differs && clear) shine[i] = 1; // the painted glass glints stay
  }
  return { inside, shine };
}
// The empty vial's lavender glass: blue-led and light. Brass (red-led), the cyan rim (green over red) and the outline are not.
const isGlass = (d, o) => d[o + 3] > 160 && d[o + 2] > 150 && d[o + 2] >= d[o] && d[o] > d[o + 1];

function classify() {
  const full = getSheet("ui/hud/heart_pneumatic_full"), empty = getSheet("ui/hud/heart_pneumatic_empty");
  if (!full || !empty || typeof document === "undefined") return null;
  const W = full.frameW, H = full.frameH, read = (img) => {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H, 0, 0, W, H);
    return g.getImageData(0, 0, W, H).data;
  };
  const f = read(full.img), e = read(empty.img), { inside, shine } = vialMask(f, e, W, H);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  return { W, H, f, e, inside, shine, c, g: c.getContext("2d"), img: c.getContext("2d").createImageData(W, H) };
}

// Where the surface sits at column x (art px) for a liquid level, the shared tilt and time; phase offsets each heart a little.
export function heartSurface(x, W, level, tilt, t, phase = 0) {
  const rel = (x - W / 2) / (W / 2);
  return HEART.bottom - level * (HEART.bottom - HEART.top) - tilt * rel * HEART.surge * Math.min(1, level * 3)
    + HEART.ripple * Math.sin(rel * Math.PI * 1.5 + t * 3.2 + phase) * Math.min(1, level * 4);
}

// Gemini's hand-drawn slosh (ui/hud/hearts_pneumatic_sheet, Mathew 2026-11-20: "apply all of that"): 0 full at rest, 1 leaning right,
// 2 a wave cresting left, 3 the crash, 4 a wave cresting right, 5 leaning left, 6 empty. The live tilt spring above picks the frame,
// so the diver's moves rock it and a hit crashes it; a heart being lost churns through the wave (2, 3, 4) as it drains.
export const HEART_FRAMES = 7;
const HEART_SHEET = "ui/hud/hearts_pneumatic_sheet";
export function heartFrame(level, tilt) {
  if (level < 0.05) return 6;
  if (level < 0.95) return level > 0.75 ? 2 : level > 0.45 ? 3 : 4;
  const a = Math.abs(tilt);
  if (a >= 0.85) return 3;
  if (a >= 0.5) return tilt > 0 ? 4 : 2;
  if (a >= 0.15) return tilt > 0 ? 1 : 5;
  return 0;
}

// The vial centred on (cx, cy), h units tall: Gemini's frames when the sheet is loaded, else the live liquid below it.
// false when no art is loaded (draw.js then draws the pixel heart).
export function drawLiquidHeart(ctx, cx, cy, h, level, tilt, t, phase) {
  const sheet = getSheet(HEART_SHEET);
  if (sheet?.img && sheet.frames >= HEART_FRAMES) {
    const f = heartFrame(level, tilt), w = h * sheet.frameW / sheet.frameH;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sheet.img, f * sheet.frameW, 0, sheet.frameW, sheet.frameH, cx - w / 2, cy - h / 2, w, h);
    ctx.restore();
    return true;
  }
  parts ??= classify();
  if (!parts) return false;
  const { W, H, f, e, inside, shine, c, g, img } = parts, d = img.data;
  const surf = new Float32Array(W);
  for (let x = 0; x < W; x++) surf[x] = heartSurface(x, W, level, tilt, t, phase);
  const put = (o, r, gg, b, a) => { d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = a; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 4, s = surf[x];
    if (!inside[i]) { put(o, e[o], e[o + 1], e[o + 2], e[o + 3]); continue; } // frame, plunger, outline: the empty vial's own
    if (shine[i] && y < s) { put(o, f[o], f[o + 1], f[o + 2], 255); continue; }
    if (level < 0.02 || y < s - HEART.foam / 2) { put(o, e[o], e[o + 1], e[o + 2], e[o + 3]); continue; } // air: the empty vial's own glass
    if (y <= s + HEART.foam / 2) { put(o, FOAM[0], FOAM[1], FOAM[2], 255); continue; } // the meniscus foam
    if (y >= HEART.painted) { put(o, f[o], f[o + 1], f[o + 2], 255); continue; } // the painted liquid, its own shading
    const k = Math.min(1, (y - s) / 30); // above the painted line: the same red, deeper below the surface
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
