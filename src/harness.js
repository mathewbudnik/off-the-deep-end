// Headless harness: plays whole runs through the real game.js state machine with a deterministic autopilot.
//   simulateRun(key, strategy, seed, opts?) -> { tierReached, cleared, clearTime, endlessTier, bosses, endlessT, kills,
//                                                augments, challengesWon, build, session, picks, path }
// strategy: "synergy" | "firstCard" | "random" (only synergy spends reel rerolls). seed varies the random strategy and the world rng.
// opts: { dt = 1/20, owned = Map (forces a build, skips the opening draft), onGame(game) (called before the dive, e.g. to record the run), tells (the bot reads every boss's tells; see autopilot) }.
// Strategies are { draft(day) -> id, reel(offers, owned) -> id | null, pod(offers, owned, tier) -> id | null } (pods are free picks taken instantly in the pick state; null falls back to the first offer). The autopilot kites, and also steers to a holdZone
// circle, the nearest collector canister, or a drop pod whose offer the strategy wants; it never dashes during noDash.
// The finalChoice is always Continue and the endless reward is the first offer.
// augments = distinct owned augments at the end. session = clearTime (or time of death) + FINAL_TIER x REEL_SECONDS (3 s each; the 1-tap draft adds none). picks = augments taken, path = their ids in order.
import { REROLLS, createGame } from "./game.js";
import { ruleOf } from "./rules.js";
import { REACTIONS } from "./reactions.js";
import { createStorage } from "./storage.js";
import { getAugment } from "./augments.js";
import { rngFor } from "./rng.js";
import { ARENA, refreshStats } from "./world.js";
import { CHALLENGE_DEFS } from "./challenges.js";
import { steer } from "./walls.js";
import { ENEMY_TYPES, FINAL_TIER } from "./waves.js";
import { counterIds, linkedIds } from "./offers.js";
import { AMALGAM, TENTACLE, amalgamTune } from "./tentacles.js";
import { WARDEN, wardenTune } from "./warden.js";
import { LENS } from "./lens.js";
import { endlessTune } from "./endless_boss_attacks.js";

const REEL_SECONDS = 3; // estimated menu time per reel pick, for the session estimate
const NEAR = 220, CROWD = 70, CROWD_N = 4, GOAL_WEIGHT = 1.2, WALL_SHY = 34;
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
  const brood = world.enemies.find((e) => e.type === "brood" && e.hp > 0); // it hatches swarmers until it dies, and darts only reach the nearest mutant: swim to it
  if (brood) return brood;
  return null;
}

