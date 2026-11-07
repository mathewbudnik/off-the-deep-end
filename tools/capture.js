// Capture rig (docs/LOOP-NIGHT.md): the overnight loop's eyes. Each scene builds a seeded world, plays it with the harness
// autopilot and an invincible diver until its moment, steps the fx and number pools exactly as main.js's frame does (no audio,
// hints or shake), then draws one frame at phone size (and PC for some) plus, for motion, a strip of STRIP frames DT apart.
// Deterministic: same key, same scenes, same pixels. Nothing here runs in the game.
import { createWorld, startTier, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor, hash, mulberry } from "../src/rng.js";
import { autopilot } from "../src/harness.js";
import { draw, computeView } from "../src/render/draw.js";
import { createFx, fxEvents, fxUpdate } from "../src/render/fx.js";
import { NumberPool, showNumber } from "../src/render/numbers.js";
import { createCamera, updateCamera } from "../src/render/camera.js";
import { loadAssets } from "../src/render/assets.js";
import { ensureLabType } from "../src/ui/lab-type.css.js";
import { FINAL_TIER } from "../src/waves.js";

const q = new URLSearchParams(location.search);
const RUN = (q.get("run") || "run").replace(/[^a-z0-9_-]/gi, "").slice(0, 64) || "run";
const KEY = q.get("key") || "2026-11-03";
const DT = 1 / 60, STRIP = 6, STRIP_GAP = 0.1;
const PHONE = [390, 844], PC = [1440, 900];
const BUILD = ["smoldering-spit", "daisy-zapper", "pocket-boom", "bloodlust-meter", "boing-bullets"]; // a mixed build so the juice shows

// Each scene: tier, owned items, and when to stop: a fight time, or an event plus a short lead so the effect is mid-play.
export const SCENES = [
  { name: "d1-open", tier: 1, owned: [], at: 1.5, sizes: [PHONE, PC] },
  { name: "d1-mid", tier: 1, owned: [], at: 12, strip: true },
  { name: "d3-swarm", tier: 3, owned: BUILD, at: 16, strip: true, sizes: [PHONE, PC] },
  { name: "specimen-word", tier: 2, owned: [], until: (st) => st.seen.words > 0, lead: 0.25, strip: true },
  { name: "level-up", tier: 2, owned: BUILD, until: (st) => st.w.player.level > st.level0, lead: 0.3 },
  { name: "boss-card", tier: FINAL_TIER, owned: BUILD, at: 2.4 },
  { name: "boss-floor-card", tier: FINAL_TIER, owned: [], at: 0, keepCue: true }, // the boss floor's card: the day's boss portrait
  { name: "boss-band", tier: FINAL_TIER, owned: BUILD, until: (st) => st.w.cue?.kind === "entrance" && st.w.cue.left <= st.w.cue.total / 2 }, // name, epithet, mutation
  { name: "boss-fight", tier: FINAL_TIER, owned: BUILD, at: 14, strip: true },
  { name: "layer-break", tier: FINAL_TIER, owned: BUILD, until: (st) => st.seen.layerBreak > 0, lead: 0.2, limit: 120, strip: true },
];

// The harness autopilot kites at full speed, so foes never reach a capture's frame. A person fights closer: kite at BRAWL of the
// speed and never dash, so the screen shows the fight as it is played.
const BRAWL = 0.35;
function brawl(w) { const a = autopilot(w); return { mx: a.mx * BRAWL, my: a.my * BRAWL, dash: false }; }

function makeScene(s) {
  const day = buildDay(KEY), w = createWorld(day, new Map(s.owned.map((id) => [id, 2])), rngFor(day.seedKey, "run"));

  startTier(w, s.tier);
  if (w.cue && !s.keepCue) w.cue.left = 0.0001;
  const fx = createFx(hash(day.seedKey + "|fx")), pool = new NumberPool(mulberry(hash(day.seedKey + "|numbers"))), cam = createCamera(w);
  return { w, fx, pool, cam, level0: w.player.level, seen: { words: 0, layerBreak: 0 } };
}

// One frame, in main.js's order: step, fx events, numbers, drains, fx update, camera. `seen` keeps the event counts the
// drains would otherwise hide from a scene's `until`.
function step(st, view) {
  const { w, fx, pool, cam } = st;
  w.player.hp = w.player.maxHp; // invincible by refill (bonusMaxHp would draw extra hearts): the loop judges feel, not difficulty
  update(w, DT, brawl(w));
  st.seen.words += w.events.words.length; st.seen.layerBreak += w.events.layerBreak.length;
  fxEvents(fx, w);
  w.events.heal.length = 0;
  for (const ev of w.events.damage) if (showNumber(ev)) pool.spawn(ev);
  w.events.damage.length = 0; w.events.layerBreak.length = 0; w.events.hint.length = 0;
  pool.update(DT);
  fxUpdate(fx, DT, w);
  w.events.challenge = null; w.events.firstReaction = null;
  updateCamera(cam, w, DT, view);
}

function render(st, [cw, ch]) {
  const c = document.createElement("canvas"); c.width = cw; c.height = ch;
  const view = computeView(cw, ch);
  draw(c.getContext("2d"), st.w, view, st.pool, st.fx, null, st.cam);
  return c;
}

async function save(name, canvas) {
  const res = await fetch(`/__capture?run=${RUN}&name=${name}`, { method: "POST", body: canvas.toDataURL("image/png") });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
}

// Advances a scene to its moment (a fight time, or its `until` plus a short lead), or gives up at `limit` world seconds.
function playTo(s, st) {
  const view = computeView(...PHONE), limit = s.limit ?? 60;
  while (st.w.t < limit) {
    if (s.at != null ? st.w.tierT >= s.at : s.until(st)) { for (let t = 0; t < (s.lead ?? 0); t += DT) step(st, view); return true; }
    step(st, view);
  }
  return false;
}

async function run() {
  ensureLabType?.();
  await loadAssets("/assets/");
  await document.fonts?.ready;
  const log = document.getElementById("log"), out = [];
  for (const s of SCENES) {
    const st = makeScene(s), hit = playTo(s, st);
    if (!hit) { out.push(`${s.name}: moment not reached`); continue; }
    for (const size of s.sizes ?? [PHONE]) await save(`${s.name}-${size === PC ? "pc" : "phone"}`, render(st, size));
    if (s.strip) { // STRIP frames side by side at half size, STRIP_GAP s apart: motion at a glance
      const [cw, ch] = PHONE, sheet = document.createElement("canvas");
      sheet.width = (cw / 2) * STRIP; sheet.height = ch / 2;
      const g = sheet.getContext("2d"), view = computeView(cw, ch);
      for (let i = 0; i < STRIP; i++) {
        g.drawImage(render(st, PHONE), i * cw / 2, 0, cw / 2, ch / 2);
        for (let t = 0; t < STRIP_GAP; t += DT) step(st, view);
      }
      await save(`${s.name}-strip`, sheet);
    }
    out.push(`${s.name}: ok`);
  }
  log.textContent = `done ${RUN}\n` + out.join("\n");
}

run().catch((e) => { document.getElementById("log").textContent = "error " + (e?.stack || e); });
