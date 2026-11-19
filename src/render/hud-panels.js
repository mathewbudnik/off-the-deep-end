// The corner-panel HUD (visual overhaul V4; layout A1, Mathew 2026-11-18). Two riveted metal panels in the top corners, after the
// Soul Knight and Enter the Gungeon phone HUDs: the left one is you (hearts drawn by draw.js, level and XP, one gauge per element you
// carry with its boss multiplier), the right one is the run (depth, floor clock, the six depths, score in nixie tubes, chain plaque).
// Art: the Gemini HUD kit in assets/ui/hud (element gauges, heart vials). Everything with a number is drawn here, so it stays live.
// Drawing only: nothing here touches the sim.
import { PALETTE } from "./palette.js";
import { font } from "./type.js";
import { getSheet } from "./assets.js";
import { familyCounts, layerCurve } from "../combat.js";
import { chainHud } from "./chain.js";
import { xpForLevel } from "../progression.js";
import { FINAL_TIER } from "../waves.js";

export const PANEL_L = Object.freeze({ x: 6, y: 4, w: 156 });
export const PANEL_R = Object.freeze({ x: 198, y: 4, w: 104 }); // ends at 302: the pause key owns the corner past it
export const PANEL_BOTTOM = 92; // the taller panel's foot; everything else on the HUD starts under it
export const HEART_WELL = Object.freeze({ y: 8, h: 24 }); // the inset row the hearts sit in (draw.js draws the hearts)
const LV_Y = 37, XP_Y = 39, GAUGE_Y = 56, GAUGE = 21, GAUGE_STEP = 30, MAX_GAUGES = 5;
const NIXIE = "#ffa63a", NIXIE_GHOST = "#3a1a0c", BRASS = "#b8862e", BRASS_HI = "#e6b85a", BRASS_LO = "#6a4a14";
const STEEL = "#1b252d", STEEL_HI = "#3e505e", STEEL_LO = "#0d1418", WELL = "#091014", INK = "#0b0a1f";
const MINT = "#58d8a0", MINT_HI = "#a0f4c8";

// The elements you carry, most items first, each with its boss multiplier (combat.js layerCurve: x1.0, x1.4, x1.8, x2.0).
export function elementGauges(owned) {
  return Object.entries(familyCounts(owned))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, MAX_GAUGES)
    .map(([el, n]) => ({ el, n, mult: layerCurve(n) }));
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

export const leftPanelBottom = (world) => (elementGauges(world.owned).length ? PANEL_BOTTOM : 57);

