// Design 2026-11-09 (docs/2026-11-09-daily-roguelite-quality-design.md): S1 layer colours, S2 gun lines on stat cards,
// S3 element hit signatures, S4 the floor card names the floor's event.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LAYERS, counterElement } from "../src/elements.js";
import { ELEMENT_COLOUR } from "../src/render/palette.js";
import { LAYER_COLOURS, cueText } from "../src/render/draw.js";
import { gunLines, statLines } from "../src/ui/augment-copy.js";
import { createFx, fxEvents } from "../src/render/fx.js";
import { createWorld, startTier, FLOOR_CARD_SECONDS } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { CHALLENGE_DEFS } from "../src/challenges.js";
import { skipCue } from "./skip-cue.js";

test("S1: every boss layer wears the colour of the element that breaks it", () => {
  assert.deepEqual(Object.fromEntries(Object.values(LAYERS).map((l) => [l, counterElement(l)])),
    { flesh: "plasma", plating: "radiation", barrier: "nanites", swarm: "gravity" });
  for (const layer of Object.values(LAYERS)) assert.equal(LAYER_COLOURS[layer], ELEMENT_COLOUR[counterElement(layer)], layer);
});

test("S2: a damage item reads in today's gun's damage per shot, per pellet on the shotgun", () => {
  assert.deepEqual(gunLines("wrecking-skull", 1, "sniper"), ["Sniper: 46 → 69 dmg/shot"]); // retired stat cards: Rage Juice is a rage card now (item pass I2b)
  assert.match(gunLines("wrecking-skull", 1, "shotgun")[0], /^Shotgun: 9\.5 → 14\.3 dmg\/pellet$/);
});

test("S2: fire rate reads as seconds per shot on a slow gun and shots per second on a fast one", () => {
  assert.deepEqual(gunLines("bullet-hose-gland", 1, "sniper"), ["Sniper: 1 shot/1.18s → 0.84s"]);
  assert.deepEqual(gunLines("bullet-hose-gland", 1, "rifle"), ["Rifle: 5.5 → 7.7 shots/s"]);
});

test("S2: every gun line fits the dispensary card's 36 characters", () => {
  for (const gun of ["pistol", "rifle", "shotgun", "sniper"]) for (const id of ["rage-juice", "overcharged-spleen", "bullet-hose-gland", "crit-cathedral", "wrecking-skull", "lucky-tooth"])
    for (const line of gunLines(id, 3, gun)) assert.ok(line.length <= 36, line);
});

test("S2: the gun line counts what is already owned and leads the stat block; non-stat items get none", () => {
  const owned = new Map([["overcharged-spleen", 1]]); // +30%
  assert.deepEqual(gunLines("wrecking-skull", 1, "sniper", owned), ["Sniper: 59.8 → 82.8 dmg/shot"]);
  assert.deepEqual(gunLines("needle-nose", 1, "sniper"), ["Sniper: beam, x1.6 dmg, 280 long"]);
  assert.deepEqual(gunLines("needle-nose", 1, "shotgun"), ["Shotgun: 6 lasers, x0.5 dmg, 200 long"]);
  assert.deepEqual(gunLines("rage-juice", 1, "sniper"), [], "a rage card has no standing stat");
  assert.equal(statLines("wrecking-skull", 1, { gun: "sniper" })[0], "Sniper: 46 → 69 dmg/shot");
  assert.deepEqual(statLines("lucky-tooth", 1), []); // no gun: unchanged (a kinetic stat card has no other lines)
});

test("S3: an element hit throws its signature once per foe per gap; kinetic and reduced effects throw none", () => {
  const day = buildDay("2026-10-24"), w = skipCue(createWorld(day, new Map(), rngFor(day.seedKey, "run")));
  const fx = createFx(1), hit = (element, targetId = 7) => ({ targetId, amount: 5, x: 100, y: 100, element });
  const parts = () => fx.parts.length + fx.arcs.length;
  w.events.damage = [hit("kinetic")]; fxEvents(fx, w);
  const base = parts();
  w.events.damage = [hit("plasma")]; fxEvents(fx, w);
  assert.ok(parts() > base, "plasma embers");
  const after = parts();
  w.events.damage = [hit("cryo")]; fxEvents(fx, w);
  assert.equal(parts(), after, "same foe inside the gap: nothing new");
  w.events.damage = [hit("nanites", 8)]; fxEvents(fx, w);
  assert.ok(parts() > after, "another foe: its own signature");
  const low = createFx(1); low.low = true;
  w.events.damage = [hit("gravity", 9)]; fxEvents(low, w);
  assert.equal(low.parts.length + low.arcs.length, 0);
});

