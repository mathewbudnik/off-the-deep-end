import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { FINAL_TIER } from "../src/waves.js";
import { rewardOffers } from "../src/offers.js";
import { landPod, tickPod } from "../src/pods.js";
import { skipCue } from "./skip-cue.js";

const KEY = "2026-10-24";
const DT = 0.05;
const idle = { mx: 0, my: 0, dash: false };

// A game that has dived and released: lab -> fight with the first draft card as the opening pick.
function started(storage = createStorage()) {
  const g = createGame(KEY, storage);
  g.dive();
  g.release(g.day.draft[0]);
  skipCue(g.world);
  return g;
}

// Plays a god-mode run (huge max hp) up to the given state.
function playTo(game, target, guard = 40000) {
  game.world.bonusMaxHp = 1e9; game.world.player.hp = 1e9;
  for (let i = 0; i < guard && game.state !== target; i++) {
    if (game.state === "pick") { game.takePick(null); continue; }
    if (game.state === "reel") { game.takeReel(null); continue; }
    if (game.state === "door") { game.takeDoor(0); game.world.bonusMaxHp = 1e9; game.world.player.hp = 1e9; continue; }
    if (game.state === "finalChoice" || game.state === "reward") break; // callers choose
    for (const e of game.world.enemies) if (e.type === "boss") e.hp = 0; // keep the test fast
    game.step(DT, idle);
  }
  assert.equal(game.state, target);
}

// God-mode run through the day's boss into endless, then on to the first endless boss (tier 13), leaving the game at finalChoice.
function playToEndlessBossClear(game) {
  playTo(game, "finalChoice");
  game.chooseEndless(true);
  const w = game.world;
  w.bonusMaxHp = 1e9; w.player.hp = 1e9;
  for (let i = 0; i < 40000 && (game.state === "endless" || game.state === "pick"); i++) {
    if (game.state === "pick") { game.takePick(null); continue; } // endless challenges can pay a bonus pick
    for (const e of w.enemies) if (e.type === "boss") e.hp = 0;
    game.step(DT, idle);
  }
  assert.equal(game.state, "finalChoice");
}

// Plays a mortal run (no god mode) until the result screen, skipping reels.
function playToResult(game, guard = 60000) {
  for (let i = 0; i < guard && game.state !== "result"; i++) {
    if (game.state === "reel") game.takeReel(null); else if (game.state === "door") game.takeDoor(0); else if (game.state === "pick") game.takePick(null); else game.step(DT, idle);
  }
  assert.equal(game.state, "result");
}

test("new game starts at briefing; dive goes to lab; release(id) spends the attempt and starts tier 1 owning id at L1", () => {
  const storage = createStorage();
  const g = createGame(KEY, storage);
  assert.equal(g.state, "briefing");
  g.release(g.day.draft[0]); // not allowed before dive
  assert.equal(g.state, "briefing");
  assert.equal(storage.getAttempt(KEY), null);
  g.dive();
  assert.equal(g.state, "lab");
  g.release(g.day.draft[0]);
  assert.equal(g.state, "fight");
  assert.equal(g.world.tier, 1);
  assert.equal(g.owned.get(g.day.draft[0]), 1);
  assert.equal(g.owned.size, 1);
  const g2 = createGame(KEY, storage);
  assert.equal(g2.state, "locked");
  assert.equal(g2.abandoned, true);
  assert.equal(g2.result, null);
});

test("dive does not spend the attempt", () => {
  const storage = createStorage();
  const g = createGame(KEY, storage);
  g.dive();
  assert.equal(storage.getAttempt(KEY), null);
  assert.equal(createGame(KEY, storage).state, "briefing");
});

test("release with an id outside the draft starts tier 1 with nothing owned", () => {
  const g = createGame(KEY, createStorage());
  g.dive();
  g.release("not-in-the-draft");
  assert.equal(g.state, "fight");
  assert.equal(g.owned.size, 0);
  g.step(DT, idle);
});

test("death goes to result, saves it, and a reload is locked with that result", () => {
  const storage = createStorage();
  const g = started(storage);
  playToResult(g);
  assert.equal(g.result.cleared, false);
  assert.equal(g.result.key, KEY);
  const g2 = createGame(KEY, storage);
  assert.equal(g2.state, "locked");
  assert.deepEqual(g2.result, g.result);
  assert.notEqual(g2.abandoned, true);
});

