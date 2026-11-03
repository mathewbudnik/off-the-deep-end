// The Lens (design 2026-11-01 §12.3, slice B4): the Prism Core days' boss.
//   idle    -> chases as usual for gap[layer] s (enrage shortens it)
//   tell    -> holds still; the beam shows at its start angle along with the whole 90° it will sweep, centred on the diver
//   sweep   -> the beam turns through sweepArc over `sweep` s; touching it costs beamHearts (2) once per sweep.
//              On layer 3 a second beam 180° away sweeps with it.
//   recover -> chases again for `recover` s
//   fan     -> still chasing, glows for fanTell s, then fires lensFan(layer) crystal shards at the diver (1 heart each, like any boss shot)
// The boss keeps its state in e.lens; e.busy keeps world.js's chase off it during the tell and sweep only. Random choices come from rngFor(seedKey, "lens").
import { rngFor } from "./rng.js";

export const LENS = Object.freeze({
  gap: [1.6, 1.3, 1.0], firstAt: 1.2, afterBreak: 0.9,
  tell: 0.8, sweep: 2.0, sweepArc: Math.PI / 2, length: 220, width: 12, beamHearts: 2, recover: 0.4,
  fanTell: 0.4, fanSpread: Math.PI / 3, shardSpeed: 195, maxBullets: 10,
  chase: 2.0, // its chase speed between sweeps, x the boss's own
});
const DIVER_R = 8;
export const lensBeams = (layer) => (layer >= 2 ? 2 : 1);
export const lensFan = (layer) => (layer === 0 ? 3 : 5);

function toIdle(e, l, layer) {
  Object.assign(l, { phase: "idle", t: LENS.gap[Math.min(2, layer)] * Math.max(0.5, 1 / (e.enrage ?? 1)) });
  e.busy = false;
}

// Distance from point (px, py) to the beam leaving (x, y) at angle a, or Infinity past either end.
function beamDist(x, y, a, px, py) {
  const dx = Math.cos(a), dy = Math.sin(a), along = (px - x) * dx + (py - y) * dy;
  if (along < 0 || along > LENS.length) return Infinity;
  return Math.abs((px - x) * -dy + (py - y) * dx);
}

// Called by world.js each fight frame, before contact damage; hurt(world, hearts, from) is world.js's own.
export function tickLens(world, dt, { hurt }) {
  const e = world.enemies.find((q) => q.type === "boss" && q.boss && !q.boss.dead);
  if (!e || e.boss.strainId !== "prism_core") return;
  const l = (e.lens ??= { phase: "idle", t: LENS.firstAt });
  e.chaseMult = LENS.chase;
  world.lensRng ??= rngFor(world.day.seedKey, "lens");
  const p = world.player, layer = e.boss.phaseIndex;
  const beamsAt = (a) => (lensBeams(layer) === 2 ? [a, a + Math.PI] : [a]);
  switch (l.phase) {
    case "idle": {
      l.t -= dt;
      if (l.t > 0) return;
      const mid = Math.atan2(p.y - e.y, p.x - e.x), dir = world.lensRng() < 0.5 ? -1 : 1;
      const from = mid - (dir * LENS.sweepArc) / 2;
      Object.assign(l, { phase: "tell", t: 0, from, to: from + dir * LENS.sweepArc, hit: false, beams: beamsAt(from) });
      e.busy = true;
      return;
    }
    case "tell": {
      l.t += dt;
      if (l.t >= LENS.tell) Object.assign(l, { phase: "sweep", t: 0 });
      return;
    }
    case "sweep": {
      l.t += dt;
      const k = Math.min(1, l.t / LENS.sweep);
      l.beams = beamsAt(l.from + (l.to - l.from) * k);
      if (!l.hit && l.beams.some((a) => beamDist(e.x, e.y, a, p.x, p.y) <= LENS.width / 2 + DIVER_R)) {
        l.hit = true; hurt(world, LENS.beamHearts, { x: e.x, y: e.y });
      }
      if (k >= 1) { Object.assign(l, { phase: "recover", t: 0 }); e.busy = false; } // the sweep is done: it drifts after the diver again
      return;
    }
    case "recover": {
      l.t += dt;
      if (l.t >= LENS.recover) Object.assign(l, { phase: "fan", t: 0 });
      return;
    }
    case "fan": {
      l.t += dt;
      if (l.t < LENS.fanTell) return;
      const n = lensFan(layer), aim = Math.atan2(p.y - e.y, p.x - e.x);
      const room = LENS.maxBullets - world.enemyShots.filter((s) => s.crystal).length;
      for (let i = 0; i < Math.min(n, room); i++) {
        const a = aim + LENS.fanSpread * (i / (n - 1) - 0.5);
        world.enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(a) * LENS.shardSpeed, vy: Math.sin(a) * LENS.shardSpeed, life: 4, crystal: true });
      }
      toIdle(e, l, layer);
    }
  }
}

// A layer break: the Lens stops, its shards clear, and it waits a 1 s reset before its next attack (design §12.2).
export function cancelLens(world) {
  const e = world.enemies.find((q) => q.type === "boss" && q.lens);
  if (!e) return;
  Object.assign(e.lens, { phase: "idle", t: LENS.afterBreak });
  e.busy = false;
  world.enemyShots = world.enemyShots.filter((s) => !s.crystal);
}
