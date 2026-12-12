// Optional sprite sheets (art-spec section 9). Everything here is best-effort: a missing manifest, image or
// marker sheet leaves that sprite out of the registry and the caller draws its fallback shape.
// Nothing touches the DOM, Image or fetch at import time.
import { MINT, SKIN_SHEETS, recolourPixels, skinReady, skinSheet } from "../suits.js";
const KEYS = { helmet: [255, 0, 0], armL: [0, 255, 0], armR: [0, 0, 255], back: [255, 255, 0], legs: [0, 255, 255], aura: [255, 0, 255], grip: [255, 128, 0] }; // grip: where the gun's handle sits (8-dir diver)
const sheets = new Map();
const skins = new Map(); // hero/skins/<id>/... manifest entries: loaded only when that suit is worn (applySuit)
let assetBase = "assets/", assetBust = "";

const pos = (n) => Number.isFinite(n) && n > 0;

// name = file path without ".png", e.g. "hero/hero_s0_walk". Accepts an array, { sheets: [...] } or { sprites: { file: entry } }.
export function parseManifest(json) {
  const out = new Map();
  const list = Array.isArray(json) ? json : Array.isArray(json?.sheets) ? json.sheets
    : json?.sprites && typeof json.sprites === "object" ? Object.values(json.sprites) : [];
  for (const e of list) {
    if (!e || typeof e.file !== "string" || !pos(e.frameW) || !pos(e.frameH) || !pos(e.frames)) continue;
    const anchor = Array.isArray(e.anchor) && e.anchor.length === 2 && e.anchor.every(Number.isFinite) ? [e.anchor[0], e.anchor[1]] : [e.frameW / 2, e.frameH / 2];
    const sheet = { file: e.file, frameW: e.frameW, frameH: e.frameH, frames: e.frames, fps: pos(e.fps) ? e.fps : e.frames > 1 ? 8 : 1, loop: e.loop !== false, anchor };
    if (Array.isArray(e.slots)) sheet.slots = e.slots;
    if (e.approved === true) sheet.approved = true; // Mathew approved its review GIFs (gates the 8-direction diver sheets)
    if (e.hold === true) sheet.hold = true; // the diver holds the gun with drawn arms, on its grip slots as given (hero.js)
    // Per-frame milliseconds (uneven timing, e.g. a run's contact frames held longer); ignored unless one positive number per frame.
    if (Array.isArray(e.durations) && e.durations.length === e.frames && e.durations.every(pos)) sheet.durations = [...e.durations];
    out.set(e.file.replace(/\.png$/i, ""), sheet);
  }
  return out;
}

// Reads a transparent key-colour marker sheet: one pixel per slot per frame -> [{ helmet: [x, y], ... }] with coords local to the frame.
export function slotsFromMarkers(rgba, width, frameW, frameH, frames) {
  const out = Array.from({ length: frames }, () => ({}));
  const rows = Math.floor(rgba.length / 4 / width);
  for (let y = 0; y < Math.min(frameH, rows); y++) {
    for (let x = 0; x < Math.min(width, frameW * frames); x++) {
      const i = (y * width + x) * 4;
      if (rgba[i + 3] < 128) continue;
      for (const k in KEYS) {
        const c = KEYS[k];
        if (rgba[i] === c[0] && rgba[i + 1] === c[1] && rgba[i + 2] === c[2]) out[Math.floor(x / frameW)][k] = [x % frameW, y];
      }
    }
  }
  return out;
}

const loadImage = (src) => new Promise((res) => {
  const img = new Image();
  img.onload = () => res(img);
  img.onerror = () => res(null);
  img.src = src;
});

async function markerSlots(base, sheet) {
  const img = await loadImage(base + sheet.file.replace(/\.png$/i, "_slots.png"));
  if (!img) return null;
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  return slotsFromMarkers(g.getImageData(0, 0, c.width, c.height).data, c.width, sheet.frameW, sheet.frameH, sheet.frames);
}

