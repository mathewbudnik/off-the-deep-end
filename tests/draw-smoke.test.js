// Draw smoke: plays real floors with a diver who stands still (invincible by refill) so every enemy reaches it and runs its
// close-range modes (bite, slash, lunge, boss attacks), and draws the full frame as main.js does. Any throw fails the gate.
// Unit tests and the benchmark never draw, so a render crash on contact (2026-11-04: the swarmer bite windup) got past both.
import { test } from "node:test";
import { createWorld, startTier, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor, hash, mulberry } from "../src/rng.js";
import { draw, computeView } from "../src/render/draw.js";
import { createFx, fxEvents, fxUpdate } from "../src/render/fx.js";
import { NumberPool, showNumber } from "../src/render/numbers.js";
import { createCamera, updateCamera } from "../src/render/camera.js";
import { FINAL_TIER } from "../src/waves.js";

const DAYS = ["2026-11-03", "2026-11-04"], SECONDS = 30, DT = 1 / 60, DRAW_EVERY = 3; // melee tells last 10+ frames
const BUILD = ["smoldering-spit", "daisy-zapper", "pocket-boom", "bloodlust-meter", "boing-bullets"];
const still = { mx: 0, my: 0, dash: false };

// A canvas context that accepts every call; measureText and the gradient makers return usable stand-ins.
function anyCtx() {
  const noop = () => {}, gradient = { addColorStop: noop };
  const fixed = { measureText: (s) => ({ width: String(s).length * 6 }), createLinearGradient: () => gradient,
    createRadialGradient: () => gradient, createPattern: () => null, getTransform: () => ({ a: 1, d: 1, e: 0, f: 0 }) };
  return new Proxy({}, { get: (t, k) => fixed[k] ?? (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
}

function frame(st, ctx, view) {
  const { w, fx, pool, cam } = st;
  w.player.hp = w.player.maxHp;
  update(w, DT, still);
  fxEvents(fx, w);
  w.events.heal.length = 0;
  for (const ev of w.events.damage) if (showNumber(ev)) pool.spawn(ev);
  w.events.damage.length = 0; w.events.layerBreak.length = 0; w.events.hint.length = 0;
  pool.update(DT);
  fxUpdate(fx, DT, w);
  w.events.challenge = null; w.events.firstReaction = null;
  updateCamera(cam, w, DT, view);
}

for (const key of DAYS) for (let tier = 1; tier <= FINAL_TIER; tier++) {
  test(`draw survives enemies reaching a standing diver: ${key} depth ${tier}`, () => {
    const day = buildDay(key), owned = new Map((tier > 1 ? BUILD : []).map((id) => [id, 2]));
    const w = createWorld(day, owned, rngFor(day.seedKey, "run"));
    startTier(w, tier);
    const st = { w, fx: createFx(hash(day.seedKey + "|fx")), pool: new NumberPool(mulberry(hash(day.seedKey + "|numbers"))), cam: createCamera(w) };
    const ctx = anyCtx(), view = computeView(390, 844);
    for (let i = 0; i < SECONDS / DT; i++) {
      frame(st, ctx, view);
      if (i % DRAW_EVERY === 0) draw(ctx, w, view, st.pool, st.fx, null, st.cam);
    }
  });
}

// Every Gun of the Day draws through a fight: the bolt sniper's placeholder, scope line, tracer and impacts included.
for (const weapon of ["pistol", "rifle", "shotgun", "sniper"]) test(`draw survives a fight with the ${weapon}`, () => {
  const day = { ...buildDay(DAYS[0]), weapon }, w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  startTier(w, 2);
  const st = { w, fx: createFx(hash(day.seedKey + "|fx")), pool: new NumberPool(mulberry(hash(day.seedKey + "|numbers"))), cam: createCamera(w) };
  const ctx = anyCtx(), view = computeView(390, 844);
  for (let i = 0; i < 10 / DT; i++) {
    frame(st, ctx, view);
    if (i % DRAW_EVERY === 0) draw(ctx, w, view, st.pool, st.fx, null, st.cam);
  }
});

// The ported defence, stand-still and ally items (2026-11-19) draw their code placeholders (ghosts, sentries, drones, the Colossus ring,
// the plant charge) and the Meat Pact's recharging pip without throwing.
test("draw survives the defence and ally items' placeholders and the recharging pact pip", () => {
  const day = buildDay(DAYS[0]);
  const owned = new Map(["colossus-gland", "drone-dock", "sentry-spawn", "possession-spores", "plant-and-charge", "callus-patch", "immortal-meat-pact"].map((id) => [id, 2]));
  const w = createWorld(day, owned, rngFor(day.seedKey, "run"));
  startTier(w, 3);
  w.pactReadyAt = 20;
  w.effects.push({ kind: "ghost", x: w.player.x + 20, y: w.player.y, life: 6, f: 0.5, fireT: 0 });
  const st = { w, fx: createFx(hash(day.seedKey + "|fx")), pool: new NumberPool(mulberry(hash(day.seedKey + "|numbers"))), cam: createCamera(w) };
  const ctx = anyCtx(), view = computeView(390, 844);
  for (let i = 0; i < 6 / DT; i++) {
    frame(st, ctx, view);
    if (i % DRAW_EVERY === 0) draw(ctx, w, view, st.pool, st.fx, null, st.cam);
  }
});
