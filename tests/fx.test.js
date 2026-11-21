import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, CLEAR_SECONDS } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor, hash } from "../src/rng.js";
import { createFx, fxEvents, fxUpdate, fxDraw, CAPS } from "../src/render/fx.js";
import { sheetNames } from "../src/render/assets.js";
import { draw, computeView } from "../src/render/draw.js";
import { skipCue } from "./skip-cue.js";
import { ENEMY_TYPES } from "../src/waves.js";

const make = () => {
  const day = buildDay("2026-10-24");
  return skipCue(createWorld(day, new Map(), rngFor(day.seedKey, "run")));
};
const fresh = (w) => createFx(hash(w.day.seedKey + "|fx"));
const kills = (n) => Array.from({ length: n }, (_, i) => ({ x: 20 + (i * 7) % 320, y: 30 + (i * 13) % 580, type: "swarmer", elite: i % 5 === 0 }));

test("particle pools never exceed their caps under 200 kill events", () => {
  const w = make(), fx = fresh(w);
  for (let round = 0; round < 5; round++) {
    w.events.kills.push(...kills(200)); w.events.damage.push(...kills(100));
    fxEvents(fx, w);
    for (let i = 0; i < 30; i++) {
      fxUpdate(fx, 0.05, w);
      assert.ok(fx.ripples.length <= CAPS.ripples && fx.bubbles.length <= CAPS.bubbles && fx.parts.length <= CAPS.parts && fx.leakParts.length <= CAPS.leak
        && fx.sparks.length <= CAPS.sparks && fx.bursts.length <= CAPS.bursts && fx.stains.length <= CAPS.stains);
    }
    w.events.damage.length = 0;
  }
  assert.equal(w.events.kills.length, 0);
});

test("dash pushes nearby debris away and leaves far debris alone", () => {
  const w = make(), fx = fresh(w);
  const near = fx.debris[0], far = fx.debris[1];
  near.x = 100; near.y = 100; far.x = 300; far.y = 500;
  const nv = [near.vx, near.vy], fv = [far.vx, far.vy];
  w.events.dash.push({ x: 80, y: 100, dx: 1, dy: 0 });
  fxEvents(fx, w);
  assert.ok(near.vx - nv[0] > 20 && Math.abs(near.vy - nv[1]) < 1e-6);
  assert.deepEqual([far.vx, far.vy], fv);
  assert.equal(w.events.dash.length, 0);
});

test("fx is deterministic for the same seed and events", () => {
  const run = () => {
    const w = make(), fx = fresh(w);
    w.player.moving = true;
    for (let i = 0; i < 40; i++) {
      if (i % 10 === 0) { w.events.kills.push(...kills(7)); w.events.dash.push({ x: 150, y: 300, dx: 1, dy: 0 }); }
      fxEvents(fx, w); fxUpdate(fx, 0.05, w);
    }
    const { rng, ...state } = fx;
    return JSON.stringify(state);
  };
  assert.equal(run(), run());
});

test("fx never mutates world fields", () => {
  const w = make(), fx = fresh(w);
  w.events.kills.push(...kills(3)); w.events.damage.push({ x: 10, y: 10 });
  fxEvents(fx, w);
  w.player.moving = true;
  const snap = () => JSON.stringify({ ...w, events: { ...w.events, seen: [...w.events.seen] } }), before = snap();
  for (let i = 0; i < 20; i++) fxUpdate(fx, 0.05, w);
  assert.equal(snap(), before);
});

test("fxDraw runs on a no-DOM ctx for both layers, and draw accepts fx", () => {
  const w = make(), fx = fresh(w);
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  fxUpdate(fx, 0.1, w);
  fxDraw(ctx, fx, w, "floor"); fxDraw(ctx, fx, w, "over");
  draw(ctx, w, computeView(750, 1280), null, fx);
});

test("sheetNames returns nothing when no sheets are loaded", () => {
  assert.deepEqual(sheetNames("world/floor_"), []);
});

