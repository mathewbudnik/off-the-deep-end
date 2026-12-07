import { test } from "node:test";
import assert from "node:assert/strict";
import { RECIPES, BUDGET, voiceBudget } from "../src/sound/recipes.js";
import { isVoice } from "../src/sound/blocks.js";
import { seeded } from "./sound-fake.js";

const MILESTONE_1 = ["boom", "shot.dart", "hit", "crit", "kill", "hurt"];
const KILL_TYPES = ["swarmer", "spitter", "puffer", "eel", "boss", undefined];
const make = (name, opts = {}, seed = 5) => RECIPES[name](opts, seeded(seed));
const lowest = (vs) => Math.min(...vs.filter((v) => v.kind === "osc").map((v) => Math.min(v.from, v.to)));
const length = (vs) => Math.max(...vs.map((v) => v.at + v.dur));
const variants = (name) => (name === "kill" ? KILL_TYPES.map((type) => make(name, { type })) : [make(name), make(name, {}, 11)]);

test("milestone 1 recipes exist, are layered, valid and inside their voice budgets", () => {
  for (const name of MILESTONE_1) {
    assert.equal(typeof RECIPES[name], "function", name);
    for (const vs of variants(name)) {
      assert.ok(vs.length >= 2, `${name} is more than one voice`);
      assert.ok(vs.length <= voiceBudget(name), `${name}: ${vs.length} voices > ${voiceBudget(name)}`);
      for (const v of vs) assert.ok(isVoice(v), `${name}: ${JSON.stringify(v)}`);
    }
  }
  assert.equal(BUDGET.boom, 14);
  assert.equal(voiceBudget("hit"), 5);
});

test("rule 1: no single-tone sounds; every one has water texture or a pressure body", () => {
  for (const name of MILESTONE_1) {
    for (const vs of variants(name)) assert.ok(vs.some((v) => ["bubbles", "fizz", "thump"].includes(v.tag)), name);
  }
});

test("readability: shots, hits, crits and kills keep a sharp click in the suit", () => {
  for (const name of ["shot.dart", "hit", "crit", "kill"]) {
    for (const vs of variants(name)) assert.ok(vs.some((v) => v.bus === "suit" && v.attack <= 0.003 && v.tag === "click"), name);
  }
});

test("rule 2 and 3: the blast is lower and longer than a hit, and rings the hull", () => {
  const boom = make("boom"), hit = make("hit");
  assert.ok(lowest(boom) < lowest(hit));
  assert.ok(length(boom) > length(hit));
  assert.ok(boom.some((v) => v.bus === "lab" && v.tag === "ring"));
  assert.ok(boom.some((v) => v.tag === "bubbles") && boom.some((v) => v.tag === "fizz"));
});

test("rule 4: a crit bursts bubbles, never a sparkle chime", () => {
  const crit = make("crit");
  assert.ok(crit.filter((v) => v.tag === "bubbles").length >= 4);
  assert.ok(!crit.some((v) => v.bus === "suit" && v.kind === "osc" && v.to > 1500));
});

test("getting hurt always sounds, inside the helmet", () => {
  const hurt = make("hurt");
  assert.ok(hurt.every((v) => v.pri === 2));
  assert.ok(hurt.some((v) => v.bus === "suit" && v.tag === "thump"));
});

test("each enemy type dies with its own voice", () => {
  const sig = (type) => JSON.stringify(make("kill", { type }, 3).map((v) => [v.tag, v.kind, v.wave, Math.round(v.from ?? v.freq)]));
  const sigs = ["swarmer", "spitter", "puffer", "eel"].map(sig);
  assert.equal(new Set(sigs).size, 4);
  assert.equal(sig("boss"), sig(undefined), "unknown types use the generic kill");
});
