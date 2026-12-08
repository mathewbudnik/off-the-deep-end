// The corner-panel HUD (visual overhaul V4; layout A1, Mathew 2026-11-18). Two riveted metal panels in the top corners, after the
// Soul Knight and Enter the Gungeon phone HUDs: the left one is you (hearts drawn by draw.js, level and XP, one gauge per element you
// carry with its boss multiplier), the right one is the run (depth, floor clock, the six depths, score in nixie tubes, chain plaque).
// Art: the Gemini HUD kit in assets/ui/hud (element gauges, heart vials). Everything with a number is drawn here, so it stays live.
// Drawing only: nothing here touches the sim.
import { PALETTE } from "./palette.js";
import { font } from "./type.js";
import { getSheet } from "./assets.js";
import { familyCounts, layerCurve } from "../combat.js";
import { ELEMENTS } from "../elements.js";
import { liquidFor } from "./liquid.js";
import { chainHud } from "./chain.js";
import { xpForLevel } from "../progression.js";
import { FINAL_TIER } from "../waves.js";

// Compact pass (playtest 2026-11-19: "a lot of negative space ... round off the corners"): each panel hugs what it holds, after the
// Soul Knight and Brotato phone HUDs, whose corner readouts are only as wide as their rows. The left panel grows with the hearts row
// (draw.js passes where that row ends) and never shrinks below PANEL_L.w; the right one is fixed. Provisional, for the next phone playtest.
export const PANEL_L = Object.freeze({ x: 6, y: 4, w: 118 }); // room for the five gauge slots
export const PANEL_R = Object.freeze({ x: 226, y: 4, w: 128 });
export const PANEL_R_BOTTOM = 74;
// The pause key in the right panel's top-right corner. main.js lays the real, invisible button over PAUSE_HIT: the drawn key plus the
// panel corner around it, so the tap target stays thumb-sized while the key itself is small.
export const PAUSE_KEY = Object.freeze({ x: 322, y: 8, w: 28, h: 26 });
export const PAUSE_HIT = Object.freeze({ x: PAUSE_KEY.x - 8, y: 0, w: 360 - (PAUSE_KEY.x - 8), h: PAUSE_KEY.y + PAUSE_KEY.h + 6 });
export const PANEL_BOTTOM = 80; // the taller panel's foot; everything else on the HUD starts under it
export const HEART_WELL = Object.freeze({ y: 8, h: 22 }); // the inset row the hearts sit in (draw.js draws the hearts)
const LV_Y = 34, XP_Y = 35, GAUGE_Y = 49, GAUGE = 18, GAUGE_STEP = 22, R = 6;
const NIXIE = "#ffa63a", NIXIE_GHOST = "#3a1a0c", BRASS = "#b8862e", BRASS_HI = "#e6b85a", BRASS_LO = "#6a4a14";
const STEEL = "#1b252d", STEEL_HI = "#3e505e", STEEL_LO = "#0d1418", WELL = "#091014", INK = "#0b0a1f";
const MINT = "#58d8a0", MINT_HI = "#a0f4c8";

// The XP conduit's liquid (playtest 2026-11-19: match the Gemini kit's glass tube, "fluid dynamics as it slowly fills"). Render state
// per player: the shown level eases up to the real one instead of jumping, and every gain kicks a slosh that rings down, like the
// liquid health globes in Diablo and Path of Exile. A level-up drains the tube and it refills from empty. Drawing only.
export const XP_FLOW = Object.freeze({ ease: 2.5, kick: 6, kickMin: 0.35, settle: 2.2 });
export function xpFlow(st, target, level, dt) {
  if (st.level !== level) { st.level = level; st.shown = 0; st.target = 0; st.slosh = st.slosh ?? 0; }
  if (target > st.target + 1e-6) st.slosh = Math.min(1, (st.slosh ?? 0) + XP_FLOW.kickMin + (target - st.target) * XP_FLOW.kick);
  st.target = target;
  st.shown = (st.shown ?? 0) + (target - (st.shown ?? 0)) * (1 - Math.exp(-dt * XP_FLOW.ease));
  st.slosh = (st.slosh ?? 0) * Math.exp(-dt * XP_FLOW.settle);
  return st;
}
const flowState = new WeakMap();