// Resolves when p settles or after ms, whichever is first (never rejects).
export const settleOrTimeout = (p, ms) => new Promise((res) => { const t = setTimeout(res, ms); Promise.resolve(p).then(() => { clearTimeout(t); res(); }, () => { clearTimeout(t); res(); }); });

const SHEETS_WITH_SLOTS = new Set([
  "hero/hero_octo_dash", "hero/hero_octo_flinch", "hero/hero_octo_idle", "hero/hero_octo_walk",
  "hero/hero_s0_dash", "hero/hero_s0_flinch", "hero/hero_s0_idle", "hero/hero_s0_sheet_4f", "hero/hero_s0_walk"
]);

// The art's cache key: one per deployed commit (the /__build stamp tools/stage_pages.mjs writes), so a returning phone
// revalidates its 570 sheets instead of downloading 5 MB again on every visit. No stamp: plain URLs, left to the host's
// own revalidation. The local server sends no-store, so art edited on disk is always fresh there.
export const bustFor = (build) => (/^[0-9a-f]{4,40}$/i.test(build?.hash ?? "") ? `?v=${build.hash}` : "");
const buildStamp = () => fetch("__build", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

export async function loadAssets(base = "assets/") {
  try {
    const bust = typeof window !== "undefined" ? bustFor(await buildStamp()) : "";
    const res = await fetch(base + "manifest.json" + bust, bust ? undefined : { cache: "no-cache" });
    if (!res.ok) return;
    const manifest = parseManifest(await res.json());
    assetBase = base; assetBust = bust;
    for (const [name, sheet] of manifest) if (name.startsWith("hero/skins/")) { skins.set(name, sheet); manifest.delete(name); }
    await Promise.all([...manifest].map(async ([name, sheet]) => {
      try {
        const img = await loadImage(base + sheet.file + bust);
        if (!img) return;
        if (!sheet.slots && name.startsWith("hero/") && (SHEETS_WITH_SLOTS.has(name) || !base.startsWith("assets/"))) {
          const slots = await markerSlots(base, sheet);
          if (slots) sheet.slots = slots;
        }
        sheets.set(name, { ...sheet, img });
      } catch { /* leave this sheet out */ }
    }));
  } catch { /* no manifest or bad JSON: the game draws its fallback shapes */ }
}

export const getSheet = (name) => sheets.get(name) || null;

// The worn suit (suits.js), applied to every reader of getSheet(...).img. A wardrobe suit whose drawn sheets are all approved
// (suits.js skinReady) swaps the diver's 20 base sheets for its own, loaded now and only for this suit; every other diver
// sheet, and every sheet of a suit without approved art, is redrawn in the suit's colours (the ramp). Mint restores the art as
// loaded. The swap needs no DOM; the recolour is browser only. Returns a promise that settles when the images are ready.
export const SUIT_SHEETS = /^hero\/(hero_s0_|diver_|hero_menu_pose)/;
const lookup = (name) => sheets.get(name) ?? skins.get(name) ?? null;
const skinImages = new Map(); // skin sheet name -> loaded image
let worn = MINT;
export const wornRamp = () => worn; // the worn suit's colours, for parts drawn in code (the diver's arms)
export function applySuit(suit) {
  const ramp = worn = suit?.ramp ?? MINT;
  const drawn = skinReady(suit, lookup) ? new Set(SKIN_SHEETS) : new Set();
  return Promise.all([...sheets].filter(([name]) => SUIT_SHEETS.test(name)).map(async ([name, s]) => {
    s.art ??= s.img; // the art as loaded
    if (drawn.has(name)) {
      const skinName = skinSheet(suit.id, name);
      if (!skinImages.has(skinName)) skinImages.set(skinName, await loadImage(assetBase + skins.get(skinName).file + assetBust));
      s.img = skinImages.get(skinName) ?? s.art;
      return;
    }
    if (ramp === MINT) { s.img = s.art; return; }
    if (typeof document === "undefined") { s.img = s.art; return; } // no canvas to recolour with: the art as loaded
    await new Promise((done) => {
      try {
        const c = document.createElement("canvas");
        c.width = s.art.width; c.height = s.art.height;
        const g = c.getContext("2d");
        g.drawImage(s.art, 0, 0);
        const px = g.getImageData(0, 0, c.width, c.height);
        recolourPixels(px.data, ramp);
        g.putImageData(px, 0, 0);
        const img = new Image(); // an image, not the canvas: the lab screens use img.src as a CSS background
        img.onload = () => { s.img = img; done(); };
        img.onerror = () => done();
        img.src = c.toDataURL("image/png");
      } catch { done(); } // a tainted canvas or no 2d context: keep the art as loaded
    });
  }));
}

// Loaded sheet names starting with prefix, sorted (so callers can discover variants, e.g. "world/floor_").
export const sheetNames = (prefix) => [...sheets.keys()].filter((n) => n.startsWith(prefix)).sort();

export const SPRITE_K = 0.5; // art px -> arena units
// Draws frame (frame % frames) with its anchor on (x, y); 2 art px = 1 world unit. Returns false when the sheet isn't loaded.
// Rounds the current translation to whole device pixels (scale and rotation untouched), so a sprite drawn at a fractional
// camera position lands on the pixel grid instead of shimmering as the camera glides.
export function snapToPixel(ctx) {
  if (typeof ctx.getTransform !== "function" || typeof ctx.setTransform !== "function") return;
  const m = ctx.getTransform();
  if (!m || m.b || m.c) return; // no matrix, or rotated: a rotated sprite can't sit on the grid anyway
  ctx.setTransform(m.a, m.b, m.c, m.d, Math.round(m.e), Math.round(m.f));
}

export function drawSprite(ctx, name, frame, x, y, { flip = false, scale = 1, alpha = 1 } = {}) {
  const s = getSheet(name);
  if (!s) return false;
  const k = SPRITE_K * scale, f = ((frame % s.frames) + s.frames) % s.frames;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  snapToPixel(ctx);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(s.img, f * s.frameW, 0, s.frameW, s.frameH, -s.anchor[0] * k, -s.anchor[1] * k, s.frameW * k, s.frameH * k);
  ctx.restore();
  return true;
}

// A single-colour silhouette of a sprite frame (source-atop fill), cached per frame and colour, stamped over the sprite for hit flashes.
// Browser only: returns false (draws nothing) without a document or the sheet, so callers can fall back to a shape.
const silhouettes = new Map();
const MAX_SILHOUETTES = 400; // a late fight flashes many types x frames; evicting and rebuilding canvases mid-fight hitches
function silhouette(name, frame, s, colour) {
  const f = ((frame % s.frames) + s.frames) % s.frames, key = `${name}#${f}#${colour}`;
  let c = silhouettes.get(key);
  if (c && c.img === s.img) { silhouettes.delete(key); silhouettes.set(key, c); return c.cv; } // most recently used goes last, so eviction drops the stalest
  if (silhouettes.size >= MAX_SILHOUETTES) {
    const firstKey = silhouettes.keys().next().value;
    silhouettes.delete(firstKey);
  }
  const cv = document.createElement("canvas"), t = cv.getContext("2d");
  if (!t) return null;
  cv.width = s.frameW; cv.height = s.frameH;
  t.drawImage(s.img, f * s.frameW, 0, s.frameW, s.frameH, 0, 0, s.frameW, s.frameH);
  t.globalCompositeOperation = "source-atop"; t.fillStyle = colour; t.fillRect(0, 0, cv.width, cv.height);
  silhouettes.set(key, { cv, img: s.img });
  return cv;
}
export function drawTinted(ctx, name, frame, x, y, { flip = false, sx = 1, sy = 1, scale = 1, colour, alpha = 1 }) {
  if (typeof document === "undefined") return false;
  const s = getSheet(name), cv = s && silhouette(name, frame, s, colour);
  if (!cv) return false;
  const k = SPRITE_K * scale;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha *= alpha; ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.scale(sx, sy);
  ctx.drawImage(cv, -s.anchor[0] * k, -s.anchor[1] * k, s.frameW * k, s.frameH * k);
  ctx.restore();
  return true;
}
