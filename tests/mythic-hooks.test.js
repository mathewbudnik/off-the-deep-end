// Mythic art hooks (docs/2026-11-07-art-brief-mythics.md): each moment pushes its one-shot sheet on world.events.mythic,
// and every sheet the sim can push has a placeholder in render/mythic-fx.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, refreshStats, update, RECALL_TIME } from "../src/world.js";
import { onKill, tickEffects, onDash, resolveHit } from "../src/combat.js";
import { SHOTS, vortexStage } from "../src/render/mythic-fx.js";
import { getAugment } from "../src/augments.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60, idle = { mx: 0, my: 0, dash: false };
const quiet = (owned) => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map(owned), rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.shots = [];
  refreshStats(w); w.player.hp = w.player.maxHp;
  return w;
};
const sheets = (w) => w.events.mythic.map((m) => m.sheet);
const grunt = (w, over = {}) => Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + 40, y: w.player.y, speedMult: 0, ...over });

test("every sheet the sim pushes has a placeholder, with a life", () => {
  for (const [sheet, def] of Object.entries(SHOTS)) assert.ok(def.life > 0 && typeof def.ph === "function", sheet);
});

test("burps: a hole opens and closes with its hooks, and its stage sheet follows the radius", () => {
  const w = quiet([["black-hole-burps", 1]]);
  w.rng = () => 0;
  const dead = grunt(w, { hp: 0 }); onKill(w, dead, "hit");
  assert.ok(sheets(w).includes("fx/gut_vortex_open"));
  tickEffects(w, getAugment("black-hole-burps").hooks[0].dur + 0.1);
  assert.ok(sheets(w).includes("fx/gut_vortex_close"));
  assert.deepEqual([vortexStage(35), vortexStage(75), vortexStage(110)], ["fx/gut_vortex_s", "fx/gut_vortex_m", "fx/gut_vortex_l"]);
});

test("pact: trigger, a heal each second, then the end", () => {
  const w = quiet([["immortal-meat-pact", 1]]);
  w.player.hp = 1;
  grunt(w, { x: w.player.x });
  update(w, DT, idle);
  assert.ok(sheets(w).includes("fx/frenzy_trigger"));
  w.enemies = [];
  for (let i = 0; i < 6 / DT; i++) update(w, DT, idle);
  assert.ok(sheets(w).filter((s) => s === "fx/frenzy_heal").length >= 2); // one heart every 2 s (item pass I2b; was every 1 s)
  assert.ok(sheets(w).includes("fx/frenzy_end"));
});

test("echo and midas: a hit echoes, a kill gilds a foe, a gilded death bursts gold", () => {
  const w = quiet([["echo-of-violence", 1], ["midas-apocalypse", 1]]);
  const t = grunt(w, { hp: 1e6, maxHp: 1e6 });
  resolveHit({ stats: w.stats, owned: w.owned, rng: () => 0.99 }, t, 10, w);
  assert.ok(sheets(w).includes("fx/echo_hit"));
  onKill(w, grunt(w, { hp: 0 }), "hit");
  assert.ok(sheets(w).includes("fx/gild_on"));
  t.hp = 0; onKill(w, t, "hit");
  assert.ok(sheets(w).includes("fx/midas_burst"));
});

test("shadow legion: clones rise on the dash and fade at the end", () => {
  const w = quiet([["shadow-legion", 1]]);
  onDash(w);
  assert.equal(sheets(w).filter((s) => s === "fx/clone_rise").length, 3);
  tickEffects(w, 7);
  assert.equal(sheets(w).filter((s) => s === "fx/clone_fade").length, 3);
});

test("bloodrush and rift: cut, refresh, rift open, recall cut and arrival", () => {
  const w = quiet([["bloodrush", 1], ["rewind-rift", 1]]);
  grunt(w, { hp: 25, maxHp: 25 });
  update(w, DT, { mx: 1, my: 0, dash: true });
  for (let i = 0; i < 12; i++) update(w, DT, { mx: 1, my: 0, dash: false }); // the dash follows the stick: hold it through the grunt
  for (let i = 0; i < 20; i++) update(w, DT, { mx: 0, my: 1, dash: false });
  assert.ok(["fx/rush_slash", "fx/rush_refresh", "fx/rift_open"].every((s) => sheets(w).includes(s)), sheets(w).join());
  const o = w.rift ?? w.recall?.from, d = Math.hypot(o.x - w.player.x, o.y - w.player.y) || 1, aim = { mx: (o.x - w.player.x) / d, my: (o.y - w.player.y) / d };
  grunt(w, { x: w.player.x + aim.mx * 10, y: w.player.y + aim.my * 10, hp: 1e6, maxHp: 1e6 });
  update(w, DT, { ...aim, dash: true }); // only a dash aimed back at the rift rewinds (dash synergy 2026-11-12)
  for (let t = 0; t < RECALL_TIME + 0.1; t += DT) update(w, DT, idle);
  assert.ok(sheets(w).includes("fx/recall_cut") && sheets(w).includes("fx/recall_arrive"), sheets(w).join());
});