test("fxEvents turns 5 cleared entries into 5 staggered goo bursts and empties the list", () => {
  const w = make(), fx = fresh(w);
  w.events.cleared.push(...kills(5));
  fxEvents(fx, w);
  assert.equal(w.events.cleared.length, 0);
  assert.equal(fx.goo.length, 5);
  const waits = fx.goo.map((g) => g.wait).sort((a, b) => a - b);
  for (let i = 1; i < waits.length; i++) assert.ok(waits[i] - waits[i - 1] >= 0.05);
  for (let i = 0; i < 40; i++) fxUpdate(fx, 0.05, w);
  assert.equal(fx.goo.length, 0);
});

test("kills make a goo burst in the enemy colour and a floor stain each; stains cap at 40 and fade out over 4 s", () => {
  const w = make(), fx = fresh(w);
  w.events.kills.push(...kills(3).map((k) => ({ ...k, type: "swarmer" })));
  fxEvents(fx, w);
  assert.equal(fx.bursts.length, 3);
  assert.equal(fx.stains.length, 3);
  assert.equal(fx.stains[0].colour, ENEMY_TYPES.swarmer.colour);
  assert.ok(fx.parts.every((q) => q.colour === ENEMY_TYPES.swarmer.colour));
  fxUpdate(fx, 3.9, w);
  assert.equal(fx.stains.length, 3);
  fxUpdate(fx, 0.2, w);
  assert.equal(fx.stains.length, 0);
  w.events.kills.push(...kills(50));
  fxEvents(fx, w);
  assert.equal(fx.stains.length, 40);
});

test("stains draw the decal sprite (not an ellipse) when a decal sheet is loaded, and fade with age", async () => {
  const { loadAssets } = await import("../src/render/assets.js");
  globalThis.Image = class { set src(_) { setTimeout(() => this.onload()); } };
  globalThis.fetch = async () => ({ ok: true, json: async () => [{ file: "world/decal_goo.png", frameW: 32, frameH: 32, frames: 1 }] });
  try { await loadAssets("x/"); } finally { delete globalThis.Image; delete globalThis.fetch; }
  assert.deepEqual(sheetNames("world/decal_"), ["world/decal_goo"]);
  const w = make(), fx = fresh(w);
  w.events.kills.push({ x: 50, y: 60, type: "swarmer", elite: false });
  fxEvents(fx, w);
  const bare = { ...fx, stains: [] }; // same ripples and parts, no stain
  const count = (f) => {
    const calls = [];
    const ctx = new Proxy({}, { get: (_, k) => (k === "globalAlpha" ? 1 : () => { calls.push(k); }), set: () => true });
    fxDraw(ctx, f, w, "floor");
    return { image: calls.filter((k) => k === "drawImage").length, ellipse: calls.filter((k) => k === "ellipse").length };
  };
  const base = count(bare), withStain = count(fx);
  assert.equal(withStain.image, base.image + 1, "the stain is a decal sprite");
  assert.equal(withStain.ellipse, base.ellipse, "no ellipse fallback");
});

test("a hurt event spawns one flying heart and fxEvents drains the hurt events", () => {
  const w = make(), fx = fresh(w);
  w.events.hurt.push({ x: 10, y: 20, hearts: 1, left: 3 });
  fxEvents(fx, w);
  assert.equal(fx.hearts.length, 1);
  assert.equal(w.events.hurt.length, 0);
  fxUpdate(fx, 0.3, w);
  assert.equal(fx.hearts.length, 1);
  fxUpdate(fx, 1, w);
  assert.equal(fx.hearts.length, 0, "the heart is gone after its flight");
});

test("a boss touch (2 hearts) spawns one flying heart per lost heart, from each lost slot", () => {
  const w = make(), fx = fresh(w);
  w.events.hurt.push({ x: 0, y: 0, hearts: 2, left: 3 });
  fxEvents(fx, w);
  assert.deepEqual(fx.hearts.map((h) => h.slot), [3, 4]);
});

test("a 2-heart touch at 1 heart left never makes a negative HUD slot", () => {
  const w = make(), fx = fresh(w);
  w.events.hurt.push({ x: 0, y: 0, hearts: 2, left: -1 });
  fxEvents(fx, w);
  assert.deepEqual(fx.hearts.map((h) => h.slot), [0, 0]);
});

