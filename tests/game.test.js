import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { FINAL_TIER } from "../src/waves.js";
import { rewardOffers } from "../src/daily.js";

const KEY = "2026-10-24";
const DT = 0.05;
const idle = { mx: 0, my: 0, dash: false };

// Plays a god-mode run (huge max hp) up to the given state.
function playTo(game, target, guard = 40000) {
  game.world.bonusMaxHp = 1e9; game.world.player.hp = 1e9;
  for (let i = 0; i < guard && game.state !== target; i++) {
    if (game.state === "shop") { game.shopDone(); game.world.bonusMaxHp = 1e9; game.world.player.hp = 1e9; continue; }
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
  for (let i = 0; i < 40000 && game.state === "endless"; i++) {
    for (const e of w.enemies) if (e.type === "boss") e.hp = 0;
    game.step(DT, idle);
  }
  assert.equal(game.state, "finalChoice");
}

// Plays a mortal run (no god mode) until the result screen, skipping shops.
function playToResult(game, guard = 60000) {
  for (let i = 0; i < guard && game.state !== "result"; i++) {
    if (game.state === "shop") game.shopDone(); else game.step(DT, idle);
  }
  assert.equal(game.state, "result");
}

test("fresh key with empty storage starts in lab; release spends the attempt", () => {
  const storage = createStorage();
  const g = createGame(KEY, storage);
  assert.equal(g.state, "lab");
  g.release(new Map([["rage-juice", 1]]));
  assert.equal(g.state, "fight");
  const g2 = createGame(KEY, storage);
  assert.equal(g2.state, "locked");
  assert.equal(g2.abandoned, true);
  assert.equal(g2.result, null);
});

test("releasing with no augments still starts tier 1", () => {
  const g = createGame(KEY, createStorage());
  g.release(new Map());
  assert.equal(g.state, "fight");
  assert.equal(g.world.tier, 1);
  g.step(DT, idle);
});

test("death goes to result, saves it, and a reload is locked with that result", () => {
  const storage = createStorage();
  const g = createGame(KEY, storage);
  g.release(new Map());
  playToResult(g);
  assert.equal(g.result.cleared, false);
  assert.equal(g.result.key, KEY);
  const g2 = createGame(KEY, storage);
  assert.equal(g2.state, "locked");
  assert.deepEqual(g2.result, g.result);
  assert.notEqual(g2.abandoned, true);
});

test("tier clear opens the shop, shopDone starts the next tier", () => {
  const g = createGame(KEY, createStorage());
  g.release(new Map());
  playTo(g, "shop");
  assert.equal(g.world.tier, 1);
  g.shopDone();
  assert.equal(g.state, "fight");
  assert.equal(g.world.tier, 2);
});

test("End after the day's boss gives a cleared result without endless", () => {
  const g = createGame(KEY, createStorage());
  g.release(new Map());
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
  const g = createGame(KEY, storage);
  g.release(new Map());
  playTo(g, "finalChoice");
  g.chooseEndless(true);
  assert.equal(g.state, "endless");
  g.world.bonusMaxHp = 0;
  for (let i = 0; i < 20000 && g.state === "endless"; i++) g.step(DT, idle);
  assert.equal(g.state, "result");
  assert.equal(g.result.cleared, true);
  assert.deepEqual(g.result.endless, { tier: g.world.tier, bosses: 1 });
  assert.equal(g.result.tierReached, g.world.tier);
  assert.equal(storage.getAttempt(KEY).result.cleared, true);
});

test("after an endless boss: Continue opens reward with <=3 offers, takeReward levels the pick and heals 40%", () => {
  const g = createGame(KEY, createStorage());
  g.release(new Map());
  playToEndlessBossClear(g);
  assert.equal(g.world.bossesBeaten, 2);
  g.chooseEndless(true);
  assert.equal(g.state, "reward");
  assert.ok(g.rewardOffers.length >= 1 && g.rewardOffers.length <= 3);
  const id = g.rewardOffers[0], before = g.owned.get(id) || 0, tier = g.world.tier;
  const p = g.world.player;
  p.maxHp = 100; p.hp = 10; g.world.bonusMaxHp = 0;
  g.takeReward(id);
  assert.equal(g.owned.get(id), before + 1);
  assert.equal(g.state, "endless");
  assert.equal(g.world.tier, tier + 1);
  assert.equal(g.world.state, "fight");
  assert.ok(Math.abs(p.hp - 50) < 1e-9, `hp ${p.hp}`);
});

test("takeReward(null) still heals and resumes", () => {
  const g = createGame(KEY, createStorage());
  g.release(new Map());
  playToEndlessBossClear(g);
  g.chooseEndless(true);
  const owned = new Map(g.owned), p = g.world.player;
  p.maxHp = 100; p.hp = 10;
  g.takeReward(null);
  assert.deepEqual(g.owned, owned);
  assert.equal(g.state, "endless");
  assert.ok(p.hp > 10);
});

test("rewardOffers never contains a level-3 augment", () => {
  const g = createGame(KEY, createStorage());
  g.release(new Map());
  playToEndlessBossClear(g);
  for (const id of rewardOffers(KEY, 2, new Map()).concat(rewardOffers(KEY, 3, new Map()))) g.owned.set(id, 3);
  g.chooseEndless(true);
  for (const id of g.rewardOffers) assert.ok((g.owned.get(id) || 0) < 3, id);
  g.takeReward(g.rewardOffers[0] ?? null);
  assert.equal(g.state, "endless");
});

test("End after an endless boss gives a cleared result with endless {tier, bosses: 2}", () => {
  const g = createGame(KEY, createStorage());
  g.release(new Map());
  playToEndlessBossClear(g);
  g.chooseEndless(false);
  assert.equal(g.state, "result");
  assert.deepEqual(g.result.endless, { tier: FINAL_TIER + 5, bosses: 2 });
});

test("shopDone twice advances one tier only", () => {
  const g = createGame(KEY, createStorage());
  g.release(new Map());
  playTo(g, "shop");
  g.shopDone();
  g.shopDone();
  assert.equal(g.world.tier, 2);
});

test("attempt records carry v: 2", () => {
  const storage = createStorage();
  const g = createGame(KEY, storage);
  g.release(new Map());
  assert.equal(storage.getAttempt(KEY).v, 2);
  playToResult(g);
  assert.equal(storage.getAttempt(KEY).v, 2);
  assert.ok(storage.getAttempt(KEY).result);
});

test("the run keeps its key after the clock passes midnight", () => {
  const RealDate = Date;
  const g = createGame(KEY, createStorage());
  g.release(new Map());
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
    const g = createGame(KEY, createStorage());
    g.release(new Map([["rage-juice", 1]]));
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
  a.release(new Map([["rage-juice", 1]]));
  b.release(new Map([["rage-juice", 1]]));
  assert.equal(b.world, null);
  assert.equal(b.state, "locked");
});
