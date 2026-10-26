import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PALETTE } from "../src/render/palette.js";

test("PALETTE has the art-spec hexes", () => {
  assert.equal(PALETTE.hero.main, "#7CF5D0");
  assert.equal(PALETTE.danger, "#F4E04D");
  assert.equal(PALETTE.term.panel, "#0E0C26");
  assert.deepEqual(PALETTE.mutant, ["#6F5A86", "#4D3F63", "#5E6B8A", "#CDBFAE", "#B08F8A", "#9C93B5"]);
});

test("draw.js has no hex colour literal at all (every colour comes from PALETTE)", () => {
  const src = readFileSync(new URL("../src/render/draw.js", import.meta.url), "utf8");
  assert.deepEqual(src.match(/#[0-9a-fA-F]{3,8}\b/g), null);
});

test("index.html page colours come from the palette", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes(PALETTE.world.abyss) && html.includes(PALETTE.term.text));
  assert.ok(!html.includes("#0b0d10") && !html.includes("#e6e8eb"));
});

import { parseManifest, slotsFromMarkers, getSheet, drawSprite } from "../src/render/assets.js";
import { frameAt } from "../src/render/anim.js";

test("parseManifest keeps valid entries and drops broken ones", () => {
  const good = { file: "hero/hero_s0_walk.png", frameW: 64, frameH: 64, frames: 6, fps: 12, loop: true, anchor: [32, 60] };
  const m = parseManifest({ sheets: [good, { file: "x.png", frameW: 8, frameH: 8 }, { frameW: 8, frameH: 8, frames: 1 }, null, 7] });
  assert.deepEqual([...m.keys()], ["hero/hero_s0_walk"]);
  assert.equal(m.get("hero/hero_s0_walk").frames, 6);
  assert.deepEqual(m.get("hero/hero_s0_walk").anchor, [32, 60]);
  assert.equal(parseManifest([good]).size, 1);
});

test("parseManifest defaults animated sheets to 8 fps when fps is missing or invalid", () => {
  const entries = [
    { file: "missing.png", frameW: 8, frameH: 8, frames: 4 },
    { file: "invalid.png", frameW: 8, frameH: 8, frames: 4, fps: 0 },
  ];
  const manifest = parseManifest(entries);
  for (const name of ["missing", "invalid"]) {
    const sheet = manifest.get(name);
    assert.equal(sheet.fps, 8);
    assert.equal(frameAt(sheet, 0.25), 2);
  }
});

test("parseManifest defaults static sheets to 1 fps and retains valid explicit fps", () => {
  const manifest = parseManifest([
    { file: "static.png", frameW: 8, frameH: 8, frames: 1 },
    { file: "explicit.png", frameW: 8, frameH: 8, frames: 4, fps: 12 },
  ]);
  assert.equal(manifest.get("static").fps, 1);
  assert.equal(manifest.get("explicit").fps, 12);
  assert.equal(frameAt(manifest.get("explicit"), 0.25), 3);
});

test("parseManifest survives null, a string and an empty object", () => {
  for (const bad of [null, undefined, "nope", {}, 42, [null]]) assert.equal(parseManifest(bad).size, 0);
});

test("slotsFromMarkers finds each key-colour pixel per frame", () => {
  const w = 16, px = new Uint8ClampedArray(w * 8 * 4);
  const put = (x, y, r, g, b) => px.set([r, g, b, 255], (y * w + x) * 4);
  put(3, 1, 255, 0, 0);
  put(12, 5, 0, 0, 255);
  assert.deepEqual(slotsFromMarkers(px, w, 8, 8, 2), [{ helmet: [3, 1] }, { armR: [4, 5] }]);
});

test("frameAt loops and clamps", () => {
  assert.equal(frameAt({ fps: 10, frames: 4, loop: true }, 0.45), 0);
  assert.equal(frameAt({ fps: 10, frames: 4, loop: false }, 0.45), 3);
});

test("getSheet is null before loading and drawSprite returns false", () => {
  assert.equal(getSheet("hero/hero_s0_walk"), null);
  assert.equal(drawSprite({}, "hero/hero_s0_walk", 0, 0, 0), false);
});

test("parseManifest accepts the {version, sprites} object map and ignores unknown keys", () => {
  const e = { file: "hero/hero_s0_idle.png", name: "Hero Diver", frameW: 64, frameH: 64, frames: 1, fps: 6, loop: true, anchor: [32, 60], slots: [{ helmet: [32, 16] }] };
  const m = parseManifest({ version: 1, extra: true, sprites: { "hero/hero_s0_idle.png": e, "bad.png": { file: "bad.png" } } });
  assert.deepEqual([...m.keys()], ["hero/hero_s0_idle"]);
  assert.deepEqual(m.get("hero/hero_s0_idle").slots, [{ helmet: [32, 16] }]);
  assert.equal(m.get("hero/hero_s0_idle").name, undefined);
});

