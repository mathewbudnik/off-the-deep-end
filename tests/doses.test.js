// Contaminated doses (ROADMAP 3.2, docs/2026-11-16-contaminated-doses-design.md): once or twice a run a reel card arrives at L3 for a cost.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DOSE_COSTS, DOSE_LEVEL, doseReels, doseFor } from "../src/doses.js";
import { buildDay } from "../src/daily.js";
import { getAugment } from "../src/augments.js";
import { reelOffers, reelGain } from "../src/offers.js";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { refreshStats } from "../src/world.js";
import { FINAL_TIER } from "../src/waves.js";
import { recordGame, replayLog } from "../src/runlog.js";
import { autopilot } from "../src/harness.js";
import { cueText } from "../src/render/draw.js";
import { skipCue } from "./skip-cue.js";

const DT = 0.05, idle = { mx: 0, my: 0, dash: false };
const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 8, 1 + i)).toISOString().slice(0, 10));

test("each day has 1 or 2 doses, on reels 2-5, seeded; reel 5 always costs a heart", () => {
  const counts = new Set(), costs = new Set();
  for (const key of days) {
    const r = doseReels(buildDay(key));
    assert.deepEqual(r, doseReels(buildDay(key)), "same day, same doses");
    const reels = Object.keys(r).map(Number);
    counts.add(reels.length);
    assert.ok(reels.length >= 1 && reels.length <= 2);
    for (const n of reels) {
      assert.ok(n >= 2 && n <= 5, `${key} reel ${n}`);
      assert.ok(r[n] in DOSE_COSTS);
      costs.add(r[n]);
      if (n === 5) assert.equal(r[n], "heart");
    }
  }
  assert.deepEqual([...counts].sort(), [1, 2]);
  assert.deepEqual([...costs].sort(), ["dash", "heart"]);
  assert.deepEqual(DOSE_COSTS, { heart: "-1 MAX HEART", dash: "NO DASH NEXT DEPTH" });
});

test("the contaminated card is one of the offers, a real jump to L3, never mythic, and none on a mythic reel", () => {
  let found = 0;
  for (const key of days) {
    const day = buildDay(key);
    for (const n of Object.keys(doseReels(day)).map(Number)) {
      const owned = new Map([[day.draft[0], 1]]), picks = [day.draft[0]];
      const offers = reelOffers(day, picks, n, owned);
      const d = doseFor(day, n, offers, owned, picks, 0, (id) => reelGain(day, n, id));
      if (day.reelTiers[n - 1] === "mythic") { assert.equal(d, null); continue; }
      if (!d) continue;
      found++;
      assert.ok(offers.includes(d.id));
      assert.notEqual(getAugment(d.id).tier, "mythic");
      assert.ok((owned.get(d.id) || 0) + reelGain(day, n, d.id) < DOSE_LEVEL, "a dose is always a real jump");
      assert.deepEqual(doseFor(day, n, offers, owned, picks, 0, (id) => reelGain(day, n, id)), d);
    }
    assert.equal(doseFor(day, 1, reelOffers(day, [], 1, new Map()), new Map()), null, "reel 1 is always clean");
  }
  assert.ok(found > 20);
});

// A god-mode game at the first reel that carries a dose.
function toDose(key) {
  const g = createGame(key, createStorage());
  g.dive(); g.release(g.day.draft[0]); skipCue(g.world);
  for (let i = 0; i < 2e5; i++) {
    g.world.bonusMaxHp = 1e9; g.world.player.hp = 1e9;
    if (g.state === "reel") { if (g.reelDose) { g.world.bonusMaxHp = 0; refreshStats(g.world); return g; } g.takeReel(null); continue; }
    if (g.state === "door") { g.takeDoor(0); continue; }
    if (g.state === "pick") { g.takePick(null); continue; }
    if (g.state === "finalChoice") return null;
    g.step(DT, idle);
  }
  return null;
}
const doseDay = (cost) => days.find((k) => { const r = doseReels(buildDay(k)); const n = Object.keys(r).map(Number).sort()[0]; return n < 5 && r[n] === cost && toDose(k)?.reelDose?.cost === cost; });