test("tier clear goes to reel; takeReel(id) starts the next tier and logs the pick", () => {
  const g = started();
  playTo(g, "reel");
  assert.equal(g.world.tier, 1);
  assert.ok(g.reelOffers.length >= 1 && g.reelOffers.length <= 3);
  const offered = [...g.reelOffers], first = offered[0];
  g.takeReel(first);
  assert.equal(g.state, "door", "reel 1 leads to the section doors");
  assert.equal(g.world.tier, 1);
  g.takeDoor(0);
  assert.equal(g.state, "fight");
  assert.equal(g.world.tier, 2);
  assert.equal(g.owned.get(first), 1);
  assert.deepEqual(g.world.pickLog.at(-1), { source: "reel", offers: offered, pick: first });
});

test("takeReel(null) logs a skip and continues", () => {
  const g = started();
  playTo(g, "reel");
  g.takeReel(null);
  g.takeDoor(1);
  assert.equal(g.state, "fight");
  assert.equal(g.world.tier, 2);
  assert.equal(g.world.pickLog.at(-1).pick, null);
  assert.equal(g.world.pickLog.at(-1).source, "reel");
  assert.equal(g.owned.size, 1);
});

test("takeReel with an id not offered is a skip; takeReel twice advances one tier only", () => {
  const g = started();
  playTo(g, "reel");
  g.reelOffers = [g.day.draft[1]];
  g.takeReel(g.day.draft[2]);
  assert.equal(g.owned.has(g.day.draft[2]), false);
  g.takeReel(null);
  g.takeDoor(0); g.takeDoor(0);
  assert.equal(g.world.tier, 2);
});

test("picks and pickLog record draft then reel picks in order", () => {
  const g = started();
  const [a, b] = g.day.draft;
  playTo(g, "reel");
  g.reelOffers = [b, a];
  g.takeReel(b);
  playTo(g, "reel");
  g.reelOffers = [a];
  g.takeReel(a);
  const w = g.world;
  assert.deepEqual(w.picks, [a, b, a]);
  assert.deepEqual(w.pickLog.map((p) => p.source), ["draft", "reel", "reel"]);
  assert.deepEqual(w.pickLog[0], { source: "draft", offers: g.day.draft, pick: a });
  assert.equal(g.owned.get(a), 2);
});

test("End after the day's boss gives a cleared result without endless", () => {
  const g = started();
  playTo(g, "finalChoice");
  assert.equal(g.world.tier, FINAL_TIER);
  g.chooseEndless(false);
  assert.equal(g.state, "result");
  assert.equal(g.result.cleared, true);
  assert.equal(g.result.endless, undefined);
  assert.equal(g.result.tierReached, FINAL_TIER);
  assert.ok(g.result.clearTime > 0);
});

test("Continue enters endless; dying gives result.endless {tier, bosses: 1}", () => {
  const storage = createStorage();
  const g = started(storage);
  playTo(g, "finalChoice");
  g.chooseEndless(true);
  assert.equal(g.state, "endless");
  g.world.bonusMaxHp = 0;
  for (let i = 0; i < 20000 && (g.state === "endless" || g.state === "dying"); i++) g.step(DT, idle);
  assert.equal(g.state, "result");
  assert.equal(g.result.cleared, true);
  assert.deepEqual(g.result.endless, { tier: g.world.tier, bosses: 1 });
  assert.equal(g.result.tierReached, g.world.tier);
  assert.equal(storage.getAttempt(KEY).result.cleared, true);
});

test("after an endless boss: Continue opens reward with <=3 offers, takeReward levels the pick and heals 2 hearts", () => {
  const g = started();
  playToEndlessBossClear(g);
  assert.equal(g.world.bossesBeaten, 2);
  g.chooseEndless(true);
  assert.equal(g.state, "reward");
  assert.ok(g.rewardOffers.length >= 1 && g.rewardOffers.length <= 3);
  const id = g.rewardOffers[0], before = g.owned.get(id) || 0, tier = g.world.tier;
  const p = g.world.player;
  p.hp = 1; g.world.bonusMaxHp = 0;
  g.takeReward(id);
  assert.equal(g.owned.get(id), before + 1);
  assert.equal(g.state, "endless");
  assert.equal(g.world.tier, tier + 1);
  assert.equal(g.world.state, "fight");
  assert.equal(p.hp, 3);
});

test("takeReward(null) still heals and resumes", () => {
  const g = started();
  playToEndlessBossClear(g);
  g.chooseEndless(true);
  const owned = new Map(g.owned), p = g.world.player;
  p.maxHp = 5; p.hp = 1;
  g.takeReward(null);
  assert.deepEqual(g.owned, owned);
  assert.equal(g.state, "endless");
  assert.equal(p.hp, 3);
});

