// Diver review (docs/2026-11-21-diver-artist-brief.md §10): every file in Gemini's diver v2 drop folder, animated at the size the
// game shows it on this phone, with the master rifle hung on the sheet's grip marker and any suit's recolour, next to the live
// diver for comparison. Read-only: it changes nothing in the game. The folder's index.json is written by tools/review_index.mjs.
import { SUITS, MINT, recolourPixels } from "../src/suits.js";
import { WEAPONS } from "../src/shots.js";
import { GUN_GROW } from "../src/render/hero.js";

// The cleanup pass (docs/2026-11-22-diver-cleanup-pass.md) by default; ?drop=diver-v2 shows the shelved v2 redesign drafts.
const DROP = `assets/hero_review/${new URLSearchParams(location.search).get("drop") === "diver-v2" ? "diver-v2" : "diver-cleanup"}/`;
const LIVE = ["idle", "run", "dash", "hit"].map((a) => `hero/diver_e_${a}`);
// Frame timings from the brief (§5), by animation name; a still image or an unknown name plays at 8 fps.
const TIMING = { idle: [160], run: [70, 90, 70, 60, 70, 90, 70, 60], dash: [50, 40, 40, 90], hit: [60, 80, 110], death: [100] };
const ART = 80, ANCHOR = [40, 71], GRIP = [255, 128, 0];
const rifle = WEAPONS.rifle.gun;
const RIFLE_SCALE = Math.min(1.2, rifle.span / 56, (24 / 25) * 1.2) * (GUN_GROW[rifle.sprite] ?? 1); // rifle px per art px, as drawWeapon
const RIFLE_ANCHOR = [14, 12];

const state = { size: "phone", suit: "mint" };
const $ = (id) => document.getElementById(id);
const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const json = (src) => fetch(src, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

// Grip marker pixels per frame from a *_slots.png strip.
function gripsOf(img, frames) {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data, out = Array(frames).fill(null);
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const i = (y * c.width + x) * 4;
    if (d[i + 3] && d[i] === GRIP[0] && d[i + 1] === GRIP[1] && d[i + 2] === GRIP[2]) out[Math.floor(x / ART)] ??= [x % ART, y];
  }
  return out;
}

const recoloured = new Map();
function suited(img, key) {
  const suit = SUITS.find((s) => s.id === state.suit) ?? SUITS[0];
  if (!img || suit.ramp === MINT) return img;
  const k = `${key}#${suit.id}`;
  if (!recoloured.has(k)) {
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
    const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height); recolourPixels(px.data, suit.ramp); g.putImageData(px, 0, 0);
    recoloured.set(k, c);
  }
  return recoloured.get(k);
}

// Canvas px per art px, and CSS px per canvas px. "phone" is the game exactly: 2 canvas px per art px (camera.js), shown at the
// game's CSS size for this screen width (VIEW 225 units across). "zoom" is 4 device px per art px, for reading pixels.
function scales() {
  const dpr = devicePixelRatio || 1;
  if (state.size === "zoom") return { k: 4, css: 1 / dpr };
  return { k: 2, css: (Math.min(innerWidth, 500) / 225) / 4 };
}

function card(entry) {
  const box = document.createElement("section"); box.className = "card";
  box.innerHTML = `<h2 class="${entry.live ? "live" : ""}">${entry.title}</h2><p>${entry.note}</p>`;
  const stage = document.createElement("div"); stage.className = "stage";
  const cv = document.createElement("canvas"); stage.appendChild(cv); box.appendChild(stage);
  const strip = entry.frames > 1 ? document.createElement("canvas") : null;
  if (entry.still) stage.style.display = "none"; // a pose sheet, not an animation: the strip alone
  if (strip) { const s2 = document.createElement("div"); s2.className = "stage"; s2.style.marginTop = "4px"; s2.appendChild(strip); box.appendChild(s2); }
  entry.draw = (now) => {
    const { k, css } = scales(), img = suited(entry.img, entry.key);
    const fw = entry.frames > 1 ? ART : entry.img.width, fh = entry.frames > 1 ? ART : entry.img.height;
    const pad = entry.grip ? 30 : 0, W = (fw + pad) * k, H = fh * k;
    if (cv.width !== W || cv.height !== H) {
      cv.width = W; cv.height = H;
      // a presentation image (not game-sized art) fits the screen width; game art keeps its true phone size
      const fit = entry.frames === 1 && entry.img.width > 2 * ART;
      cv.style.width = fit ? "100%" : `${W * css}px`; cv.style.height = fit ? "auto" : `${H * css}px`;
    }
    const g = cv.getContext("2d"); g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H);
    const f = entry.frames > 1 ? frameAt(entry, now) : 0;
    const grip = entry.grip?.[f];
    const aim = Math.sin(now / 1400) * 0.6; // the gun sweeps through an up-and-down aim, as the auto-aim does
    const gun = () => {
      if (!grip || !entry.rifle) return;
      g.save(); g.translate(grip[0] * k, grip[1] * k); g.rotate(aim); g.scale(RIFLE_SCALE * k, RIFLE_SCALE * k);
      g.drawImage(entry.rifle, -RIFLE_ANCHOR[0], -RIFLE_ANCHOR[1]);
      if (entry.hands) g.drawImage(entry.hands, -RIFLE_ANCHOR[0], -RIFLE_ANCHOR[1]);
      g.restore();
    };
    if (entry.away) gun();
    g.drawImage(img, f * fw, 0, fw, fh, 0, 0, fw * k, fh * k);
    if (!entry.away) gun();
    if (strip) {
      const sw = entry.img.width * k, sh = fh * k;
      if (strip.width !== sw) { strip.width = sw; strip.height = sh; strip.style.width = `${sw * css}px`; strip.style.height = `${sh * css}px`; }
      const s = strip.getContext("2d"); s.imageSmoothingEnabled = false; s.clearRect(0, 0, sw, sh); s.drawImage(img, 0, 0, sw, sh);
    }
  };
  return box;
}