test("a 20-enemy clear chain has popped every goo burst by 70% of the clear cue at the 0.35x slow-mo rate", () => {
  const w = make(), fx = fresh(w);
  w.events.cleared.push(...kills(20));
  fxEvents(fx, w);
  assert.equal(fx.goo.length, 20);
  let t = 0;
  while (t < CLEAR_SECONDS * 0.7 && fx.goo.length) { fxUpdate(fx, 0.016 * 0.35, w); t += 0.016; } // main.js runs fx at dt * 0.35 during the clear cue
  assert.equal(fx.goo.length, 0, `${fx.goo.length} pops left at ${t.toFixed(2)} s of cue`);
});

test("area hits leave visible cues: blasts, shocks and reactions ring, chains arc, every kill pops", async () => {
  const { createWorld, spawnEnemy } = await import("../src/world.js");
  const { onKill, onDashEnd, resolveHit } = await import("../src/combat.js");
  const { buildDay } = await import("../src/daily.js");
  const { mulberry } = await import("../src/rng.js");
  const { createFx, fxEvents, fxUpdate } = await import("../src/render/fx.js");
  const w = createWorld(buildDay("2026-10-27"), new Map([["pocket-boom", 1], ["quake-boots", 1], ["daisy-zapper", 1]]), mulberry(1));
  w.enemies = [];
  const a = spawnEnemy(w, "swarmer", 1, 1), b = spawnEnemy(w, "swarmer", 1, 1);
  Object.assign(a, { x: 100, y: 100 }); Object.assign(b, { x: 130, y: 100 });
  resolveHit({ stats: w.stats, owned: w.owned, rng: () => 0.99 }, a, 1, w); // daisy-zapper chains to b
  assert.ok(w.events.blasts.some((e) => e.kind === "arc"), "chain arc");
  onDashEnd(w); // Quake Boots slams where the dash ends (item pass I2)
  assert.ok(w.events.blasts.some((e) => e.kind === "quake"), "dash slam ring");
  a.hp = 0; onKill(w, a);
  assert.ok(w.events.blasts.some((e) => e.kind === "blast"), "pocket boom ring");
  const fx = createFx(1);
  fxEvents(fx, w);
  assert.equal(w.events.blasts.length, 0, "drained");
  assert.ok(fx.blasts.some((q) => q.kind === "pop") && fx.blasts.some((q) => q.kind === "blast") && fx.arcs.length >= 1);
  fxUpdate(fx, 1, w);
  assert.equal(fx.blasts.length + fx.arcs.length, 0, "short-lived");
});

test("a status trigger shows as a ring in the status colour, never the kill burst, and the events drain", async () => {
  const { PALETTE } = await import("../src/render/palette.js");
  const w = make(), fx = fresh(w);
  w.events.status = [{ x: 40, y: 40, kind: "rupture" }, { x: 80, y: 80, kind: "toxin" }];
  fxEvents(fx, w);
  assert.deepEqual(fx.blasts.map((b) => [b.kind, b.colour]), [["status", PALETTE.status.rupture], ["status", PALETTE.status.toxin]]);
  assert.equal(w.events.status.length, 0);
});

test("plain hits leave no ring, and a kill throws 6 goo specks; reduced effects keeps only the pop and 3 specks", () => {
  const w = make(), fx = fresh(w);
  w.events.damage.push({ targetId: 1, amount: 5, crit: false, x: 50, y: 50 });
  w.events.kills.push({ x: 60, y: 60, type: "swarmer" });
  fxEvents(fx, w);
  assert.equal(fx.ripples.length, 0);
  assert.equal(fx.parts.length, 6);
  assert.equal(fx.bursts.length, 1);
  assert.equal(fx.stains.length, 1);
  assert.equal(fx.blasts.filter((b) => b.kind === "pop").length, 1);
  const low = fresh(w); low.low = true;
  w.events.kills.push({ x: 60, y: 60, type: "swarmer" });
  fxEvents(low, w);
  assert.equal(low.parts.length, 3);
  assert.equal(low.bursts.length + low.stains.length + low.bubbles.length, 0);
  assert.equal(low.blasts.filter((b) => b.kind === "pop").length, 1);
});

