// Canvas drawing: shapes only, coloured from PALETTE. The world pass follows the camera (camera.js); the HUD pass draws a
// 360x640 virtual strip, centred horizontally and anchored to the top, in screen space.
// The hero is drawn by hero.js (layered suit, or a mint circle without art);
// enemies in their mutant colour (from their type); player shots hero highlight, enemy shots danger yellow.
import { ARENA, DRONE_ID, DRONE_BOONS, droneNextBoon, SHIELD_ID, SHIELD_REGROW, FRENZY_COLOUR, RECALL_TIME, bubbleUp, MELEE_WINDUP, KILL_STAMP_AT, SHOCK_RADIUS, bossStrain, BOSS_STRAFE, braced } from "../world.js";
import { DOORS } from "../doors.js";
import { lowHeartActive, rageActive, baseStats, getAugment, dashCharges } from "../augments.js";
import { TENTACLE, AMALGAM, amalgamTune, bloomRect } from "../tentacles.js";
import { WARDEN, wardenTune } from "../warden.js";
import { LENS, lensTune, lensFan } from "../lens.js";
import { aimShot, BOSS_SHOT } from "../boss_moves.js";
import { ENDLESS_MOVES, endlessTune } from "../endless_boss_attacks.js";
import { ENEMY_TYPES, TIER_SECONDS, FINAL_TIER, BUILD_END, BOSS_AT, phaseAt } from "../waves.js";
import { formatTime } from "../ui/lab.js";
import { CHALLENGE_DEFS, EVENT_MAX, CANISTER_FADE, eventText } from "../challenges.js";
import { POD, podPos, BREACH_WARN, ARRIVE_SECONDS } from "../pods.js";
import { GRATE } from "../grates.js";
import { PALETTE, ELEMENT_COLOUR } from "./palette.js";
import { LAYERS, counterElement, LAYER_GLYPHS, ELEMENT_GLYPHS } from "../elements.js";
import { STATUS_KINDS, meterFrac } from "../status.js";
import { buildElements, HOLE_CORE, RIFT_COLOUR, RUSH_COLOUR, RUSH_WINDOW, ORBITER_R, ORBIT_COLOUR, steadyShot } from "../combat.js";
import { drawLoop, vortexLook } from "./mythic-fx.js";
import { PROP_DEFS } from "../props.js";
import { BOSS_LAYERS, ALL_BOSS_LAYERS, EPITHETS, bossForDay } from "../bosses.js";
import { STRAIN_NAMES } from "../ui/result.js";
import { INK } from "../ui/lab-type.css.js";
import { font, outlined } from "./type.js";
import { deathPose, drawHero, DEATH_STAMP_AT } from "./hero.js";
import { DEATH_SECONDS } from "../game.js";
import { getSheet, drawSprite, drawTinted, SPRITE_K } from "./assets.js";
import { drawPanels, PANEL_BOTTOM, HEART_WELL, hudTag } from "./hud-panels.js";
import { heartPops, drawVialHeart, drawHeartBreak } from "./liquid.js";
import { frameAt, enemyAnim, bossPhase } from "./anim.js";
import { fxDraw, deckTier, PICKUP } from "./fx.js";
import { depthFor, drawDepth, drawHeroPool } from "./depth.js";
import { drawPerimeter } from "./perimeter.js";
import { viewScale, crispScale, createCamera, worldToScreen } from "./camera.js";
import { borrowsSheet, sheetBase } from "./enemy-sheets.js";
export const BORROWED_TINT = 0.5, SLOW_TINT = 0.4;
// A flicker per enemy (its id offsets the phase so a burning pack doesn't pulse in lockstep), 0.2-0.5.
export const burnAlpha = (t, id) => 0.35 + 0.15 * Math.sin(t * 18 + id * 1.7);
import { levelStats } from "../progression.js";
import { depthOf } from "../depth.js";
// The burst pistol's round (Mathew 2026-11-12: the small bolts felt insignificant): its bolt at 0.9 size, a tracer up to 30 units back
// toward the muzzle with a long white core, and an additive glow on the head. Drawing only (shots.js visual.spriteScale is unused).
const PISTOL_ROUND = { scale: 0.9, trail: 30, width: 2.6, glow: PALETTE.element.cryo, glowR: 4 }; // cryo: the bolt's own cyan core

const OUTLINE_DARK = 0.45;
const HUD_W = 360, HUD_H = 640, HUD_RIGHT = HUD_W - 48, CULL = 40; // HUD_RIGHT keeps the mute button's corner clear
const GOLD = PALETTE.hope.peach, TEXT = PALETTE.term.text;
const SURGE_STAMP_SECONDS = 1.2, TIER_STAMP_SECONDS = 1;

// View for a canvas of cw x ch device pixels: world scale (pixels per arena unit) plus the HUD strip transform.
// topInset (canvas pixels, default 0) is the top safe area: the HUD and top edge arrows sit below it.
export function computeView(cw, ch, topInset = 0) {
  const hs = Math.min(cw / HUD_W, ch / HUD_H);
  return { scale: crispScale(viewScale(cw, ch)), cw, ch, hud: { scale: hs, ox: (cw - HUD_W * hs) / 2, oy: topInset } };
}

const circle = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); };

// Boss HUD: layer 0 is the rightmost segment, so the whole bar empties right to left like each segment does.
// The boss strip (bossStrip below): one row of three layer frames, the first layer rightmost, so the whole strip empties right to left
// like any health bar, and the intel tiles before the boss read in the same order as the bar they become.
export const STRIP = Object.freeze({ x: 89, y: PANEL_BOTTOM + 8, w: 182, h: 12, gap: 3 }); // centred under the corner panels, on the boss floor only
// The HUD is two corner panels (hud-panels.js; visual overhaul V4, Mathew 2026-11-18): you on the left, the run on the right. Under them,
// only while it matters: the event's progress, the boss's bar on the boss floor, a level's gain and banked picks.
export const HUD_ROW_H = PANEL_BOTTOM;
export const bossSegmentX = (i, seg = (STRIP.w - 2 * STRIP.gap) / 3, gap = STRIP.gap) => STRIP.x + (2 - i) * (seg + gap);

// Mini-mission rewards: a code-drawn glyph (rewardGlyph) beside a word, never an emoji (playtesters 2026-11-03: what does the arrow do?).
export const REWARD_LABEL = { pick: "ITEM", heal: "HEART", levelUp: "LEVEL" };

