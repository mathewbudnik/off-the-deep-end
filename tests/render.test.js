import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PALETTE } from "../src/render/palette.js";
import { skipCue } from "./skip-cue.js";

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

test("draw.js has no rgba literal (shade comes from PALETTE.shade)", () => {
  const src = readFileSync(new URL("../src/render/draw.js", import.meta.url), "utf8");
  assert.equal(/rgba?\(/.test(src), false);
  assert.ok(PALETTE.shade);
});

test("index.html page colours come from the palette", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes(PALETTE.world.abyss) && html.includes(PALETTE.term.text));
  assert.ok(!html.includes("#0b0d10") && !html.includes("#e6e8eb"));
});

import { parseManifest, slotsFromMarkers, getSheet, drawSprite, loadAssets } from "../src/render/assets.js";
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

import { AUGMENT_SLOTS, SLOT_ORDER, mutationStage, heroLayers, pieceAnchor, drawHero, sniperBeat } from "../src/render/hero.js";
import { WEAPONS as GUNS } from "../src/shots.js";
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
  // armR: boing-bullets, daisy-zapper (common); prism-splitter, frostbite-fang, pilot-light (rare); bullet-hose-gland (prismatic)
  const pieces = (m) => heroLayers(m).filter((l) => l.kind === "piece" && l.slot === "armR").map((l) => l.name);
  const a = new Map([["boing-bullets", 3], ["daisy-zapper", 1], ["prism-splitter", 1]]);
  assert.deepEqual(pieces(a).sort(), ["hero/piece_boing-bullets", "hero/piece_prism-splitter"]); // rare, then highest level
  const b = new Map([["frostbite-fang", 1], ["pilot-light", 1], ["prism-splitter", 1]]);
  assert.deepEqual(pieces(b).sort(), ["hero/piece_pilot-light", "hero/piece_prism-splitter"]); // equal: the two most recent
  const c = new Map([["prism-splitter", 3], ["boing-bullets", 1], ["bullet-hose-gland", 1]]);
  assert.deepEqual(pieces(c).sort(), ["hero/piece_bullet-hose-gland", "hero/piece_prism-splitter"]);
});

test("heroLayers ignores unknown ids and orders by SLOT_ORDER", () => {
  const owned = new Map([["not-an-augment", 1], ["needle-nose", 1], ["rage-juice", 1], ["fizzy-legs", 1], ["boing-bullets", 1], ["bloodlust-meter", 1], ["desperado-dose", 1]]);
  const layers = heroLayers(owned, "walk");
  assert.ok(!layers.some((l) => l.name.includes("not-an-augment")));
  assert.deepEqual(layers.find((l) => l.kind === "base"), { kind: "base", name: "hero/hero_s0_walk", slot: "base", level: 1 });
  const idx = layers.map((l) => SLOT_ORDER.indexOf(l.slot));
  assert.ok(idx.every((v, i) => v >= 0 && (i === 0 || v >= idx[i - 1])));
  assert.equal(layers.filter((l) => l.name.startsWith("hero/stage1_")).length, 6); // 6 augments held: stage 2 -> stage1 + stage2 on all 6 slots
  assert.equal(layers.filter((l) => l.kind === "stage").length, 12);
  assert.equal(heroLayers(new Map()).length, 1);
});

