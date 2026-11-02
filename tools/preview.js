// The visual review board (preview.html): every art hook from docs/ART-HOOKS.md, in each of its states, drawn by the game's
// own code. A hook shows its placeholder until its sheet is in assets/manifest.json, then the sprite. Add a row per new hook.
import { loadAssets, getSheet } from "../src/render/assets.js";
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
