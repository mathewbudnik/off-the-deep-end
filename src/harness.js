// Headless harness: plays whole runs through the real game.js state machine with a deterministic autopilot.
//   simulateRun(key, strategy, seed, opts?) -> { tierReached, cleared, clearTime, endlessTier, bosses, endlessT, kills,
//                                                augments, challengesWon, build, session }
// strategy: "greedyCheap" | "saveForBig" | "random". seed varies the random strategy and the world rng.
// opts: { dt = 1/20, owned = Map (forces a build, skips the opening draft) }.
// Strategies are { draft(day) -> id, reel(offers, owned) -> id | null, pod(offers, owned, tier) -> id | null } (pods are free picks taken instantly in the pick state; null falls back to the first offer). The autopilot kites, and also steers to a holdZone
// circle, the nearest collector canister, or a drop pod whose offer the strategy wants; it never dashes during noDash.
// The finalChoice is always Continue and the endless reward is the first offer.
// augments = distinct owned augments at the end. session = clearTime (or time of death) + 5 x REEL_SECONDS (estimate of menu time: one reel pick per floor cleared; the 1-tap draft adds none).
import { createGame } from "./game.js";
import { createStorage } from "./storage.js";
import { getAugment } from "./augments.js";
import { rngFor } from "./rng.js";
import { ARENA, refreshStats } from "./world.js";
import { CHALLENGE_DEFS } from "./challenges.js";
import { FINAL_TIER } from "./waves.js";

const REEL_SECONDS = 8; // estimated menu time per reel pick, for the session estimate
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
  if (pod && podWant && podWant(pod) != null) return pod;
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

const ids = (list) => list.filter((id) => getAugment(id));

const available = (offers, owned) => ids(offers).filter((i) => (owned.get(i) || 0) < 3);

// Augment choice by rarity: lowest rank first (greedyCheap), highest first (saveForBig). Ties break by id.
const byRank = (dir) => (list, owned) => {
  const pool = ids(list).filter((i) => (owned.get(i) || 0) < 3);
  return pool.sort((a, b) => dir * (TIER_RANK[getAugment(a).tier] - TIER_RANK[getAugment(b).tier]) || (a < b ? -1 : 1))[0] ?? null;
};
const cheapest = byRank(1), best = byRank(-1);

const STRATEGIES = {
  greedyCheap: {
    draft: (day) => cheapest(day.draft, new Map()),
    reel: (offers, owned) => cheapest(offers, owned),
    pod: (offers, owned) => available(offers, owned).sort((a, b) => TIER_RANK[getAugment(a).tier] - TIER_RANK[getAugment(b).tier] || (a < b ? -1 : 1))[0] ?? null,
  },
  saveForBig: {
    draft: (day) => best(day.draft, new Map()),
    reel: (offers, owned) => best(offers, owned),
    pod: (offers, owned) => available(offers, owned).filter((i) => TIER_RANK[getAugment(i).tier] >= 2)
      .sort((a, b) => TIER_RANK[getAugment(b).tier] - TIER_RANK[getAugment(a).tier] || (a < b ? -1 : 1))[0] ?? null,
  },
};

function randomStrategy(key, seed) {
  const rng = rngFor(key, "strategy" + seed);
  const coin = new WeakMap(); // one coin flip per pod, so the autopilot does not redraw every frame
  const pod = (offers, owned) => {
    if (!coin.has(offers)) coin.set(offers, rng() < 0.5);
    return coin.get(offers) ? available(offers, owned)[0] ?? null : null;
  };
  const pickFrom = (list, owned) => {
    const pool = ids(list).filter((i) => (owned.get(i) || 0) < 3);
    return pool.length ? pool[Math.floor(rng() * pool.length)] : null;
  };
  return { draft: (day) => pickFrom(day.draft, new Map()), reel: (offers, owned) => pickFrom(offers, owned), pod };
}

export function simulateRun(key, strategy, seed = 0, opts = {}) {
  const dt = opts.dt ?? 1 / 20;
  const strat = strategy === "random" ? randomStrategy(key, seed) : STRATEGIES[strategy];
  if (!strat) throw new Error("unknown strategy " + strategy);
  const game = createGame(key, createStorage(), { rngSeed: seed * 7919 + 1 });
  game.dive();
  game.release(opts.owned ? null : strat.draft(game.day));
  if (opts.owned) for (const [id, lvl] of opts.owned) game.owned.set(id, lvl); // forced build: the opening draft is skipped
  refreshStats(game.world); game.world.player.hp = game.world.player.maxHp;
  let guard = 0, challengesWon = 0;
  const podWant = (pod) => strat.pod(pod.offers, game.owned, game.world.tier);
  while (game.state !== "result" && guard++ < 1e6) {
    if (game.state === "fight" || game.state === "endless") {
      const w0 = game.world;
      game.step(dt, autopilot(w0, podWant));
      const ev = w0.events.challenge;
      if (ev) { if (ev.status === "won") challengesWon++; w0.events.challenge = null; }
    } else if (game.state === "pick") {
      const { offers } = game.world.pendingPick;
      game.takePick(strat.pod(offers, game.owned, game.world.tier) ?? offers[0] ?? null);
    }
    else if (game.state === "reel") {
      game.takeReel(strat.reel(game.reelOffers, game.owned));
    } else if (game.state === "finalChoice") game.chooseEndless(true);
    else if (game.state === "reward") game.takeReward(game.rewardOffers[0] ?? null);
    else break;
  }
  const r = game.result, w = game.world;
  const endT = r.clearTime ?? w.runTime;
  return {
    tierReached: r.tierReached, cleared: r.cleared, clearTime: r.clearTime ?? null, endlessTier: r.endless?.tier ?? null, bosses: w.bossesBeaten,
    endlessT: w.endlessT, kills: w.kills, augments: game.owned.size, challengesWon,
    build: r.build.map((id) => id + ":" + game.owned.get(id)), session: endT + (FINAL_TIER - 1) * REEL_SECONDS,
  };
}