test("heroLayers keeps a level-one rare ahead of two higher-level commons", () => {
  const owned = new Map([["prism-splitter", 1], ["boing-bullets", 3], ["daisy-zapper", 2]]);
  assert.deepEqual(heroLayers(owned).filter((l) => l.kind === "piece").map((l) => l.name),
    ["hero/piece_prism-splitter", "hero/piece_boing-bullets"]);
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
  const want = { "rage-juice": "back", "needle-nose": "helmet", "fizzy-legs": "legs", "desperado-dose": "armL", "bloodlust-meter": "aura", "immortal-meat-pact": "armL", "shadow-legion": "aura", "boing-bullets": "armR" };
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

import { bossPhase } from "../src/render/anim.js";
test("bossPhase times a boss attack sheet from the start of its phase, not from when the boss last moved", () => {
  assert.equal(bossPhase({ x: 0, y: 0 }), null);
  assert.equal(bossPhase({ warden: { phase: "idle", t: 2.4 } }), null); // idle counts down to the next attack: not an attack clock
  assert.deepEqual(bossPhase({ warden: { phase: "brace", t: 0.3 } }), { name: "brace", t: 0.3 });
  assert.deepEqual(bossPhase({ lens: { phase: "tell", t: 0.1 } }), { name: "tell", t: 0.1 });
  const sheet = { frames: 7, fps: 8 }; // a once-played brace: frame 1 when the brace starts, even if the boss stood still for seconds
  assert.equal(frameAt(sheet, bossPhase({ warden: { phase: "brace", t: 0 } }).t), 0);
});

import { mulberry } from "../src/rng.js";
import * as feel from "../src/render/feel.js";
import { createWorld, spawnEnemy } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { resolveHit, tickEffects } from "../src/combat.js";
import { ENEMY_TYPES } from "../src/waves.js";

const { freezeAfter, freezeForFrame, shakeFor, shakeOffset } = feel;

test("freezeAfter: 0.033 normal, 0.1 elite, capped at 0.1, rate-limited", () => {
  const s0 = { until: 0, lastAt: -1 };
  const n = freezeAfter(s0, [{ elite: false }], 10);
  assert.ok(Math.abs(n.until - 10.033) < 1e-9 && n.lastAt === 10);
  const elite = freezeAfter(s0, [{ elite: true }], 10);
  assert.ok(Math.abs(elite.until - 10.1) < 1e-9 && elite.lastAt === 10);
  assert.ok(Math.abs(freezeAfter(s0, [{ elite: false }, { elite: true }], 10).until - 10.1) < 1e-9);
  assert.equal(freezeAfter(s0, [], 10), s0);
  assert.equal(freezeAfter(n, [{ elite: true }], 10.1), n); // within 0.12 s
  assert.equal(freezeAfter(elite, [{ elite: true }], 10.11), elite); // rapid repeated frame is suppressed
  assert.equal(freezeAfter({ until: 10.2, lastAt: 10 }, [{ elite: true }], 10.15).until, 10.15 + 0.1);
  assert.equal(freezeAfter({ until: 20.09, lastAt: 19.8 }, [{ elite: true }], 20).until, 20.1);
  assert.equal(freezeAfter({ until: 20.2, lastAt: 19.8 }, [{ elite: true }], 20).until, 20.1);
});

const bossHit = { targetId: 1, amount: 1, crit: false, source: "hit", x: 100, y: 100 };
const livingBoss = { id: 1, type: "boss", hp: 100 };

test("freezeForFrame gives 60 ms only to direct hits on the actual boss/elite enemy type", () => {
  const day = buildDay("2026-10-25"), state = { until: 0, lastAt: -1 };
  for (const type of Object.keys(ENEMY_TYPES)) {
    const w = skipCue(createWorld(day, new Map(), mulberry(1)));
    const e = spawnEnemy(w, type, 1, 1);
    resolveHit({ stats: w.stats, owned: w.owned, rng: w.rng }, e, 1, w);
    const next = freezeForFrame(state, w.events.kills, w.events.damage, w.enemies, 10);
    if (type === "boss") assert.deepEqual(next, { until: 10.06, lastAt: -1, lastHitAt: 10 });
    else assert.equal(next, state, type);
  }
});

test("freezeForFrame rejects absent, dead, and nonpositive-health boss targets", () => {
  const state = { until: 0, lastAt: -1 };
  for (const enemies of [[], [{ ...livingBoss, id: 2 }], [{ ...livingBoss, dead: true }],
    [{ ...livingBoss, hp: 0 }], [{ ...livingBoss, hp: -1 }]]) {
    assert.equal(freezeForFrame(state, [], [bossHit], enemies, 10), state);
  }
});

test("freezeForFrame ignores player hurt, nonpositive damage, and indirect damage", () => {
  const state = { until: 0, lastAt: -1 };
  const damage = [
    { ...bossHit, source: "playerhurt" }, { ...bossHit, targetId: "player" },
    { ...bossHit, amount: 0 }, { ...bossHit, amount: -1 },
    { ...bossHit, source: "augment" }, { ...bossHit, source: "reaction", reactionId: "test" },
  ];
  assert.equal(freezeForFrame(state, [], damage, [livingBoss], 10), state);
  assert.equal(freezeForFrame(state, [], [], [livingBoss], 10), state);
  assert.equal(freezeForFrame(state, undefined, undefined, [livingBoss], 10), state);
});

test("freezeForFrame ignores real augment and reaction burn ticks on a living boss", () => {
  const day = buildDay("2026-10-25"), state = { until: 0, lastAt: -1 };
  for (const source of ["augment", "reaction"]) {
    const w = skipCue(createWorld(day, new Map(), mulberry(1)));
    const e = spawnEnemy(w, "boss", 1, 1);
    delete e.boss; // layerless, so the burn tick is a plain 1 damage
    e.status.burn = { dps: 10, life: 2, acc: 0, source };
    tickEffects(w, 0.1);
    assert.equal(w.events.damage.length, 1);
    assert.equal(w.events.damage[0].amount, 1);
    assert.equal(freezeForFrame(state, w.events.kills, w.events.damage, w.enemies, 10), state);
  }
});

test("boss hit freeze waits 1 s between pauses", () => {
  const state = { until: 0, lastAt: -1 }, burst = [bossHit, { ...bossHit, crit: true }];
  const first = freezeForFrame(state, [], burst, [livingBoss], 10);
  assert.equal(first.until, 10.06);
  assert.equal(freezeForFrame(first, [], burst, [livingBoss], 10.6), first, "two hits 0.6 s apart give one freeze");
  assert.equal(freezeForFrame(first, [], burst, [livingBoss], 10.999), first);
  const second = freezeForFrame(first, [], burst, [livingBoss], 11);
  assert.deepEqual(second, { until: 11.06, lastAt: -1, lastHitAt: 11 });
});

test("no boss hit freeze within 0.5 s after a kill freeze", () => {
  const state = { until: 0, lastAt: 10 };
  assert.equal(freezeForFrame(state, [], [bossHit], [livingBoss], 10.4), state);
  assert.equal(freezeForFrame(state, [], [bossHit], [livingBoss], 10.499), state);
  assert.equal(freezeForFrame(state, [], [bossHit], [livingBoss], 10.5).until, 10.56);
});

test("freezeForFrame cannot extend an active freeze or consume a hit cooldown while blocked", () => {
  const state = { until: 10.1, lastAt: 9.4, lastHitAt: 8 };
  assert.equal(freezeForFrame(state, [], [bossHit], [livingBoss], 10), state);
  assert.deepEqual(freezeForFrame(state, [], [bossHit], [livingBoss], 10.1),
    { until: 10.16, lastAt: 9.4, lastHitAt: 10.1 });
});

test("freezeForFrame preserves legacy kill behavior and never falls back to a same-frame hit", () => {
  const states = [
    { until: 0, lastAt: -1 },
    { until: 10.09, lastAt: 9.9, lastHitAt: 8 }, // kill gap blocks both triggers
    { until: 10.2, lastAt: 9.8, lastHitAt: 9.9 }, // legacy cap still applies during hit cooldown
  ];
  for (const state of states) {
    for (const kills of [[{ elite: false }], [{ elite: true }], [{ elite: false }, { elite: true }]]) {
      const expected = { ...state, ...freezeAfter(state, kills, 10) };
      const next = freezeForFrame(state, kills, [bossHit], [livingBoss], 10);
      assert.deepEqual(next, expected);
      if (expected.until === state.until && expected.lastAt === state.lastAt) assert.equal(next, state);
    }
  }
  const hit = freezeForFrame(states[0], [], [bossHit], [livingBoss], 10);
  const kill = freezeForFrame(hit, [{ elite: false }], [bossHit], [livingBoss], 10.13);
  assert.deepEqual(kill, { until: 10.163, lastAt: 10.13, lastHitAt: 10 });
  assert.equal(freezeForFrame(kill, [], [bossHit], [livingBoss], 10.499), kill);
});

test("freezeForFrame preserves frozen state, events, and enemies for downstream consumers", () => {
  const state = Object.freeze({ until: 0, lastAt: -1, lastHitAt: 8 });
  const kills = Object.freeze([Object.freeze({ x: 0, y: 0, type: "swarmer", elite: false })]);
  const damage = Object.freeze([Object.freeze({ ...bossHit })]);
  const enemies = Object.freeze([Object.freeze({ ...livingBoss })]);
  const before = structuredClone({ state, kills, damage, enemies });
  assert.equal(freezeForFrame(state, kills, damage, enemies, 10).until, 10.033);
  assert.equal(freezeForFrame(state, Object.freeze([]), damage, enemies, 10).until, 10.06);
  assert.deepEqual({ state, kills, damage, enemies }, before);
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

// Record actual canvas output in world coordinates; only image loading is faked.
function heroCanvas() {
  let matrix = [1, 0, 0, 1, 0, 0];
  const stack = [], calls = [];
  const ctx = {
    calls, globalAlpha: 1, globalCompositeOperation: "source-over", imageSmoothingEnabled: true,
    fillStyle: "black", strokeStyle: "black", lineWidth: 1,
    save() {
      const state = {};
      for (const key of ["globalAlpha", "globalCompositeOperation", "imageSmoothingEnabled", "fillStyle", "strokeStyle", "lineWidth"]) state[key] = this[key];
      stack.push({ matrix: [...matrix], state });
    },
    restore() { const s = stack.pop(); matrix = s.matrix; Object.assign(this, s.state); },
    translate(x, y) { matrix[4] += matrix[0] * x + matrix[2] * y; matrix[5] += matrix[1] * x + matrix[3] * y; },
    scale(x, y) { matrix[0] *= x; matrix[1] *= x; matrix[2] *= y; matrix[3] *= y; },
    rotate(a) {
      const [x, y, u, v] = matrix, c = Math.cos(a), s = Math.sin(a);
      matrix.splice(0, 4, x * c + u * s, y * c + v * s, u * c - x * s, v * c - y * s);
    },
    beginPath() {},
    fill() { calls.push({ op: "fill", alpha: this.globalAlpha }); },
    stroke() { calls.push({ op: "stroke", alpha: this.globalAlpha }); },
    arc(...args) { calls.push({ op: "arc", args, alpha: this.globalAlpha }); },
    fillRect(...args) { calls.push({ op: "rect", args, matrix: [...matrix], colour: this.fillStyle, alpha: this.globalAlpha }); },
    drawImage(...args) { calls.push({ op: "image", args, matrix: [...matrix], alpha: this.globalAlpha }); },
  };
  return ctx;
}

const heroWorld = (extra = {}) => ({
  t: 10, owned: new Map(), facing: [1, 0], iframes: 0, dashLeft: 0, shotN: 0, lastShotT: -Infinity,
  player: { x: 100, y: 200, hp: 5, hurtT: Infinity, moving: false, backpedaling: false }, ...extra,
});
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const imagesFor = (ctx, name) => ctx.calls.filter((c) => c.op === "image" && c.args[0].src.endsWith(`${name}.png`));
const codeSparks = (ctx) => ctx.calls.filter((c) => c.op === "rect" && c.colour === PALETTE.hope.peach);

test("drawHero fallback holds a compact gun at mirrored armR and aims without mutating the sim", () => {
  for (const [facing, x, dx, dy] of [[[1, 0], 108, 1, 0], [[-1, 0], 92, -1, 0], [[0, -1], 108, 0, -1], [[0.6, 0.8], 108, 0.6, 0.8]]) {
    const w = heroWorld({ facing });
    Object.freeze(w.player); Object.freeze(w.facing); Object.freeze(w);
    const before = structuredClone(w), ctx = heroCanvas();
    drawHero(ctx, w);
    const gun = ctx.calls.find((c) => c.op === "rect");
    assert.ok(gun, "fallback launcher is visible even without hero sheets");
    near(gun.matrix[4], x); near(gun.matrix[5], 200);
    near(gun.matrix[0], dx); near(gun.matrix[1], dy);
    assert.ok(gun.args[2] <= 14 && gun.args[3] <= 8, "phone-scale gun stays beside the hit circle");
    assert.equal(codeSparks(ctx).length, 0);
    assert.deepEqual(w, before);
    assert.equal(ctx.globalAlpha, 1);
  }
});

test("drawHero emits one code spark per fresh observed shot, never replaying old shots", () => {
  const w = heroWorld({ shotN: 20, lastShotT: 9 });
  const render = () => {
    const before = structuredClone(w), ctx = heroCanvas();
    drawHero(ctx, w); assert.deepEqual(w, before);
    return ctx;
  };
  assert.equal(codeSparks(render()).length, 0, "first observation of an old shot stays dark");
  w.shotN++; w.lastShotT = w.t;
  const fired = render();
  assert.equal(codeSparks(fired).length, 1);
  const kick = fired.calls.find((c) => c.op === "rect").matrix[4];
  assert.ok(kick < 108 && kick >= 106, "tiny kick goes against aim");
  assert.equal(codeSparks(render()).length, 0, "repeated render at identical sim time stays dark");
  w.t += 0.05;
  const settling = render().calls.find((c) => c.op === "rect").matrix[4];
  assert.ok(settling > kick && settling < 108, "recoil decays in simulation time");
  w.t += 0.2;
  near(render().calls.find((c) => c.op === "rect").matrix[4], 108);
  w.shotN += 4; w.lastShotT = w.t;
  assert.equal(codeSparks(render()).length, 1, "several sim shots coalesce into one rendered spark");
  assert.equal(codeSparks(render()).length, 0);
  w.shotN++; w.lastShotT = w.t - 1;
  assert.equal(codeSparks(render()).length, 0, "late observation cannot replay stale fire");
  w.shotN++; w.lastShotT = w.t + 1;
  assert.equal(codeSparks(render()).length, 0, "future timestamps cannot flash");
});

test("drawHero shot observations are isolated by world and player identity", () => {
  const p = heroWorld().player, a = heroWorld({ player: p }), b = heroWorld({ player: p });
  drawHero(heroCanvas(), a); drawHero(heroCanvas(), b);
  a.shotN = b.shotN = 1; a.lastShotT = b.lastShotT = a.t;
  for (const w of [a, b]) {
    const ctx = heroCanvas(); drawHero(ctx, w);
    assert.equal(codeSparks(ctx).length, 1);
  }
  a.player = { ...p };
  const freshPlayer = heroCanvas(); drawHero(freshPlayer, a);
  assert.equal(codeSparks(freshPlayer).length, 1, "a fresh player may show a fresh first shot");
});

test("drawHero fallback pulses smoothly at 2 Hz in world time without consuming RNG or changing the sim", (t) => {
  t.mock.method(Math, "random", () => { throw new Error("render must not use RNG"); });
  const w = heroWorld({ iframes: 0.4, owned: new Map([["boing-bullets", 2]]),
    rng: () => { throw new Error("render must not consume sim RNG"); } });
  const render = (time) => {
    w.t = time;
    const before = { ...w, player: { ...w.player }, owned: new Map(w.owned) }, ctx = heroCanvas();
    drawHero(ctx, w);
    assert.deepEqual(w, before);
    const alpha = ctx.calls.find((c) => c.op === "fill").alpha;
    assert.ok(!ctx.calls.some((c) => c.op === "arc" && c.args[2] === 2.5), "no floating mutation dots");
    assert.ok(ctx.calls.some((c) => c.op === "rect"), "weapon fallback remains visible");
    for (const c of ctx.calls) near(c.alpha, alpha);
    return alpha;
  };
  for (const [time, alpha] of [[0, 0.55], [0.125, 0.775], [0.25, 1], [0.375, 0.775], [0.5, 0.55]]) near(render(time), alpha);
  const samples = Array.from({ length: 121 }, (_, i) => render(i / 120));
  assert.ok(samples.every((a) => a >= 0.55 && a <= 1));
  assert.equal(samples.filter((a, i) => i > 0 && i < 120 && a > samples[i - 1] && a > samples[i + 1]).length, 2);
  assert.ok(samples.slice(1).every((a, i) => Math.abs(a - samples[i]) < 0.025), "no hard opacity transitions");
  near(render(123.125), 0.775);
  near(render(0.25), render(0.25)); // same sim time, irrespective of prior draws
});

test("drawHero uses constant reduced-motion alpha and leaves non-invulnerable draws opaque", (t) => {
  let reduced = true;
  const previous = Object.getOwnPropertyDescriptor(globalThis, "matchMedia");
  Object.defineProperty(globalThis, "matchMedia", { configurable: true,
    value: (query) => ({ matches: query === "(prefers-reduced-motion: reduce)" && reduced }) });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "matchMedia", previous);
    else delete globalThis.matchMedia;
  });
  for (const time of [0, 0.125, 0.25, 0.5]) {
    const ctx = heroCanvas(); drawHero(ctx, heroWorld({ t: time, iframes: 0.1 }));
    for (const c of ctx.calls) near(c.alpha, 0.55);
  }
  for (const preference of [false, true]) for (const iframes of [0, -0.1]) for (const time of [0, 0.25]) {
    reduced = preference;
    const ctx = heroCanvas(); drawHero(ctx, heroWorld({ t: time, iframes }));
    for (const c of ctx.calls) near(c.alpha, 1);
  }
});

test("drawHero restores the caller's canvas state and modulates its existing alpha", () => {
  for (const iframes of [0, 0.1]) {
    const ctx = heroCanvas();
    ctx.globalAlpha = 0.4; ctx.fillStyle = "caller-fill"; ctx.strokeStyle = "caller-stroke"; ctx.lineWidth = 7;
    ctx.translate(17, 23);
    drawHero(ctx, heroWorld({ t: 0, iframes }));
    near(ctx.calls.find((c) => c.op === "fill").alpha, iframes > 0 ? 0.22 : 0.4);
    near(ctx.globalAlpha, 0.4);
    assert.equal(ctx.fillStyle, "caller-fill"); assert.equal(ctx.strokeStyle, "caller-stroke"); assert.equal(ctx.lineWidth, 7);
    assert.equal(ctx.globalCompositeOperation, "source-over"); assert.equal(ctx.imageSmoothingEnabled, true);
    ctx.fillRect(0, 0, 1, 1);
    assert.deepEqual(ctx.calls.at(-1).matrix, [1, 0, 0, 1, 17, 23]);
  }
});

async function heroAssets(t, entries) {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => entries }));
  const previous = Object.getOwnPropertyDescriptor(globalThis, "Image");
  Object.defineProperty(globalThis, "Image", { configurable: true, value: class {
    set src(value) { this._src = value; this.onload(); }
    get src() { return this._src; }
  } });
  try { await loadAssets("test-assets/"); }
  finally {
    if (previous) Object.defineProperty(globalThis, "Image", previous);
    else delete globalThis.Image;
  }
}

