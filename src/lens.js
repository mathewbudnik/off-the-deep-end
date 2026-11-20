// The Lens (design 2026-11-01 §12.3, slice B4; movesets design 2026-11-04 §4, slice M5): the Prism Core days' boss.
// A floating prism: clean lines, angles and reflections, geometry you can learn. Moves per layer (lensMoves), picked by
// boss_moves.js: the fan when the diver is far, else a shuffle bag. Between moves it chases for gap[layer] s (enrage shortens it).
//   sweep   -> tell: holds still; the beam shows at its start angle along with the whole 90° it will sweep, centred on the diver;
//              sweep: the beam turns through sweepArc over `sweep` s; touching it costs beamHearts (2) once per sweep
//   twin    -> (layer 2+) the same with a second beam 180° away
//   fan     -> (far) glows for fanTell s, then fires lensFan(layer) crystal shards at the diver (1 heart each, like any boss shot)
//   refract -> sets `crystals` prism crystals around itself (props: solid, cover, breakable). Each has a facet angle; for the rest
//              of the layer, a beam that meets a crystal leaves it along that facet. Shoot or dash one to break it
//   spiral  -> (layer 2+) glows for spiralTell s, spins firing spiralArms shards every spiralEvery s for spiralTime s, then is
//              dizzy (still, harmless, no attacks) for `dizzy` s: the opening
//   cage    -> (layer 3) sets a fresh ring of crystals and links itself and them with beams that turn about it for cageTime s
//              after cageTell s; the gaps between beams are safe (cageHearts once)
//   overload-> (once, layer 3 under overloadAt of its hp) sets crystals beside the diver, charges for overloadTell s, then floods
//              the arena with light: overloadHearts unless the diver stands in a crystal's shadow (a crystal between it and the Lens)
// The boss keeps its state in e.lens; e.busy keeps world.js's chase off it while it holds still. Random choices come from rngFor(seedKey, "lens").
import { rngFor } from "./rng.js";
import { ARENA } from "./world.js"; // read at call time: world.js imports this module too
import { BOSS_SHOT, aimShot, pacedGap, paced, pickMove, readAngle } from "./boss_moves.js";
import { PROP_DEFS } from "./props.js";
import * as M from "./dmath.js";

export const LENS = Object.freeze({
  gap: [1.6, 1.3, 1.0], firstAt: 1.2, afterBreak: 0.9,
  tell: 0.8, sweep: 2.0, sweepArc: Math.PI / 2, length: 220, width: 16, beamHearts: 2, recover: 0.4, // harder pass 2026-11-15: width 16 (12), shards 215 (195)
  fanTell: 0.4, fanSpread: Math.PI / 3, shardSpeed: 215, maxBullets: 10,
  chase: 1.5, // its chase speed between moves, x the boss's own (2.0 before the balance pass: more moves meant more chasing, and more contact hits)
  far: 220,
  crystals: 2, crystalR: [100, 150], crystalAimJitter: 0.6,
  spiralTell: 0.6, spiralTime: 2.0, spiralEvery: 0.15, spiralArms: 4, spiralTurn: 1.6, spiralLife: 1.6, spiralCap: 28, dizzy: 1.0,
  cageTell: 0.8, cageTime: 3.0, cageR: 120, cageRing: 3, cageTurn: 0.6, cageHearts: 2,
  overloadAt: 0.25, overloadTell: 1.5, overloadSide: 90, overloadHearts: 3, overloadFlash: 0.4,
});
const DIVER_R = 8;
// LENS with the day's mutation over it (bosses.js MUTATIONS), kept on the boss.
const LENS_TELLS = ["tell", "fanTell", "spiralTell", "cageTell", "overloadTell"]; // shorter each layer (boss_moves.js paced)
export const lensTune = (e) => paced(e, (e.tune ??= Object.freeze({ ...LENS, ...e.boss?.mutation?.set })), LENS_TELLS);
export const lensMoves = (layer) => (layer === 0 ? ["sweep", "fan", "refract"] : layer === 1 ? ["sweep", "twin", "spiral", "fan", "refract"] : ["cage", "twin", "spiral", "fan", "refract"]);
export const lensBeams = (layer) => (layer >= 2 ? 2 : 1); // kept for the twin: two beams 180° apart
export const lensFan = (layer) => (layer === 0 ? 3 : 5);
const crystalsOf = (world) => world.props.filter((q) => q.type === "crystal");

