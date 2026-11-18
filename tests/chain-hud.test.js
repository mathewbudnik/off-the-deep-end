// The chain and score on the fight HUD (src/render/chain.js, score S1): what the HUD reads, the stage-change feel, and the +points.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHAIN, KILL_POINTS, createScore, scoreKill } from "../src/score.js";
import { chainHud, chainFeel, showPoints, stageColour, POINTS_MIN } from "../src/render/chain.js";
import { createFx, fxEvents, fxUpdate } from "../src/render/fx.js";
import { PALETTE } from "../src/render/palette.js";

const world = (over = {}) => ({ t: 0, tier: 1, tierT: 0, endless: false, heartsLost: 0, tiersSurvived: 0, layersBroken: 0, eventsWon: 0, clearTime: null, bossesBeaten: 0, score: createScore(), ...over });

test("the HUD reads the score, the multiplier, the fill toward the next stage and the time left on the chain", () => {
  const w = world();
  for (let i = 0; i < CHAIN.per + 5; i++) scoreKill(w, { type: "swarmer" });
  w.t = CHAIN.timer / 2;
  const h = chainHud(w);
  assert.equal(h.stage, 1);
  assert.equal(h.mult, CHAIN.stages[1]);
  assert.equal(h.fill, 5 / CHAIN.per);
  assert.equal(h.timer, 0.5);
  assert.equal(h.score, w.score.combat);
  assert.equal(h.top, false);
  w.score.stage = CHAIN.stages.length - 1;
  assert.equal(chainHud(w).fill, 1, "the top stage is a full vial");
  assert.equal(chainHud({ ...w, score: null }), null);
});

test("chainFeel: a stage up, a break when a heart is lost, a quiet drop when the timer runs out; a new world resets silently", () => {
  const memo = {}, w = world();
  assert.deepEqual(chainFeel(memo, w), { up: false, broke: false, drop: false });
  w.score.stage = 2;
  assert.equal(chainFeel(memo, w).up, true);
  w.score.stage = 1; w.heartsLost = 1;
  assert.deepEqual(chainFeel(memo, w), { up: false, broke: true, drop: false });
  w.score.stage = 0;
  assert.deepEqual(chainFeel(memo, w), { up: false, broke: false, drop: true });
  const next = world(); next.score.stage = 3;
  assert.deepEqual(chainFeel(memo, next), { up: false, broke: false, drop: false }, "a new world is not a stage up");
});

test("a kill event carries its points, and only big kills float them", () => {
  const w = world();
  assert.equal(scoreKill(w, { type: "puffer" }), KILL_POINTS.puffer);
  assert.equal(scoreKill({ score: null }, { type: "puffer" }), 0);
  assert.equal(showPoints(POINTS_MIN - 1), false);
  assert.equal(showPoints(POINTS_MIN), true);
  assert.equal(showPoints(undefined), false);
  assert.match(readFileSync(new URL("../src/combat.js", import.meta.url), "utf8"), /const pts = scoreKill\(world, enemy\)[^\n]*\n[^\n]*events\.kills\?\.push\(\{[^}]*pts \}\)/);
});

test("+points float and fade; reduce effects and the numbers setting hide them", () => {
  const kills = [{ x: 50, y: 50, type: "puffer", pts: 75 }, { x: 60, y: 60, type: "swarmer", pts: 10 }];
  const run = (flags) => {
    const fx = Object.assign(createFx(1), flags), w = { events: { kills: kills.map((k) => ({ ...k })), dash: [], cleared: [], heal: [], hurt: [], layerBreak: [], blasts: [], pod: [], grate: [] }, score: { stage: 2 }, enemies: [], player: { x: 0, y: 0 } };
    fxEvents(fx, w);
    return fx;
  };
  const fx = run({});
  assert.equal(fx.points.length, 1, "the swarmer's 10 stays quiet");
  assert.equal(fx.points[0].pts, 75);
  assert.equal(fx.points[0].stage, 2);
  fxUpdate(fx, 1, { enemies: [], events: {}, player: { x: 0, y: 0 } });
  assert.equal(fx.points.length, 0, "gone within a second");
  assert.equal(run({ low: true }).points.length, 0);
  assert.equal(run({ noNumbers: true }).points.length, 0);
});

test("the stage colours warm stage by stage and never use the diver's mint or danger yellow", () => {
  const lum = (hex) => [1, 3, 5].reduce((s, i, j) => s + parseInt(hex.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][j], 0);
  for (let s = 0; s < CHAIN.stages.length; s++) {
    assert.notEqual(stageColour(s).toUpperCase(), PALETTE.hero.main.toUpperCase());
    assert.notEqual(stageColour(s).toUpperCase(), "#F4E04D");
  }
  assert.ok(lum(stageColour(CHAIN.stages.length - 1)) > lum(stageColour(0)));
});