// Sidestep: for each enemy shot heading at the player, push sideways away from its path; for an aiming or firing eel, a
// winding-up lunger, a tentacle or the Warden's lane, step off its line; for the Warden's pound, make for the gap; for the
// Lens's sweep, get past the end of its arc. The bot reads the same tells a player sees.
function dodge(world, tells = false, react = REACT) {
  const p = world.player, seen = tells ? sightFor(world, react) : () => true; // the reading bot only answers a threat once it has had time to see it
  let dx = 0, dy = 0, urgent = false;
  for (const s of world.enemyShots) {
    if (!seen(s)) continue;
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
    const line = def?.beam && (e.mode === "aim" || e.mode === "beam") ? { ux: e.bx, uy: e.by, len: e.beamLen ?? def.beam.length, now: e.mode === "beam" }
      : def?.lunge && (e.mode === "windup" || e.mode === "lunge") ? { ux: e.lx, uy: e.ly, len: def.lunge.speed * def.lunge.time + def.lunge.cone, now: e.mode === "lunge" } : null;
    if (line && seen(`e${e.id}:${def.beam ? "beam" : "lunge"}`)) lines.push({ x: e.x, y: e.y, margin: BEAM_MARGIN, ...line });
    const w = e.warden; // the Warden's lane, as wide as the boss
    if (w && (w.phase === "brace" || w.phase === "charge") && seen(`w:charge${w.left}`)) lines.push({ x: e.x, y: e.y, ux: w.dx, uy: w.dy, len: WARDEN.chargeLen + e.radius, margin: e.radius + BEAM_MARGIN, now: w.phase === "charge" });
    if (w?.phase === "pound" && seen(`w:pound${w.pounds ?? 1}`)) { // head for the ring's gap, a little outside the boss; dash through the ring as it arrives
      const gx = e.x + Math.cos(w.gapAngle) * (e.radius + 40), gy = e.y + Math.sin(w.gapAngle) * (e.radius + 40), gd = Math.hypot(gx - p.x, gy - p.y) || 1;
      dx += ((gx - p.x) / gd) * 1.5; dy += ((gy - p.y) / gd) * 1.5;
      const r = Math.max(0, (w.t - WARDEN.poundWindup) / WARDEN.ringTime) * WARDEN.ringMax, arrive = (Math.hypot(p.x - e.x, p.y - e.y) - r) / (WARDEN.ringMax / WARDEN.ringTime);
      if (!w.hit && w.t >= WARDEN.poundWindup && arrive > -0.05 && arrive < 0.12) urgent = true;
    }
    const l = e.lens; // the Lens's sweep: get ahead of the beam and past the end of its arc, or out of its reach
    if (l && (l.phase === "tell" || l.phase === "sweep") && seen("l:sweep")) {
      const px = p.x - e.x, py = p.y - e.y, d = Math.hypot(px, py) || 1, sign = Math.sign(l.to - l.from);
      if (d < LENS.length + BEAM_MARGIN && [0, Math.PI].slice(0, l.beams.length).some((off) => sign * angleTo(l.beams[0] + off, Math.atan2(py, px)) >= -0.2)) {
        dx += (-py / d) * sign * 1.5 + (px / d); dy += (px / d) * sign * 1.5 + (py / d);
        if (l.phase === "sweep") urgent = true;
      }
    }
  }
  if (tells) { // the reading bot (playtest reports): every boss's tells, not only the Warden's, the Lens's and the tentacle lines
    const tell = bossTells(world, seen);
    dx += tell.dx; dy += tell.dy; urgent ||= tell.urgent; lines.push(...tell.lines);
  }
  for (const t of world.tentacles ?? []) // a tentacle's aim and slam: its line
    if ((t.phase === "aim" || t.phase === "slam") && seen(t)) lines.push({ x: t.x, y: t.y, ux: t.dx, uy: t.dy, len: TENTACLE.length, margin: BEAM_MARGIN,
      now: t.phase === "slam" || t.t > TENTACLE.warn + TENTACLE.aim - 0.12 }); // dash just as it comes down
  const gas = world.challenge?.status === "active" && world.challenge.gas; // a gas leak: swim out of the cloud's full size
  if (gas) {
    const rx = p.x - gas.x, ry = p.y - gas.y, d = Math.hypot(rx, ry), R = CHALLENGE_DEFS.gas.r + BEAM_MARGIN;
    if (d <= R) { dx += (d > 1 ? rx / d : 1) * 3; dy += (d > 1 ? ry / d : 0) * 3; }
  }
  for (const f of world.fuses ?? []) { // a dead bloater's fuse: get out of the burst, dash if it is about to go off
    const rx = p.x - f.x, ry = p.y - f.y, d = Math.hypot(rx, ry) || 1, R = ENEMY_TYPES.bloater.bloat.radius + BEAM_MARGIN;
    if (d > R || !seen(f)) continue;
    dx += (rx / d) * 2; dy += (ry / d) * 2;
    if (f.t < 0.15) urgent = true;
  }
  for (const line of lines) {
    const px = p.x - line.x, py = p.y - line.y, along = px * line.ux + py * line.uy, side = px * line.uy - py * line.ux;
    if (along < 0 || along > line.len || Math.abs(side) > line.margin) continue;
    const k = side >= 0 ? 1 : -1;
    dx += line.uy * k * 1.5; dy += -line.ux * k * 1.5;
    if (line.now) urgent = true;
  }
  return { dx, dy, urgent };
}
// The Dread Maw, Pyroclast, Vector and Rime Stalker, read from what the player sees: the marked spots (geysers, globs, spikes,
// lava pools), the boss winding up a move around itself, the blink mark, the prowl's line and the two wires. Each pushes the bot
// clear, and asks for a dash when the hit is about to land and the bot is still inside it. -> { dx, dy, urgent, lines }
const SOON = 0.15, SPOT_MARGIN = 8, DIVER = 8;
export function bossTells(world, seen = () => true) {
  const p = world.player, out = { dx: 0, dy: 0, urgent: false, lines: [] };
  const boss = world.enemies.find((q) => q.type === "boss" && q.boss && !q.boss.dead);
  if (boss && boss.contactHearts !== 0) { // every boss: keep off its body, which costs hearts to touch whenever a move does not say otherwise
    const rx = p.x - boss.x, ry = p.y - boss.y, d = Math.hypot(rx, ry) || 1, touch = boss.radius + DIVER;
    if (d < touch + 2 * SPOT_MARGIN) { out.dx += (rx / d) * 1.5; out.dy += (ry / d) * 1.5; if (d < touch + 2) out.urgent = true; }
  }
  const e = boss && (boss[boss.boss.strainId] || boss.amalgam) ? boss : null;
  // Get out of a circle around (x, y); dash if it goes off within SOON s and the bot is still in it.
  const away = (x, y, r, soon) => {
    const rx = p.x - x, ry = p.y - y, d = Math.hypot(rx, ry);
    if (d > r + SPOT_MARGIN) return;
    const ux = d > 0.5 ? rx / d : 1, uy = d > 0.5 ? ry / d : 0;
    out.dx += ux * 1.5; out.dy += uy * 1.5;
    if (soon && d <= r) out.urgent = true;
  };
  const spots = (list, r, soon) => { for (const q of list ?? []) if (!q.hit) away(q.x, q.y, r, soon); };
  const wd = boss?.warden; // the Warden's plates: each landing spot is marked from the throw
  if (wd?.phase === "toss" && !wd.landed && seen("w:toss")) { const K = wardenTune(boss); for (const q of wd.spots) away(q.x, q.y, K.plateLanding + DIVER, wd.t >= K.tossWindup + K.tossFlight - SOON); }
  if (!e) return out;
  const body = (reach) => e.radius + DIVER + reach; // a move around the boss itself
  if (e.amalgam) { amalgamTells(world, e, away, spots, body, out, seen); return out; }
  const st = e[e.boss.strainId], K = endlessTune(e);
  const ending = st.t <= SOON;
  if (st.phase !== "idle" && !seen(`${e.boss.strainId}:${st.move}`)) return out; // not seen long enough to answer
  switch (e.boss.strainId + ":" + st.phase) {
    case "dread_maw:tell": away(e.x, e.y, body(K.snapStep + K.snapReach), ending); break; // swim against the lure
    case "dread_maw:prowl_tell": case "dread_maw:prowl_rush":
      out.lines.push({ x: e.x, y: e.y, ux: st.aimX, uy: st.aimY, len: K.prowlLen + e.radius, margin: e.radius + K.prowlReach + DIVER, now: st.phase === "prowl_rush" || ending }); break;
    case "dread_maw:gnash": away(e.x, e.y, body(K.biteStep + K.biteReach), ending); break;
    case "pyroclast:tell": case "pyroclast:vent": away(e.x, e.y, body(K.ventReach), st.phase === "vent" || ending); break;
    case "pyroclast:geyser_tell": case "pyroclast:geyser_erupt": spots(st.geysers, K.geyserR + DIVER, st.phase === "geyser_erupt" || ending); break;
    case "pyroclast:magma_tell": spots(st.globs, K.poolR + DIVER, false); break; // a glob makes a pool: never walk onto it
    case "vector:grid_tell":
      for (const w of st.wires ?? []) {
        const len = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1;
        out.lines.push({ x: w.x1, y: w.y1, ux: (w.x2 - w.x1) / len, uy: (w.y2 - w.y1) / len, len, margin: DIVER + 4 + SPOT_MARGIN, now: ending });
      }
      break;
    case "vector:nova_tell": case "vector:nova": away(e.x, e.y, K.novaR + DIVER, st.phase === "nova" || ending); break;
    case "rime_stalker:tell": case "rime_stalker:slash": away(e.x, e.y, body(K.scytheStep + K.scytheReach), st.phase === "slash" || ending); break;
    case "rime_stalker:spikes_tell": case "rime_stalker:spikes_erupt": spots(st.spikes, K.spikeR + DIVER, st.phase === "spikes_erupt" || ending); break;
    case "rime_stalker:blink_tell": case "rime_stalker:blink_slash": away(st.bx ?? e.x, st.by ?? e.y, body(K.blinkReach), st.phase === "blink_slash" || ending); break;
  }
  if (e.boss.strainId === "pyroclast") spots(st.pools?.filter(seen), K.poolR + DIVER, false); // standing lava
  return out;
}