function toIdle(e, l, layer) {
  Object.assign(l, { phase: "idle", t: pacedGap(LENS.gap[0], layer) * Math.max(0.5, 1 / (e.enrage ?? 1)) });
  e.busy = false; e.contactHearts = undefined;
}

// Distance from point (px, py) to the segment s, or Infinity past either end.
function segDist(s, px, py) {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1, len = M.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const along = (px - s.x1) * ux + (py - s.y1) * uy;
  if (along < 0 || along > len) return Infinity;
  return Math.abs((px - s.x1) * -uy + (py - s.y1) * ux);
}

// The path of a beam leaving (x, y) at angle a, LENS.length long in all: it enters the first crystal it meets and leaves along
// that crystal's facet (each crystal once). Returns segments [{ x1, y1, x2, y2 }].
export function beamPath(x, y, a, crystals) {
  const out = [], used = new Set();
  let left = LENS.length;
  for (let n = 0; n <= crystals.length && left > 0; n++) {
    const dx = M.cos(a), dy = M.sin(a);
    let hit = null, hitAt = left;
    for (const c of crystals) {
      if (used.has(c)) continue;
      const along = (c.x - x) * dx + (c.y - y) * dy, across = Math.abs((c.x - x) * -dy + (c.y - y) * dx);
      if (along > 0 && along < hitAt && across <= c.r) { hit = c; hitAt = along; }
    }
    if (!hit) { out.push({ x1: x, y1: y, x2: x + dx * left, y2: y + dy * left }); break; }
    out.push({ x1: x, y1: y, x2: hit.x, y2: hit.y });
    used.add(hit); left -= hitAt; x = hit.x; y = hit.y; a = hit.aim;
  }
  return out;
}

// True when a crystal sits on the line from the Lens to the diver, nearer the Lens: the diver is in its shadow.
export function inShadow(e, p, crystals) {
  const d = M.hypot(p.x - e.x, p.y - e.y) || 1, ux = (p.x - e.x) / d, uy = (p.y - e.y) / d;
  return crystals.some((c) => { const along = (c.x - e.x) * ux + (c.y - e.y) * uy; return along > 0 && along < d && Math.abs((c.x - e.x) * -uy + (c.y - e.y) * ux) <= c.r; });
}

function setCrystal(world, x, y, aim) {
  const d = PROP_DEFS.crystal;
  world.crystalN = (world.crystalN ?? 0) + 1;
  world.props.push({ type: "crystal", x: Math.min(ARENA.w - 20, Math.max(20, x)), y: Math.min(ARENA.h - 20, Math.max(20, y)), aim, id: `crystal${world.crystalN}`, hp: d.hp, r: d.r, hitT: -Infinity });
}
const clearCrystals = (world) => { world.props = world.props.filter((q) => q.type !== "crystal"); };

