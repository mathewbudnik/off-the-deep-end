// The daily mutation and the epithets (movesets design 2026-11-04 §5.1, §5.3, slices M6 and M7): each day's boss has one twist
// from its own four, the same for everyone that day, named on the entrance band under its epithet. Endless bosses have none.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update, bossStrain, ENTRANCE_SECONDS, FIRST_MEET_HOLD } from "../src/world.js";
import { EPITHETS, MUTATIONS, bossForDay, mutationForDay } from "../src/bosses.js";
import { buildDay } from "../src/daily.js";
import { rngFor, dayKey } from "../src/rng.js";
import { FINAL_TIER } from "../src/waves.js";
import { WARDEN, wardenTune } from "../src/warden.js";
import { AMALGAM, amalgamTune, startAmalgamMove } from "../src/tentacles.js";
import { LENS, lensTune, startLensMove } from "../src/lens.js";
import { endlessTune } from "../src/endless_boss_attacks.js";
import { bossCard } from "../src/render/draw.js";
import { STRAIN_NAMES } from "../src/ui/result.js";
import { skipCue } from "./skip-cue.js";

const SENTINEL = "2026-10-26", HIVE = "2026-10-27", PRISM = "2026-10-28", DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };
const days = (n) => Array.from({ length: n }, (_, i) => dayKey(new Date(2026, 6, 1 + i)));

function bossFloor(key, { firstMeet = false } = {}) {
  const day = { ...buildDay(key), firstMeet };
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  startTier(w, FINAL_TIER); skipCue(w);
  w.plan = { ...w.plan, spawnRate: () => 0 };
  w.bonusMaxHp = 1e9; update(w, DT, idle); w.player.hp = w.player.maxHp;
  return w;
}
const bossOf = (w) => w.enemies.find((e) => e.type === "boss");
const tick = (w) => { const b = bossOf(w); if (b) b.hp = b.maxHp; w.player.hp = w.player.maxHp; update(w, DT, idle); };
function untilSpawn(w) {
  for (let i = 0; i < 15 / DT && !bossOf(w); i++) tick(w);
  assert.ok(bossOf(w), "the boss is up");
  return bossOf(w);
}
function untilFight(w, key) {
  for (let i = 0; i < 15 / DT && !(bossOf(w)?.[key] && w.state === "fight"); i++) tick(w);
  assert.ok(bossOf(w)?.[key], `the boss is fighting (${key})`);
  return bossOf(w);
}
// Gives the boss one mutation by id (or none), as if the day had rolled it.
function mutate(b, id) {
  b.boss.mutation = id ? MUTATIONS[b.boss.strainId].find((m) => m.id === id) : null;
  b.tune = undefined;
  return b;
}

test("the test days are what they claim", () => {
  assert.equal(bossForDay(SENTINEL), "sentinel");
  assert.equal(bossForDay(HIVE), "hive_mother");
  assert.equal(bossForDay(PRISM), "prism_core");
});

test("each daily boss has four mutations, each changing only constants its own moves read", () => {
  const base = { sentinel: wardenTune({ boss: {} }), hive_mother: amalgamTune({ boss: {} }), prism_core: lensTune({ boss: {} }),
    ...Object.fromEntries(["dread_maw", "pyroclast", "vector", "rime_stalker"].map((id) => [id, endlessTune({ boss: { strainId: id } })])) };
  assert.deepEqual(Object.keys(MUTATIONS).sort(), Object.keys(STRAIN_NAMES).sort(), "every boss has its mutations");
  for (const [strain, list] of Object.entries(MUTATIONS)) {
    assert.equal(list.length, 4, strain);
    assert.equal(new Set(list.map((m) => m.id)).size, 4, `${strain}: ids are unique`);
    for (const m of list) {
      assert.match(m.name, /^[A-Z ]+$/, `${m.id}: a name in capitals, words only`);
      for (const [k, v] of Object.entries(m.set)) {
        assert.ok(k in base[strain], `${m.id}: ${k} is one of its boss's constants`);
        assert.notEqual(v, base[strain][k], `${m.id}: ${k} changes something`);
      }
    }
  }
});

test("the day's mutation is seeded from the day: the same every time, one of its own boss's, and all four turn up", () => {
  const seen = {};
  for (const key of days(120)) {
    const m = mutationForDay(key);
    assert.equal(mutationForDay(key), m, "the same for everyone that day");
    assert.ok(MUTATIONS[bossForDay(key)].includes(m), `${key}: one of its own boss's`);
    (seen[bossForDay(key)] ??= new Set()).add(m.id);
  }
  for (const strain of Object.keys(MUTATIONS)) assert.equal(seen[strain].size, 4, `${strain}: all four within 120 days`);
});