// The reward glyph, centred on (x, y), s units across: a ribboned box (item), a heart, an up-chevron (level). Ink-outlined.
export function rewardGlyph(ctx, kind, x, y, s, colour) {
  const rs = getSheet(`ui/reward_${kind}`); // Gemini's reward icon when loaded (2026-11-08 brief), drawn s units across
  if (rs && drawSprite(ctx, `ui/reward_${kind}`, 0, x, y, { scale: s / (rs.frameW * SPRITE_K) })) return;
  ctx.save();
  ctx.translate(x, y); ctx.fillStyle = colour; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = Math.max(1.5, s / 10); ctx.lineJoin = "round";
  ctx.beginPath();
  if (kind === "pick") {
    ctx.rect(-s / 2, -s / 3, s, s * 0.8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s / 3); ctx.lineTo(0, s * 0.47); ctx.moveTo(-s / 2, 0); ctx.lineTo(s / 2, 0); ctx.stroke();
  } else if (kind === "heal") {
    ctx.moveTo(0, s / 2);
    ctx.bezierCurveTo(-s * 0.7, 0, -s * 0.45, -s * 0.55, 0, -s * 0.2);
    ctx.bezierCurveTo(s * 0.45, -s * 0.55, s * 0.7, 0, 0, s / 2);
    ctx.fill(); ctx.stroke();
  } else if (kind === "levelUp") {
    ctx.moveTo(-s / 2, s / 4); ctx.lineTo(0, -s / 3); ctx.lineTo(s / 2, s / 4); ctx.lineTo(s / 4, s / 4); ctx.lineTo(0, -s / 24); ctx.lineTo(-s / 4, s / 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
const END_STAMP_SECONDS = 1, ELITE_WINDUP = 1.5;

// What the corner tag shows for the active event, or null. ring runs 0..1, timeLeft is seconds.
export function challengeHudText(world) {
  const c = world.challenge;
  if (!c || c.status !== "active") return null;
  const def = CHALLENGE_DEFS[c.type];
  let ring = 0, timeLeft = EVENT_MAX[c.type] - c.t, progressText = "";
  if (c.type === "holdZone" || c.type === "untouched") {
    ring = c.progress / def.hold;
    progressText = `${c.type === "holdZone" ? "Zone" : "Clean"} ${Math.floor(c.progress)}/${def.hold}s`;
  }
  else if (c.type === "frenzy") {
    const ts = world.killLog.filter((k) => k.t >= c.startT).map((k) => k.t);
    let best = 0;
    for (let i = 0, j = 0; i < ts.length; i++) {
      while (ts[i] - ts[j] > def.span) j++;
      best = Math.max(best, i - j + 1);
    }
    ring = best / def.kills; progressText = `${best}/${def.kills} kills`;
  } else if (c.type === "closeCall") { ring = c.progress / def.kills; progressText = `${c.progress}/${def.kills} close`; }
  else if (c.type === "hunt") {
    const m = world.enemies.find((e) => e.id === c.markedId);
    ring = m ? 1 - m.hp / m.maxHp : 0; progressText = "Hunt: 1 left";
  } else if (c.type === "elite") {
    const e = world.enemies.find((q) => q.id === c.eliteId);
    ring = e ? 1 - e.hp / e.maxHp : 1; progressText = `Elite ${Math.round(ring * 100)}%`;
  } else if (c.type === "collector") { ring = c.progress / c.canisters.length; timeLeft = c.fadeT; progressText = `${c.progress}/${c.canisters.length} grabbed`; }
  else if (c.type === "vent") { ring = c.inVent / def.limit; progressText = `In vent ${c.inVent.toFixed(1)}/${def.limit}s`; }
  else if (c.type === "bulkhead") { ring = c.t / (def.warn + def.hold); progressText = c.hit ? "Hit: no reward" : c.shut ? `Sealed ${Math.ceil(Math.max(0, def.warn + def.hold - c.t))}s` : "Door closing"; }
  else if (c.type === "gas") { ring = c.t / EVENT_MAX.gas; progressText = c.inGas > 0 ? "In the gas" : `${Math.ceil(Math.max(0, timeLeft))}s left`; }
  else ring = c.t / EVENT_MAX[c.type]; // keepAway and noDash run on the clock
  if (!progressText) progressText = `${Math.ceil(Math.max(0, timeLeft))}s left`;
  return { title: eventText(c).label, goal: eventText(c).goal, progressText, reward: c.reward, ring: Math.min(1, Math.max(0, ring)), timeLeft: Math.max(0, timeLeft) };
}

export function drawEffects(ctx, world) {
  const shownWakes = []; // Slip Wake patches drawn this frame: one is skipped when it sits on top of one already drawn (wakeShown)
  for (const fx of world.effects) {
    if (fx.kind === "wake" && !wakeShown(shownWakes, fx)) continue;
    if (fx.kind === "ghost") { // Possession Spores (art hook hero/spore_ghost; placeholder: a pale wisp with two mint eyes)
      if (drawLoop(ctx, "hero/spore_ghost", fx.x, fx.y, world.t + fx.x * 0.01, { alpha: 0.85 })) continue;
      ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = PALETTE.hero.hi; circle(ctx, fx.x, fx.y - 2, 8); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.fillStyle = PALETTE.hero.main; circle(ctx, fx.x - 2.5, fx.y - 4, 1.5); ctx.fill(); circle(ctx, fx.x + 2.5, fx.y - 4, 1.5); ctx.fill();
      ctx.restore(); continue;
    }
    if (fx.kind === "sentry") { // Sentry Spawn (art hook hero/sentry; placeholder: a barnacle cone with a mint eye)
      if (drawLoop(ctx, "hero/sentry", fx.x, fx.y, world.t)) continue;
      ctx.save(); ctx.fillStyle = PALETTE.ink; ctx.beginPath(); ctx.moveTo(fx.x - 9, fx.y + 4); ctx.lineTo(fx.x + 9, fx.y + 4); ctx.lineTo(fx.x, fx.y - 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.hope.peach; ctx.beginPath(); ctx.moveTo(fx.x - 7, fx.y + 3); ctx.lineTo(fx.x + 7, fx.y + 3); ctx.lineTo(fx.x, fx.y - 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.hero.main; circle(ctx, fx.x, fx.y - 3, 2); ctx.fill(); ctx.restore(); continue;
    }
    if (fx.kind === "aura" || fx.kind === "wake") { drawPassiveZone(ctx, world, fx); continue; }
    if (fx.kind === "clone") {
      const x = fx.x, y = fx.y;
      if (drawShadowClone(ctx, world, fx)) continue; // Shadow Legion's own clone sheets (art brief §3.5); the hologram below is the placeholder
      
      // 1. Holographic Floor Projector Disc & Emitter Brackets
      ctx.save();
      const pulse = Math.sin(world.t * 8 + (fx.cloneId || 0) * 2) * 0.15;
      ctx.globalAlpha = 0.5 + pulse;
      ctx.fillStyle = PALETTE.hero.hi; // electric cyan
      ctx.beginPath();
      ctx.ellipse(x, y, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.element.nanites;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Rotating holographic emitter brackets
      const rot = world.t * 3 + (fx.cloneId || 0);
      ctx.beginPath();
      ctx.arc(x, y, 20, rot, rot + Math.PI * 0.45);
      ctx.arc(x, y, 20, rot + Math.PI, rot + Math.PI * 1.45);
      ctx.strokeStyle = PALETTE.hero.hi;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // 2. High-Tech Holographic Diver (Full 1.0x Scale Spartan Diver, not miniature 0.5x!)
      const spriteToUse = getSheet("hero/diver_e_idle")?.approved ? "hero/diver_e_idle" : getSheet("hero/hero_s0_idle_80") ?"hero/hero_s0_idle_80" : (getSheet("hero/hero_s0_idle") ? "hero/hero_s0_idle" : null);
      
      ctx.save();
      const glitch = Math.sin(world.t * 22 + (fx.cloneId || 0)) > 0.95 ? (Math.sin(world.t * 70) * 3) : 0;
      const drawX = x + glitch;
      const drawY = y; // Anchor [40, 72] places diver feet directly on the floor emitter disc

      ctx.globalAlpha = 0.88 + Math.sin(world.t * 10 + (fx.cloneId || 0)) * 0.1;
      let drew = false;
      if (spriteToUse) {
        const sh = getSheet(spriteToUse);
        const fr = frameAt(sh, world.t);
        // Draw the full-detail authentic Spartan diver base
        drew = drawSprite(ctx, spriteToUse, fr, drawX, drawY, { scale: 1.0, alpha: 0.85 });
        // Overlay luminous electric cyan hologram sheen
        drawTinted(ctx, spriteToUse, fr, drawX, drawY, { scale: 1.0, colour: PALETTE.hero.hi, alpha: 0.35 });
      }
      if (!drew) {
        ctx.globalAlpha = 0.65; ctx.fillStyle = PALETTE.hero.hi;
        circle(ctx, drawX, drawY - 20, 16); ctx.fill();
        ctx.fillRect(drawX - 10, drawY - 14, 20, 24);
      }

      // 3. Horizontal Hologram Scanlines
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = PALETTE.hero.hi;
      ctx.lineWidth = 1;
      const scanY = ((world.t * 32 + (fx.cloneId || 0) * 12) % 36);
      for (let s = -38; s < 8; s += 6) {
        const lineY = drawY + s + (scanY % 6);
        ctx.beginPath();
        ctx.moveTo(drawX - 15, lineY);
        ctx.lineTo(drawX + 15, lineY);
        ctx.stroke();
      }
      ctx.restore();

      ctx.restore();
    } else if (fx.kind === "blackHole") {
      const shHole = getSheet("world/fx_black_hole") ?? getSheet("vfx/fx_black_hole");
      const r = fx.radius || 40;
      const look = fx.coreMult ? vortexLook(r) : null; // Burps' gut vortex stages (art brief §3.1), at the hole's real radius
      if (look && drawLoop(ctx, look.sheet, fx.x, fx.y, world.t, { scale: look.scale, alpha: look.alpha })) {
      } else if (shHole) {
        const scale = Math.max(0.6, (r * 2) / ((shHole.frameW || 64) * SPRITE_K)); // the swirl spans the hole's real radius (it was drawn at half)
        const name = getSheet("world/fx_black_hole") ? "world/fx_black_hole" : "vfx/fx_black_hole";
        drawSprite(ctx, name, frameAt(shHole, world.t), fx.x, fx.y, { scale });
      } else {
        ctx.globalAlpha = 0.25; ctx.fillStyle = PALETTE.element.nanites; circle(ctx, fx.x, fx.y, r); ctx.fill();
        ctx.save(); ctx.lineCap = "round";
        for (let i = 0; i < 4; i++) {
          const a = world.t * 3.5 + (i / 4) * Math.PI * 2;
          ctx.globalAlpha = 0.65; ctx.strokeStyle = PALETTE.loot.prismatic; ctx.lineWidth = 2;
          ctx.beginPath();
          for (let step = 0; step < 8; step++) {
            const frac = step / 8, curA = a + frac * 2.2, curR = r * (1 - frac * 0.75);
            ctx[step ? "lineTo" : "moveTo"](fx.x + Math.cos(curA) * curR, fx.y + Math.sin(curA) * curR);
          }
          ctx.stroke();
        }
        ctx.restore();
        ctx.globalAlpha = 0.95; ctx.fillStyle = PALETTE.world.abyss; circle(ctx, fx.x, fx.y, r * 0.28); ctx.fill();
        ctx.globalAlpha = 0.8; ctx.strokeStyle = PALETTE.loot.rare; ctx.lineWidth = 1.5; ctx.stroke();
      }
      if (fx.coreMult) drawHeld(ctx, world, fx, r);
      if (fx.coreMult) { // the holding core: a dashed ring that turns; foes inside are held (code-drawn: it must match the real reach)
        ctx.save(); ctx.setLineDash([5, 5]); ctx.lineDashOffset = -world.t * 30;
        ctx.globalAlpha = 0.85; ctx.strokeStyle = PALETTE.loot.prismatic; ctx.lineWidth = 2;
        circle(ctx, fx.x, fx.y, r * HOLE_CORE); ctx.stroke();
        ctx.restore();
      }
    } else {
      // Ground AoE ability zone (Skid Marks burning trail or hazard zone)
      const shSkid = getSheet("vfx/fx_skid_marks");
      const r = fx.radius || 40;
      if (fx.isTrail && shSkid) {
        // High-impact live moving fire trail (Skid Marks / Afterburner)
        const maxLife = fx.reactionId === "afterburner" ? 3 : 2;
        const lifeFrac = Math.min(1, Math.max(0.08, (fx.life ?? maxLife) / maxLife));
        const flicker = 1 + 0.08 * Math.sin(world.t * 16 + Math.abs(fx.x * 0.4));
        const scale = 1.35 * (0.75 + 0.25 * lifeFrac) * flicker;

        // 1. Ground charred metal burn and scorch track (jagged tyre burn, NO flat orange circle)
        ctx.save();
        ctx.fillStyle = PALETTE.world.ink;
        ctx.globalAlpha = 0.7 * lifeFrac;
        ctx.fillRect(fx.x - 12 * scale, fx.y, 24 * scale, 3 * scale);
        ctx.fillRect(fx.x - 7 * scale, fx.y - 1, 14 * scale, 5 * scale);
        ctx.fillStyle = PALETTE.element.plasma;
        ctx.globalAlpha = 0.35 * lifeFrac;
        ctx.fillRect(fx.x - 8 * scale, fx.y + 1, 16 * scale, 1.5 * scale);
        ctx.restore();

        // 2. Initial white-hot thermite ignition flare during first 0.18s
        if (lifeFrac > 0.88) {
          ctx.save();
          ctx.globalAlpha = (lifeFrac - 0.88) * 4.0;
          ctx.fillStyle = PALETTE.flash;
          ctx.fillRect(fx.x - 5 * scale, fx.y - 3, 10 * scale, 4 * scale);
          ctx.restore();
        }

        // 3. Dense, turbulent volumetric fire: primary roaring flame + offset secondary flame
        const frameOffset = Math.floor((Math.abs(fx.x) * 0.23 + Math.abs(fx.y) * 0.37) % shSkid.frames);
        const curFrame1 = (frameAt(shSkid, world.t) + frameOffset) % shSkid.frames;
        const curFrame2 = (curFrame1 + 3) % shSkid.frames;
        const alpha = Math.min(1, lifeFrac * 1.4);

        // Secondary flame tongue (depth offset)
        drawSprite(ctx, "vfx/fx_skid_marks", curFrame2, fx.x - 4 * scale, fx.y + 1, { scale: scale * 0.88, alpha: alpha * 0.75 });
        // Primary blazing flame body
        drawSprite(ctx, "vfx/fx_skid_marks", curFrame1, fx.x, fx.y, { scale, alpha });

        // 4. White-hot thermite combustion core at base of flames
        ctx.save();
        ctx.globalAlpha = 0.5 * lifeFrac;
        ctx.fillStyle = PALETTE.flash;
        ctx.fillRect(fx.x - 3 * scale, fx.y - 1, 6 * scale, 2 * scale);
        ctx.restore();

        // 5. Rising turbulent embers & plasma sparks floating upward into the water
        ctx.save();
        for (let i = 0; i < 5; i++) {
          const sparkT = (world.t * 3.2 + i * 0.24 + (Math.abs(fx.x) % 7) * 0.15) % 1;
          const driftX = Math.sin(world.t * 7 + i * 2.1) * (10 * scale);
          const sx = fx.x + driftX;
          const sy = fx.y - sparkT * (30 * scale);
          ctx.globalAlpha = (1 - sparkT) * 0.95 * lifeFrac;
          ctx.fillStyle = i === 0 ? PALETTE.flash : (i === 1 ? PALETTE.crit : (fx.colour || PALETTE.element.plasma));
          ctx.fillRect(sx - 0.75, sy - 0.75, 1.5, 1.5);
        }
        ctx.restore();
      } else if (shSkid) {
        drawSprite(ctx, "vfx/fx_skid_marks", frameAt(shSkid, world.t), fx.x, fx.y, { scale: Math.min(1.4, Math.max(0.6, (r * 1.8) / (shSkid.frameW || 32))) });
      } else {
        const col = fx.colour || PALETTE.hero.hi;
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const theta = (i / 16) * Math.PI * 2;
          const wobble = Math.sin(theta * 3 + world.t * 4) * 2 + Math.cos(theta * 5 - world.t * 3) * 1.5;
          const curR = r + wobble;
          const px = fx.x + Math.cos(theta) * curR, py = fx.y + Math.sin(theta) * curR;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.globalAlpha = 0.22; ctx.fillStyle = col; ctx.fill();
        ctx.globalAlpha = 0.75; ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.stroke();

        // Inner concentrated energy core
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const theta = (i / 12) * Math.PI * 2;
          const curR = (r * 0.45) + Math.sin(theta * 4 - world.t * 5) * 1.5;
          const px = fx.x + Math.cos(theta) * curR, py = fx.y + Math.sin(theta) * curR;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.globalAlpha = 0.35; ctx.fillStyle = PALETTE.flash; ctx.fill();

        // Rising vapor bubble droplets
        for (let i = 0; i < 3; i++) {
          const bubblePhase = (world.t * 1.8 + i * 0.33) % 1;
          const bAngle = (i * 2.1) + world.t * 0.5;
          const bDist = (r * 0.65) * (0.3 + 0.7 * (1 - bubblePhase));
          const bx = fx.x + Math.cos(bAngle) * bDist, by = fx.y + Math.sin(bAngle) * bDist - bubblePhase * 12;
          ctx.globalAlpha = 0.6 * (1 - bubblePhase);
          ctx.fillStyle = PALETTE.flash;
          ctx.fillRect(bx - 1, by - 1, 2, 2);
        }
        ctx.restore();
      }
    }
  }
  ctx.globalAlpha = 1;
}

// The vent: an atmospheric underwater hydrothermal vent surge with subtle, non-distracting cavitation currents
// The gas leak (fight plan stage 3, code-drawn): the cloud at its current size in the acid vat's green, its final edge dashed in danger yellow from
// the start so the way out reads at once, and a solid danger ring once it burns.
function drawGas(ctx, c, t) {
  const g = c.gas, def = CHALLENGE_DEFS.gas, live = c.t >= def.safe;
  ctx.save();
  const sheetName = live ? "fx/gas_cloud" : "fx/gas_cloud_warn", sh = getSheet(sheetName); // Antigravity's cloud (2026-12-04): yellow-rimmed until it burns
  if (sh && g.r > 1) drawSprite(ctx, sheetName, frameAt(sh, t), g.x, g.y, { scale: (2 * g.r) / (sh.frameW * SPRITE_K), alpha: live ? 0.7 : 0.55 });
  else { ctx.fillStyle = PROP_DEFS.vat.colour; ctx.globalAlpha = (live ? 0.26 : 0.14) + 0.05 * Math.sin(t * 6); circle(ctx, g.x, g.y, Math.max(1, g.r)); ctx.fill(); }
  for (let i = 0; i < 6 && !sh; i++) { // slow puffs inside the code-drawn cloud
    const a = i * 1.047 + t * 0.5, d = g.r * (0.35 + 0.3 * ((i * 0.37 + t * 0.2) % 1));
    ctx.globalAlpha = 0.18; circle(ctx, g.x + Math.cos(a) * d, g.y + Math.sin(a) * d, 10 + (i % 3) * 5); ctx.fill();
  }
  ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 2; ctx.globalAlpha = 0.85;
  ctx.setLineDash([7, 6]); ctx.lineDashOffset = -t * 20; circle(ctx, g.x, g.y, def.r); ctx.stroke(); ctx.setLineDash([]);
  if (live) { ctx.globalAlpha = 0.9; circle(ctx, g.x, g.y, Math.max(1, g.r)); ctx.stroke(); }
  ctx.restore();
}

function drawVent(ctx, v, t) {
  const shVent = getSheet("world/fx_vent_surge");
  const cx = Math.cos(v.dir), cy = Math.sin(v.dir);

  // 1. Subtle, gentle cavitation water wake streaks along push vector (faint background atmospheric read)
  ctx.save();
  ctx.lineCap = "round";
  for (let s = 0; s < 4; s++) {
    const lane = (s - 1.5) * (v.r * 0.28);
    const streamT = (t * 1.1 + s * 0.27) % 1;
    const sx = v.x - cy * lane + cx * (streamT * v.r * 1.6 - v.r * 0.3);
    const sy = v.y + cx * lane + cy * (streamT * v.r * 1.6 - v.r * 0.3);
    const len = 12 + (s % 2) * 6;
    ctx.globalAlpha = Math.sin(streamT * Math.PI) * 0.18;
    ctx.strokeStyle = PALETTE.world.sheen;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + cx * len, sy + cy * len);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Grounded vent aperture & swirling cavitation vortex sprite (light, subdued background opacity)
  if (shVent) {
    const scale = (v.r * 1.35) / (shVent.frameW || 64);
    drawSprite(ctx, "world/fx_vent_surge", frameAt(shVent, t), v.x, v.y, { scale, alpha: 0.32 });
  } else {
    ctx.globalAlpha = 0.12; ctx.fillStyle = PALETTE.world.sheen; circle(ctx, v.x, v.y, v.r); ctx.fill();
  }

  // 3. Faint aeration bubbles drifting along current (subtle, non-distracting)
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const u = (t * 0.6 + i / 6) % 1;
    const side = ((i * 37) % 7 - 3) / 3 * v.r * 0.45;
    const bx = v.x + cx * (u * v.r * 1.5 - v.r * 0.2) - cy * side;
    const by = v.y + cy * (u * v.r * 1.5 - v.r * 0.2) + cx * side;
    const rad = 1.0 + (i % 2) * 0.6;
    ctx.globalAlpha = Math.sin(u * Math.PI) * 0.22;
    ctx.fillStyle = PALETTE.world.sheen;
    ctx.beginPath();
    ctx.arc(bx, by, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Very faint current perimeter indicator
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = PALETTE.world.sheen;
  ctx.lineWidth = 1.0;
  ctx.setLineDash([4, 8]);
  circle(ctx, v.x, v.y, v.r);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.globalAlpha = 1;
}

// The dose station (fight plan stage 3, code-drawn stand-in): one of DOSE's cabinets in the middle of its ring. Its window fills in gold as
// the diver holds the zone, and its name sits over it.
function drawStation(ctx, world, c) {
  const x = c.zone.x, y = c.zone.y, k = Math.min(1, c.progress / CHALLENGE_DEFS.holdZone.hold), w = 20, h = 28;
  ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = PALETTE.world.abyss; ctx.translate(x, y + h / 2); ctx.scale(1, 0.4); circle(ctx, 0, 0, w * 0.8); ctx.fill(); ctx.restore();
  const inside = Math.hypot(world.player.x - x, world.player.y - y) <= c.zone.r, art = inside ? "world/station_cabinet_active" : "world/station_cabinet", sh = getSheet(art);
  if (sh) { // Antigravity's cabinet (2026-12-04): a blinking light, glowing gold while the diver is in its zone
    drawSprite(ctx, art, frameAt(sh, world.t), x, y + h / 2);
    ctx.save(); ctx.font = font(7); ctx.textAlign = "center"; ctx.textBaseline = "bottom"; outlined(ctx, "DOSE", x, y + h / 2 - sh.frameH * SPRITE_K - 3, GOLD, 7); ctx.restore();
    return;
  }
  ctx.save();
  ctx.fillStyle = PALETTE.ink; ctx.fillRect(x - w / 2 - 1.5, y - h / 2 - 1.5, w + 3, h + 3);
  ctx.fillStyle = PALETTE.mutant[3]; ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = PALETTE.ink; ctx.fillRect(x - w / 2 + 3, y - h / 2 + 4, w - 6, 11); // the window
  ctx.fillStyle = GOLD; ctx.fillRect(x - w / 2 + 3, y - h / 2 + 4 + 11 * (1 - k), w - 6, 11 * k);
  ctx.fillStyle = PALETTE.ink; for (let i = 0; i < 3; i++) ctx.fillRect(x - w / 2 + 4, y + 4 + i * 3, w - 8, 1.5); // the grille
  ctx.font = font(7); ctx.textAlign = "center"; ctx.textBaseline = "bottom"; outlined(ctx, "DOSE", x, y - h / 2 - 3, GOLD, 7);
  ctx.restore();
}

function drawMarkers(ctx, world) {
  const c = world.challenge;
  if (c && c.status === "active") {
    if (c.zone) {
      const inside = Math.hypot(world.player.x - c.zone.x, world.player.y - c.zone.y) <= c.zone.r;
      ctx.globalAlpha = inside ? 0.32 : 0.15; ctx.fillStyle = GOLD; circle(ctx, c.zone.x, c.zone.y, c.zone.r); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      const zs = getSheet("hope/zone_emitter");
      if (c.station) drawStation(ctx, world, c);
      else if (zs) drawSprite(ctx, "hope/zone_emitter", zoneFrame(world, c, zs), c.zone.x, c.zone.y, { scale: 1.5 });
    }
    if (c.vent) drawVent(ctx, c.vent, world.t);
    if (c.gas) drawGas(ctx, c, world.t);
    if (c.door && !c.shut) { // the bulkhead's warning: where the door will shut, flashing in danger yellow
      ctx.save(); ctx.globalAlpha = 0.35 + 0.35 * Math.abs(Math.sin(world.t * 10)); ctx.fillStyle = PALETTE.danger; ctx.fillRect(c.door.x, c.door.y, c.door.w, c.door.h);
      ctx.globalAlpha = 1; ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -world.t * 30; ctx.strokeRect(c.door.x, c.door.y, c.door.w, c.door.h); ctx.restore();
      const slideFrom = CHALLENGE_DEFS.bulkhead.warn - DOOR_SLIDE; // the door slides out over the warning's last moments
      if (c.t > slideFrom) drawDoorArt(ctx, c.door, (c.t - slideFrom) / DOOR_SLIDE);
    }
    if (c.type === "collector") {
      ctx.fillStyle = PALETTE.hope.pink;
      const cs = getSheet("hope/canister");
      const lifeFrac = Math.max(0, c.fadeT / (CANISTER_FADE || 15));
      c.canisters.forEach((q, i) => {
        if (q.taken) return;
        drawCanisterBeacon(ctx, q.x, q.y, world.t, lifeFrac);
        ctx.globalAlpha = c.fadeT < 3 && Math.floor(world.t * 8) % 2 ? 0.25 : 1;
        if (cs && drawSprite(ctx, "hope/canister", frameAt(cs, world.t + i * 0.37), q.x, q.y)) return; // offset so they don't glow in step
        ctx.beginPath(); ctx.roundRect(q.x - 4, q.y - 6, 8, 12, 2); ctx.fill();
      });
    }
  }
  trackChallengeExits(world, c);
  if (world.vip) {
    const v = world.vip, seen = vipSeen.get(c) ?? { hitT: -Infinity, safeT: 0 };
    if (v.safeT > seen.safeT) seen.hitT = world.t; // a fresh hit restarts its grace
    vipSeen.set(c, { x: v.x, y: v.y, safeT: v.safeT, hitT: seen.hitT });
    const hitAge = world.t - seen.hitT, hs = getSheet("hope/drone_vip_hit"), ds = getSheet("hope/drone_vip");
    const hitting = hs && hitAge < hs.frames / hs.fps;
    const sprite = hitting ? drawSprite(ctx, "hope/drone_vip_hit", frameAt(hs, hitAge), v.x, v.y, { scale: v.r * VIP_SCALE })
      : ds && drawSprite(ctx, "hope/drone_vip", frameAt(ds, world.t), v.x, v.y, { scale: v.r * VIP_SCALE });
    if (!sprite) {
      ctx.globalAlpha = v.safeT > 0 && Math.floor(world.t * 20) % 2 ? 0.4 : 1; // blinks while it shrugs off a hit
      ctx.fillStyle = PALETTE.hope.pink; ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
      circle(ctx, v.x, v.y, v.r); ctx.fill(); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { // its three hits, as pips above it
      ctx.fillStyle = i < (v.hp ?? 3) ? PALETTE.hope.pink : PALETTE.world.edge;
      circle(ctx, v.x - 7 + i * 7, v.y - v.r - 6, 2.2); ctx.fill();
    }
  }
  // Persistent breach holes & waterfalls that remain for the rest of the floor (C-03)
  if (world.breaches) {
    for (const b of world.breaches) {
      if (!world.pod || world.pod.from.x !== b.from.x || world.pod.from.y !== b.from.y) {
        drawBreach(ctx, { from: b.from, side: b.side, state: "landed", arriveT: ARRIVE_SECONDS }, world.t);
      }
    }
  }
  const pod = world.pod;
  if (pod) {
    drawBreach(ctx, pod, world.t);
  }
  if (pod && pod.state !== "breaching") { // still behind the wall
    const { x, y } = podPos(pod);
    const sprite = pod.state === "flying" ? ["hope/pod_fly", "hope/pod_closed"] : pod.open ? ["hope/pod_open", "hope/pod_breached"] : ["hope/pod_idle", "hope/pod_closed"];
    const name = sprite.find(getSheet), sh = name && getSheet(name);
    if (pod.state === "landed") drawPodBeacon(ctx, x, y, world.t);
    if (!(sh && drawSprite(ctx, name, frameAt(sh, world.t), x, y))) {
      ctx.globalAlpha = pod.open ? 0.55 : 0.3; ctx.fillStyle = PALETTE.pod.main; circle(ctx, x, y, POD.radius); ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = PALETTE.pod.main; ctx.lineWidth = 2; ctx.stroke();
    }
    if (pod.state === "landed" && (pod.life > 1.5 || Math.floor(world.t * 8) % 2)) {
      ctx.globalAlpha = 1; ctx.strokeStyle = PALETTE.pod.main; ctx.lineWidth = 3; ctx.beginPath();
      ctx.arc(x, y, POD.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.max(0, pod.life / POD.life) * Math.PI * 2); ctx.stroke();
    }
  }
  drawBursts(ctx, world);
  ctx.globalAlpha = 1;
}

// One-shot sprites the sim keeps no record of (a canister grab, the drone flying off or breaking, the boss's call): queued here when
// the render layer sees the change, played once on world.t, then dropped. Per world, so a new run starts clean. Missing sheets queue nothing.
const bursts = new WeakMap(), BURST_CAP = 24;
function burst(world, name, x, y, scale = 1) {
  const sh = getSheet(name);
  if (!sh) return;
  let list = bursts.get(world);
  if (!list) bursts.set(world, list = []);
  if (list.length >= BURST_CAP) list.shift();
  list.push({ name, x, y, scale, t0: world.t, dur: sh.frames / (sh.fps || 1) });
}
function drawBursts(ctx, world) {
  const list = bursts.get(world);
  if (!list) return;
  ctx.globalAlpha = 1;
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i], age = world.t - b.t0, sh = getSheet(b.name);
    if (!sh || age < 0 || age >= b.dur) { list.splice(i, 1); continue; }
    drawSprite(ctx, b.name, frameAt(sh, age), b.x, b.y, { scale: b.scale });
  }
}

// Render-side memory of the guard drone and the canisters, keyed by the challenge: the sim drops the drone and empties the canisters the
// tick an event ends, so its last place and last untaken canisters are kept here to play the exit art (art hooks hope/drone_vip_saved,
// hope/drone_vip_lost, hope/canister_grab).
const vipSeen = new WeakMap(), canSeen = new WeakMap(), VIP_SCALE = 2.2 / 16; // the 32 px drone drawn 2.2 radii across
function trackChallengeExits(world, c) {
  if (!c) return;
  if (c.type === "collector") {
    const prev = canSeen.get(c) ?? [], now = c.canisters.filter((q) => !q.taken);
    for (const q of prev) if (!now.includes(q) && (q.taken || c.status === "won")) burst(world, "hope/canister_grab", q.x, q.y);
    canSeen.set(c, now);
  } else if (c.type === "keepAway" && c.status !== "active") {
    const last = vipSeen.get(c);
    if (last && !last.done) {
      last.done = true;
      burst(world, c.status === "won" ? "hope/drone_vip_saved" : "hope/drone_vip_lost", last.x, last.y, 10 * VIP_SCALE);
    }
  }
}

// The hold-zone emitter pulses faster as the hold fills (1x empty, 3x full): frames advance on a per-challenge clock, not world.t.
const zoneClock = new WeakMap();
function zoneFrame(world, c, sh) {
  const st = zoneClock.get(c) ?? { last: world.t, acc: 0 }, fill = Math.min(1, (c.progress || 0) / (CHALLENGE_DEFS[c.type]?.hold || 1));
  st.acc += Math.max(0, world.t - st.last) * sh.fps * (1 + 2 * fill); st.last = world.t;
  zoneClock.set(c, st);
  return Math.floor(st.acc) % sh.frames;
}

export const WAKE_LOOK = Object.freeze({ fill: 0.1, sprite: 0.45, spriteScale: 0.6, gap: 0.9 }); // Slip Wake: was 0.28 fill, a 0.6-1 sprite at full size, every patch
// A swim drops a patch every 14 units but each is 34-56 wide, so 4-8 overlap at any spot and stacked into a red carpet (playtest
// 2026-11-19). Only patches at least gap x radius from every one already drawn this frame are shown: the trail reads as beads along the
// path. Every patch still hurts (the sim is untouched); this is only which ones are painted.
export function wakeShown(shown, fx) {
  const d = fx.radius * WAKE_LOOK.gap;
  if (shown.some((q) => Math.hypot(q.x - fx.x, q.y - fx.y) < d)) return false;
  shown.push(fx); return true;
}
// Movement items (combat.js tickPassives), code-drawn so each reach on screen is the real one. Aura: a heat ring round the diver with
// rising shimmer; wake: a fading cold streak where it swam.
function drawPassiveZone(ctx, world, fx) {
  if (fx.kind === "aura") { // a quiet heat ring on the real radius (Mathew 2026-11-19: the animated aura clouded the screen); the burning foes show it working
    ctx.save(); ctx.setLineDash([6, 6]); ctx.lineDashOffset = -world.t * 18;
    ctx.globalAlpha = 0.05; ctx.fillStyle = fx.colour; circle(ctx, fx.x, fx.y, fx.radius); ctx.fill();
    ctx.globalAlpha = 0.45; ctx.strokeStyle = fx.colour; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    return;
  }
  // A swim drops a patch every few units and they overlap many deep, so each is drawn faint (playtest 2026-11-19: the wake covered the
  // screen in red). The stack still reads as a trail; the reach is unchanged.
  const k = Math.max(0, fx.life / (fx.maxLife || 1)), ws = getSheet("fx/fx_slip_wake") || getSheet("fx/slip_wake");
  ctx.save();
  ctx.globalAlpha = WAKE_LOOK.fill * k;
  ctx.fillStyle = fx.colour;
  circle(ctx, fx.x, fx.y, fx.radius * (0.7 + 0.3 * k));
  ctx.fill();
  ctx.restore();
  if (ws) { // art hook fx/slip_wake: its frames run once over the patch's life, bright to broken
    const wakeName = getSheet("fx/fx_slip_wake") ? "fx/fx_slip_wake" : "fx/slip_wake";
    const f = Math.min(ws.frames - 1, Math.floor((1 - k) * ws.frames));
    if (drawSprite(ctx, wakeName, f, fx.x, fx.y, { scale: (fx.radius * 2 * WAKE_LOOK.spriteScale) / (ws.frameW * SPRITE_K), alpha: WAKE_LOOK.sprite * k })) { ctx.globalAlpha = 1; return; }
  }
  ctx.globalAlpha = WAKE_LOOK.sprite * k; ctx.fillStyle = fx.colour; circle(ctx, fx.x, fx.y, fx.radius * (0.6 + 0.4 * k)); ctx.fill();
  ctx.globalAlpha = 1;
}

// Barnacle Orbit's barnacles and Deadeye Stance's lock ring, drawn over the floor and under the diver.
function drawPassives(ctx, world) {
  const os = getSheet("fx/fx_barnacle_orbit") || getSheet("fx/barnacle_orbiter"), hs = getSheet("fx/barnacle_hit");
  if (hs) for (const e of world.enemies) { // a shell-chip burst on each foe a barnacle just struck
    const age = world.t - (e.orbitHitT ?? -Infinity);
    if (age >= 0 && age < hs.frames / hs.fps) drawSprite(ctx, "fx/barnacle_hit", frameAt(hs, age), e.x, e.y);
  }
  for (const o of world.orbiters ?? []) {
    ctx.globalAlpha = 1;
    const orbName = getSheet("fx/fx_barnacle_orbit") ? "fx/fx_barnacle_orbit" : "fx/barnacle_orbiter";
    if (os && drawSprite(ctx, orbName, frameAt(os, world.t), o.x, o.y, { scale: (ORBITER_R * 2.4) / (os.frameW * SPRITE_K) })) continue;
    ctx.fillStyle = PALETTE.ink; circle(ctx, o.x, o.y, ORBITER_R + 1.5); ctx.fill();
    ctx.fillStyle = ORBIT_COLOUR; circle(ctx, o.x, o.y, ORBITER_R); ctx.fill();
    ctx.fillStyle = PALETTE.flash; circle(ctx, o.x - 2.5, o.y - 2.5, 2.2); ctx.fill();
  }
  const p = world.player;
  const dr = getSheet("fx/fx_deadeye_reticle") || getSheet("vfx/deadeye_ready");
  const reticleName = getSheet("fx/fx_deadeye_reticle") ? "fx/fx_deadeye_reticle" : "vfx/deadeye_ready";
  if (p && p.hp > 0 && steadyShot(world) && !(dr && drawSprite(ctx, reticleName, frameAt(dr, world.t), p.x, p.y))) { // the stance is up: a tight white ring that pulses, so stopping reads as arming
    ctx.globalAlpha = 0.6 + 0.3 * Math.sin(world.t * 14); ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 2;
    circle(ctx, p.x, p.y, 16); ctx.stroke();
  }
  if (p && p.hp > 0 && world.owned && braced(world)) { // braced (stand-still items): a steel ring, so standing still reads as guarded
    ctx.save(); ctx.globalAlpha = 0.75; ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 2.5; ctx.setLineDash([4, 3]);
    circle(ctx, p.x, p.y, 21); ctx.stroke(); ctx.restore();
  }
  if (p && p.hp > 0 && world.owned?.has("bloodlust-meter")) {
    const shAura = getSheet("fx/fx_bloodlust_aura");
    if (shAura) {
      const kills = world.killCount || 0;
      const frac = Math.min(1, kills / 50);
      if (frac > 0.15) {
        drawSprite(ctx, "fx/fx_bloodlust_aura", frameAt(shAura, world.t), p.x, p.y, { scale: 0.9 + 0.3 * frac, alpha: 0.4 + 0.5 * frac });
      }
    }
  }
  if (p && p.hp > 0 && world.owned?.has("glass-cannon-heart") && p.hp >= (p.maxHp ?? 5)) {
    const shGlass = getSheet("fx/fx_glass_shimmer");
    if (shGlass) {
      drawSprite(ctx, "fx/fx_glass_shimmer", frameAt(shGlass, world.t), p.x, p.y, { scale: 1.0, alpha: 0.85 });
    }
  }
  ctx.globalAlpha = 1;
}

// A landed pod's beacon (Mathew 2026-11-08: pods have to stand out from everything that hurts): a green light column above it and a
// ring rippling out along the floor, drawn under the pod so the sprite stays on top.
const BEACON = { height: 90, width: 14, ripple: 1.1, reach: 46 };
function drawPodBeacon(ctx, x, y, t) {
  const g = typeof ctx.createLinearGradient === "function" ? ctx.createLinearGradient(x, y, x, y - BEACON.height) : null;
  if (g?.addColorStop) { g.addColorStop(0, PALETTE.pod.main); g.addColorStop(1, PALETTE.pod.main + "00"); }
  ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 6); ctx.fillStyle = g || PALETTE.pod.main;
  ctx.fillRect(x - BEACON.width / 2, y - BEACON.height, BEACON.width, BEACON.height);
  const u = (t % BEACON.ripple) / BEACON.ripple;
  ctx.globalAlpha = 0.8 * (1 - u); ctx.strokeStyle = PALETTE.pod.main; ctx.lineWidth = 3;
  circle(ctx, x, y, POD.radius + u * (BEACON.reach - POD.radius)); ctx.stroke();
  ctx.globalAlpha = 1;
}

const CANISTER_BEACON = { height: 95, width: 14, ripple: 1.1, reach: 48 };
function drawCanisterBeacon(ctx, x, y, t, lifeFrac = 1) {
  const g = typeof ctx.createLinearGradient === "function" ? ctx.createLinearGradient(x, y, x, y - CANISTER_BEACON.height) : null;
  if (g?.addColorStop) { g.addColorStop(0, PALETTE.pod.main); g.addColorStop(1, PALETTE.pod.main + "00"); }
  ctx.save();
  // Radiant ground aura
  ctx.globalAlpha = 0.25 + 0.08 * Math.sin(t * 7); ctx.fillStyle = PALETTE.pod.main;
  circle(ctx, x, y, 22); ctx.fill();
  // High-visibility vertical beacon light beam
  ctx.globalAlpha = 0.45 + 0.18 * Math.sin(t * 8); ctx.fillStyle = g || PALETTE.pod.main;
  ctx.fillRect(x - CANISTER_BEACON.width / 2, y - CANISTER_BEACON.height, CANISTER_BEACON.width, CANISTER_BEACON.height);
  // Concentric ground ripples
  const u = (t % CANISTER_BEACON.ripple) / CANISTER_BEACON.ripple;
  ctx.globalAlpha = 0.85 * (1 - u); ctx.strokeStyle = PALETTE.pod.main; ctx.lineWidth = 3;
  circle(ctx, x, y, 6 + u * (CANISTER_BEACON.reach - 6)); ctx.stroke();
  // Timed progress perimeter
  ctx.globalAlpha = 0.95; ctx.strokeStyle = PALETTE.pod.main; ctx.lineWidth = 2.5; ctx.beginPath();
  ctx.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + Math.max(0, lifeFrac) * Math.PI * 2); ctx.stroke();
  ctx.restore();
}

const HOLE = [[-22, 0], [-16, 14], [-9, 6], [-3, 18], [4, 8], [11, 16], [16, 5], [22, 0]]; // [across, depth into the arena]

// The jagged hole's vertices in arena coordinates: depth runs inward from the wall, clamped to stay inside the arena.
export function breachPoints(side, from) {
  const cl = (v, hi) => Math.min(hi, Math.max(0, v));
  return HOLE.map(([u, d]) => (side === "top" ? [from.x + u, from.y + d] : side === "left" ? [from.x + d, from.y + u] : [from.x - d, from.y + u]))
    .map(([x, y]) => [cl(x, ARENA.w), cl(y, ARENA.h)]);
}

// The warning before a pod breaks through (world art plan C-01): the wall dents inward along the hole's outline, deeper and shakier as
// BREACH_WARN runs out, cracks open across the dent, and two siren beams sweep from either side. Red is only ever moving light here.
const WARN_DENT = 0.45, WARN_SHAKE = 1.6, SIREN = { reach: 260, spread: 0.2, sweep: 7, alpha: 0.11 }; // reach: the wall is usually off a phone screen, so the beams sweep far enough to cross the visible floor
function drawBreachWarning(ctx, pod, t, sheet) {
  const k = Math.min(1, pod.warnT / BREACH_WARN), jig = Math.sin(t * 90) * WARN_SHAKE * k;
  const along = pod.side === "top" ? { x: jig, y: 0 } : { x: 0, y: jig };
  ctx.save();
  if (!(sheet && drawSprite(ctx, "hope/breach_" + pod.side, breachFrame(sheet, pod), pod.from.x + along.x, pod.from.y + along.y))) drawDent(ctx, pod, k, along);
  drawSirens(ctx, pod, t, k);
  ctx.restore();
}

// The code-drawn dent, used only until a side has its breach sheet.
function drawDent(ctx, pod, k, along) {
  const pts = breachPoints(pod.side, pod.from).map(([px, py]) => {
    const dx = px - pod.from.x, dy = py - pod.from.y; // the dent only sinks part of the way in
    return pod.side === "top" ? [px + along.x, pod.from.y + dy * WARN_DENT * k] : [pod.from.x + dx * WARN_DENT * k, py + along.y];
  });
  ctx.fillStyle = PALETTE.world.edge; ctx.strokeStyle = PALETTE.world.sheen; ctx.lineWidth = 1.5;
  ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1; ctx.globalAlpha = Math.min(1, k * 1.6); // cracks, from the middle out
  ctx.beginPath();
  for (let i = 1; i < pts.length - 1; i += 2) { ctx.moveTo((pts[0][0] + pts.at(-1)[0]) / 2, (pts[0][1] + pts.at(-1)[1]) / 2); ctx.lineTo(pts[i][0], pts[i][1]); }
  ctx.stroke();
}

function drawSirens(ctx, pod, t, k) {
  const inward = pod.side === "left" ? 0 : pod.side === "right" ? Math.PI : Math.PI / 2;
  ctx.fillStyle = PALETTE.pod.main; // a pod coming in is good news: green lights, not alarm red
  for (const side of [-1, 1]) {
    const ox = pod.from.x + (pod.side === "top" ? side * 30 : 0), oy = pod.from.y + (pod.side === "top" ? 0 : side * 30);
    const a = inward + Math.sin(t * SIREN.sweep + side) * 0.7;
    ctx.globalAlpha = SIREN.alpha * (0.6 + 0.4 * k);
    ctx.beginPath(); ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(a - SIREN.spread) * SIREN.reach, oy + Math.sin(a - SIREN.spread) * SIREN.reach);
    ctx.lineTo(ox + Math.cos(a + SIREN.spread) * SIREN.reach, oy + Math.sin(a + SIREN.spread) * SIREN.reach);
    ctx.closePath(); ctx.fill();
  }
}

// Spawn grates (C-04): the opened holes stay for the floor (A-05, which ends on the open hole), and the grate about to blow bulges
// across its alert (A-04, paced by the alert, not the sheet's fps) with silt and bubbles rising through its bars. No markers: the floor is the tell.
// GRATE_SCALE: the art is 20 x 16 units, small on a phone; the alert has to read on its own (world art plan A-04). Bubbles are PALETTE.water,
// the pale blue A-05 allows for streaks, so they lift off the dark floor; silt stays in the world's own blue.
const GRATE_BUBBLES = 9, GRATE_SCALE = 1.4;
function drawGrates(ctx, world) {
  const burst = getSheet("world/spawn_grate_burst"), bulge = getSheet("world/spawn_grate_bulge");
  ctx.globalAlpha = 1;
  for (const h of world.holes) {
    if (!(burst && drawSprite(ctx, "world/spawn_grate_burst", frameAt(burst, world.t - h.at), h.x, h.y, { scale: GRATE_SCALE }))) {
      ctx.fillStyle = PALETTE.world.abyss; ctx.strokeStyle = PALETTE.world.sheen; ctx.lineWidth = 1.5;
      ctx.fillRect(h.x - 9, h.y - 9, 18, 18); ctx.strokeRect(h.x - 9, h.y - 9, 18, 18);
    }
  }
  const g = world.grate;
  if (!g) return;
  const k = Math.min(1, g.t / GRATE.alert), jig = Math.sin(world.t * 70) * 1.2 * k;
  ctx.globalAlpha = 0.25 + 0.45 * k; ctx.fillStyle = PALETTE.world.abyss; // the floor around it darkens as the water under it rises
  ctx.save(); ctx.translate(g.x, g.y + 2); ctx.scale(1, 0.7); circle(ctx, 0, 0, 16 + 6 * k); ctx.fill(); ctx.restore();
  ctx.globalAlpha = 1;
  if (!(bulge && drawSprite(ctx, "world/spawn_grate_bulge", Math.min(bulge.frames - 1, Math.floor(k * bulge.frames)), g.x + jig, g.y, { scale: GRATE_SCALE }))) {
    ctx.fillStyle = PALETTE.world.plate; ctx.strokeStyle = PALETTE.world.sheen; ctx.lineWidth = 1;
    ctx.fillRect(g.x - 10 + jig, g.y - 8 - 3 * k, 20, 16); ctx.strokeRect(g.x - 10 + jig, g.y - 8 - 3 * k, 20, 16);
  }
  for (let i = 0; i < GRATE_BUBBLES; i++) { // rising through the bars, faster and thicker as the alert runs out
    const u = (world.t * (1.6 + 2 * k) + i / GRATE_BUBBLES) % 1, x = g.x + ((i * 37) % 21) - 10 + Math.sin(world.t * 6 + i) * 1.5;
    ctx.globalAlpha = (1 - u) * (0.4 + 0.6 * k);
    ctx.fillStyle = i % 3 ? PALETTE.water : PALETTE.world.sheen; // bubbles, and silt in the world's own blue
    circle(ctx, x, g.y - 4 - u * (12 + 18 * k), i % 3 ? 1.1 + 0.6 * k : 1.8); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Breach frame, paced by the pod rather than the sheet's fps so the whole tear shows: the first half of the sheet (intact, dented)
// across the warning, the second half (cracking, torn open) across the flight, then the last frame holds (a frame index, not a time).
export function breachFrame(sheet, pod) {
  const half = Math.floor(sheet.frames / 2), at = (u, n) => Math.min(n - 1, Math.floor(Math.max(0, u) * n));
  if (pod.state === "breaching") return at(pod.warnT / BREACH_WARN, half);
  if (pod.state === "flying") return half + at(pod.arriveT / ARRIVE_SECONDS, sheet.frames - half);
  return sheet.frames - 1;
}

// The hole the pod came through, with a waterfall pouring in while the pod exists. Sprites, else a jagged dark hole and 3 falling sheen strips.
function drawBreach(ctx, pod, t) {
  const sheet = getSheet("hope/breach_" + pod.side);
  const baseSheet = getSheet("hope/breach_top");
  if (pod.state === "breaching") return drawBreachWarning(ctx, pod, t, sheet || baseSheet);
  const { x, y } = pod.from, fall = getSheet("hope/waterfall");
  ctx.globalAlpha = 1;
  if (sheet) {
    drawSprite(ctx, "hope/breach_" + pod.side, breachFrame(sheet, pod), x, y);
  } else if (baseSheet) {
    // Rotate breach_top for left and right walls (C-02)
    ctx.save();
    ctx.translate(x, y);
    if (pod.side === "left") ctx.rotate(Math.PI / 2);
    else if (pod.side === "right") ctx.rotate(-Math.PI / 2);
    else if (pod.side === "bottom") ctx.rotate(Math.PI);
    drawSprite(ctx, "hope/breach_top", breachFrame(baseSheet, pod), 0, 0);
    ctx.restore();
  } else {
    ctx.fillStyle = PALETTE.world.abyss; ctx.strokeStyle = PALETTE.world.edge; ctx.lineWidth = 2;
    ctx.beginPath(); breachPoints(pod.side, pod.from).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  if (fall) {
    ctx.save();
    ctx.translate(x, y);
    if (pod.side === "left") ctx.rotate(-Math.PI / 2);
    else if (pod.side === "right") ctx.rotate(Math.PI / 2);
    else if (pod.side === "bottom") ctx.rotate(Math.PI);
    drawSprite(ctx, "hope/waterfall", frameAt(fall, t), 0, 0);
    ctx.restore();
  } else {
    ctx.fillStyle = PALETTE.world.sheen; ctx.globalAlpha = 0.35;
    const wall = pod.side === "top" ? 0 : pod.side === "left" ? 8 : -8;
    for (let i = 0; i < 3; i++) ctx.fillRect(x + wall + (pod.side === "top" ? (i - 1) * 9 : 0) - 1.5, y + (pod.side === "top" ? 0 : (i - 1) * 9) + ((t * 1.5 + i / 3) % 1) * 30, 3, 8);
    ctx.globalAlpha = 1;
  }
}

// Specials borrow a mutant sheet until their own art lands (placeholder): spitter = runner, eel = lunger, puffer = a larger swarmer. Each wears its own colour as a tint (borrowsSheet); all from PALETTE.mutant (never mint or warm): the eel slate blue, the puffer deep violet, the spitter bone.
const BOSS_BASE = {
  sentinel: "mutants/boss_warden",
  prism_core: "mutants/boss_lens",
  hive_mother: "mutants/boss_amalgam",
  dread_maw: "mutants/boss_dread_maw",
  pyroclast: "mutants/boss_pyroclast",
  vector: "mutants/boss_vector",
  rime_stalker: "mutants/boss_rime_stalker",
}, WARDEN_ANIM = { charge: "brace", bash: "pound", toss: "brace" }, LENS_ANIM = { tell: "sweep", twin: "sweep", cage: "sweep" }; // a Warden or Lens move without its own sheet borrows one
// Seconds since an endless boss entered its current phase: their sim timers count down, so an attack sheet timed on them plays backwards.
const PHASE_START = new WeakMap();
export function phaseAge(e, phase, now) {
  let s = PHASE_START.get(e);
  if (!s || s.phase !== phase) PHASE_START.set(e, (s = { phase, start: now }));
  return Math.max(0, now - s.start);
}
// SPECIAL_SCALE sizes a type on a borrowed sheet; OWN_SCALE once its own art is loaded (Gemini's batch 2, 2026-12-04: 48 px frames, the Brood 64).
const SPECIAL_SCALE = { puffer: 1.3, bloater: 1.7, shieldbearer: 1.15 }, OWN_SCALE = { bloater: 1.3, shieldbearer: 1.2 }, EEL_ANIM = { aim: "windup", beam: "lunge" }, SPIT_TELL = 0.35; // spitter glows this long before a shot

const FLASH_SECONDS = 0.05, SQUASH_SECONDS = 0.1, SQUASH = 0.15;
// whiten: the white hit flash (a tinted silhouette from assets.js with semi-transparent impact highlight).
function whiten(ctx, name, frame, x, y, flip, sx = 1, sy = 1, scale = 1, alpha = 0.55) {
  drawTinted(ctx, name, frame, x, y, { flip, sx, sy, scale, colour: PALETTE.flash, alpha });
}

// The boss body draws about BOSS_BODY units across (3x the diver) whatever its sheet's frame size: 64 px sheets at scale 1 drew
// at the diver's size, inside their own hurtbox. Whole multiples only, so pixels stay square (boss movesets design §6).
export const BOSS_BODY = 96;
export const bossBodyScale = (sheet) => Math.max(1, Math.round(BOSS_BODY / (sheet.frameW * SPRITE_K)));
// Where the boss's feet are, below e.y: sheets anchor at the feet (the Amalgam) or the centre (the Warden), so read it off the sheet.
export const bossFeet = (sheet, scale) => Math.max(0, (sheet.frameH * 0.95 - sheet.anchor[1]) * SPRITE_K * scale);
// How far above e.y the middle of the boss's body is (0 for a centre anchor).
export const bossMid = (sheet, scale) => (sheet.anchor[1] - sheet.frameH / 2) * SPRITE_K * scale;
const bossIdleSheet = (e) => getSheet(`${BOSS_BASE[e.boss?.strainId]}_idle`) || getSheet(`mutants/${sheetBase("boss", getSheet)}_idle`);
// The boss's current layer is a rim in that layer's colour around its silhouette: it lifts the body off the floor and says what it wears now.
// Replaces the orbiting squares (swarm) and tendrils (flesh), which read as noise. BOSS_RIM units, four offsets of the cached silhouette.
const BOSS_RIM = 2;
function drawBossOutline(ctx, e, name, frame, x, y, flip, scale) {
  const colour = LAYER_COLOURS[e.boss.layer] ?? PALETTE.ink;
  for (const [dx, dy] of [[-BOSS_RIM, 0], [BOSS_RIM, 0], [0, -BOSS_RIM], [0, BOSS_RIM]]) drawTinted(ctx, name, frame, x + dx, y + dy, { flip, scale, colour });
}

// Wind-ups and attacks of the specials, under the body: the eel's aim line (dashed while it tracks, solid and flickering once locked), its charge glow and beam,
// the spitter's charge dot toward the player, the puffer's swell ring. All in danger yellow, the attack colour.
function drawSpecialTell(ctx, world, e, def) {
  const p = world.player;
  ctx.save();
  if (def.beam && (e.mode === "aim" || e.mode === "beam")) {
    const B = def.beam, reach = e.beamLen ?? B.length, x1 = e.x + e.bx * reach, y1 = e.y + e.by * reach; // cut at a wall (world.js stepEel)
    ctx.strokeStyle = PALETTE.danger; ctx.lineCap = "round";
    if (e.mode === "aim") {
      const k = 1 - e.modeT / B.windup, locked = e.modeT <= B.lock;
      ctx.globalAlpha = locked ? 0.55 + 0.45 * Math.sin(world.t * 45) : 0.3 + 0.3 * k; ctx.lineWidth = locked ? 3 : 1.5; ctx.setLineDash(locked ? [] : [6, 5]); ctx.lineDashOffset = -world.t * 40;
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.35 + 0.5 * k; ctx.fillStyle = PALETTE.danger; circle(ctx, e.x, e.y, e.radius + 3 + 5 * k); ctx.fill(); // the eel charges up
      if (locked) { // locked target reticle flare
        ctx.strokeStyle = PALETTE.siren; ctx.lineWidth = 2; circle(ctx, x1, y1, 5); ctx.stroke();
      }
    } else {
      // Outer turbulent laser aura
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(world.t * 60); ctx.strokeStyle = PALETTE.siren; ctx.lineWidth = B.width + 8;
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(x1, y1); ctx.stroke();
      // Mid plasma beam
      ctx.globalAlpha = 0.7; ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = B.width + 2;
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(x1, y1); ctx.stroke();
      // Hyper-concentrated core
      ctx.globalAlpha = 1; ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = B.width * 0.4;
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(x1, y1); ctx.stroke();
      // Terminus impact flare
      circle(ctx, x1, y1, B.width * 0.6); ctx.fillStyle = PALETTE.flash; ctx.fill();
    }
  } else if (def.ranged) {
    const d = Math.hypot(p.x - e.x, p.y - e.y) || 1;
    if (d <= def.range * 1.1 && e.fireT < SPIT_TELL) {
      const k = 1 - e.fireT / SPIT_TELL;
      const dirX = (p.x - e.x) / d, dirY = (p.y - e.y) / d;
      const muzzleX = e.x + dirX * (e.radius + 2);
      const muzzleY = e.y + dirY * (e.radius + 2);

      // Aiming laser line directly to player position
      ctx.save();
      ctx.strokeStyle = PALETTE.siren; ctx.lineWidth = 1 + k * 1.5;
      ctx.globalAlpha = 0.35 + 0.55 * k;
      ctx.setLineDash([4, 4]); ctx.lineDashOffset = -world.t * 30;
      ctx.beginPath(); ctx.moveTo(muzzleX, muzzleY); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.restore();

      // Muzzle charge flare and energy spark motes
      ctx.save();
      ctx.fillStyle = PALETTE.danger; ctx.globalAlpha = 0.8 + 0.2 * k;
      ctx.fillRect(muzzleX - (1.5 + k * 2), muzzleY - (1.5 + k * 2), 3 + k * 4, 3 + k * 4);
      ctx.fillStyle = PALETTE.pureWhite;
      ctx.fillRect(muzzleX - 1, muzzleY - 1, 2, 2);

      // Contracting energy sparks
      ctx.fillStyle = PALETTE.loot.rare;
      for (let i = 0; i < 4; i++) {
        const moteAngle = world.t * 8 + (i * Math.PI) / 2;
        const moteDist = (1 - k) * 12 + 2;
        const mx = muzzleX + Math.cos(moteAngle) * moteDist;
        const my = muzzleY + Math.sin(moteAngle) * moteDist;
        ctx.globalAlpha = 0.5 + 0.5 * k;
        ctx.fillRect(mx - 1, my - 1, 2, 2);
      }
      ctx.restore();
    }
  } else if (def.burst && e.burstT < def.burst.windup) {
    const k = 1 - e.burstT / def.burst.windup;
    // 8-directional danger quills/spikes extending outward along projectile paths
    ctx.save();
    ctx.strokeStyle = PALETTE.siren; ctx.lineWidth = 2;
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(world.t * 30);
    const quillInner = e.radius + 2;
    const quillOuter = e.radius + 6 + 10 * k;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const cosA = Math.cos(a), sinA = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(e.x + cosA * quillInner, e.y + sinA * quillInner);
      ctx.lineTo(e.x + cosA * quillOuter, e.y + sinA * quillOuter);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

// Status buildup meters (status.js), as in Elden Ring: shown only on the locked-on enemy (here the auto-aim target) and the
// boss, never on every grunt (Mathew 2026-11-02: clutter). Everyone else shows a status on its body: a poisoned enemy pulses
// green (Diablo IV / Path of Exile tint ailments on the monster), and a trigger rings in its colour (fx.js).
export const showsMeter = (world, e) => !!e.boss || (world.aimId != null && e.id === world.aimId);

// 5x5 pixel icons at the left of each meter bar (playtesters 2026-11-03: which bar is which?): a skull for toxin, a hook for rupture.
export const METER_ICONS = {
  toxin: [".###.", "#####", "#.#.#", "#####", ".#.#."],
  rupture: ["...#.", "...#.", "#..#.", "##.#.", ".###."],
};
const METER_ROW = 7; // a row fits the 5-unit icon plus its outline

// A thin bar under the enemy per status with buildup, in its colour, with its icon; a poisoned enemy's toxin bar stays full
// while the poison runs. Code-drawn so it always matches the real meter.
export function drawMeters(ctx, e) {
  let row = 0;
  for (const kind of STATUS_KINDS) {
    const f = kind === "toxin" && e.status?.toxin ? 1 : meterFrac(e, kind);
    if (!(f > 0)) continue;
    const w = Math.max(14, e.radius * 2), x = e.x - w / 2 + 4, y = e.y + e.radius + 5 + row * METER_ROW;
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(x - 1, y - 1, w + 2, 4);
    ctx.fillStyle = PALETTE.status[kind]; ctx.fillRect(x, y, w * Math.min(1, f), 2);
    const ix = x - 8, iy = y - 2;
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(ix - 1, iy - 1, 7, 7);
    ctx.fillStyle = PALETTE.status[kind];
    METER_ICONS[kind].forEach((line, r) => { for (let c = 0; c < 5; c++) if (line[c] === "#") ctx.fillRect(ix + c, iy + r, 1, 1); });
    row++;
  }
}

// Each boss layer wears the colour of the element that breaks it (the one rule of the boss puzzle, design 2026-11-09 S1):
// the boss bar segments, the specimen rings, the briefing tiles and the break title. Item cards show the same colour as a pip.
export const LAYER_COLOURS = Object.fromEntries(Object.values(LAYERS).map((layer) => [layer, ELEMENT_COLOUR[counterElement(layer)]]));
export const SPECIMEN_RING = 4; // units outside the hurtbox

// Damage over time you can see (Mathew 2026-11-09): every status wears its own shape on top of the body tint, so a burning,
// poisoned or frozen foe reads at a glance and each one can show at once. Burn: three flickering flame tongues off its top.
// Toxin: green bubbles rising off it and a drip below. Slow: four frost shards round it. Code-drawn, ink-outlined, from world.t.
const FLAME = { tongues: 3, rise: 2.2 }, BUBBLES = 3, FROST = 4;
export function drawStatusMarks(ctx, world, e, r) {
  const st = e.status;
  if (!st || e.dead || !(r > 0)) return;
  const t = world.t || 0, seed = ((e.id ?? 0) * 1.7) % 1;
  ctx.save();
  ctx.lineWidth = 1; ctx.strokeStyle = PALETTE.ink; ctx.globalAlpha = 1;
  if (st.burn) {
    const shBurn = getSheet("fx/fx_status_burn");
    if (!(shBurn && drawSprite(ctx, "fx/fx_status_burn", frameAt(shBurn, t + seed), e.x, e.y - r * 0.4, { scale: Math.max(0.7, r / 16) }))) {
      for (let i = 0; i < FLAME.tongues; i++) {
        const x = e.x + (i - 1) * r * 0.5, base = e.y - r * 0.35;
        const h = r * (0.75 + 0.35 * Math.sin(t * 17 + i * 2.1 + seed * 6)) * (i === 1 ? 1.3 : 1), w = r * 0.3;
        const lean = Math.sin(t * 9 + i + seed * 4) * w * 0.5;
        ctx.fillStyle = PALETTE.element.plasma;
        ctx.beginPath(); ctx.moveTo(x - w, base); ctx.quadraticCurveTo(x - w, base - h * 0.6, x + lean, base - h); ctx.quadraticCurveTo(x + w, base - h * 0.6, x + w, base); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = PALETTE.crit;
        ctx.beginPath(); ctx.moveTo(x - w * 0.45, base); ctx.quadraticCurveTo(x - w * 0.4, base - h * 0.4, x + lean * 0.6, base - h * 0.6); ctx.quadraticCurveTo(x + w * 0.4, base - h * 0.4, x + w * 0.45, base); ctx.closePath(); ctx.fill();
      }
    }
  }
  if (st.toxin) {
    ctx.fillStyle = PALETTE.status.toxin;
    for (let i = 0; i < BUBBLES; i++) {
      const ph = (t * 1.1 + i / BUBBLES + seed) % 1, x = e.x + Math.sin(i * 2.4 + seed * 9) * r * 0.6, y = e.y - r * 0.2 - ph * r * 1.6;
      ctx.globalAlpha = 1 - ph * 0.7; circle(ctx, x, y, 1.4 + ph * 1.6); ctx.fill(); ctx.stroke();
    }
    const dp = (t * 1.6 + seed) % 1;
    ctx.globalAlpha = 1 - dp; circle(ctx, e.x + r * 0.3, e.y + r * 0.6 + dp * 6, 1.6); ctx.fill(); ctx.stroke();
  }
  if (st.slow) {
    const shFreeze = getSheet("fx/fx_status_freeze");
    if (!(shFreeze && drawSprite(ctx, "fx/fx_status_freeze", frameAt(shFreeze, t + seed), e.x, e.y, { scale: Math.max(0.7, r / 16) }))) {
      ctx.globalAlpha = 0.95; ctx.fillStyle = PALETTE.element.cryo;
      for (let i = 0; i < FROST; i++) {
        const a = (i / FROST) * Math.PI * 2 + Math.PI / 4 + Math.sin(t * 1.5 + seed) * 0.1, d = r + 2, s = 2.6;
        const x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d;
        ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.6, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.6, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
  }
  if (e.meters?.rupture?.v > 0) {
    const shRup = getSheet("fx/fx_status_rupture");
    if (shRup) {
      const frac = Math.min(1, e.meters.rupture.v / (e.meters.rupture.need || 100));
      if (frac > 0) { // from the first hook in (2026-11-09: barnacle rupture has to read as it builds)
        drawSprite(ctx, "fx/fx_status_rupture", frameAt(shRup, t * 2 + seed), e.x, e.y, { scale: Math.max(0.6, r / 16), alpha: 0.4 + 0.6 * frac });
      }
    }
  }
  ctx.restore();
}

// The shield-bearer's shield (stand-in, fight plan stage 2): a thick arc across its front, shield.arc degrees wide, so where it faces reads
// at a glance. It flashes white for a moment when it stops a dart.
function drawShield(ctx, world, e, def) {
  const a = Math.atan2(e.fy ?? 1, e.fx ?? 0), half = (def.shield.arc / 2) * Math.PI / 180, hit = world.t - (e.blockHitT ?? -Infinity) < 0.12;
  ctx.save(); ctx.lineCap = "round";
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + 6, a - half, a + half); ctx.stroke();
  ctx.strokeStyle = hit ? PALETTE.flash : PALETTE.mutant[3]; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + 6, a - half, a + half); ctx.stroke();
  ctx.restore();
}

// The brood: its own sheets when loaded; else (stand-in, fight plan stage 2) a cluster of the Amalgam's egg sacs that swells as the next
// hatch nears, or a code-drawn cluster in its own colour when the sac sheet is not loaded either.
const BROOD_HATCH = 0.5; // seconds before a hatch in which the sac splits (brood_hatch, 4 frames at 8 fps)
const BROOD_SCALE = 1.3; // bigger than the other mutants (the brief): the room's biggest thing to swim to
function drawBrood(ctx, world, e, def) {
  const k = 1 - Math.max(0, Math.min(1, (e.broodT ?? def.brood.every) / def.brood.every)), swell = 1 + 0.18 * k * k;
  const flash = world.t - (e.hitT ?? -Infinity) < FLASH_SECONDS, sheet = getSheet("boss/amalgam_sac");
  ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = PALETTE.world.abyss; ctx.translate(e.x, e.y + e.radius * 0.7); ctx.scale(1, 0.4); circle(ctx, 0, 0, e.radius + 6); ctx.fill(); ctx.restore();
  if (getSheet("mutants/brood_idle")) { // its own art (Gemini, 2026-12-04): the sac splits in the last moments before a hatch, shudders when hit
    const hitAge = world.t - (e.hitT ?? -Infinity), left = e.broodT ?? def.brood.every;
    const [anim, t] = left < BROOD_HATCH ? ["hatch", BROOD_HATCH - left] : hitAge < 0.3 ? ["flinch", hitAge] : ["idle", world.t + (e.id ?? 0) * 0.37];
    const name = getSheet(`mutants/brood_${anim}`) ? `mutants/brood_${anim}` : "mutants/brood_idle", frame = frameAt(getSheet(name), t), y = e.y + e.radius * 0.8;
    drawSprite(ctx, name, frame, e.x, y, { scale: BROOD_SCALE });
    if (flash) drawTinted(ctx, name, frame, e.x, y, { colour: PALETTE.flash, alpha: 0.5, scale: BROOD_SCALE });
    return;
  }
  for (const [dx, dy, s] of [[-9, 3, 1.1], [9, 3, 1.1], [0, -7, 1.35]]) {
    const x = e.x + dx, y = e.y + dy, frame = sheet ? frameAt(sheet, world.t + dx) : 0;
    if (sheet && drawSprite(ctx, "boss/amalgam_sac", frame, x, y, { scale: s * swell })) { if (flash) drawTinted(ctx, "boss/amalgam_sac", frame, x, y, { colour: PALETTE.flash, scale: s * swell, alpha: 0.55 }); continue; }
    ctx.fillStyle = flash ? PALETTE.flash : def.colour; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.5; circle(ctx, x, y, 8 * s * swell); ctx.fill(); ctx.stroke();
  }
}

export function drawEnemy(ctx, world, e) {
  const def = ENEMY_TYPES[e.type];
  const special = !!(def.beam || def.ranged || def.burst);
  if (def.brood) { drawBrood(ctx, world, e, def); return; }
  if (special) drawSpecialTell(ctx, world, e, def);
  if (def.shield) drawShield(ctx, world, e, def);
  if (e.specimen) { // a specimen wears a boss layer (specimens.js): fallback ring when shield sheet is not loaded
    const shieldSheet = getSheet(`vfx/shield_${e.specimen}`);
    if (!shieldSheet) {
      ctx.save(); ctx.globalAlpha = 0.9; ctx.strokeStyle = LAYER_COLOURS[e.specimen] ?? PALETTE.mutant[5]; ctx.lineWidth = 2;
      circle(ctx, e.x, e.y, e.radius + SPECIMEN_RING); ctx.stroke(); ctx.restore();
    }
  }
  if (e.mode === "lunge") {
    // 2-stage motion trail behind lunger
    ctx.globalAlpha = 0.4; ctx.strokeStyle = PALETTE.mutant[3]; ctx.lineWidth = e.radius * 1.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(e.x - e.lx * 28, e.y - e.ly * 28); ctx.lineTo(e.x, e.y); ctx.stroke();
    ctx.globalAlpha = 0.75; ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = e.radius * 0.7;
    ctx.beginPath(); ctx.moveTo(e.x - e.lx * 14, e.y - e.ly * 14); ctx.lineTo(e.x, e.y); ctx.stroke();
    ctx.lineCap = "butt"; ctx.globalAlpha = 1;
  }
  const a = enemyAnim(e, world);
  const bossBase = e.type === "boss" && BOSS_BASE[e.boss?.strainId]; // each strain's own art once its _idle sheet exists
  const family = sheetBase(e.type, getSheet), borrowed = family !== e.type && borrowsSheet(e.type); // its own art once loaded, else a tinted loan
  const base = bossBase && getSheet(`${bossBase}_idle`) ? bossBase : `mutants/${family}`;
  if (def.beam && EEL_ANIM[a.name]) a.name = EEL_ANIM[a.name];
  if (def.ranged && e.fireT != null && e.fireT < SPIT_TELL) {
    a.name = "attack";
    a.t = SPIT_TELL - e.fireT;
    a.flip = world.player.x < e.x;
  }
  if (def.burst && e.burstT != null && e.burstT < def.burst.windup) {
    a.name = "windup";
    a.t = def.burst.windup - e.burstT;
  }
  const attack = bossPhase(e);
  const endlessMove = e.dread_maw ?? e.pyroclast ?? e.vector ?? e.rime_stalker;
  const moveAge = endlessMove ? phaseAge(e, endlessMove.phase, world.t) : 0;
  if (e.warden && attack) { // brace, charge, stunned, pound; a charge without its own sheet runs on the brace sheet
    a.name = attack.name; a.t = attack.t;
    if (!getSheet(`${base}_${a.name}`) && WARDEN_ANIM[a.name]) a.name = WARDEN_ANIM[a.name];
  } else if (e.lens && attack) {
    a.name = attack.name; a.t = attack.t;
    if (!getSheet(`${base}_${a.name}`) && LENS_ANIM[a.name]) a.name = LENS_ANIM[a.name];
  } else if (e.amalgam && attack) {
    if (attack.name === "burrow") {
      const lockAt = (e.tune?.burrowSink ?? 0.4) + (e.tune?.burrowTrail ?? 1.2);
      const isSurface = attack.t >= lockAt;
      a.name = isSurface ? "surface" : "burrow";
      a.t = isSurface ? attack.t - lockAt : attack.t;
    } else if (getSheet(`${base}_${attack.name}`)) {
      a.name = attack.name; a.t = attack.t;
    }
  } else if (e.dread_maw) {
    if ((e.dread_maw.phase === "snap" || e.dread_maw.phase === "prowl_rush") && getSheet(`${base}_snap`)) {
      a.name = "snap"; a.t = moveAge;
    } else if (e.dread_maw.phase === "gnash" && getSheet(`${base}_gnash`)) {
      a.name = "gnash"; a.t = moveAge;
    } else if (e.dread_maw.phase === "beached" && getSheet(`${base}_beached`)) {
      a.name = "beached"; a.t = moveAge;
    }
  } else if (e.pyroclast) {
    if ((e.pyroclast.phase === "vent" || e.pyroclast.phase === "geyser_erupt") && getSheet(`${base}_vent`)) {
      a.name = "vent"; a.t = moveAge;
    } else if (e.pyroclast.phase === "overheated" && getSheet(`${base}_overheated`)) {
      a.name = "overheated"; a.t = moveAge;
    }
  } else if (e.vector) {
    if ((e.vector.phase === "cast" || e.vector.phase === "grid_active") && getSheet(`${base}_cast`)) {
      a.name = "cast"; a.t = moveAge;
    } else if (e.vector.phase === "reboot" && getSheet(`${base}_reboot`)) {
      a.name = "reboot"; a.t = moveAge;
    }
  } else if (e.rime_stalker) {
    if ((e.rime_stalker.phase === "slash" || e.rime_stalker.phase === "spikes_erupt") && getSheet(`${base}_slash`)) {
      a.name = "slash"; a.t = moveAge;
    } else if (e.rime_stalker.phase === "frozen" && getSheet(`${base}_frozen`)) {
      a.name = "frozen"; a.t = moveAge;
    }
  }
  if (e.type === "boss" && !e.busy && (e.hopT ?? 0) > 0 && (a.name === "move" || a.name === "idle") && getSheet(`${base}_hop`)) { // the strafe's hop (world.js strafeBoss)
    a.name = "hop"; a.t = BOSS_STRAFE.hop - e.hopT;
  }
  if (def.shield && family === e.type) { // its own art: faces where its shield points (e.fx, e.fy), not where it walks; the back view when that is up the screen
    const blockAge = world.t - (e.blockHitT ?? -Infinity);
    if (blockAge < 0.25 && getSheet(`${base}_block`)) { a.name = "block"; a.t = blockAge; }
    else if ((e.fy ?? 1) < 0 && getSheet(`${base}_${a.name}_up`)) a.name += "_up";
    a.flip = (e.fx ?? 0) < 0;
  }
  const phaseP = e.boss?.strainId === "hive_mother" && e.boss.phaseIndex ? `_p${e.boss.phaseIndex}` : "";
  const phaseName = `${base}${phaseP}_${a.name}`, phaseIdle = `${base}${phaseP}_idle`;
  const name = getSheet(phaseName) ? phaseName : getSheet(phaseIdle) ? phaseIdle : getSheet(`${base}_${a.name}`) ? `${base}_${a.name}` : `${base}_idle`, sheet = getSheet(name);
  const age = world.t - (e.hitT ?? -Infinity), flash = age < FLASH_SECONDS;
  const sq = age >= 0 && age < SQUASH_SECONDS ? SQUASH * (1 - age / SQUASH_SECONDS) : 0, sx = 1 + sq, sy = 1 - sq; // squash and stretch after a hit
  const swell = def.burst && e.burstT < def.burst.windup ? 1 + 0.25 * (1 - e.burstT / def.burst.windup) : 1;
  const scale = (e.elite ? CHALLENGE_DEFS.elite.radiusMult : 1) * ((borrowed ? SPECIAL_SCALE : OWN_SCALE)[e.type] ?? 1) * swell * (e.type === "boss" && sheet ? bossBodyScale(sheet) : 1);
  const jitterX = (e.mode === "windup") ? Math.sin(world.t * 80) * 1.5 : 0;
  // Distance-synchronized walk frames to eliminate foot-skating / sliding
  const stridePerFrame = sheet ? Math.max(4, (def.speed || 90) / (sheet.fps || 10)) : 9;
  const moveFrame = (a.walkDist != null && sheet) ? Math.floor(a.walkDist / stridePerFrame) % sheet.frames : (sheet ? frameAt(sheet, a.t) : 0);
  const currentFrame = sheet ? ((a.name === "move") ? moveFrame : frameAt(sheet, a.t)) : 0;
  // Organic vertical gait bobbing: torso dips and rises with footsteps
  const strideCycle = (sheet && sheet.frames > 1) ? ((a.walkDist || 0) / (stridePerFrame * sheet.frames)) % 1 : (a.t * 2.5) % 1;
  const bobY = (a.name === "move") ? -Math.abs(Math.sin(strideCycle * Math.PI * 2)) * 1.4 : 0;
  // Predatory lean into movement heading & attack crouch/lunge
  const isWindup = e.mode === "windup", isAttack = e.mode === "attack";
  const leanAngle = (a.name === "move" && a.dx != null) ? Math.max(-0.06, Math.min(0.06, a.dx * 0.05)) : 0;
  const hasDedicatedSheet = !!sheet;
  const attackScaleX = hasDedicatedSheet ? 1 : (isWindup ? 1.12 : isAttack ? 1.25 : 1);
  const attackScaleY = hasDedicatedSheet ? 1 : (isWindup ? 0.88 : isAttack ? 0.90 : 1);
  ctx.save();
  if (e.amalgam?.under) ctx.globalAlpha *= 0.22; // burrowed: a shape under the floor (its ripple is drawn by drawAmalgam)
  if (e.rime_stalker?.phase === "blink_tell") ctx.globalAlpha *= 0.22; // blinking: a fading shape (its mark is drawn by drawEndlessBosses)
  ctx.translate(e.x + jitterX, e.y + bobY);
  ctx.rotate(leanAngle);
  ctx.scale(sx * attackScaleX, sy * attackScaleY);
  ctx.translate(-e.x - jitterX, -e.y - bobY);
  if (e.boss && !e.boss.dead && sheet) drawBossOutline(ctx, e, name, currentFrame, e.x + jitterX, e.y + bobY, a.flip, scale);
  if (!sheet || !drawSprite(ctx, name, currentFrame, e.x + jitterX, e.y + bobY, { flip: a.flip, scale })) {
    ctx.fillStyle = flash ? PALETTE.flash : def.colour;
    circle(ctx, e.x + jitterX, e.y + bobY, e.radius);
    ctx.fill();
  } else if (flash) {
    const flashAlpha = Math.max(0.12, 0.55 * (1 - age / FLASH_SECONDS));
    whiten(ctx, name, currentFrame, e.x + jitterX, e.y + bobY, a.flip, 1, 1, scale, flashAlpha);
  } else if (e.boss && heldBeat(e)) { // the held beat (boss_moves.js READ.delay): a fast white glint while the swing waits at its peak; wait it out, then dodge
    drawTinted(ctx, name, currentFrame, e.x + jitterX, e.y + bobY, { flip: a.flip, scale, colour: PALETTE.flash, alpha: 0.3 + 0.25 * Math.sin(world.t * 28) });
  } else if (e.status?.gild && world.t < e.status.gild.until) { // Midas Apocalypse: a gold statue, held still (item pass I1)
    drawTinted(ctx, name, currentFrame, e.x + jitterX, e.y + bobY, { flip: a.flip, scale, colour: PALETTE.gild, alpha: 0.7 + 0.1 * Math.sin(world.t * 10) });
  } else if (e.status?.exposed && world.t < e.status.exposed.until) { // Meltdown Core: an exposed foe throbs amber (Mathew 2026-11-22: spread items must read)
    drawTinted(ctx, name, currentFrame, e.x + jitterX, e.y + bobY, { flip: a.flip, scale, colour: PALETTE.exposed, alpha: 0.35 + 0.2 * Math.sin(world.t * 14) });
  } else if (e.status?.toxin) { // poisoned: a slow green pulse on the body itself, no bar (cached silhouette, cheap)
    drawTinted(ctx, name, currentFrame, e.x + jitterX, e.y + bobY, { flip: a.flip, scale, colour: PALETTE.status.toxin, alpha: 0.2 + 0.15 * Math.sin(world.t * 6) });
  } else if (e.status?.burn) { // burning: a fast plasma-orange flicker on the body (item design §4.3 system 2: no extra sprites)
    drawTinted(ctx, name, currentFrame, e.x + jitterX, e.y + bobY, { flip: a.flip, scale, colour: PALETTE.element.plasma, alpha: burnAlpha(world.t, e.id) });
  } else if (e.status?.slow) { // slowed: a steady cryo frost
    drawTinted(ctx, name, currentFrame, e.x + jitterX, e.y + bobY, { flip: a.flip, scale, colour: PALETTE.element.cryo, alpha: SLOW_TINT });
  } else if (borrowed) { // a borrowed sheet wears its own type's colour, so a spitter never reads as a runner
    drawTinted(ctx, name, currentFrame, e.x + jitterX, e.y + bobY, { flip: a.flip, scale, colour: def.colour, alpha: BORROWED_TINT });
  }
  ctx.restore();
  drawStatusMarks(ctx, world, e, e.type === "boss" ? BOSS_BODY * 0.35 : e.radius * scale);
  if (e.specimen) {
    const shieldSheet = getSheet(`vfx/shield_${e.specimen}`);
    if (shieldSheet) {
      const scale = (e.radius + SPECIMEN_RING) / 14;
      const curFrame = frameAt(shieldSheet, world.t + (e.id ?? 0) * 0.25);
      drawSprite(ctx, `vfx/shield_${e.specimen}`, curFrame, e.x + jitterX, e.y + bobY, { scale, alpha: 0.95 });
    }
  }
  if (showsMeter(world, e)) drawMeters(ctx, e);
  if (def.ranged) {
    // Underfoot tactical target reticle: 4 rotating corner brackets
    ctx.save();
    ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.65 + 0.25 * Math.sin(world.t * 6);
    const r = e.radius + 4, ang = world.t * 1.5;
    for (let i = 0; i < 4; i++) {
      const a = ang + (i * Math.PI) / 2;
      const cosA = Math.cos(a), sinA = Math.sin(a);
      const px = e.x + cosA * r, py = e.y + sinA * r;
      ctx.beginPath();
      ctx.moveTo(px - sinA * 3, py + cosA * 3);
      ctx.lineTo(px + sinA * 3, py - cosA * 3);
      ctx.stroke();
    }
    ctx.restore();
  } else if (def.burst) {
    // Pulsing warning marks for burst enemies
    ctx.save();
    ctx.strokeStyle = def.colour; ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(world.t * 5);
    const r = e.radius * swell + 3;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + world.t;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, a - 0.2, a + 0.2);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (e.mode === "windup" && def.lunge) { // the locked lunge path: runway with chevron indicators
    const k = 1 - e.modeT / def.lunge.windup, len = def.lunge.speed * def.lunge.time + def.lunge.cone;
    ctx.save(); ctx.globalAlpha = 0.25 + 0.6 * k; ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 2 + 2 * k; ctx.lineCap = "round";
    ctx.setLineDash([7, 5]); ctx.lineDashOffset = -world.t * 50;
    ctx.beginPath(); ctx.moveTo(e.x + e.lx * e.radius, e.y + e.ly * e.radius); ctx.lineTo(e.x + e.lx * len, e.y + e.ly * len); ctx.stroke(); ctx.restore();
    // Chevron direction indicators along runway
    ctx.save(); ctx.strokeStyle = PALETTE.danger; ctx.globalAlpha = 0.35 + 0.45 * k; ctx.lineWidth = 1.5;
    for (let d = e.radius + 18; d < len - 10; d += 36) {
      const px = e.x + e.lx * d, py = e.y + e.ly * d;
      const nx = -e.ly * 5, ny = e.lx * 5;
      ctx.beginPath(); ctx.moveTo(px - e.lx * 5 + nx, py - e.ly * 5 + ny);
      ctx.lineTo(px, py); ctx.lineTo(px - e.lx * 5 - nx, py - e.ly * 5 - ny); ctx.stroke();
    }
    ctx.restore();
  }
  if (e.mode === "windup") {
    const k = 1 - e.modeT / (def.lunge?.windup ?? MELEE_WINDUP); // a lunger lunge, or a swarmer bite (no lunge def)
    ctx.save();
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(world.t * 40);
    ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 2;
    const wr = e.radius + 4 + 6 * k;
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + world.t * 4;
      const px = e.x + Math.cos(ang) * wr, py = e.y + Math.sin(ang) * wr;
      ctx.strokeRect(px - 1.5, py - 1.5, 3, 3);
    }
    ctx.restore();
  }
  if (e.elite) { // elite danger insignia above head
    const c = world.challenge, windup = c && c.eliteId === e.id && c.t < ELITE_WINDUP;
    ctx.save();
    ctx.globalAlpha = windup ? 0.75 + 0.25 * Math.sin(world.t * 30) : 0.9;
    const col = windup ? PALETTE.danger : PALETTE.mutant[5];
    ctx.fillStyle = col;
    const topY = e.y - e.radius - 8, crown = windup ? "fx/elite_crown_windup" : "fx/elite_crown", cs = getSheet(crown);
    const sprite = cs && drawSprite(ctx, crown, frameAt(cs, world.t), e.x, topY + 3, { scale: 1.5 });
    for (let i = -1; i <= 1 && !sprite; i++) {
      ctx.beginPath();
      ctx.moveTo(e.x + i * 5, topY + (i === 0 ? -4 : 0));
      ctx.lineTo(e.x + i * 5 - 2, topY + 3);
      ctx.lineTo(e.x + i * 5 + 2, topY + 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  if (e.type === "marked") {
    ctx.save();
    const t = world.t || 0;
    const rot = t * 2.2;
    const mr = e.radius + 7;

    // 0. Outward expanding tactical radar pulse
    const pulse = (t * 0.75) % 1.0;
    ctx.globalAlpha = 0.55 * (1 - pulse);
    ctx.strokeStyle = PALETTE.crit;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(e.x, e.y + 4, mr + pulse * 32, 0, Math.PI * 2);
    ctx.stroke();

    // 1. Underfoot glowing solar beacon disc
    ctx.globalAlpha = 0.26 + 0.12 * Math.sin(t * 6);
    ctx.fillStyle = PALETTE.hope.orange;
    circle(ctx, e.x, e.y + 4, mr + 4);
    ctx.fill();

    // 2. Rotating dashed tactical ring
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = PALETTE.hope.peach;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y + 4, mr, rot, rot + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Four sharp inward-pointing target brackets (art hook fx/hunt_reticle replaces them)
    ctx.strokeStyle = PALETTE.crit;
    ctx.lineWidth = 2.0;
    const hr = getSheet("fx/hunt_reticle");
    if (hr) drawSprite(ctx, "fx/hunt_reticle", frameAt(hr, t), e.x, e.y + 4, { scale: ((mr + 6) * 2) / (hr.frameW * SPRITE_K) });
    else for (let i = 0; i < 4; i++) {
      const a = -rot + (i * Math.PI) / 2;
      const px = e.x + Math.cos(a) * (mr + 3), py = e.y + 4 + Math.sin(a) * (mr + 3);
      ctx.beginPath();
      ctx.moveTo(px - Math.sin(a) * 5, py + Math.cos(a) * 5);
      ctx.lineTo(px, py);
      ctx.lineTo(px + Math.cos(a) * 5, py - Math.sin(a) * 5);
      ctx.stroke();
    }

    // 4. Rising aura energy motes around the body
    for (let i = 0; i < 4; i++) {
      const pPhase = ((t * 1.5 + i * 0.25) % 1);
      const pAng = (i * Math.PI / 2) + t * 1.2;
      const pDist = e.radius + 3 + Math.sin(pPhase * Math.PI) * 2;
      const px = e.x + Math.cos(pAng) * pDist;
      const py = e.y - pPhase * 18 + 2;
      ctx.fillStyle = (i % 2 === 0) ? PALETTE.crit : PALETTE.flash;
      ctx.globalAlpha = 0.85 * (1 - pPhase);
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }

    // 5. Overhead floating priority target diamond
    const bob = Math.sin(t * 5) * 2.5;
    const markerY = e.y - e.radius - 12 + bob;
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath();
    ctx.moveTo(e.x, markerY - 5);
    ctx.lineTo(e.x + 4, markerY);
    ctx.lineTo(e.x, markerY + 5);
    ctx.lineTo(e.x - 4, markerY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1;
    ctx.stroke();
    // Specular center dot
    ctx.fillStyle = PALETTE.flash;
    ctx.fillRect(e.x - 1, markerY - 1, 2, 2);
    // Downward targeting needle
    ctx.strokeStyle = PALETTE.danger;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(e.x, markerY + 6);
    ctx.lineTo(e.x, markerY + 9);
    ctx.stroke();

    ctx.restore();
  }
}

// Destructible props: a contact shadow, the sprite standing on its base (anchor at the feet), a white flash for 0.08 s after a hit.
// Hazards (barrel, vat) get a faint pulse in their own colour so they read as dangerous to touch off. Shapes when no sprite is loaded.
// Rooms with shape (fight plan stage 4, code-drawn stand-in): each wall a solid slab of hull plate, a lit lip along its top edge and a dark
// foot under it, so it reads as standing up off the floor. A bulkhead (q.temp) wears the danger colour on its lip.
// With Gemini's wall parts loaded (2026-12-04, assets/world/walls/), a solid wall is drawn from them instead: the top tiled over the rect in
// four variants fixed by position, the dark front face along its bottom edge. The bulkhead (q.temp) is drawn from the door segment instead.
const WALL_LIP = 5;
const WALL_TOPS = ["world/walls/wall_top_01", "world/walls/wall_top_02", "world/walls/wall_top_03", "world/walls/wall_top_04"];
function drawWallArt(ctx, q) {
  const face = getSheet("world/walls/wall_face");
  if (!face || !WALL_TOPS.every(getSheet)) return false;
  const T = 32 * SPRITE_K, fw = face.frameW * SPRITE_K, fh = Math.min(face.frameH * SPRITE_K, q.h / 2), topH = q.h - fh;
  ctx.save();
  ctx.beginPath(); ctx.rect(q.x, q.y, q.w, q.h); ctx.clip();
  for (let y = q.y; y < q.y + topH; y += T) for (let x = q.x; x < q.x + q.w; x += T) {
    const h = (Math.floor(x / T) * 73856093) ^ (Math.floor(y / T) * 19349663); // the same variant on the same spot every frame
    drawSprite(ctx, WALL_TOPS[(h >>> 0) % 4], 0, x, y);
  }
  for (let x = q.x; x < q.x + q.w; x += fw) drawSprite(ctx, "world/walls/wall_face", 0, x, q.y + topH);
  ctx.restore();
  return true;
}
// The bulkhead from Gemini's door segment (2026-12-04), repeated across the rect and scaled to its height. k (0..1) is how far it has slid
// out of the left wall: the segments move with the door's leading edge rather than being uncovered in place.
const DOOR_SLIDE = 0.4; // seconds at the end of the warning in which the door slides shut, so it is all the way across as it turns solid
function drawDoorArt(ctx, q, k = 1) {
  const s = getSheet("world/walls/door_segment");
  if (!s) return false;
  const scale = q.h / (s.frameH * SPRITE_K), sw = s.frameW * SPRITE_K * scale, edge = q.x + q.w * Math.min(1, k);
  ctx.save();
  ctx.fillStyle = PALETTE.ink; ctx.fillRect(q.x - 1.5, q.y - 1.5, edge - q.x + 3, q.h + 3);
  ctx.beginPath(); ctx.rect(q.x, q.y, edge - q.x, q.h); ctx.clip();
  for (let x = edge - Math.ceil(q.w / sw) * sw; x < edge; x += sw) drawSprite(ctx, "world/walls/door_segment", 0, x, q.y, { scale });
  ctx.restore();
  return true;
}
function drawWalls(ctx, world) {
  for (const q of world.walls ?? []) {
    ctx.save();
    ctx.globalAlpha = 0.45; ctx.fillStyle = PALETTE.world.abyss; ctx.fillRect(q.x + 2, q.y + q.h, q.w, 5); ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(q.x - 1.5, q.y - 1.5, q.w + 3, q.h + 3);
    if (q.temp ? drawDoorArt(ctx, q) : drawWallArt(ctx, q)) { ctx.restore(); continue; }
    ctx.fillStyle = PALETTE.world.edge; ctx.fillRect(q.x, q.y, q.w, q.h);
    ctx.fillStyle = q.temp ? PALETTE.danger : PALETTE.world.sheen; ctx.fillRect(q.x, q.y, q.w, Math.min(WALL_LIP, q.h));
    ctx.fillStyle = PALETTE.world.plate;
    for (let x = q.x + 14; x < q.x + q.w - 4; x += 28) ctx.fillRect(x, q.y + WALL_LIP + 2, 2, Math.max(0, q.h - WALL_LIP - 4)); // plate seams
    ctx.restore();
  }
}

// A dead bloater's fuse (world.fuses): the whole burst area in faint danger yellow, and a ring that swells to its edge as the fuse runs out.
function drawFuses(ctx, world) {
  const B = ENEMY_TYPES.bloater.bloat;
  for (const f of world.fuses ?? []) {
    const k = 1 - Math.max(0, f.t) / B.fuse;
    ctx.save();
    ctx.fillStyle = PALETTE.danger; ctx.globalAlpha = 0.12 + 0.1 * k; circle(ctx, f.x, f.y, B.radius); ctx.fill();
    ctx.strokeStyle = PALETTE.danger; ctx.globalAlpha = 0.9; ctx.lineWidth = 2; circle(ctx, f.x, f.y, B.radius); ctx.stroke();
    ctx.restore();
    const sw = getSheet("mutants/bloater_windup"); // its own death swell once the art is loaded: the sac bulges frame by frame, the last frame the burst
    if (sw) { drawSprite(ctx, "mutants/bloater_windup", Math.min(sw.frames - 1, Math.floor(k * sw.frames)), f.x, f.y + 6, { scale: OWN_SCALE.bloater }); continue; }
    ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = ENEMY_TYPES.bloater.colour; circle(ctx, f.x, f.y, 10 + (B.radius - 10) * k); ctx.fill();
    ctx.restore();
  }
}

function drawProps(ctx, world) {
  for (const q of world.props ?? []) {
    const def = PROP_DEFS[q.type], fy = q.y + q.r * 0.8, flash = world.t - q.hitT < 0.08;
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = PALETTE.world.abyss; ctx.translate(q.x, fy); ctx.scale(1, 0.4); circle(ctx, 0, 0, q.r + 2); ctx.fill(); ctx.restore();
    if (def.blast || def.puddle) {
      ctx.globalAlpha = 0.18 + 0.12 * Math.sin(world.t * 4 + q.id); ctx.fillStyle = def.colour; circle(ctx, q.x, q.y, q.r + 4); ctx.fill(); ctx.globalAlpha = 1;
    }
    const pSheet = getSheet(def.sprite);
    if (pSheet && drawSprite(ctx, def.sprite, pSheet.frames > 1 ? frameAt(pSheet, world.t) : 0, q.x, fy, { scale: def.scale })) { if (flash) drawTinted(ctx, def.sprite, pSheet.frames > 1 ? frameAt(pSheet, world.t) : 0, q.x, fy, { colour: PALETTE.flash, scale: def.scale }); continue; }
    ctx.fillStyle = flash ? PALETTE.flash : def.colour; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.5;
    ctx.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); ctx.strokeRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2);
  }
}

// The goal tracker under the HP bar: ring, goal (small), progress and the reward icon. The event card is drawn during the cue (drawCueCard).
// The end stamps (green DONE + reward icon, grey MISSED) show for END_STAMP_SECONDS at 30% height. Visual only; the stamps read world.hud.
function drawChallengeHud(ctx, world) {
  const h = challengeHudText(world), c = world.challenge;
  ctx.textBaseline = "top"; ctx.font = font(11);
  if (h && world.state !== "cue") { // one centred line under the row: the ring and the progress (the floor card named the goal and the reward)
    ctx.textAlign = "left";
    const w = ctx.measureText(h.progressText).width, x0 = Math.round((HUD_W - 20 - w) / 2), cy = HUD_ROW_H + 8;
    ctx.strokeStyle = PALETTE.shade; ctx.lineWidth = 3; circle(ctx, x0 + 7, cy, 7); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.arc(x0 + 7, cy, 7, -Math.PI / 2, -Math.PI / 2 + h.ring * Math.PI * 2); ctx.stroke();
    eventIcon(ctx, c.station ? "station" : c.type, x0 + 7, cy, 12);
    outlined(ctx, h.progressText, x0 + 20, cy - 6, TEXT, 11);
  }
  const hud = world.hud, since = hud ? world.t - hud.since : Infinity;
  if (c && hud && since >= 0 && since < END_STAMP_SECONDS && (hud.kind === "won" || hud.kind === "failed")) {
    const won = hud.kind === "won", k = since / END_STAMP_SECONDS, s = 0.6 + 0.4 * Math.min(1, k * 3);
    ctx.save();
    ctx.translate(HUD_W / 2, HUD_H * 0.3); ctx.scale(s, s);
    ctx.globalAlpha = 1 - k * k; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(40);
    outlined(ctx, won ? "DONE" : "MISSED", 0, 0, won ? PALETTE.done : PALETTE.missed, 40);
    if (won && REWARD_LABEL[c.reward]) {
      rewardGlyph(ctx, c.reward, 0, 40, 24, GOLD);
      ctx.font = font(18); outlined(ctx, REWARD_LABEL[c.reward], 0, 68, GOLD, 18);
    }
    ctx.restore();
  }
}

// The event's icon (art hook ui/event_<type>), centred on (x, y), s units across; nothing when the sheet isn't loaded.
function eventIcon(ctx, type, x, y, s) {
  const sh = getSheet(`ui/event_${type}`);
  if (sh) drawSprite(ctx, `ui/event_${type}`, 0, x, y, { scale: s / (sh.frameW * SPRITE_K) });
}

// 1 -> 0 over the floor (tier time); null on the boss floor, which has no clock.
export function countdownFrac(world) {
  if (!world.endless && world.tier >= FINAL_TIER) return null;
  return Math.min(1, Math.max(0, 1 - world.tierT / TIER_SECONDS));
}

// The big and small line of a cue card, or null. The count derives from the cue's own clock (world.t is frozen during a cue).
export function cueText(world) {
  const cue = world.cue;
  if (world.state !== "cue" || !cue) return null;
  if (cue.kind === "clear") return { big: "DEPTH CLEAR", small: "" };
  if (cue.kind !== "floor") return null;
  const big = world.tier >= FINAL_TIER ? "BOSS" : `DEPTH ${world.tier}`;
  const third = Math.min(2, Math.max(0, Math.floor(((cue.total - cue.left) / cue.total) * 3)));
  const spec = world.challenges?.[world.tier - 1]?.[0]; // the floor's event names the floor (design 2026-11-09 S4)
  return { big, small: String(3 - third), ...(spec && CHALLENGE_DEFS[spec.type] ? { event: eventText(spec).label, eventType: spec.station ? "station" : spec.type } : {}),
    ...(world.door && world.door !== "quiet" ? { door: DOORS[world.door].name } : {}), // the section door taken in (ROADMAP 3.1)
    ...(world.dashLockTier === world.tier ? { lock: "NO DASH" } : {}) }; // a contaminated dose's cost (ROADMAP 3.2)
}

// A stamp that scales in over its first third and fades out; age/life in seconds.
function stamp(ctx, text, y, size, age, life) {
  const k = age / life, s = 0.6 + 0.4 * Math.min(1, k * 3);
  ctx.save();
  ctx.translate(HUD_W / 2, y); ctx.scale(s, s);
  ctx.globalAlpha = 1 - k * k; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(size);
  outlined(ctx, text, 0, 0, PALETTE.crit, size);
  ctx.restore();
}

// Floor card: screen dimmed to ~60% black, big comic text and the 3-2-1 count; the boss floor adds the boss portrait (the reveal).
// Event card: ~40% dim, the goal in big comic text, the reward icon with "REWARD" under it. Animated from the cue's own clock.
function drawEventCard(ctx, world, view) {
  const cue = world.cue, c = world.challenge, h = challengeHudText(world);
  if (!h || !c) return;
  const k = (cue.total - cue.left) / cue.total, s = 0.6 + 0.4 * Math.min(1, k * 4);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.4; ctx.fillStyle = PALETTE.ink; ctx.fillRect(0, 0, view.cw, view.ch);
  ctx.restore();
  ctx.save();
  ctx.translate(HUD_W / 2, HUD_H * 0.38); ctx.scale(s, s);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  eventIcon(ctx, c.station ? "station" : c.type, 0, -50, 48);
  ctx.font = font(30); outlined(ctx, h.goal, 0, 0, PALETTE.crit, 30);
  if (REWARD_LABEL[h.reward]) {
    rewardGlyph(ctx, h.reward, 0, 58, 36, GOLD);
    ctx.font = font(22); outlined(ctx, REWARD_LABEL[h.reward], 0, 94, GOLD, 22);
  }
  ctx.font = font(14); outlined(ctx, "REWARD", 0, 118, TEXT, 14);
  ctx.restore();
}

const CUE_PORTRAIT_Y = 0.23; // fraction of HUD_H: the sprite stands on this line, between the HP row and the FLOOR title
const CUE_PORTRAIT_W = 96; // the portrait's width in HUD units, whatever the size of its sheet: BOSS_BODY, the size it fights at

const DESCENT_SECTORS = [
  null,
  { name: "HABITATION RING", depth: "-420m", status: "STATUS: EVACUATED · HULL SEALED", col: PALETTE.hero.main },
  { name: "SPECIMEN NURSERY A", depth: "-890m", status: "RESTRICTED ACCESS · CONTAINMENT ACTIVE", col: PALETTE.hero.main },
  { name: "SPECIMEN NURSERY B", depth: "-1,450m", status: "WARNING: BIOHAZARD CONTAINMENT BREACH", col: PALETTE.hope.orange },
  { name: "REACTOR SUMP", depth: "-2,100m", status: "CRITICAL: REACTOR LEAK · RADIATION SPIKE", col: PALETTE.crit },
  { name: "THE TRENCH BREACH", depth: "-3,200m", status: "DANGER: HULL LOST · ENTERING ABYSS", col: PALETTE.siren },
];

function drawCueCard(ctx, world, view) {
  if (world.state === "cue" && world.cue && world.cue.kind === "event") { drawEventCard(ctx, world, view); return; }
  const cue = world.cue, text = cueText(world);
  if (!text) return;
  if (cue.kind === "clear") {
    const age = cue.total - cue.left;
    const k = Math.min(1, Math.max(0, age / cue.total));
    const shDescent = getSheet("world/descent_section");
    const sec = DESCENT_SECTORS[world.tier] || DESCENT_SECTORS[1];
    if (shDescent) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.6; ctx.fillStyle = PALETTE.ink; ctx.fillRect(0, 0, view.cw, view.ch);
      ctx.restore();
      
      ctx.save();
      const cardW = 168, cardH = 216;
      const cardX = (HUD_W - cardW) / 2, cardY = Math.round(HUD_H * 0.35);
      
      // Depth vibration & station pressure shudder on deeper tiers
      const rumble = world.tier >= 3 ? Math.sin(world.t * 38) * ((world.tier - 2) * 0.75) : 0;
      
      // 1. Destination Sector Header: the sector on one line, its depth under it, each shrunk to the card's width
      ctx.save();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const fitPx = (text, px) => { ctx.font = font(px); while (px > 8 && ctx.measureText(text).width > cardW + 8) ctx.font = font(--px); return px; };
      const head = `DESCENDING: ${sec.name}`, headPx = fitPx(head, 13);
      outlined(ctx, head, HUD_W / 2, cardY - 30, PALETTE.loot.rare, headPx);
      outlined(ctx, sec.depth, HUD_W / 2, cardY - 14, sec.col, fitPx(sec.depth, 13));
      ctx.restore();

      // 2. Heavy Industrial Monitor Frame
      ctx.fillStyle = PALETTE.world.abyss;
      ctx.fillRect(cardX - 4 + rumble, cardY - 4, cardW + 8, cardH + 8);
      ctx.strokeStyle = PALETTE.world.edge;
      ctx.lineWidth = 2;
      ctx.strokeRect(cardX - 4 + rumble, cardY - 4, cardW + 8, cardH + 8);

      // Corner rivets
      ctx.fillStyle = PALETTE.diorama.steel;
      ctx.fillRect(cardX - 3 + rumble, cardY - 3, 3, 3);
      ctx.fillRect(cardX + cardW + rumble, cardY - 3, 3, 3);
      ctx.fillRect(cardX - 3 + rumble, cardY + cardH, 3, 3);
      ctx.fillRect(cardX + cardW + rumble, cardY + cardH, 3, 3);

      ctx.save();
      ctx.beginPath();
      ctx.rect(cardX + rumble, cardY, cardW, cardH);
      ctx.clip();
      
      // 3. Scroll diorama strip smoothly from depth tier to tier + 1
      const fromY = (world.tier - 1) * 120 + 60;
      const toY = Math.min(660, world.tier * 120 + 60);
      const smoothK = k * k * (3 - 2 * k);
      const scrollY = fromY + (toY - fromY) * smoothK;
      drawSprite(ctx, "world/descent_section", 0, cardX + cardW / 2 + rumble, cardY + cardH / 2 + (360 - scrollY));

      // 4. Industrial Diving Capsule / Rig descending in central shaft
      const cx = cardX + cardW / 2 + rumble, cy = cardY + cardH / 2;
      
      // Steel suspension cable leading up
      ctx.strokeStyle = PALETTE.diorama.steel;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cardY);
      ctx.lineTo(cx, cy - 14);
      ctx.stroke();

      // Downward conical floodlight beam
      const flicker = (world.tier >= 4 && Math.sin(world.t * 22) > 0.82) ? 0.2 : 1;
      const beamA = 0.22 * flicker;
      const beamGrad = ctx.createLinearGradient(cx, cy + 14, cx, cy + 70);
      beamGrad.addColorStop(0, PALETTE.hero.main + Math.round(beamA * 255).toString(16).padStart(2, "0"));
      beamGrad.addColorStop(1, PALETTE.hero.main + "00");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + 14);
      ctx.lineTo(cx + 4, cy + 14);
      ctx.lineTo(cx + 26, cy + 68);
      ctx.lineTo(cx - 26, cy + 68);
      ctx.closePath();
      ctx.fill();

      // Welded cage frame & interior diver
      ctx.fillStyle = PALETTE.diorama.cage;
      ctx.fillRect(cx - 10, cy - 12, 20, 24);
      ctx.strokeStyle = PALETTE.world.edge;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 10, cy - 12, 20, 24);
      
      // Glowing diver visor
      ctx.fillStyle = PALETTE.hero.main;
      ctx.fillRect(cx - 5, cy - 4, 10, 5);
      ctx.fillStyle = PALETTE.flash;
      ctx.fillRect(cx - 2, cy - 3, 2, 2);

      // Capsule base plate & floodlight
      ctx.fillStyle = PALETTE.diorama.base;
      ctx.fillRect(cx - 11, cy + 12, 22, 3);
      ctx.fillStyle = flicker < 0.5 ? PALETTE.done : PALETTE.flash;
      ctx.fillRect(cx - 4, cy + 13, 8, 2);

      // Faint aeration bubbles around capsule
      for (let b = 0; b < 3; b++) {
        const bt = (world.t * 2.5 + b * 0.33) % 1;
        const bx = cx - 8 + b * 8 + Math.sin(world.t * 4 + b) * 2;
        const by = cy + 10 - bt * 36;
        ctx.fillStyle = PALETTE.water + "73";
        ctx.fillRect(bx, by, 1.5, 1.5);
      }

      // 5. Vertical Depth Gauge Track on right side of card
      const gaugeX = cardX + cardW - 7 + rumble;
      ctx.strokeStyle = PALETTE.world.plate;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gaugeX, cardY + 10);
      ctx.lineTo(gaugeX, cardY + cardH - 10);
      ctx.stroke();

      for (let pi = 1; pi <= 6; pi++) {
        const py = cardY + 14 + Math.round((pi - 1) * (cardH - 28) / 5);
        ctx.fillStyle = (pi <= world.tier + 1) ? PALETTE.hero.main : PALETTE.world.edge;
        ctx.fillRect(gaugeX - 3, py - 2, 6, 4);
      }
      const curPipY = cardY + 14 + Math.round(((world.tier - 1) + smoothK) * (cardH - 28) / 5);
      ctx.fillStyle = PALETTE.hope.orange;
      ctx.beginPath();
      ctx.moveTo(gaugeX - 6, curPipY);
      ctx.lineTo(gaugeX - 1, curPipY - 3);
      ctx.lineTo(gaugeX - 1, curPipY + 3);
      ctx.closePath();
      ctx.fill();

      // 6. Subtle CCTV scanline pass
      ctx.fillStyle = PALETTE.diorama.scan;
      for (let sy = cardY; sy < cardY + cardH; sy += 3) {
        ctx.fillRect(cardX + rumble, sy, cardW, 1);
      }

      ctx.restore(); // end clip

      // 7. Status Telemetry Footer Bar below card
      ctx.fillStyle = PALETTE.world.abyss;
      ctx.fillRect(cardX - 4 + rumble, cardY + cardH + 8, cardW + 8, 22);
      ctx.strokeStyle = PALETTE.world.base;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cardX - 4 + rumble, cardY + cardH + 8, cardW + 8, 22);

      const statusA = (world.tier >= 3 && Math.sin(world.t * 8) > 0) ? 0.6 : 1.0;
      ctx.save();
      let statusPx = 11; ctx.font = font(statusPx);
      while (statusPx > 7 && ctx.measureText(sec.status).width > cardW) ctx.font = font(--statusPx); // the longest status fits inside the footer bar
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.globalAlpha = statusA;
      outlined(ctx, sec.status, cardX + cardW / 2 + rumble, cardY + cardH + 19, sec.col, statusPx);
      ctx.restore();

      ctx.restore(); // end card
    }
    stamp(ctx, text.big, HUD_H * 0.17, 34, age, cue.total);
    return;
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.6; ctx.fillStyle = PALETTE.ink; ctx.fillRect(0, 0, view.cw, view.ch);
  ctx.restore();
  const boss = world.tier >= FINAL_TIER, name = `${BOSS_BASE[bossStrain(world)]}_idle`; // the day's boss, not always the Amalgam
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = font(48); outlined(ctx, text.big, HUD_W / 2, HUD_H * 0.3, PALETTE.crit, 48);
  if (!boss) { ctx.font = font(64); outlined(ctx, text.small, HUD_W / 2, HUD_H * 0.42, PALETTE.crit, 64); }
  if (!boss && text.door) { ctx.font = font(20); outlined(ctx, text.door, HUD_W / 2, HUD_H * 0.3 + 38, TEXT, 20); } // FLOODED / VENTS, under DEPTH n
  if (!boss && text.lock) { ctx.font = font(20); outlined(ctx, text.lock, HUD_W / 2, HUD_H * 0.3 + (text.door ? 62 : 38), PALETTE.crit, 20); }
  if (!boss && text.event) { // this floor's event, under the count: the floor is themed from its first second
    eventIcon(ctx, text.eventType, HUD_W / 2, HUD_H * 0.6, 28); // below the diver, who stands at screen centre
    ctx.font = font(18); outlined(ctx, `THIS DEPTH: ${text.event}`, HUD_W / 2, HUD_H * 0.6 + 26, GOLD, 18);
  }
  // Floors 1-5 show no portrait (the briefing keeps the boss secret). The boss floor reveals it in full,
  // above the title (its feet at CUE_PORTRAIT_Y) so it never covers the diver at screen centre.
  const sheet = boss && getSheet(name);
  if (sheet) { // every boss as wide (64 px sheets at 4x, 160 px at 1.6x), the bottom of its frame on the line whatever its anchor
    const scale = CUE_PORTRAIT_W / (sheet.frameW * SPRITE_K);
    drawSprite(ctx, name, 0, HUD_W / 2, HUD_H * CUE_PORTRAIT_Y - (sheet.frameH - sheet.anchor[1]) * SPRITE_K * scale, { scale });
  }
  ctx.restore();
}

// The red edge pulse: the surge's slow ~1 Hz pulse (alpha 0.25) and the last heart's beat (BEAT_HZ), sharing one vignette at the larger of the two, capped at 0.3.
function drawEdgePulse(ctx, world, view) {
  const surge = !world.endless && world.state !== "cue" && phaseAt(world.tier, world.tierT) === "surge";
  const surgeA = surge ? 0.25 * (0.5 + 0.5 * Math.sin(world.tierT * Math.PI * 2)) : 0;
  const heartA = world.player.hp === 1 ? EDGE_ALPHA_MAX * Math.max(0, Math.sin(world.t * Math.PI * 2 * BEAT_HZ)) : 0;
  const total = Math.min(EDGE_ALPHA_MAX, Math.max(surgeA, heartA));
  if (!(total > 0)) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = PALETTE.siren;
  [24, 16, 8].forEach((w) => { // stacked edge strips fake a soft vignette; the three alphas sum to `total` at the very edge
    ctx.globalAlpha = total / 3;
    const sw = w * view.hud.scale;
    ctx.fillRect(0, 0, sw, view.ch); ctx.fillRect(view.cw - sw, 0, sw, view.ch);
    ctx.fillRect(0, 0, view.cw, sw); ctx.fillRect(0, view.ch - sw, view.cw, sw);
  });
  ctx.restore();
}

// The surge's "HOLD ON!" stamp plus slow red edge pulse.
function drawRhythm(ctx, world, view) {
  const frac = countdownFrac(world);
  if (frac === null) return;
  const surge = !world.endless && phaseAt(world.tier, world.tierT) === "surge";
  if (surge && world.state !== "cue") {
    const into = world.tierT - BUILD_END;
    if (into < SURGE_STAMP_SECONDS) stamp(ctx, "HOLD ON!", HUD_H * 0.35, 48, into, SURGE_STAMP_SECONDS);
  }
  if (world.endless && world.t - world.tierStartT < TIER_STAMP_SECONDS && world.t >= world.tierStartT) {
    stamp(ctx, `DEPTH ${depthOf(world.tier)}`, HUD_H * 0.35, 48, world.t - world.tierStartT, TIER_STAMP_SECONDS);
  }
}

// The Amalgam's tentacles (src/tentacles.js). "floor": the warning ring where it will rise (art hook boss/tell_cracked_ring),
// then the real hit lane while aiming, dashed while it still tracks the diver and solid once locked. The lane stays
// code-drawn so it always matches the hit exactly. "body": the tentacle erupting (boss/amalgam_tentacle_erupt, played once)
// and swaying (boss/tentacle), both anchored at its base; then the slam: the line it covers, code-drawn, with the slam
// sprite (vfx/tentacle_slam, drawn upward from its base, so rotated onto the line) at the base, fading as it retracts.
const TENTACLE_SHEET = "boss/tentacle", ERUPT_SHEET = "boss/amalgam_tentacle_erupt", SLAM_SHEET = "vfx/tentacle_slam", RING_SHEET = "boss/tell_cracked_ring";
// The Amalgam's moves other than its tentacle lines (tentacles.js), in danger yellow where they hurt and its own purple where
// it is body. Placeholders until Gemini's art (ART-HOOKS: boss/amalgam_*).
function drawAmalgam(ctx, world, layer) {
  const e = (world.enemies ?? []).find((q) => q.type === "boss" && q.amalgam && !q.dead), b = world.bloom;
  if (!e && !b) return;
  ctx.save();
  ctx.strokeStyle = PALETTE.danger; ctx.fillStyle = PALETTE.danger;
  if (b && layer === "floor") { // the bloom: a dashed band along every wall, then a wall of stalks that stays
    const m = AMALGAM.bloomInset, k = Math.min(1, b.t / AMALGAM.bloomTell);
    if (!b.up) {
      ctx.globalAlpha = 0.12 + 0.2 * k; ctx.fillRect(0, 0, ARENA.w, m); ctx.fillRect(0, ARENA.h - m, ARENA.w, m); ctx.fillRect(0, m, m, ARENA.h - 2 * m); ctx.fillRect(ARENA.w - m, m, m, ARENA.h - 2 * m);
      ctx.setLineDash([6, 5]); ctx.globalAlpha = 0.5 + 0.4 * k; ctx.lineWidth = 2; ctx.strokeRect(m, m, ARENA.w - 2 * m, ARENA.h - 2 * m); ctx.setLineDash([]);
    } else {
      const r = bloomRect(world);
      ctx.fillStyle = PALETTE.mutant[1]; ctx.globalAlpha = 0.85;
      ctx.fillRect(0, 0, ARENA.w, r.y0); ctx.fillRect(0, r.y1, ARENA.w, ARENA.h - r.y1); ctx.fillRect(0, r.y0, r.x0, r.y1 - r.y0); ctx.fillRect(r.x1, r.y0, ARENA.w - r.x1, r.y1 - r.y0);
      const wallSheet = getSheet("boss/amalgam_bloom_wall");
      if (wallSheet) {
        const frame = frameAt(wallSheet, world.t);
        ctx.globalAlpha = 1;
        for (let x = 0; x < ARENA.w; x += 48) {
          drawSprite(ctx, "boss/amalgam_bloom_wall", frame, x + 24, r.y0);
          ctx.save(); ctx.translate(x + 24, r.y1); ctx.scale(1, -1); drawSprite(ctx, "boss/amalgam_bloom_wall", frame, 0, 0); ctx.restore();
        }
        for (let y = r.y0; y < r.y1; y += 48) {
          ctx.save(); ctx.translate(r.x0, y + 24); ctx.rotate(-Math.PI / 2); drawSprite(ctx, "boss/amalgam_bloom_wall", frame, 0, 0); ctx.restore();
          ctx.save(); ctx.translate(r.x1, y + 24); ctx.rotate(Math.PI / 2); drawSprite(ctx, "boss/amalgam_bloom_wall", frame, 0, 0); ctx.restore();
        }
      } else {
        ctx.strokeStyle = PALETTE.mutant[5]; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.globalAlpha = 1;
        for (let x = 12; x < ARENA.w; x += 24) for (const [y0, dir] of [[r.y0, -1], [r.y1, 1]]) { const sway = Math.sin(world.t * 3 + x) * 4; ctx.beginPath(); ctx.moveTo(x, y0 - dir * 2); ctx.lineTo(x + sway, y0 + dir * (r.y0 - 10)); ctx.stroke(); }
        for (let y = r.y0 + 12; y < r.y1; y += 24) for (const [x0, dir] of [[r.x0, -1], [r.x1, 1]]) { const sway = Math.sin(world.t * 3 + y) * 4; ctx.beginPath(); ctx.moveTo(x0 - dir * 2, y); ctx.lineTo(x0 + dir * (r.x0 - 10), y + sway); ctx.stroke(); }
      }
    }
  }
  const a = e?.amalgam, K = e ? amalgamTune(e) : AMALGAM; // the day's mutation reaches the drawn shapes too
  if (a && layer === "floor") {
    ctx.strokeStyle = PALETTE.danger; ctx.fillStyle = PALETTE.danger;
    if (a.phase === "sacs") { // where each sac lands, then the sac on a hop from the boss
      const k = Math.min(1, a.t / K.sacFlight);
      const burstSheet = getSheet("boss/amalgam_sac_burst");
      for (const sp of a.spots) {
        // High-contrast biological hazard reticle on floor
        ctx.save();
        ctx.strokeStyle = PALETTE.danger; ctx.fillStyle = PALETTE.danger;
        ctx.globalAlpha = 0.22 + 0.12 * Math.sin(world.t * 20);
        circle(ctx, sp.x, sp.y, K.sacLanding); ctx.fill();
        ctx.setLineDash([5, 4]); ctx.globalAlpha = 0.85; ctx.lineWidth = 2.5;
        circle(ctx, sp.x, sp.y, K.sacLanding + 12 * (1 - k)); ctx.stroke();
        ctx.setLineDash([]);
        // Rotating hazard marks
        ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 1.8; ctx.globalAlpha = 0.75;
        for (let i = 0; i < 4; i++) {
          const ta = world.t * 3 + (i * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(sp.x + Math.cos(ta) * (K.sacLanding - 4), sp.y + Math.sin(ta) * (K.sacLanding - 4));
          ctx.lineTo(sp.x + Math.cos(ta) * (K.sacLanding + 6), sp.y + Math.sin(ta) * (K.sacLanding + 6));
          ctx.stroke();
        }
        ctx.restore();
        // Flying egg sac with drop shadow
        const x = e.x + (sp.x - e.x) * k, y = e.y + (sp.y - e.y) * k - Math.sin(k * Math.PI) * 55;
        const groundY = e.y + (sp.y - e.y) * k;
        ctx.save();
        ctx.fillStyle = PALETTE.world.abyss; ctx.globalAlpha = 0.35 + 0.35 * k;
        ctx.beginPath(); ctx.ellipse(x, groundY, 7 * k + 2, 4 * k + 1, 0, 0, Math.PI * 2); ctx.fill();
        if (k >= 0.92 && burstSheet) {
          drawSprite(ctx, "boss/amalgam_sac_burst", frameAt(burstSheet, a.t - 0.92 * K.sacFlight), sp.x, sp.y); // played once from the landing
        } else {
          const sacSheet = getSheet("boss/amalgam_sac");
          if (sacSheet) {
            drawSprite(ctx, "boss/amalgam_sac", frameAt(sacSheet, world.t), x, y);
          } else {
            ctx.globalAlpha = 1; ctx.fillStyle = PROP_DEFS.sac.colour; circle(ctx, x, y, 7); ctx.fill();
          }
        }
        ctx.restore();
      }
    } else if (a.phase === "gulp") { // the reach of the bite, dashed through the inhale, a flash as it closes
      const reach = e.radius + K.gulpReach, bit = a.t >= K.gulpPull;
      ctx.globalAlpha = bit ? 0.6 * (1 - (a.t - K.gulpPull) / K.gulpRecover) : 0.16 + 0.2 * (a.t / K.gulpPull);
      circle(ctx, e.x, e.y, reach); ctx.fill();
      ctx.setLineDash(bit ? [] : [6, 4]); ctx.globalAlpha = bit ? 0.95 : 0.85; ctx.lineWidth = bit ? 3.5 : 2.5; circle(ctx, e.x, e.y, reach); ctx.stroke(); ctx.setLineDash([]);
      if (!bit) { // the inhale: vortex rings and converging suction streaks
        ctx.save();
        ctx.strokeStyle = PALETTE.water; ctx.globalAlpha = 0.55; ctx.lineWidth = 2.5;
        const spin = world.t * 4;
        for (let i = 0; i < 6; i++) {
          const ang = spin + (i * Math.PI) / 3;
          const r0 = reach * (0.4 + 0.6 * ((world.t * 2 + i / 6) % 1));
          ctx.beginPath(); ctx.arc(e.x, e.y, r0, ang, ang + 0.8); ctx.stroke();
        }
        ctx.strokeStyle = PALETTE.flash; ctx.globalAlpha = 0.7; ctx.lineWidth = 1.8;
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4 + world.t * 1.5, f = (world.t * 2.5 + i / 8) % 1, r0 = reach + 60 * (1 - f);
          ctx.beginPath(); ctx.moveTo(e.x + Math.cos(ang) * r0, e.y + Math.sin(ang) * r0); ctx.lineTo(e.x + Math.cos(ang) * (r0 - 16), e.y + Math.sin(ang) * (r0 - 16)); ctx.stroke();
        }
        ctx.restore();
      } else { // biting snap impact: jaw snap shockwave
        const snapSheet = getSheet("boss/fx_abyssal_snap");
        if (snapSheet) {
          ctx.save(); ctx.globalAlpha = 0.95;
          drawSprite(ctx, "boss/fx_abyssal_snap", frameAt(snapSheet, a.t - K.gulpPull), e.x, e.y, { scale: 1.4 });
          ctx.restore();
        }
      }
    } else if (a.phase === "sweep") { // the half-disc it will sweep, then the arm crossing it
      const from = a.facing - Math.PI / 2, k = (a.t - K.sweepTell) / K.sweepTime;
      const tellFrac = Math.max(0, Math.min(1, a.t / K.sweepTell));
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, K.sweepLen, from, from + Math.PI); ctx.closePath();
      ctx.globalAlpha = k < 0 ? 0.22 + 0.16 * tellFrac + 0.08 * Math.sin(world.t * 30) : 0.15; ctx.fill();
      ctx.setLineDash(k < 0 ? [8, 6] : []); ctx.globalAlpha = 0.95; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
      if (k < 0) {
        ctx.setLineDash([5, 5]); ctx.lineWidth = 2; ctx.globalAlpha = 0.5;
        for (const dist of [K.sweepLen * 0.33, K.sweepLen * 0.66]) {
          ctx.beginPath(); ctx.arc(e.x, e.y, dist, from, from + Math.PI); ctx.stroke();
        }
        ctx.setLineDash([]);
        // Animated directional danger chevrons along the perimeter arc pointing in sweep rotation direction
        ctx.save();
        ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.85;
        for (let ai = 0.25; ai < Math.PI - 0.2; ai += 0.5) {
          const ang = from + ai;
          const ax = e.x + Math.cos(ang) * (K.sweepLen - 12), ay = e.y + Math.sin(ang) * (K.sweepLen - 12);
          const tang = ang + Math.PI / 2;
          ctx.beginPath();
          ctx.moveTo(ax - Math.cos(tang) * 7 - Math.cos(ang) * 4, ay - Math.sin(tang) * 7 - Math.sin(ang) * 4);
          ctx.lineTo(ax + Math.cos(tang) * 7, ay + Math.sin(tang) * 7);
          ctx.lineTo(ax - Math.cos(tang) * 7 + Math.cos(ang) * 4, ay - Math.sin(tang) * 7 + Math.sin(ang) * 4);
          ctx.stroke();
        }
        // White-hot cavitation strike line along starting sweep angle
        ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 3.5; ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(from) * K.sweepLen, e.y + Math.sin(from) * K.sweepLen); ctx.stroke();
        ctx.restore();
      }
      const arm = from + Math.max(0, Math.min(1, k)) * Math.PI; // the arm: where it starts during the tell, then turning
      const sweepArmSheet = getSheet("boss/amalgam_sweep_arm");
      if (sweepArmSheet && k >= 0) {
        const wakeFrom = Math.max(from, arm - 0.75);
        if (arm > wakeFrom) {
          ctx.beginPath(); ctx.arc(e.x, e.y, K.sweepLen * 0.85, wakeFrom, arm);
          ctx.strokeStyle = PALETTE.water; ctx.lineWidth = 14; ctx.globalAlpha = 0.55; ctx.stroke();
          ctx.beginPath(); ctx.arc(e.x, e.y, K.sweepLen * 0.95, wakeFrom, arm);
          ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 3.5; ctx.globalAlpha = 0.9; ctx.stroke();
        }
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(arm + Math.PI / 2);
        drawSprite(ctx, "boss/amalgam_sweep_arm", frameAt(sweepArmSheet, a.t), 0, 0);
        ctx.restore();
      } else {
        ctx.strokeStyle = k < 0 ? PALETTE.danger : PALETTE.mutant[0]; ctx.globalAlpha = 1; ctx.lineWidth = k < 0 ? 3 : K.sweepWidth; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(arm) * K.sweepLen, e.y + Math.sin(arm) * K.sweepLen); ctx.stroke();
      }
    } else if (a.phase === "burrow") { // the ripple trailing the diver, then the ring it will erupt in
      const lockAt = K.burrowSink + K.burrowTrail;
      ctx.save();
      ctx.strokeStyle = PALETTE.mutant[5]; ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i++) {
        const f = (world.t * 1.8 + i / 4) % 1;
        ctx.globalAlpha = 0.75 * (1 - f); circle(ctx, e.x, e.y, 8 + 36 * f); ctx.stroke();
      }
      ctx.restore();
      if (a.t >= lockAt && !a.hit) {
        const k = (a.t - lockAt) / K.burrowLock;
        ctx.save();
        ctx.strokeStyle = PALETTE.danger; ctx.fillStyle = PALETTE.danger;
        ctx.globalAlpha = 0.25 + 0.18 * k + 0.08 * Math.sin(world.t * 30); circle(ctx, e.x, e.y, K.burrowR); ctx.fill();
        ctx.setLineDash([6, 4]); ctx.globalAlpha = 0.95; ctx.lineWidth = 3; circle(ctx, e.x, e.y, K.burrowR); ctx.stroke();
        ctx.setLineDash([]);
        // Inward contracting countdown detonation ring
        ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.9;
        circle(ctx, e.x, e.y, K.burrowR * (1 - k * 0.8)); ctx.stroke();
        // Radial caution spokes
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI) / 3 + world.t * 2;
          ctx.beginPath(); ctx.moveTo(e.x + Math.cos(ang) * (K.burrowR - 8), e.y + Math.sin(ang) * (K.burrowR - 8));
          ctx.lineTo(e.x + Math.cos(ang) * (K.burrowR + 10), e.y + Math.sin(ang) * (K.burrowR + 10)); ctx.stroke();
        }
        ctx.restore();
      }
    }
  }
  ctx.restore();
}

