// The visual review board (preview.html): every art hook from docs/ART-HOOKS.md, in each of its states, drawn by the game's
// own code. A hook shows its placeholder until its sheet is in assets/manifest.json, then the sprite. Add a row per new hook.
import { loadAssets, getSheet, drawSprite } from "../src/render/assets.js";
import { frameAt } from "../src/render/anim.js";
import { drawBubble, drawFury, drawTentacles, drawWarden, drawLens, drawEnemy } from "../src/render/draw.js";
import { TENTACLE } from "../src/tentacles.js";
import { WARDEN } from "../src/warden.js";
import { LENS } from "../src/lens.js";
import { createBoss } from "../src/bosses.js";
import { ENEMY_TYPES } from "../src/waves.js";
import { drawHero } from "../src/render/hero.js";
import { createWorld } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";

const ZOOM = 2, SIZE = 132; // world units drawn 2x on a 132 px tile: 66 world units across (the bubble is 50)

// A quiet world around the diver for a state to tweak.
function world(owned) {
  const day = buildDay("2026-10-24");
  const w = createWorld(day, new Map(owned), rngFor(day.seedKey, "preview"));
  w.enemies = []; w.cue = null; w.state = "fight";
  return w;
}

const HOOKS = [
  {
    sheet: "vfx/bubble", title: "Beefcake bubble", spec: "104×104 · anchor 52,52 · looping ~6 fps · 4 units above the diver's centre",
    owned: [["beefcake-gland", 1]],
    states: [
      { label: "up", set: () => {} },
      { label: "regrowing 25%", set: (w) => { w.bubbleT = 6; } },
      { label: "regrowing 75%", set: (w) => { w.bubbleT = 2; } },
    ],
    draw: (ctx, w) => { drawHero(ctx, w); drawBubble(ctx, w); },
  },
  {
    sheet: "vfx/fury", title: "Low-heart fury (Desperado / Last Gasp)", spec: "104×104 · anchor 52,52 · looping 8 fps · 4 units above the diver's centre",
    owned: [["desperado-dose", 1]],
    states: [
      { label: "active: 2 hearts", set: (w) => { w.player.hp = 2; } },
      { label: "active: 1 heart", set: (w) => { w.player.hp = 1; } },
      { label: "off: 3 hearts", set: (w) => { w.player.hp = 3; } },
    ],
    draw: (ctx, w) => { drawHero(ctx, w); drawFury(ctx, w); },
  },
  {
    sheet: "vfx/fx_dash_burst", title: "Cavitation hydro-jet dash", spec: "48×48 · anchor 24,24 · 6 frames at 12 fps",
    owned: [],
    states: [
      { label: "thrust f0", set: (w) => { w.dashLeft = 0.18; w.t = 0; } },
      { label: "thrust f2", set: (w) => { w.dashLeft = 0.12; w.t = 0.16; } },
      { label: "thrust f4", set: (w) => { w.dashLeft = 0.04; w.t = 0.32; } },
    ],
    draw: (ctx, w) => { drawHero(ctx, w); },
  },
  {
    sheet: "vfx/fx_skid_marks", title: "Skid marks thermite tread", spec: "32×32 · anchor 16,16 · 6 frames at 8 fps",
    owned: [["skid-marks", 1]],
    states: [
      { label: "burning tread", set: () => {} },
    ],
    draw: (ctx, w) => {
      const s = getSheet("vfx/fx_skid_marks");
      if (s) drawSprite(ctx, "vfx/fx_skid_marks", frameAt(s, w.t), w.player.x, w.player.y);
    },
  },
  {
    sheet: "world/fx_black_hole", title: "Cosmic Singularity Black Hole Vortex", spec: "64×64 · anchor 32,32 · 8 frames at 10 fps",
    owned: [],
    states: [
      { label: "cosmic vortex spin", set: () => {} },
    ],
    draw: (ctx, w) => {
      drawHero(ctx, w);
      const s = getSheet("world/fx_black_hole");
      if (s) {
        drawSprite(ctx, "world/fx_black_hole", frameAt(s, w.t), w.player.x + 28, w.player.y, { scale: 1.2 });
      }
    },
  },
  {
    sheet: "world/fx_explosion_fire", title: "Volumetric fire explosion", spec: "80×80 · anchor 40,40 · 8 frames at 12 fps",
    owned: [],
    states: [
      { label: "fire detonation", set: () => {} },
    ],
    draw: (ctx, w) => {
      drawHero(ctx, w);
      const s = getSheet("world/fx_explosion_fire");
      if (s) {
        drawSprite(ctx, "world/fx_explosion_fire", frameAt(s, w.t), w.player.x + 20, w.player.y);
      }
    },
  },
  {
    sheet: "world/fx_explosion_plasma", title: "Volatile plasma nova", spec: "80×80 · anchor 40,40 · 8 frames at 12 fps",
    owned: [],
    states: [
      { label: "plasma nova", set: () => {} },
    ],
    draw: (ctx, w) => {
      drawHero(ctx, w);
      const s = getSheet("world/fx_explosion_plasma");
      if (s) {
        drawSprite(ctx, "world/fx_explosion_plasma", frameAt(s, w.t), w.player.x + 20, w.player.y);
      }
    },
  },
  {
    sheet: "boss/tentacle", title: "Amalgam tentacle (Hive Mother), in game", zoom: 1,
    spec: "ring: boss/tell_cracked_ring · rising: boss/amalgam_tentacle_erupt then boss/tentacle · slam: vfx/tentacle_slam at the base · the hit lane stays code-drawn (120 units long)",
    owned: [],
    states: [
      { label: "warn (ring)", set: (w) => tentacle(w, 0.6, "warn") },
      { label: "aim: tracking", set: (w) => tentacle(w, TENTACLE.warn + 0.1, "aim") },
      { label: "aim: locked", set: (w) => tentacle(w, TENTACLE.warn + 0.4, "aim", true) },
      { label: "slam", set: (w) => tentacle(w, TENTACLE.warn + TENTACLE.aim + 0.05, "slam", true) },
      { label: "retracting", set: (w) => tentacle(w, TENTACLE.warn + TENTACLE.aim + TENTACLE.slam + 0.3, "recover", true) },
    ],
    draw: (ctx, w) => { drawTentacles(ctx, w, "floor"); drawTentacles(ctx, w, "body"); drawHero(ctx, w); },
  },
  {
    sheet: "mutants/boss_warden_idle", title: "Warden (Sentinel)", zoom: 1.0, offsetX: -35,
    spec: "body sheets: _idle, _move, _brace, _charge, _stunned, _pound · pound impact: boss/fx_warden_ground_pound · lane, rings and streak stay code-drawn",
    owned: [],
    states: [
      { label: "brace: tracking", set: (w) => warden(w, { phase: "brace", t: 0.1, locked: false }) },
      { label: "brace: locked", set: (w) => warden(w, { phase: "brace", t: 0.6, locked: true }) },
      { label: "charge rush", set: (w) => warden(w, { phase: "charge", t: 0 }, 60) },
      { label: "stunned opening", set: (w) => warden(w, { phase: "stunned", t: 0.3 }, 40) },
      { label: "pound: windup", set: (w) => warden(w, { phase: "pound", t: 0.35 }) },
      { label: "pound: shockwave", set: (w) => warden(w, { phase: "pound", t: WARDEN.poundWindup + 0.3 }) },
    ],
    draw: (ctx, w) => { drawWarden(ctx, w, "floor"); drawEnemy(ctx, w, w.enemies[0]); drawWarden(ctx, w, "body"); drawHero(ctx, w); },
  },
  {
    sheet: "mutants/boss_lens_idle", title: "Lens (Prism Core)", zoom: 0.8, offsetX: -45,
    spec: "body: mutants/boss_lens_idle · beam: boss/fx_prismatic_beam, tiled along it · shards: boss/lens_crystal_shard · the swept wedge and start line stay code-drawn",
    owned: [],
    states: [
      { label: "tell", set: (w) => lens(w, { phase: "tell", t: 0.5 }) },
      { label: "sweep: half way", set: (w) => lens(w, { phase: "sweep", t: LENS.sweep / 2 }) },
      { label: "layer 3: two beams", set: (w) => lens(w, { phase: "sweep", t: LENS.sweep / 3 }, 2) },
      { label: "fan: glow", set: (w) => lens(w, { phase: "fan", t: LENS.fanTell * 0.6 }) },
      { label: "fan: shards", set: (w) => { lens(w, { phase: "idle", t: 1 }, 1); fan(w); } },
    ],
    draw: (ctx, w) => { drawLens(ctx, w, "floor"); drawEnemy(ctx, w, w.enemies[0]); drawLens(ctx, w, "body"); drawEnemyShots(ctx, w); drawHero(ctx, w); },
  },
  {
    sheet: "mutants/boss_dread_maw_idle", title: "The Dread Maw (Abyssal Angler)", zoom: 1.6, offsetX: 12,
    spec: "apex trench predator: authentic pixel art body (lure sway & dorsal fin)",
    owned: [],
    states: [
      { label: "lure stalk idle", sheet: "mutants/boss_dread_maw_idle" },
    ],
    draw: (ctx, w, st) => {
      drawHero(ctx, w);
      const s = getSheet(st.sheet);
      if (s) drawSprite(ctx, st.sheet, frameAt(s, w.t), w.player.x + 24, w.player.y, { scale: 1.0 });
    },
  },
  {
    sheet: "mutants/boss_pyroclast_idle", title: "The Pyroclast (Geothermal Basalt Furnace)", zoom: 1.6, offsetX: 12,
    spec: "volcanic reactor: authentic pixel art body (fissure glow & chimney smoke)",
    owned: [],
    states: [
      { label: "basalt reactor idle", sheet: "mutants/boss_pyroclast_idle" },
    ],
    draw: (ctx, w, st) => {
      drawHero(ctx, w);
      const s = getSheet(st.sheet);
      if (s) drawSprite(ctx, st.sheet, frameAt(s, w.t), w.player.x + 24, w.player.y, { scale: 1.0 });
    },
  },
  {
    sheet: "mutants/boss_vector_idle", title: "The Vector (Nanite Queen Matriarch)", zoom: 1.6, offsetX: 12,
    spec: "cyber-organic spider: authentic pixel art body (jointed crawl & abdomen glow)",
    owned: [],
    states: [
      { label: "matriarch crawl", sheet: "mutants/boss_vector_idle" },
    ],
    draw: (ctx, w, st) => {
      drawHero(ctx, w);
      const s = getSheet(st.sheet);
      if (s) drawSprite(ctx, st.sheet, frameAt(s, w.t), w.player.x + 24, w.player.y, { scale: 1.0 });
    },
  },
  {
    sheet: "mutants/boss_rime_stalker_idle", title: "The Rime Stalker (Cryo Trench Phantom)", zoom: 1.6, offsetX: 12,
    spec: "sub-zero wraith: authentic pixel art body (frost aura & scythe hover)",
    owned: [],
    states: [
      { label: "frost wraith idle", sheet: "mutants/boss_rime_stalker_idle" },
    ],
    draw: (ctx, w, st) => {
      drawHero(ctx, w);
      const s = getSheet(st.sheet);
      if (s) drawSprite(ctx, st.sheet, frameAt(s, w.t), w.player.x + 24, w.player.y, { scale: 1.0 });
    },
  },
  {
    sheet: "mutants/runner_idle", title: "Runner (Trench Velociraptor) · Overhaul Suite", zoom: 2.0, offsetX: 12,
    spec: "48×48 · anchor 24,44 · 100% Authentic 16-Bit Pixel Art · Zero Floor Camouflage · 5 Animation States",
    owned: [],
    states: [
      { label: "idle (stalk)", sheet: "mutants/runner_idle" },
      { label: "move (gallop)", sheet: "mutants/runner_move" },
      { label: "windup (telegraph)", sheet: "mutants/runner_windup" },
      { label: "attack (leaping pounce)", sheet: "mutants/runner_attack" },
      { label: "flinch", sheet: "mutants/runner_flinch" },
    ],
    draw: (ctx, w, st) => {
      drawHero(ctx, w);
      const s = getSheet(st.sheet);
      if (s) {
        ctx.save();
        ctx.translate(w.player.x + 24, w.player.y + 2.5);
        ctx.scale(1, 0.42);
        ctx.fillStyle = PALETTE.world.abyss;
        ctx.globalAlpha = 0.50;
        circle(ctx, 0, 0, 13); ctx.fill();
        ctx.restore();
        const bob = st.label.startsWith("move") ? -Math.abs(Math.sin(w.t * Math.PI * 6)) * 1.5 : 0;
        drawSprite(ctx, st.sheet, frameAt(s, w.t), w.player.x + 24, w.player.y + bob, { scale: 1.0 });
      }
    },
  },
  {
    sheet: "mutants/swarmer_idle", title: "Swarmer (Abyssal Crimson Scuttler) · Overhaul Suite", zoom: 2.2, offsetX: 12,
    spec: "32×32 · anchor 16,28 · 100% Authentic 16-Bit Pixel Art · Zero Floor Camouflage · 5 Animation States",
    owned: [],
    states: [
      { label: "idle", sheet: "mutants/swarmer_idle" },
      { label: "move (scuttle)", sheet: "mutants/swarmer_move" },
      { label: "windup (telegraph)", sheet: "mutants/swarmer_windup" },
      { label: "attack (jaw snap)", sheet: "mutants/swarmer_attack" },
      { label: "flinch", sheet: "mutants/swarmer_flinch" },
    ],
    draw: (ctx, w, st) => {
      drawHero(ctx, w);
      const s = getSheet(st.sheet);
      if (s) {
        ctx.save();
        ctx.translate(w.player.x + 22, w.player.y + 2.5);
        ctx.scale(1, 0.42);
        ctx.fillStyle = PALETTE.world.abyss;
        ctx.globalAlpha = 0.45;
        circle(ctx, 0, 0, 10); ctx.fill();
        ctx.restore();
        const bob = st.label.startsWith("move") ? -Math.abs(Math.sin(w.t * Math.PI * 5)) * 1.4 : 0;
        drawSprite(ctx, st.sheet, frameAt(s, w.t), w.player.x + 22, w.player.y + bob, { scale: 1.0 });
      }
    },
  },
];

