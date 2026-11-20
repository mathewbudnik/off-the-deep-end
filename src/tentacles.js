// The Amalgam (design 2026-11-01 §12.3, slice B2; movesets design 2026-11-04 §4, slice M4): the Hive Mother days' boss.
// The floor is its body: its attacks come up from below. Moves per layer (amalgamMoves), picked by boss_moves.js:
// range rules (gulp close, sacs far), else a shuffle bag. Between moves it waits gap[layer] s (enrage shortens it).
//   slam   -> raises layer + 1 tentacles near the diver, `stagger` s apart. A tentacle's life, from t = 0: warn (a ring on the
//             floor) -> aim (risen; tracks the diver for `track` s, then locks) -> slam (the locked line hurts for 2 hearts)
//             -> recover (retracting; harmless) -> gone. Each warning shows the real hit line.
//   sacs   -> (far) lobs `sacs` egg sacs at and around the diver; each lands on a marked spot (sacHearts to stand in) and
//             is a prop that hatches sacHatch swarmers after sacTime s unless broken first (a dash through it, or darts)
//   gulp   -> (close) its maw inhales for gulpPull s, drawing the diver in at gulpSpeed, then bites (gulpHearts within
//             gulpReach of its body) and stays open, harmless, for gulpRecover s: the opening
//   sweep  -> (layer 2+) a giant tentacle sweeps the half-disc facing the diver (sweepLen long) after sweepTell s; the rest is safe
//   burrow -> (layer 2+) sinks, a ripple trails the diver for burrowTrail s, locks for burrowLock s on a marked ring, and the
//             boss erupts there (burrowHearts within burrowR); then it is stuck, harmless, for burrowStuck s: the opening.
//             The ripple is the boss: it can be shot while under, and touching it costs nothing
//   cage   -> (layer 3) `cageRing` tentacles in a ring around the diver with one gap, aimed at the ring's centre, rising in turn
//   bloom  -> (once, layer 3 under bloomAt of its hp) tentacles rise along every wall after bloomTell s and stay: the arena
//             shrinks by bloomInset on each side, and the band costs bloomHearts to be caught in as it rises
// world.tentacles = [{ x, y, t, phase, dx, dy, locked, hit, fixed }]; the boss keeps its move state in e.amalgam.
// Random choices come from rngFor(seedKey, "tentacles") only, so a day's Amalgam is the same for everyone.
import { rngFor } from "./rng.js";
import { ARENA } from "./world.js"; // read at call time: world.js imports this module too (like challenges.js)
import { LAYER_PACE, bracket, pacedGap, paced, pickMove, readAngle, readPoint } from "./boss_moves.js";
import { PROP_DEFS } from "./props.js";
import * as M from "./dmath.js";

export const TENTACLE = Object.freeze({
  near: 70, ringR: 70, // where they rise: this far from the diver (the cage: a ring of this radius)
  warn: 0.9, aim: 0.6, track: 0.2, slam: 0.15, recover: 0.5, // seconds; the aim locks after `track`
  length: 120, width: 18, hearts: 2,
  stagger: 0.35, firstAt: 1.2, afterBreak: 0.9,
});
export const AMALGAM = Object.freeze({
  gap: [2.0, 1.8, 1.6], close: 90, far: 210, // balance pass 2026-11-04: back to the pre-moveset clear rate (design doc)
  sacs: 3, sacSpread: 60, sacFlight: 0.8, sacLanding: 14, sacHearts: 1, sacTime: 1.5, sacHatch: 2,
  gulpPull: 0.7, gulpSpeed: 55, gulpReach: 30, gulpHearts: 1, gulpRecover: 0.7,
  sweepTell: 0.9, sweepTime: 0.6, sweepLen: 240, sweepWidth: 20, sweepHearts: 1,
  burrowSink: 0.4, burrowTrail: 1.2, burrowSpeed: 260, burrowLock: 0.6, burrowR: 46, burrowHearts: 1, burrowStuck: 1.0,
  cageRing: 6, cageStagger: 0.15,
  bloomAt: 0.25, bloomTell: 1.5, bloomInset: 50, bloomHearts: 1,
});
const DIVER_R = 8;
// AMALGAM with the day's mutation over it (bosses.js MUTATIONS), kept on the boss: slamExtra adds tentacles to every slam.
const AMALGAM_TELLS = ["sacFlight", "gulpPull", "sweepTell", "burrowLock", "bloomTell"]; // shorter each layer (boss_moves.js paced)
export const amalgamTune = (e) => paced(e, (e.tune ??= Object.freeze({ ...AMALGAM, slamExtra: 0, ...e.boss?.mutation?.set })), AMALGAM_TELLS);
export const amalgamMoves = (layer) => (layer === 0 ? ["slam", "sacs", "gulp"] : layer === 1 ? ["slam", "sweep", "burrow", "sacs", "gulp"] : ["cage", "sweep", "burrow", "sacs", "gulp"]);
export const tentaclesPerCycle = (layer) => Math.min(2, layer + 1);
export const tentaclePhase = (t) => t < 0 ? "wait" : t < TENTACLE.warn ? "warn" : t < TENTACLE.warn + TENTACLE.aim ? "aim"
  : t < TENTACLE.warn + TENTACLE.aim + TENTACLE.slam ? "slam" : t < TENTACLE.warn + TENTACLE.aim + TENTACLE.slam + TENTACLE.recover ? "recover" : "gone";