test("parseManifest reads the real assets/manifest.json", () => {
  const m = parseManifest(JSON.parse(readFileSync(new URL("../assets/manifest.json", import.meta.url), "utf8")));
  assert.ok(m.size > 0 && m.has("hero/hero_s0_idle"));
});

import { AUGMENT_SLOTS, SLOT_ORDER, mutationStage, heroLayers, pieceAnchor } from "../src/render/hero.js";
import { heroAnim } from "../src/render/anim.js";
import { AUGMENTS } from "../src/augments.js";

test("AUGMENT_SLOTS covers every augment", () => {
  assert.deepEqual(Object.keys(AUGMENT_SLOTS).sort(), AUGMENTS.map((a) => a.id).sort());
  const slots = new Set(["helmet", "armL", "armR", "back", "legs", "aura"]);
  for (const s of Object.values(AUGMENT_SLOTS)) assert.ok(slots.has(s), s);
});

test("mutationStage thresholds", () => {
  assert.deepEqual([0, 2, 3, 4, 5, 7, 8, 30].map(mutationStage), [0, 0, 1, 1, 2, 2, 3, 3]);
});

test("heroLayers caps at 2 pieces per slot by rarity, level, recency", () => {
  // armR: twitch-finger (common), fang-multiplier (common), daisy-zapper (common), prism-splitter (rare), bullet-hose-gland (prismatic)
  const pieces = (m) => heroLayers(m).filter((l) => l.kind === "piece" && l.slot === "armR").map((l) => l.name);
  const a = new Map([["twitch-finger", 3], ["fang-multiplier", 1], ["daisy-zapper", 1], ["prism-splitter", 1]]);
  assert.deepEqual(pieces(a).sort(), ["hero/piece_prism-splitter", "hero/piece_twitch-finger"]); // rare, then highest level
  const b = new Map([["twitch-finger", 1], ["fang-multiplier", 1], ["daisy-zapper", 1]]);
  assert.deepEqual(pieces(b).sort(), ["hero/piece_daisy-zapper", "hero/piece_fang-multiplier"]); // equal: the two most recent
  const c = new Map([["prism-splitter", 3], ["twitch-finger", 1], ["bullet-hose-gland", 1]]);
  assert.deepEqual(pieces(c).sort(), ["hero/piece_bullet-hose-gland", "hero/piece_prism-splitter"]);
});

test("heroLayers ignores unknown ids and orders by SLOT_ORDER", () => {
  const owned = new Map([["not-an-augment", 1], ["eagle-eyeballs", 1], ["rage-juice", 1], ["jet-heels", 1], ["twitch-finger", 1], ["spare-guts", 1], ["desperado-dose", 1]]);
  const layers = heroLayers(owned, "walk");
  assert.ok(!layers.some((l) => l.name.includes("not-an-augment")));
  assert.deepEqual(layers.find((l) => l.kind === "base"), { kind: "base", name: "hero/hero_s0_walk", slot: "base", level: 1 });
  const idx = layers.map((l) => SLOT_ORDER.indexOf(l.slot));
  assert.ok(idx.every((v, i) => v >= 0 && (i === 0 || v >= idx[i - 1])));
  assert.equal(layers.filter((l) => l.name.startsWith("hero/stage1_")).length, 6); // 6 augments held: stage 2 -> stage1 + stage2 on all 6 slots
  assert.equal(layers.filter((l) => l.kind === "stage").length, 12);
  assert.equal(heroLayers(new Map()).length, 1);
});

test("heroAnim priorities", () => {
  const w = { dashLeft: 0, player: { hp: 5, hurtT: Infinity, moving: false } };
  assert.equal(heroAnim(w).name, "idle");
  w.player.moving = true; assert.equal(heroAnim(w).name, "walk");
  w.dashLeft = 0.1; assert.equal(heroAnim(w).name, "dash");
  w.player.hurtT = 0.1; assert.equal(heroAnim(w).name, "hit");
  w.player.hp = 0; assert.equal(heroAnim(w).name, "death");
  w.player.hurtT = 0.2; w.player.hp = 5; assert.equal(heroAnim(w).name, "dash");
});

test("AUGMENT_SLOTS pins art-spec 4.3 values", () => {
  const want = { "rage-juice": "back", "eagle-eyeballs": "helmet", "jet-heels": "legs", "desperado-dose": "armL", "spare-guts": "aura", "immortal-meat-pact": "armL", "shadow-legion": "aura", "twitch-finger": "armR" };
  for (const [id, slot] of Object.entries(want)) assert.equal(AUGMENT_SLOTS[id], slot, id);
});

