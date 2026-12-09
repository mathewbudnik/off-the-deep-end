import { test } from "node:test";
import assert from "node:assert/strict";
import { nextAmbient, breathDue, ambienceState, createAmbience, spawnVoices, attackVoices, AMBIENT_GAPS, CALM_BREATH, STRAINED_BREATH } from "../src/sound/ambience.js";
import { RECIPES, voiceBudget } from "../src/sound/recipes.js";
import { isVoice } from "../src/sound/blocks.js";
import { seeded } from "./sound-fake.js";

test("the lab sounds at its own pace: sparse in menus, closer in a run, closest before a boss", () => {
  for (const mode of ["menu", "run", "preBoss"]) {
    const [lo, hi] = AMBIENT_GAPS[mode], rng = seeded(4);
    for (let i = 0; i < 200; i++) {
      const { delay, recipe } = nextAmbient(mode, rng);
      assert.ok(delay >= lo && delay <= hi, `${mode} ${delay}`);
      assert.equal(typeof RECIPES[recipe], "function", recipe);
    }
  }
  const count = (mode) => { const rng = seeded(9), n = {}; for (let i = 0; i < 400; i++) { const r = nextAmbient(mode, rng).recipe; n[r] = (n[r] ?? 0) + 1; } return n; };
  const pre = count("preBoss");
  assert.ok(Object.entries(pre).every(([k, n]) => k === "amb.hum" || pre["amb.hum"] > n), "before a boss the lab's hum swells most");
  assert.ok(count("preBoss")["amb.hum"] > count("run")["amb.hum"]);
  assert.ok(Object.keys(count("run")).length >= 6, "a run hears most of the lab");
});

test("breathing is rationed: never in a healthy fight", () => {
  for (const sinceLast of [0, 5, 60]) assert.equal(breathDue({ sinceLast }), null);
  assert.equal(breathDue({ quiet: true, sinceLast: CALM_BREATH - 0.1 }), null);
  assert.equal(breathDue({ quiet: true, sinceLast: CALM_BREATH }), "breath.calm");
  assert.equal(breathDue({ lastHeart: true, sinceLast: STRAINED_BREATH - 0.1 }), null);
  assert.equal(breathDue({ lastHeart: true, sinceLast: STRAINED_BREATH }), "breath.strained");
  assert.equal(breathDue({ warning: true, sinceLast: 1, warningBreaths: 1 }), "breath.strained");
  assert.equal(breathDue({ warning: true, sinceLast: 1, warningBreaths: 2 }), null, "at most twice per warning");
});

test("the scheduler breathes twice in a boss warning, pulses while a boss is up, and goes silent at death", () => {
  const amb = createAmbience(seeded(2)), played = [];
  for (let t = 0; t < 2; t += 0.05) played.push(...amb.tick(0.05, { mode: "run", warning: true }));
  assert.equal(played.filter((r) => r === "breath.strained").length, 2);
  const boss = [];
  for (let t = 0; t < 5.9; t += 0.05) boss.push(...amb.tick(0.05, { mode: "run", boss: true }));
  assert.equal(boss.filter((r) => r === "boss.presence").length, 3, "at once, then every 2 s");
  assert.ok(!boss.some((r) => r.startsWith("breath")), "no breathing in a healthy boss fight");
  const dead = [];
  for (let t = 0; t < 30; t += 0.1) dead.push(...amb.tick(0.1, { mode: null }));
  assert.deepEqual(dead, []);
  const fight = [];
  for (let t = 0; t < 60; t += 0.1) fight.push(...amb.tick(0.1, { mode: "run" }));
  assert.ok(fight.length >= 3 && fight.length <= 8 && fight.every((r) => r.startsWith("amb.")), "a minute of fighting hears the lab, never a breath");
});

test("ambienceState reads the screen and the fight", () => {
  const w = (o = {}) => ({ state: "fight", bossSpawned: false, plan: { spawns: [] }, player: { hp: 3 }, enemies: [], ...o });
  assert.deepEqual(ambienceState("dying", w()), { mode: null });
  for (const s of ["lab", "locked", "result"]) assert.equal(ambienceState(s, w()).mode, "menu", s);
  assert.equal(ambienceState("fight", w()).quiet, false);
  for (const s of ["pick", "reel", "door", "reward"]) assert.equal(ambienceState(s, w()).quiet, true, s);
  assert.equal(ambienceState("fight", w({ state: "cue", cue: { kind: "clear" } })).quiet, true);
  assert.equal(ambienceState("fight", w({ player: { hp: 1 } })).lastHeart, true);
  assert.equal(ambienceState("fight", w({ plan: { spawns: [{ type: "boss" }] } })).warning, true);
  assert.equal(ambienceState("fight", w({ enemies: [{ type: "boss", hp: 5 }] })).boss, true);
});

