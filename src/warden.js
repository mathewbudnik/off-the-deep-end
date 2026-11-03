// The Warden (design 2026-11-01 §12.3, slice B3): the Sentinel days' boss.
//   idle    -> chases as usual for gap[layer] s (enrage shortens it)
//   brace   -> holds still behind a lane as wide as itself that tracks the diver for `track` s, then locks (the last 0.5 s)
//   charge  -> runs the locked lane to its fixed end; touching it now costs chargeHearts (3)
//   stunned -> stands still for `stun` s, harmless to touch: the opening
//   pound   -> (from layer 2, alternating with the charge) a windup, then a shockwave ring grows to ringMax; the ring front costs
//              poundHearts (2) once, except inside its gap (gapArc wide, seeded)
// The boss keeps its state in e.warden; e.busy keeps world.js's chase off it, e.contactHearts overrides its touch (3 or 0).
// Random choices come from rngFor(seedKey, "warden") only.
import { rngFor } from "./rng.js";
import { ARENA } from "./world.js"; // read at call time: world.js imports this module too

export const WARDEN = Object.freeze({
  gap: [1.8, 1.4, 1.0], firstAt: 1.2, afterBreak: 0.9,
  brace: 0.85, track: 0.35, chargeSpeed: 520, chargeLen: 260, chargeHearts: 3, stun: 1.1,
  poundWindup: 0.7, ringTime: 0.6, ringMax: 190, ringBand: 14, gapArc: Math.PI / 3, poundHearts: 2,
  chase: 2.2, // its chase speed between attacks, x the boss's own: it presses, it doesn't wait
});
const DIVER_R = 8;
export const wardenSequence = (layer) => (layer === 0 ? ["charge"] : ["charge", "pound"]);

const angleGap = (a, b) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);

function toIdle(e, w, layer) {
  Object.assign(w, { phase: "idle", t: WARDEN.gap[Math.min(2, layer)] * Math.max(0.5, 1 / (e.enrage ?? 1)) });
  e.busy = false; e.contactHearts = undefined;
}

// Called by world.js each fight frame, before contact damage; hurt(world, hearts, from) is world.js's own.
export function tickWarden(world, dt, { hurt }) {
  const e = world.enemies.find((q) => q.type === "boss" && q.boss && !q.boss.dead);
  if (!e || e.boss.strainId !== "sentinel") return;
  const w = (e.warden ??= { phase: "idle", t: WARDEN.firstAt, step: 0, dx: 0, dy: 1, locked: false });
  e.chaseMult = WARDEN.chase;
  world.wardenRng ??= rngFor(world.day.seedKey, "warden");
  const p = world.player, layer = e.boss.phaseIndex;
  const aim = () => { const d = Math.hypot(p.x - e.x, p.y - e.y) || 1; w.dx = (p.x - e.x) / d; w.dy = (p.y - e.y) / d; };
  switch (w.phase) {
    case "idle": {
      w.t -= dt;
      if (w.t > 0) return;
      const seq = wardenSequence(layer), next = seq[w.step++ % seq.length];
      e.busy = true;
      if (next === "charge") { Object.assign(w, { phase: "brace", t: 0, locked: false }); aim(); }
      else Object.assign(w, { phase: "pound", t: 0, hit: false, gapAngle: world.wardenRng() * Math.PI * 2 });
      return;
    }
    case "brace": {
      w.t += dt;
      if (w.t < WARDEN.track) aim(); else w.locked = true;
      if (w.t < WARDEN.brace) return;
      const r = e.radius;
      Object.assign(w, {
        phase: "charge", t: 0,
        ex: Math.min(ARENA.w - r, Math.max(r, e.x + w.dx * WARDEN.chargeLen)), ey: Math.min(ARENA.h - r, Math.max(r, e.y + w.dy * WARDEN.chargeLen)),
      });
      e.contactHearts = WARDEN.chargeHearts;
      return;
    }
    case "charge": {
      const left = Math.hypot(w.ex - e.x, w.ey - e.y), step = WARDEN.chargeSpeed * dt;
      if (left <= step) { e.x = w.ex; e.y = w.ey; Object.assign(w, { phase: "stunned", t: 0 }); e.contactHearts = 0; return; }
      e.x += ((w.ex - e.x) / left) * step; e.y += ((w.ey - e.y) / left) * step;
      return;
    }
    case "stunned": {
      w.t += dt;
      if (w.t >= WARDEN.stun) toIdle(e, w, layer);
      return;
    }
    case "pound": {
      w.t += dt;
      const ring = w.t - WARDEN.poundWindup;
      if (ring >= 0 && !w.hit) {
        const r = (ring / WARDEN.ringTime) * WARDEN.ringMax, d = Math.hypot(p.x - e.x, p.y - e.y);
        const inGap = angleGap(Math.atan2(p.y - e.y, p.x - e.x), w.gapAngle) <= WARDEN.gapArc / 2;
        if (!inGap && Math.abs(d - r) <= WARDEN.ringBand / 2 + DIVER_R) { w.hit = true; hurt(world, WARDEN.poundHearts, { x: e.x, y: e.y }); }
      }
      if (ring >= WARDEN.ringTime) toIdle(e, w, layer);
    }
  }
}

// A layer break: whatever the Warden was doing stops, and it waits a 1 s reset before its next attack.
export function cancelWarden(world) {
  const e = world.enemies.find((q) => q.type === "boss" && q.warden);
  if (!e) return;
  Object.assign(e.warden, { phase: "idle", t: WARDEN.afterBreak });
  e.busy = false; e.contactHearts = undefined;
}
