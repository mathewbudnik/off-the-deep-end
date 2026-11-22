// Section doors (ROADMAP 3.1, docs/2026-11-16-section-doors-design.md): two seeded doors into floors 2-5, each a hazard and a reward.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DOORS, DOORS_ON, DOOR_KINDS, DOOR_FLOORS, doorsFor, doorLines, raisedTier } from "../src/doors.js";
const parked = DOORS_ON ? {} : { skip: "doors parked (doors.js DOORS_ON, 2026-11-22)" };
import { buildDay } from "../src/daily.js";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { createWorld, startTier, spawnEnemy } from "../src/world.js";
import { tickGrates, GRATE } from "../src/grates.js";
import { FINAL_TIER } from "../src/waves.js";
import { recordGame, replayLog } from "../src/runlog.js";
import { autopilot } from "../src/harness.js";
import { skipCue } from "./skip-cue.js";

const KEY = "2026-10-24", DT = 0.05, idle = { mx: 0, my: 0, dash: false };
const days = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10));

test("the doors: two different kinds per floor 2-5, seeded by the day; none into floor 1 or the boss floor", () => {
  assert.deepEqual(DOOR_KINDS, ["flooded", "vents", "quiet"]);
  assert.deepEqual(DOOR_FLOORS, [2, 3, 4, 5]);
  const seen = new Set();
  for (const key of days) {
    const day = buildDay(key);
    assert.equal(doorsFor(day, 1), null);
    assert.equal(doorsFor(day, FINAL_TIER), null);
    for (const f of DOOR_FLOORS) {
      const d = doorsFor(day, f);
      assert.equal(d.length, 2);
      assert.notEqual(d[0], d[1]);
      assert.deepEqual(doorsFor(buildDay(key), f), d, "the same day gives the same doors");
      seen.add(d.join("|"));
    }
  }
  assert.ok(seen.size >= 5, "pairs and their order vary across days");
});

test("VENTS never leads to a reel already at prismatic or mythic, where its reward would be nothing", () => {
  assert.equal(raisedTier("common"), "rare");
  assert.equal(raisedTier("rare"), "prismatic");
  assert.equal(raisedTier("prismatic"), "prismatic");
  assert.equal(raisedTier("mythic"), "mythic");
  let checked = 0;
  for (const key of days) {
    const day = buildDay(key);
    for (const f of DOOR_FLOORS) {
      const top = ["prismatic", "mythic"].includes(day.reelTiers[f - 1]);
      if (top) { checked++; assert.ok(!doorsFor(day, f).includes("vents"), `${key} floor ${f}`); }
    }
  }
  assert.ok(checked > 0, "some days have a top reel to check");
});

test("doorLines states each door's real numbers", () => {
  assert.deepEqual(doorLines("flooded", "rare"), { hazard: "foes +20% speed", reward: "+1 pod" });
  assert.deepEqual(doorLines("vents", "common"), { hazard: "a breach every 3.5 s", reward: "next reel RARE" });
  assert.deepEqual(doorLines("quiet", "rare"), { hazard: "no hazard", reward: "no reward" });
  assert.equal(DOORS.flooded.speed, 1.2);
  assert.equal(DOORS.vents.grateEvery, GRATE.every / 2);
});

const freshWorld = () => createWorld({ ...buildDay(KEY), props: false }, new Map([["fizzy-legs", 1]]), () => 0.5);

test("FLOODED: the floor's foes move 20% faster and one pick is banked from the start; the next floor is back to normal", () => {
  const w = freshWorld();
  startTier(w, 2, "flooded");
  assert.equal(w.door, "flooded");
  assert.equal(w.banked.length, 1, "the door's pod, banked");
  assert.equal(w.banked[0].source, "pod");
  assert.equal(spawnEnemy(w, "swarmer", 1, 1).speedMult, 1.2);
  w.banked = [];
  startTier(w, 3, null);
  assert.equal(w.door, null);
  assert.equal(w.banked.length, 0);
  assert.equal(spawnEnemy(w, "swarmer", 1, 1).speedMult, 1);
});

test("VENTS: a breach twice as often, and its pack comes on top of the stream; QUIET changes nothing", () => {
  const grateAfter = (door) => {
    const w = freshWorld();
    startTier(w, 2, door);
    skipCue(w);
    w.tierT = w.grateNext; w.spawnAcc = 0;
    tickGrates(w, 0, (type) => spawnEnemy(w, type, 1, 1));
    return { next: w.grateNext - GRATE.first, acc: w.spawnAcc, grate: !!w.grate };
  };
  const plain = grateAfter(null), vents = grateAfter("vents"), quiet = grateAfter("quiet");
  assert.ok(plain.grate && vents.grate, "a grate opened");
  assert.equal(plain.next, GRATE.every);
  assert.equal(vents.next, 3.5);
  assert.equal(plain.acc, -GRATE.pack, "the stream pays for a plain pack");
  assert.equal(vents.acc, 0, "VENTS packs are extra");
  assert.deepEqual(quiet, plain);
});

// A god-mode game up to the doors after reel `n`.
function toDoors(n, pick = 0) {
  const g = createGame(KEY, createStorage());
  g.dive(); g.release(g.day.draft[0]); skipCue(g.world);
  for (let i = 0; i < 1e5; i++) {
    g.world.bonusMaxHp = 1e9; g.world.player.hp = 1e9;
    if (g.state === "door") { if (g.world.tier === n) return g; g.takeDoor(pick); continue; }
    if (g.state === "reel") { g.takeReel(null); continue; }
    if (g.state === "pick") { g.takePick(null); continue; }
    g.step(DT, idle);
  }
  throw new Error("never reached the doors");
}