test("rewardOffers never contains a level-3 augment", () => {
  const g = started();
  playToEndlessBossClear(g);
  for (const id of rewardOffers(g.day, [], "e2", new Map()).concat(rewardOffers(g.day, [], "e3", new Map()))) g.owned.set(id, 3);
  g.chooseEndless(true);
  for (const id of g.rewardOffers) assert.ok((g.owned.get(id) || 0) < 3, id);
  g.takeReward(g.rewardOffers[0] ?? null);
  assert.equal(g.state, "endless");
});

test("End after an endless boss gives a cleared result with endless {tier, bosses: 2}", () => {
  const g = started();
  playToEndlessBossClear(g);
  g.chooseEndless(false);
  assert.equal(g.state, "result");
  assert.deepEqual(g.result.endless, { tier: FINAL_TIER + 5, bosses: 2 });
});

test("attempt records carry v: 2", () => {
  const storage = createStorage();
  const g = started(storage);
  assert.equal(storage.getAttempt(KEY).v, 2);
  playToResult(g);
  assert.equal(storage.getAttempt(KEY).v, 2);
  assert.ok(storage.getAttempt(KEY).result);
});

test("the run keeps its key after the clock passes midnight", () => {
  const RealDate = Date;
  const g = started();
  globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super("2026-10-25T00:05:00"); } };
  try {
    g.step(DT, idle);
    assert.equal(g.key, KEY);
    playToResult(g);
    assert.equal(g.result.key, KEY);
  } finally { globalThis.Date = RealDate; }
});

test("same key and same input give the same run", () => {
  const run = () => {
    const g = started();
    for (let i = 0; i < 400; i++) g.step(DT, idle);
    return [g.world.kills, g.world.enemies.length, g.world.player.hp];
  };
  assert.deepEqual(run(), run());
});

test("storage: backend that throws falls back to memory", () => {
  const bad = { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); } };
  const s = createStorage(bad);
  assert.equal(s.getAttempt(KEY), null);
  s.startAttempt(KEY);
  assert.deepEqual(s.getAttempt(KEY), { started: true, v: 2 });
  s.saveResult(KEY, { key: KEY, cleared: false });
  assert.equal(s.getAttempt(KEY).result.cleared, false);
});

test("storage: round-trips through a localStorage-like backend with prefix", () => {
  const m = new Map();
  const backend = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
  const s = createStorage(backend);
  s.startAttempt(KEY);
  s.saveResult(KEY, { key: KEY, cleared: true });
  assert.ok([...m.keys()].every((k) => k.startsWith("dailylab:")));
  assert.equal(createStorage(backend).getAttempt(KEY).result.cleared, true);
  m.set("dailylab:" + KEY, "{not json");
  assert.equal(createStorage(backend).getAttempt(KEY), null);
});

test("a second tab cannot release once the attempt is spent", () => {
  const storage = createStorage();
  const a = createGame(KEY, storage), b = createGame(KEY, storage);
  a.dive(); b.dive();
  a.release(a.day.draft[0]);
  b.release(b.day.draft[0]);
  assert.equal(b.world, null);
  assert.equal(b.state, "locked");
});

test("releasing with Beefcake starts tier 1 at full hearts with its bubble up", async () => {
  const { bubbleUp } = await import("../src/world.js");
  const g = createGame("2026-01-01", createStorage()); // this day's draft offers beefcake-gland
  assert.ok(g.day.draft.includes("beefcake-gland"));
  g.dive();
  g.release("beefcake-gland");
  const p = g.world.player;
  assert.equal(p.maxHp, 5, "a bubble now, not a heart");
  assert.equal(p.hp, p.maxHp);
  assert.equal(bubbleUp(g.world), true);
});

// Puts a landed pod under the player and steps once: the game enters the pick state.
function enterPod(g) {
  const w = g.world;
  w.player.x = 200; w.player.y = 300;
  landPod(w, { tier: w.tier, index: 0, at: 0, candidates: Array(6).fill({ x: 200, y: 300 }) }, ["rage-juice", "fizzy-legs", "beefcake-gland"]);
  while (w.pod.state !== "landed") tickPod(w, DT);
  g.step(DT, idle);
}

// Viral loop V6: a pod on the six floors is banked; its pick opens at the floor's end, before the reel (Brotato's between-waves shop).
const toFloorEnd = (g) => { g.world.bonusMaxHp = 1e9; g.world.player.hp = 1e9; for (let i = 0; i < 40000 && g.state === "fight"; i++) g.step(DT, idle); };

