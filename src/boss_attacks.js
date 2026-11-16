// src/boss_attacks.js
// Deterministic signature attack state machines for the 3 daily bosses (design 2026-11-01 §12):
// 1. The Amalgam (Hive Mother): Illaoi-inspired tentacles (cracked ring tell -> eruption -> 120-unit line slam for 2 hearts -> 3s obstacle).
// 2. The Warden (Sentinel): Heavy Charge (0.85s brace with lane tell -> 380-speed rush for 3 hearts -> 1.3s stun) + Ground Pound shockwave (2 hearts with gap).
// 3. The Lens (Prism Core): Sweeping Prismatic Beam (90° sweep for 2 hearts) + Crystal Shard fan shots.
//
// Rules (§12.2):
// - Arrival (2 s): visible spot, no damage.
// - Every attack has tell, locked commitment, recovery.
// - Escape lanes of >= 32 units stay open.
// - At most 2 threats at once, at most 10 live boss bullets.
// - Layer breaks cancel active patterns and clear projectiles.

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, max, min = 0) => Math.min(max, Math.max(min, v));

export const TENTACLE_SLAM_HEARTS = 2;
export const WARDEN_CHARGE_HEARTS = 3;
export const WARDEN_POUND_HEARTS = 2;
export const LENS_BEAM_HEARTS = 2;
export const PLAYER_HURT = 8; // player collision radius

const ARENA_W = 450, ARENA_H = 800;

export function clearBossAttacks(world) {
  world.tentacles = [];
}

// Line-segment collision check for tentacle slam & prismatic beam
export function pointNearSegment(px, py, x1, y1, x2, y2, threshold) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1) <= threshold;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const projX = x1 + t * dx, projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY) <= threshold;
}