// The Lens left of the diver, its sweep centred on the diver (from above to below).
function lens(w, state, layer = 0) {
  const boss = createBoss("prism_core", 3); boss.phaseIndex = layer;
  const from = -LENS.sweepArc / 2, to = LENS.sweepArc / 2, k = state.phase === "sweep" ? state.t / LENS.sweep : 0;
  const at = from + (to - from) * k, beams = layer === 2 ? [at, at + Math.PI] : [at];
  w.enemies = [{ type: "boss", boss, radius: ENEMY_TYPES.boss.radius, x: w.player.x - 90, y: w.player.y, hp: 1, maxHp: 1,
    lens: { from, to, beams, ...state } }];
}
// Five shards on their way to the diver.
function fan(w) {
  const e = w.enemies[0];
  for (let i = 0; i < 5; i++) {
    const a = LENS.fanSpread * (i / 4 - 0.5);
    w.enemyShots.push({ x: e.x + Math.cos(a) * 50, y: e.y + Math.sin(a) * 50, vx: Math.cos(a), vy: Math.sin(a), life: 4, crystal: true });
  }
}
// Crystal shards as the game draws them, sprite or not.
function drawEnemyShots(ctx, w) {
  const cs = getSheet("boss/lens_crystal_shard");
  for (const q of w.enemyShots) {
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.vy, q.vx));
    if (!cs || !drawSprite(ctx, "boss/lens_crystal_shard", frameAt(cs, w.t), 0, 0)) { ctx.fillStyle = "#9be7ff"; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}

