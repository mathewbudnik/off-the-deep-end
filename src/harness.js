// Headless harness: plays whole runs through the real game.js state machine with a deterministic autopilot.
//   simulateRun(key, strategy, seed, opts?) -> { tierReached, cleared, clearTime, endlessTier, bosses, endlessT, kills,
//                                                augments, challengesWon, build, session, picks, path }
// strategy: "synergy" | "firstCard" | "random" (only synergy spends reel rerolls). seed varies the random strategy and the world rng.
// opts: { dt = 1/20, owned = Map (forces a build, skips the opening draft), onGame(game) (called before the dive, e.g. to record the run) }.
// Strategies are { draft(day) -> id, reel(offers, owned) -> id | null, pod(offers, owned, tier) -> id | null } (pods are free picks taken instantly in the pick state; null falls back to the first offer). The autopilot kites, and also steers to a holdZone
// circle, the nearest collector canister, or a drop pod whose offer the strategy wants; it never dashes during noDash.
// The finalChoice is always Continue and the endless reward is the first offer.
// augments = distinct owned augments at the end. session = clearTime (or time of death) + FINAL_TIER x REEL_SECONDS (3 s each; the 1-tap draft adds none). picks = augments taken, path = their ids in order.
import { REROLLS, createGame } from "./game.js";
import { REACTIONS } from "./reactions.js";
import { createStorage } from "./storage.js";
import { getAugment } from "./augments.js";
import { rngFor } from "./rng.js";
import { ARENA, refreshStats } from "./world.js";
import { CHALLENGE_DEFS } from "./challenges.js";
import { ENEMY_TYPES, FINAL_TIER } from "./waves.js";
import { counterIds, linkedIds } from "./offers.js";
import { TENTACLE } from "./tentacles.js";
import { WARDEN } from "./warden.js";
import { LENS } from "./lens.js";

const REEL_SECONDS = 3; // estimated menu time per reel pick, for the session estimate
const NEAR = 220, CROWD = 70, CROWD_N = 4, GOAL_WEIGHT = 1.2;
const DODGE_LOOK = 0.7, DODGE_MISS = 16, DODGE_WEIGHT = 2, BEAM_MARGIN = 22; // sidestep shots due within DODGE_LOOK s that would pass within DODGE_MISS units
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