export function updateBossAttacks(world, e, dt, hurtPlayer) {
  if (!e.boss || e.boss.dead) return;
  const strain = e.boss.strainId;
  const phase = e.boss.phaseIndex || 0;
  const p = world.player;
  const enrage = e.enrage ?? 1;

  world.tentacles = world.tentacles || [];

  // 1. Tick & update active tentacles (Amalgam)
  for (let i = world.tentacles.length - 1; i >= 0; i--) {
    const t = world.tentacles[i];
    t.age = (t.age || 0) + dt;
    t.modeT -= dt;

    if (t.mode === "tell") {
      // Aim tracks player until final 0.4s lock
      if (t.modeT > 0.4) {
        t.aimAngle = Math.atan2(p.y - t.y, p.x - t.x);
      }
      if (t.modeT <= 0) {
        t.mode = "erupt";
        t.modeT = 0.3;
      }
    } else if (t.mode === "erupt") {
      if (t.modeT <= 0) {
        t.mode = "slam";
        t.modeT = 0.3;
        t.hitPlayer = false;
        // Slam impact line: 120 units along locked aim
        const endX = t.x + Math.cos(t.aimAngle) * 120;
        const endY = t.y + Math.sin(t.aimAngle) * 120;
        if (pointNearSegment(p.x, p.y, t.x, t.y, endX, endY, 12 + PLAYER_HURT)) {
          t.hitPlayer = true;
          hurtPlayer(world, TENTACLE_SLAM_HEARTS, e);
        }
      }
    } else if (t.mode === "slam") {
      if (t.modeT <= 0) {
        t.mode = "obstacle";
        t.modeT = 3.0; // Stays 3s as obstacle
      }
    } else if (t.mode === "obstacle") {
      // Physical push-out for player
      const d = Math.hypot(p.x - t.x, p.y - t.y) || 1;
      const obsR = 14 + PLAYER_HURT;
      if (d < obsR) {
        p.x = clamp(t.x + ((p.x - t.x) / d) * obsR, ARENA_W);
        p.y = clamp(t.y + ((p.y - t.y) / d) * obsR, ARENA_H);
      }
      if (t.modeT <= 0) {
        world.tentacles.splice(i, 1);
      }
    }
  }

  // 2. Boss Strain Specific State Machines
  if (strain === "hive_mother") {
    // The Amalgam: Tentacles (Illaoi-style)
    e.attackCycleT = (e.attackCycleT ?? 2.0) - dt * enrage;
    if (e.attackCycleT <= 0) {
      const cooldown = Math.max(2.2, 3.6 - phase * 0.45);
      e.attackCycleT = cooldown;

      if (phase === 0) {
        // Layer 1: 1 tentacle near player
        spawnTentacle(world, p.x + (world.spawnRng() - 0.5) * 40, p.y + (world.spawnRng() - 0.5) * 40);
      } else if (phase === 1) {
        // Layer 2: 2 tentacles staggered
        spawnTentacle(world, p.x - 35, p.y);
        spawnTentacle(world, p.x + 35, p.y, 0.35);
      } else {
        // Layer 3: 3 tentacles in a ring around diver with escape gap
        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI * 2) / 4; // leaves 1 quadrant open as escape lane
          const tx = clamp(p.x + Math.cos(ang) * 55, ARENA_W - 20);
          const ty = clamp(p.y + Math.sin(ang) * 55, ARENA_H - 20);
          spawnTentacle(world, tx, ty, k * 0.25);
        }
      }
    }
  } else if (strain === "sentinel") {
    // The Warden: Armoured Hulk Charge & Ground Pound
    e.wardenMode = e.wardenMode || "chase";
    e.wardenTimer = (e.wardenTimer ?? 2.5) - dt;

    if (e.wardenMode === "chase") {
      if (e.wardenTimer <= 0) {
        // Begin Charge Brace (0.85s tell)
        e.wardenMode = "brace";
        e.wardenTimer = 0.85;
        e.chargeAimX = (p.x - e.x);
        e.chargeAimY = (p.y - e.y);
        const d = Math.hypot(e.chargeAimX, e.chargeAimY) || 1;
        e.chargeAimX /= d; e.chargeAimY /= d;
      }
    } else if (e.wardenMode === "brace") {
      // Track aim until final 0.5s lock
      if (e.wardenTimer > 0.5) {
        const d = Math.hypot(p.x - e.x, p.y - e.y) || 1;
        e.chargeAimX = (p.x - e.x) / d;
        e.chargeAimY = (p.y - e.y) / d;
      }
      if (e.wardenTimer <= 0) {
        // Charge rush!
        e.wardenMode = "charge";
        e.wardenTimer = 0.55;
        e.hitThisCharge = false;
        e.chargeStartX = e.x; e.chargeStartY = e.y;
      }
    } else if (e.wardenMode === "charge") {
      // Rush along locked direction at 380 speed
      const step = 380 * dt;
      e.x = clamp(e.x + e.chargeAimX * step, ARENA_W - 24);
      e.y = clamp(e.y + e.chargeAimY * step, ARENA_H - 24);

      // Hit check (3 hearts!)
      const d = Math.hypot(p.x - e.x, p.y - e.y);
      if (!e.hitThisCharge && d <= e.radius + PLAYER_HURT) {
        e.hitThisCharge = true;
        hurtPlayer(world, WARDEN_CHARGE_HEARTS, e);
      }

      if (e.wardenTimer <= 0 || e.x <= 25 || e.x >= ARENA_W - 25 || e.y <= 25 || e.y >= ARENA_H - 25) {
        if (phase >= 1) {
          // Layer 2 & 3: Ground Pound seismic shockwave with escape gap
          e.wardenMode = "pound";
          e.wardenTimer = 0.6;
          e.poundRadius = 16;
          e.hitThisPound = false;
        } else {
          // Layer 1: Directly to stun
          e.wardenMode = "stunned";
          e.wardenTimer = 1.3 / enrage;
        }
      }
    } else if (e.wardenMode === "pound") {
      // Expanding shockwave with 60 deg escape gap (pointing back along charge start)
      e.poundRadius += 95 * dt;
      const escapeAngle = Math.atan2(e.chargeStartY - e.y, e.chargeStartX - e.x);
      const playerAngle = Math.atan2(p.y - e.y, p.x - e.x);
      let angleDiff = Math.abs(playerAngle - escapeAngle);
      if (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;

      const d = Math.hypot(p.x - e.x, p.y - e.y);
      if (!e.hitThisPound && Math.abs(d - e.poundRadius) <= 12 && angleDiff > 0.45) {
        e.hitThisPound = true;
        hurtPlayer(world, WARDEN_POUND_HEARTS, e);
      }

      if (e.wardenTimer <= 0) {
        e.wardenMode = "stunned";
        e.wardenTimer = (phase === 2 ? 0.9 : 1.1) / enrage;
      }
    } else if (e.wardenMode === "stunned") {
      // Stunned recovery window (vents steaming, free damage window)
      if (e.wardenTimer <= 0) {
        e.wardenMode = "chase";
        e.wardenTimer = Math.max(2.0, 3.2 - phase * 0.5) / enrage;
      }
    }
  } else if (strain === "prism_core") {
    // The Lens: Sweeping Prismatic Beam & Crystal Fan
    e.lensMode = e.lensMode || "chase";
    e.lensTimer = (e.lensTimer ?? 2.0) - dt;

    if (e.lensMode === "chase") {
      if (e.lensTimer <= 0) {
        // Fire Crystal Shard Fan
        fireCrystalFan(world, e, phase === 0 ? 3 : 5);
        // Begin Beam Telegraph (0.8s)
        e.lensMode = "beam_tell";
        e.lensTimer = 0.8;
        e.beamAngle = Math.atan2(p.y - e.y, p.x - e.x);
      }
    } else if (e.lensMode === "beam_tell") {
      if (e.lensTimer <= 0) {
        e.lensMode = "beam_sweep";
        e.lensTimer = 2.0;
        e.sweepStartAngle = e.beamAngle;
      }
    } else if (e.lensMode === "beam_sweep") {
      // Sweeps 90° over 2.0s
      const progress = 1 - (e.lensTimer / 2.0);
      e.beamAngle = e.sweepStartAngle + progress * (Math.PI / 2);

      // Check primary beam (length 220, width 12)
      const bEndX = e.x + Math.cos(e.beamAngle) * 220;
      const bEndY = e.y + Math.sin(e.beamAngle) * 220;
      if (pointNearSegment(p.x, p.y, e.x, e.y, bEndX, bEndY, 8 + PLAYER_HURT)) {
        hurtPlayer(world, LENS_BEAM_HEARTS, e);
      }

      // Layer 3: Dual beam (180° opposite beam!)
      if (phase === 2) {
        const oppAngle = e.beamAngle + Math.PI;
        const b2EndX = e.x + Math.cos(oppAngle) * 220;
        const b2EndY = e.y + Math.sin(oppAngle) * 220;
        if (pointNearSegment(p.x, p.y, e.x, e.y, b2EndX, b2EndY, 8 + PLAYER_HURT)) {
          hurtPlayer(world, LENS_BEAM_HEARTS, e);
        }
      }

      if (e.lensTimer <= 0) {
        e.lensMode = "chase";
        e.lensTimer = Math.max(1.8, 3.0 - phase * 0.4) / enrage;
      }
    }
  }
}

function spawnTentacle(world, x, y, delay = 0) {
  world.tentacles.push({
    x: clamp(x, ARENA_W - 20),
    y: clamp(y, ARENA_H - 20),
    mode: "tell",
    modeT: 0.9 + delay,
    aimAngle: 0,
    lockedAim: 0,
    hitPlayer: false,
    age: 0
  });
}

function fireCrystalFan(world, e, count) {
  const p = world.player;
  const baseAngle = Math.atan2(p.y - e.y, p.x - e.x);
  const spread = count === 3 ? 0.35 : 0.6;
  const speed = 145;

  for (let i = 0; i < count; i++) {
    const offset = count === 1 ? 0 : -spread / 2 + (i / (count - 1)) * spread;
    const ang = baseAngle + offset;
    world.enemyShots.push({
      x: e.x,
      y: e.y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      dmg: 1, // 1 heart per bullet
      colour: "#7FE6FF",
      crystal: true,
      life: 4.0
    });
  }
}
