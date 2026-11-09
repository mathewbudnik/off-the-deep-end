// Hit-word deduction, slice D1 (docs/2026-11-03-hit-word-deduction-design.md): specimens wear today's boss layers on depths 1-5,
// take the layer multiplier, and the first hit on a layer reads the build in one word.
import { test } from "node:test";
import assert from "node:assert/strict";
import { specimenLayer, specimenOrdinals, SPECIMENS_PER_TIER, SPECIMEN_HP, WORDS } from "../src/specimens.js";
import { ALL_BOSS_LAYERS, bossForDay } from "../src/bosses.js";
import { applyDamage, LAYER_RESIST, layerCurve } from "../src/combat.js";
import { createWorld, startTier, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { FINAL_TIER, ENEMY_TYPES } from "../src/waves.js";
import { createFx, fxEvents, WORD_LIFE, fxUpdate } from "../src/render/fx.js";
import { skipCue } from "./skip-cue.js";

const KEY = "2026-11-03";
const layers = ALL_BOSS_LAYERS[bossForDay(KEY)];
const world = (owned = []) => { const day = buildDay(KEY); return createWorld(day, new Map(owned.map((id) => [id, 1])), rngFor(day.seedKey, "run")); };
const COUNTER = { plating: "bloodlust-meter", barrier: "daisy-zapper", flesh: "smoldering-spit", swarm: "boing-bullets" }; // one item of each layer's counter family

test("specimens wear today's layers in the boss's order: depths 1-2 the first, 3-4 the second, 5 the third, none on the boss floor", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((t) => specimenLayer(KEY, t)), [layers[0], layers[0], layers[1], layers[1], layers[2]]);
  assert.equal(specimenLayer(KEY, FINAL_TIER), null);
  assert.equal(specimenLayer(KEY, FINAL_TIER + 3), null, "endless has none");
});

test("which grunts become specimens is seeded: the same day gives the same picks, always SPECIMENS_PER_TIER of them", () => {
  for (let t = 1; t < FINAL_TIER; t++) {
    const a = specimenOrdinals(KEY, t);
    assert.equal(a.size, SPECIMENS_PER_TIER);
    assert.deepEqual([...a].sort(), [...specimenOrdinals(KEY, t)].sort());
    for (const n of a) assert.ok(n >= 2 && n < 16, `ordinal ${n}`);
  }
});

test("a specimen takes the boss layer's multiplier: the curve with counters in the build, x0.5 without", () => {
  const layer = layers[0];
  const hit = (owned) => { const w = world(owned); const e = { id: 1, x: 0, y: 0, hp: 1000, maxHp: 1000, radius: 10, status: {}, specimen: layer }; return applyDamage(w, e, 10, { source: "hit" }); };
  const strong = hit([COUNTER[layer]]), weak = hit([]);
  assert.equal(strong.amount, 10 * layerCurve(1)); // one counter item: neutral (S6 commitment curve)
  assert.equal(strong.tone, "strong");
  assert.equal(weak.amount, 10 * LAYER_RESIST);
  assert.equal(weak.tone, "resist");
  const plain = applyDamage(world(), { id: 2, x: 0, y: 0, hp: 100, maxHp: 100, radius: 10, status: {} }, 10, { source: "hit" });
  assert.equal(plain.amount, 10, "an ordinary grunt is untouched");
});

test("the first hit on a layer reads the build in one word; it reads again only when a pick changes the answer", () => {
  const layer = layers[0], w = world();
  const e = { id: 1, x: 50, y: 50, hp: 1000, maxHp: 1000, radius: 10, status: {}, specimen: layer };
  applyDamage(w, e, 1, { source: "hit" });
  applyDamage(w, e, 1, { source: "hit" });
  assert.deepEqual(w.events.words.map((x) => x.word), [WORDS.resist], "one word, not one per hit");
  w.owned.set(COUNTER[layer], 1);
  applyDamage(w, e, 1, { source: "hit" });
  assert.deepEqual(w.events.words.map((x) => x.word), [WORDS.resist, WORDS.strong]);
  assert.equal(w.events.words[1].layer, layer);
});

