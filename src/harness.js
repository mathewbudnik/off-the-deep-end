// Headless harness: plays whole runs through the real game.js state machine with a deterministic autopilot.
//   simulateRun(key, strategy, seed, opts?) -> { tierReached, cleared, clearTime, endlessT, kills, session }
// strategy: "greedyCheap" | "saveForBig" | "random". seed varies the random strategy and the world rng.
// opts: { dt = 1/20, owned = Map (forces a build, skips lab buys) }.
// session = clearTime (or time of death) + LAB_SECONDS + 7 x SHOP_SECONDS (estimate of menu time).
import { createGame } from "./game.js";
import { createStorage } from "./storage.js";
import { createLabWallet, labBuy, shopBuy, reroll, priceOf, shopPrice } from "./economy.js";
import { getAugment } from "./augments.js";
import { rerollOffers } from "./daily.js";
import { rngFor } from "./rng.js";
import { ARENA } from "./world.js";
import { FINAL_TIER } from "./waves.js";
import { LAB_SECONDS } from "./ui/lab.js";

const SHOP_SECONDS = 10, SPEND_FROM_TIER = 4, MAX_REROLLS = 8;
const NEAR = 220, CROWD = 70, CROWD_N = 4;
const TIER_RANK = { common: 0, rare: 1, prismatic: 2, mythic: 3 };

// Kite: flee the weighted centroid of nearby enemies, drift toward the arena centre, dash when crowded.
export function autopilot(world) {
  const p = world.player;
  let fx = 0, fy = 0, close = 0;
  for (const e of world.enemies) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (d > NEAR) continue;
    const w = 1 / (d * d);
    fx += (dx / d) * w; fy += (dy / d) * w;
    if (d < CROWD) close++;
  }
  const fl = Math.hypot(fx, fy);
  let mx = 0, my = 0;
  if (fl > 0) { mx = fx / fl; my = fy / fl; }
  // pull toward centre, stronger near the walls
  const cx = (ARENA.w / 2 - p.x) / (ARENA.w / 2), cy = (ARENA.h / 2 - p.y) / (ARENA.h / 2);
  mx += cx * 0.8; my += cy * 0.8;
  const l = Math.hypot(mx, my);
  if (l > 1) { mx /= l; my /= l; }
  return { mx, my, dash: close >= CROWD_N };
}

const labCost = (id) => priceOf(id);
const ids = (list) => list.filter((id) => getAugment(id));

function buyLoop(pickFn, buy, wallet, field, owned, pool, cost = labCost) {
  for (let guard = 0; guard < 40; guard++) {
    const id = pickFn(pool.filter((i) => (owned.get(i) || 0) < 3 && cost(i) <= wallet[field]));
    if (!id || !buy(wallet, owned, id)) break;
  }
}

const cheapestPick = (owned, cost = labCost) => (cands) => {
  const up = cands.filter((i) => owned.has(i));
  const from = up.length ? up : cands;
  return from.slice().sort((a, b) => cost(a) - cost(b) || (a < b ? -1 : 1))[0];
};

const STRATEGIES = {
  greedyCheap: {
    lab: (day, w, owned) => buyLoop(cheapestPick(owned), labBuy, w, "credits", owned, ids(day.labPool)),
    shop: (offers, w, owned, tier) => {
      const cost = (i) => shopPrice(i, tier);
      buyLoop(cheapestPick(owned, cost), (w2, o, id) => shopBuy(w2, o, id, tier), w, "coins", owned, ids(offers), cost);
    },
  },
  saveForBig: {
    lab: (day, w, owned) => {
      const best = ids(day.labPool).filter((i) => labCost(i) <= w.credits)
        .sort((a, b) => TIER_RANK[getAugment(b).tier] - TIER_RANK[getAugment(a).tier] || (a < b ? -1 : 1))[0];
      if (best) labBuy(w, owned, best);
      buyLoop(cheapestPick(owned), labBuy, w, "credits", owned, ids(day.labPool));
    },
    // Saves for a prismatic or mythic, rerolling (up to MAX_REROLLS) while none is offered and affordable.
    // From SPEND_FROM_TIER on, if that finds nothing it takes the best affordable offer of the first roll
    // (hoarding to the end would waste the coins).
    shop: (offers, w, owned, tier, key) => {
      const cost = (i) => shopPrice(i, tier);
      const wanted = (list, minRank) => ids(list)
        .filter((i) => TIER_RANK[getAugment(i).tier] >= minRank && (owned.get(i) || 0) < 3 && cost(i) <= w.coins)
        .sort((a, b) => TIER_RANK[getAugment(b).tier] - TIER_RANK[getAugment(a).tier] || (a < b ? -1 : 1))[0];
      let list = offers, bought = false, rerolls = 0;
      for (let guard = 0; guard < 100; guard++) {
        const id = wanted(list, 2);
        if (id) { shopBuy(w, owned, id, tier); bought = true; continue; }
        if (rerolls >= MAX_REROLLS || !reroll(w, tier)) break;
        list = rerollOffers(key, tier, ++rerolls); // only a paid reroll refreshes the offers; the loop then examines them
      }
      const fallback = tier >= SPEND_FROM_TIER && !bought && wanted(offers, 0);
      if (fallback) shopBuy(w, owned, fallback, tier);
    },
  },
};

function randomStrategy(key, seed) {
  const rng = rngFor(key, "strategy" + seed);
  const go = (buy, field, cost) => (pool, w, owned, tier) => {
    const order = pool.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (const id of order) if (rng() < 0.7 && (owned.get(id) || 0) < 3 && cost(id, tier) <= w[field]) buy(w, owned, id, tier);
  };
  const lab = go(labBuy, "credits", labCost), shop = go(shopBuy, "coins", shopPrice);
  return { lab: (day, w, owned) => lab(ids(day.labPool), w, owned), shop: (offers, w, owned, tier) => shop(ids(offers), w, owned, tier) };
}

export function simulateRun(key, strategy, seed = 0, opts = {}) {
  const dt = opts.dt ?? 1 / 20;
  const strat = strategy === "random" ? randomStrategy(key, seed) : STRATEGIES[strategy];
  if (!strat) throw new Error("unknown strategy " + strategy);
  const game = createGame(key, createStorage(), { rngSeed: seed * 7919 + 1 });
  const owned = opts.owned ? new Map(opts.owned) : new Map();
  if (!opts.owned) strat.lab(game.day, createLabWallet(), owned);
  game.release(owned);
  let guard = 0;
  while (game.state !== "result" && guard++ < 1e6) {
    if (game.state === "fight" || game.state === "endless") game.step(dt, autopilot(game.world));
    else if (game.state === "shop") {
      const w = game.world;
      strat.shop(game.day.shops[w.tier - 1], w.wallet, game.owned, w.tier, key);
      game.shopDone();
    } else if (game.state === "finalChoice") game.chooseEndless(true);
    else if (game.state === "reward") game.takeReward(game.rewardOffers[0] ?? null);
    else break;
  }
  const r = game.result, w = game.world;
  const endT = r.clearTime ?? w.runTime;
  return {
    tierReached: r.tierReached, cleared: r.cleared, clearTime: r.clearTime ?? null, endlessT: w.endlessT,
    kills: w.kills, build: r.build.map((id) => id + ":" + game.owned.get(id)), session: endT + LAB_SECONDS + (FINAL_TIER - 1) * SHOP_SECONDS,
  };
}