test("taking a heart dose: the card at L3, one max heart gone for the rest of the run (never below 1)", () => {
  const g = toDose(doseDay("heart"));
  const w = g.world, before = w.player.maxHp, d = g.reelDose, n = w.tier;
  g.takeReel(d.id);
  assert.equal(g.owned.get(d.id), DOSE_LEVEL);
  assert.equal(w.player.maxHp, before - 1);
  assert.deepEqual(w.doses, [{ id: d.id, cost: "heart", reel: n }]);
  assert.equal(g.reelDose, null);
  if (g.state === "door") g.takeDoor(0);
  assert.equal(w.player.maxHp, before - 1, "it stays");
  w.taintHp = 99; refreshStats(w);
  assert.equal(w.player.maxHp, 1, "never below one heart");
});

test("taking a dash dose: no dash on the next depth only, and the depth card says so", () => {
  const g = toDose(doseDay("dash"));
  const w = g.world, n = w.tier;
  g.takeReel(g.reelDose.id);
  assert.equal(w.dashLockTier, n + 1);
  if (g.state === "door") g.takeDoor(0);
  assert.equal(w.tier, n + 1);
  assert.equal(cueText(w).lock, "NO DASH");
  skipCue(w);
  const dashes = w.dashCount;
  g.step(DT, { mx: 1, my: 0, dash: true });
  assert.equal(w.dashCount, dashes, "the dash does nothing");
  for (let i = 0; i < 2e5 && w.tier === n + 1; i++) {
    w.bonusMaxHp = 1e9; w.player.hp = 1e9;
    if (g.state === "reel") g.takeReel(null); else if (g.state === "door") g.takeDoor(0); else if (g.state === "pick") g.takePick(null); else g.step(DT, idle);
  }
  skipCue(w);
  g.step(DT, { mx: 0, my: 0, dash: false });
  g.step(DT, { mx: 1, my: 0, dash: true });
  assert.equal(w.dashCount, dashes + 1, "the depth after dashes again");
  assert.equal(cueText({ ...w, state: "cue", cue: { kind: "floor", left: 1, total: 2 } }).lock, undefined);
});

test("skipping the reel or taking another card costs nothing; a reroll redraws the dose", () => {
  const key = doseDay("heart");
  const a = toDose(key), before = a.world.player.maxHp;
  a.takeReel(null);
  assert.equal(a.world.player.maxHp, before);
  assert.deepEqual(a.world.doses, []);
  const b = toDose(key), other = b.reelOffers.find((id) => id !== b.reelDose.id);
  b.takeReel(other);
  assert.equal(b.world.taintHp, 0);
  assert.ok((b.owned.get(other) || 0) < DOSE_LEVEL || reelGain(b.day, b.world.tier, other) >= 2);
  const c = toDose(key), first = c.reelDose;
  if (c.reroll()) assert.ok(c.reelDose === null || c.reelOffers.includes(c.reelDose.id), "the dose sits on a card of the new reel");
  assert.ok(first);
});

test("a dose is part of the run log: a replay takes it to the same result, which names it", () => {
  const key = doseDay("heart");
  const game = createGame(key, createStorage(), { rngSeed: 5 });
  const rec = recordGame(game, { simVersion: "test", rngSeed: 5 });
  game.dive(); game.release(game.day.draft[0]);
  for (let i = 0; i < 2e5 && game.state !== "result"; i++) {
    if (game.state === "dying") game.step(1 / 20, null);
    else if (game.state === "fight" || game.state === "endless") game.step(1 / 20, autopilot(game.world, (p) => p.offers[0]));
    else if (game.state === "pick") game.takePick(game.world.pendingPick.offers[0] ?? null);
    else if (game.state === "reel") game.takeReel(game.reelDose?.id ?? game.reelOffers[0]);
    else if (game.state === "door") game.takeDoor(0);
    else if (game.state === "finalChoice") game.chooseEndless(false);
  }
  assert.ok(game.result.doses.length >= 1 || game.result.tierReached < FINAL_TIER, "a dose taken when its reel was reached");
  assert.deepEqual(replayLog(rec.log()).result, game.result);
});

test("main.js shows the dose on its card; the dispensary draws its cost; the sim stays seeded", () => {
  const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(main, /d\?\.id === id \? \{ \.\.\.c, gain: DOSE_LEVEL - \(game\.owned\.get\(id\) \|\| 0\), dose: DOSE_COSTS\[d\.cost\] \}/);
  const disp = readFileSync(new URL("../src/ui/dispensary.js", import.meta.url), "utf8");
  assert.match(disp, /if \(o\.dose\) T\("CONTAMINATED: " \+ o\.dose/);
  const src = readFileSync(new URL("../src/doses.js", import.meta.url), "utf8");
  assert.doesNotMatch(src, /Math\.random|Date\(/);
});
