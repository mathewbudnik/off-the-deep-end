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
  const synth = (vs) => vs.flatMap((v) => (v.fallback ? synth(v.fallback) : [v])); // the synth voices, without the recorded kit
  const crit = make("crit");
  assert.ok(synth(crit).filter((v) => v.tag === "bubbles").length >= 4);
  assert.ok(crit.some((v) => v.kind === "sample" && v.tag === "bubbles"), "the recorded bubbles stand in when they have loaded");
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

import { rushCutPitch, chainUpPitch } from "../src/audio.js";
const ALL = Object.keys(RECIPES);
const SUIT_ONLY = (n) => n.startsWith("ui.") || ["reelTick", "reelLock", "stamp", "word"].includes(n);
const optsOf = { "shot.sniper": { bolt: { at: 0.3, dur: 0.4 } }, "shot.pistol": { burst: { n: 1, reload: 0.9 } }, prop: { type: "plate" }, word: { tone: "strong" } };
const peakPitch = (vs) => Math.max(...vs.filter((v) => v.kind === "osc" && v.tag !== "bubbles").map((v) => Math.max(v.from, v.to)));

test("every sound in the game has a recipe, layered, valid and inside its budget", () => {
  const needed = ["shot.dart", "shot.rifle", "shot.shotgun", "shot.sniper", "shot.pistol", "hit", "crit", "kill", "hurt", "boom", "dash", "rushCut", "chainUp",
    "chainBreak", "layerBreak", "podWarn", "podLand", "grateThud", "grateBurst", "prop", "stamp", "reelTick", "reelLock", "word", "cryoOpen", "cryoClose",
    ...["clear", "pick", "level", "tell", "beat", "warning", "entrance", "drum", "kill"].map((c) => `cue.${c}`),
    ...["press", "open", "close", "page", "tick", "clunk", "stamp"].map((u) => `ui.${u}`)];
  for (const name of needed) assert.equal(typeof RECIPES[name], "function", name);
  for (const name of ALL) {
    for (const seed of [1, 2, 3]) {
      const vs = make(name, optsOf[name], seed);
      assert.ok(vs.length >= 2, `${name} is more than one voice`);
      assert.ok(vs.length <= voiceBudget(name), `${name}: ${vs.length} > ${voiceBudget(name)}`);
      for (const v of vs) assert.ok(isVoice(v), `${name}: ${JSON.stringify(v)}`);
    }
  }
  for (const type of ["plate", "crystal", "sac", "box", "crate"]) assert.ok(make("prop", { type }).length >= 2, type);
  for (const t of ["strong", "resist"]) assert.ok(make("word", { tone: t }).length >= 2, t);
});

test("rule 1 across the game: everything outside the suit computer has water texture or a pressure body", () => {
  for (const name of ALL.filter((n) => !SUIT_ONLY(n))) {
    const vs = make(name, optsOf[name]);
    assert.ok(vs.some((v) => ["bubbles", "fizz", "thump", "rush", "hiss", "tear", "crunch", "noise", "whoosh", "knock"].includes(v.tag)), name);
  }
  for (const burst of [{ n: 1 }, { n: 4 }, { n: 6, reload: 0.9 }]) assert.ok(make("shot.pistol", { burst }).some((v) => v.tag === "bubbles"));
});

test("the suit computer stays in the suit, and every shot keeps its click", () => {
  for (const name of ALL.filter(SUIT_ONLY)) for (const v of make(name, optsOf[name])) assert.equal(v.bus, "suit", name);
  for (const name of ALL.filter((n) => n.startsWith("shot."))) assert.ok(make(name, optsOf[name]).some((v) => v.tag === "click" && v.bus === "suit" && v.attack <= 0.003), name);
});

test("rule 3: the big impacts ring the hull", () => {
  for (const name of ["podLand", "layerBreak", "cue.entrance", "cue.kill", "grateBurst"]) assert.ok(make(name).some((v) => v.bus === "lab"), name);
});

test("cues, UI and hurt always sound; rewards stay low, quiet machinery", () => {
  for (const name of ALL.filter((n) => n.startsWith("cue.") || n.startsWith("ui.") || ["hurt", "stamp", "reelTick", "reelLock", "word", "layerBreak"].includes(n))) {
    assert.ok(make(name, optsOf[name]).every((v) => v.pri === 2), name);
  }
  for (const cue of ["cue.clear", "cue.pick", "cue.level"]) {
    assert.ok(make(cue).every((v) => v.peak <= 0.12 && (v.kind !== "osc" || Math.max(v.from, v.to) < 2000)), `${cue} stays low and quiet`);
  }
  for (const name of ALL.filter((n) => n.startsWith("ui."))) assert.ok(make(name).every((v) => v.dur <= 0.15 && v.peak <= 0.15), name);
});

test("pitch still carries information: chains climb, the reel climbs, the bolt keeps its timing", () => {
  const rush = [0, 2, 4, 8, 12].map((link) => peakPitch(make("rushCut", { link })));
  for (let i = 1; i < 4; i++) assert.ok(rush[i] > rush[i - 1]);
  assert.equal(rush[4], rush[3], "stops climbing at the longest chain");
  for (const link of [0, 3, 8]) assert.equal(peakPitch(make("rushCut", { link })), rushCutPitch(link));
  const chain = [0, 1, 2, 3].map((stage) => peakPitch(make("chainUp", { stage })));
  for (let i = 1; i < 4; i++) assert.ok(chain[i] > chain[i - 1]);
  for (const stage of [0, 2, 4]) assert.equal(make("chainUp", { stage }).find((v) => v.tag === "ping").from, chainUpPitch(stage) * 2, "the ping sits an octave over the chain pitch");
  const lock = [0, 1, 2].map((index) => peakPitch(make("reelLock", { index })));
  assert.ok(lock[0] < lock[1] && lock[1] < lock[2]);
  const tick = [0, 0.5, 1].map((progress) => peakPitch(make("reelTick", { progress })));
  assert.ok(tick[0] < tick[1] && tick[1] < tick[2]);
  assert.ok(peakPitch(make("reelTick", { progress: 1, locked: true })) > tick[2]);
  const bolt = make("shot.sniper", { bolt: { at: 0.3, dur: 0.4 } }).filter((v) => v.bus === "suit").map((v) => +v.at.toFixed(3));
  assert.ok(bolt.includes(0.3) && bolt.includes(0.6));
});