export function drawTentacles(ctx, world, layer) {
  drawAmalgam(ctx, world, layer);
  for (const t of world.tentacles ?? []) {
    if (t.phase === "wait" || t.phase === "gone") continue;
    const ex = t.x + t.dx * TENTACLE.length, ey = t.y + t.dy * TENTACLE.length;
    ctx.save();
    if (layer === "floor") {
      ctx.strokeStyle = PALETTE.danger; ctx.fillStyle = PALETTE.danger;
      if (t.phase === "warn") {
        const k = Math.min(1, t.t / TENTACLE.warn), ring = getSheet(RING_SHEET);
        ctx.globalAlpha = 0.6 + 0.4 * k;
        if (!ring || !drawSprite(ctx, RING_SHEET, frameAt(ring, t.t), t.x, t.y)) {
          ctx.lineWidth = 2.5; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.arc(t.x, t.y, 8 + 12 * k, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        }
        // Seismic warning ripples radiating outward
        ctx.save();
        ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.5 * (1 - k);
        ctx.beginPath(); ctx.arc(t.x, t.y, 14 + 28 * k, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else if (t.phase === "aim") { // the full hit width, so the warning shows exactly what will be hit
        const hw = TENTACLE.width / 2, nx = -t.dy * hw, ny = t.dx * hw;
        const d = Math.hypot(ex - t.x, ey - t.y) || 1, ux = (ex - t.x) / d, uy = (ey - t.y) / d;
        ctx.beginPath(); ctx.moveTo(t.x + nx, t.y + ny); ctx.lineTo(ex + nx, ey + ny); ctx.lineTo(ex - nx, ey - ny); ctx.lineTo(t.x - nx, t.y - ny); ctx.closePath();
        ctx.globalAlpha = t.locked ? 0.42 + 0.12 * Math.sin(world.t * 35) : 0.22 + 0.08 * Math.sin(world.t * 15); ctx.fill();
        ctx.setLineDash(t.locked ? [] : [6, 4]); ctx.globalAlpha = t.locked ? 0.95 : 0.7; ctx.lineWidth = t.locked ? 3 : 2; ctx.stroke(); ctx.setLineDash([]);
        // Centerline and animated directional attack chevrons pointing from base to tip
        ctx.save();
        ctx.strokeStyle = t.locked ? PALETTE.flash : PALETTE.danger;
        ctx.lineWidth = t.locked ? 2.5 : 1.5; ctx.globalAlpha = t.locked ? 0.95 : 0.7;
        ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(ex, ey); ctx.stroke();
        const march = (world.t * 80) % 24;
        for (let s = 14 + march; s < d - 12; s += 24) {
          const cx = t.x + ux * s, cy = t.y + uy * s;
          ctx.beginPath();
          ctx.moveTo(cx - ux * 6 + nx * 0.5, cy - uy * 6 + ny * 0.5);
          ctx.lineTo(cx + ux * 6, cy + uy * 6);
          ctx.lineTo(cx - ux * 6 - nx * 0.5, cy - uy * 6 - ny * 0.5);
          ctx.stroke();
        }
        // White-hot impact target cap at tip when locked
        if (t.locked) {
          ctx.fillStyle = PALETTE.flash; ctx.globalAlpha = 0.85;
          ctx.beginPath(); ctx.arc(ex, ey, hw * 0.85, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    } else if (t.phase === "aim") {
      const since = t.t - TENTACLE.warn, erupt = getSheet(ERUPT_SHEET), eruptLen = erupt ? erupt.frames / erupt.fps : 0;
      const sheet = getSheet(TENTACLE_SHEET);
      if (erupt && since < eruptLen) drawSprite(ctx, ERUPT_SHEET, Math.floor(since * erupt.fps), t.x, t.y);
      else if (!sheet || !drawSprite(ctx, TENTACLE_SHEET, frameAt(sheet, world.t), t.x, t.y)) {
        ctx.strokeStyle = PALETTE.mutant[0]; ctx.lineWidth = 7; ctx.lineCap = "round"; // placeholder: a stalk with a knob
        ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(t.x, t.y - 22); ctx.stroke();
        ctx.fillStyle = PALETTE.mutant[5]; ctx.beginPath(); ctx.arc(t.x, t.y - 22, 5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (t.phase === "slam" || t.phase === "recover") {
      const fade = t.phase === "slam" ? 1 : 1 - (t.t - TENTACLE.warn - TENTACLE.aim - TENTACLE.slam) / TENTACLE.recover;
      const sheet = getSheet(SLAM_SHEET);
      ctx.globalAlpha = Math.max(0, fade);
      ctx.strokeStyle = PALETTE.mutant[0]; ctx.lineWidth = 10; ctx.lineCap = "round"; // the tentacle lying along its line
      ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(ex, ey); ctx.stroke();
      if (t.phase === "slam") {
        // High-energy white flash cavitation line down the slam axis
        ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(ex, ey); ctx.stroke();
        // Colossal water spray / fluid splash wake bursting laterally on impact
        ctx.save();
        ctx.strokeStyle = PALETTE.water; ctx.lineWidth = 14; ctx.globalAlpha = 0.65;
        ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(ex, ey); ctx.stroke();
        // Shockwave impact ring at slam tip
        ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 3; ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.arc(ex, ey, 22, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (sheet) { // played once from the start of the slam, then held on its last frame
        const since = t.t - TENTACLE.warn - TENTACLE.aim;
        ctx.translate(t.x, t.y); ctx.rotate(Math.atan2(t.dy, t.dx) + Math.PI / 2);
        drawSprite(ctx, SLAM_SHEET, Math.min(sheet.frames - 1, Math.floor(since * sheet.fps)), 0, 0);
      }
    }
    ctx.restore();
  }
}

// The Warden's telegraphs (design §12.3), all code-drawn in danger yellow so they read like every other attack. Placeholders:
//   floor: the brace lane, as wide as the boss and as long as the charge (dashed while it tracks, solid once locked); the pound's
//          windup ring closing in, then the shockwave ring, both leaving the safe gap open
//          and a streak behind the charging boss
//   body:  three circles orbiting its head while stunned (the opening)
// The Lens's attacks (design §12.3). "floor": during the tell, the whole 90° the beam will cover (faint danger-yellow wedge
// out to its full length) and a dashed line at its start; during the sweep, the part still to come stays faintly marked.
// "body": the beam itself, prismatic (art hook boss/fx_prismatic_beam, tiled along it; else layered code lines), and the
// glow before a crystal fan (shards are drawn with the other enemy shots, boss/lens_crystal_shard).
const BEAM_SHEET = "boss/fx_prismatic_beam";
export function drawLens(ctx, world, layer) {
  const e = world.enemies.find((q) => q.type === "boss" && q.lens && !q.dead);
  if (!e) return;
  const l = e.lens, crystals = (world.props ?? []).filter((q) => q.type === "crystal"), K = lensTune(e);
  // A live beam along each segment: a nanite glow, a cryo core and a white heart (or tiles of boss/fx_prismatic_beam).
  const beams = (segs) => {
    const sheet = getSheet(BEAM_SHEET);
    for (const sg of segs) {
      const len = Math.hypot(sg.x2 - sg.x1, sg.y2 - sg.y1);
      ctx.save(); ctx.translate(sg.x1, sg.y1); ctx.rotate(Math.atan2(sg.y2 - sg.y1, sg.x2 - sg.x1));
      if (sheet) { const step = sheet.frameW * SPRITE_K; for (let d = step / 2; d < len; d += step) drawSprite(ctx, BEAM_SHEET, frameAt(sheet, world.t), d, 0); }
      else {
        ctx.lineCap = "round";
        for (const [a, c, w] of [[0.4, PALETTE.element.nanites, K.width + 2], [0.75, PALETTE.element.cryo, K.width * 0.6], [0.95, PALETTE.flash, 3]]) {
          ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
        }
      }
      ctx.restore();
    }
  };
  const dashed = (segs) => { ctx.strokeStyle = PALETTE.danger; ctx.globalAlpha = 0.85; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); for (const sg of segs) { ctx.beginPath(); ctx.moveTo(sg.x1, sg.y1); ctx.lineTo(sg.x2, sg.y2); ctx.stroke(); } ctx.setLineDash([]); };
  ctx.save();
  if (layer === "floor") for (const c of crystals) { // each crystal's facet: where a beam that enters it will leave
    ctx.strokeStyle = PALETTE.flash; ctx.globalAlpha = 0.7; ctx.lineWidth = 2;
    const tx = c.x + Math.cos(c.aim) * (c.r + 10), ty = c.y + Math.sin(c.aim) * (c.r + 10);
    ctx.beginPath(); ctx.moveTo(c.x + Math.cos(c.aim) * c.r, c.y + Math.sin(c.aim) * c.r); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx - Math.cos(c.aim - 0.5) * 5, ty - Math.sin(c.aim - 0.5) * 5); ctx.moveTo(tx, ty); ctx.lineTo(tx - Math.cos(c.aim + 0.5) * 5, ty - Math.sin(c.aim + 0.5) * 5); ctx.stroke();
  }
  if (layer === "floor" && (l.phase === "tell" || l.phase === "sweep")) {
    const k = l.phase === "sweep" ? Math.min(1, l.t / K.sweep) : 0, at = l.from + (l.to - l.from) * k;
    const lo = Math.min(at, l.to), hi = Math.max(at, l.to);
    ctx.fillStyle = PALETTE.danger; ctx.globalAlpha = l.phase === "tell" ? 0.22 + 0.12 * Math.sin(world.t * 25) : 0.12;
    for (const off of l.twin ? [0, Math.PI] : [0]) {
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, K.length, lo + off, hi + off); ctx.closePath(); ctx.fill();
      // Outer arc sweep border
      ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(e.x, e.y, K.length, lo + off, hi + off); ctx.stroke();
      // Animated sweep rotation chevrons along perimeter
      const sweepDir = Math.sign(l.to - l.from) || 1;
      const step = 0.35;
      for (let a = lo + off + 0.15; a < hi + off - 0.1; a += step) {
        const ax = e.x + Math.cos(a) * (K.length - 12), ay = e.y + Math.sin(a) * (K.length - 12);
        const tang = a + (sweepDir > 0 ? Math.PI / 2 : -Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(ax - Math.cos(tang) * 6 - Math.cos(a) * 4, ay - Math.sin(tang) * 6 - Math.sin(a) * 4);
        ctx.lineTo(ax + Math.cos(tang) * 6, ay + Math.sin(tang) * 6);
        ctx.lineTo(ax - Math.cos(tang) * 6 + Math.cos(a) * 4, ay - Math.sin(tang) * 6 + Math.sin(a) * 4);
        ctx.stroke();
      }
    }
    if (l.phase === "tell" && l.paths) dashed(l.paths.flat()); // the start of the sweep, bends and all
  } else if (layer === "floor" && l.phase === "cage" && l.t <= K.cageTell && l.paths) dashed(l.paths.flat());
  else if (layer === "floor" && l.phase === "overload") { // the charge: light gathering across the arena, the crystals' shadows safe
    const k = Math.min(1, l.t / K.overloadTell), flash = l.t >= K.overloadTell;
    ctx.fillStyle = PALETTE.flash; ctx.globalAlpha = flash ? 0.85 * (1 - (l.t - K.overloadTell) / K.overloadFlash) : 0.08 + 0.25 * k;
    ctx.fillRect(0, 0, ARENA.w, ARENA.h);
    for (const c of crystals) { // the shadow: the crystal's silhouette cast away from the Lens, 400 units long
      const a = Math.atan2(c.y - e.y, c.x - e.x), d = Math.hypot(c.x - e.x, c.y - e.y) || 1, half = Math.asin(Math.min(1, c.r / d)), far = d + 400;
      ctx.save();
      ctx.fillStyle = PALETTE.world.abyss; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a + Math.PI / 2) * c.r, c.y + Math.sin(a + Math.PI / 2) * c.r);
      ctx.lineTo(e.x + Math.cos(a + half) * far, e.y + Math.sin(a + half) * far); ctx.lineTo(e.x + Math.cos(a - half) * far, e.y + Math.sin(a - half) * far);
      ctx.lineTo(c.x + Math.cos(a - Math.PI / 2) * c.r, c.y + Math.sin(a - Math.PI / 2) * c.r); ctx.closePath(); ctx.fill();
      // Safe zone highlight: green protective aura and border in shadow
      ctx.strokeStyle = PALETTE.pod.main; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.9;
      ctx.stroke();
      ctx.fillStyle = PALETTE.pod.main; ctx.globalAlpha = 0.12 + 0.08 * Math.sin(world.t * 15);
      ctx.fill();
      ctx.restore();
    }
  } else if (layer === "body" && l.phase === "sweep" && l.paths) beams(l.paths.flat());
  else if (layer === "body" && l.phase === "cage" && l.t > K.cageTell && l.paths) beams(l.paths.flat());
  else if (layer === "body" && ((l.phase === "fan" && l.t < K.fanTell) || (l.phase === "spiral" && l.t < K.spiralTell))) { // targeting sightlines and vortex
    const tell = l.phase === "fan" ? K.fanTell : K.spiralTell, k = l.t / tell;
    ctx.strokeStyle = PALETTE.danger; ctx.globalAlpha = 0.4 + 0.5 * k; ctx.lineWidth = 2.5;
    circle(ctx, e.x, e.y, e.radius + 14 * (1 - k) + 2); ctx.stroke();
    // A sightline for each shard, aimed as lens.js will fire them (leading a swimming diver)
    if (l.phase === "fan") {
      ctx.save();
      ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.globalAlpha = 0.75 * k;
      const layerI = Math.min(2, e.boss?.phaseIndex ?? 0), n = lensFan(layerI);
      const pa = aimShot(world, e.x, e.y, K.shardSpeed * BOSS_SHOT.speed[layerI], layerI);
      for (let i = 0; i < n; i++) {
        const off = K.fanSpread * (i / (n - 1) - 0.5);
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(pa + off) * 140, e.y + Math.sin(pa + off) * 140); ctx.stroke();
      }
      ctx.restore();
    }
    if (l.phase === "spiral") {
      ctx.save();
      ctx.strokeStyle = PALETTE.element.cryo; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.globalAlpha = 0.8;
      for (let i = 0; i < K.spiralArms; i++) {
        const a = l.spin + (i * Math.PI * 2) / K.spiralArms;
        ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * e.radius, e.y + Math.sin(a) * e.radius);
        ctx.lineTo(e.x + Math.cos(a) * (e.radius + 60), e.y + Math.sin(a) * (e.radius + 60)); ctx.stroke();
      }
      ctx.restore();
    }
  } else if (layer === "body" && l.phase === "overload") {
    const os = getSheet("boss/fx_lens_overload");
    if (os) {
      const k = Math.min(1, l.t / (K.overloadTell + K.overloadFlash));
      const frameIdx = Math.min(os.frames - 1, Math.floor(k * os.frames));
      drawSprite(ctx, "boss/fx_lens_overload", frameIdx, e.x, e.y);
    }
  } else if (layer === "body" && l.phase === "dizzy") { // spun out: three circles round its top, like the stunned Warden
    ctx.fillStyle = PALETTE.flash; ctx.globalAlpha = 0.9;
    for (let i = 0; i < 3; i++) { const a = world.t * 4 + (i * Math.PI * 2) / 3; circle(ctx, e.x + Math.cos(a) * e.radius * 0.7, e.y - e.radius - 6 + Math.sin(a) * 4, 4); ctx.fill(); }
  }
  ctx.restore();
}

const POUND_SHEET = "boss/fx_warden_ground_pound";
export function drawWarden(ctx, world, layer) {
  const e = world.enemies.find((q) => q.type === "boss" && q.warden && !q.dead);
  if (!e) return;
  const w = e.warden, r = e.radius, K = wardenTune(e);
  ctx.save();
  ctx.strokeStyle = PALETTE.danger; ctx.fillStyle = PALETTE.danger;
  // A lane as wide as the Warden from (x1, y1) to (x2, y2): dashed while it tracks, solid once locked.
  const lane = (x1, y1, x2, y2, locked) => {
    const d = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (-(y2 - y1) / d) * r, ny = ((x2 - x1) / d) * r;
    const ux = (x2 - x1) / d, uy = (y2 - y1) / d;
    ctx.beginPath(); ctx.moveTo(x1 + nx, y1 + ny); ctx.lineTo(x2 + nx, y2 + ny); ctx.lineTo(x2 - nx, y2 - ny); ctx.lineTo(x1 - nx, y1 - ny); ctx.closePath();
    ctx.globalAlpha = locked ? 0.38 + 0.1 * Math.sin(world.t * 35) : 0.18; ctx.fill();
    ctx.setLineDash(locked ? [] : [6, 5]); ctx.globalAlpha = locked ? 0.95 : 0.7; ctx.lineWidth = locked ? 3 : 2.5; ctx.stroke(); ctx.setLineDash([]);
    // Animated directional chevron arrows along the center of the runway
    ctx.save();
    ctx.strokeStyle = locked ? PALETTE.flash : PALETTE.danger;
    ctx.lineWidth = locked ? 2.5 : 1.5; ctx.globalAlpha = locked ? 0.95 : 0.65;
    const march = (world.t * 90) % 32;
    for (let step = 16 + march; step < d - 16; step += 32) {
      const cx = x1 + ux * step, cy = y1 + uy * step;
      ctx.beginPath();
      ctx.moveTo(cx - ux * 7 + nx * 0.6, cy - uy * 7 + ny * 0.6);
      ctx.lineTo(cx + ux * 7, cy + uy * 7);
      ctx.lineTo(cx - ux * 7 - nx * 0.6, cy - uy * 7 - ny * 0.6);
      ctx.stroke();
    }
    // Terminal strike impact bracket at lane end (x2, y2)
    if (locked) {
      ctx.fillStyle = PALETTE.danger; ctx.globalAlpha = 0.4;
      ctx.fillRect(x2 - 12, y2 - 12, 24, 24);
      ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.95;
      ctx.strokeRect(x2 - 12, y2 - 12, 24, 24);
    }
    ctx.restore();
  };
  if (layer === "floor" && w.phase === "brace" && w.ex != null) {
    lane(e.x, e.y, w.ex, w.ey, w.locked);
    if (w.kind === "ricochet") lane(w.ex, w.ey, w.bx, w.by, w.locked); // the bounce shows from the start: no surprise lanes
  } else if (layer === "floor" && w.phase === "charge" && w.kind === "ricochet" && !w.bounced) {
    lane(w.ex, w.ey, w.bx, w.by, true);
  } else if (layer === "floor" && w.phase === "bash") { // the swipe's cone: radiant energy fins during windup, a flash and sprite as it lands
    const a = Math.atan2(w.dy, w.dx), half = K.bashArc / 2, reach = r + K.bashReach;
    const k = Math.min(1, w.t / K.bashWindup), struck = w.t >= K.bashWindup;
    ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, reach, a - half, a + half); ctx.closePath();
    ctx.globalAlpha = struck ? 0.55 * (1 - (w.t - K.bashWindup) / K.bashRecover) : 0.18 + 0.28 * k; ctx.fill();
    ctx.setLineDash(struck ? [] : [6, 4]); ctx.globalAlpha = struck ? 0.4 : 0.65 + 0.35 * k; ctx.lineWidth = struck ? 3.5 : 2.5; ctx.stroke(); ctx.setLineDash([]);
    // Radiant outward energy pulse arc during windup
    if (!struck) {
      ctx.save();
      ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 2; ctx.globalAlpha = 0.75;
      const pulseR = reach * (0.3 + 0.7 * k);
      ctx.beginPath(); ctx.arc(e.x, e.y, pulseR, a - half * 0.8, a + half * 0.8); ctx.stroke();
      ctx.restore();
    }
    if (struck) {
      const bashSheet = getSheet("boss/fx_warden_shield_bash");
      if (bashSheet) {
        const since = w.t - K.bashWindup;
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a + Math.PI / 2);
        drawSprite(ctx, "boss/fx_warden_shield_bash", Math.min(bashSheet.frames - 1, Math.floor(since * bashSheet.fps)), 0, 0);
        ctx.restore();
      }
    }
  } else if (layer === "floor" && w.phase === "toss") { // where each plate lands: target reticle closing in, then the plate falling onto it
    const k = Math.min(1, w.t / (K.tossWindup + K.tossFlight)), fly = Math.max(0, (w.t - K.tossWindup) / K.tossFlight);
    for (const sp of w.spots) {
      ctx.save();
      ctx.setLineDash([5, 4]); ctx.globalAlpha = 0.5 + 0.45 * k; ctx.lineWidth = 2.5;
      circle(ctx, sp.x, sp.y, K.plateLanding + 12 * (1 - k)); ctx.stroke(); ctx.setLineDash([]);
      // Magnetic target crosshairs
      ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(sp.x - 8, sp.y); ctx.lineTo(sp.x + 8, sp.y);
      ctx.moveTo(sp.x, sp.y - 8); ctx.lineTo(sp.x, sp.y + 8);
      ctx.stroke();
      ctx.restore();
      if (fly > 0) { // plate in flight (art hook boss/warden_plate): boss to spot on a hop
        const x = e.x + (sp.x - e.x) * fly, y = e.y + (sp.y - e.y) * fly - Math.sin(fly * Math.PI) * 45;
        if (!drawSprite(ctx, "boss/warden_plate", 0, x, y, { scale: PROP_DEFS.plate.scale })) {
          ctx.globalAlpha = 1; ctx.fillStyle = PROP_DEFS.plate.colour; ctx.fillRect(x - 6, y - 6, 12, 12); ctx.fillStyle = PALETTE.danger;
        }
      }
    }
  } else if (layer === "floor" && w.phase === "pound") {
    const half = K.gapArc / 2, from = w.gapAngle + half, to = w.gapAngle - half + Math.PI * 2; // the arc that hurts: all but the gap
    if (w.t < K.poundWindup) { // windup: a dashed ring closing in on the boss
      const k = w.t / K.poundWindup;
      ctx.setLineDash([5, 4]); ctx.globalAlpha = 0.5 + 0.5 * k; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(e.x, e.y, r + 6 + 40 * (1 - k), from, to); ctx.stroke(); ctx.setLineDash([]);
      // Safe gap wedge indicated in bright green (PALETTE.pod.main) so the safe opening is unmistakable
      ctx.save();
      ctx.fillStyle = PALETTE.pod.main; ctx.globalAlpha = 0.14 + 0.08 * Math.sin(world.t * 15);
      ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, r + 6 + 40 * (1 - k), w.gapAngle - half, w.gapAngle + half); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = PALETTE.pod.main; ctx.globalAlpha = 0.85; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(e.x, e.y, r + 6 + 40 * (1 - k), w.gapAngle - half, w.gapAngle + half); ctx.stroke();
      ctx.restore();
    } else { // the shockwave: a band growing to ringMax, fading on the way out
      const k = Math.min(1, (w.t - K.poundWindup) / K.ringTime);
      ctx.globalAlpha = 0.9 * (1 - k * 0.6); ctx.lineWidth = K.ringBand;
      ctx.beginPath(); ctx.arc(e.x, e.y, Math.max(1, k * K.ringMax), from, to); ctx.stroke();
      // Secondary shockwave rim
      ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 3; ctx.globalAlpha = 0.85 * (1 - k);
      ctx.beginPath(); ctx.arc(e.x, e.y, Math.max(1, k * K.ringMax * 0.85), from, to); ctx.stroke();
      const impact = getSheet(POUND_SHEET); // the slam itself under the boss, played once as the ring leaves
      if (impact) { ctx.globalAlpha = 1; drawSprite(ctx, POUND_SHEET, Math.min(impact.frames - 1, Math.floor(k * K.ringTime * impact.fps)), e.x, e.y); }
    }
  } else if (layer === "floor" && w.phase === "charge") { // under the boss, thruster jet flame spray and skid burn marks
    ctx.save();
    ctx.strokeStyle = PALETTE.siren; ctx.lineCap = "round"; ctx.globalAlpha = 0.55; ctx.lineWidth = r * 1.6;
    ctx.beginPath(); ctx.moveTo(e.x - w.dx * 70, e.y - w.dy * 70); ctx.lineTo(e.x, e.y); ctx.stroke();
    ctx.strokeStyle = PALETTE.flash; ctx.globalAlpha = 0.85; ctx.lineWidth = r * 0.6;
    ctx.beginPath(); ctx.moveTo(e.x - w.dx * 40, e.y - w.dy * 40); ctx.lineTo(e.x, e.y); ctx.stroke();
    ctx.restore();
  } else if (layer === "body" && w.phase === "stunned") { // three circles over its head: the opening (longer after a plate)
    ctx.fillStyle = PALETTE.flash; ctx.globalAlpha = 0.9;
    for (let i = 0; i < 3; i++) { const a = world.t * 4 + (i * Math.PI * 2) / 3; circle(ctx, e.x + Math.cos(a) * r * 0.7, e.y - r - 6 + Math.sin(a) * 4, 4); ctx.fill(); }
  }
  ctx.restore();
}

// The four endless-cycle bosses (endless_boss_attacks.js): each hit shape on the floor in danger yellow (the Rime Stalker's
// in frost), drawn from the boss's own tuned constants so the day's mutation shows too. Placeholders until Gemini's art
// (ART-HOOKS: boss/fx_* and the M7 rows). An opening (beached, overheated, reboot, frozen) shows three circles over its head.
const OPENINGS = new Set(["beached", "overheated", "reboot", "frozen"]);
export function drawEndlessBosses(ctx, world, layer) {
  const e = world.enemies.find((q) => q.type === "boss" && q.boss && !q.dead);
  if (!e) return;
  const strain = e.boss.strainId, st = e[strain];
  if (!st || !ENDLESS_MOVES[strain]) return;
  const r = e.radius, K = endlessTune(e), p = world.player;
  const cone = (x, y, angle, arc, reach, alpha, dashed) => {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, reach, angle - arc / 2, angle + arc / 2); ctx.closePath();
    ctx.globalAlpha = alpha * 0.4; ctx.fill();
    ctx.setLineDash(dashed ? [6, 5] : []); ctx.globalAlpha = alpha; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
  };
  const spots = (list, rad, col, tell) => {
    for (const g of list ?? []) {
      ctx.fillStyle = col; ctx.globalAlpha = tell ? 0.3 + 0.2 * Math.sin(world.t * 20) : 0.6;
      circle(ctx, g.x, g.y, rad); ctx.fill();
      ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 1.5; circle(ctx, g.x, g.y, rad); ctx.stroke();
    }
  };
  ctx.save();
  ctx.strokeStyle = PALETTE.danger; ctx.fillStyle = PALETTE.danger;
  if (layer === "body" && OPENINGS.has(st.phase)) { // the punish window, like the stunned Warden
    ctx.fillStyle = PALETTE.flash; ctx.globalAlpha = 0.9;
    for (let i = 0; i < 3; i++) { const a = world.t * 4 + (i * Math.PI * 2) / 3; circle(ctx, e.x + Math.cos(a) * r * 0.7, e.y - r - 6 + Math.sin(a) * 4, 4); ctx.fill(); }
  }

  // 1. DREAD MAW
  if (strain === "dread_maw") {
    const d = st;
    if (layer === "floor") {
      if (d.phase === "tell") {
        const lx = e.x + d.aimX * 28, ly = e.y + d.aimY * 28;
        const vs = getSheet("boss/fx_lure_vortex");
        if (vs) {
          ctx.globalAlpha = 0.85;
          drawSprite(ctx, "boss/fx_lure_vortex", frameAt(vs, world.t), lx, ly, { scale: 1.2 });
        }
        const a = Math.atan2(d.aimY, d.aimX);
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]); ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.arc(e.x, e.y, r + 45, a - 0.7, a + 0.7); ctx.stroke();
        ctx.setLineDash([]);
      } else if (d.phase === "prowl_tell") {
        const pLen = K.prowlLen, pw = r + K.prowlReach; // as wide as the rush hits (endless_boss_attacks.js near)
        const nx = -d.aimY * pw, ny = d.aimX * pw;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(e.x + nx, e.y + ny); ctx.lineTo(e.x + d.aimX * pLen + nx, e.y + d.aimY * pLen + ny);
        ctx.lineTo(e.x + d.aimX * pLen - nx, e.y + d.aimY * pLen - ny); ctx.lineTo(e.x - nx, e.y - ny); ctx.closePath();
        ctx.fillStyle = PALETTE.danger; ctx.globalAlpha = 0.2 + 0.08 * Math.sin(world.t * 20); ctx.fill();
        ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.globalAlpha = 0.85; ctx.stroke(); ctx.setLineDash([]);
        // Directional chevrons along prowl runway
        ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 2; ctx.globalAlpha = 0.85;
        const march = (world.t * 80) % 28;
        for (let s = 16 + march; s < pLen - 16; s += 28) {
          const cx = e.x + d.aimX * s, cy = e.y + d.aimY * s;
          ctx.beginPath();
          ctx.moveTo(cx - d.aimX * 6 + nx * 0.5, cy - d.aimY * 6 + ny * 0.5);
          ctx.lineTo(cx + d.aimX * 6, cy + d.aimY * 6);
          ctx.lineTo(cx - d.aimX * 6 - nx * 0.5, cy - d.aimY * 6 - ny * 0.5);
          ctx.stroke();
        }
        ctx.restore();
      } else if (d.phase === "gnash") { // the next bite's cone, filling as it comes (placeholder: art hook boss/dread_maw_gnash)
        const tell = d.bitesLeft === K.bites ? K.gnashTell : K.biteTell;
        cone(e.x, e.y, Math.atan2(p.y - e.y, p.x - e.x), K.biteArc, r + K.biteReach, 0.4 + 0.5 * (1 - Math.max(0, d.t) / tell), true);
      }
    } else if (layer === "body") {
      if (d.phase === "snap") {
        const ss = getSheet("boss/fx_abyssal_snap");
        if (ss) {
          ctx.globalAlpha = 0.95;
          drawSprite(ctx, "boss/fx_abyssal_snap", frameAt(ss, world.t), e.x + d.aimX * 24, e.y + d.aimY * 24, { scale: 1.25 });
        }
      }
    }
  }

  // 2. PYROCLAST
  else if (strain === "pyroclast") {
    const py = st;
    if (layer === "floor") {
      const lps = getSheet("boss/pyroclast_lava_pool");
      if (lps) {
        ctx.globalAlpha = 0.95;
        for (const q of py.pools ?? []) {
          drawSprite(ctx, "boss/pyroclast_lava_pool", frameAt(lps, world.t + q.x), q.x, q.y, { scale: 1.0 });
        }
      } else {
        for (const q of py.pools ?? []) { // lava pools (placeholder: art hook boss/pyroclast_lava_pool)
          ctx.fillStyle = PALETTE.siren; ctx.globalAlpha = 0.45 + 0.1 * Math.sin(world.t * 6 + q.x);
          circle(ctx, q.x, q.y, K.poolR); ctx.fill();
          ctx.strokeStyle = PALETTE.danger; ctx.globalAlpha = 0.8; ctx.lineWidth = 1.5; circle(ctx, q.x, q.y, K.poolR); ctx.stroke();
        }
      }
      ctx.strokeStyle = PALETTE.danger; ctx.fillStyle = PALETTE.danger;
      if (py.phase === "tell" || py.phase === "vent") {
        const rear = py.blastAngle + Math.PI;
        const from = rear + K.safeArc / 2, to = rear - K.safeArc / 2 + Math.PI * 2;
        const blastR = r + K.ventReach + 8; // as the hit: the boss, the reach and the diver's radius
        if (py.phase === "tell") {
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 4]); ctx.globalAlpha = 0.85;
          ctx.beginPath(); ctx.arc(e.x, e.y, blastR, from, to); ctx.stroke();
          ctx.setLineDash([]);
          // Danger fill in blast zone
          ctx.fillStyle = PALETTE.danger; ctx.globalAlpha = 0.16 + 0.08 * Math.sin(world.t * 20);
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, blastR, from, to); ctx.closePath(); ctx.fill();
          // High-contrast green safe wedge in rear 90 degrees
          ctx.save();
          ctx.fillStyle = PALETTE.pod.main; ctx.globalAlpha = 0.16 + 0.08 * Math.sin(world.t * 15);
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, blastR, rear - K.safeArc / 2, rear + K.safeArc / 2); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = PALETTE.pod.main; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.9; ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.arc(e.x, e.y, blastR, rear - K.safeArc / 2, rear + K.safeArc / 2); ctx.stroke();
          ctx.restore();
        } else if (py.phase === "vent") {
          const bs = getSheet("boss/fx_steam_blast");
          if (bs) {
            ctx.globalAlpha = 0.9;
            drawSprite(ctx, "boss/fx_steam_blast", frameAt(bs, world.t), e.x, e.y, { scale: 1.3 });
          }
        }
      } else if (py.phase === "geyser_tell" || py.phase === "geyser_erupt") {
        spots(py.geysers, K.geyserR, PALETTE.danger, py.phase === "geyser_tell");
      } else if (py.phase === "magma_tell") { // where each glob lands: a ring closing in (placeholder: art hook boss/pyroclast_magma_glob)
        const k = 1 - Math.max(0, py.t) / K.magmaTell;
        const mgs = getSheet("boss/pyroclast_magma_glob");
        if (mgs) {
          const fIdx = Math.min(mgs.frames - 1, Math.floor(k * mgs.frames));
          for (const g of py.globs ?? []) {
            drawSprite(ctx, "boss/pyroclast_magma_glob", fIdx, g.x, g.y - (1 - k) * 36, { scale: 1.0 });
          }
        }
        ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.globalAlpha = 0.4 + 0.5 * k;
        for (const g of py.globs ?? []) { circle(ctx, g.x, g.y, K.poolR + 12 * (1 - k)); ctx.stroke(); }
        ctx.setLineDash([]);
      }
    } else if (layer === "body") {
      if (py.phase === "geyser_erupt") {
        const gs = getSheet("boss/fx_geyser_eruption");
        if (gs) {
          ctx.globalAlpha = 0.95;
          for (const g of (py.geysers || [])) {
            drawSprite(ctx, "boss/fx_geyser_eruption", frameAt(gs, world.t), g.x, g.y, { scale: 1.15 });
          }
        }
      }
    }
  }

  // 3. VECTOR
  else if (strain === "vector") {
    const v = st;
    if (layer === "floor") {
      if (v.phase === "grid_tell" || v.phase === "grid_active") {
        const active = v.phase === "grid_active";
        ctx.strokeStyle = active ? PALETTE.crit : PALETTE.danger;
        ctx.lineWidth = active ? 3 : 2;
        if (!active) ctx.setLineDash([6, 4]);
        ctx.globalAlpha = active ? 0.9 : 0.65;
        for (const w of (v.wires || [])) {
          ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke();
          // Wire nodes
          ctx.fillStyle = active ? PALETTE.flash : PALETTE.danger; ctx.globalAlpha = 0.85;
          circle(ctx, w.x1, w.y1, 3); ctx.fill(); circle(ctx, w.x2, w.y2, 3); ctx.fill();
        }
        ctx.setLineDash([]);
        const ms = getSheet("boss/fx_filament_grid");
        if (ms && active) {
          ctx.globalAlpha = 0.9;
          for (const w of (v.wires || [])) {
            drawSprite(ctx, "boss/fx_filament_grid", frameAt(ms, world.t), (w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2, { scale: 1.0 });
          }
        }
      } else if (v.phase === "nova_tell" || v.phase === "nova") { // the burst's reach: dashed and filling, then a flash (art hook boss/vector_nova)
        const k = v.phase === "nova" ? 1 : 1 - Math.max(0, v.t) / K.novaTell;
        const nvs = getSheet("boss/vector_nova");
        if (nvs) {
          const fIdx = Math.min(nvs.frames - 1, Math.floor(k * nvs.frames));
          ctx.globalAlpha = 0.95;
          drawSprite(ctx, "boss/vector_nova", fIdx, e.x, e.y, { scale: 1.0 });
        } else {
          ctx.globalAlpha = v.phase === "nova" ? 0.5 : 0.08 + 0.2 * k; circle(ctx, e.x, e.y, K.novaR); ctx.fill();
          ctx.setLineDash(v.phase === "nova" ? [] : [6, 5]); ctx.globalAlpha = 0.8; ctx.lineWidth = 2; circle(ctx, e.x, e.y, K.novaR); ctx.stroke(); ctx.setLineDash([]);
        }
      }
    }
  }

  // 4. RIME STALKER
  else if (strain === "rime_stalker") {
    const rk = st;
    ctx.strokeStyle = PALETTE.loot.rare; ctx.fillStyle = PALETTE.loot.rare;
    if (layer === "floor") {
      if (rk.phase === "tell") {
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]); ctx.globalAlpha = 0.85;
        const cx = e.x + Math.cos(rk.slashAngle) * K.scytheStep, cy = e.y + Math.sin(rk.slashAngle) * K.scytheStep;
        circle(ctx, cx, cy, r + K.scytheReach); ctx.stroke(); // where it will cleave, after its step
        ctx.setLineDash([]);
        // Frost cleave fill and runes
        ctx.fillStyle = PALETTE.loot.rare; ctx.globalAlpha = 0.18 + 0.08 * Math.sin(world.t * 20);
        circle(ctx, cx, cy, r + K.scytheReach); ctx.fill();
        ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 1.8; ctx.globalAlpha = 0.75;
        for (let i = 0; i < 4; i++) {
          const fa = (i * Math.PI) / 2 + world.t * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(fa) * (r + K.scytheReach - 6), cy + Math.sin(fa) * (r + K.scytheReach - 6));
          ctx.lineTo(cx + Math.cos(fa) * (r + K.scytheReach + 6), cy + Math.sin(fa) * (r + K.scytheReach + 6));
          ctx.stroke();
        }
      } else if (rk.phase === "spikes_tell" || rk.phase === "spikes_erupt") {
        spots(rk.spikes, K.spikeR, PALETTE.loot.rare, rk.phase === "spikes_tell");
      } else if (rk.phase === "blink_tell") { // the mark where it will appear, and the cone it will cleave from there (art hook boss/rime_blink_mark)
        const k = 1 - Math.max(0, rk.t) / K.blinkTell;
        const bms = getSheet("boss/rime_blink_mark");
        if (bms) {
          const fIdx = Math.min(bms.frames - 1, Math.floor(k * bms.frames));
          ctx.globalAlpha = 0.95;
          drawSprite(ctx, "boss/rime_blink_mark", fIdx, rk.bx, rk.by, { scale: 1.0 });
        }
        ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.4 * k; circle(ctx, rk.bx, rk.by, r * (1.4 - 0.4 * k)); ctx.stroke(); ctx.setLineDash([]);
        cone(rk.bx, rk.by, Math.atan2(p.y - rk.by, p.x - rk.bx), K.blinkArc, r + K.blinkReach, 0.3 + 0.4 * k, true);
      } else if (rk.phase === "blink_slash") {
        cone(e.x, e.y, rk.slashAngle, K.blinkArc, r + K.blinkReach, 0.9, false);
      }
    } else if (layer === "body") {
      if (rk.phase === "slash") {
        const ms = getSheet("boss/fx_phase_mist");
        if (ms) {
          ctx.globalAlpha = 0.85;
          drawSprite(ctx, "boss/fx_phase_mist", frameAt(ms, world.t), e.x, e.y, { scale: 1.2 });
        }
      } else if (rk.phase === "spikes_erupt") {
        const gs = getSheet("boss/fx_glacier_spike");
        if (gs) {
          ctx.globalAlpha = 0.95;
          for (const s of (rk.spikes || [])) {
            drawSprite(ctx, "boss/fx_glacier_spike", frameAt(gs, world.t), s.x, s.y, { scale: 1.15 });
          }
        }
      }
    }
  }

  ctx.restore();
}