test("pieceAnchor uses the manifest slot, else a default, and mirrors when flipped", () => {
  const base = { frameW: 64, frameH: 64, frames: 2, anchor: [32, 60], slots: [{ helmet: [40, 16] }, {}] };
  assert.deepEqual(pieceAnchor(base, 0, "helmet"), [4, -22]);
  assert.deepEqual(pieceAnchor(base, 0, "helmet", true), [-4, -22]);
  assert.deepEqual(pieceAnchor(base, 1, "helmet"), [0, (0.12 * 64 - 60) / 2]); // frame without that slot
  assert.deepEqual(pieceAnchor({ ...base, slots: undefined }, 0, "armR"), [8, -14]);
  assert.deepEqual(pieceAnchor({ ...base, slots: undefined }, 0, "armR", true), [-8, -14]);
});

import { enemyAnim } from "../src/render/anim.js";
test("enemyAnim picks flinch > lunger mode > move > idle", () => {
  const w = { t: 1 }, e = { x: 10, y: 10, mode: "chase", stunT: 0 };
  assert.equal(enemyAnim(e, w).name, "idle");
  e.x = 5; w.t = 1.1;
  let a = enemyAnim(e, w); assert.equal(a.name, "move"); assert.equal(a.flip, true);
  w.t = 1.2; a = enemyAnim(e, w); assert.equal(a.name, "idle"); assert.equal(a.flip, true); // standing keeps facing
  e.x = 9; e.mode = "windup"; assert.equal(enemyAnim(e, w).name, "windup");
  e.mode = "lunge"; assert.equal(enemyAnim(e, w).name, "lunge");
  e.mode = "recover"; assert.equal(enemyAnim(e, w).name, "recover");
  e.x = 12; e.stunT = 0.1; a = enemyAnim(e, w); assert.equal(a.name, "flinch"); assert.equal(a.flip, false);
  delete e.stunT; e.mode = undefined; w.t = 2; assert.equal(enemyAnim(e, w).name, "idle");
  w.t = 3; e.x = 20; assert.equal(enemyAnim(e, w).name, "move"); w.t = 3.5; e.x = 21; assert.equal(enemyAnim(e, w).t, 0.5);
});

import { mulberry } from "../src/rng.js";
import { freezeAfter, shakeFor, shakeOffset } from "../src/render/feel.js";

test("freezeAfter: 0.033 normal, 0.08 elite, capped at 0.1, rate-limited", () => {
  const s0 = { until: 0, lastAt: -1 };
  const n = freezeAfter(s0, [{ elite: false }], 10);
  assert.ok(Math.abs(n.until - 10.033) < 1e-9 && n.lastAt === 10);
  assert.ok(Math.abs(freezeAfter(s0, [{ elite: false }, { elite: true }], 10).until - 10.08) < 1e-9);
  assert.equal(freezeAfter(s0, [], 10), s0);
  assert.equal(freezeAfter(n, [{ elite: true }], 10.1), n); // within 0.12 s
  assert.equal(freezeAfter({ until: 10.2, lastAt: 10 }, [{ elite: true }], 10.15).until, 10.15 + 0.08);
  assert.equal(freezeAfter({ until: 20.09, lastAt: 19.8 }, [{ elite: true }], 20).until, 20.09);
  assert.equal(freezeAfter({ until: 20.2, lastAt: 19.8 }, [{ elite: true }], 20).until, 20.1);
});

test("shake only for elite kills or 5+ kills in a frame", () => {
  const k = (elite = false) => ({ elite });
  assert.equal(shakeFor([]), null);
  assert.equal(shakeFor([k(), k(), k(), k()]), null);
  assert.deepEqual(shakeFor([k(true)]), { amp: 4, dur: 0.25 });
  assert.deepEqual(shakeFor([k(), k(), k(), k(), k()]), { amp: 4, dur: 0.25 });
});

test("shakeOffset: within amplitude, decays to null, deterministic per seed", () => {
  const sh = { amp: 4, dur: 0.25, at: 1 };
  const seq = (seed) => { const r = mulberry(seed); return [1, 1.05, 1.1, 1.2].map((t) => shakeOffset(sh, t, r)); };
  for (const o of seq(7)) assert.ok(Math.abs(o.x) <= 4 && Math.abs(o.y) <= 4);
  assert.deepEqual(seq(7), seq(7));
  assert.equal(shakeOffset(sh, 1.25, mulberry(1)), null);
  assert.equal(shakeOffset(sh, 2, mulberry(1)), null);
});

test("settleOrTimeout resolves on settle, on reject, or at the timeout", async () => {
  const { settleOrTimeout } = await import("../src/render/assets.js");
  const t0 = Date.now();
  await settleOrTimeout(Promise.resolve(), 1000);
  await settleOrTimeout(Promise.reject(new Error("x")), 1000);
  assert.ok(Date.now() - t0 < 500, "settled promises resolve immediately");
  const t1 = Date.now();
  await settleOrTimeout(new Promise(() => {}), 40);
  assert.ok(Date.now() - t1 >= 30, "a pending promise resolves at the timeout");
});