test("drawHero loaded sheets preserve attachments, reverse only walks, and use optional weapon art", async (t) => {
  const slots = [0, 1, 2, 3].map((i) => ({ armR: [48 + i * 2, 28 + i * 2] }));
  const base = { frameW: 64, frameH: 64, frames: 4, fps: 10, loop: true, anchor: [32, 60], slots };
  await heroAssets(t, [
    ...["idle", "walk", "dash", "flinch"].map((anim) => ({ ...base, file: `hero/hero_s0_${anim}.png` })),
    { ...base, file: "hero/piece_boing-bullets.png" },
  ]);
  await t.test("backpedal reverses the base and piece frames while keeping facing and slot offsets", () => {
    for (const left of [false, true]) {
      const w = heroWorld({ facing: left ? [-1, 0] : [1, 0], owned: new Map([["boing-bullets", 2], ["daisy-zapper", 1]]) });
      w.player.moving = true; w.player.backpedaling = true;
      const frames = [];
      for (let i = 0; i < 4; i++) {
        w.t = 10 + i * 0.101;
        const before = structuredClone(w), ctx = heroCanvas(); drawHero(ctx, w);
        assert.deepEqual(w, before);
        const body = imagesFor(ctx, "hero_s0_walk")[0], piece = imagesFor(ctx, "piece_boing-bullets");
        frames.push(body.args[1] / 64);
        near(body.matrix[0], left ? -1 : 1);
        assert.equal(piece.length, 2, "level-two piece retains glow pass");
        assert.equal(piece[0].args[1], body.args[1]);
        const x = left ? 89 + i : 111 - i, y = 201 - i;
        near(piece[0].matrix[4], x); near(piece[0].matrix[5], y);
        assert.ok(!ctx.calls.some((c) => c.op === "arc"), "pieces without art draw nothing, not a floating dot");
        const gun = ctx.calls.find((c) => c.op === "rect");
        near(gun.matrix[4], x); near(gun.matrix[5], y);
      }
      assert.deepEqual(frames, [3, 2, 1, 0]);
    }
  });
  await t.test("forward walk, dash, hit and idle keep their forward frame order", () => {
    for (const name of ["walk", "dash", "flinch", "idle"]) {
      const w = heroWorld(); w.player.backpedaling = true;
      if (name === "walk") { w.player.moving = true; w.player.backpedaling = false; }
      if (name === "dash") w.dashLeft = 0.1;
      if (name === "flinch") w.player.hurtT = 0.1;
      drawHero(heroCanvas(), w); w.t += 0.101;
      const ctx = heroCanvas(); drawHero(ctx, w);
      assert.equal(imagesFor(ctx, `hero_s0_${name}`)[0].args[1], 64);
    }
  });
  await heroAssets(t, [
    { file: "hero/hero_weapon_plasma_pistol.png", frameW: 24, frameH: 24, frames: 1, anchor: [6, 14], slots: [] },
    { file: "hero/hero_muzzle_spark.png", frameW: 16, frameH: 16, frames: 2, fps: 12, anchor: [2, 8], slots: [] },
  ]);
  await t.test("optional gun and single-frame spark use manifest anchors and aim", () => {
    for (const [facing, x] of [[[1, 0], 108], [[-1, 0], 92], [[0, -1], 108]]) {
      const w = heroWorld({ facing }), idle = heroCanvas(); drawHero(idle, w);
      const gun = imagesFor(idle, "hero_weapon_plasma_pistol")[0];
      assert.ok(gun);
      assert.deepEqual(gun.args.slice(5), [-3, -7, 12, 12]);
      near(gun.matrix[4], x); near(gun.matrix[5], 198);
      near(gun.matrix[0], facing[0]); near(gun.matrix[1], facing[1]);
      if (facing[0] < 0) near(gun.matrix[3], 1); // grip remains below the barrel when aiming left
      assert.equal(idle.calls.filter((c) => c.op === "rect").length, 0);
      w.shotN = 1; w.lastShotT = w.t;
      const shot = heroCanvas(); drawHero(shot, w);
      const spark = imagesFor(shot, "hero_muzzle_spark");
      assert.equal(spark.length, 1);
      assert.equal(spark[0].args[1], 0, "spark does not run a multi-frame animation");
      const repeat = heroCanvas(); drawHero(repeat, w);
      assert.equal(imagesFor(repeat, "hero_muzzle_spark").length, 0);
    }
  });
  await t.test("visible spark meets the artwork barrel tip through aim rotation and recoil", () => {
    const artPoint = (call, x, y) => {
      const [, , , sw, sh, dx, dy, dw, dh] = call.args, m = call.matrix;
      const px = dx + x * dw / sw, py = dy + y * dh / sh;
      return [m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]];
    };
    // Delivered PNG alpha: the plasma pistol (the fallback gun) ends at x=43, centred on y=12;
    // spark frame 0 first becomes opaque at (4, 8), inside its transparent padding.
    for (const facing of [[1, 0], [-1, 0], [0, -1], [0.6, 0.8]]) for (const t of [10, 10.05]) {
      const w = heroWorld({ facing, t, shotN: 1, lastShotT: 10 }), ctx = heroCanvas();
      drawHero(ctx, w);
      const tip = artPoint(imagesFor(ctx, "hero_weapon_plasma_pistol")[0], 43, 12);
      const leadingSpark = artPoint(imagesFor(ctx, "hero_muzzle_spark")[0], 4, 8);
      near(leadingSpark[0], tip[0]); near(leadingSpark[1], tip[1]);
    }
  });
});