// The glass XP tube: steel end caps, dark glass, and the mint liquid with a travelling wave on its surface, a wobbling front, a few
// rising bubbles and the glass shine over it.
function drawXpConduit(ctx, world, tx, ty, tw, th) {
  const p = world.player, t = world.t ?? 0;
  let st = flowState.get(p);
  if (!st) flowState.set(p, st = { level: p.level, shown: xpFrac(p), target: xpFrac(p), slosh: 0, t });
  xpFlow(st, xpFrac(p), p.level, Math.min(0.1, Math.max(0, t - st.t))); st.t = t;
  const cap = 4, ix = tx + cap, iw = tw - 2 * cap, iy = ty + 1.5, ih = th - 3;
  ctx.save();
  ctx.fillStyle = INK; rr(ctx, tx - 1, ty - 1, tw + 2, th + 2, 3); ctx.fill();
  ctx.fillStyle = "#0b1d1a"; ctx.fillRect(ix, ty, iw, th); // the glass, empty
  const fill = iw * st.shown;
  if (fill > 0.5) {
    const tilt = liquidFor(world).tilt; // the hearts' slosh (liquid.js): the diver's moves push the tube's liquid too
    const a = 0.5 + 1.6 * st.slosh, front = ix + fill, lean = 1.4 * st.slosh * Math.sin(t * 9) - 2.5 * tilt;
    ctx.beginPath(); ctx.moveTo(ix, iy + ih);
    for (let px = 0; px <= fill; px += 2) { // the surface: a slow travelling wave, taller while sloshing
      const sx = ix + Math.min(px, fill);
      ctx.lineTo(sx, iy + 1.2 + a * Math.sin(sx * 0.35 - t * 4) * 0.6 + a * 0.4 * Math.sin(sx * 0.9 + t * 7) + 1.2 * tilt * ((sx - ix) / iw - 0.5));
    }
    ctx.lineTo(front + lean, iy + ih * 0.35); ctx.lineTo(front - lean * 0.5, iy + ih); ctx.closePath(); // the front wobbles
    ctx.fillStyle = "#2f9a70"; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = MINT; ctx.fillRect(ix, iy, fill + 3, ih * 0.6);
    ctx.fillStyle = MINT_HI; ctx.globalAlpha = 0.7; ctx.fillRect(ix, iy + 1.5, fill + 3, 1);
    ctx.globalAlpha = 0.8; ctx.fillStyle = "#d8fff0";
    for (let i = 0; i < 3; i++) { // bubbles rising through the liquid
      const k = (t * 0.6 + i * 0.37) % 1, bx = ix + ((i * 0.31 + 0.15) % 1) * fill, by = iy + ih - k * ih;
      ctx.fillRect(bx + Math.sin(t * 5 + i) * 0.6, by, 1, 1);
    }
    ctx.restore();
  }
  ctx.fillStyle = "#ffffff30"; ctx.fillRect(ix + 1, ty + 1, iw - 2, 1); // the glass shine
  ctx.fillStyle = "#00000040"; ctx.fillRect(ix, ty + th - 1.5, iw, 1.5);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(7); ctx.fillStyle = "#06140e"; ctx.globalAlpha = 0.55;
  ctx.fillText("XP", ix + iw / 2, ty + th / 2 + 0.5);
  ctx.globalAlpha = 1;
  for (const cx of [tx - 1, tx + tw - cap - 1]) { // the steel end caps, banded like the kit's
    ctx.fillStyle = INK; rr(ctx, cx - 0.5, ty - 2, cap + 2, th + 4, 1.5); ctx.fill();
    ctx.fillStyle = "#5f7c76"; ctx.fillRect(cx, ty - 1.5, cap + 1, th + 3);
    ctx.fillStyle = "#b8d4cc"; ctx.fillRect(cx, ty - 1.5, cap + 1, 1); ctx.fillRect(cx + 1, ty - 1, 1, th + 2);
    ctx.fillStyle = "#33484a"; ctx.fillRect(cx, ty + th + 0.5, cap + 1, 1); ctx.fillRect(cx + cap - 0.5, ty - 1, 1, th + 2);
  }
  ctx.restore();
}