function plate(ctx, x, y, w, h, body, hi, lo) {
  ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = body; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = hi; ctx.fillRect(x, y, w, 1.5); ctx.fillRect(x, y, 1, h);
  ctx.fillStyle = lo; ctx.fillRect(x, y + h - 1.5, w, 1.5); ctx.fillRect(x + w - 1, y, 1, h);
}
function well(ctx, x, y, w, h) {
  ctx.fillStyle = WELL; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#04070a"; ctx.fillRect(x, y, w, 1.5);
  ctx.fillStyle = "#2a3a44"; ctx.fillRect(x, y + h - 1, w, 1);
}
function rivets(ctx, x, y, w, h) {
  for (const [rx, ry] of [[x + 3, y + 3], [x + w - 6, y + 3], [x + 3, y + h - 6], [x + w - 6, y + h - 6]]) {
    ctx.fillStyle = "#05080a"; ctx.fillRect(rx + 0.5, ry + 1, 3, 3);
    ctx.fillStyle = "#8a989c"; ctx.fillRect(rx, ry, 3, 3);
    ctx.fillStyle = "#c8d4d4"; ctx.fillRect(rx, ry, 1.5, 1.5);
  }
}
const RUST = [[0.18, 0.12, 5, 2], [0.88, 0.4, 2, 5], [0.05, 0.7, 2, 4], [0.4, 0.05, 4, 1.5]];
function panel(ctx, x, y, w, h) {
  ctx.save(); ctx.globalAlpha = 0.94;
  plate(ctx, x, y, w, h, STEEL, STEEL_HI, STEEL_LO);
  ctx.globalAlpha = 0.35; ctx.fillStyle = "#7a3c1e"; // weathering: a few fixed rust streaks
  for (const [fx, fy, rw, rh] of RUST) ctx.fillRect(Math.round(x + fx * (w - rw)), Math.round(y + fy * (h - rh)), rw, rh);
  ctx.restore();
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

function drawLeft(ctx, world) {
  const { x, y, w } = PANEL_L, gauges = elementGauges(world.owned), bottom = leftPanelBottom(world);
  panel(ctx, x, y, w, bottom - y);
  well(ctx, x + 4, HEART_WELL.y, w - 8, HEART_WELL.h);
  // level badge and the XP tube
  plate(ctx, x + 4, LV_Y, 26, 13, MINT, MINT_HI, "#2f8a66");
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(8); ctx.fillStyle = "#06140e";
  ctx.fillText(`LV${world.player.level}`, x + 17, LV_Y + 7); ctx.restore();
  const tx = x + 34, tw = w - 38, frac = xpFrac(world.player);
  ctx.fillStyle = INK; ctx.fillRect(tx - 1, XP_Y - 1, tw + 2, 11);
  ctx.fillStyle = "#0d1f1c"; ctx.fillRect(tx, XP_Y, tw, 9);
  if (frac > 0) {
    const fw = Math.max(1, Math.round((tw - 6) * frac));
    ctx.fillStyle = MINT; ctx.fillRect(tx + 3, XP_Y + 1, fw, 7);
    ctx.fillStyle = MINT_HI; ctx.fillRect(tx + 3, XP_Y + 2, fw, 1.5);
  }
  ctx.fillStyle = "#ffffff22"; ctx.fillRect(tx + 3, XP_Y + 1, tw - 6, 1); // the glass
  for (const cx of [tx - 1, tx + tw - 2]) { ctx.fillStyle = BRASS; ctx.fillRect(cx, XP_Y - 1, 3, 11); ctx.fillStyle = BRASS_HI; ctx.fillRect(cx, XP_Y - 1, 3, 1.5); }
  // one gauge per element carried, its boss multiplier on a plaque under it
  gauges.forEach((g, i) => {
    const gx = x + 6 + i * GAUGE_STEP, cx = gx + GAUGE / 2;
    if (!art(ctx, `ui/hud/gauge_${g.el}`, gx, GAUGE_Y, GAUGE, GAUGE)) {
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, GAUGE_Y + GAUGE / 2, GAUGE / 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.element[g.el] ?? PALETTE.loot.common; ctx.beginPath(); ctx.arc(cx, GAUGE_Y + GAUGE / 2, GAUGE / 2 - 2, 0, Math.PI * 2); ctx.fill();
    }
    brassPlaque(ctx, `x${g.mult.toFixed(1)}`, cx, GAUGE_Y + GAUGE + 2, 26, 10, 7);
  });
}

// clock: { text, colour } from draw.js (null hides the time; the boss floor shows BOSS).
function drawRight(ctx, world, clock, fx) {
  const { x, y, w } = PANEL_R;
  panel(ctx, x, y, w, PANEL_BOTTOM - y);
  // depth plate and the clock window
  plate(ctx, x + 4, 8, 30, 22, "#9aa6a8", "#d4dcdc", "#5a6466");
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#1a2226";
  ctx.font = font(5); ctx.fillText("DEPTH", x + 19, 13);
  ctx.font = font(12); ctx.fillText(world.tier <= FINAL_TIER ? String(world.tier) : `+${world.tier - FINAL_TIER}`, x + 19, 23);
  ctx.restore();
  well(ctx, x + 38, 8, w - 42, 22);
  if (clock) nixie(ctx, clock.text, x + 38 + (w - 42) / 2, 19.5, 13, clock.colour ?? NIXIE);
  // the six depths as fuses: burnt, lit, waiting; the last one the boss's
  depthFuses(world.tier).forEach((f, i) => {
    const fxx = x + 6 + i * 16, fy = 35;
    ctx.fillStyle = INK; ctx.fillRect(fxx - 1, fy - 1, 14, 12);
    if (f.boss) {
      ctx.fillStyle = f.state === "next" ? "#4a141a" : "#c8303a"; ctx.fillRect(fxx, fy, 12, 10);
      ctx.fillStyle = "#e8d8c8"; ctx.fillRect(fxx + 3, fy + 2, 6, 4); ctx.fillRect(fxx + 4, fy + 6, 4, 2); // the skull
      ctx.fillStyle = INK; ctx.fillRect(fxx + 4, fy + 3, 1.5, 1.5); ctx.fillRect(fxx + 6.5, fy + 3, 1.5, 1.5);
      return;
    }
    ctx.fillStyle = f.state === "now" ? "#ffd34a" : f.state === "done" ? "#6b4a1a" : "#1e262c"; ctx.fillRect(fxx, fy, 12, 10);
    if (f.state === "now") { ctx.save(); ctx.shadowColor = "#ffd34a"; ctx.shadowBlur = 6; ctx.fillStyle = "#fff2b0"; ctx.fillRect(fxx + 4, fy + 1, 4, 8); ctx.restore(); }
    ctx.fillStyle = "#ffffff1c"; ctx.fillRect(fxx + 1, fy + 1, 2, 8); // the glass
    ctx.fillStyle = BRASS_LO; ctx.fillRect(fxx, fy, 12, 1.5); ctx.fillRect(fxx, fy + 8.5, 12, 1.5); // the caps
  });
  // the score in nixie tubes, the chain plaque under it
  const h = chainHud(world);
  well(ctx, x + 4, 50, w - 8, 22);
  nixie(ctx, (h?.score ?? 0).toLocaleString("en-US"), x + w / 2, 61.5, 16);
  const ev = fx?.chain, k = ev ? ((fx.t ?? 0) - ev.at) / CHAIN_POP : 1, pop = k >= 0 && k < 1 && ev.kind === "up" ? 1 + 0.25 * (1 - k) : 1;
  ctx.save(); ctx.translate(x + w / 2, 82); ctx.scale(pop, pop);
  brassPlaque(ctx, `x${h?.mult ?? 1}`, 0, -6, 36, 12, 9, !h || h.stage === 0 ? 0.4 : 0.55 + 0.45 * h.timer);
  ctx.restore();
}
const CHAIN_POP = 0.45;

export function drawPanels(ctx, world, clock, fx) {
  drawLeft(ctx, world);
  drawRight(ctx, world, clock, fx);
}