test("drawHero sprites share the pulse across body, stage, mutation glow, weapon and spark", async (t) => {
  const sheet = { frameW: 64, frameH: 64, frames: 1, fps: 1, anchor: [32, 60], slots: [] };
  await heroAssets(t, [
    "hero_s0_idle", "stage1_back", "piece_boing-bullets", "piece_rage-juice", "hero_weapon_plasma_pistol", "hero_muzzle_spark",
  ].map((name) => ({ ...sheet, file: `hero/${name}.png` })));
  for (const [time, alpha] of [[0, 0.55], [0.125, 0.775], [0.25, 1]]) {
    const w = heroWorld({ t: time, iframes: 0.1, shotN: 1, lastShotT: time,
      owned: new Map([["boing-bullets", 2], ["rage-juice", 3], ["needle-nose", 1]]) });
    const before = structuredClone(w), ctx = heroCanvas(); ctx.globalAlpha = 0.8;
    drawHero(ctx, w);
    assert.deepEqual(w, before);
    for (const name of ["hero_s0_idle", "stage1_back", "hero_weapon_plasma_pistol", "hero_muzzle_spark"]) {
      const images = imagesFor(ctx, name); assert.equal(images.length, 1, name);
      near(images[0].alpha, 0.8 * alpha);
    }
    for (const [name, glow] of [["piece_boing-bullets", 0.18], ["piece_rage-juice", 0.32]]) {
      const images = imagesFor(ctx, name); assert.equal(images.length, 2, "mutation retains body and glow passes");
      near(images[0].alpha, 0.8 * alpha); near(images[1].alpha, 0.8 * alpha * glow);
    }
    assert.ok(!ctx.calls.some((c) => c.op === "arc"), "missing mutation art draws no floating dot");
    near(ctx.globalAlpha, 0.8);
    assert.equal(ctx.globalCompositeOperation, "source-over"); assert.equal(ctx.imageSmoothingEnabled, true);
  }
});