const onLine = (t, p) => {
  const rx = p.x - t.x, ry = p.y - t.y, along = rx * t.dx + ry * t.dy, across = Math.abs(rx * t.dy - ry * t.dx);
  return along >= 0 && along <= TENTACLE.length && across <= TENTACLE.width / 2 + DIVER_R;
};
const angleGap = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
const inside = (v, m, max) => Math.min(max - m, Math.max(m, v));
// The play area while the bloom stands: the arena less bloomInset on every side.
export const bloomRect = (world) => {
  const m = world.bloom?.up ? AMALGAM.bloomInset : 0;
  return { x0: m, y0: m, x1: ARENA.w - m, y1: ARENA.h - m };
};

function toIdle(boss, a, layer) {
  Object.assign(a, { phase: "idle", t: pacedGap(AMALGAM.gap[0], layer) * Math.max(0.5, 1 / (boss.enrage ?? 1)) });
  boss.busy = false; boss.contactHearts = undefined;
}
const tentacle = (x, y, t0, extra = {}) => ({ x: inside(x, 0, ARENA.w), y: inside(y, 0, ARENA.h), t: t0, phase: tentaclePhase(t0), dx: 0, dy: 0, locked: false, hit: false, ...extra });

// Called by world.js each fight frame, after the diver moves; hurt(world, hearts, from) and spawn(world, type, hpMult, dmgMult) are world.js's own.
export function tickTentacles(world, dt, { hurt, spawn }) {
  const boss = world.enemies.find((e) => e.type === "boss" && e.boss && !e.boss.dead);
  if (!boss || boss.boss.strainId !== "hive_mother") { // the Amalgam is dead or gone: its tentacles and its bloom wall go with it (it stayed into endless)
    if (world.tentacles?.length) world.tentacles = [];
    world.bloom = null;
    return;
  }
  world.tentacles ??= [];
  const K = amalgamTune(boss);
  world.bossRng ??= rngFor(world.day.seedKey, "tentacles");
  const p = world.player, layer = boss.boss.phaseIndex, rng = world.bossRng;
  const a = (boss.amalgam ??= { phase: "idle", t: TENTACLE.firstAt, sacN: 0 });
  const dist = M.hypot(p.x - boss.x, p.y - boss.y);
  tickBloom(world, dt, boss, hurt);
  tickSacs(world, spawn);
  switch (a.phase) {
    case "idle": {
      a.t -= dt;
      if (a.t > 0) break;
      boss.busy = true;
      if (layer === 2 && !world.bloom && boss.hp <= boss.maxHp * K.bloomAt) { world.bloom = { t: 0, up: false, hit: false }; toIdle(boss, a, layer); break; } // the desperation move, once
      startAmalgamMove(world, boss, pickMove(a, amalgamMoves(layer), dist, rng, { close: K.close, far: K.far, closeMove: "gulp", farMove: "sacs" }));
      break;
    }
    case "tentacles": if (!world.tentacles.length) toIdle(boss, a, layer); break;
    case "sacs": {
      a.t += dt;
      if (a.t < K.sacFlight) break;
      if (a.spots.some((s) => M.hypot(p.x - s.x, p.y - s.y) <= K.sacLanding + DIVER_R)) hurt(world, K.sacHearts, { x: boss.x, y: boss.y });
      for (const s of a.spots) world.props.push({ type: "sac", x: s.x, y: s.y, id: `sac${a.sacN++}`, hp: PROP_DEFS.sac.hp, r: PROP_DEFS.sac.r, hitT: -Infinity, hatchAt: world.t + K.sacTime });
      toIdle(boss, a, layer);
      break;
    }
    case "gulp": {
      a.t += dt;
      if (a.t < K.gulpPull) { // the inhale: a steady pull towards the maw, never closer than its lip
        const d = dist || 1, step = Math.min(K.gulpSpeed * dt, Math.max(0, d - boss.radius - DIVER_R - 6)); // stops short of touching it
        p.x -= ((p.x - boss.x) / d) * step; p.y -= ((p.y - boss.y) / d) * step;
        break;
      }
      if (!a.hit) { a.hit = true; boss.contactHearts = 0; if (dist <= boss.radius + K.gulpReach + DIVER_R) hurt(world, K.gulpHearts, { x: boss.x, y: boss.y }); }
      if (a.t >= K.gulpPull + K.gulpRecover) toIdle(boss, a, layer);
      break;
    }
    case "sweep": {
      a.t += dt;
      const k = (a.t - K.sweepTell) / K.sweepTime;
      if (k >= 0 && k <= 1 && !a.hit) { // the arm turns from one edge of the half-disc to the other
        const arm = a.facing - Math.PI / 2 + k * Math.PI, rx = p.x - boss.x, ry = p.y - boss.y;
        const along = rx * M.cos(arm) + ry * M.sin(arm), across = Math.abs(-rx * M.sin(arm) + ry * M.cos(arm));
        if (along >= 0 && along <= K.sweepLen && across <= K.sweepWidth / 2 + DIVER_R) { a.hit = true; hurt(world, K.sweepHearts, { x: boss.x, y: boss.y }); }
      }
      if (k > 1) toIdle(boss, a, layer);
      break;
    }
    case "burrow": {
      a.t += dt;
      const trailEnd = K.burrowSink + K.burrowTrail, lockEnd = trailEnd + K.burrowLock;
      if (a.t >= K.burrowSink && a.t < trailEnd) { // under the floor: the ripple (the boss) closes on where the diver will be as it erupts
        const q = readPoint(world, lockEnd - a.t, layer), d = M.hypot(q.x - boss.x, q.y - boss.y) || 1, step = Math.min(d, K.burrowSpeed * dt);
        boss.x += ((q.x - boss.x) / d) * step; boss.y += ((q.y - boss.y) / d) * step;
      }
      a.under = a.t >= K.burrowSink * 0.5 && a.t < lockEnd;
      if (a.t >= lockEnd && !a.hit) { a.hit = true; if (dist <= K.burrowR + DIVER_R) hurt(world, K.burrowHearts, { x: boss.x, y: boss.y }); }
      if (a.t >= lockEnd + K.burrowStuck) toIdle(boss, a, layer);
      break;
    }
  }
  tickTentacleLines(world, dt / LAYER_PACE.tell[Math.min(2, layer)], p, hurt, layer); // a tentacle's whole life runs faster each layer
  if (a.phase === "tentacles") boss.busy = world.tentacles.some((t) => t.phase === "wait" || t.phase === "warn" || t.phase === "aim"); // it roots while it summons, like Illaoi
}

