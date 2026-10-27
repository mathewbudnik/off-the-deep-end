// Headless harness: plays whole runs through the real game.js state machine with a deterministic autopilot.
//   simulateRun(key, strategy, seed, opts?) -> { tierReached, cleared, clearTime, endlessTier, bosses, endlessT, kills,
//                                                augments, earned, finiteEarned, earnedByTier, challengeGold, challengesWon, build, session }
// strategy: "greedyCheap" | "saveForBig" | "random". seed varies the random strategy and the world rng.
// opts: { dt = 1/20, owned = Map (forces a build, skips lab buys) }.
// Strategies have lab / shop / pod(offers, wallet, owned, tier) -> id | null. The autopilot kites, and also steers to a holdZone
// circle, the nearest collector canister, or a drop pod whose offer the strategy wants; it never dashes during noDash.
// The finalChoice is always Continue and the endless reward is the first offer.
// augments = distinct owned augments at the end. finiteEarned = gold earned before endless started (tiers 1-8; equals earned if the run never entered endless). session = clearTime (or time of death) + LAB_SECONDS + 7 x SHOP_SECONDS (estimate of menu time).
import { createGame } from "./game.js";
import { createStorage } from "./storage.js";
import { createLabWallet, labBuy, shopBuy, reroll, priceOf, shopPrice } from "./economy.js";
import { getAugment } from "./augments.js";
import { rerollOffers } from "./daily.js";
import { rngFor } from "./rng.js";
import { ARENA } from "./world.js";
import { CHALLENGE_DEFS } from "./challenges.js";
import { FINAL_TIER } from "./waves.js";
import { LAB_SECONDS } from "./ui/lab.js";
import { SHOP_SECONDS } from "./ui/shop.js";
import { buyFromPod } from "./pods.js";

const SPEND_FROM_TIER = 4, MAX_REROLLS = 8;
const NEAR = 220, CROWD = 70, CROWD_N = 4, GOAL_WEIGHT = 1.2, FLICK = 0.05, BEND = (18 * Math.PI) / 180;
const TIER_RANK = { common: 0, rare: 1, prismatic: 2, mythic: 3 };

// The point worth walking to: an unfinished holdZone circle, else the nearest untaken canister, else a pod with a wanted offer.
// podWant(pod) -> id | null.
function goal(world, podWant) {
  const p = world.player, c = world.challenge;
  if (c?.status === "active") {
    if (c.type === "holdZone" && c.progress < CHALLENGE_DEFS.holdZone.hold) return c.zone;
    if (c.type === "collector") {
      const left = c.canisters.filter((q) => !q.taken).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      if (left.length) return left[0];
    }
  }
  const pod = world.pod;
  if (pod && !pod.bought && podWant && podWant(pod) != null) return pod;
  return null;
}

// Kite: flee the weighted centroid of nearby enemies, drift toward the arena centre, dash when crowded,
// and flick-aim (darts follow the swim heading) for the frame a shot is due.
export function autopilot(world, podWant = null) {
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
  const g = goal(world, podWant);
  if (g) {
    const gd = Math.hypot(g.x - p.x, g.y - p.y) || 1;
    mx += ((g.x - p.x) / gd) * GOAL_WEIGHT; my += ((g.y - p.y) / gd) * GOAL_WEIGHT;
  }
  const l = Math.hypot(mx, my);
  if (l > 1) { mx /= l; my /= l; }
  const noDash = world.challenge?.status === "active" && world.challenge.type === "noDash";
  const dash = close >= CROWD_N && !noDash;
  // Darts fly along the swim heading, so just before a shot is due flick the stick into the nearest enemy's
  // ±25° magnetism cone, bent as far toward the kite direction as the cone allows.
  if (!dash && world.fireT >= 1 / world.stats.fireRate - FLICK) {
    let aim = null, ad = Infinity;
    for (const e of world.enemies) {
      if (e.dead || !(e.hp > 0)) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d > 0 && d < ad) { aim = e; ad = d; }
    }
    if (aim) {
      const ax = (aim.x - p.x) / ad, ay = (aim.y - p.y) / ad;
      const off = Math.atan2(ax * my - ay * mx, ax * mx + ay * my), turn = Math.max(-BEND, Math.min(BEND, off));
      mx = ax * Math.cos(turn) - ay * Math.sin(turn); my = ax * Math.sin(turn) + ay * Math.cos(turn);
    }
  }
  return { mx, my, dash };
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