test("S4: the floor card names the floor's event; floors without one name none", () => {
  const day = buildDay("2026-10-24"), w = skipCue(createWorld(day, new Map(), rngFor(day.seedKey, "run")));
  startTier(w, 3);
  w.state = "cue"; w.cue = { kind: "floor", total: FLOOR_CARD_SECONDS, left: FLOOR_CARD_SECONDS };
  const type = w.challenges[2][0].type, text = cueText(w);
  assert.equal(text.event, CHALLENGE_DEFS[type].label);
  assert.equal(text.eventType, type);
  startTier(w, 1);
  w.state = "cue"; w.cue = { kind: "floor", total: FLOOR_CARD_SECONDS, left: FLOOR_CARD_SECONDS };
  assert.equal(cueText(w).event, undefined);
});

// --- S6: element statuses ---
import { applyDamage, ELEMENT_STATUS } from "../src/combat.js";
const markWorld = (enemies) => {
  const day = buildDay("2026-10-24"), w = skipCue(createWorld(day, new Map(), rngFor(day.seedKey, "run")));
  w.enemies = enemies; w.events.damage.length = 0;
  return w;
};
const foe = (id, x, y = 0) => ({ id, x, y, hp: 1000, maxHp: 1000, radius: 8, status: {} });

test("S6: each element's hit leaves its mark; kinetic, ticks and the arc itself leave none", () => {
  let a = foe(1, 0), w = markWorld([a]);
  applyDamage(w, a, 10, { source: "hit", element: "plasma" });
  assert.equal(a.status.burn.dps, 10 * ELEMENT_STATUS.plasma.share);
  a = foe(1, 0); w = markWorld([a]);
  applyDamage(w, a, 10, { source: "augment", element: "cryo" });
  assert.equal(a.status.slow.pct, ELEMENT_STATUS.cryo.pct);
  a = foe(1, 0); w = markWorld([a]);
  applyDamage(w, a, 10, { source: "hit", element: "radiation" });
  assert.equal(a.meters.toxin.v, ELEMENT_STATUS.radiation.amount);
  a = foe(1, 0); const b = foe(2, 40), c = foe(3, 60); w = markWorld([a, b, c]);
  applyDamage(w, a, 10, { source: "hit", element: "nanites" });
  const arcs = w.events.damage.filter((e) => e.mark);
  assert.deepEqual(arcs.map((e) => [e.targetId, e.amount]), [[2, 10 * ELEMENT_STATUS.nanites.share]], "one arc, to the nearest, never chaining on");
  a = foe(1, 0); const g = foe(2, 40); w = markWorld([a, g]);
  applyDamage(w, a, 10, { source: "hit", element: "gravity" });
  assert.equal(g.x, 40 - ELEMENT_STATUS.gravity.pull);
  for (const meta of [{ source: "hit", element: "kinetic" }, { source: "hit", element: "plasma", tick: true }, { source: "reaction", element: "plasma" }]) {
    a = foe(1, 0); w = markWorld([a]);
    applyDamage(w, a, 10, meta);
    assert.equal(a.status.burn, undefined, JSON.stringify(meta));
  }
});

// --- DoT you can see (Mathew 2026-11-09) ---
import { drawStatusMarks } from "../src/render/draw.js";
import { PALETTE } from "../src/render/palette.js";
const fillRecorder = () => {
  const fills = [];
  const ctx = new Proxy({ fills }, { get: (o, k) => (k in o ? o[k] : k === "fill" ? () => fills.push(ctx.fillStyle) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return ctx;
};
test("a burning, poisoned or slowed foe wears flames, green bubbles or frost; a clean foe wears nothing", () => {
  const marks = (status) => { const ctx = fillRecorder(); drawStatusMarks(ctx, { t: 1 }, { id: 3, x: 50, y: 50, radius: 8, status }, 8); return ctx.fills; };
  assert.deepEqual(marks({}), []);
  assert.ok(marks({ burn: { dps: 2, life: 1 } }).includes(PALETTE.element.plasma));
  assert.ok(marks({ toxin: { dps: 2, life: 1 } }).includes(PALETTE.status.toxin));
  assert.ok(marks({ slow: { pct: 0.2, life: 1 } }).includes(PALETTE.element.cryo));
  const all = marks({ burn: { dps: 2, life: 1 }, toxin: { dps: 2, life: 1 }, slow: { pct: 0.2, life: 1 } });
  for (const c of [PALETTE.element.plasma, PALETTE.status.toxin, PALETTE.element.cryo]) assert.ok(all.includes(c), "every status shows at once");
});