// Sidestep: for each enemy shot heading at the player, push sideways away from its path; for an aiming or firing eel, a
// winding-up lunger, a tentacle or the Warden's lane, step off its line; for the Warden's pound, make for the gap; for the
// Lens's sweep, get past the end of its arc. The bot reads the same tells a player sees.
function dodge(world) {
  const p = world.player;
  let dx = 0, dy = 0, urgent = false;
  for (const s of world.enemyShots) {
    const rx = p.x - s.x, ry = p.y - s.y, v2 = s.vx * s.vx + s.vy * s.vy;
    const t = (rx * s.vx + ry * s.vy) / (v2 || 1); // time of closest approach
    if (t < 0 || t > DODGE_LOOK) continue;
    const cx = rx - s.vx * t, cy = ry - s.vy * t, miss = Math.hypot(cx, cy);
    if (miss > DODGE_MISS) continue;
    const v = Math.sqrt(v2) || 1, sx = miss > 0.5 ? cx / miss : -s.vy / v, sy = miss > 0.5 ? cy / miss : s.vx / v;
    dx += sx * (1 - t / DODGE_LOOK); dy += sy * (1 - t / DODGE_LOOK);
    if (t < 0.15) urgent = true;
  }
  const lines = [];
  for (const e of world.enemies) { // eel beams and lunger wind-ups: a locked line to step off
    const def = ENEMY_TYPES[e.type];
    const line = def?.beam && (e.mode === "aim" || e.mode === "beam") ? { ux: e.bx, uy: e.by, len: def.beam.length, now: e.mode === "beam" }
      : def?.lunge && (e.mode === "windup" || e.mode === "lunge") ? { ux: e.lx, uy: e.ly, len: def.lunge.speed * def.lunge.time + def.lunge.cone, now: e.mode === "lunge" } : null;
    if (line) lines.push({ x: e.x, y: e.y, margin: BEAM_MARGIN, ...line });
    const w = e.warden; // the Warden's lane, as wide as the boss
    if (w && (w.phase === "brace" || w.phase === "charge")) lines.push({ x: e.x, y: e.y, ux: w.dx, uy: w.dy, len: WARDEN.chargeLen + e.radius, margin: e.radius + BEAM_MARGIN, now: w.phase === "charge" });
    if (w?.phase === "pound") { // head for the ring's gap, a little outside the boss; dash through the ring as it arrives
      const gx = e.x + Math.cos(w.gapAngle) * (e.radius + 40), gy = e.y + Math.sin(w.gapAngle) * (e.radius + 40), gd = Math.hypot(gx - p.x, gy - p.y) || 1;
      dx += ((gx - p.x) / gd) * 1.5; dy += ((gy - p.y) / gd) * 1.5;
      const r = Math.max(0, (w.t - WARDEN.poundWindup) / WARDEN.ringTime) * WARDEN.ringMax, arrive = (Math.hypot(p.x - e.x, p.y - e.y) - r) / (WARDEN.ringMax / WARDEN.ringTime);
      if (!w.hit && w.t >= WARDEN.poundWindup && arrive > -0.05 && arrive < 0.12) urgent = true;
    }
    const l = e.lens; // the Lens's sweep: get ahead of the beam and past the end of its arc, or out of its reach
    if (l && (l.phase === "tell" || l.phase === "sweep")) {
      const px = p.x - e.x, py = p.y - e.y, d = Math.hypot(px, py) || 1, sign = Math.sign(l.to - l.from);
      if (d < LENS.length + BEAM_MARGIN && [0, Math.PI].slice(0, l.beams.length).some((off) => sign * angleTo(l.beams[0] + off, Math.atan2(py, px)) >= -0.2)) {
        dx += (-py / d) * sign * 1.5 + (px / d); dy += (px / d) * sign * 1.5 + (py / d);
        if (l.phase === "sweep") urgent = true;
      }
    }
  }
  for (const t of world.tentacles ?? []) // a tentacle's aim and slam: its line
    if (t.phase === "aim" || t.phase === "slam") lines.push({ x: t.x, y: t.y, ux: t.dx, uy: t.dy, len: TENTACLE.length, margin: BEAM_MARGIN,
      now: t.phase === "slam" || t.t > TENTACLE.warn + TENTACLE.aim - 0.12 }); // dash just as it comes down
  for (const line of lines) {
    const px = p.x - line.x, py = p.y - line.y, along = px * line.ux + py * line.uy, side = px * line.uy - py * line.ux;
    if (along < 0 || along > line.len || Math.abs(side) > line.margin) continue;
    const k = side >= 0 ? 1 : -1;
    dx += line.uy * k * 1.5; dy += -line.ux * k * 1.5;
    if (line.now) urgent = true;
  }
  return { dx, dy, urgent };
}
// The signed angle from a to b, in (-π, π].
const angleTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Kite: flee the weighted centroid of nearby enemies, drift toward the arena centre, sidestep shots and beams, dash when crowded or about to be hit (aim is automatic).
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
  const dg = dodge(world), dl = Math.hypot(dg.dx, dg.dy);
  if (dl > 0) { mx += (dg.dx / dl) * DODGE_WEIGHT; my += (dg.dy / dl) * DODGE_WEIGHT; }
  const l = Math.hypot(mx, my);
  if (l > 1) { mx /= l; my /= l; }
  const noDash = world.challenge?.status === "active" && world.challenge.type === "noDash";
  const dash = (close >= CROWD_N || dg.urgent) && !noDash;
  return { mx, my, dash };
}

const ids = (list) => list.filter((i) => getAugment(i));

const available = (offers, owned) => ids(offers).filter((i) => (owned.get(i) || 0) < 3);

// synergy: a linked id (reaction partner or shared element with what is owned) if offered, else the highest rarity. Ties break by id.
const synergyPick = (offers, owned) => {
  const pool = available(offers, owned);
  const linked = linkedIds(owned);
  const link = pool.filter((i) => linked.has(i));
  const from = link.length ? link : pool;
  return from.sort((a, b) => TIER_RANK[getAugment(b).tier] - TIER_RANK[getAugment(a).tier] || (a < b ? -1 : 1))[0] ?? null;
};
// A survival item: extra hearts, a heal, or a shield (Beefcake's bubble). The synergy bot wants one once it owns SURVIVE_AFTER items.
const SURVIVE_AFTER = 3;
const survives = (id) => { const a = getAugment(id); return !!a && (a.kind === "shield" || a.stats?.maxHp > 0 || !!a.hooks?.some((h) => h.effect === "heal")); };
// firstCard: always the first card shown.
const firstPick = (offers, owned) => available(offers, owned)[0] ?? null;