// The Hive Mother beyond its tentacle lines (dodge reads those): sac landing marks, the gulp, the sweep's half-disc (get behind
// it), the burrow's eruption ring, and the bloom's band along the walls.
function amalgamTells(world, e, away, spots, body, out, seen) {
  const p = world.player, a = e.amalgam, K = amalgamTune(e);
  if (a.phase === "idle" || a.phase === "tentacles" || !seen(`a:${a.phase}`)) { /* nothing new to answer */ }
  else if (a.phase === "sacs") spots(a.spots, K.sacLanding + DIVER, a.t >= K.sacFlight - SOON);
  else if (a.phase === "gulp" && a.t < K.gulpPull) away(e.x, e.y, body(K.gulpReach), a.t >= K.gulpPull - SOON);
  else if (a.phase === "sweep" && a.t < K.sweepTell + K.sweepTime) { // the half-disc faces where the diver was: swim out, and dash through the arm
    const rx = p.x - e.x, ry = p.y - e.y, d = Math.hypot(rx, ry) || 1, rel = angleTo(a.facing - Math.PI / 2, Math.atan2(ry, rx));
    if (rel >= -0.15 && rel <= Math.PI + 0.15 && d < K.sweepLen + SPOT_MARGIN) {
      out.dx += (rx / d) * 1.5; out.dy += (ry / d) * 1.5;
      const arrives = K.sweepTell + Math.min(1, Math.max(0, rel / Math.PI)) * K.sweepTime; // when the arm crosses the diver's bearing
      if (arrives - a.t <= SOON && arrives - a.t > -0.03) out.urgent = true;
    }
  } else if (a.phase === "burrow") {
    const lockEnd = K.burrowSink + K.burrowTrail + K.burrowLock;
    if (a.t >= K.burrowSink + K.burrowTrail && a.t < lockEnd) away(e.x, e.y, K.burrowR + DIVER, a.t >= lockEnd - SOON); // the ring is marked: leave it
  }
  const b = world.bloom;
  if (b && !b.up && seen("bloom")) { // the band rises along every wall: stand inside it
    const m = AMALGAM.bloomInset + SPOT_MARGIN, soon = b.t >= AMALGAM.bloomTell - SOON;
    const ix = p.x < m ? 1 : p.x > ARENA.w - m ? -1 : 0, iy = p.y < m ? 1 : p.y > ARENA.h - m ? -1 : 0;
    if (ix || iy) { out.dx += ix * 1.5; out.dy += iy * 1.5; if (soon) out.urgent = true; }
  }
}