// The fury aura: while Desperado Dose, Last Gasp Glory or Rage Juice's rage is active, the diver visibly burns. Placeholder: two
// heart-red rings pulsing at 2 Hz (heart red, not danger yellow: it is the player's own buff). Art hook "vfx/fury".
const FURY_SHEET = "vfx/fury";
export function drawFury(ctx, world) {
  const p = world.player;
  if (!lowHeartActive(world.owned, p.hp, p.maxHp) && !rageActive(world.owned, world.t - (world.lastHurtT ?? -Infinity))) return; // or Rage Juice's rage (item pass I2b)
  const sheet = getSheet("fx/fx_desperado_surge") || getSheet(FURY_SHEET);
  if (sheet) {
    const name = getSheet("fx/fx_desperado_surge") ? "fx/fx_desperado_surge" : FURY_SHEET;
    drawSprite(ctx, name, frameAt(sheet, world.t), p.x, p.y - 4, { scale: 1.35 });
    return;
  }
  const pulse = 0.5 + 0.5 * Math.sin((world.t || 0) * Math.PI * 4);
  ctx.save();
  ctx.strokeStyle = PALETTE.heart.full;
  ctx.globalAlpha = 0.35 + 0.35 * pulse; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y - 4, 20 + 3 * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 0.2 * (1 - pulse); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(p.x, p.y - 4, 28 + 6 * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// Shadow Legion's clone (hero/shadow_clone_idle, _fire): the fire sheet plays once after each shot. False until the idle sheet exists.
function drawShadowClone(ctx, world, fx) {
  const fire = getSheet("hero/shadow_clone_fire"), since = world.t - (fx.firedT ?? -Infinity);
  if (!getSheet("hero/shadow_clone_idle")) return false;
  if (fire && since < fire.frames / (fire.fps || 18)) return drawLoop(ctx, "hero/shadow_clone_fire", fx.x, fx.y, 0, { frame: Math.floor(since * (fire.fps || 18)) });
  return drawLoop(ctx, "hero/shadow_clone_idle", fx.x, fx.y, world.t + (fx.cloneId || 0) * 0.17);
}

// A foe held in a Burps hole's core (fx/vortex_held): a few streaks pulled toward the centre.
function drawHeld(ctx, world, fx, r) {
  for (const e of world.enemies) {
    const d = Math.hypot(e.x - fx.x, e.y - fx.y);
    if (e.dead || e.boss || d > r * HOLE_CORE + (e.radius || 0)) continue;
    if (drawLoop(ctx, "fx/vortex_held", e.x, e.y, world.t + e.id * 0.13, { angle: Math.atan2(fx.y - e.y, fx.x - e.x) })) continue;
    ctx.save(); ctx.globalAlpha = 0.7; ctx.strokeStyle = PALETTE.loot.prismatic; ctx.lineWidth = 1;
    const ux = d > 1 ? (fx.x - e.x) / d : 0, uy = d > 1 ? (fx.y - e.y) / d : 0;
    for (const off of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(e.x - uy * off - ux * 8, e.y + ux * off - uy * 8); ctx.lineTo(e.x - uy * off + ux * 6, e.y + ux * off + uy * 6); ctx.stroke(); }
    ctx.restore();
  }
}

// The dash cooldown (Enter the Gungeon's reload bar: it sits by the character, so the eyes never leave the fight). A thin mint bar under
// the diver's feet fills over the cooldown and is gone once the dash is ready, so its absence is the "ready" signal. Drawing only.
// dashMeter(world) -> { k } (0 just dashed .. 1 nearly ready), or null when the dash is ready or the diver is down.
export function dashMeter(world) {
  if (!(world.dashT > 0) || !(world.player?.hp > 0)) return null;
  const cd = world.stats?.dashCd ?? baseStats().dashCd;
  return { k: Math.min(1, Math.max(0, 1 - world.dashT / cd)) };
}
// Held dashes (Bubble Bladder): pips under the feet in place of the bar, after Hollow Knight's soul vessels and Hades' dash charges.
// dashPips(world) -> { n, have, k } or null with one dash: n held at most, have ready now, k the refill of the next pip (null when full).
// Charges come back one at a time, main dash first (world.js), so only one pip ever fills.
export function dashPips(world) {
  const n = world.owned ? dashCharges(world.owned) : 1;
  if (n <= 1 || !(world.player?.hp > 0)) return null;
  const cd = world.stats?.dashCd ?? baseStats().dashCd, bank = world.dashBank ?? 0;
  const have = (world.dashT > 0 ? 0 : 1) + bank;
  const left = world.dashT > 0 ? world.dashT : have < n ? (world.bankT ?? cd) : null;
  return { n, have: Math.min(n, have), k: left == null ? null : Math.min(1, Math.max(0, 1 - left / cd)) };
}
const PIP_W = 6, PIP_GAP = 3, PIP_FLASH = 0.35; // a pip that comes back flashes white and rings for PIP_FLASH s
const pipSeen = new WeakMap(); // world -> { have, at }: drawing state only, never read by the sim
function drawDashPips(ctx, world, m) {
  const seen = pipSeen.get(world) ?? { have: m.have, at: -Infinity };
  if (m.have > seen.have) seen.at = world.t;
  seen.have = m.have;
  pipSeen.set(world, seen);
  const p = world.player, w = m.n * PIP_W + (m.n - 1) * PIP_GAP, x0 = p.x - w / 2, y = p.y + DASH_BAR_Y;
  const flash = world.t - seen.at < PIP_FLASH ? 1 - (world.t - seen.at) / PIP_FLASH : 0;
  for (let i = 0; i < m.n; i++) {
    const x = x0 + i * (PIP_W + PIP_GAP);
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(x - 1, y - 1, PIP_W + 2, DASH_BAR_H + 2);
    ctx.fillStyle = PALETTE.hero.shade; ctx.globalAlpha = 0.35; ctx.fillRect(x, y, PIP_W, DASH_BAR_H); ctx.globalAlpha = 1;
    if (i < m.have) {
      const fresh = flash > 0 && i === m.have - 1;
      ctx.fillStyle = fresh ? PALETTE.hero.hi : PALETTE.hero.main; ctx.fillRect(x, y, PIP_W, DASH_BAR_H);
      if (fresh) { // the cue: a ring opening off the pip that just came back
        ctx.globalAlpha = flash; ctx.strokeStyle = PALETTE.hero.hi; ctx.lineWidth = 1;
        ctx.strokeRect(x - 1 - 4 * (1 - flash), y - 1 - 4 * (1 - flash), PIP_W + 2 + 8 * (1 - flash), DASH_BAR_H + 2 + 8 * (1 - flash));
        ctx.globalAlpha = 1;
      }
    } else if (i === m.have && m.k != null) { ctx.fillStyle = PALETTE.hero.main; ctx.fillRect(x, y, PIP_W * m.k, DASH_BAR_H); }
  }
}
const DASH_BAR_W = 24, DASH_BAR_H = 3, DASH_BAR_Y = 19; // under the feet (the sprite's anchor is 14 below the centre, hero.js FEET)
export function drawDashMeter(ctx, world) {
  const pips = dashPips(world);
  if (pips) return drawDashPips(ctx, world, pips);
  const m = dashMeter(world);
  if (!m) return;
  const p = world.player, x = p.x - DASH_BAR_W / 2, y = p.y + DASH_BAR_Y;
  ctx.fillStyle = PALETTE.ink; ctx.fillRect(x - 1, y - 1, DASH_BAR_W + 2, DASH_BAR_H + 2);
  ctx.fillStyle = PALETTE.hero.shade; ctx.globalAlpha = 0.35; ctx.fillRect(x, y, DASH_BAR_W, DASH_BAR_H); ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.hero.main; ctx.fillRect(x, y, DASH_BAR_W * m.k, DASH_BAR_H);
}

// Deadeye Stance's beam (combat.js tickBeam): the eel laser's layers (aura, beam, core, end flare) in the diver's mint, never the
// enemy's red, so whose laser it is reads at a glance. The aura is the hit width.
export function drawBeam(ctx, world) {
  const b = world.beam;
  if (!b) return;
  const x0 = b.x + Math.cos(b.a) * 6, y0 = b.y + Math.sin(b.a) * 6, x1 = b.x + Math.cos(b.a) * b.reach, y1 = b.y + Math.sin(b.a) * b.reach;
  const line = (colour, width, alpha) => { ctx.globalAlpha = alpha; ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  ctx.save(); ctx.lineCap = "round";
  line(PALETTE.hero.shade, b.width, 0.3 + 0.15 * Math.sin(world.t * 60));
  line(PALETTE.hero.main, b.width * 0.55, 0.75);
  line(PALETTE.hero.hi, Math.max(1.5, b.width * 0.2), 1);
  ctx.globalAlpha = 1; ctx.fillStyle = PALETTE.hero.hi; circle(ctx, x1, y1, b.width * 0.35); ctx.fill();
  ctx.restore();
}

// Immortal Meat Pact's Fight For Your Life (art hook hero/meat_frenzy): a red heartbeat ring around the diver, a countdown arc
// and the words over its head, for as long as the frenzy lasts.
// Defence and helper items (2026-11-07 design, ported 2026-11-19; art hooks vfx/colossus_aura, vfx/plant_charge, hero/drone_dock; placeholders here).
export function drawDefence(ctx, world) {
  const p = world.player;
  ctx.save();
  if (world.owned.has("colossus-gland") && !drawLoop(ctx, "vfx/colossus_aura", p.x, p.y - 4, world.t)) { // the touch that hurts grunts
    ctx.globalAlpha = 0.25 + 0.1 * Math.sin(world.t * 6); ctx.strokeStyle = PALETTE.hope.peach; ctx.lineWidth = 2; circle(ctx, p.x, p.y - 2, 9 * getAugment("colossus-gland").colossus.scale + 6); ctx.stroke();
  }
  if (world.plant > 0) { // Plant and Charge (vfx/plant_charge: frame by charge; placeholder: an arc that fills, solid when full)
    const sh = getSheet("vfx/plant_charge");
    if (!sh || !drawLoop(ctx, "vfx/plant_charge", p.x, p.y - 4, 0, { frame: Math.min(sh.frames - 1, Math.floor(world.plant * sh.frames)) })) {
      ctx.globalAlpha = world.plant >= 1 ? 0.95 : 0.6; ctx.strokeStyle = PALETTE.hope.orange; ctx.lineWidth = world.plant >= 1 ? 3 : 2;
      ctx.beginPath(); ctx.arc(p.x, p.y - 4, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * world.plant); ctx.stroke();
    }
  }
  for (const d of world.drones ?? []) { // Drone Dock; a downed drone is faint
    const down = d.downT > 0;
    if (drawLoop(ctx, "hero/drone_dock", d.x, d.y, world.t, { alpha: down ? 0.35 : 1 })) continue;
    ctx.globalAlpha = down ? 0.35 : 1; ctx.fillStyle = PALETTE.ink; circle(ctx, d.x, d.y, 5); ctx.fill();
    ctx.fillStyle = down ? PALETTE.term.dim : PALETTE.hero.main; circle(ctx, d.x, d.y, 3.8); ctx.fill();
    ctx.fillStyle = PALETTE.hero.visor; ctx.fillRect(d.x - 1, d.y - 1, 2, 2);
  }
  ctx.restore();
}

export function drawFrenzy(ctx, world) {
  if (!(world.frenzyT > 0)) return;
  const p = world.player, beat = 1 + 0.12 * Math.max(0, Math.sin(world.t * 12)), cy = p.y - 4;
  const dur = getAugment("immortal-meat-pact").frenzy.dur;
  ctx.save();
  const aura = getSheet("vfx/meat_frenzy"), elapsed = dur - world.frenzyT; // the heartbeat on frame 0 lands on each regen tick
  if (aura) drawLoop(ctx, "vfx/meat_frenzy", p.x, cy, 0, { frame: Math.floor(elapsed * (aura.fps || 12)) % aura.frames });
  else { ctx.globalAlpha = 0.25; ctx.fillStyle = FRENZY_COLOUR; circle(ctx, p.x, cy, 30 * beat); ctx.fill(); }
  ctx.globalAlpha = 0.9; ctx.strokeStyle = FRENZY_COLOUR; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, cy, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (world.frenzyT / dur)); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.font = font(13, 700); ctx.textAlign = "center"; ctx.textBaseline = "middle";
  outlined(ctx, "FIGHT FOR YOUR LIFE", p.x, p.y - 48, FRENZY_COLOUR, 13);
  ctx.restore();
}

// Bloodrush (item pass I3; Mathew 2026-11-11: "make the dash pop... it's hard to see those sprites"). Code-drawn first, sized for a phone,
// with the sprites kept underneath:
// - the blade line: a tapered streak along the whole dash, white core on a red glow, fading from the tail over RUSH_FADE s
//   (Ghostrunner's and Hades' dash-strike read as one line);
// - afterimages: RUSH_GHOSTS red diver silhouettes left along the path (Celeste's and Katana Zero's dash ghosts);
// - the old fx/rush_trail sprite is no longer drawn (playtest: a red blob over the diver); the blade line replaces it;
// - ready: a thick pulsing ring, the chain count as a big "x2", and a reticle on the foe the next dash would bend to (Katana Zero and
//   Hotline Miami both mark the next target).
// The path is drawing state only, kept per world here; the sim never reads it.
export const RUSH_FADE = 0.3, RUSH_GHOSTS = 4;
const rushPaths = new WeakMap();
export function rushPath(world) {
  let r = rushPaths.get(world);
  if (!r) rushPaths.set(world, (r = { pts: [], endT: -Infinity, was: false }));
  const p = world.player, now = world.dashLeft > 0 && !world.recall;
  if (now && !r.was) r.pts = [];
  if (now) { const q = r.pts.at(-1); if (!q || Math.hypot(q.x - p.x, q.y - p.y) > 2) r.pts.push({ x: p.x, y: p.y - 4 }); r.endT = world.t; }
  r.was = now;
  return r;
}
function drawRush(ctx, world, p, rec) {
  const r = rushPath(world), fade = world.dashLeft > 0 ? 0 : (world.t - r.endT) / RUSH_FADE;
  if (!rec && r.pts.length > 1 && fade < 1) {
    const n = r.pts.length, a = 1 - Math.max(0, fade);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let i = 1; i < n; i++) { // tapered: thin and faint at the tail, full at the head
      const k = i / (n - 1), q0 = r.pts[i - 1], q1 = r.pts[i];
      for (const [w, c, al] of [[14 * k + 2, RUSH_COLOUR, 0.4], [4 * k + 1, PALETTE.flash, 0.95]]) {
        ctx.globalAlpha = al * a * k; ctx.strokeStyle = c; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
      }
    }
    for (let g = 1; g <= RUSH_GHOSTS; g++) { // afterimages, oldest faintest
      const q = r.pts[Math.floor((n - 1) * (1 - g / (RUSH_GHOSTS + 1)))];
      ctx.globalAlpha = (0.55 - g * 0.1) * a; ctx.fillStyle = RUSH_COLOUR;
      ctx.beginPath(); ctx.ellipse(q.x, q.y + 3, 6, 9, 0, 0, Math.PI * 2); ctx.fill();
      circle(ctx, q.x, q.y - 9, 5); ctx.fill();
    }
  }
  if (world.rushReady && world.t <= world.rushUntil) {
    const beat = 1 + 0.12 * Math.sin(world.t * 20), since = world.t - (world.rushUntil - RUSH_WINDOW);
    ctx.strokeStyle = RUSH_COLOUR;
    ctx.globalAlpha = 0.22; ctx.lineWidth = 8; circle(ctx, p.x, p.y - 4, 28 * beat); ctx.stroke(); // a glow outside the diver, never over it
    ctx.globalAlpha = 1; ctx.lineWidth = 3; circle(ctx, p.x, p.y - 4, 28 * beat); ctx.stroke();
    drawLoop(ctx, "vfx/rush_ready", p.x, p.y - 4, world.t);
    const pop = 1 + 0.6 * Math.max(0, 1 - since / 0.2); // the count pops as the dash refreshes
    ctx.globalAlpha = 1; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(Math.round(18 * pop));
    outlined(ctx, `x${(world.rushChain ?? 0) + 1}`, p.x, p.y - 44, RUSH_COLOUR, Math.round(18 * pop));
    const snap = getAugment("bloodrush").hooks[0].snap;
    let best = null, bd = snap;
    for (const e of world.enemies) { if (e.dead || e.hp <= 0 || e.boss) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } }
    if (best) { // the reticle: four corner ticks closing on the next target
      const R = (best.radius || 10) + 8 + 4 * Math.sin(world.t * 12);
      ctx.lineWidth = 2.5; ctx.globalAlpha = 0.95; ctx.strokeStyle = RUSH_COLOUR; // outlined() left the ink stroke on
      for (let i = 0; i < 4; i++) {
        const a0 = i * Math.PI / 2 + Math.PI / 4;
        ctx.beginPath(); ctx.arc(best.x, best.y, R, a0 - 0.35, a0 + 0.35); ctx.stroke();
      }
    }
  }
}