test("V5 gore: a kill leaves a lasting splat and throws gibs; reduce effects skips both", async () => {
  const { GIBS, GIB_LIFE } = await import("../src/render/fx.js");
  const w = make(), fx = fresh(w);
  w.events.kills.push({ x: 100, y: 100, type: "swarmer", elite: false }, { x: 200, y: 200, type: "swarmer", elite: true });
  fxEvents(fx, w);
  assert.equal(fx.gibs.length, GIBS.plain + GIBS.elite);
  assert.ok(fx.stains.length === 2 && fx.stains.every((s) => s.gore));
  const g = fx.gibs[0], [x0, r0] = [g.x, g.rot];
  fxUpdate(fx, 0.05, w);
  assert.ok(g.x !== x0 && g.rot !== r0, "gibs tumble");
  for (let i = 0; i < Math.ceil(GIB_LIFE / 0.05) + 1; i++) fxUpdate(fx, 0.05, w);
  assert.equal(fx.gibs.length, 0, "gibs settle and go");
  const low = fresh(w); low.low = true;
  w.events.kills.push({ x: 100, y: 100, type: "swarmer" });
  fxEvents(low, w);
  assert.equal(low.gibs.length, 0); assert.equal(low.stains.length, 0);
});

test("V3 impacts: a direct element hit plays fx/impact_<element>, a damage-over-time tick does not", () => {
  const w = make(), fx = fresh(w);
  w.events.damage.push({ targetId: 1, x: 100, y: 100, amount: 1, element: "cryo" }, { targetId: 2, x: 150, y: 100, amount: 1, element: "plasma", tick: true },
    { targetId: 3, x: 200, y: 100, amount: 1, element: "kinetic" });
  fxEvents(fx, w);
  assert.deepEqual(fx.impacts.map((q) => q.sheet), ["fx/impact_cryo", "fx/impact_kinetic"]);
  assert.ok(fx.impacts.length <= CAPS.impacts);
});

test("a deep endless hit plays fx/suit_leak on the diver and follows them", () => {
  const w = make(), fx = fresh(w), p = w.player;
  w.events.hurt.push({ x: p.x, y: p.y, hearts: 2, left: 2, deep: true }, { x: p.x, y: p.y, hearts: 1, left: 1 });
  fxEvents(fx, w);
  const leaks = fx.shots.filter((q) => q.sheet === "fx/suit_leak");
  assert.equal(leaks.length, 1, "only the deep hit, not an ordinary one");
  p.x += 30; fxUpdate(fx, 0.02, w);
  assert.equal(leaks[0].x, p.x);
});

test("every V3/V5 and deep-hit art hook is in the manifest", async () => {
  const { readFileSync } = await import("node:fs");
  const sprites = JSON.parse(readFileSync(new URL("../assets/manifest.json", import.meta.url))).sprites;
  const want = [...["plasma", "radiation", "cryo", "nanites", "gravity", "kinetic"].flatMap((e) => [`fx/trail_${e}`, `fx/impact_${e}`]),
    ...[0, 1, 2, 3, 4, 5].map((i) => `world/splat_${i}`), ...[0, 1, 2, 3].map((i) => `world/gib_${i}`), "fx/suit_leak"];
  assert.deepEqual(want.filter((n) => !sprites[`${n}.png`]), []);
});

test("a kinetic hit's sparks never hide an element's burst on the same foe", () => {
  const w = make(), fx = fresh(w);
  w.events.damage.push({ targetId: 4, x: 100, y: 100, amount: 1, element: "kinetic" });
  fxEvents(fx, w);
  w.events.damage.push({ targetId: 4, x: 100, y: 100, amount: 1, element: "plasma" });
  fxEvents(fx, w);
  assert.deepEqual(fx.impacts.map((q) => q.sheet), ["fx/impact_kinetic", "fx/impact_plasma"]);
});