test("a daily boss spawns with the day's mutation; an endless boss has none", () => {
  const w = bossFloor(SENTINEL), b = untilSpawn(w);
  assert.equal(b.boss.mutation, mutationForDay(SENTINEL));
  const e = bossFloor(SENTINEL);
  e.endless = true;
  assert.equal(bossStrain(e), "sentinel", "the first endless boss is the Sentinel");
  const eb = untilSpawn(e);
  assert.equal(eb.boss.mutation, undefined);
});

test("bossStrain: the day's boss on a daily run, every strain in turn in endless", () => {
  for (const key of [SENTINEL, HIVE, PRISM]) assert.equal(bossStrain({ endless: false, day: { key } }), bossForDay(key));
  const cycle = Array.from({ length: 8 }, (_, i) => bossStrain({ endless: true, bossesBeaten: i, day: { key: SENTINEL } }));
  assert.deepEqual(cycle, ["sentinel", "hive_mother", "prism_core", "dread_maw", "pyroclast", "vector", "rime_stalker", "sentinel"]);
});

test("the entrance band names the boss, its epithet and today's mutation", () => {
  const w = bossFloor(HIVE), b = untilSpawn(w);
  assert.equal(w.state, "cue");
  const card = bossCard(w);
  assert.equal(card.name, STRAIN_NAMES.hive_mother);
  assert.equal(card.epithet, EPITHETS.hive_mother);
  assert.equal(card.mutation, b.boss.mutation.name);
  mutate(b, null);
  assert.equal(bossCard(w).mutation, null, "no mutation, no line");
  for (const strain of Object.keys(STRAIN_NAMES)) assert.ok(EPITHETS[strain], `${strain} has an epithet`);
});

test("the first meeting holds the entrance band FIRST_MEET_HOLD longer", () => {
  for (const firstMeet of [false, true]) {
    const w = bossFloor(SENTINEL, { firstMeet });
    untilSpawn(w);
    assert.equal(w.cue.kind, "entrance");
    assert.ok(Math.abs(w.cue.total - (ENTRANCE_SECONDS + (firstMeet ? FIRST_MEET_HOLD : 0))) < 1e-9);
  }
});

test("Twin Charge: a charge runs twice before the Warden is stunned", () => {
  for (const [id, runs] of [[null, 1], ["twin_charge", 2]]) {
    const w = bossFloor(SENTINEL), b = mutate(untilFight(w, "warden"), id);
    Object.assign(b.warden, { phase: "brace", kind: "charge", left: wardenTune(b).chargeRepeat, t: 0, locked: false });
    b.busy = true;
    let charges = 0, was = "brace";
    for (let i = 0; i < 6 / DT && b.warden.phase !== "stunned"; i++) {
      tick(w);
      if (b.warden.phase === "charge" && was !== "charge") charges++;
      was = b.warden.phase;
    }
    assert.equal(b.warden.phase, "stunned");
    assert.equal(charges, runs, `${id ?? "base"}: ${runs} charge(s)`);
  }
});

test("Iron Rain, Teeming Brood and Third Crystal throw more of their pieces", () => {
  const counts = (key, flag, id, startMove, type) => {
    const w = bossFloor(key), b = mutate(untilFight(w, flag), id);
    startMove(w, b);
    for (let i = 0; i < 3 / DT && !w.props.some((q) => q.type === type); i++) tick(w);
    return w.props.filter((q) => q.type === type).length;
  };
  const warden = (id) => { // the diver kept far away, so the range rule throws plates
    const w = bossFloor(SENTINEL), b = mutate(untilFight(w, "warden"), id);
    b.warden.t = 0;
    for (let i = 0; i < 4 / DT && !w.props.some((q) => q.type === "plate"); i++) { w.player.x = b.x; w.player.y = Math.min(780, b.y + 300); tick(w); }
    return w.props.filter((q) => q.type === "plate").length;
  };
  assert.equal(warden(null), WARDEN.plates);
  assert.equal(warden("iron_rain"), 5);
  const amalgam = (id) => counts(HIVE, "amalgam", id, (w, b) => startAmalgamMove(w, b, "sacs"), "sac");
  assert.equal(amalgam(null), AMALGAM.sacs);
  assert.equal(amalgam("teeming_brood"), 5);
  const lens = (id) => counts(PRISM, "lens", id, (w, b) => startLensMove(w, b, "refract"), "crystal");
  assert.equal(lens(null), LENS.crystals);
  assert.equal(lens("third_crystal"), 3);
});