test("a pod on a floor is banked: the fight goes on, and its pick opens at the floor's end, then the reel", () => {
  const g = started();
  enterPod(g);
  assert.equal(g.state, "fight", "no stop mid-fight");
  assert.equal(g.world.state, "fight");
  assert.equal(g.world.pod, null, "collected");
  assert.deepEqual(g.world.banked, [{ source: "pod", offers: ["rage-juice", "fizzy-legs", "beefcake-gland"] }]);
  assert.ok(g.world.events.pod.some((e) => e.kind === "bank"), "the clip-on beat (sound and HUD)");
  const t = g.world.t;
  g.step(DT, idle);
  assert.ok(g.world.t > t, "the clock runs on");
  toFloorEnd(g);
  assert.equal(g.state, "pick");
  assert.equal(g.world.pendingPick.source, "pod");
  const offers = [...g.world.pendingPick.offers], id = offers[0];
  g.takePick(id);
  assert.equal(g.state, "reel", "then the reel");
  assert.equal(g.world.state, "tierClear");
  assert.equal(g.world.pendingPick, null);
  assert.deepEqual(g.world.pickLog.at(-1), { source: "pod", offers, pick: id });
  assert.ok(g.owned.get(id) >= 1);
  assert.equal(g.world.tier, 1, "the reel is still floor 1's");
  g.takePick(offers[1]); // not in a pick: ignored
  assert.equal(g.world.pickLog.filter((p) => p.source === "pod").length, 1);
});

test("banked picks open in the order collected; a card a pick before it maxed is left out; a skip and a bad id each log one skip", () => {
  const g = started();
  enterPod(g);
  g.world.banked.push({ source: "event", offers: ["rage-juice", "daisy-zapper"] });
  toFloorEnd(g);
  assert.equal(g.world.pendingPick.source, "pod");
  g.owned.set("rage-juice", 2);
  g.takePick("rage-juice"); // now level 3
  assert.equal(g.state, "pick", "the second banked pick");
  assert.deepEqual(g.world.pendingPick, { source: "event", offers: ["daisy-zapper"] });
  g.takePick("no-such-augment");
  assert.equal(g.state, "reel");
  assert.deepEqual(g.world.pickLog.slice(-2).map((p) => [p.source, p.pick]), [["pod", "rage-juice"], ["event", null]]);
  const h = started();
  enterPod(h);
  toFloorEnd(h);
  h.takePick(null);
  assert.equal(h.state, "reel");
  assert.deepEqual(h.world.pickLog.filter((p) => p.source === "pod").map((p) => p.pick), [null]);
});

test("a banked pick whose cards are all maxed by then is logged as a skip, with no screen", () => {
  const g = started();
  g.world.banked.push({ source: "pod", offers: ["rage-juice"] });
  g.owned.set("rage-juice", 3);
  toFloorEnd(g);
  assert.equal(g.state, "reel");
  assert.deepEqual(g.world.pickLog.at(-1), { source: "pod", offers: ["rage-juice"], pick: null });
});

test("death loses the banked picks", () => {
  const g = started();
  enterPod(g);
  g.world.player.hp = 0;
  for (let i = 0; i < 200 && g.state !== "result"; i++) g.step(DT, idle);
  assert.equal(g.state, "result");
  assert.equal(g.world.pickLog.filter((p) => p.source === "pod").length, 0);
});

test("a pod pick in endless resumes endless", () => {
  const g = started();
  playTo(g, "finalChoice");
  g.chooseEndless(true);
  assert.equal(g.state, "endless");
  enterPod(g);
  assert.equal(g.state, "pick");
  g.takePick(null);
  assert.equal(g.state, "endless");
});

test("finish records layersBroken, reactionIds and firstPick", () => {
  const storage = createStorage();
  const g = createGame(KEY, storage);
  g.dive(); g.release(g.day.draft[0]);
  for (let i = 0; i < 1e5 && g.state !== "result"; i++) {
    if (g.state === "fight" || g.state === "dying") g.step(DT, idle);
    else if (g.state === "reel") g.takeReel(g.reelOffers[0] ?? null);
    else if (g.state === "door") g.takeDoor(0);
    else if (g.state === "pick") g.takePick(g.world.pendingPick.offers[0] ?? null);
    else if (g.state === "finalChoice") g.chooseEndless(false);
    else break;
  }
  assert.equal(g.state, "result");
  assert.equal(typeof g.result.layersBroken, "number");
  assert.ok(Array.isArray(g.result.reactionIds));
  assert.equal(g.result.firstPick, g.day.draft[0]);
});