// A human's reaction time: the reading bot answers a threat only REACT s after it first showed. Threats are objects (a shot, a
// tentacle, a spot) or strings (a boss's move); a string not seen this frame is forgotten, so the next time that move comes it counts again.
// SKILL: reaction times for the playtest players (Mathew 2026-11-15: the 0.25 s bot beat bosses no ordinary player should).
// A phone thumb that has to see, decide and swipe: a practised gamer ~0.3 s, a casual player ~0.5 s (choice reaction, not a button tap).
export const REACT = 0.25;
export const SKILL = Object.freeze({ ace: 0.25, gamer: 0.3, casual: 0.5 });
// How each playtest player drafts: the ace and the gamer chase synergies like a roguelike player; a casual player picks cards at random.
export const SKILL_DRAFT = Object.freeze({ ace: "synergy", gamer: "synergy", casual: "random" });
const SIGHT = new WeakMap();
function sightFor(world, react = REACT) {
  let m = SIGHT.get(world);
  if (!m || m.t !== world.t) { m = { t: world.t, objs: m?.objs ?? new WeakMap(), prev: m?.now ?? new Map(), now: new Map() }; SIGHT.set(world, m); }
  return (key) => {
    let at;
    if (typeof key === "object") { at = m.objs.get(key); if (at === undefined) m.objs.set(key, (at = world.t)); }
    else { at = m.now.get(key) ?? m.prev.get(key) ?? world.t; m.now.set(key, at); }
    return world.t - at >= react - 1e-9;
  };
}

// The signed angle from a to b, in (-π, π].
const angleTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// The point of the room with the most space round it (farthest from every wall and the room's edge), found once per set of walls:
// where a kiter wants to circle. A wall across the room leaves it in the middle of the bigger side.
const ROOMIEST = new WeakMap();
function roomiest(walls) {
  let best = ROOMIEST.get(walls);
  if (best) return best;
  let room = -1;
  for (let x = 25; x < ARENA.w; x += 25) for (let y = 25; y < ARENA.h; y += 25) {
    let d = Math.min(x, ARENA.w - x, y, ARENA.h - y);
    for (const q of walls) d = Math.min(d, Math.hypot(x - Math.min(q.x + q.w, Math.max(q.x, x)), y - Math.min(q.y + q.h, Math.max(q.y, y))));
    if (d > room) { room = d; best = { x, y }; }
  }
  ROOMIEST.set(walls, best);
  return best;
}