// The Warden left of the diver, braced or running to the right; `ahead` moves it along the lane. The pound's gap points up.
function warden(w, state, ahead = 0) {
  const boss = createBoss("sentinel", 3);
  w.enemies = [{ type: "boss", boss, radius: ENEMY_TYPES.boss.radius, x: w.player.x - 70 + ahead, y: w.player.y, hp: 1, maxHp: 1,
    warden: { dx: 1, dy: 0, gapAngle: -Math.PI / 2, ...state } }];
}

// One tentacle beside the diver, aiming right through it, frozen at time t of its life.
function tentacle(w, t, phase, locked = false) {
  w.tentacles = [{ x: w.player.x - 55, y: w.player.y + 8, dx: 1, dy: 0, t, phase, locked, hit: false }];
}

const tiles = [];
function build() {
  const board = document.getElementById("board");
  board.textContent = "";
  for (const hook of HOOKS) {
    const box = document.createElement("section"); box.className = "hook";
    const art = !!getSheet(hook.sheet);
    box.innerHTML = `<h2>${hook.title}<span class="tag ${art ? "art" : "ph"}">${art ? "SPRITE" : "PLACEHOLDER"}</span></h2><div class="meta">${hook.sheet} · ${hook.spec}</div>`;
    const row = document.createElement("div"); row.className = "states";
    for (const st of hook.states) {
      const cell = document.createElement("div"); cell.className = "state";
      const cv = document.createElement("canvas"); cv.width = SIZE; cv.height = SIZE;
      const label = document.createElement("div"); label.textContent = st.label;
      cell.append(cv, label); row.appendChild(cell);
      const w = world(hook.owned);
      if (st.set) st.set(w);
      tiles.push({ hook, ctx: cv.getContext("2d"), w, st });
    }
    box.appendChild(row); board.appendChild(box);
  }
}

// Animated, so looping sprites and pulses can be judged; each state's own timers stay as set.
function frame(now) {
  for (const { hook, ctx, w, st } of tiles) {
    w.t = now / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, SIZE, SIZE);
    const z = hook.zoom ?? ZOOM;
    const cx = hook.offsetX != null ? w.player.x + hook.offsetX : w.player.x;
    const cy = hook.offsetY != null ? w.player.y + hook.offsetY : w.player.y;
    ctx.setTransform(z, 0, 0, z, SIZE / 2 - cx * z, SIZE / 2 - cy * z);
    hook.draw(ctx, w, st);
  }
  requestAnimationFrame(frame);
}

await loadAssets();
build();
requestAnimationFrame(frame);