test("a layer break freezes 0.15 s ignoring the gap and shakes with amp 6", () => {
  const lb = [{ x: 0, y: 0, layer: "plating", next: "barrier" }];
  const state = { until: 0, lastAt: 9.99 };
  assert.equal(freezeForFrame(state, [], [], [], 10, lb).until, 10.15);
  assert.equal(freezeForFrame(state, [], [], [], 10, []), state);
  assert.deepEqual(shakeFor([], lb), { amp: 6, dur: 0.25 });
  assert.equal(shakeFor([], []), null);
});

test("a layer break in the same frame as a kill still freezes the full 0.15 s", () => {
  const lb = [{ x: 0, y: 0, layer: "plating", next: "barrier" }], kills = [{ x: 0, y: 0, type: "boss", elite: true }];
  assert.equal(freezeForFrame({ until: 0, lastAt: -1 }, kills, [], [], 10, lb).until, 10.15);
});

test("idle diver stands holding the Gun of the Day: no separate gun, spark at the drawn muzzle", async (t) => {
  const sheet = { frameW: 80, frameH: 80, frames: 4, fps: 4, loop: true, anchor: [40, 76], slots: [] };
  await heroAssets(t, [
    { ...sheet, file: "hero/hero_s0_stand_rifle.png" }, { ...sheet, file: "hero/hero_s0_stand.png" },
    { ...sheet, file: "hero/hero_s0_idle.png" }, { ...sheet, file: "hero/hero_s0_walk.png" },
    { ...sheet, file: "hero/hero_weapon_plasma_rifle.png" }, { ...sheet, frames: 1, file: "hero/hero_muzzle_spark.png" },
  ]);
  for (const facing of [[1, 0], [-1, 0]]) {
    const w = heroWorld({ facing, weapon: "rifle", shotN: 1, lastShotT: 10, shotSpec: { gun: { sprite: "hero/hero_weapon_plasma_rifle", tip: [47, 12] } } });
    const ctx = heroCanvas(); drawHero(ctx, w);
    assert.equal(imagesFor(ctx, "hero_s0_stand_rifle").length, 1);
    assert.equal(imagesFor(ctx, "hero_weapon_plasma_rifle").length, 0, "gun is drawn in the stance");
    const spark = imagesFor(ctx, "hero_muzzle_spark");
    assert.equal(spark.length, 1);
    const lead = (4 - 40) * 0.5 * Math.min(0.75, 12 / 80); // spark's leading pixel, placed on the muzzle
    near(spark[0].matrix[4], 100 + facing[0] * ((56 - 40) * 0.5 - lead)); // muzzle x (STAND_MUZZLE.rifle, the 2026-10-30 art) mirrors with the body
  }
  const walking = heroWorld({ weapon: "rifle", player: { ...heroWorld().player, moving: true }, shotSpec: { gun: { sprite: "hero/hero_weapon_plasma_rifle", tip: [47, 12] } } });
  const ctx = heroCanvas(); drawHero(ctx, walking);
  assert.equal(imagesFor(ctx, "hero_weapon_plasma_rifle").length, 1, "walking keeps the aimed gun");
  const dart = heroCanvas(); drawHero(dart, heroWorld({ weapon: "dart" }));
  assert.equal(imagesFor(dart, "hero_s0_stand").length, 1, "no gun stance: the gun-less stand");
});