test("new enemies get a voice: one per type, two at most, never the boss, never twice", () => {
  const pack = [1, 2, 3, 4, 5].map((id) => ({ id, type: "swarmer" }));
  let r = spawnVoices(new Set(), pack);
  assert.deepEqual(r.play, ["spawn.swarmer"]);
  assert.deepEqual(spawnVoices(r.ids, pack).play, [], "already heard");
  r = spawnVoices(r.ids, [...pack, { id: 6, type: "eel" }, { id: 7, type: "spitter" }, { id: 8, type: "puffer" }, { id: 9, type: "boss" }]);
  assert.equal(r.play.length, 2);
  assert.ok(!r.play.includes("spawn.boss"));
  assert.deepEqual(spawnVoices(new Set(), [{ id: 1, type: "boss" }]).play, []);
});

test("ambient, breathing, spawn and presence recipes are quiet, valid and textured", () => {
  const names = ["amb.hum", "amb.servo", "amb.door", "amb.vent", "amb.arc", "amb.drip", "amb.clank", "breath.calm", "breath.strained", "boss.presence",
    "spawn.swarmer", "spawn.spitter", "spawn.puffer", "spawn.eel", "enemy.spit", "enemy.lunge"];
  for (const name of names) {
    for (const seed of [1, 2, 3]) {
      const vs = RECIPES[name]({}, seeded(seed));
      assert.ok(vs.length >= 2 && vs.length <= voiceBudget(name), name);
      for (const v of vs) assert.ok(isVoice(v), `${name}: ${JSON.stringify(v)}`);
      assert.ok(vs.some((v) => ["bubbles", "fizz", "thump", "groan", "breath", "chitter", "hiss"].includes(v.tag)), `${name} has texture`);
      // Synth voices stay under 0.06; a recorded clip's peak is a level for a whole clip (set against the measure table), so it gets more room.
      if (name.startsWith("amb.") || name === "boss.presence") assert.ok(vs.every((v) => v.kind === "sample" ? v.peak <= 0.15 && v.fallback.every((f) => f.peak <= 0.06) : v.peak <= 0.06), `${name} stays under the fight`);
    }
  }
  for (const name of ["breath.calm", "breath.strained"]) assert.ok(RECIPES[name]({}, seeded(1)).some((v) => v.tag === "breath" && v.bus === "suit"), name);
});

test("enemy attacks get a voice: a new shot spits, a new wind-up lunges, each heard once", () => {
  const shot = { x: 0 }, eel = { id: 3, mode: "windup" };
  let r = attackVoices({}, [], [shot]);
  assert.deepEqual(r.play, ["enemy.spit"]);
  assert.deepEqual(attackVoices(r.state, [], [shot]).play, [], "already heard");
  r = attackVoices(r.state, [eel, { id: 4, mode: "windup" }], [shot, { x: 1 }, { x: 2 }]);
  assert.deepEqual(r.play, ["enemy.spit", "enemy.lunge"], "one of each at most");
  assert.deepEqual(attackVoices(r.state, [eel], []).play, [], "the same wind-up stays quiet");
  assert.deepEqual(attackVoices(r.state, [{ id: 3, mode: "chase" }], []).play, []);
});

test("every sample voice names a clip in the kit, and no recipe reaches for the wooden ship", async () => {
  const { TEXTURES } = await import("../src/sound/textures.js");
  for (const [name, recipe] of Object.entries(RECIPES)) for (const seed of [1, 2]) for (const v of recipe({}, seeded(seed))) {
    if (v.kind === "sample") assert.ok(TEXTURES.includes(v.name), `${name}: ${v.name}`);
  }
  const all = Object.entries(RECIPES).flatMap(([, r]) => r({}, seeded(1)));
  assert.ok(!all.some((v) => /creak|groan|spitter|growl/.test(v.name ?? "")), "no wooden ship, no abomination recording");
  for (const clip of ["boss-scream", "boss-screech", "power-down"]) assert.ok(all.some((v) => v.name === clip), clip);
});