function frameAt(entry, now) {
  const t = entry.timing, total = t.reduce((a, b) => a + b, 0);
  let m = now % total;
  for (let i = 0; i < t.length; i++) { if (m < t[i]) return i; m -= t[i]; }
  return 0;
}
const timingFor = (name, frames, fps) => {
  const a = Object.keys(TIMING).find((n) => name.includes(n));
  const base = fps ? [1000 / fps] : a ? TIMING[a] : [125];
  return Array.from({ length: frames }, (_, i) => base[i % base.length]);
};

async function entries() {
  const [index, manifest, rifleImg] = await Promise.all([json(DROP + "index.json"), json("assets/manifest.json"), load(`assets/${rifle.sprite}.png`)]);
  const ORDER = ["model_sheet", "portrait", "suit_test"]; // the milestone-1 files first, in the order to judge them
  const rank = (f) => { const i = ORDER.findIndex((o) => f.startsWith(o)); return i < 0 ? ORDER.length : i; };
  const files = [...(index?.files ?? [])].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const hands = files.includes("rifle_hands.png") ? await load(DROP + "rifle_hands.png") : null;
  const out = [];
  for (const file of files) {
    if (!file.endsWith(".png") || file.endsWith("_slots.png") || file.includes("raw") || file === "rifle_hands.png") continue;
    const img = await load(DROP + file);
    if (!img) continue;
    const frames = img.height === ART && img.width % ART === 0 ? img.width / ART : 1;
    const still = frames > 1 && !Object.keys(TIMING).some((a) => file.includes(a)); // model sheet, suit test: poses side by side
    const slots = files.includes(file.replace(".png", "_slots.png")) ? await load(DROP + file.replace(".png", "_slots.png")) : null;
    out.push({ title: `${DROP.includes("cleanup") ? "CLEANED" : "NEW"} · ${file}`, key: DROP + file, img, frames, still, rifle: rifleImg, hands, away: /_(n|ne)_/.test(file),
      grip: slots ? gripsOf(slots, frames) : null, timing: timingFor(file, frames),
      note: `${img.width}×${img.height}, ${still ? `${frames} poses` : `${frames} frame${frames > 1 ? "s" : ""}`}${slots ? ", rifle on its grip marker" : frames > 1 && !still ? ", no _slots.png: no rifle" : ""}` });
  }
  for (const name of LIVE) {
    const m = manifest?.sprites?.[`${name}.png`], img = await load(`assets/${name}.png`);
    if (!m || !img) continue;
    const grip = (m.slots ?? []).map((s) => (s.grip ? [s.grip[0], Math.max(s.grip[1], ANCHOR[1] - 29)] : null)); // hero.js GRIP_TORSO clamp
    out.push({ title: `LIVE · ${name.slice(5)}`, key: name, img, frames: m.frames, rifle: rifleImg, grip, live: true,
      timing: m.durations ?? timingFor(name, m.frames, m.fps), note: "the diver in the game today, for comparison" });
  }
  return { out, index };
}

function buttons(el, items, key) {
  el.innerHTML = "";
  for (const [id, label] of items) {
    const b = document.createElement("button"); b.textContent = label; b.className = state[key] === id ? "on" : "";
    b.onclick = () => { state[key] = id; buttons(el, items, key); };
    el.appendChild(b);
  }
}

const { out, index } = await entries();
$("build").textContent = index ? `drop folder updated ${index.updated ?? "?"} · ${index.files.length} files` : "No diver v2 drop yet.";
buttons($("size"), [["phone", "phone size"], ["zoom", "zoom"]], "size");
buttons($("suits"), SUITS.slice(0, 9).concat(SUITS.filter((s) => s.id === "strain-rime_stalker")).map((s) => [s.id, s.name.toLowerCase()]), "suit");
const list = $("list");
if (!out.some((e) => !e.live)) list.insertAdjacentHTML("beforeend", `<p class="empty">Gemini's sheets will appear here as they land in ${DROP}. The live diver is below for comparison.</p>`);
for (const e of out) list.appendChild(card(e));
const tick = (now) => { for (const e of out) e.draw(now); requestAnimationFrame(tick); };
requestAnimationFrame(tick);