test("death plays out before the autopsy (playtest: dying felt anticlimactic)", async () => {
  const { DEATH_SECONDS } = await import("../src/game.js");
  const g = createGame(KEY, createStorage());
  g.dive(); g.release(g.day.draft[0]);
  skipCue(g.world);
  g.world.player.hp = 0;
  g.step(DT, idle);
  assert.equal(g.state, "dying");
  assert.equal(g.result, null);
  assert.ok(DEATH_SECONDS >= 1.2 && DEATH_SECONDS <= 2);
  let t = 0;
  while (g.state === "dying" && t < 5) { g.step(DT, idle); t += DT; }
  assert.equal(g.state, "result");
  assert.ok(t >= DEATH_SECONDS - DT * 2, `took ${t}`);
  assert.equal(g.world.deathT >= DEATH_SECONDS - DT * 2, true);
});

test("a mid-fight pick (endless) resumes with PICK_GRACE seconds of i-frames, never shortening longer ones", async () => {
  const { PICK_GRACE } = await import("../src/game.js");
  assert.equal(PICK_GRACE, 1.5);
  for (const [before, after] of [[0, PICK_GRACE], [3, 3]]) {
    const g = started();
    playTo(g, "finalChoice");
    g.chooseEndless(true);
    enterPod(g);
    assert.equal(g.state, "pick");
    g.world.iframes = before;
    g.takePick(null);
    assert.equal(g.world.iframes, after);
  }
});

test("reel rerolls: REROLLS per run, each one redraws in tier, none left means no reroll", async () => {
  const { REROLLS } = await import("../src/game.js");
  const { getAugment } = await import("../src/augments.js");
  assert.equal(REROLLS, 2);
  const g = started();
  playTo(g, "reel");
  assert.equal(g.rerolls, REROLLS);
  const tier = g.day.reelTiers[g.world.tier - 1];
  for (let i = 0; i < REROLLS; i++) {
    const before = [...g.reelOffers];
    assert.equal(g.reroll(), true);
    assert.equal(g.state, "reel");
    for (const id of g.reelOffers) { assert.equal(getAugment(id).tier, tier); assert.ok(!before.includes(id)); }
  }
  assert.equal(g.rerolls, 0);
  const shown = [...g.reelOffers];
  assert.equal(g.reroll(), false);
  assert.deepEqual(g.reelOffers, shown);
  g.takeReel(g.reelOffers[0]);
  assert.equal(g.state, "door");
  assert.equal(g.reroll(), false, "no reroll at the doors");
  g.takeDoor(0);
  assert.equal(g.state, "fight");
  assert.equal(g.reroll(), false, "no reroll outside a reel");
});

// One pool of REROLLS per run (Mathew 2026-11-10: the FLUSH on the opening draft and on rewards spent a flush and redrew nothing).
test("a reroll on the opening draft redraws it, seeded, and spends from the run's pool", async () => {
  const { REROLLS } = await import("../src/game.js");
  const { DRAFT_BRANCHES } = await import("../src/daily.js");
  const { counterIds } = await import("../src/offers.js");
  const a = createGame(KEY, createStorage()), b = createGame(KEY, createStorage());
  a.dive(); b.dive();
  const first = [...a.day.draft];
  assert.equal(a.reroll(), true);
  assert.equal(a.rerolls, REROLLS - 1);
  assert.equal(a.state, "lab");
  assert.notDeepEqual(a.day.draft, first);
  a.day.draft.forEach((id, i) => assert.ok(DRAFT_BRANCHES[i].includes(id) || (i === 0 && counterIds(KEY, 0).has(id)), `${id} in branch ${i}`));
  assert.ok(a.day.draft.some((id) => counterIds(KEY, 0).has(id)), "still holds a counter for the first layer");
  assert.equal(b.reroll(), true);
  assert.deepEqual(b.day.draft, a.day.draft, "seeded: the same day and the same flush give the same cards");
  a.release(a.day.draft[1]);
  assert.equal(a.world.picks[0], a.day.draft[1]);
  playTo(a, "reel");
  assert.equal(a.rerolls, REROLLS - 1, "the reels see what is left");
});

test("a reroll on an endless reward redraws it, seeded, without the cards just shown", () => {
  const g = started();
  playToEndlessBossClear(g);
  g.chooseEndless(true);
  assert.equal(g.state, "reward");
  const before = [...g.rewardOffers], left = g.rerolls;
  assert.equal(g.reroll(), true);
  assert.equal(g.rerolls, left - 1);
  assert.equal(g.state, "reward");
  for (const id of g.rewardOffers) assert.ok(!before.includes(id), id);
  g.takeReward(g.rewardOffers[0]);
  assert.equal(g.state, "endless");
});