// Kite: flee the weighted centroid of nearby enemies, drift toward the arena centre, sidestep shots and beams, dash when crowded or about to be hit (aim is automatic).
// tells: false is the bot the balance gates were set against (tests/balance.test.js); true also reads every boss's tells (bossTells).
// The two disagree by weekday (docs/2026-11-15-game-audit.md §2.1), so moving the gates to the reading bot is Mathew's call.
export function autopilot(world, podWant = null, { tells = false, react = REACT } = {}) {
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
  // pull toward the middle of the room, stronger near its edges; in a room with walls, the middle of its biggest open space
  const walls = world.walls ?? [], home = walls.length ? roomiest(walls) : { x: ARENA.w / 2, y: ARENA.h / 2 };
  const cx = (home.x - p.x) / (ARENA.w / 2), cy = (home.y - p.y) / (ARENA.h / 2);
  mx += cx * 0.8; my += cy * 0.8;
  const goalAt = goal(world, podWant), g = goalAt && walls.length ? steer(world.nav, walls, p, goalAt, {}) : goalAt; // round a wall to it, like the chasers
  if (g) {
    const gd = Math.hypot(g.x - p.x, g.y - p.y) || 1;
    mx += ((g.x - p.x) / gd) * GOAL_WEIGHT; my += ((g.y - p.y) / gd) * GOAL_WEIGHT;
  }
  for (const q of walls) { // keep off the walls: a kiter pinned against one is caught
    const cx = Math.min(q.x + q.w, Math.max(q.x, p.x)), cy = Math.min(q.y + q.h, Math.max(q.y, p.y)), d = Math.hypot(p.x - cx, p.y - cy);
    if (d > 0 && d < WALL_SHY) { mx += ((p.x - cx) / d) * (1 - d / WALL_SHY) * 1.5; my += ((p.y - cy) / d) * (1 - d / WALL_SHY) * 1.5; }
  }
  const dg = dodge(world, tells, react), dl = Math.hypot(dg.dx, dg.dy);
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
  // Depth 3's reel trades (locker.js): patch up when 2+ hearts down with a reroll to spare; bleed for a roll only at 4+ full hearts.
  const patch = (game) => { const p = game.world.player; return p.maxHp - p.hp >= 2; };
  const bleed = (game) => { const p = game.world.player; return p.hp === p.maxHp && p.hp >= 4; };
  return { draft: (day) => pick(day.draft, new Map()), reel: pick, pod: pick, reroll, patch, bleed };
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
  const strat = opts.strategy ?? (strategy === "random" ? randomStrategy(key, seed) : strategy === "synergy" ? synergyStrategy(key) : STRATEGIES[strategy]); // opts.strategy: a caller's own { draft, reel, pod }
  if (!strat) throw new Error("unknown strategy " + strategy);
  const game = createGame(key, createStorage(), { rngSeed: seed * 7919 + 1, ...("rule" in opts ? { rule: opts.rule } : {}) }); // opts.rule: force a daily rule, or null for none (tools/rule_report.mjs)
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
      game.step(dt, autopilot(w0, podWant, { tells: !!opts.tells, react: opts.react ?? REACT }));
      const ev = w0.events.challenge;
      if (ev) { if (ev.status === "won") challengesWon++; w0.events.challenge = null; }
    } else if (game.state === "pick") {
      const { offers } = game.world.pendingPick;
      game.takePick(strat.pod(offers, game.owned, game.world.tier) ?? offers[0] ?? null);
    }
    else if (game.state === "reel") {
      if (strat.patch?.(game) && game.patch()) continue; // depth 3's reel trades (locker.js): only the synergy bot makes them
      if (strat.reroll?.(game.reelOffers, game.owned) && (game.rerolls > 0 || strat.bleed?.(game)) && game.reroll()) continue; // only the synergy bot rerolls
      game.takeReel(strat.reel(game.reelOffers, game.owned));
    } else if (game.state === "door") game.takeDoor(strat.door?.(game.doors, game) ?? 0); // a seeded random door unless the bot has a policy
    else if (game.state === "finalChoice") game.chooseEndless(true);
    else if (game.state === "reward") game.takeReward(game.rewardOffers[0] ?? null);
    else break;
  }
  const r = game.result, w = game.world;
  const endT = r.clearTime ?? w.runTime;
  return {
    tierReached: r.tierReached, cleared: r.cleared, clearTime: r.clearTime ?? null, endlessTier: r.endless?.tier ?? null, bosses: w.bossesBeaten,
    endlessT: w.endlessT, kills: w.kills, augments: game.owned.size, challengesWon, rerollsUsed: (ruleOf(game.day)?.rerolls ?? REROLLS) - game.rerolls,
    build: r.build.map((id) => id + ":" + game.owned.get(id)), buildIds: [...r.build], levels: Object.fromEntries(game.owned), firstPick: r.firstPick, reactionIds: [...r.reactionIds], session: endT + FINAL_TIER * REEL_SECONDS, picks: w.picks.length, path: [...w.picks],
  };
}