// Every element's gauge in a fixed slot (playtest 2026-11-19): dark until you carry that element, then lit with its boss multiplier
// (combat.js layerCurve: x1.0, x1.4, x1.8, x2.0). Fixed slots, like Isaac's transformation trackers and Hades' boon slots, so lighting
// one never shuffles the others and the empty ones show what is still out there. Kinetic has no gauge. n 0 and mult null: not carried.
export const GAUGE_ORDER = Object.freeze([ELEMENTS.PLASMA, ELEMENTS.RADIATION, ELEMENTS.NANITES, ELEMENTS.GRAVITY, ELEMENTS.CRYO]);
export function elementGauges(owned) {
  const counts = familyCounts(owned);
  return GAUGE_ORDER.map((el) => ({ el, n: counts[el] ?? 0, mult: counts[el] ? layerCurve(counts[el]) : null }));
}

// Progress through the current level, 0..1.
export function xpFrac(player) {
  const lv = player.level, lo = lv <= 1 ? 0 : xpForLevel(lv), hi = xpForLevel(lv + 1);
  return Math.max(0, Math.min(1, (player.xp - lo) / Math.max(1, hi - lo)));
}

// The six depth fuses: "done", "now", "next", with the last one the boss's. Endless shows every fuse burnt.
export function depthFuses(tier) {
  return Array.from({ length: FINAL_TIER }, (_, i) => ({ state: i + 1 < tier ? "done" : i + 1 === tier ? "now" : "next", boss: i === FINAL_TIER - 1 }));
}

// The hearts well is as long as the hearts row (Mathew 2026-11-20: "the bar should scale with hearts"), with a small margin after the
// last vial, and never wider than the panel. rowEnd and the result are in HUD units.
export const heartWellWidth = (rowEnd, panelW) => Math.min(panelW - 8, Math.max(24, Math.ceil(rowEnd) + 4 - (PANEL_L.x + 4)));

// rowEnd: where the hearts row (vials, pact pips) ends, in HUD units. The five gauge slots need their own width too.
export function leftPanelWidth(world, rowEnd = 0) {
  const gauges = 6 + (GAUGE_ORDER.length - 1) * GAUGE_STEP + GAUGE + 6;
  return Math.ceil(Math.max(PANEL_L.w, rowEnd + 6 - PANEL_L.x, gauges));
}

