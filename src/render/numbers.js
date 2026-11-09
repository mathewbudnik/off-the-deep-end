// Borderlands-style floating damage numbers. No canvas work happens at import time.
//
// formatDamage(n): commas below 1M, then M/B/T with one decimal rounded DOWN (1.25M -> "1.2M").
// NumberPool: spawn(event) takes a world.events.damage event; update(dt) ages items; draw(ctx) paints them.
// Every direct hit is its own number, launched on a seeded arc; only status ticks (ev.tick) on one target within MERGE_WINDOW merge.
// Fill is the hit's element colour; crits are PALETTE.crit with a CRIT! tag. At most MAX_LIVE numbers live; the oldest goes first. main.js spawns only what showNumber passes.

import { PALETTE, ELEMENT_COLOUR } from "./palette.js";
import { font, outlined } from "./type.js";

const LIFE = 0.9;
const MERGE_WINDOW = 0.6, TICK_RISE = -18, TICK_LIFT = 14, MAX_LIVE = 12, SPREAD_VX = 40, LAUNCH_VY = -90, GRAVITY = 260;
const UNITS = [[1e12, "T"], [1e9, "B"], [1e6, "M"]];

export function formatDamage(n) {
  const v = Math.round(Math.max(0, n)); // round first so 999999.6 becomes 1.0M, not 1,000,000
  for (const [size, suffix] of UNITS) {
    if (v >= size) return (Math.floor((v / size) * 10 + 1e-9) / 10).toFixed(1) + suffix;
  }
  return v.toLocaleString("en-US");
}

const kindOf = (ev) => (ev.reactionId ? "reaction" : ev.crit ? "crit" : ev.tick ? "tick" : "normal");
const SIZE = { normal: 10, crit: 12, reaction: 14, tick: 9 }; // under the diver's height so a number never outshouts the fight (loop 2026-11-04: hierarchy 2 → see docs/loop-log.md)

// Which hits float a number: crits, reactions and damage over time. Plain hits were most of the on-screen clutter (Hades and
// Brotato keep numbers to the hits that matter). Ticks float one rolling number per foe in the status's colour, which grows while the
// foe keeps burning or poisoned (Mathew 2026-11-09: you have to see a DoT working; Diablo and Path of Exile roll DoT the same way).
// reduced: the "reduce effects" setting floats none.
export const showNumber = (ev, reduced = false) => !reduced && ev.amount > 0 && kindOf(ev) !== "normal";

export class NumberPool {
  // rng: seeded () => [0,1) for the arc velocities (never Math.random).
  constructor(rng = () => 0.5) {
    this.rng = rng;
    this.items = [];
  }

  spawn(ev) {
    const kind = kindOf(ev);
    if (ev.tick) {
      const recent = this.items.find((it) => it.tick && it.targetId === ev.targetId && it.kind === kind && it.tone === ev.tone && it.element === ev.element && it.sinceHit <= MERGE_WINDOW);
      if (recent) {
        recent.amount += ev.amount;
        recent.sinceHit = 0;
        recent.x = ev.x; recent.y = ev.y - TICK_LIFT; // the rolling number rides on its foe
        recent.age = Math.min(recent.age, 0.1); // re-pop on every stacked tick
        return;
      }
    }
    const tick = !!ev.tick;
    this.items.push({
      targetId: ev.targetId, amount: ev.amount, kind, colour: ev.colour, tone: ev.tone, element: ev.element, tick,
      x: ev.x, y: ev.y - (tick ? TICK_LIFT : 0), vx: tick ? 0 : (this.rng() * 2 - 1) * SPREAD_VX, vy: tick ? TICK_RISE : LAUNCH_VY, age: 0, sinceHit: 0,
    });
    if (this.items.length > MAX_LIVE) this.items.splice(0, this.items.length - MAX_LIVE);
  }

  update(dt) {
    for (const it of this.items) {
      it.age += dt; it.sinceHit += dt;
      if (!it.tick) it.vy += GRAVITY * dt; // a rolling DoT number drifts up slowly instead of arcing
      it.x += it.vx * dt; it.y += it.vy * dt;
    }
    this.items = this.items.filter((it) => it.age < LIFE);
  }

  draw(ctx) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    for (const it of this.items) {
      const k = it.age / LIFE;
      const base = SIZE[it.kind] * (it.tone === "strong" ? 1.4 : it.tone === "resist" ? 0.8 : 1);
      const px = Math.round(base * (1 + 0.4 * Math.max(0, 1 - it.age / 0.12)));
      ctx.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      const fill = it.tone === "strong" ? ELEMENT_COLOUR[it.element] || PALETTE.loot.common : it.tone === "resist" ? PALETTE.term.dim
        : it.kind === "reaction" ? it.colour || PALETTE.hope.orange : it.kind === "crit" ? PALETTE.crit : ELEMENT_COLOUR[it.element] || ELEMENT_COLOUR.kinetic;
      ctx.font = font(px);
      outlined(ctx, formatDamage(it.amount), it.x, it.y, fill, px);
      if (it.kind === "crit") {
        ctx.font = font(9);
        outlined(ctx, "CRIT!", it.x, it.y - px - 2, PALETTE.crit, 9);
      }
    }
    ctx.restore();
  }
}