// Starts one of the Lens's moves (pickMove's choice; tests call it directly).
export function startLensMove(world, e, next) {
  const l = e.lens, p = world.player, rng = world.lensRng, layer = e.boss.phaseIndex, K = lensTune(e);
  if (next === "sweep" || next === "twin") {
    const mid = readAngle(world, e.x, e.y, K.tell + K.sweep * 0.5, layer), dir = rng() < 0.5 ? -1 : 1, from = mid - (dir * K.sweepArc) / 2; // centred on where the diver is going
    Object.assign(l, { phase: "tell", t: 0, from, to: from + dir * K.sweepArc, hit: false, twin: next === "twin" });
    l.beams = l.twin ? [from, from + Math.PI] : [from];
    e.busy = true;
  } else if (next === "fan") Object.assign(l, { phase: "fan", t: 0 });
  else if (next === "refract") {
    clearCrystals(world);
    const a0 = M.atan2(p.y - e.y, p.x - e.x);
    for (let i = 0; i < K.crystals; i++) { // either side of the line to the diver, facets turned towards where the diver is
      const a = a0 + (i % 2 ? 1 : -1) * (0.5 + rng() * 0.6), r = K.crystalR[0] + rng() * (K.crystalR[1] - K.crystalR[0]);
      const x = e.x + M.cos(a) * r, y = e.y + M.sin(a) * r;
      setCrystal(world, x, y, M.atan2(p.y - y, p.x - x) + (rng() - 0.5) * K.crystalAimJitter);
    }
    toIdle(e, l, layer);
  } else if (next === "spiral") { Object.assign(l, { phase: "spiral", t: 0, spin: rng() * Math.PI * 2, fired: 0 }); e.busy = true; }
  else if (next === "cage") {
    clearCrystals(world);
    const a0 = rng() * Math.PI * 2;
    for (let i = 0; i < K.cageRing; i++) { const a = a0 + (i * Math.PI * 2) / K.cageRing; setCrystal(world, e.x + M.cos(a) * K.cageR, e.y + M.sin(a) * K.cageR, 0); }
    Object.assign(l, { phase: "cage", t: 0, hit: false, cx: e.x, cy: e.y, spin: rng() < 0.5 ? -1 : 1 });
    e.busy = true;
  } else { // overload: crystals either side of the diver, square to the line from the Lens
    clearCrystals(world);
    const a = M.atan2(p.y - e.y, p.x - e.x);
    for (const s of [-1, 1]) setCrystal(world, p.x + M.cos(a + (s * Math.PI) / 2) * K.overloadSide, p.y + M.sin(a + (s * Math.PI) / 2) * K.overloadSide, a);
    Object.assign(l, { phase: "overload", t: 0, hit: false });
    e.busy = true;
  }
}

// The cage's beams: from its centre to each crystal, and from each crystal to the next.
export function cageBeams(l, crystals) {
  return crystals.flatMap((c, i) => { const n = crystals[(i + 1) % crystals.length]; return [{ x1: l.cx, y1: l.cy, x2: c.x, y2: c.y }, { x1: c.x, y1: c.y, x2: n.x, y2: n.y }]; });
}

