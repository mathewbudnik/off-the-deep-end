// Depth: each floor is darker than the last (spec §5). A tint overlay in the world pass, above the floor and below enemies,
// darts, pods, numbers and the HUD, so none of those are ever darkened. Tiers 5+ cut a soft light circle around the hero.
// Visual only: the flicker is seeded render noise keyed on the day and the time.
import { hash, mulberry } from "../rng.js";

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

// Called with the world transform already set. Fills the visible span; the light circle is the gradient's clear centre.
export function drawDepth(ctx, world, cam, view, t) {
  const d = depthFor(world.tier, world.endless);
  if (d.dark <= 0) return;
  const noise = d.flicker > 0 ? mulberry(hash(`${world.day.seedKey}|flicker|${Math.floor(t * FLICKER_HZ)}`))() : 0;
  const alpha = d.dark * (1 - d.flicker * FLICKER_SWING * noise);
  const hw = view.cw / view.scale / 2, hh = view.ch / view.scale / 2;
  const x = cam.x - hw, y = cam.y - hh, w = hw * 2, h = hh * 2;
  const p = world.player;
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