test("a real floor spawns its seeded specimens, tougher, wearing the floor's layer", () => {
  const w = world();
  startTier(w, 1); skipCue(w);
  const seen = new Map();
  for (let i = 0; i < 20 * 20; i++) { w.player.hp = w.player.maxHp; update(w, 1 / 20, { mx: 0, my: 0 }); for (const e of w.enemies) if (e.specimen) seen.set(e.id, e); } // a standing diver, kept alive
  assert.ok(seen.size >= 1 && seen.size <= SPECIMENS_PER_TIER, `${seen.size} specimens`);
  for (const e of seen.values()) {
    assert.equal(e.specimen, layers[0]);
    assert.equal(e.maxHp, ENEMY_TYPES[e.type].hp * w.plan.hpMult * SPECIMEN_HP, "a tougher grunt");
  }
});

test("fx carries a word over the foe, rising, gone after WORD_LIFE", () => {
  const w = world(), fx = createFx(1);
  w.events.words.push({ x: 40, y: 40, word: WORDS.strong, tone: "strong", layer: "plating" });
  fxEvents(fx, w);
  assert.equal(fx.words.length, 1);
  assert.equal(w.events.words.length, 0, "drained");
  fxUpdate(fx, WORD_LIFE + 0.01, w);
  assert.equal(fx.words.length, 0);
});

import { drawEnemy, LAYER_COLOURS, SPECIMEN_RING } from "../src/render/draw.js";
test("a specimen is drawn with a ring in its layer's colour; an ordinary grunt is not", () => {
  const rings = (e) => {
    const out = [];
    const ctx = new Proxy({ arc(x, y, r) { this._r = r; }, stroke() { out.push([this._r, this.strokeStyle]); } }, { get: (t, k) => (k in t ? t[k] : typeof k === "string" && /^[a-z]/.test(k) ? () => {} : undefined), set: (t, k, v) => { t[k] = v; return true; } });
    drawEnemy(ctx, world(), e);
    return out;
  };
  const base = { id: 1, type: "swarmer", x: 50, y: 50, hp: 10, maxHp: 10, radius: 10, status: {} };
  assert.ok(rings({ ...base, specimen: "plating" }).some(([r, c]) => r === 10 + SPECIMEN_RING && c === LAYER_COLOURS.plating));
  assert.ok(!rings(base).some(([r]) => r === 10 + SPECIMEN_RING));
});

// D3: the share strip records the depth each layer first read VULNERABLE, without naming a layer.
import { crackLine, shareText } from "../src/ui/result.js";
test("a layer's crack depth is the floor its first VULNERABLE read came on; later reads never move it", () => {
  const layer = layers[0], w = world([COUNTER[layer]]);
  const e = { id: 1, x: 0, y: 0, hp: 1e6, maxHp: 1e6, radius: 10, status: {}, specimen: layer };
  w.tier = 2; applyDamage(w, e, 1, { source: "hit" });
  w.tier = 4; applyDamage(w, e, 1, { source: "hit" });
  assert.deepEqual(w.crackedAt, { [layer]: 2 });
  const resisted = world(); applyDamage(resisted, e, 1, { source: "hit" });
  assert.equal(resisted.crackedAt, undefined, "a RESISTED read cracks nothing");
});

test("the share strip shows each layer's crack depth in boss order, a dot for never; no layer names, no emoji", () => {
  assert.equal(crackLine([2, 3, null]), "layers  ▲2 ▲3 ·");
  assert.equal(crackLine(undefined), "", "old results have no strip");
  const t = shareText({ key: KEY, dive: 8, build: [], tierReached: 6, cleared: true, clearTime: 192, cracked: [2, 3, 5] });
  assert.ok(t.includes("\nlayers  ▲2 ▲3 ▲5"));
  const loss = shareText({ key: KEY, dive: 8, build: [], tierReached: 4, cleared: false, cracked: [1, null, null] });
  assert.ok(loss.includes("terminated\nlayers  ▲1 · ·\nBuild:"));
  for (const word of [...Object.values(ALL_BOSS_LAYERS).flat()].map((l) => l.toUpperCase())) assert.ok(!t.toUpperCase().includes(word), word);
  assert.doesNotMatch(t + loss, /\p{Extended_Pictographic}/u);
});