// Starts one of the Amalgam's moves (pickMove's choice; tests call it directly).
export function startAmalgamMove(world, boss, next) {
  const p = world.player, layer = boss.boss.phaseIndex, rng = world.bossRng, a = boss.amalgam, K = amalgamTune(boss);
  boss.busy = true;
  if (next === "slam") {
    for (let i = 0; i < tentaclesPerCycle(layer) + K.slamExtra; i++) { // each rises near where the diver will be as it slams (boss_moves.js readPoint)
      const ang = rng() * Math.PI * 2, q = readPoint(world, (TENTACLE.warn + TENTACLE.aim + i * TENTACLE.stagger) * LAYER_PACE.tell[Math.min(2, layer)], layer);
      world.tentacles.push(tentacle(inside(q.x + M.cos(ang) * TENTACLE.near, 10, ARENA.w), inside(q.y + M.sin(ang) * TENTACLE.near, 10, ARENA.h), -i * TENTACLE.stagger));
    }
    a.phase = "tentacles";
  } else if (next === "cage") { // a ring around the diver with one gap, every tentacle aimed at the centre: get out through the gap
    const base = rng() * Math.PI * 2, gapAt = Math.floor(rng() * K.cageRing), cx = p.x, cy = p.y;
    for (let i = 0, n = 0; i < K.cageRing; i++) {
      if (i === gapAt) continue;
      const ang = base + (i * Math.PI * 2) / K.cageRing, x = cx + M.cos(ang) * TENTACLE.ringR, y = cy + M.sin(ang) * TENTACLE.ringR;
      const d = M.hypot(cx - x, cy - y) || 1;
      world.tentacles.push(tentacle(x, y, -(n++) * K.cageStagger, { fixed: true, locked: true, dx: (cx - x) / d, dy: (cy - y) / d }));
    }
    Object.assign(a, { phase: "tentacles", gapAngle: base + (gapAt * Math.PI * 2) / K.cageRing });
  } else if (next === "sacs") {
    const [c, next] = bracket(world, K.sacFlight), swim = M.hypot(next.x - c.x, next.y - c.y) > 4, spots = [{ x: c.x, y: c.y }], a0 = rng() * Math.PI * 2; // one on the diver, one where it is going
    for (let i = 1; i < K.sacs; i++) { const ang = a0 + (i * Math.PI * 2) / (K.sacs - 1), at = i === 1 && swim ? next : { x: c.x + M.cos(ang) * K.sacSpread, y: c.y + M.sin(ang) * K.sacSpread }; spots.push({ x: inside(at.x, 20, ARENA.w), y: inside(at.y, 20, ARENA.h) }); }
    Object.assign(a, { phase: "sacs", t: 0, spots });
  } else if (next === "gulp") Object.assign(a, { phase: "gulp", t: 0, hit: false });
  else if (next === "sweep") Object.assign(a, { phase: "sweep", t: 0, hit: false, facing: readAngle(world, boss.x, boss.y, K.sweepTell + K.sweepTime * 0.5, layer) }); // faces where the diver is going
  else { Object.assign(a, { phase: "burrow", t: 0, hit: false }); boss.contactHearts = 0; }
}