test("a bigger hit flashes the diver longer and redder; a 1-heart hit looks as before", async () => {
  const { hurtFlashFor } = await import("../src/render/hero.js");
  assert.deepEqual(hurtFlashFor(1), { dur: 0.15, alpha: 0.55 });
  const two = hurtFlashFor(2), three = hurtFlashFor(3);
  assert.ok(two.dur > 0.15 && two.alpha > 0.55);
  assert.ok(three.dur > two.dur && three.alpha > two.alpha && three.alpha <= 0.85);
});

test("the sniper's beat: the bolt cycles after a shot, then the scope line readies for the next round; other guns have none", () => {
  const w = { t: 0, lastShotT: 0, stats: { fireRate: 3 }, shotSpec: GUNS.sniper }, b = GUNS.sniper.gun.bolt;
  const at = (t) => sniperBeat({ ...w, t });
  assert.equal(at(b.at / 2).bolt, null, "not yet");
  assert.ok(Math.abs(at(b.at + b.dur / 2).bolt - 0.5) < 1e-9, "halfway through the bolt");
  assert.equal(at(b.at + b.dur + 0.01).bolt, null, "locked");
  assert.equal(at(b.at).ready, 0);
  assert.equal(at(1 / (3 * GUNS.sniper.rateMult)).ready, 1, "ready as the next round leaves");
  assert.equal(sniperBeat({ ...w, lastShotT: -Infinity }).ready, 1, "never fired: ready");
  assert.equal(sniperBeat({ ...w, shotSpec: GUNS.pistol }), null);
});