// Rewind Rift and Bloodrush (art hooks fx/rift_portal, fx/recall_ghost, fx/rush_ready). Placeholder shapes:
// - the rift: a turning ring where the dash began, its rim counting down the window, and a faint dashed line along the path the recall will retrace;
// - the recall: a bright line along the path still to rewind and fading ghost circles behind the diver (Tracer's Recall, not a snap);
// - Bloodrush ready: a red ring round the diver for the refreshed dash, with one pip per refresh used in this chain.
export function drawDashMythics(ctx, world) {
  const p = world.player, rift = world.rift, rec = world.recall;
  ctx.save();
  if (rift) {
    const left = Math.max(0, (rift.until - world.t) / getAugment("rewind-rift").hooks[0].window);
    // Outer ambient glow along swum path
    ctx.globalAlpha = 0.25; ctx.strokeStyle = PALETTE.element.plasma; ctx.lineWidth = 6; ctx.setLineDash([]);
    ctx.beginPath(); rift.path.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](q.x, q.y)); ctx.lineTo(p.x, p.y); ctx.stroke();
    // Inner animated tether line
    ctx.globalAlpha = 0.8; ctx.strokeStyle = RIFT_COLOUR; ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -world.t * 60;
    ctx.beginPath(); rift.path.forEach((q, i) => ctx[i ? "lineTo" : "moveTo"](q.x, q.y)); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.setLineDash([]);
    // Rift portal sprite scaled 2.2x
    if (!drawLoop(ctx, "fx/rift_portal", rift.x, rift.y, world.t, { scale: 2.2 })) {
      ctx.globalAlpha = 0.85; ctx.lineWidth = 3.5; ctx.strokeStyle = RIFT_COLOUR;
      circle(ctx, rift.x, rift.y, 24); ctx.stroke();
    }
    // Outer glowing countdown dial ring
    ctx.lineWidth = 4; ctx.globalAlpha = 0.95; ctx.strokeStyle = PALETTE.crit;
    ctx.beginPath(); ctx.arc(rift.x, rift.y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
  }
  if (rec) {
    const u = rec.t / RECALL_TIME;
    // Glowing underlay
    ctx.globalAlpha = 0.45; ctx.strokeStyle = PALETTE.element.plasma; ctx.lineWidth = 10; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    for (let i = rec.path.length - 1; i >= 0 && rec.lens[i] > u * rec.total; i--) ctx.lineTo(rec.path[i].x, rec.path[i].y);
    ctx.stroke();
    // Radiant core line
    ctx.globalAlpha = 0.95; ctx.strokeStyle = PALETTE.crit; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    for (let i = rec.path.length - 1; i >= 0 && rec.lens[i] > u * rec.total; i--) ctx.lineTo(rec.path[i].x, rec.path[i].y);
    ctx.stroke();
    // Recall ghosts scaled 1.6x
    for (let k = 1; k <= 5; k++) { // ghosts trail back along the stretch already rewound
      const at = Math.max(0, u * rec.total - k * 18);
      let i = 1; while (i < rec.path.length - 1 && rec.lens[i] < at) i++;
      const q = rec.path[i - 1];
      if (drawLoop(ctx, "fx/recall_ghost", q.x, q.y, 0, { frame: Math.min(2, Math.floor((k - 1) / 2)), scale: 1.6 })) continue; // fx/recall_ghost: 3 fade steps by age
      ctx.globalAlpha = 0.6 - k * 0.1; ctx.fillStyle = RIFT_COLOUR; circle(ctx, q.x, q.y - 4, 16); ctx.fill();
    }
  }
  if (world.owned.has("bloodrush")) drawRush(ctx, world, p, rec);
  ctx.restore();
}

