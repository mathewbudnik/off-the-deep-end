// src/endless_boss_attacks.js
// Signature attack state machines for the 4 endless rotation bosses:
// 1. The Dread Maw (Abyssal Angler): Lure vortex pull -> Cavitation snap / Trench prowl lunge
// 2. The Pyroclast (Geothermal Furnace): 270° steam pressure blast / Hydrothermal magma geysers
// 3. The Vector (Nanite Queen Matriarch): Corrosive nanite artillery / Filament tripwire grid
// 4. The Rime Stalker (Cryo Phantom): Phantom scythe cleave / Glacial permafrost spires
//
// Rules (§12.2):
// - Arrival (1.5 s): no attack.
// - Every attack has clear tell (>=0.6s), locked commitment, and recovery.
// - Escape lanes of >= 32 units stay open.
// - Layer breaks reset state machines to idle.

import { rngFor } from "./rng.js";
import { ARENA } from "./world.js";

const DIVER_R = 8;
const clamp = (v, max, min = 0) => Math.min(max, Math.max(min, v));

export function tickEndlessBosses(world, dt, { hurt, spawn }) {
  const e = world.enemies.find((q) => q.type === "boss" && q.boss && !q.boss.dead);
  if (!e) return;
  const strain = e.boss.strainId;
  const layer = e.boss.phaseIndex || 0;
  const p = world.player;
  const enrage = e.enrage ?? 1;
  world.endlessBossRng ??= rngFor(world.day.seedKey, "endless_bosses");
  const rng = world.endlessBossRng;

  // 1. THE DREAD MAW (Abyssal Angler)
  if (strain === "dread_maw") {
    const d = (e.dread_maw ??= { phase: "idle", t: 1.5, step: 0, aimX: 0, aimY: 1, hit: false });
    e.chaseMult = 1.8;
    switch (d.phase) {
      case "idle": {
        d.t -= dt * enrage;
        if (d.t <= 0) {
          const aimDist = Math.hypot(p.x - e.x, p.y - e.y) || 1;
          d.aimX = (p.x - e.x) / aimDist;
          d.aimY = (p.y - e.y) / aimDist;
          d.hit = false;
          // Step 0 & even: Lure Vortex Snap; odd: Prowl Lunge
          if (d.step % 2 === 0) {
            Object.assign(d, { phase: "tell", t: 0.8 });
          } else {
            Object.assign(d, { phase: "prowl_tell", t: 0.7 });
          }
          e.busy = true;
        }
        return;
      }
      case "tell": {
        // Gravitational lure pull towards jaws
        d.t -= dt;
        const pull = (55 + layer * 15) * dt;
        p.x = clamp(p.x - d.aimX * pull, ARENA.w - 10, 10);
        p.y = clamp(p.y - d.aimY * pull, ARENA.h - 10, 10);
        if (d.t <= 0) {
          Object.assign(d, { phase: "snap", t: 0.5 });
          // Lunge forward 45 units
          e.x = clamp(e.x + d.aimX * 45, ARENA.w - e.radius, e.radius);
          e.y = clamp(e.y + d.aimY * 45, ARENA.h - e.radius, e.radius);
        }
        return;
      }
      case "snap": {
        d.t -= dt;
        if (!d.hit) {
          const distToPlayer = Math.hypot(p.x - e.x, p.y - e.y);
          if (distToPlayer <= e.radius + DIVER_R + 20) {
            d.hit = true;
            hurt(world, 2, { x: e.x, y: e.y });
          }
        }
        if (d.t <= 0) {
          d.step++;
          Object.assign(d, { phase: "idle", t: Math.max(1.3, 2.0 - layer * 0.3) });
          e.busy = false;
        }
        return;
      }
      case "prowl_tell": {
        // High-speed tracking lock
        d.t -= dt;
        const aimDist = Math.hypot(p.x - e.x, p.y - e.y) || 1;
        d.aimX = (p.x - e.x) / aimDist;
        d.aimY = (p.y - e.y) / aimDist;
        if (d.t <= 0) {
          Object.assign(d, { phase: "prowl_rush", t: 0.45 });
          d.rushStartX = e.x;
          d.rushStartY = e.y;
          d.rushEndX = clamp(e.x + d.aimX * 120, ARENA.w - e.radius, e.radius);
          d.rushEndY = clamp(e.y + d.aimY * 120, ARENA.h - e.radius, e.radius);
        }
        return;
      }
      case "prowl_rush": {
        d.t -= dt;
        const k = 1 - Math.max(0, d.t / 0.45);
        e.x = d.rushStartX + (d.rushEndX - d.rushStartX) * k;
        e.y = d.rushStartY + (d.rushEndY - d.rushStartY) * k;
        if (!d.hit) {
          const distToPlayer = Math.hypot(p.x - e.x, p.y - e.y);
          if (distToPlayer <= e.radius + DIVER_R + 12) {
            d.hit = true;
            hurt(world, 2, { x: e.x, y: e.y });
          }
        }
        if (d.t <= 0) {
          d.step++;
          Object.assign(d, { phase: "idle", t: Math.max(1.3, 2.0 - layer * 0.3) });
          e.busy = false;
        }
        return;
      }
    }
  }

  // 2. THE PYROCLAST (Geothermal Furnace)
  else if (strain === "pyroclast") {
    const py = (e.pyroclast ??= { phase: "idle", t: 1.5, step: 0, hit: false, blastAngle: 0, geysers: [] });
    e.chaseMult = 1.6;
    switch (py.phase) {
      case "idle": {
        py.t -= dt * enrage;
        if (py.t <= 0) {
          py.hit = false;
          py.blastAngle = Math.atan2(p.y - e.y, p.x - e.x);
          // Step 0 & even: Steam Blast; odd: Magma Geysers
          if (py.step % 2 === 0) {
            Object.assign(py, { phase: "tell", t: 0.85 });
          } else {
            // Pick 2-3 geyser spots near player with safe separation
            const numG = Math.min(3, 2 + layer);
            py.geysers = [];
            for (let i = 0; i < numG; i++) {
              const ang = rng() * Math.PI * 2;
              const dist = 30 + rng() * 55;
              py.geysers.push({
                x: clamp(p.x + Math.cos(ang) * dist, ARENA.w - 20, 20),
                y: clamp(p.y + Math.sin(ang) * dist, ARENA.h - 20, 20),
                hit: false
              });
            }
            Object.assign(py, { phase: "geyser_tell", t: 0.75 });
          }
          e.busy = true;
        }
        return;
      }
      case "tell": {
        py.t -= dt;
        if (py.t <= 0) {
          Object.assign(py, { phase: "vent", t: 0.65 });
        }
        return;
      }
      case "vent": {
        py.t -= dt;
        if (!py.hit) {
          const distToPlayer = Math.hypot(p.x - e.x, p.y - e.y);
          // 270° steam blast has a 90° safe escape cone behind the furnace
          const playerAngle = Math.atan2(p.y - e.y, p.x - e.x);
          const rearDiff = Math.abs(((playerAngle - py.blastAngle - Math.PI + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          const inSafeShadow = rearDiff < (Math.PI * 0.25);
          if (!inSafeShadow && distToPlayer <= e.radius + DIVER_R + 32) {
            py.hit = true;
            hurt(world, 2, { x: e.x, y: e.y });
          }
        }
        if (py.t <= 0) {
          py.step++;
          Object.assign(py, { phase: "idle", t: Math.max(1.4, 2.2 - layer * 0.35) });
          e.busy = false;
        }
        return;
      }
      case "geyser_tell": {
        py.t -= dt;
        if (py.t <= 0) {
          Object.assign(py, { phase: "geyser_erupt", t: 0.65 });
        }
        return;
      }
      case "geyser_erupt": {
        py.t -= dt;
        for (const g of py.geysers) {
          if (!g.hit && Math.hypot(p.x - g.x, p.y - g.y) <= 22 + DIVER_R) {
            g.hit = true;
            hurt(world, 2, { x: g.x, y: g.y });
          }
        }
        if (py.t <= 0) {
          py.step++;
          py.geysers = [];
          Object.assign(py, { phase: "idle", t: Math.max(1.4, 2.2 - layer * 0.35) });
          e.busy = false;
        }
        return;
      }
    }
  }

  // 3. THE VECTOR (Nanite Queen Matriarch)
  else if (strain === "vector") {
    const v = (e.vector ??= { phase: "idle", t: 1.4, step: 0, wires: [] });
    e.chaseMult = 2.0;
    switch (v.phase) {
      case "idle": {
        v.t -= dt * enrage;
        if (v.t <= 0) {
          if (v.step % 2 === 0) {
            Object.assign(v, { phase: "cast", t: 0.75 });
            e.busy = true;
            // Launch nanite artillery cluster (3 to 5 acid globs)
            const aimAngle = Math.atan2(p.y - e.y, p.x - e.x);
            const count = 3 + layer;
            for (let i = 0; i < count; i++) {
              const spread = (i - (count - 1) / 2) * 0.26;
              const ang = aimAngle + spread;
              world.enemyShots.push({
                x: e.x, y: e.y,
                vx: Math.cos(ang) * (165 + layer * 20), vy: Math.sin(ang) * (165 + layer * 20),
                dmg: 1, colour: "#C06BFF", life: 3.5, acid: true
              });
            }
          } else {
            // Deploy 2 filament tripwire grids
            v.wires = [
              { x1: e.x - 70, y1: e.y - 20, x2: e.x + 70, y2: e.y - 20, hit: false },
              { x1: e.x - 70, y1: e.y + 20, x2: e.x + 70, y2: e.y + 20, hit: false }
            ];
            Object.assign(v, { phase: "grid_tell", t: 0.65 });
            e.busy = true;
          }
        }
        return;
      }
      case "cast": {
        v.t -= dt;
        if (v.t <= 0) {
          v.step++;
          Object.assign(v, { phase: "idle", t: Math.max(1.4, 2.2 - layer * 0.35) });
          e.busy = false;
        }
        return;
      }
      case "grid_tell": {
        v.t -= dt;
        if (v.t <= 0) {
          Object.assign(v, { phase: "grid_active", t: 1.8 });
        }
        return;
      }
      case "grid_active": {
        v.t -= dt;
        for (const w of v.wires) {
          if (!w.hit) {
            // Check segment distance to player
            const dx = w.x2 - w.x1, dy = w.y2 - w.y1, len = Math.hypot(dx, dy) || 1;
            const nx = dx / len, ny = dy / len;
            const px = p.x - w.x1, py = p.y - w.y1;
            const proj = px * nx + py * ny;
            if (proj >= 0 && proj <= len) {
              const perp = Math.abs(px * -ny + py * nx);
              if (perp <= DIVER_R + 4) {
                w.hit = true;
                hurt(world, 1, { x: p.x, y: p.y });
              }
            }
          }
        }
        if (v.t <= 0) {
          v.step++;
          v.wires = [];
          Object.assign(v, { phase: "idle", t: Math.max(1.4, 2.2 - layer * 0.35) });
          e.busy = false;
        }
        return;
      }
    }
  }

  // 4. THE RIME STALKER (Cryo Phantom)
  else if (strain === "rime_stalker") {
    const r = (e.rime_stalker ??= { phase: "idle", t: 1.5, step: 0, hit: false, slashAngle: 0, spikes: [] });
    e.chaseMult = 2.1;
    switch (r.phase) {
      case "idle": {
        r.t -= dt * enrage;
        if (r.t <= 0) {
          r.hit = false;
          r.slashAngle = Math.atan2(p.y - e.y, p.x - e.x);
          if (r.step % 2 === 0) {
            Object.assign(r, { phase: "tell", t: 0.75 });
          } else {
            // Glacial spikes around player location
            const numS = 2 + layer;
            r.spikes = [];
            for (let i = 0; i < numS; i++) {
              const a = (i * Math.PI * 2 / numS) + rng() * 0.5;
              const dist = 28 + rng() * 32;
              r.spikes.push({
                x: clamp(p.x + Math.cos(a) * dist, ARENA.w - 20, 20),
                y: clamp(p.y + Math.sin(a) * dist, ARENA.h - 20, 20),
                hit: false
              });
            }
            Object.assign(r, { phase: "spikes_tell", t: 0.7 });
          }
          e.busy = true;
        }
        return;
      }
      case "tell": {
        r.t -= dt;
        if (r.t <= 0) {
          Object.assign(r, { phase: "slash", t: 0.6 });
          // Dash into scythe sweep
          const step = 38;
          e.x = clamp(e.x + Math.cos(r.slashAngle) * step, ARENA.w - e.radius, e.radius);
          e.y = clamp(e.y + Math.sin(r.slashAngle) * step, ARENA.h - e.radius, e.radius);
        }
        return;
      }
      case "slash": {
        r.t -= dt;
        if (!r.hit) {
          const distToPlayer = Math.hypot(p.x - e.x, p.y - e.y);
          if (distToPlayer <= e.radius + DIVER_R + 26) {
            r.hit = true;
            hurt(world, 2, { x: e.x, y: e.y });
          }
        }
        if (r.t <= 0) {
          r.step++;
          Object.assign(r, { phase: "idle", t: Math.max(1.3, 2.0 - layer * 0.3) });
          e.busy = false;
        }
        return;
      }
      case "spikes_tell": {
        r.t -= dt;
        if (r.t <= 0) {
          Object.assign(r, { phase: "spikes_erupt", t: 0.65 });
        }
        return;
      }
      case "spikes_erupt": {
        r.t -= dt;
        for (const s of r.spikes) {
          if (!s.hit && Math.hypot(p.x - s.x, p.y - s.y) <= 18 + DIVER_R) {
            s.hit = true;
            hurt(world, 2, { x: s.x, y: s.y });
          }
        }
        if (r.t <= 0) {
          r.step++;
          r.spikes = [];
          Object.assign(r, { phase: "idle", t: Math.max(1.3, 2.0 - layer * 0.3) });
          e.busy = false;
        }
        return;
      }
    }
  }
}

export function cancelEndlessBosses(world) {
  const e = world.enemies.find((q) => q.type === "boss");
  if (!e) return;
  if (e.dread_maw) Object.assign(e.dread_maw, { phase: "idle", t: 1.0 });
  if (e.pyroclast) Object.assign(e.pyroclast, { phase: "idle", t: 1.0, geysers: [] });
  if (e.vector) Object.assign(e.vector, { phase: "idle", t: 1.0, wires: [] });
  if (e.rime_stalker) Object.assign(e.rime_stalker, { phase: "idle", t: 1.0, spikes: [] });
  e.busy = false;
}
