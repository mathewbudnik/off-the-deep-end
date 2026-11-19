// Depth: each floor is darker than the last (spec §5). A tint overlay in the world pass, above the floor and below enemies,
// darts, pods, numbers and the HUD, so none of those are ever darkened. Tiers 5+ cut a soft light circle around the hero.
// Visual only: the flicker is seeded render noise keyed on the day and the time.
import { hash, mulberry } from "../rng.js";
import { deckTier } from "./fx.js";

const ROWS = [ // tier 1..6
  { tint: "#123a44", dark: 0, light: null, flicker: 0 },
  { tint: "#0f333c", dark: 0.15, light: null, flicker: 0.1 },
  { tint: "#0c2b34", dark: 0.3, light: null, flicker: 0.2 },
  { tint: "#091f28", dark: 0.45, light: null, flicker: 0.3 },
  { tint: "#061520", dark: 0.6, light: 140, flicker: 0.2 },
  { tint: "#03080c", dark: 0.82, light: 110, flicker: 0 },
];
const FLICKER_HZ = 12, FLICKER_SWING = 0.15, GLOW_STOPS = [0, 0.55, 1];

export function depthFor(tier, endless) {
  const row = ROWS[endless ? ROWS.length - 1 : Math.min(ROWS.length, Math.max(1, tier)) - 1];
  return { ...row };
}

const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

// A second light (the boss, boss movesets design §6): the dark is drawn on a reused offscreen canvas and each light is cut out of it
// with the same falloff as the hero's, so two circles can overlap cleanly. Browser only; without a document the boss stays unlit.
export const BOSS_LIGHT = 160; // units
let lit = null;
function drawLit(ctx, d, alpha, rect, lights) {
  if (typeof document === "undefined" || !ctx.canvas || !ctx.getTransform) return false;
  lit ??= document.createElement("canvas");
  const w = ctx.canvas.width, h = ctx.canvas.height;
  if (lit.width !== w || lit.height !== h) { lit.width = w; lit.height = h; }
  const t = lit.getContext("2d");
  t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, w, h); t.setTransform(ctx.getTransform());
  t.globalCompositeOperation = "source-over"; t.globalAlpha = alpha; t.fillStyle = d.tint; t.fillRect(rect.x, rect.y, rect.w, rect.h);
  t.globalCompositeOperation = "destination-out"; t.globalAlpha = 1;
  for (const l of lights) { // erase 1 at the centre, 0.65 at GLOW_STOPS[1], 0 at the edge: the hero's gradient, inverted
    const g = t.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
    g.addColorStop(GLOW_STOPS[0], rgba(d.tint, 1)); g.addColorStop(GLOW_STOPS[1], rgba(d.tint, 0.65)); g.addColorStop(GLOW_STOPS[2], rgba(d.tint, 0));
    t.fillStyle = g; t.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(lit, 0, 0); ctx.restore();
  return true;
}

// The diver's own light (visual overhaul V2): a soft mint pool on the floor under the suit lamp, added over the dark, so the diver is the
// brightest thing in the room even on a teal floor (Mathew 2026-11-18: the diver stays mint). Drawn below actors, above the floor.
export const HERO_POOL = Object.freeze({ r: 64, colour: "88,216,160", alpha: 0.2 });
export function drawHeroPool(ctx, world) {
  const p = world.player;
  if (!p || p.hp <= 0 || !ctx.createRadialGradient) return;
  const g = ctx.createRadialGradient(p.x, p.y + 6, 0, p.x, p.y + 6, HERO_POOL.r);
  if (!g?.addColorStop) return;
  g.addColorStop(0, `rgba(${HERO_POOL.colour},${HERO_POOL.alpha})`); g.addColorStop(0.5, `rgba(${HERO_POOL.colour},${HERO_POOL.alpha * 0.35})`); g.addColorStop(1, `rgba(${HERO_POOL.colour},0)`);
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = g;
  ctx.fillRect(p.x - HERO_POOL.r, p.y + 6 - HERO_POOL.r, HERO_POOL.r * 2, HERO_POOL.r * 2);
  ctx.restore();
}

// Called with the world transform already set. Fills the visible span; the light circle is the gradient's clear centre.
// boss: { x, y } of the boss body's middle, lit too while it is up (on the tiers that have a light).
export function drawDepth(ctx, world, cam, view, t, boss = null) {
  const d = depthFor(deckTier(world), world.endless);
  if (d.dark <= 0) return;
  const noise = d.flicker > 0 ? mulberry(hash(`${world.day.seedKey}|flicker|${Math.floor(t * FLICKER_HZ)}`))() : 0;
  const alpha = d.dark * (1 - d.flicker * FLICKER_SWING * noise);
  const hw = view.cw / view.scale / 2, hh = view.ch / view.scale / 2;
  const x = cam.x - hw, y = cam.y - hh, w = hw * 2, h = hh * 2;
  const p = world.player;
  if (boss && d.light && p && drawLit(ctx, d, alpha, { x, y, w, h }, [{ x: p.x, y: p.y, r: d.light }, { x: boss.x, y: boss.y, r: BOSS_LIGHT }])) return;
  const g = d.light && p && ctx.createRadialGradient ? ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, d.light) : null;
  ctx.save();
  if (g && g.addColorStop) {
    g.addColorStop(GLOW_STOPS[0], rgba(d.tint, 0));
    g.addColorStop(GLOW_STOPS[1], rgba(d.tint, alpha * 0.35));
    g.addColorStop(GLOW_STOPS[2], rgba(d.tint, alpha));
    ctx.fillStyle = g;
  } else {
    ctx.globalAlpha = alpha; ctx.fillStyle = d.tint;
  }
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}
