// Tier handover (docs/2026-11-02-flow-and-onboarding-design.md §2, slice T1): cleared enemies pop in turn instead of
// vanishing, an iris closes on the diver before the reel and opens on the next tier. Drawing only: no sim change.
import { test } from "node:test";
import assert from "node:assert/strict";
import { irisFrac, IRIS_SHARE, levelPop, LEVEL_POP_SECONDS, shotPower, SHOT_POWER_MAX, burnAlpha, hasEcho } from "../src/render/draw.js";
import { createFx, fxEvents, fxUpdate, fxDraw, CRIT_SPARKS } from "../src/render/fx.js";
import { PALETTE } from "../src/render/palette.js";
import { drawHero, wallSeconds, PICK_FLASH } from "../src/render/hero.js";
import { createWorld } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor, hash } from "../src/rng.js";
import { ENEMY_TYPES } from "../src/waves.js";

const cue = (kind, total, elapsed) => ({ state: "cue", cue: { kind, total, left: total - elapsed } });

test("the iris stays open through a fight and most of the clear pause, then closes onto the diver", () => {
  assert.equal(irisFrac({ state: "fight", cue: null }), null);
  assert.equal(irisFrac(cue("clear", 1.5, 0.2)), null, "the pops play in the open");
  const late = irisFrac(cue("clear", 1.5, 1.5 * (1 - IRIS_SHARE / 2)));
  assert.ok(late > 0 && late < 1, `half closed: ${late}`);
  assert.equal(irisFrac(cue("clear", 1.5, 1.5)), 0);
  assert.equal(irisFrac({ state: "tierClear", cue: null }), 0, "dark under the reel");
  assert.equal(irisFrac(cue("event", 0.5, 0.1)), null, "an event card never closes it");
});

test("the iris opens from the diver as the next tier's card arrives", () => {
  assert.equal(irisFrac(cue("floor", 2, 0)), 0);
  const mid = irisFrac(cue("floor", 2, 2 * IRIS_SHARE / 2));
  assert.ok(mid > 0 && mid < 1, `half open: ${mid}`);
  assert.equal(irisFrac(cue("floor", 2, 1.5)), null, "fully open for the rest of the countdown");
});

test("a level-up says what it gave, then fades; a fresh run starts quiet", () => {
  const w = { player: { level: 1 } };
  assert.equal(levelPop(w, 0), null, "first sight of a world: no pop");
  w.player.level = 2;
  assert.deepEqual(levelPop(w, 1), { k: 0, text: "+4% DMG" });
  assert.ok(levelPop(w, 1 + LEVEL_POP_SECONDS / 2).k > 0.4);
  assert.equal(levelPop(w, 1 + LEVEL_POP_SECONDS), null, "gone after LEVEL_POP_SECONDS");
  w.player.level = 4;
  assert.equal(levelPop(w, 5).text, "+8% DMG", "two levels at once add up");
});

const make = () => { const day = buildDay("2026-10-24"); return createWorld(day, new Map(), rngFor(day.seedKey, "run")); };
const rec = () => {
  const arcs = [];
  const ctx = new Proxy({ arc(x, y) { arcs.push([x, y]); } }, { get: (t, k) => (k in t ? t[k] : typeof k === "string" && /^[a-z]/.test(k) ? () => {} : undefined), set: (t, k, v) => { t[k] = v; return true; } });
  return { ctx, arcs };
};

test("shot signature: darts grow with the build's damage, from 1x at base to a capped SHOT_POWER_MAX", () => {
  assert.equal(shotPower({ stats: { damage: 10 } }), 1, "base damage, base size");
  assert.equal(shotPower({ stats: { damage: 5 } }), 1, "never smaller than base");
  assert.ok(Math.abs(shotPower({ stats: { damage: 15 } }) - 1.3) < 1e-9, "+50% damage reads as +30% size");
  assert.equal(shotPower({ stats: { damage: 1000 } }), SHOT_POWER_MAX);
});

test("a doubleHit build draws a ghost dart; other builds don't", () => {
  assert.equal(hasEcho(new Map([["echo-of-violence", 1]])), true);
  assert.equal(hasEcho(new Map([["rage-juice", 3], ["daisy-zapper", 1]])), false);
  assert.equal(hasEcho(new Map()), false);
});

test("a burning pack flickers out of step, each between 0.2 and 0.5", () => {
  const a = [0, 1, 2].map((id) => burnAlpha(0.3, id));
  assert.equal(new Set(a.map((x) => x.toFixed(3))).size, 3);
  for (let t = 0; t < 2; t += 0.07) { const x = burnAlpha(t, 4); assert.ok(x >= 0.2 && x <= 0.5); }
});

test("a crit throws gold sparks, a plain hit none, and reduced effects drop them; the damage events stay for the numbers", () => {
  const w = make(), fx = createFx(hash(w.day.seedKey + "|fx"));
  w.events.damage.push({ x: 40, y: 40, amount: 5, crit: false }, { x: 80, y: 80, amount: 9, crit: true });
  fxEvents(fx, w);
  assert.equal(fx.parts.filter((p) => p.colour === PALETTE.crit).length, CRIT_SPARKS);
  assert.equal(w.events.damage.length, 2, "fx only reads them");
  const low = createFx(hash(w.day.seedKey + "|fx")); low.low = true;
  fxEvents(low, w);
  assert.equal(low.parts.filter((p) => p.colour === PALETTE.crit).length, 0);
});

test("the pick flash fades on the wall clock, even while a tier card holds world.t still", () => {
  const w = make(); // a fresh world opens on its tier card: world.state is "cue", world.t does not move
  assert.equal(w.state, "cue");
  const flashes = (at) => {
    w.pickFlashAt = at;
    const arcs = [];
    const ctx = new Proxy({ arc(x, y, r) { arcs.push(r); } }, { get: (t, k) => (k in t ? t[k] : typeof k === "string" && /^[a-z]/.test(k) ? () => {} : undefined), set: (t, k, v) => { t[k] = v; return true; } });
    drawHero(ctx, w);
    return arcs.includes(11);
  };
  assert.ok(flashes(wallSeconds()), "a pick this instant blooms");
  assert.ok(!flashes(wallSeconds() - PICK_FLASH - 0.01), "and is gone PICK_FLASH later, though world.t never moved");
});

test("cleared enemies stay on screen until their own pop, which splashes in their colour", () => {
  const w = make(), fx = createFx(hash(w.day.seedKey + "|fx"));
  w.events.cleared.push({ x: 50, y: 60, type: "lunger" }, { x: 150, y: 160, type: "swarmer" }, { x: 250, y: 260, type: "runner" });
  fxEvents(fx, w);
  const at = (x, y) => { const r = rec(); fxDraw(r.ctx, fx, w, "body"); return r.arcs.some(([ax, ay]) => ax === x && ay === y); };
  assert.ok(at(250, 260), "the last one is still standing at the start");
  fxUpdate(fx, 0.001, w);
  assert.ok(fx.parts.some((p) => p.colour === ENEMY_TYPES.lunger.colour), "the first pop splashes lunger colour");
  for (let i = 0; i < 40; i++) fxUpdate(fx, 0.05, w);
  assert.ok(!at(250, 260), "and gone after its pop");
});