const affordable = (offers, w, owned, tier) => ids(offers).filter((i) => (owned.get(i) || 0) < 3 && shopPrice(i, tier) <= w.coins);

const STRATEGIES = {
  greedyCheap: {
    lab: (day, w, owned) => buyLoop(cheapestPick(owned), labBuy, w, "credits", owned, ids(day.labPool)),
    pod: (offers, w, owned, tier) => affordable(offers, w, owned, tier).sort((a, b) => shopPrice(a, tier) - shopPrice(b, tier) || (a < b ? -1 : 1))[0] ?? null,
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
    pod: (offers, w, owned, tier) => affordable(offers, w, owned, tier).filter((i) => TIER_RANK[getAugment(i).tier] >= 2)
      .sort((a, b) => TIER_RANK[getAugment(b).tier] - TIER_RANK[getAugment(a).tier] || (a < b ? -1 : 1))[0] ?? null,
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
  const coin = new WeakMap(); // one coin flip per pod, so the autopilot does not redraw every frame
  const pod = (offers, w, owned, tier) => {
    if (!coin.has(offers)) coin.set(offers, rng() < 0.5);
    return coin.get(offers) ? affordable(offers, w, owned, tier)[0] ?? null : null;
  };
  return { lab: (day, w, owned) => lab(ids(day.labPool), w, owned), shop: (offers, w, owned, tier) => shop(ids(offers), w, owned, tier), pod };
}

export function simulateRun(key, strategy, seed = 0, opts = {}) {
  const dt = opts.dt ?? 1 / 20;
  const strat = strategy === "random" ? randomStrategy(key, seed) : STRATEGIES[strategy];
  if (!strat) throw new Error("unknown strategy " + strategy);
  const game = createGame(key, createStorage(), { rngSeed: seed * 7919 + 1 });
  const owned = opts.owned ? new Map(opts.owned) : new Map();
  if (!opts.owned) strat.lab(game.day, createLabWallet(), owned);
  game.release(owned);
  let guard = 0, challengesWon = 0, lastEarned = 0, finiteEarned = null;
  const earnedByTier = []; // gold earned in each completed tier 1-7 (read at its shop)
  const podWant = (pod) => strat.pod(pod.offers, game.world.wallet, game.owned, game.world.tier);
  while (game.state !== "result" && guard++ < 1e6) {
    if (game.state === "fight" || game.state === "endless") {
      const w0 = game.world;
      game.step(dt, autopilot(w0, podWant));
      const ev = w0.events.challenge;
      if (ev) { if (ev.status === "won") challengesWon++; w0.events.challenge = null; }
      if (w0.pod?.open && !w0.pod.bought) { const id = podWant(w0.pod); if (id != null) buyFromPod(w0, id); }
    }
    else if (game.state === "shop") {
      const w = game.world;
      earnedByTier.push(w.wallet.earned - lastEarned); lastEarned = w.wallet.earned;
      strat.shop(game.day.shops[w.tier - 1], w.wallet, game.owned, w.tier, key);
      game.shopDone();
    } else if (game.state === "finalChoice") { if (!game.world.endless) finiteEarned = game.world.wallet.earned; game.chooseEndless(true); }
    else if (game.state === "reward") game.takeReward(game.rewardOffers[0] ?? null);
    else break;
  }
  const r = game.result, w = game.world;
  const endT = r.clearTime ?? w.runTime;
  return {
    tierReached: r.tierReached, cleared: r.cleared, clearTime: r.clearTime ?? null, endlessTier: r.endless?.tier ?? null, bosses: w.bossesBeaten,
    endlessT: w.endlessT, kills: w.kills, augments: game.owned.size, earned: w.wallet.earned, finiteEarned: finiteEarned ?? w.wallet.earned, earnedByTier, challengeGold: w.challengeGold, challengesWon,
    build: r.build.map((id) => id + ":" + game.owned.get(id)), session: endT + LAB_SECONDS + (FINAL_TIER - 1) * SHOP_SECONDS,
  };
}
