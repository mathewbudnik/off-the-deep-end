// Live liquid for the HUD's containers (playtest 2026-11-19: "fluid dynamics for the heart containers and the xp bar"). It follows
// Gemini's slosh model (tools/craft_dynamic_slosh_and_elements.py: a tilting meniscus, a foam line, rising bubbles) but runs it
// live instead of as a fixed 6-frame loop. The liquid tilts when the diver speeds up or turns, rings down like a spring, gets a kick
// when you are hit. Liquid that reacts to play is the Diablo and Path of Exile health orbs. The hearts are solid vials now (below).
// Provisional, for the next phone playtest. Drawing only: render state per player, nothing touches the sim.
import { getSheet } from "./assets.js";

export const SLOSH = Object.freeze({ k: 38, damp: 4.2, gain: 0.035, hitKick: 3.5, max: 1 });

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

const state = new WeakMap();
// The liquid state for this world's diver, stepped once per sim time; the XP tube reads its tilt.
export function liquidFor(world) {
  const p = world.player, t = world.t ?? 0;
  let st = state.get(p);
  if (!st) state.set(p, st = { t, x: p.x, hp: p.hp, tilt: 0, tv: 0 });
  const dt = Math.min(0.1, Math.max(0, t - st.t));
  if (dt > 0) { sloshStep(st, (p.x - st.x) / dt, dt, p.hp < st.hp); st.t = t; st.x = p.x; st.hp = p.hp; }
  return st;
}

// ---- the hearts: Hollow Knight's masks (Mathew 2026-11-20: "I just want the hearts to behave like hollow knight hearts") ----
// Liquid in the vials read as neither flowing nor solid, and painting it over the art turned the brass knobs red. So each heart is
// Gemini's vial drawn whole, full or empty, like a Hollow Knight mask: a hit shatters it (a white flash and shake, then the two halves
// fall away) and the slot is empty at once; a heal pops it back in (a quick swell and a white flash that fades). Provisional.
const FULL = "ui/hud/heart_pneumatic_full", EMPTY = "ui/hud/heart_pneumatic_empty";
export const HEART_POP = 0.3, HEART_FLASH = 0.12; // s: a healed heart's pop; a lost heart's flash before it splits

// Per-slot pop progress (0 just filled, 1 settled). A slot that turns full (a heal, or a new heart) starts a pop; the first call doesn't.
export function heartPops(st, slots, t) {
  st.at ??= [];
  if (st.prev) slots.forEach((s, i) => { if (s === "full" && st.prev[i] !== "full") st.at[i] = t; });
  st.prev = slots.slice();
  return slots.map((_, i) => (st.at[i] == null ? 1 : Math.max(0, Math.min(1, (t - st.at[i]) / HEART_POP))));
}

const white = new Map(); // a white silhouette of each vial, for the flashes
function whiteOf(sheet) {
  if (typeof document === "undefined") return null;
  let c = white.get(sheet);
  if (!c) {
    c = document.createElement("canvas"); c.width = sheet.frameW; c.height = sheet.frameH;
    const g = c.getContext("2d"); g.drawImage(sheet.img, 0, 0, sheet.frameW, sheet.frameH, 0, 0, sheet.frameW, sheet.frameH);
    g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    white.set(sheet, c);
  }
  return c;
}
function vial(ctx, sheet, x, y, w, h, flash, sx = 0, sw = sheet.frameW) {
  ctx.drawImage(sheet.img, sx, 0, sw, sheet.frameH, x, y, w, h);
  const wc = flash > 0 && whiteOf(sheet);
  if (wc) { ctx.globalAlpha *= flash; ctx.drawImage(wc, sx, 0, sw, sheet.frameH, x, y, w, h); ctx.globalAlpha /= flash; }
}

// The vial centred on (cx, cy), h units tall: full or empty, popping while pop < 1. false when the art isn't loaded.
export function drawVialHeart(ctx, cx, cy, h, full, pop = 1) {
  const sheet = getSheet(full ? FULL : EMPTY);
  if (!sheet?.img) return false;
  const k = 1 - pop, s = 1 + 0.25 * k * k, hh = h * s, w = hh * sheet.frameW / sheet.frameH;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  vial(ctx, sheet, cx - w / 2, cy - hh / 2, w, hh, full ? k * 0.9 : 0);
  ctx.restore();
  return true;
}

// A lost heart breaking over its slot: it flashes white and shakes, then its two halves split, tip outward and fall, fading out.
export function drawHeartBreak(ctx, cx, cy, h, age, life) {
  const sheet = getSheet(FULL);
  if (!sheet?.img) return false;
  const w = h * sheet.frameW / sheet.frameH, half = sheet.frameW / 2;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  if (age < HEART_FLASH) {
    const shake = Math.sin(age * 120) * 1.2;
    vial(ctx, sheet, cx - w / 2 + shake, cy - h / 2, w, h, 1 - age / HEART_FLASH * 0.5);
  } else {
    const a = age - HEART_FLASH, k = Math.min(1, a / Math.max(0.01, life - HEART_FLASH));
    ctx.globalAlpha = 1 - k;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(cx + side * (2 + 14 * a), cy + 40 * a * a);
      ctx.rotate(side * 1.6 * a);
      vial(ctx, sheet, side < 0 ? -w / 2 : 0, -h / 2, w / 2, h, Math.max(0, 0.5 - a * 3), side < 0 ? 0 : half, half);
      ctx.restore();
    }
  }
  ctx.restore();
  return true;
}