function tickTentacleLines(world, dt, p, hurt, layer = 0) {
  for (const t of world.tentacles) {
    t.t += dt;
    const ph = t.phase = tentaclePhase(t.t); // stored for the renderer
    if (!t.fixed && (ph === "warn" || (ph === "aim" && t.t < TENTACLE.warn + TENTACLE.track))) { // still tracking where the diver will be as it slams
      const q = readPoint(world, (TENTACLE.warn + TENTACLE.aim - t.t) * LAYER_PACE.tell[Math.min(2, layer)], layer), d = M.hypot(q.x - t.x, q.y - t.y) || 1;
      t.dx = (q.x - t.x) / d; t.dy = (q.y - t.y) / d;
    } else if (ph === "aim") t.locked = true;
    if (ph === "slam" && !t.hit && onLine(t, p)) { t.hit = true; hurt(world, TENTACLE.hearts, { x: t.x, y: t.y }); }
  }
  world.tentacles = world.tentacles.filter((t) => t.phase !== "gone");
}

// Egg sacs hatch sacHatch swarmers each once their time is up; one broken first (hitProp) simply goes.
function tickSacs(world, spawn) {
  if (!world.props.some((q) => q.type === "sac" && q.hatchAt <= world.t)) return;
  for (const q of world.props.filter((s) => s.type === "sac" && s.hatchAt <= world.t)) {
    world.props = world.props.filter((s) => s !== q);
    for (let i = 0; i < AMALGAM.sacHatch; i++) {
      const e = spawn(world, "swarmer", world.plan?.hpMult ?? 1, world.plan?.dmgMult ?? 1), ang = (i * Math.PI * 2) / AMALGAM.sacHatch;
      e.x = inside(q.x + M.cos(ang) * 10, 0, ARENA.w); e.y = inside(q.y + M.sin(ang) * 10, 0, ARENA.h);
    }
  }
}

// The bloom: a warning band along every wall for bloomTell s, then the band rises and stays. A diver caught in it as it rises
// is pushed inside and pays bloomHearts once; after that the band is a wall.
function tickBloom(world, dt, boss, hurt) {
  const b = world.bloom;
  if (!b) return;
  b.t += dt;
  if (b.t < amalgamTune(boss).bloomTell) return;
  const p = world.player, r = (b.up = true, bloomRect(world));
  const x = Math.min(r.x1, Math.max(r.x0, p.x)), y = Math.min(r.y1, Math.max(r.y0, p.y));
  if (!b.hit && (x !== p.x || y !== p.y)) hurt(world, AMALGAM.bloomHearts, { x: boss.x, y: boss.y }); // caught as it rises
  b.hit = true; p.x = x; p.y = y;
}

// A layer break: every live tentacle is cancelled, and the next move waits a 1 s reset. Sacs and the bloom stay.
export function cancelTentacles(world) {
  world.tentacles = [];
  const boss = world.enemies.find((e) => e.type === "boss" && e.boss?.strainId === "hive_mother");
  if (!boss) return;
  boss.busy = false; boss.contactHearts = undefined;
  if (boss.amalgam) Object.assign(boss.amalgam, { phase: "idle", t: TENTACLE.afterBreak, under: false });
}
