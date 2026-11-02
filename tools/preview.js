// The visual review board (preview.html): every art hook from docs/ART-HOOKS.md, in each of its states, drawn by the game's
// own code. A hook shows its placeholder until its sheet is in assets/manifest.json, then the sprite. Add a row per new hook.
import { loadAssets, getSheet, drawSprite, frameAt } from "../src/render/assets.js";
import { drawBubble } from "../src/render/draw.js";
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
    sheet: "vfx/fury", title: "Low-heart fury aura", spec: "104×104 · anchor 52,52 · looping 8 fps · 4 units above diver",
    owned: [["desperado-dose", 1]],
    states: [
      { label: "active: 2 hearts", set: (w) => { w.player.hp = 2; } },
      { label: "active: 1 heart", set: (w) => { w.player.hp = 1; } },
    ],
    draw: (ctx, w) => {
      drawHero(ctx, w);
      const s = getSheet("vfx/fury");
      if (s) drawSprite(ctx, "vfx/fury", frameAt(s, w.t), w.player.x, w.player.y - 4);
    },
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
    sheet: "boss/tentacle", title: "Amalgam rising tentacle", spec: "48×64 · anchor 24,56 · 4 frames at 8 fps",
    owned: [],
    states: [
      { label: "obstacle idle", set: () => {} },
    ],
    draw: (ctx, w) => {
      const s = getSheet("boss/tentacle");
      if (s) drawSprite(ctx, "boss/tentacle", frameAt(s, w.t), w.player.x, w.player.y);
    },
  },
  {
    sheet: "vfx/tentacle_slam", title: "Amalgam tentacle slam", spec: "48×80 · anchor 24,70 · 6 frames at 10 fps",
    owned: [],
    states: [
      { label: "overhead slam", set: () => {} },
    ],
    draw: (ctx, w) => {
      const s = getSheet("vfx/tentacle_slam");
      if (s) drawSprite(ctx, "vfx/tentacle_slam", frameAt(s, w.t), w.player.x, w.player.y);
    },
  },
  {
    sheet: "world/fx_explosion_fire", title: "Volumetric fire explosion", spec: "80×80 · anchor 40,40 · 8 frames at 12 fps",
    owned: [],
    states: [
      { label: "fire detonation", set: () => {} },
    ],
    draw: (ctx, w) => {
      const s = getSheet("world/fx_explosion_fire");
      if (s) drawSprite(ctx, "world/fx_explosion_fire", frameAt(s, w.t), w.player.x, w.player.y);
    },
  },
  {
    sheet: "world/fx_explosion_plasma", title: "Volatile plasma nova", spec: "80×80 · anchor 40,40 · 8 frames at 12 fps",
    owned: [],
    states: [
      { label: "plasma nova", set: () => {} },
    ],
    draw: (ctx, w) => {
      const s = getSheet("world/fx_explosion_plasma");
      if (s) drawSprite(ctx, "world/fx_explosion_plasma", frameAt(s, w.t), w.player.x, w.player.y);
    },
  },
];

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
      const w = world(hook.owned); st.set(w);
      tiles.push({ hook, ctx: cv.getContext("2d"), w });
    }
    box.appendChild(row); board.appendChild(box);
  }
}

// Animated, so looping sprites and pulses can be judged; each state's own timers stay as set.
function frame(now) {
  for (const { hook, ctx, w } of tiles) {
    w.t = now / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.setTransform(ZOOM, 0, 0, ZOOM, SIZE / 2 - w.player.x * ZOOM, SIZE / 2 - w.player.y * ZOOM);
    hook.draw(ctx, w);
  }
  requestAnimationFrame(frame);
}

await loadAssets();
build();
requestAnimationFrame(frame);