// A rounded rectangle path (arcTo, so any 2D context draws it).
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function plate(ctx, x, y, w, h, body, hi, lo, r = 2) {
  ctx.save();
  ctx.fillStyle = INK; rr(ctx, x - 1, y - 1, w + 2, h + 2, r + 1); ctx.fill();
  ctx.fillStyle = lo; rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.fillStyle = body; rr(ctx, x, y, w, h - 1.5, r); ctx.fill();
  ctx.fillStyle = hi; ctx.globalAlpha *= 0.8; ctx.fillRect(x + r, y + 0.5, w - 2 * r, 1);
  ctx.restore();
}
function well(ctx, x, y, w, h, r = 3) {
  ctx.save();
  ctx.fillStyle = "#2a3a44"; rr(ctx, x, y, w, h, r); ctx.fill(); // the lip catching light at the bottom
  ctx.fillStyle = "#04070a"; rr(ctx, x, y, w, h - 1, r); ctx.fill();
  ctx.fillStyle = WELL; rr(ctx, x, y + 1.5, w, h - 2.5, r); ctx.fill();
  ctx.restore();
}
function rivets(ctx, x, y, w, h) {
  for (const [rx, ry] of [[x + 4, y + 4], [x + w - 6.5, y + 4], [x + 4, y + h - 6.5], [x + w - 6.5, y + h - 6.5]]) {
    ctx.fillStyle = "#05080a"; ctx.fillRect(rx + 0.5, ry + 0.5, 2.5, 2.5);
    ctx.fillStyle = "#8a989c"; ctx.fillRect(rx, ry, 2.5, 2.5);
    ctx.fillStyle = "#c8d4d4"; ctx.fillRect(rx, ry, 1, 1);
  }
}
// A small steel tag in the panels' style, for a readout that sits under them (draw.js: the banked pods).
export function hudTag(ctx, x, y, w, h) { panelBody(ctx, x, y, w, h, 3); }
// A rounded steel panel, slightly see-through so the arena reads behind it, with a bevel and four small corner rivets.
function panelBody(ctx, x, y, w, h, r = R) {
  ctx.save();
  ctx.globalAlpha = 0.9; ctx.fillStyle = INK; rr(ctx, x - 1, y - 1, w + 2, h + 2, r + 1); ctx.fill();
  ctx.globalAlpha = 0.86; ctx.fillStyle = STEEL_LO; rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.fillStyle = STEEL; rr(ctx, x, y, w, h - 2, r); ctx.fill();
  ctx.globalAlpha = 0.7; ctx.fillStyle = STEEL_HI; ctx.fillRect(x + r, y + 0.5, w - 2 * r, 1); // top bevel
  ctx.restore();
}
function panel(ctx, x, y, w, h) {
  panelBody(ctx, x, y, w, h);
  rivets(ctx, x, y, w, h);
}

// Glowing tube digits in a dark window: the unlit 8s behind, the lit text over them with a soft glow.
function nixie(ctx, text, cx, cy, size, colour = NIXIE) {
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(size);
  ctx.fillStyle = NIXIE_GHOST; ctx.fillText(text.replace(/\d/g, "8"), cx, cy);
  ctx.shadowColor = colour; ctx.shadowBlur = 6; ctx.fillStyle = colour; ctx.fillText(text, cx, cy);
  ctx.shadowBlur = 0; ctx.fillStyle = "#ffe2b0"; ctx.globalAlpha = 0.35; ctx.fillText(text, cx, cy - 0.5);
  ctx.restore();
}

function brassPlaque(ctx, text, cx, y, w, h, size, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha;
  const x = Math.round(cx - w / 2);
  plate(ctx, x, y, w, h, BRASS, BRASS_HI, BRASS_LO);
  ctx.fillStyle = BRASS_LO; ctx.fillRect(x + 2, y + h / 2 - 0.5, 1.5, 1.5); ctx.fillRect(x + w - 3.5, y + h / 2 - 0.5, 1.5, 1.5);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(size); ctx.fillStyle = "#2a1806";
  ctx.fillText(text, cx, y + h / 2 + 0.5);
  ctx.restore();
}

// A sprite scaled to fit w x h from its top-left, smoothed (the kit is painted art, not 1:1 pixel art). false when not loaded.
function art(ctx, name, x, y, w, h) {
  const s = getSheet(name);
  if (!s) return false;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(s.img, 0, 0, s.frameW, s.frameH, x, y, w, h);
  ctx.restore();
  return true;
}