// Beefcake Gland's bubble (design 2026-11-01 §12.4): a soft ring around the diver while it is up; while it regrows, a thin
// arc fills back toward a full ring, so the player can see it coming back.
const BUBBLE_SHEET = "vfx/bubble"; // art hook (docs/ART-HOOKS.md)
// Healer Drone (art hook hero/healer_drone, any frame size, anchor at its centre): it circles the diver opposite the helpers. Placeholder:
// a white pod with a heart-red cross. Its shield is Beefcake Gland's bubble sprite (vfx/bubble) until a hit takes it (Mathew 2026-11-12).
// Hand-off (playtest 2026-11-12, "underwhelming"; after Risk of Rain 2's Healing Drone beam and Isaac's familiars flying to Isaac): in the
// last DRONE_LEAD s before a boon the drone dives in to the diver, a tether in the boon's colour joins them, the boon pops on the diver,
// and it swims back to its orbit over DRONE_BACK s. Render-only: worked out from world.droneT, so the sim keeps no extra state.
const GUNBOT_LIFE_SHOWN = getAugment("mini-me-maker").hooks[0].dur; // the life ring under a gunbot is full at its whole life
const DRONE_SHEET = "hero/healer_drone", TETHER_SHEET = "fx/drone_tether", DRONE_ORBIT = 24;
// Playtest 2026-11-15 ("you can't tell when it's placing abilities on you"), after Hades' boon-pickup callouts and Risk of Rain 2's buff
// icons: the drone glows in the coming boon's colour for DRONE_CHARGE s, dives in over DRONE_LEAD s, holds a thick tether, lands a double
// pop, and a label names the boon above the diver for DRONE_LABEL s. Live boosts show as rings at the diver's feet that run down.
export const DRONE_CHARGE = 1, DRONE_LEAD = 0.5, DRONE_BACK = 0.45, DRONE_TETHER = 0.3, DRONE_LABEL = 1.1;
export const DRONE_BOON_COLOUR = { shield: PALETTE.element.cryo, regrow: PALETTE.element.cryo, rally: PALETTE.hero.main, heart: PALETTE.heart.full, fury: PALETTE.element.plasma };
const BOOST_RING = { fireRatePct: { r: 13, colour: PALETTE.hero.main }, damagePct: { r: 17, colour: PALETTE.element.plasma } };
const easeInOut = (u) => u * u * (3 - 2 * u);
// The label for a boon at the drone's level: [main line, second line or ""], with the real numbers.
export function droneBoonLabel(boon, lvl) {
  const a = getAugment(DRONE_ID), L = Math.min(3, Math.max(1, lvl)) - 1, pct = (v) => Math.round(v * 100);
  if (boon === "shield") return ["SHIELD", ""];
  if (boon === "regrow") return ["BUBBLE BACK", ""];
  if (boon === "heart") return [`+${a.heart[L]} HEART${a.heart[L] > 1 ? "S" : ""}`, ""];
  const cross = a.cross[L] > 0 ? `+${pct(a.cross[L])}% ${boon === "rally" ? "DAMAGE" : "FIRE RATE"}` : "";
  return [`+${pct(a.boost[L])}% ${boon === "rally" ? "FIRE RATE" : "DAMAGE"}`, cross];
}
// -> { k (0 at its orbit, 1 at the diver), tether (0..1 alpha), charge (0..1 glow), boon (being handed over), since (s since it landed, or null) }.
export function droneFlight(world) {
  const lvl = world.owned.get(DRONE_ID);
  if (!lvl) return null;
  const gap = getAugment(DRONE_ID).every[Math.min(3, lvl) - 1], t = world.droneT ?? 0, step = world.droneStep ?? 0, left = gap - t;
  const next = droneNextBoon(world).boon, last = world.droneLastBoon ?? DRONE_BOONS[(step - 1 + DRONE_BOONS.length) % DRONE_BOONS.length];
  if (left <= DRONE_LEAD) { // diving in for the next boon
    const u = 1 - left / DRONE_LEAD;
    return { k: easeInOut(u), tether: u > 0.4 ? (u - 0.4) / 0.6 : 0, charge: 1, boon: next, since: null };
  }
  if (step > 0 && t < DRONE_BACK) { // just handed one over: the tether fades and the drone swims back
    const u = t / DRONE_BACK;
    return { k: 1 - easeInOut(u), tether: t < DRONE_TETHER ? 1 - t / DRONE_TETHER : 0, charge: 0, boon: last, since: t };
  }
  if (left <= DRONE_LEAD + DRONE_CHARGE) return { k: 0, tether: 0, charge: 1 - (left - DRONE_LEAD) / DRONE_CHARGE, boon: next, since: null }; // charging up
  return { k: 0, tether: 0, charge: 0, boon: null, since: step > 0 ? t : null };
}
export function drawHealerDrone(ctx, world) {
  const fl = droneFlight(world);
  if (!fl) return;
  const lvl = world.owned.get(DRONE_ID), L = Math.min(3, lvl) - 1, card = getAugment(DRONE_ID);
  const p = world.player, a = world.t * 1.8 + Math.PI, ox = p.x + Math.cos(a) * DRONE_ORBIT, oy = p.y - 10 + Math.sin(a) * DRONE_ORBIT * 0.5;
  const tx = p.x + (ox > p.x ? 6 : -6), ty = p.y - 38; // it docks above the diver's head, so the tether down to the diver reads
  const x = ox + (tx - ox) * fl.k, y = oy + (ty - oy) * fl.k;
  ctx.save();
  for (const [stat, b] of Object.entries(world.droneBoosts ?? {})) { // live boosts: a ring at the feet per stat, running down with its time
    const ring = BOOST_RING[stat], left = (b.until - world.t) / card.boostDur[L];
    if (!ring || left <= 0) continue;
    ctx.save(); ctx.translate(p.x, p.y + 9); ctx.scale(1, 0.4);
    ctx.globalAlpha = 0.3; ctx.strokeStyle = ring.colour; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, ring.r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.95; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, ring.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, left)); ctx.stroke();
    ctx.restore();
  }
  if (world.droneShield && !bubbleUp(world)) { // the drone's shield is the gland's bubble sprite
    const since = fl.boon === "shield" && fl.since != null ? fl.since : Infinity, grow = since < 0.18 ? 0.55 + 0.45 * (since / 0.18) : 1;
    const sheet = getSheet(BUBBLE_SHEET);
    if (!sheet || !drawSprite(ctx, BUBBLE_SHEET, frameAt(sheet, world.t), p.x, p.y - 4, { scale: grow })) {
      ctx.globalAlpha = 0.7; ctx.strokeStyle = PALETTE.hero.main; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y - 4, 25 * grow, 0, Math.PI * 2); ctx.stroke();
    }
  }
  const c = fl.boon && DRONE_BOON_COLOUR[fl.boon];
  const tsh = fl.tether > 0 && c && getSheet(TETHER_SHEET);
  if (tsh) { // art hook fx/drone_tether (anchor at its left end): one strip stretched from the drone to the diver
    const bx = p.x, by = p.y - 6, len = Math.hypot(bx - x, by - y);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(by - y, bx - x)); ctx.scale(len / (tsh.frameW * SPRITE_K), 1);
    drawSprite(ctx, TETHER_SHEET, frameAt(tsh, world.t), 0, 0, { alpha: fl.tether });
    ctx.restore();
  } else if (fl.tether > 0 && c) { // the tether: a wide glow, a bright core and travelling beads from the drone to the diver
    const bx = p.x, by = p.y - 6;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.45 * fl.tether; ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
    ctx.globalAlpha = fl.tether; ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = c;
    for (let i = 0; i < 4; i++) { const u = (world.t * 4 + i / 4) % 1; ctx.fillRect(x + (bx - x) * u - 2, y + (by - y) * u - 2, 4, 4); }
  }
  if (c && fl.since != null && fl.since < 0.35) { // the pop on the diver as the boon lands: a white flash and two rings
    const u = fl.since / 0.35;
    if (u < 0.3) { ctx.globalAlpha = 0.8 * (1 - u / 0.3); ctx.fillStyle = PALETTE.flash; circle(ctx, p.x, p.y - 4, 14); ctx.fill(); }
    ctx.globalAlpha = 1 - u; ctx.strokeStyle = c; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y - 4, 10 + 36 * u, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y - 4, 6 + 22 * u, 0, Math.PI * 2); ctx.stroke();
  }
  const lastBoon = world.droneLastBoon;
  if (lastBoon && fl.since != null && fl.since < DRONE_LABEL) { // the boon's name and real numbers rise above the diver
    const u = fl.since / DRONE_LABEL, [main, second] = droneBoonLabel(lastBoon, lvl), ly = p.y - 54 - 10 * u; // above the docked drone
    ctx.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.font = font(10); outlined(ctx, main, p.x, ly, DRONE_BOON_COLOUR[lastBoon], 10);
    if (second) { ctx.font = font(8); outlined(ctx, second, p.x, ly + 10, DRONE_BOON_COLOUR[lastBoon === "rally" ? "fury" : "rally"], 8); }
  }
  if (c && fl.charge > 0) { // charging up: a ring in the coming boon's colour tightens on the drone
    ctx.globalAlpha = 0.4 + 0.5 * fl.charge; ctx.strokeStyle = c; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 12 - 5 * fl.charge + Math.sin(world.t * 20) * fl.charge, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const sh = getSheet(DRONE_SHEET);
  if (!sh || !drawSprite(ctx, DRONE_SHEET, frameAt(sh, world.t), x, y, { scale: 1.25 })) {
    ctx.fillStyle = PALETTE.ink; circle(ctx, x, y, 6); ctx.fill();
    ctx.fillStyle = PALETTE.loot.common; circle(ctx, x, y, 5); ctx.fill();
    ctx.fillStyle = PALETTE.heart.full; ctx.fillRect(x - 1, y - 3.5, 2, 7); ctx.fillRect(x - 3.5, y - 1, 7, 2);
  }
  ctx.restore();
}