// synergy reads the briefing's WEAK TO, as a player would: until the build owns a counter for each of the boss's first two layers,
// an offered counter for a missing layer wins; then, until it owns a survival item, an offered one wins; otherwise the plain synergy rule.
function synergyStrategy(key) {
  const counters = [0, 1].map((i) => counterIds(key, i));
  const pick = (offers, owned) => {
    for (const c of counters) {
      if ([...owned.keys()].some((id) => c.has(id))) continue;
      const hit = available(offers, owned).filter((i) => c.has(i));
      if (hit.length) return synergyPick(hit, owned);
    }
    if (owned.size >= SURVIVE_AFTER && ![...owned.keys()].some(survives)) { // then, once the build has a core, one way to take a heavy hit
      const safe = available(offers, owned).filter(survives);
      if (safe.length) return synergyPick(safe, owned);
    }
    return synergyPick(offers, owned);
  };
  // Fishes for a combo, as a build-minded player would: rerolls a reel with no reaction partner for the build and no counter it still needs.
  const reroll = (offers, owned) => {
    const pool = available(offers, owned), partners = new Set();
    for (const r of REACTIONS) if (r.needs.some((id) => owned.has(id))) for (const id of r.needs) if (!owned.has(id)) partners.add(id);
    const needed = counters.filter((c) => ![...owned.keys()].some((id) => c.has(id)));
    return !pool.some((i) => partners.has(i) || needed.some((c) => c.has(i)));
  };
  return { draft: (day) => pick(day.draft, new Map()), reel: pick, pod: pick, reroll };
}

const STRATEGIES = {
  firstCard: { draft: (day) => firstPick(day.draft, new Map()), reel: firstPick, pod: firstPick },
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
  const strat = strategy === "random" ? randomStrategy(key, seed) : strategy === "synergy" ? synergyStrategy(key) : STRATEGIES[strategy];
  if (!strat) throw new Error("unknown strategy " + strategy);
  const game = createGame(key, createStorage(), { rngSeed: seed * 7919 + 1 });
  opts.onGame?.(game);
  game.dive();
  game.release(opts.owned ? null : strat.draft(game.day));
  if (opts.owned) for (const [id, lvl] of opts.owned) game.owned.set(id, lvl); // forced build: the opening draft is skipped
  refreshStats(game.world); game.world.player.hp = game.world.player.maxHp;
  let guard = 0, challengesWon = 0;
  const podWant = (pod) => strat.pod(pod.offers, game.owned, game.world.tier);
  while (game.state !== "result" && guard++ < 1e6) {
    if (game.state === "dying") game.step(dt, null);
    else if (game.state === "fight" || game.state === "endless") {
      const w0 = game.world;
      game.step(dt, autopilot(w0, podWant));
      const ev = w0.events.challenge;
      if (ev) { if (ev.status === "won") challengesWon++; w0.events.challenge = null; }
    } else if (game.state === "pick") {
      const { offers } = game.world.pendingPick;
      game.takePick(strat.pod(offers, game.owned, game.world.tier) ?? offers[0] ?? null);
    }
    else if (game.state === "reel") {
      if (strat.reroll?.(game.reelOffers, game.owned) && game.reroll()) continue; // only the synergy bot rerolls
      game.takeReel(strat.reel(game.reelOffers, game.owned));
    } else if (game.state === "finalChoice") game.chooseEndless(true);
    else if (game.state === "reward") game.takeReward(game.rewardOffers[0] ?? null);
    else break;
  }
  const r = game.result, w = game.world;
  const endT = r.clearTime ?? w.runTime;
  return {
    tierReached: r.tierReached, cleared: r.cleared, clearTime: r.clearTime ?? null, endlessTier: r.endless?.tier ?? null, bosses: w.bossesBeaten,
    endlessT: w.endlessT, kills: w.kills, augments: game.owned.size, challengesWon, rerollsUsed: REROLLS - game.rerolls,
    build: r.build.map((id) => id + ":" + game.owned.get(id)), buildIds: [...r.build], levels: Object.fromEntries(game.owned), firstPick: r.firstPick, reactionIds: [...r.reactionIds], session: endT + FINAL_TIER * REEL_SECONDS, picks: w.picks.length, path: [...w.picks],
  };
}