// Called by world.js each fight frame, before contact damage; hurt(world, hearts, from) is world.js's own.
export function tickLens(world, dt, { hurt }) {
  const e = world.enemies.find((q) => q.type === "boss" && q.boss && !q.boss.dead);
  if (!e || e.boss.strainId !== "prism_core") return;
  const K = lensTune(e);
  const l = (e.lens ??= { phase: "idle", t: K.firstAt });
  e.chaseMult = K.chase;
  world.lensRng ??= rngFor(world.day.seedKey, "lens");
  const p = world.player, layer = e.boss.phaseIndex, crystals = crystalsOf(world);
  const touches = (segs) => segs.some((s) => segDist(s, p.x, p.y) <= K.width / 2 + DIVER_R);
  switch (l.phase) {
    case "idle": {
      l.t -= dt;
      if (l.t > 0) return;
      if (layer === 2 && !l.overloadDone && e.hp <= e.maxHp * K.overloadAt) { l.overloadDone = true; startLensMove(world, e, "overload"); return; } // once
      startLensMove(world, e, pickMove(l, lensMoves(layer), M.hypot(p.x - e.x, p.y - e.y), world.lensRng, { far: K.far, farMove: "fan" }));
      return;
    }
    case "tell": {
      l.t += dt;
      l.paths = l.beams.map((a) => beamPath(e.x, e.y, a, crystals));
      if (l.t >= K.tell) Object.assign(l, { phase: "sweep", t: 0 });
      return;
    }
    case "sweep": {
      l.t += dt;
      const k = Math.min(1, l.t / K.sweep), at = l.from + (l.to - l.from) * k;
      l.beams = l.twin ? [at, at + Math.PI] : [at];
      l.paths = l.beams.map((a) => beamPath(e.x, e.y, a, crystals));
      if (!l.hit && touches(l.paths.flat())) { l.hit = true; hurt(world, K.beamHearts, { x: e.x, y: e.y }); }
      if (k >= 1) { Object.assign(l, { phase: "recover", t: 0 }); e.busy = false; } // the sweep is done: it drifts after the diver again
      return;
    }
    case "recover": {
      l.t += dt;
      if (l.t >= K.recover) toIdle(e, l, layer);
      return;
    }
    case "fan": {
      l.t += dt;
      if (l.t < K.fanTell) return;
      const n = lensFan(layer), speed = K.shardSpeed * BOSS_SHOT.speed[Math.min(2, layer)], aim = aimShot(world, e.x, e.y, speed, layer); // the middle shard meets the swimming diver
      const room = K.maxBullets - world.enemyShots.filter((s) => s.crystal && !s.spiral).length;
      for (let i = 0; i < Math.min(n, room); i++) {
        const a = aim + K.fanSpread * (i / (n - 1) - 0.5);
        world.enemyShots.push({ x: e.x, y: e.y, vx: M.cos(a) * speed, vy: M.sin(a) * speed, life: 4, crystal: true, r: BOSS_SHOT.r });
      }
      toIdle(e, l, layer);
      return;
    }
    case "spiral": {
      l.t += dt;
      const spin = l.t - K.spiralTell;
      if (spin < 0) return;
      if (spin < K.spiralTime) { // a volley of spiralArms shards each spiralEvery s, the arms turning as it spins
        while (l.fired * K.spiralEvery <= spin) {
          const base = l.spin + l.fired * K.spiralEvery * K.spiralTurn, live = world.enemyShots.filter((s) => s.spiral).length;
          for (let i = 0; i < K.spiralArms && live + i < K.spiralCap; i++) {
            const a = base + (i * Math.PI * 2) / K.spiralArms;
            const v = K.shardSpeed * BOSS_SHOT.speed[Math.min(2, layer)];
            world.enemyShots.push({ x: e.x, y: e.y, vx: M.cos(a) * v, vy: M.sin(a) * v, life: K.spiralLife, crystal: true, spiral: true, r: BOSS_SHOT.r });
          }
          l.fired++;
        }
        return;
      }
      Object.assign(l, { phase: "dizzy", t: 0 }); e.contactHearts = 0; // spun out: the opening
      return;
    }
    case "dizzy": {
      l.t += dt;
      if (l.t >= K.dizzy) toIdle(e, l, layer);
      return;
    }
    case "cage": {
      l.t += dt;
      if (l.t > K.cageTell) for (const c of crystals) { // once the beams are live, each crystal turns about the cage's centre
        const a = M.atan2(c.y - l.cy, c.x - l.cx) + K.cageTurn * l.spin * dt, r = M.hypot(c.x - l.cx, c.y - l.cy);
        c.x = l.cx + M.cos(a) * r; c.y = l.cy + M.sin(a) * r;
      }
      l.paths = [cageBeams(l, crystals)];
      if (l.t > K.cageTell && !l.hit && touches(l.paths[0])) { l.hit = true; hurt(world, K.cageHearts, { x: e.x, y: e.y }); }
      if (l.t >= K.cageTell + K.cageTime) { l.paths = null; toIdle(e, l, layer); }
      return;
    }
    case "overload": {
      l.t += dt;
      if (l.t >= K.overloadTell && !l.hit) { l.hit = true; if (!inShadow(e, p, crystals)) hurt(world, K.overloadHearts, { x: e.x, y: e.y }); }
      if (l.t >= K.overloadTell + K.overloadFlash) toIdle(e, l, layer);
    }
  }
}

// A layer break: the Lens stops, its shards and crystals clear, and it waits a 1 s reset before its next attack (design §12.2).
export function cancelLens(world) {
  const e = world.enemies.find((q) => q.type === "boss" && q.lens);
  if (!e) return;
  Object.assign(e.lens, { phase: "idle", t: LENS.afterBreak, paths: null });
  e.busy = false; e.contactHearts = undefined;
  world.enemyShots = world.enemyShots.filter((s) => !s.crystal);
  clearCrystals(world);
}