export function drawBubble(ctx, world) {
  const lvl = world.owned.get(SHIELD_ID) || 0, p = world.player;
  if (!lvl) return;
  const R = 25, cy = p.y - 4;
  const sheet = getSheet(BUBBLE_SHEET);
  if (bubbleUp(world) && sheet) { drawSprite(ctx, BUBBLE_SHEET, frameAt(sheet, world.t), p.x, cy, { scale: 1.0 }); return; } // the art replaces the code-drawn bubble
  ctx.save();
  if (bubbleUp(world)) {
    // 1. Soft oceanic sheen fill
    ctx.globalAlpha = 0.22; ctx.fillStyle = PALETTE.loot.rare;
    ctx.beginPath(); ctx.arc(p.x, cy, R, 0, Math.PI * 2); ctx.fill();

    // 2. Outer cryo glow
    ctx.globalAlpha = 0.45; ctx.lineWidth = 3.5; ctx.strokeStyle = PALETTE.fx?.cryo || PALETTE.loot.rare;
    ctx.beginPath(); ctx.arc(p.x, cy, R, 0, Math.PI * 2); ctx.stroke();

    // 3. Crisp surface boundary ring
    ctx.globalAlpha = 0.85; ctx.lineWidth = 1.8; ctx.strokeStyle = PALETTE.hero.main;
    ctx.beginPath(); ctx.arc(p.x, cy, R, 0, Math.PI * 2); ctx.stroke();

    // 4. Specular reflection glint (top left arc)
    ctx.globalAlpha = 0.9; ctx.lineWidth = 2.2; ctx.strokeStyle = PALETTE.pureWhite;
    ctx.beginPath(); ctx.arc(p.x, cy, R - 3, -2.4, -1.5); ctx.stroke();

    // 5. Secondary bottom-right sheen
    ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2; ctx.strokeStyle = PALETTE.loot.rare;
    ctx.beginPath(); ctx.arc(p.x, cy, R - 3, 0.7, 1.4); ctx.stroke();

    // 6. Orbiting shimmer micro-pearls
    const t = world.t || 0;
    const o1 = t * 2.5;
    ctx.fillStyle = PALETTE.pureWhite; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(p.x + Math.cos(o1) * (R - 1), cy + Math.sin(o1) * (R - 1), 1.8, 0, Math.PI * 2); ctx.fill();
    const o2 = o1 + Math.PI;
    ctx.fillStyle = PALETTE.hero.main; ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.arc(p.x + Math.cos(o2) * (R - 1), cy + Math.sin(o2) * (R - 1), 1.4, 0, Math.PI * 2); ctx.fill();
  } else {
    // Regrowing: An animated charging energy arc + swirling condensation bubble motes
    const k = Math.min(1, Math.max(0, 1 - world.bubbleT / SHIELD_REGROW[Math.min(3, lvl) - 1]));
    const startAngle = -Math.PI / 2;
    const sweep = k * Math.PI * 2 * 0.96;
    ctx.strokeStyle = PALETTE.hero.main; ctx.globalAlpha = 0.85; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(p.x, cy, R, startAngle, startAngle + sweep); ctx.stroke();

    // Leading spark at charging tip
    const headAngle = startAngle + sweep;
    const hx = p.x + Math.cos(headAngle) * R, hy = cy + Math.sin(headAngle) * R;
    ctx.fillStyle = PALETTE.flash; ctx.globalAlpha = 0.95;
    ctx.fillRect(hx - 1.5, hy - 1.5, 3, 3);

    // Swirling condensation motes orbiting inward
    const numMotes = 4;
    for (let i = 0; i < numMotes; i++) {
      const moteAng = (world.t || 0) * 3.5 + (i / numMotes) * Math.PI * 2;
      const dist = R * (1.15 - 0.65 * k) + Math.sin((world.t || 0) * 7 + i) * 2;
      const mx = p.x + Math.cos(moteAng) * dist, my = cy + Math.sin(moteAng) * dist;
      ctx.globalAlpha = 0.45 + 0.5 * k;
      ctx.fillStyle = i % 2 === 0 ? PALETTE.hero.main : PALETTE.loot.rare;
      ctx.fillRect(mx - 1, my - 1, 2, 2);
    }
  }
  ctx.restore();
}

// ---- hearts ----
const HEART = [[1, 0, 2], [4, 0, 2], [0, 1, 7], [0, 2, 7], [1, 3, 5], [2, 4, 3], [3, 5, 1]]; // [x, y, width] rows of the 7x6 prototype heart
const MAX_HEARTS_SHOWN = 10;
export const BEAT_HZ = 1.2;
// Shot signature (item design 2026-11-01 §4.3 system 1; Binding of Isaac's tears grow with damage): a dart's size follows the
// build's damage against the base, so a damage item shows in the dart itself. Clamped so a big build never floods the screen.
export const SHOT_POWER_MAX = 1.8;
// Echo → ghost dart (§4.3 system 1; Echo of Violence's row): a build with a doubleHit hook draws a faint second dart ECHO_GAP behind each one.
export const ECHO_ALPHA = 0.35, ECHO_GAP = 9;
export const hasEcho = (owned) => [...owned.keys()].some((id) => getAugment(id)?.hooks?.some((h) => h.effect === "doubleHit"));
export function shotPower(world) {
  const k = (world.stats?.damage ?? 0) / baseStats().damage;
  return Math.min(SHOT_POWER_MAX, Math.max(1, 1 + 0.6 * (k - 1)));
}
// A soft round glow in one colour, rendered once and reused (browser only; null without a document). Shots stamp it additively.
export const SHOT_GLOW = Object.freeze({ r: 16, alpha: 0.4, max: 80 }); // max: a bullet-hose build lights at most this many shots a frame
const glowStamps = new Map();
function glowStamp(colour) {
  if (typeof document === "undefined") return null;
  let c = glowStamps.get(colour);
  if (c) return c;
  c = document.createElement("canvas"); c.width = c.height = 64;
  const t = c.getContext("2d"), g = t.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, colour); g.addColorStop(0.35, colour + "88"); g.addColorStop(1, colour + "00");
  t.fillStyle = g; t.fillRect(0, 0, 64, 64);
  glowStamps.set(colour, c);
  return c;
}

const HEARTS_X = 14, HEARTS_MID = HEART_WELL.y + HEART_WELL.h / 2, LEVEL_MID = PANEL_BOTTOM + 12, BEAT_GROW = 0.12, EDGE_ALPHA_MAX = 0.3; // hearts, and under them whatever shows only for a moment

// One slot per heart, at most 10: "full" for each heart in hand, "empty" for the rest.
export function heartSlots(hp, maxHp) {
  return Array.from({ length: Math.min(MAX_HEARTS_SHOWN, Math.max(0, maxHp)) }, (_, i) => (i < hp ? "full" : "empty"));
}

// Cell size shrinks with the row so ten hearts still fit before the level text. A heart is 7 cells plus a 1 cell ink edge
// each side, so the step is 9.5 cells: the outlines never touch (8 cells overlapped them, 2026-11-01 playtest).
export const heartCell = (n) => (n > 6 ? 1.25 : 1.5);
export const heartStep = (n) => 9.5 * heartCell(n);
const heartsTop = (n) => HEARTS_MID - 3 * heartCell(n); // 7 cells of heart plus a 1 cell gap
const heartsEnd = (n) => HEARTS_X + n * heartStep(n);
// The hearts row in HUD units, centre and span (outlines included): the tutorial's hearts note rings it through view.hud.
export function heartsRow(world) {
  const n = heartSlots(world.player.hp, world.player.maxHp).length, cell = heartCell(n), left = HEARTS_X - cell, right = HEARTS_X + (n - 1) * heartStep(n) + 8 * cell;
  return { x: (left + right) / 2, y: HEARTS_MID, w: right - left };
}

// Where the hearts row ends (vials, pact pips), so the hearts well and the left panel hug it. No "5/5" count (Mathew 2026-11-20).
function heartsRowEnd(ctx, world) {
  const p = world.player, n = heartSlots(p.hp, p.maxHp).length, pips = pactPipsWidth(world);
  if (pips) return heartsEnd(n) + 24 + pips;
  return heartsEnd(n);
}

// The pixel heart with an ink outline; (x, y) is its top-left in HUD units.
function drawHeart(ctx, x, y, cell, colour, shine, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PALETTE.ink;
  for (const [cx, cy, w] of HEART) ctx.fillRect(x + (cx - 1) * cell, y + (cy - 1) * cell, (w + 2) * cell, 3 * cell);
  ctx.fillStyle = colour;
  for (const [cx, cy, w] of HEART) ctx.fillRect(x + cx * cell, y + cy * cell, w * cell, cell);
  if (shine) { ctx.fillStyle = PALETTE.heart.shine; ctx.fillRect(x + cell, y + cell, cell, cell); }
  ctx.globalAlpha = 1;
}

// Immortal Meat Pact's charges after the hearts row, one pip per level (ui/pact_pip: frame 0 a full seal, 1 a broken one; placeholder squares).
export const PACT_PIP = 6;
const pactPipsWidth = (world) => { const lvl = Math.min(3, world.owned.get("immortal-meat-pact") ?? 0); return lvl ? 3 + lvl * (PACT_PIP + 2) : 0; };
const drawPactPips = (ctx, world, n) => pactPipsAt(ctx, world, heartsEnd(n) + 24, HEARTS_MID + 1); // after the "4/5" count
// The pips in a row starting at x, centred on y (the preview board draws them on their own).
export function pactPipsAt(ctx, world, x0, y) {
  const lvl = Math.min(3, world.owned.get("immortal-meat-pact") ?? 0);
  for (let i = 0; i < lvl; i++) {
    const x = x0 + i * (PACT_PIP + 2) + PACT_PIP / 2, spent = i < (world.pactUsed ?? 0);
    if (drawLoop(ctx, "ui/pact_pip", x, y, 0, { frame: spent ? 1 : 0 })) continue;
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(x - PACT_PIP / 2 - 1, y - PACT_PIP / 2 - 1, PACT_PIP + 2, PACT_PIP + 2);
    ctx.fillStyle = spent ? PALETTE.heart.empty : FRENZY_COLOUR; ctx.fillRect(x - PACT_PIP / 2, y - PACT_PIP / 2, PACT_PIP, PACT_PIP);
  }
}

// The hearts row in its well, the last one beating; then any lost hearts still breaking over their slots.
const popState = new WeakMap();
function drawHearts(ctx, world, fx) {
  const p = world.player, slots = heartSlots(p.hp, p.maxHp), n = slots.length, cell = heartCell(n), step = heartStep(n);
  let st = popState.get(p); if (!st) popState.set(p, st = {});
  const pops = heartPops(st, slots, world.t ?? 0), vialH = Math.min(HEART_WELL.h - 2, step / 0.66);
  slots.forEach((s, i) => {
    const beat = p.hp === 1 && i === 0 ? 1 + BEAT_GROW * Math.max(0, Math.sin(world.t * Math.PI * 2 * BEAT_HZ)) : 1;
    // Hollow Knight's masks (liquid.js): the vial whole, full or empty; a heal pops it back in; vials never overlap
    if (drawVialHeart(ctx, HEARTS_X + i * step + 3.5 * cell, HEARTS_MID, vialH * beat, s === "full", pops[i])) return;
    const size = 7 * cell * beat; // grows around the heart's centre
    drawHeart(ctx, HEARTS_X + i * step - (size - 7 * cell) / 2, heartsTop(n) - (size - 6 * cell) / 2, cell * beat, s === "full" ? PALETTE.heart.full : PALETTE.heart.empty, s === "full");
  });
  drawPactPips(ctx, world, n);
  for (const h of fx?.hearts ?? []) {
    if (drawHeartBreak(ctx, HEARTS_X + h.slot * step + 3.5 * cell, HEARTS_MID, vialH, h.age, h.life)) continue; // the mask shatters in its slot
    const k = h.age / h.life;
    const x = HEARTS_X + h.slot * step + h.dx * h.age, y = heartsTop(n) - 40 * h.age + 90 * h.age * h.age;
    drawHeart(ctx, x, y, cell, PALETTE.heart.full, true, 1 - k);
    ctx.globalAlpha = 1 - k; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1; // the crack
    ctx.beginPath(); ctx.moveTo(x + 3.5 * cell, y); ctx.lineTo(x + 2.5 * cell, y + 2.5 * cell); ctx.lineTo(x + 4 * cell, y + 3.5 * cell); ctx.lineTo(x + 3 * cell, y + 6 * cell); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// A level-up says what it gave (cycle 1, C1c; Vampire Survivors and Brotato make a level-up loud): "+4% DMG" rises from the
// level for LEVEL_POP_SECONDS and the level shows in the hero colour meanwhile. Drawing only: it watches player.level per world.
export const LEVEL_POP_SECONDS = 1.2;
const levelSeen = new WeakMap();
export function levelPop(world, t) {
  const lv = world.player.level, seen = levelSeen.get(world);
  if (!seen || lv < seen.lv) { levelSeen.set(world, { lv, at: -Infinity, gain: 0 }); return null; } // a new run starts quiet
  if (lv > seen.lv) Object.assign(seen, { gain: Math.round((levelStats(lv).damagePct - levelStats(seen.lv).damagePct) * 100), lv, at: t });
  const k = (t - seen.at) / LEVEL_POP_SECONDS;
  return k >= 0 && k < 1 ? { k, text: `+${seen.gain}% DMG` } : null;
}

// Today's three layer tiles (hit-word deduction D2): "?" until the first hit on that layer (a specimen or the boss) reads it,
// then the layer's name in its colour, the word's tone deciding the text (green VULNERABLE, grey RESISTED). Off in endless.
export function layerTiles(world) {
  if (world.endless || !world.day?.key) return null;
  return ALL_BOSS_LAYERS[bossForDay(world.day.key)].map((layer) => {
    const tone = world.layerReads?.[layer] ?? null;
    const glyph = LAYER_GLYPHS[layer] ?? "";
    return { layer, glyph, label: tone ? `${glyph} ${layer.toUpperCase()}` : "?", tone };
  });
}

// The boss strip (Mathew 2026-11-16: the bar and the layer tiles ran opposite ways and both felt thin; no new screens). One row does both:
// on depths 1-5 its three frames are the intel tiles ("?" until a hit reads the layer, then its name in the read's colour); when the
// boss arrives the same frames fill with its health, so what you learned is what you now break. Hollow Knight and Hades keep one boss
// bar; Monster Hunter's weak-point icons sit on the monster's own readout rather than a second panel.
//   bossStrip(world) -> [{ layer, label, tone, colour, state: "intel" | "broken" | "active" | "waiting", fill }] in layer order, or null
export function bossStrip(world) {
  const boss = world.enemies.find((e) => e.type === "boss" && e.boss && !e.dead);
  const layers = boss ? BOSS_LAYERS[boss.boss.strainId] ?? ["plating", "barrier", "flesh"] : layerTiles(world)?.map((t) => t.layer);
  if (!layers) return null;
  const cur = boss ? boss.boss.phaseIndex : -1, frac = boss ? Math.max(0, boss.hp / boss.maxHp) : 0;
  return layers.map((layer, i) => {
    const tone = world.layerReads?.[layer] ?? null, known = !!boss || !!tone;
    return { layer, tone, colour: LAYER_COLOURS[layer] ?? TEXT, label: known ? `${LAYER_GLYPHS[layer] ?? ""} ${layer.toUpperCase()}`.trim() : "?",
      state: !boss ? "intel" : i < cur ? "broken" : i === cur ? "active" : "waiting", fill: !boss || i < cur ? 0 : i === cur ? frac : 1 };
  });
}

// The damage ghost: the active layer's lost health lingers red, then slides down to the fill (Street Fighter's and Dark Souls' bars).
function bossGhost(world, boss, frac) {
  const cur = boss.boss.phaseIndex;
  let g = bossGhostState.get(boss);
  if (!g || g.phase !== cur) { g = { phase: cur, frac, lag: frac, timer: 0, lastT: world.t }; bossGhostState.set(boss, g); }
  const dt = Math.max(0, Math.min(0.1, world.t - (g.lastT ?? world.t)));
  g.lastT = world.t;
  if (frac < g.frac) { g.lag = Math.max(g.frac, g.lag); g.timer = 0.35; }
  g.frac = frac;
  if (g.timer > 0) g.timer -= dt;
  else if (g.lag > frac) g.lag = Math.max(frac, g.lag - dt * 0.8);
  return g.lag;
}

// Code-drawn until its art lands (art brief A7: ui/hud/boss_strip frame, layer fills, crack). Each frame: ink edge, dark well, a bevelled
// fill in the layer's counter colour with quarter notches; a resisted read hatches grey, a broken layer shows a crack, the active one
// glints. A layer break flashes its frame white for the break beat.
const STRIP_FILL = { plating: 0, barrier: 1, flesh: 2, swarm: 3 }; // boss_strip_fill's frame per layer (art brief A7)
// HUD art placed by its top-left corner at 1 art px per HUD unit, whatever anchor its sheet carries. false when the art isn't loaded.
function hudArt(ctx, name, frame, left, top, alpha = 1) {
  const sh = getSheet(name);
  return !!sh && drawSprite(ctx, name, frame, left + sh.anchor[0], top + sh.anchor[1], { scale: HUD_ART, alpha });
}
function drawBossStrip(ctx, world) {
  const segs = bossStrip(world);
  if (!segs || segs[0].state === "intel") return; // the bar is the boss's: nothing before it arrives
  const { y, h, gap } = STRIP, seg = (STRIP.w - 2 * gap) / 3, boss = world.enemies.find((e) => e.type === "boss" && e.boss && !e.dead);
  const lag = boss ? bossGhost(world, boss, Math.max(0, boss.hp / boss.maxHp)) : 0, bb = breakBeat(world);
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(6);
  segs.forEach((s, i) => {
    const x = Math.round(bossSegmentX(i, seg, gap)), w = Math.round(seg);
    const framed = hudArt(ctx, "ui/hud/boss_strip_frame", 0, x - 1, y - 1); // art A7: the bezel and its dark well
    if (!framed) { ctx.fillStyle = PALETTE.ink; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = PALETTE.shade; ctx.fillRect(x, y, w, h); }
    if (s.state === "intel" && s.tone) { ctx.globalAlpha = 0.35; ctx.fillStyle = s.colour; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; ctx.fillRect(x, y + h - 2, w, 2); }
    if (s.state === "active" && lag > s.fill) { ctx.fillStyle = PALETTE.danger; ctx.fillRect(x, y, Math.round(w * lag), h); }
    if (s.fill > 0) {
      const fw = Math.max(1, Math.round(w * s.fill));
      ctx.globalAlpha = s.state === "waiting" ? 0.5 : 1;
      ctx.fillStyle = s.colour; ctx.fillRect(x, y, fw, h);
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, fw, h); ctx.clip(); ctx.globalCompositeOperation = "overlay"; // the layer's grey texture (art A7) shades its colour, cropped to the health left
      const textured = hudArt(ctx, "ui/hud/boss_strip_fill", STRIP_FILL[s.layer] ?? 0, x, y);
      ctx.restore();
      if (!textured) {
        ctx.fillStyle = PALETTE.flash; ctx.globalAlpha *= 0.35; ctx.fillRect(x, y, fw, 2); // the bevel: lit top edge
        ctx.globalAlpha = 0.3; ctx.fillStyle = PALETTE.ink; ctx.fillRect(x, y + h - 2, fw, 2); // and shaded foot
      }
      ctx.globalAlpha = 1;
      if (s.state === "active") { const gx = x + ((world.t * 60) % (w + 24)) - 12; if (gx > x && gx < x + fw - 3 && !hudArt(ctx, "ui/hud/boss_strip_glint", 0, gx, y, 0.7)) { ctx.globalAlpha = 0.45; ctx.fillStyle = PALETTE.flash; ctx.fillRect(gx, y + 2, 3, h - 4); ctx.globalAlpha = 1; } }
    }
    ctx.globalAlpha = 0.35; ctx.fillStyle = PALETTE.ink;
    if (!framed) for (let q = 1; q < 4; q++) ctx.fillRect(x + Math.round(w * q / 4), y, 1, h); // quarter notches (the art's bezel has its own)
    ctx.globalAlpha = 1;
    if (s.tone === "resist" && s.state !== "broken") { // armoured against you: grey hatching over the frame
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.strokeStyle = PALETTE.missed; ctx.globalAlpha = 0.45; ctx.lineWidth = 1;
      for (let d = -h; d < w; d += 5) { ctx.beginPath(); ctx.moveTo(x + d, y + h); ctx.lineTo(x + d + h, y); ctx.stroke(); }
      ctx.restore();
    }
    if (s.state === "broken" && hudArt(ctx, "ui/hud/boss_strip_crack", 3, x, y)) { /* the settled crack (art A7) */ }
    else if (s.state === "broken") { ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + w * 0.3, y); ctx.lineTo(x + w * 0.45, y + h * 0.6); ctx.lineTo(x + w * 0.38, y + h); ctx.moveTo(x + w * 0.45, y + h * 0.6); ctx.lineTo(x + w * 0.62, y + h * 0.4); ctx.stroke(); }
    const justBroke = bb && s.state === "broken" && i === segs.findIndex((q) => q.state === "active") - 1;
    if (justBroke && hudArt(ctx, "ui/hud/boss_strip_shatter", Math.min(4, Math.floor(bb.k * 5)), x - 1, y - 1)) { /* the shatter beat (art A7) */ }
    else if (justBroke) { ctx.globalAlpha = 0.8 * (1 - bb.k); ctx.fillStyle = PALETTE.flash; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.globalAlpha = 1; }
    if (s.state === "active") { ctx.strokeStyle = s.colour; ctx.lineWidth = 1; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(world.t * 6); ctx.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); ctx.globalAlpha = 1; }
    const tc = s.state === "broken" ? PALETTE.term.dim : s.tone === "strong" ? PALETTE.done : s.tone === "resist" ? PALETTE.missed : s.state === "intel" && !s.tone ? PALETTE.term.dim : PALETTE.flash;
    outlined(ctx, s.label, x + w / 2, y + h / 2 + 0.5, tc, 6);
  });
  ctx.restore();
}

// The boss's arrival (boss-to-ending design §3 beats 1-2; Hollow Knight cuts the music before the boss shows, Hades names it with a band).
// The warning: the quiet BOSS_AT seconds before a boss spawns, k 0..1 on fight time. null otherwise.
export function bossWarning(world) {
  if (world.state !== "fight" || world.bossSpawned || !world.plan?.spawns?.some((s) => s.type === "boss") || world.tierT >= BOSS_AT) return null;
  return { k: world.tierT / BOSS_AT };
}

// The entrance band (playtesters 2026-11-03: "flash the boss's name"): the strain's name and its layer order on the entrance cue's own
// clock, k 0..1. It slides in, holds, then slides off as the fight resumes. null outside the entrance cue.
// The variant's name on the boss card waits for a first clear (viral loop V7, disclosure.js); main.js sets it, tools see everything.
let showVariant = true;
export const setVariantShown = (on) => { showVariant = !!on; };
export function bossCard(world) {
  const cue = world.cue;
  if (world.state !== "cue" || cue?.kind !== "entrance") return null;
  const e = world.enemies.find((q) => q.type === "boss" && q.boss && !q.dead);
  if (!e) return null;
  const id = e.boss.strainId;
  return { k: 1 - cue.left / cue.total, name: STRAIN_NAMES[id] ?? "THE BOSS", epithet: EPITHETS[id] ?? null, layers: (ALL_BOSS_LAYERS[id] ?? []).map((l) => l.toUpperCase()), mutation: showVariant ? e.boss.mutation?.name ?? null : null };
}

// The camera during the entrance: eased from where it is to the boss over the first 30% of the cue, held, and eased back over the last 25%,
// so the fight resumes on the diver. The view stays inside the arena (a boss in a corner sits off-centre). Returns the camera to draw with;
// the follow camera itself is untouched. view (optional, computeView) gives the visible span; without it the boss is centred.
export function entranceCam(cam, world, view) {
  const card = bossCard(world);
  if (!card) return cam;
  const boss = world.enemies.find((q) => q.type === "boss" && !q.dead), k = card.k;
  const w = ease(Math.min(1, k / 0.3, (1 - k) / 0.25));
  const inside = (c, half, size) => (half * 2 >= size ? size / 2 : Math.min(size - half, Math.max(half, c)));
  const bx = view ? inside(boss.x, view.cw / view.scale / 2, ARENA.w) : boss.x, by = view ? inside(boss.y, view.ch / view.scale / 2, ARENA.h) : boss.y;
  return { x: cam.x + (bx - cam.x) * w, y: cam.y + (by - cam.y) * w };
}

// The warning: the screen dims and CONTAINMENT BREACH blinks twice, in step with the klaxon (src/sound/recipes.js cue.warning).
function drawBossWarning(ctx, world, view) {
  const w = bossWarning(world);
  if (!w) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.45 * Math.min(1, w.k * 3); ctx.fillStyle = PALETTE.ink; ctx.fillRect(0, 0, view.cw, view.ch);
  ctx.restore();
  if ((w.k * 2) % 1 > 0.6) return;
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(30);
  outlined(ctx, "CONTAINMENT BREACH", HUD_W / 2, HUD_H * 0.3, PALETTE.siren, 30);
  ctx.restore();
}

// The band: full width, ink with crit-coloured rules, SPECIMEN over the strain name, its epithet and its layers, and under
// them the day's mutation in danger yellow (movesets design §5.1, §5.3), so a player knows what is new today.
function drawBossCard(ctx, world) {
  const card = bossCard(world);
  if (!card) return;
  const { k } = card, x = k < 0.15 ? -HUD_W * (1 - ease(k / 0.15)) : k > 0.8 ? HUD_W * ease((k - 0.8) / 0.2) : 0, y = HUD_H * 0.3;
  const top = -80, bottom = card.mutation ? 74 : 50;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.88; ctx.fillStyle = PALETTE.ink; ctx.fillRect(0, top, HUD_W, bottom - top);
  ctx.globalAlpha = 1; ctx.fillStyle = PALETTE.crit; ctx.fillRect(0, top, HUD_W, 2); ctx.fillRect(0, bottom - 2, HUD_W, 2);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = font(12); outlined(ctx, "SPECIMEN", HUD_W / 2, -66, TEXT, 12);
  let size = 34; // long names (THE PRISM CORE, THE RIME STALKER) shrink to fit the band
  for (ctx.font = font(size); size > 22 && ctx.measureText(card.name).width > HUD_W - 24; ) ctx.font = font(--size);
  outlined(ctx, card.name, HUD_W / 2, -36, PALETTE.crit, size);
  if (card.epithet) { ctx.font = font(14); outlined(ctx, card.epithet, HUD_W / 2, -4, TEXT, 14); }
  ctx.font = font(14); outlined(ctx, card.layers.join(" · "), HUD_W / 2, 26, TEXT, 14);
  if (card.mutation) { ctx.font = font(18); outlined(ctx, card.mutation, HUD_W / 2, 54, PALETTE.danger, 18); }
  ctx.restore();
}

// A layer break's beat (design §3 beat 3; Hades pauses on a phase change, Cuphead's bosses stagger): on the break cue's own clock, k 0..1,
// with the layer that broke and the one now showing. null outside the break cue.
export function breakBeat(world) {
  const cue = world.cue, b = world.breakFx;
  if (world.state !== "cue" || cue?.kind !== "break" || !b) return null;
  return { k: 1 - cue.left / cue.total, ...b };
}