function drawLeft(ctx, world, rowEnd) {
  const { x, y } = PANEL_L, w = leftPanelWidth(world, rowEnd), gauges = elementGauges(world.owned), bottom = PANEL_BOTTOM;
  panel(ctx, x, y, w, bottom - y);
  well(ctx, x + 4, HEART_WELL.y, heartWellWidth(rowEnd, w), HEART_WELL.h);
  // level badge and the XP tube
  plate(ctx, x + 4, LV_Y, 24, 12, MINT, MINT_HI, "#2f8a66");
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(8); ctx.fillStyle = "#06140e";
  ctx.fillText(`LV${world.player.level}`, x + 16, LV_Y + 6); ctx.restore();
  drawXpConduit(ctx, world, x + 32, XP_Y, w - 36, 10);
  // one gauge per element: lit with its boss multiplier once carried, a dark socket before
  gauges.forEach((g, i) => {
    const gx = x + 6 + i * GAUGE_STEP, cx = gx + GAUGE / 2, cy = GAUGE_Y + GAUGE / 2;
    if (!g.n) {
      ctx.save(); ctx.globalAlpha = 0.3;
      if (!art(ctx, `ui/hud/gauge_${g.el}`, gx, GAUGE_Y, GAUGE, GAUGE)) { ctx.fillStyle = PALETTE.element[g.el] ?? PALETTE.loot.common; ctx.beginPath(); ctx.arc(cx, cy, GAUGE / 2 - 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 0.45; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, GAUGE / 2 - 1, 0, Math.PI * 2); ctx.fill(); // the unlit glass
      ctx.restore();
      return; // no blank plaque: an empty brass label read as unfinished (Mathew 2026-11-20); the dark socket says "not yet"
    }
    if (!art(ctx, `ui/hud/gauge_${g.el}`, gx, GAUGE_Y, GAUGE, GAUGE)) {
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, GAUGE_Y + GAUGE / 2, GAUGE / 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.element[g.el] ?? PALETTE.loot.common; ctx.beginPath(); ctx.arc(cx, GAUGE_Y + GAUGE / 2, GAUGE / 2 - 2, 0, Math.PI * 2); ctx.fill();
    }
    brassPlaque(ctx, `x${g.mult.toFixed(1)}`, cx, GAUGE_Y + GAUGE + 1.5, 21, 8, 6);
  });
}

// clock: { text, colour } from draw.js (null hides the time; the boss floor shows BOSS).
function drawRight(ctx, world, clock, fx) {
  const { x, y, w } = PANEL_R;
  panel(ctx, x, y, w, PANEL_R_BOTTOM - y);
  // depth plate, the clock window, the pause key
  plate(ctx, x + 4, 8, 24, PAUSE_KEY.h, "#9aa6a8", "#d4dcdc", "#5a6466");
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#1a2226";
  ctx.font = font(5.5); ctx.fillText("DEPTH", x + 16, 12.5); // as large as the plate allows over the number (L5 text size)
  ctx.font = font(11); ctx.fillText(world.tier <= FINAL_TIER ? String(world.tier) : `+${world.tier - FINAL_TIER}`, x + 16, 23.5);
  ctx.restore();
  const cx0 = x + 32, clockW = PAUSE_KEY.x - 4 - cx0;
  well(ctx, cx0, 8, clockW, PAUSE_KEY.h);
  if (clock) nixie(ctx, clock.text, cx0 + clockW / 2, 21.5, 13, clock.colour ?? NIXIE);
  // the six depths as fuses spread across the panel: burnt, lit, waiting; the last one the boss's
  const fy = 38, fw = 12, step = (w - 12 - fw) / (FINAL_TIER - 1);
  ctx.fillStyle = INK; ctx.fillRect(x + 8, fy + 3.5, w - 16, 3); // the wire the fuses sit on
  ctx.fillStyle = BRASS_LO; ctx.fillRect(x + 8, fy + 4, w - 16, 2);
  ctx.fillStyle = BRASS; ctx.fillRect(x + 8, fy + 4, w - 16, 0.75);
  depthFuses(world.tier).forEach((f, i) => {
    const fxx = Math.round(x + 6 + i * step);
    ctx.save();
    ctx.fillStyle = INK; rr(ctx, fxx - 1, fy - 1, fw + 2, 12, 2.5); ctx.fill();
    if (f.boss) {
      ctx.fillStyle = f.state === "next" ? "#4a141a" : "#c8303a"; rr(ctx, fxx, fy, fw, 10, 2); ctx.fill();
      ctx.fillStyle = "#e8d8c8"; ctx.fillRect(fxx + 3, fy + 2, 6, 4); ctx.fillRect(fxx + 4, fy + 6, 4, 2); // the skull
      ctx.fillStyle = INK; ctx.fillRect(fxx + 4, fy + 3, 1.5, 1.5); ctx.fillRect(fxx + 6.5, fy + 3, 1.5, 1.5);
      ctx.restore(); return;
    }
    ctx.fillStyle = f.state === "now" ? "#ffd34a" : f.state === "done" ? "#6b4a1a" : "#1e262c"; rr(ctx, fxx, fy, fw, 10, 2); ctx.fill();
    if (f.state === "now") { ctx.shadowColor = "#ffd34a"; ctx.shadowBlur = 6; ctx.fillStyle = "#fff2b0"; ctx.fillRect(fxx + 4, fy + 1, 4, 8); ctx.shadowBlur = 0; }
    ctx.fillStyle = "#ffffff1c"; ctx.fillRect(fxx + 1.5, fy + 1.5, 2, 7); // the glass
    ctx.fillStyle = BRASS_LO; ctx.fillRect(fxx + 1, fy, fw - 2, 1.5); ctx.fillRect(fxx + 1, fy + 8.5, fw - 2, 1.5); // the caps
    ctx.restore();
  });
  // the score in nixie tubes, the chain plaque beside it
  const h = chainHud(world), sy = 52, sh = 18, plW = 26, sw = w - 8 - plW - 4;
  well(ctx, x + 4, sy, sw, sh);
  nixie(ctx, (h?.score ?? 0).toLocaleString("en-US"), x + 4 + sw / 2, sy + sh / 2 + 0.5, 14);
  const ev = fx?.chain, k = ev ? ((fx.t ?? 0) - ev.at) / CHAIN_POP : 1, pop = k >= 0 && k < 1 && ev.kind === "up" ? 1 + 0.25 * (1 - k) : 1;
  ctx.save(); ctx.translate(x + w - 4 - plW / 2, sy + sh / 2); ctx.scale(pop, pop);
  brassPlaque(ctx, `x${h?.mult ?? 1}`, 0, -6, plW, 12, 8, !h || h.stage === 0 ? 0.4 : 0.55 + 0.45 * h.timer);
  ctx.restore();
}
const CHAIN_POP = 0.45;

// The kit's steel pause key (ui/hud/pause_up) in a recessed socket; code-drawn when the art is missing.
function drawPauseKey(ctx) {
  const { x, y, w, h } = PAUSE_KEY;
  well(ctx, x, y, w, h);
  if (art(ctx, "ui/hud/pause_up", x + 1, y + 0.5, w - 2, h - 1.5)) return;
  plate(ctx, x + 2, y + 2, w - 4, h - 5, STEEL_HI, "#e4ecec", STEEL_LO);
  const bw = 4, bh = h - 13, cx = x + w / 2, by = y + 5.5;
  for (const bx of [cx - bw - 1.5, cx + 1.5]) {
    ctx.fillStyle = "#05080a"; ctx.fillRect(bx + 1, by + 1, bw, bh);
    ctx.fillStyle = "#e4ecec"; ctx.fillRect(bx, by, bw, bh);
  }
}

// rowEnd: where draw.js's hearts row ends (HUD units), so the left panel fits it.
export function drawPanels(ctx, world, clock, fx, rowEnd = 0) {
  drawLeft(ctx, world, rowEnd);
  drawRight(ctx, world, clock, fx);
  drawPauseKey(ctx);
}
