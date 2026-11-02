// The Amalgam's tentacles (design 2026-11-01 §12.3, slice B2): on Hive Mother days the boss raises tentacles near the diver.
// A tentacle's life, from t = 0: warn (a ring on the floor) -> aim (risen; tracks the diver for `track` s, then locks) ->
// slam (the locked line hurts for 2 hearts) -> recover (retracting; harmless) -> gone. Each warning shows the real hit line.
// A cycle raises tentaclesPerCycle(layer) of them, `stagger` s apart; a new cycle starts only once the last has gone, so at
// most one cycle is live (the research notes' "two demands" budget). Each layer releases one brood of at most BROOD swarmers.
// world.tentacles = [{ x, y, t, phase, dx, dy, locked, hit }]; world.tentacleT counts down to the next cycle.
// Random choices come from rngFor(seedKey, "tentacles") only, so a day's tentacles are the same for everyone.
import { rngFor } from "./rng.js";
import { ARENA } from "./world.js"; // read at call time: world.js imports this module too (like challenges.js)

export const TENTACLE = Object.freeze({
  near: 70, ringR: 70, // where they rise: this far from the diver (layer 3: a ring of this radius)
  warn: 0.9, aim: 0.6, track: 0.2, slam: 0.15, recover: 0.6, // seconds; the aim locks after `track`
  length: 120, width: 18, hearts: 2,
  stagger: 0.35, period: [3.2, 3.6, 4.2], firstAt: 1.5, afterBreak: 1.0,
});
const BROOD = 3, DIVER_R = 8;
export const tentaclesPerCycle = (layer) => Math.min(3, layer + 1);
export const tentaclePhase = (t) => t < 0 ? "wait" : t < TENTACLE.warn ? "warn" : t < TENTACLE.warn + TENTACLE.aim ? "aim"
  : t < TENTACLE.warn + TENTACLE.aim + TENTACLE.slam ? "slam" : t < TENTACLE.warn + TENTACLE.aim + TENTACLE.slam + TENTACLE.recover ? "recover" : "gone";

const onLine = (t, p) => {
  const rx = p.x - t.x, ry = p.y - t.y, along = rx * t.dx + ry * t.dy, across = Math.abs(rx * t.dy - ry * t.dx);
  return along >= 0 && along <= TENTACLE.length && across <= TENTACLE.width / 2 + DIVER_R;
};

// Called by world.js each fight frame; hurt(world, hearts, from) and spawn(world, type, hpMult, dmgMult) are world.js's own.
export function tickTentacles(world, dt, { hurt, spawn }) {
  const boss = world.enemies.find((e) => e.type === "boss" && e.boss && !e.boss.dead);
  if (!boss || boss.boss.strainId !== "hive_mother") { if (world.tentacles?.length) world.tentacles = []; return; }
  world.tentacles ??= [];
  world.bossRng ??= rngFor(world.day.seedKey, "tentacles");
  world.broodDone ??= [];
  const p = world.player, layer = boss.boss.phaseIndex, rng = world.bossRng;
  world.tentacleT = (world.tentacleT ?? TENTACLE.firstAt) - dt;
  if (world.tentacleT <= 0 && !world.tentacles.length) {
    const n = tentaclesPerCycle(layer), ring = n === 3, base = rng() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = ring ? base - (i * Math.PI * 2) / 3 : rng() * Math.PI * 2; // the ring slams clockwise
      const r = ring ? TENTACLE.ringR : TENTACLE.near;
      const x = Math.min(ARENA.w, Math.max(0, p.x + Math.cos(a) * r)), y = Math.min(ARENA.h, Math.max(0, p.y + Math.sin(a) * r));
      const t0 = -i * TENTACLE.stagger;
      world.tentacles.push({ x, y, t: t0, phase: tentaclePhase(t0), dx: 0, dy: 0, locked: false, hit: false });
    }
    if (!world.broodDone.includes(layer)) { // the brood: at most BROOD swarmers, once per layer, emerging beside the boss
      world.broodDone.push(layer);
      for (let i = 0; i < BROOD; i++) {
        const e = spawn(world, "swarmer", world.plan?.hpMult ?? 1, world.plan?.dmgMult ?? 1);
        const a = (i * Math.PI * 2) / BROOD;
        e.x = boss.x + Math.cos(a) * (boss.radius + 14); e.y = boss.y + Math.sin(a) * (boss.radius + 14);
      }
    }
    world.tentacleT = TENTACLE.period[Math.min(2, layer)] * Math.max(0.5, 1 / (boss.enrage ?? 1)); // enrage shortens the gaps
  }
  for (const t of world.tentacles) {
    t.t += dt;
    const ph = t.phase = tentaclePhase(t.t); // stored for the renderer
    if (ph === "warn" || (ph === "aim" && t.t < TENTACLE.warn + TENTACLE.track)) { // still tracking the diver
      const d = Math.hypot(p.x - t.x, p.y - t.y) || 1;
      t.dx = (p.x - t.x) / d; t.dy = (p.y - t.y) / d;
    } else if (ph === "aim") t.locked = true;
    if (ph === "slam" && !t.hit && onLine(t, p)) { t.hit = true; hurt(world, TENTACLE.hearts, { x: t.x, y: t.y }); }
  }
  world.tentacles = world.tentacles.filter((t) => t.phase !== "gone");
  boss.busy = world.tentacles.some((t) => t.phase === "warn" || t.phase === "aim"); // it roots while it summons, like Illaoi
}

// A layer break: every live tentacle is cancelled, and the next cycle waits a 1 s reset.
export function cancelTentacles(world) {
  world.tentacles = [];
  const boss = world.enemies.find((e) => e.type === "boss" && e.boss?.strainId === "hive_mother");
  if (boss) boss.busy = false;
  world.tentacleT = TENTACLE.afterBreak;
}