test("uneven frame timing: per-frame durations drive frameAt when the manifest has them (M-6)", async () => {
  const { frameAt } = await import("../src/render/anim.js");
  const { parseManifest } = await import("../src/render/assets.js");
  const m = parseManifest({ sprites: { a: { file: "hero/x.png", frameW: 8, frameH: 8, frames: 3, durations: [100, 300, 100] } } });
  const s = m.get("hero/x");
  assert.deepEqual(s.durations, [100, 300, 100]);
  assert.equal(frameAt(s, 0.05), 0);
  assert.equal(frameAt(s, 0.15), 1);
  assert.equal(frameAt(s, 0.39), 1);
  assert.equal(frameAt(s, 0.45), 2);
  assert.equal(frameAt(s, 0.55), 0, "loops over the summed length");
  const bad = parseManifest({ sprites: { a: { file: "hero/y.png", frameW: 8, frameH: 8, frames: 3, durations: [100, 0] } } });
  assert.equal(bad.get("hero/y").durations, undefined, "wrong length or non-positive: ignored, fps applies");
});

test("sprites snap to whole screen pixels so they never shimmer under a gliding camera (M-9)", async () => {
  const { snapToPixel } = await import("../src/render/assets.js");
  let m = { a: 2, b: 0, c: 0, d: 2, e: 101.37, f: 55.62 };
  const ctx = { getTransform: () => ({ ...m }), setTransform: (a, b, c, d, e, f) => { m = { a, b, c, d, e, f }; } };
  snapToPixel(ctx);
  assert.deepEqual([m.e, m.f], [101, 56]);
  assert.deepEqual([m.a, m.d], [2, 2], "scale untouched");
  assert.doesNotThrow(() => snapToPixel({}), "a context without transforms (tests) is left alone");
});

test("slot marker sheets carry the gun's grip point in orange (255,128,0) (8-dir brief §3)", async () => {
  const { slotsFromMarkers } = await import("../src/render/assets.js");
  const w = 4, rgba = new Uint8ClampedArray(w * 2 * 4);
  rgba.set([255, 128, 0, 255], (1 * w + 2) * 4); // frame 1 (frameW 2), local x 0, y 1
  assert.deepEqual(slotsFromMarkers(rgba, w, 2, 2, 2)[1].grip, [0, 1]);
});

test("the art's cache key is the deployed build, never the clock (a returning phone must not download every sheet again)", async () => {
  const { bustFor } = await import("../src/render/assets.js");
  assert.equal(bustFor({ hash: "905ad78", time: "2026-11-12T21:53:00Z" }), "?v=905ad78");
  assert.equal(bustFor(null), "");
  assert.equal(bustFor({}), "");
  assert.equal(bustFor({ hash: "x&y=1" }), "", "only a commit hash goes in the URL");
  assert.doesNotMatch(readFileSync(new URL("../src/render/assets.js", import.meta.url), "utf8"), /Date\.now/);
});