// The broken layer flies off: 14 shards in its colour from where the boss stood, fast then slowing, fading out.
function drawBreakShards(ctx, world) {
  const bb = breakBeat(world);
  if (!bb) return;
  const col = LAYER_COLOURS[bb.layer] ?? PALETTE.flash, u = 1 - (1 - bb.k) * (1 - bb.k);
  const bc = getSheet("fx/boss_call"); // the boss calls its pack in (they arrive as the beat ends): played once over the beat
  if (bc) drawSprite(ctx, "fx/boss_call", Math.min(bc.frames - 1, Math.floor(bb.k * bc.frames)), bb.x, bb.y, { scale: 2.5 });
  ctx.save();
  ctx.fillStyle = col; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39996, d = 20 + (60 + (i % 3) * 25) * u, s = 4 + (i % 4);
    ctx.globalAlpha = 1 - bb.k * bb.k;
    ctx.save();
    ctx.translate(bb.x + Math.cos(a) * d, bb.y + Math.sin(a) * d); ctx.rotate(a + bb.k * 6);
    ctx.beginPath(); ctx.moveTo(-s, -s / 2); ctx.lineTo(s, 0); ctx.lineTo(-s / 2, s); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

const BOSS_BAR_Y = STRIP.y + STRIP.h; // the break name drops under the boss strip

// The layer now showing flashes under the boss bar, three blinks in its colour.
function drawBreakName(ctx, world) {
  const bb = breakBeat(world);
  if (!bb || !bb.next || (bb.k * 3) % 1 > 0.7) return;
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(20);
  outlined(ctx, bb.next.toUpperCase(), HUD_W / 2, BOSS_BAR_Y + 26, LAYER_COLOURS[bb.next] ?? TEXT, 20);
  ctx.restore();
}

// The entrance shockwave: two rings out to SHOCK_RADIUS from the boss once the camera has arrived (k 0.25 to 0.65; the grunts were pushed as it spawned).
function drawShockwave(ctx, world) {
  const card = bossCard(world);
  if (!card || card.k < 0.25 || card.k >= 0.65) return;
  const boss = world.enemies.find((q) => q.type === "boss" && !q.dead), u = (card.k - 0.25) / 0.4;
  ctx.save();
  ctx.strokeStyle = PALETTE.flash;
  for (const lag of [0, 0.25]) {
    const v = Math.max(0, (u - lag) / (1 - lag));
    if (v <= 0) continue;
    ctx.globalAlpha = 0.7 * (1 - v); ctx.lineWidth = 6 * (1 - v) + 1;
    circle(ctx, boss.x, boss.y, boss.radius + (SHOCK_RADIUS - boss.radius) * ease(v)); ctx.stroke();
  }
  ctx.restore();
}

const bossGhostState = new WeakMap();

// Picks banked this floor (viral loop V6): a pod capsule clipped on, and how many, after the level. They open at the floor's end.
// A pickup (fx.bankAt) pops it: a quick swell and a glow, so the eye follows the pod from the deck to the HUD.
function drawBanked(ctx, x, n, fx) {
  const since = fx?.bankAt != null ? fx.t - fx.bankAt : Infinity, k = since < PICKUP.hudPop ? 1 - since / PICKUP.hudPop : 0;
  ctx.save(); ctx.translate(x + 4, LEVEL_MID); ctx.scale(1 + 0.6 * k * k, 1 + 0.6 * k * k); ctx.translate(-(x + 4), -LEVEL_MID);
  if (k > 0) { ctx.shadowColor = PALETTE.pod.main; ctx.shadowBlur = 10 * k; }
  const y = LEVEL_MID - 6, pod = getSheet("hope/pod_closed");
  hudTag(ctx, x - 5, LEVEL_MID - 11, 48, 22); // a steel tag in the panels' style, so the counter belongs to the HUD (Mathew 2026-11-20: "unfinished")
  if (pod) drawSprite(ctx, "hope/pod_closed", 0, x + 7, LEVEL_MID, { scale: 26 / (pod.frameW * SPRITE_K) }); // the sheet drawn 26 units across; the pod itself is about half of it
  else {
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(x - 1, y - 1, 10, 14);
    ctx.fillStyle = PALETTE.pod.main; ctx.fillRect(x, y, 8, 12);
    ctx.fillStyle = PALETTE.pod.deep; ctx.fillRect(x + 1, y + 4, 6, 1); ctx.fillRect(x + 1, y + 7, 6, 1); // the pod's bands
  }
  ctx.shadowBlur = 0;
  outlined(ctx, `x${n}`, x + 18, LEVEL_MID, PALETTE.pod.main, 12);
  ctx.restore();
}

const HUD_ART = 1 / SPRITE_K; // HUD art is drawn 1 art px per HUD unit (drawSprite's default is the arena's SPRITE_K)

// The floor clock for the right panel: counts down on depths 1-5 (red in the surge), up in endless, BOSS on the boss floor.
function hudClock(world) {
  if (world.intro) return null;
  if (countdownFrac(world) === null) return { text: "BOSS", colour: PALETTE.siren };
  const left = world.endless ? world.endlessT : TIER_SECONDS - world.tierT, surge = !world.endless && phaseAt(world.tier, world.tierT) === "surge";
  return { text: formatTime(world.endless ? Math.floor(left) : Math.ceil(Math.max(0, left))), colour: surge ? PALETTE.siren : undefined };
}

function drawHud(ctx, world, fx) {
  drawPanels(ctx, world, hudClock(world), fx, heartsRowEnd(ctx, world)); // fx.chain (main.js's last stage change) pops the chain plaque
  drawHearts(ctx, world, fx);
  ctx.textAlign = "left"; ctx.textBaseline = "middle"; // only while they matter: a level's gain and banked picks, under the panels
  const pop = levelPop(world, fx?.t ?? world.t);
  if (pop) { ctx.globalAlpha = 1 - pop.k; outlined(ctx, pop.text, HEARTS_X, LEVEL_MID - 6 * pop.k, PALETTE.hero.hi, 12); ctx.globalAlpha = 1; }
  if (world.banked?.length) drawBanked(ctx, HEARTS_X, world.banked.length, fx);
  ctx.textBaseline = "top";
  drawChallengeHud(ctx, world);
  if (!world.intro) drawBossStrip(ctx, world);
  drawBreakName(ctx, world);
  drawBossCard(ctx, world);
}

// The visible arena rect for a view and camera, grown by `pad` units.
function visibleRect(view, cam, pad) {
  const hw = view.cw / view.scale / 2 + pad, hh = view.ch / view.scale / 2 + pad;
  return { x0: cam.x - hw, y0: cam.y - hh, x1: cam.x + hw, y1: cam.y + hh };
}
const inRect = (r, o) => o.x >= r.x0 && o.x <= r.x1 && o.y >= r.y0 && o.y <= r.y1;

// The middle of the live boss's body, which depth.js lights like the hero (boss movesets design §6); null without one.
function bossLight(world) {
  const boss = world.enemies.find((e) => e.type === "boss" && e.boss && !e.boss.dead);
  if (!boss) return null;
  const sheet = bossIdleSheet(boss);
  return { x: boss.x, y: boss.y - (sheet ? bossMid(sheet, bossBodyScale(sheet)) : 0) };
}

// The arena, camera-transformed and clipped to ARENA. Things outside the visible rect plus CULL units are skipped.
function drawWorld(ctx, world, view, pool, fx, shake, cam) {
  const s = view.scale, r = visibleRect(view, cam, CULL);
  ctx.setTransform(s, 0, 0, s, view.cw / 2 - cam.x * s + (shake ? shake.x * s : 0), view.ch / 2 - cam.y * s + (shake ? shake.y * s : 0));
  ctx.fillStyle = PALETTE.world.deep; ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, ARENA.w, ARENA.h); ctx.clip();
  if (fx) fxDraw(ctx, fx, world, "floor", r);
  drawDepth(ctx, world, cam, view, world.t, bossLight(world));
  drawHeroPool(ctx, world);
  drawGrates(ctx, world);
  drawEffects(ctx, world);
  drawPassives(ctx, world);
  drawMarkers(ctx, world);
  drawTentacles(ctx, world, "floor");
  drawWarden(ctx, world, "floor");
  drawLens(ctx, world, "floor");
  drawEndlessBosses(ctx, world, "floor");
  const enemies = world.enemies.filter((e) => inRect(r, e));
  ctx.save();
  ctx.fillStyle = PALETTE.world.abyss;
  ctx.globalAlpha = 0.35;
  if (world.player && world.player.hp > 0) {
    ctx.save(); ctx.translate(world.player.x, world.player.y + 11); ctx.scale(1, 0.45);
    circle(ctx, 0, 0, 11); ctx.fill(); ctx.restore();
  }
  for (const e of enemies) {
    if (e.dead) continue;
    // Ground contact shadow anchored directly beneath sprite feet baseline (e.y + 2); the boss's at its scaled feet, as wide as its body
    const bossSheet = e.type === "boss" && bossIdleSheet(e);
    const shadowY = e.y + (bossSheet ? bossFeet(bossSheet, bossBodyScale(bossSheet)) : 2.5), shadowR = bossSheet ? BOSS_BODY * 0.4 : e.radius;
    const strideSquash = (e.mode === "windup" || e.mode === "attack") ? 1.15 : 1 + 0.08 * Math.cos(((e.x + e.y) * 0.1) + world.t * 8);
    ctx.save();
    ctx.translate(e.x, shadowY);
    ctx.scale(strideSquash, 0.42);
    // Outer penumbra
    ctx.fillStyle = PALETTE.world.abyss;
    ctx.globalAlpha = 0.42;
    circle(ctx, 0, 0, shadowR * 0.95);
    ctx.fill();
    // Inner dense occlusion core
    ctx.globalAlpha = 0.35;
    circle(ctx, 0, 0, shadowR * 0.58);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  const ea = getSheet("fx/elite_aura");
  if (ea) for (const e of enemies) if (e.elite && !e.dead) drawSprite(ctx, "fx/elite_aura", frameAt(ea, world.t), e.x, e.y + 2, { scale: (e.radius * 2.6) / (ea.frameW * SPRITE_K) });
  drawWalls(ctx, world);
  drawProps(ctx, world);
  drawFuses(ctx, world);
  if (world.introDoor) drawSprite(ctx, world.introDoor.sprite || "world/wall_d6_door", 0, world.introDoor.x, world.introDoor.y, { scale: 2 });
  const stagger = breakBeat(world); // the boss staggers through its break: a shake that dies away
  for (const e of enemies) {
    if (!(stagger && e.type === "boss")) { drawEnemy(ctx, world, e); continue; }
    const j = 4 * (1 - stagger.k);
    ctx.save(); ctx.translate(Math.sin(stagger.k * 70) * j, Math.cos(stagger.k * 55) * j * 0.5); drawEnemy(ctx, world, e); ctx.restore();
  }
  drawBossFall(ctx, world);
  drawShockwave(ctx, world);
  drawBreakShards(ctx, world);
  drawTentacles(ctx, world, "body");
  drawWarden(ctx, world, "body");
  drawLens(ctx, world, "body");
  drawEndlessBosses(ctx, world, "body");
  const shots = world.shots.filter((q) => inRect(r, q)), enemyShots = world.enemyShots.filter((q) => inRect(r, q));
  const els = [...buildElements(world.owned)].sort(), power = shotPower(world), echo = hasEcho(world.owned);
  ctx.save(); ctx.globalCompositeOperation = "lighter"; // shots light the water around them in their element's colour (visual overhaul V2)
  for (let i = 0; i < Math.min(shots.length, SHOT_GLOW.max); i++) {
    const q = shots[i], stamp = glowStamp(els.length ? ELEMENT_COLOUR[els[(q.n ?? 0) % els.length]] : PALETTE.hero.hi), r = SHOT_GLOW.r * power;
    if (!stamp) break;
    ctx.globalAlpha = SHOT_GLOW.alpha; ctx.drawImage(stamp, q.x - r, q.y - r, r * 2, r * 2);
  }
  ctx.restore();
  for (const q of shots) { // trail first: the build's element for this dart (same cycle as combat), longer with pierce and bounce, wider with level
    const sp = Math.hypot(q.vx, q.vy) || 1, spec = q.spec, colour = els.length ? ELEMENT_COLOUR[els[(q.n ?? 0) % els.length]] : PALETTE.hero.hi;
    const burst = spec?.weaponId === "plasma-pistol";
    const len = spec?.weaponId === "bolt-sniper" ? Math.min(90, Math.hypot(q.x - (q.ox ?? q.x), q.y - (q.oy ?? q.y))) * power // the sniper's tracer streak back toward the muzzle
      : burst ? Math.min(PISTOL_ROUND.trail, Math.hypot(q.x - (q.ox ?? q.x), q.y - (q.oy ?? q.y))) * power // a tracer from the muzzle, like a machine gun's
      : (12 + 6 * ((spec?.pierce ?? 0) + (spec?.bounce ?? 0)) + (spec?.body === "shard" ? -4 : 0)) * power;
    const w = (burst ? PISTOL_ROUND.width : Math.min(3, (spec?.width ?? 6) * (spec?.visual?.scale ?? 1.5) / 5)) * power;
    const nx = q.vx / sp, ny = q.vy / sp;
    const px = -ny, py = nx;
    // The element's trail sheet (visual overhaul V3, Gemini's fx/trail_<element>): anchored at the dart, stretched back to the trail's length.
    // The burst pistol and the sniper keep their own tracers. Phase-offset per dart so a volley's trails don't flicker in step.
    const el = els.length ? els[(q.n ?? 0) % els.length] : "kinetic", trail = // no element: the plain dart is kinetic (combat.js), a brass streak
      el && !burst && spec?.weaponId !== "bolt-sniper" && getSheet(`fx/trail_${el}`);
    if (trail) {
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.vy, q.vx));
      drawSprite(ctx, `fx/trail_${el}`, frameAt(trail, world.t + (q.n ?? 0) * 0.07), 0, 0, { scale: Math.max(1, len / (trail.frameW * SPRITE_K)) }); // never under 1:1, so the pixel art stays crisp
      ctx.restore();
      continue;
    }
    ctx.save();
    // Tapered aerodynamic plasma lance trail (eliminates chunky pill capsule)
    ctx.globalAlpha = 0.45; ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(q.x + nx * 2, q.y + ny * 2);
    ctx.lineTo(q.x - nx * len - px * (w * 0.8), q.y - ny * len - py * (w * 0.8));
    ctx.lineTo(q.x - nx * len * 0.75, q.y - ny * len * 0.75);
    ctx.lineTo(q.x - nx * len + px * (w * 0.8), q.y - ny * len + py * (w * 0.8));
    ctx.closePath();
    ctx.fill();
    // Bright razor-sharp white core beam
    ctx.globalAlpha = 0.95; ctx.strokeStyle = PALETTE.flash; ctx.lineWidth = Math.max(1, w * 0.6); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(q.x - nx * len * (burst ? 0.8 : 0.5), q.y - ny * len * (burst ? 0.8 : 0.5)); ctx.lineTo(q.x, q.y); ctx.stroke();
    if (burst) { // the hot head of the round: an additive glow, so a burst reads as a stream of bright tracers
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.55; ctx.fillStyle = PISTOL_ROUND.glow;
      circle(ctx, q.x, q.y, PISTOL_ROUND.glowR * power); ctx.fill();
    }
    ctx.restore();
  }
  for (const q of shots) {
    const visual = q.spec?.visual || { sprite: "hero/shot_player", scale: 1.5, colour: PALETTE.hero.hi };
    let spriteName = visual.sprite;
    if (q.spec?.weaponId === "plasma-pistol" && getSheet("hero/shot_plasma_pistol")) spriteName = "hero/shot_plasma_pistol";
    else if (q.spec?.weaponId === "plasma-rifle" && getSheet("hero/shot_plasma_rifle")) spriteName = "hero/shot_plasma_rifle";
    else if (q.spec?.weaponId === "trench-shotgun" && getSheet("hero/shot_trench_shotgun")) spriteName = "hero/shot_trench_shotgun";
    const dartAugs = [];
    if (world.owned?.has("rusty-hook") && getSheet("hero/shot_hook")) dartAugs.push("hero/shot_hook");
    if (world.owned?.has("toxic-drool") && getSheet("hero/shot_drool")) dartAugs.push("hero/shot_drool");
    if (world.owned?.has("smoldering-spit") && getSheet("hero/shot_spit")) dartAugs.push("hero/shot_spit");
    if (world.owned?.has("frostbite-fang") && getSheet("hero/shot_frost")) dartAugs.push("hero/shot_frost");
    if ((q.spec?.bounce > 0 || world.owned?.has("boing-bullets")) && getSheet("hero/shot_bounce")) dartAugs.push("hero/shot_bounce");
    if (q.spec?.pierce > 0 && getSheet("hero/shot_pierce")) dartAugs.push("hero/shot_pierce");
    if (dartAugs.length) spriteName = dartAugs[(q.n ?? 0) % dartAugs.length];
    if (q.spec?.body === "shard" && getSheet("hero/shot_shard")) spriteName = "hero/shot_shard";
    if (q.spec?.heavy && getSheet("hero/shot_heavy")) spriteName = "hero/shot_heavy"; // Deadeye Stance's slug
    const sheet = getSheet(spriteName);
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.vy, q.vx));
    const k = power * (q.spec?.heavy ? 1.6 : 1); // Deadeye Stance's heavy round reads bigger
    const body = () => {
      if (sheet) drawSprite(ctx, spriteName, frameAt(sheet, world.t), 0, 0, { scale: (spriteName === "hero/shot_player" ? visual.scale : spriteName === "hero/shot_plasma_pistol" ? PISTOL_ROUND.scale : 1) * k });
      else { ctx.fillStyle = visual.colour; circle(ctx, 0, 0, (q.spec?.width || 6) / 2 * k); ctx.fill(); }
    };
    if (echo && !drawLoop(ctx, "fx/echo_trail", -ECHO_GAP * power, 0, world.t)) { ctx.save(); ctx.globalAlpha = ECHO_ALPHA; ctx.translate(-ECHO_GAP * power, 0); body(); ctx.restore(); } // the ghost dart that strikes again (art hook fx/echo_trail)
    body();
    ctx.restore();
  }
  // High-visibility enemy danger projectiles with motion tracer trails
  for (const q of enemyShots) {
    const sp = Math.hypot(q.vx, q.vy) || 1;
    ctx.save(); ctx.lineCap = "round";
    ctx.globalAlpha = 0.45; ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(q.x - (q.vx / sp) * 14, q.y - (q.vy / sp) * 14); ctx.lineTo(q.x, q.y); ctx.stroke();
    ctx.globalAlpha = 0.8; ctx.strokeStyle = PALETTE.siren; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(q.x - (q.vx / sp) * 7, q.y - (q.vy / sp) * 7); ctx.lineTo(q.x, q.y); ctx.stroke();
    ctx.restore();
  }
  const es = getSheet("hero/shot_enemy");
  const cs = getSheet("boss/lens_crystal_shard");
  for (const q of enemyShots) {
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.vy, q.vx));
    const big = q.r ? 1 + (q.r - 3) / 6 : 1; // a boss shot is drawn as big as it hits (boss_moves.js BOSS_SHOT)
    if (big !== 1) ctx.scale(big, big);
    if (q.crystal && cs) {
      drawSprite(ctx, "boss/lens_crystal_shard", frameAt(cs, world.t), 0, 0, { scale: 1 });
    } else if (!es || !drawSprite(ctx, "hero/shot_enemy", frameAt(es, world.t), 0, 0, { scale: 1 })) {
      ctx.fillStyle = PALETTE.ink; circle(ctx, 0, 0, 5); ctx.fill();
      ctx.fillStyle = PALETTE.danger; circle(ctx, 0, 0, 3.5); ctx.fill();
      ctx.fillStyle = PALETTE.flash; circle(ctx, 1.5, 0, 1.5); ctx.fill();
    }
    ctx.restore();
  }
  const ds = getSheet("hero/hero_drone_companion");
  for (const h of world.helpers) {
    // 1. Dark ground drop shadow
    ctx.save();
    ctx.globalAlpha = 0.42; ctx.fillStyle = PALETTE.world.abyss;
    ctx.translate(h.x, h.y + 11); ctx.scale(1, 0.42);
    circle(ctx, 0, 0, 7); ctx.fill();
    ctx.restore();

    // 2. Trailing cavitation wake bubbles
    const flip = (h.vx ?? 0) < 0;
    if (Math.sin(world.t * 25 + (h.id || 0)) > 0.2) {
      const exhaustX = h.x + (flip ? 9 : -9), exhaustY = h.y + 2;
      ctx.save();
      ctx.fillStyle = PALETTE.hero.main; ctx.globalAlpha = 0.65;
      circle(ctx, exhaustX, exhaustY, 1.2); ctx.fill();
      ctx.restore();
    }

    // 3. The gunbot (playtest 2026-11-15: "very hard to tell what they're doing"): drawn 1.3x, faces its last target, kicks back 2 units
    // on each shot, and a mint ring under it runs down with its life, so each one reads as yours and you can see it leave.
    const since = world.t - (h.firedT ?? -1), aim = h.tx != null ? Math.atan2(h.ty - h.y, h.tx - h.x) : 0, kick = since < 0.08 ? 2 * (1 - since / 0.08) : 0;
    const bx = h.x - Math.cos(aim) * kick, by = h.y - Math.sin(aim) * kick, life = Math.min(1, h.life / GUNBOT_LIFE_SHOWN);
    ctx.save();
    ctx.globalAlpha = 0.35; ctx.strokeStyle = PALETTE.hero.main; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h.x, h.y, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.95; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(h.x, h.y, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * life); ctx.stroke();
    ctx.restore();
    const face = h.tx != null ? h.tx < h.x : flip;
    if (!ds || !drawSprite(ctx, "hero/hero_drone_companion", frameAt(ds, world.t), bx, by, { flip: face, scale: 1.3 })) {
      ctx.fillStyle = PALETTE.hero.hi; circle(ctx, bx, by, 5); ctx.fill();
    }
    if (since < 0.09) { // muzzle flash: a white core and a mint ring at the barrel, toward the target
      const mx = bx + Math.cos(aim) * 9, my = by + Math.sin(aim) * 9, u = since / 0.09;
      ctx.save(); ctx.globalAlpha = 1 - u; ctx.fillStyle = PALETTE.flash; circle(ctx, mx, my, 5 * (1 - u) + 2); ctx.fill();
      ctx.strokeStyle = PALETTE.hero.main; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(mx, my, 5 + 6 * u, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }
  drawBeam(ctx, world);
  drawHero(ctx, world);
  drawDashMeter(ctx, world);
  drawBubble(ctx, world);
  drawHealerDrone(ctx, world);
  drawFury(ctx, world);
  drawFrenzy(ctx, world);
  drawDashMythics(ctx, world);
  drawDefence(ctx, world);
  if (fx) fxDraw(ctx, fx, world, "over");
  if (pool) pool.draw(ctx);
  ctx.restore();
  if (world.deathT != null) { // the arena goes dark around the sinking diver, after a white hit-flash
    const d = deathPose(world.deathT);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.world.abyss; ctx.globalAlpha = d.screen; ctx.fillRect(0, 0, view.cw, view.ch);
    if (!fx?.noFlash) { ctx.fillStyle = PALETTE.flash; ctx.globalAlpha = d.white * 0.5; ctx.fillRect(0, 0, view.cw, view.ch); } // flashing off (settings, polish P10)
    ctx.globalAlpha = 1;
  }
}

const ARROW_INSET = 28, ARROW_SIZE = 14; // HUD units: clears the timer and the mute button's corner

// Arrows (canvas pixels) for off-screen targets: the live pod, hunt mark and drone (hope), elites, a brood and the boss (danger).
export function edgeArrows(world, cam, view) {
  const targets = [];
  if (world.pod) targets.push([podPos(world.pod), "pod"]);
  if (world.vip) targets.push([world.vip, "hope"]);
  if (world.challenge?.type === "collector" && world.challenge.status === "active" && world.challenge.canisters) {
    for (const q of world.challenge.canisters) {
      if (!q.taken) targets.push([q, "pod"]);
    }
  }
  for (const e of world.enemies) {
    if (e.type === "marked") targets.push([e, "hope"]);
    else if (e.type === "boss" || e.elite || e.type === "brood") targets.push([e, "danger"]); // the brood: it sits far off and must be swum to
  }
  const inset = ARROW_INSET * view.hud.scale, top = view.hud.oy + (HUD_ROW_H + 14) * view.hud.scale; // below the HUD row
  const cx = view.cw / 2, cy = view.ch / 2, hx = cx - inset, out = [];
  for (const [t, tone] of targets) {
    const s = worldToScreen(view, cam, t.x, t.y), dx = s.x - cx, dy = s.y - cy;
    if (Math.abs(dx) <= cx && Math.abs(dy) <= cy) continue;
    const k = Math.min(hx / Math.abs(dx), (dy < 0 ? cy - top : cy - inset) / Math.abs(dy));
    out.push({ x: cx + dx * k, y: cy + dy * k, angle: Math.atan2(dy, dx), tone });
  }
  return out;
}

function drawArrows(ctx, world, view, cam) {
  const pulse = 1 + 0.25 * Math.max(0, Math.sin(world.t * 8)); // hope arrows (pods, the drone) beat so they are hard to miss
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const a of edgeArrows(world, cam, view)) {
    const r = (a.tone === "pod" ? ARROW_SIZE * 1.8 * pulse : a.tone === "hope" ? ARROW_SIZE * 1.5 * pulse : ARROW_SIZE) * view.hud.scale / 2;
    ctx.save();
    ctx.translate(a.x, a.y); ctx.rotate(a.angle);
    ctx.fillStyle = a.tone === "danger" ? PALETTE.danger : a.tone === "pod" ? PALETTE.pod.main : PALETTE.hope.orange;
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3; ctx.lineJoin = "miter";
    ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(-r, -r * 0.8); ctx.lineTo(-r, r * 0.8); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.restore();
  }
}

// HUD, challenge HUD, floor rhythm and cue card on the 360-wide screen-space HUD strip.
function drawScreen(ctx, world, view, cam, fx) {
  drawArrows(ctx, world, view, cam);
  const { scale, ox, oy } = view.hud;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  ctx.save();
  drawHud(ctx, world, fx);
  drawRhythm(ctx, world, view);
  drawEdgePulse(ctx, world, view);
  drawCueCard(ctx, world, view);
  drawBossWarning(ctx, world, view);
  drawKillStamp(ctx, world, view, fx);
  drawDeathStamp(ctx, world);
  ctx.restore();
  const black = introDeathFade(world);
  if (black != null) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = PALETTE.ink; ctx.globalAlpha = black; ctx.fillRect(0, 0, view.cw, view.ch); ctx.globalAlpha = 1; }
}

// The boss-kill beat (boss-to-ending design §3 beat 4; Hades' slow last hit, Cuphead's KNOCKOUT): phases on the kill cue's own clock.
// freeze: the boss flashes white where it died; crack: it shakes as seams open in its layers' colours; burst: rings and shards in
// those colours, the body gone; stamp: silence, then NEUTRALISED, held to the end under the choice. null outside the kill cue.
const KILL_CRACK = 0.16, KILL_BURST = 0.45, KILL_STAMP = KILL_STAMP_AT; // the kill sound in audio.js keeps step with these
export function killBeat(world) {
  const cue = world.cue;
  if (world.state !== "cue" || cue?.kind !== "kill") return null;
  const k = Math.min(1, Math.max(0, (cue.total - cue.left) / cue.total));
  const phase = k < KILL_CRACK ? "freeze" : k < KILL_BURST ? "crack" : k < KILL_STAMP ? "burst" : "stamp";
  return {
    phase, k, body: k < KILL_BURST,
    crack: Math.min(1, Math.max(0, (k - KILL_CRACK) / (KILL_BURST - KILL_CRACK))),
    burst: Math.min(1, Math.max(0, (k - KILL_BURST) / (KILL_STAMP - KILL_BURST))),
    stamp: Math.min(1, Math.max(0, (k - KILL_STAMP) / 0.08)),
  };
}

function drawBossFall(ctx, world) {
  const kb = killBeat(world), b = world.bossFall;
  if (!kb || !b) return;
  const layers = (b.boss?.strainId && BOSS_LAYERS[b.boss.strainId]) || ["plating", "barrier", "flesh"];
  const col = (i) => LAYER_COLOURS[layers[i % layers.length]] || PALETTE.mutant[5], r = b.radius;
  if (kb.body) {
    const j = kb.phase === "crack" ? kb.crack * 3 : 0, a = kb.k * 90; // the shake grows as it cracks
    ctx.save();
    ctx.translate(Math.sin(a) * j, Math.cos(a * 1.3) * j);
    drawEnemy(ctx, world, { ...b, dead: false, hp: 1, boss: b.boss && { ...b.boss, dead: true } }); // dead boss state: no layer overlay
    ctx.globalCompositeOperation = "lighter"; // a glow from the core, brightest in the freeze, swelling as it cracks
    const glow = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r * (1 + 0.4 * kb.crack));
    glow.addColorStop(0, PALETTE.flash); glow.addColorStop(1, "transparent");
    ctx.globalAlpha = kb.phase === "freeze" ? 0.55 : 0.2 + 0.4 * kb.crack; ctx.fillStyle = glow;
    circle(ctx, b.x, b.y, r * (1 + 0.4 * kb.crack)); ctx.fill();
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let i = 0; i < 7; i++) { // seams from the core out, one layer colour each, with a white-hot line inside
      const ang = i * 2.399 + 0.4, len = r * 1.25 * kb.crack;
      const mx = b.x + Math.cos(ang) * len * 0.55 + Math.cos(ang + 0.6) * len * 0.15, my = b.y + Math.sin(ang) * len * 0.55 + Math.sin(ang + 0.6) * len * 0.15;
      for (const [w, c] of [[5, col(i)], [1.8, PALETTE.flash]]) {
        ctx.lineWidth = w; ctx.strokeStyle = c;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(mx, my); ctx.lineTo(b.x + Math.cos(ang) * len, b.y + Math.sin(ang) * len); ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }
  if (kb.burst >= 1) return;
  const e = 1 - (1 - kb.burst) ** 2;
  ctx.save();
  for (let i = 0; i < 3; i++) { // three rings, one per layer
    ctx.globalAlpha = (1 - kb.burst) * 0.9; ctx.strokeStyle = col(i); ctx.lineWidth = 4 * (1 - kb.burst) + 1;
    circle(ctx, b.x, b.y, r * (0.8 + (4 + i * 1.5) * e)); ctx.stroke();
  }
  for (let i = 0; i < 18; i++) { // shards fly out and fall away
    const ang = i * 2.399, d = r * (0.6 + (5 + (i % 4)) * e), sz = 5 * (1 - kb.burst) + 1.5;
    ctx.globalAlpha = 1 - kb.burst; ctx.fillStyle = col(i);
    ctx.save(); ctx.translate(b.x + Math.cos(ang) * d, b.y + Math.sin(ang) * d); ctx.rotate(ang + kb.burst * 6);
    ctx.fillRect(-sz, -sz / 2, sz * 2, sz); ctx.restore();
  }
  ctx.restore();
}

// Screen space: the burst's white flash, then the dim and the NEUTRALISED stamp in the autopsy's green ink.
function drawKillStamp(ctx, world, view, fx) {
  const kb = killBeat(world);
  if (!kb) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (kb.phase === "burst" && !fx?.noFlash) { ctx.globalAlpha = Math.max(0, 0.8 - kb.burst * 2.4); ctx.fillStyle = PALETTE.flash; ctx.fillRect(0, 0, view.cw, view.ch); }
  if (kb.phase === "stamp") { ctx.globalAlpha = 0.45 * kb.stamp; ctx.fillStyle = PALETTE.ink; ctx.fillRect(0, 0, view.cw, view.ch); }
  ctx.restore();
  if (kb.phase === "stamp") inkStamp(ctx, "NEUTRALISED", INK.green, kb.stamp);
}

// A stamp in the kill beat's style: a boxed word in ink, slammed down from 1.6x and held. stamp 0..1 is how far it has landed.
function inkStamp(ctx, word, colour, stamp) {
  const s = 1.6 - 0.6 * stamp;
  ctx.save();
  ctx.translate(HUD_W / 2, HUD_H * 0.32); ctx.rotate(-0.12); ctx.scale(s, s);
  ctx.globalAlpha = Math.min(1, stamp * 1.5);
  ctx.strokeStyle = colour; ctx.lineWidth = 4; ctx.strokeRect(-128, -26, 256, 52);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(34);
  outlined(ctx, word, 0, 2, colour, 34);
  ctx.restore();
}

// The death's stamp, the kill's mirror: TERMINATED in red ink from DEATH_STAMP_AT, landing over 0.2 s, held into the report.
// The intro (the only world with world.intro set) ends silently, fading to black instead: no stamp, and introDeathFade runs 0..1 over DEATH_SECONDS.
export const deathStamp = (world) => (!world.intro && world.deathT != null && world.deathT >= DEATH_STAMP_AT ? Math.min(1, (world.deathT - DEATH_STAMP_AT) / 0.2) : null);
export const introDeathFade = (world) => (world.intro && world.deathT != null ? Math.min(1, Math.max(0, world.deathT / DEATH_SECONDS)) : null);
function drawDeathStamp(ctx, world) {
  const k = deathStamp(world);
  if (k != null) inkStamp(ctx, "TERMINATED", INK.red, k);
}

// Draws one frame. `pool` (optional NumberPool) and `fx` (optional, fx.js) draw in arena coordinates under the camera;
// `shake` (optional {x,y}, arena units) offsets the world pass; `cam` ({x,y}, camera.js) is the view centre (default: the player).
// The iris between tiers (design 2026-11-02 flow T1): it closes on the diver over the last IRIS_SHARE of the clear pause,
// stays shut under the reel, and opens from the diver over the first IRIS_SHARE of the next tier's card. Returns the open
// fraction 0..1 (0 = shut), or null when no iris is drawn.
export const IRIS_SHARE = 0.35;
const ease = (k) => k * k * (3 - 2 * k);
export function irisFrac(world) {
  if (world.state === "tierClear") return 0;
  const cue = world.cue;
  if (world.state !== "cue" || !cue || !cue.total) return null;
  const k = Math.min(1, Math.max(0, (cue.total - cue.left) / cue.total));
  if (cue.kind === "clear") return k < 1 - IRIS_SHARE ? null : ease((1 - k) / IRIS_SHARE);
  if (cue.kind === "floor") return k >= IRIS_SHARE ? null : ease(k / IRIS_SHARE);
  return null;
}

function drawIris(ctx, world, view, cam) {
  const f = irisFrac(world);
  if (f == null) return;
  const p = worldToScreen(view, cam, world.player.x, world.player.y), r = f * Math.hypot(view.cw, view.ch);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath(); ctx.rect(0, 0, view.cw, view.ch);
  if (r > 0) ctx.arc(p.x, p.y, r, 0, Math.PI * 2, true);
  ctx.fill("evenodd");
  if (r > 0 && f < 1) { ctx.strokeStyle = PALETTE.hero.main; ctx.lineWidth = Math.max(2, view.scale); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}

export function draw(ctx, world, view, pool, fx, shake, cam) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PALETTE.world.abyss; ctx.fillRect(0, 0, view.cw, view.ch);
  cam = cam || createCamera(world);
  drawPerimeter(ctx, world, view, cam);
  drawWorld(ctx, world, view, pool, fx, shake, cam);
  drawIris(ctx, world, view, cam); // under the HUD, so the TIER card reads over the dark
  drawScreen(ctx, world, view, cam, fx);
}

// Floating thumbstick, drawn in client-pixel space (dpr = canvas pixels per client pixel).
export function drawStick(ctx, stick, radius, dpr) {
  if (!stick) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 0.35; ctx.strokeStyle = TEXT; ctx.fillStyle = TEXT; ctx.lineWidth = 2;
  circle(ctx, stick.x0, stick.y0, radius); ctx.stroke();
  const d = Math.hypot(stick.x - stick.x0, stick.y - stick.y0) || 1, k = Math.min(1, radius / d);
  circle(ctx, stick.x0 + (stick.x - stick.x0) * k, stick.y0 + (stick.y - stick.y0) * k, 18); ctx.fill();
  ctx.globalAlpha = 1;
}

// A boss holding a swing at its peak (boss_moves.js READ.delay): the endless bosses' st.held, the Warden's w.held.
function heldBeat(e) {
  return !!(e.warden?.held || (e.boss?.strainId && e[e.boss.strainId]?.held));
}
