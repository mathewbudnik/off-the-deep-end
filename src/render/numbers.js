// Borderlands-style floating damage numbers. No canvas work happens at import time.
//
// formatDamage(n): commas below 1M, then M/B/T with one decimal rounded DOWN (1.25M -> "1.2M").
// NumberPool: spawn(event) takes a world.events.damage event; update(dt) ages items; draw(ctx) paints them.
// Hits on the same target within MERGE_WINDOW seconds of the last hit merge into one stacking number.

import { PALETTE, ELEMENT_COLOUR } from "./palette.js";

const LIFE = 0.9;
const MERGE_WINDOW = 0.15;
const UNITS = [[1e12, "T"], [1e9, "B"], [1e6, "M"]];

export function formatDamage(n) {
  const v = Math.round(Math.max(0, n)); // round first so 999999.6 becomes 1.0M, not 1,000,000
  for (const [size, suffix] of UNITS) {
    if (v >= size) return (Math.floor((v / size) * 10 + 1e-9) / 10).toFixed(1) + suffix;
  }
  return v.toLocaleString("en-US");
}

const kindOf = (ev) => (ev.reactionId ? "reaction" : ev.crit ? "crit" : "normal");

export class NumberPool {
  constructor() {
    this.items = [];
  }

  spawn(ev) {
    const kind = kindOf(ev);
    const recent = this.items.find((it) => it.targetId === ev.targetId && it.kind === kind && it.tone === ev.tone && it.sinceHit <= MERGE_WINDOW);
    if (recent) {
      recent.amount += ev.amount;
      recent.sinceHit = 0;
      recent.age = Math.min(recent.age, 0.1); // re-pop on every stacked hit
      return;
    }
    this.items.push({
      targetId: ev.targetId, amount: ev.amount, kind, colour: ev.colour, tone: ev.tone, element: ev.element,
      x: ev.x + ((this.items.length % 5) - 2) * 4, y: ev.y, age: 0, sinceHit: 0,
    });
  }

  update(dt) {
    for (const it of this.items) { it.age += dt; it.sinceHit += dt; }
    this.items = this.items.filter((it) => it.age < LIFE);
  }

  draw(ctx) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    for (const it of this.items) {
      const k = it.age / LIFE;
      const base = (it.kind === "reaction" ? 26 : it.kind === "crit" ? 21 : 14) * (it.tone === "strong" ? 1.4 : it.tone === "resist" ? 0.8 : 1);
      const pop = 1 + 0.6 * Math.max(0, 1 - it.age / 0.12);
      const y = it.y - 34 * k - 10 * Math.abs(Math.sin(it.age * 14)) * Math.exp(-it.age * 5);
      ctx.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      ctx.font = `800 ${Math.round(base * pop)}px system-ui, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(20,10,5,0.85)";
      ctx.fillStyle = it.tone === "strong" ? ELEMENT_COLOUR[it.element] || "#ffffff" : it.tone === "resist" ? PALETTE.term.dim
        : it.kind === "reaction" ? it.colour || "#ff8a3d" : it.kind === "crit" ? "#ffd23f" : "#ffffff";
      const text = formatDamage(it.amount);
      ctx.strokeText(text, it.x, y);
      ctx.fillText(text, it.x, y);
      if (it.kind === "crit") {
        ctx.font = "800 11px system-ui, sans-serif";
        ctx.strokeText("CRIT!", it.x, y - base - 2);
        ctx.fillText("CRIT!", it.x, y - base - 2);
      }
    }
    ctx.restore();
  }
}