test("the game: reels 1-4 open the doors, takeDoor starts the floor through the one taken; reel 5 goes straight to the boss", parked, () => {
  const g = toDoors(1);
  assert.deepEqual(g.doors, doorsFor(g.day, 2));
  assert.equal(g.world.tier, 1);
  g.step(DT, idle);
  assert.equal(g.world.tier, 1, "nothing runs at the doors");
  const kind = g.doors[1];
  g.takeDoor(1);
  assert.equal(g.state, "fight");
  assert.equal(g.world.tier, 2);
  assert.equal(g.world.door, kind);
  assert.deepEqual(g.route, [kind]);
  assert.equal(g.doors, null);
  g.takeDoor(0);
  assert.equal(g.world.tier, 2, "takeDoor outside the doors does nothing");

  const five = toDoors(4);
  five.takeDoor(0);
  for (let i = 0; i < 1e5 && five.state !== "reel"; i++) { five.world.bonusMaxHp = 1e9; five.world.player.hp = 1e9; if (five.state === "pick") five.takePick(null); else five.step(DT, idle); }
  assert.equal(five.world.tier, 5);
  five.takeReel(null);
  assert.equal(five.state, "fight", "no doors before the boss floor");
  assert.equal(five.world.tier, FINAL_TIER);
  assert.equal(five.route.length, 4);
});

test("taking VENTS raises the next reel one rarity for this game only", parked, () => {
  for (const key of days) {
    const day = buildDay(key);
    const f = DOOR_FLOORS.find((x) => doorsFor(day, x).includes("vents"));
    if (!f) continue;
    const g = createGame(key, createStorage());
    g.dive(); g.release(g.day.draft[0]); skipCue(g.world);
    for (let i = 0; i < 1e5; i++) {
      g.world.bonusMaxHp = 1e9; g.world.player.hp = 1e9;
      if (g.state === "door") { const at = g.world.tier + 1; g.takeDoor(at === f ? g.doors.indexOf("vents") : 0); if (at === f) break; continue; }
      if (g.state === "reel") { g.takeReel(null); continue; }
      if (g.state === "pick") { g.takePick(null); continue; }
      g.step(DT, idle);
    }
    assert.equal(g.world.door, "vents");
    assert.equal(g.day.reelTiers[f - 1], raisedTier(day.reelTiers[f - 1]));
    assert.deepEqual(buildDay(key).reelTiers, day.reelTiers, "the day itself is untouched");
    return;
  }
  assert.fail("no day in range offers VENTS");
});

test("takeDoor is logged; a replay takes the same doors to the same result, which names them", parked, () => {
  const game = createGame(KEY, createStorage(), { rngSeed: 11 });
  const rec = recordGame(game, { simVersion: "test", rngSeed: 11 });
  game.dive(); game.release(game.day.draft[0]);
  for (let i = 0; i < 2e5 && game.state !== "result"; i++) {
    if (game.state === "dying") game.step(1 / 20, null);
    else if (game.state === "fight" || game.state === "endless") game.step(1 / 20, autopilot(game.world, (p) => p.offers[0]));
    else if (game.state === "pick") game.takePick(game.world.pendingPick.offers[0] ?? null);
    else if (game.state === "reel") game.takeReel(game.reelOffers[0]);
    else if (game.state === "door") game.takeDoor(1);
    else if (game.state === "finalChoice") game.chooseEndless(false);
  }
  const log = rec.log();
  const doorCalls = log.entries.filter((e) => e[0] === "a" && e[1] === "takeDoor");
  assert.ok(doorCalls.length >= 1 && doorCalls.every((e) => e[2] === 1));
  assert.equal(game.result.doors.length, doorCalls.length);
  assert.ok(game.result.doors.every((k) => DOOR_KINDS.includes(k)));
  const again = replayLog(log);
  assert.deepEqual(again.result, game.result);
});

test("the sim reads doors only through the day and the world; rngFor is its only randomness", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/doors.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /Math\.random|Date\(/);
  assert.match(src, /rngFor\(day\.seedKey \?\? day\.key, "doors" \+ floor\)/);
});

test("the door screen and the watch card show both doors with their real lines; the floor card names a risky door", parked, async () => {
  const { doorsModel } = await import("../src/ui/doors.js");
  const { pickCard } = await import("../src/ui/watch.js");
  const { cueText } = await import("../src/render/draw.js");
  const g = toDoors(1);
  const m = doorsModel(g);
  assert.equal(m.depth, 2);
  assert.deepEqual(m.doors.map((d) => d.kind), g.doors);
  for (const d of m.doors) assert.deepEqual({ hazard: d.hazard, reward: d.reward }, doorLines(d.kind, g.day.reelTiers[1]));
  const card = pickCard("takeDoor", 1, g);
  assert.equal(card.title, "DOOR TO DEPTH 2");
  assert.deepEqual(card.offers.map((o) => [o.name, o.picked]), [[DOORS[g.doors[0]].name, false], [DOORS[g.doors[1]].name, true]]);
  const w = freshWorld();
  startTier(w, 2, "vents");
  assert.equal(cueText(w).door, "VENTS");
  startTier(w, 3, "quiet");
  assert.equal(cueText(w).door, undefined, "a quiet door is not announced");
});

test("main.js shows the door screen and takes the door through the game", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(src, /shown === "door"\) \{[^\n]*\n\s*screen = showDoors\(ui, doorsModel\(game\), \(i\) => \{ game\.takeDoor\(i\);/);
  const ui = readFileSync(new URL("../src/ui/doors.js", import.meta.url), "utf8");
  assert.doesNotMatch(ui.replace(/^\/\/.*$/gm, ""), /best|recommend|suggest/i, "no hints on the doors");
});
