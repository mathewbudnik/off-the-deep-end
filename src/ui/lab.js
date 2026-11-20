// Reel screen: the shared 3-card slot-reel for the opening draft, between-floor picks and endless rewards. Cards spin, lock left to right, one tap picks.
// Also hosts the shared UI helpers (style injection, formatTime, countdown, timeBar, cardText) used by the pod bar, result and the final choice.
// Every screen is a comic-loot pixel terminal (scanlines, flicker-on, ink outlines, hard offset shadows, rarity-coloured rims); frame, button and rarity-tile art arrive via CSS variables once the sheets load.
// No DOM access at import time, so Node tests can import this module.
import { getAugment, iconCode } from "../augments.js";
import { PALETTE, ELEMENT_COLOUR } from "../render/palette.js";
import { FONT, TEXT_FONT } from "../render/type.js";
import { AUGMENT_ELEMENT_MAP } from "../elements.js";
import { AUGMENT_COPY, cardLine, effectLine, statLines } from "./augment-copy.js";
import { getSheet } from "../render/assets.js";
import * as audio from "../audio.js";

export const DRAFT_LABELS = ["Element", "Control", "Defense"]; // not "Kinetic": that is also an element name, and a gravity card sat under it (cycle 1)
// Reel timing (ms): icons cycle every REEL_TICK_MS and card i locks at DRAFT_LOCK_MS[i].
export const REEL_TICK_MS = 70;
export const DRAFT_LOCK_MS = [500, 800, 1100];

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// Time left on a clock that started at startMs: seconds (clamped at 0) and the fraction of `seconds` remaining.
export function countdown(startMs, nowMs, seconds) {
  const left = Math.max(0, seconds - (nowMs - startMs) / 1000);
  return { left, frac: left / seconds };
}

// Card/shop text: an augment's own name and line only (no synergy hints).
export function cardText(id) {
  const a = getAugment(id);
  return `${a.name}\n${a.line}`;
}

// Augment icon: { src, size? } when icons/icon_<id> is loaded (size = the art's frame width), else the emoji. `lookup` is injectable for tests.
// A card whose icon is a two-letter code (a card still waiting on its art) draws as a placeholder tile (iconEl, codeTile).
export function iconFor(id, lookup = getSheet) {
  const s = lookup(`icons/icon_${id}`);
  if (!s?.img?.src) return { emoji: getAugment(id).icon };
  return s.frameW ? { src: s.img.src, size: s.frameW } : { src: s.img.src };
}

// Level pips on a card: owned levels "on", the level this pick gives "next" (it blinks), the rest "off".
export const pipsFor = (level) => [1, 2, 3].map((l) => (l <= level ? "on" : l === level + 1 ? "next" : "off"));

// A pressed card tilts toward the finger (Balatro's cards): degrees about x (top tips back) and y (right turns right).
export const MAX_TILT = 8;
export function tiltFor(px, py, rect) {
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  const nx = clamp((px - rect.left - rect.width / 2) / (rect.width / 2)), ny = clamp((py - rect.top - rect.height / 2) / (rect.height / 2));
  return { rx: Math.round(-ny * MAX_TILT * 10) / 10 || 0, ry: Math.round(nx * MAX_TILT * 10) / 10 || 0 };
}

// Tile size for `art`-px icon art at whole-number `scale`: 24 px art gives today's 32/60/84 px tiles, 32 px art (the item
// revamp, docs/2026-11-02-item-art-revamp.md) 40/76/108, so either stays pixel-crisp.
export const iconPx = (art, scale) => ({ img: art * scale, box: art * scale + (scale === 1 ? 8 : 12) });

// Icon on its rarity tile (whole-number scales only). The CSS sizes 24 px art; other art sizes set the tile inline.
export function iconEl(id, tier, scale = 2) {
  const box = h("span", `ic dl-ic s${scale} ${tier}`);
  const ic = iconFor(id);
  if (ic.src) {
    const img = h("img");
    img.src = ic.src; img.alt = ""; img.draggable = false;
    if (ic.size && ic.size !== 24) {
      const px = iconPx(ic.size, scale);
      img.style.width = img.style.height = `${px.img}px`;
      box.style.width = box.style.height = `${px.box}px`;
    }
    box.appendChild(img);
  } else {
    box.textContent = ic.emoji;
    if (isCode(ic.emoji)) box.className += " ph"; // code-drawn placeholder: the tier-coloured tile with the card's code
  }
  return box;
}

export const isCode = (icon) => /^[A-Z]{2}$/.test(icon ?? "");
// A placeholder icon outside the reel's CSS (watch card, briefing, archive): a rounded tile in the tier colour with the card's code.
export function codeTile(id, px = 24) {
  const tile = h("span", "dl-code");
  tile.textContent = iconCode(id);
  tile.style.cssText = `display:inline-flex;align-items:center;justify-content:center;width:${px}px;height:${px}px;border-radius:${Math.round(px / 5)}px;` +
    `background:${PALETTE.loot[getAugment(id)?.tier] ?? PALETTE.loot.common};color:${PALETTE.ink};font:700 ${Math.round(px * 0.42)}px ${TEXT_FONT};box-shadow:inset 0 0 0 2px ${PALETTE.ink}`;
  tile.setAttribute("aria-hidden", "true");
  return tile;
}

// Sets the 9-slice / tile CSS variables from whatever UI sheets are loaded (names: ours first, then Gemini's). Call after loadAssets resolves.
const urlOf = (look, ...names) => { for (const n of names) { const s = look(n); if (s?.img?.src) return `url(${s.img.src})`; } return null; };
export function applyUiArt(root = document.documentElement, look = getSheet) {
  const put = (k, v) => v && root.style.setProperty(k, v);
  const frame = urlOf(look, "ui/terminal_frame", "ui/terminal_frame_9slice");
  const btn = [urlOf(look, "ui/button_normal", "ui/button_normal_9slice"), urlOf(look, "ui/button_pressed", "ui/button_pressed_9slice"), urlOf(look, "ui/button_disabled", "ui/button_disabled_9slice")];
  const tiles = ["common", "rare", "prismatic", "mythic"].map((t) => urlOf(look, `ui/tile_${t}`, `ui/rarity_${t}`));
  if (frame) { put("--dl-frame", frame); root.classList.add("dl-has-frame"); }
  if (btn.every(Boolean)) { put("--dl-btn", btn[0]); put("--dl-btn-down", btn[1]); put("--dl-btn-off", btn[2]); root.classList.add("dl-has-btn"); }
  if (tiles.every(Boolean)) { ["common", "rare", "prismatic", "mythic"].forEach((t, i) => put(`--dl-tile-${t}`, tiles[i])); root.classList.add("dl-has-tiles"); }
}

export const TERMINAL_CSS = `
.dl{--bg:${PALETTE.term.panel};--panel:${PALETTE.world.deep};--ink:${PALETTE.ink};--fg:${PALETTE.term.text};--dim:${PALETTE.term.dim};--accent:${PALETTE.crit};
  --common:${PALETTE.loot.common};--rare:${PALETTE.loot.rare};--prism:${PALETTE.loot.prismatic};--mythic:${PALETTE.loot.mythic};
  position:absolute;z-index:1;inset:0;box-sizing:border-box;background:var(--bg);color:var(--fg);pointer-events:auto;
  font:400 18px/1.15 ${TEXT_FONT};font-variant-ligatures:none;display:flex;flex-direction:column;
  padding:8px 10px;gap:6px;overflow-x:hidden;user-select:none;-webkit-user-select:none;touch-action:manipulation;
  paint-order:stroke fill;-webkit-text-stroke:2px var(--ink);text-shadow:2px 2px 0 var(--ink);
  box-shadow:inset 0 0 0 3px var(--ink);animation:dl-on 180ms linear}
.dl::after,.dl-podbar::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,${PALETTE.world.abyss}14 0 1px,transparent 1px 3px)}
@keyframes dl-on{0%{opacity:0}30%{opacity:.85}45%{opacity:.25}65%{opacity:1}80%{opacity:.7}100%{opacity:1}}
.dl-title{padding:0 44px}
.dl-lab{padding:calc(52px + env(safe-area-inset-top,0px)) calc(10px + env(safe-area-inset-right,0px)) calc(8px + env(safe-area-inset-bottom,0px)) calc(10px + env(safe-area-inset-left,0px))}
@keyframes dl-reel{from{transform:translateY(-4px);opacity:.55}to{transform:translateY(4px);opacity:1}}
.dl-draft{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-items:center;align-content:center}
.dl-draft .dl-card{position:relative;min-width:0;max-height:360px;min-height:200px;margin:12px 0;background:${PALETTE.term.panel};border:3px solid var(--common);border-radius:0;padding:10px 6px;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;cursor:pointer;overflow:hidden;
  box-shadow:3px 3px 0 var(--ink);transition:transform .12s}
.dl-draft .dl-card.rare{border-color:var(--rare)}
.dl-draft .dl-card:hover:not(.revealing),.dl-draft .dl-card:focus-visible{transform:translate(-2px,-3px);box-shadow:5px 6px 0 var(--ink);outline:none}
.dl-draft .dl-card.revealing{cursor:wait}
.dl-draft .revealing .dl-ic{animation:dl-reel 70ms linear infinite}
.dl-draft .dl-card.lock{animation:dl-lock .35s ease-out}
.dl-draft .br{font-size:14px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
.dl-draft .nm{font-size:20px;color:var(--common)}
.dl-draft .dl-card.rare .nm{color:var(--rare)}.dl-draft .dl-card.prismatic .nm{color:var(--prism)}.dl-draft .dl-card.mythic .nm{color:var(--mythic)}
.dl-draft .pip{width:10px;height:10px;border-radius:0;flex:none;border:2px solid var(--ink)}
.dl-draft .dl-card.prismatic{border-color:var(--prism)}.dl-draft .dl-card.mythic{border-color:var(--mythic)}
.dl-draft .dl-card.pulse{animation:dl-pulse .6s ease-in-out infinite alternate}
@keyframes dl-pulse{to{transform:scale(1.06)}}
.dl-draft .tx{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.dl-draft .tag{display:inline-flex;align-items:center;gap:4px;font-size:15px;color:var(--dim)}
.dl-draft .line{font-size:17px;color:var(--fg)}
.dl-draft .stats{display:flex;flex-direction:column;gap:1px;margin-top:2px;padding-top:4px;border-top:1px dashed var(--dim);font-size:13px;line-height:1.25;color:var(--dim)}
.dl-draft .revealing .line,.dl-draft .revealing .tag,.dl-draft .revealing .stats{visibility:hidden}
.dl-strip{flex:none;display:flex;flex-wrap:wrap;gap:4px 8px;justify-content:center;align-items:center;min-height:36px}
.dl-strip .sitem{display:inline-flex;align-items:center;gap:2px}.dl-strip .sl{font-size:14px;color:var(--dim)}
@media (max-width:519px){
.dl-draft{grid-template-columns:1fr;overflow-y:auto;align-content:start;align-content:safe center;grid-auto-rows:max-content;padding-top:6px}
.dl-draft .dl-card{flex-direction:row;min-height:0;max-height:none;margin:4px 0;padding:8px 10px;text-align:left;justify-content:flex-start}
.dl-draft .tx{align-items:flex-start;flex:1}
}
.dl-tip{position:absolute;left:10px;right:10px;bottom:16px;background:var(--bg);border:3px solid var(--common);box-shadow:3px 3px 0 var(--ink);padding:8px 10px;
  font-size:17px;white-space:pre-wrap;text-align:center;pointer-events:none;z-index:2}
@keyframes dl-lock{0%{outline:6px solid var(--accent);scale:1.08}100%{outline:6px solid transparent;scale:1}}
/* Pick screens: the arena shows through; each rarity has its own life (never on what the build owns: no hints); cards bob, lift and get stamped. */
.dl-lab{background:rgba(7,6,15,.74)}
.dl-draft .dl-card{animation:dl-bob 3.2s ease-in-out infinite}
.dl-draft .dl-card:nth-child(2){animation-delay:-1.1s}.dl-draft .dl-card:nth-child(3){animation-delay:-2.2s}
@keyframes dl-bob{50%{translate:0 -3px}}
.dl-draft .dl-card:active:not(.revealing),.dl-draft .dl-card.tilting{transform:perspective(600px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) scale(1.04);box-shadow:6px 9px 0 var(--ink)}
.dl-draft .dl-card.rare{animation:dl-bob 3.2s ease-in-out infinite,dl-pulse-rare 2.4s ease-in-out infinite}
@keyframes dl-pulse-rare{50%{box-shadow:3px 3px 0 var(--ink),0 0 18px 2px var(--rare)}}
.dl-draft .dl-card.prismatic{animation:dl-bob 3.2s ease-in-out infinite,dl-prism 3s linear infinite}
@keyframes dl-prism{0%,100%{border-color:#FF4D6D;box-shadow:3px 3px 0 var(--ink),0 0 16px #FF4D6D}20%{border-color:#FFB547;box-shadow:3px 3px 0 var(--ink),0 0 16px #FFB547}40%{border-color:#5BE38A;box-shadow:3px 3px 0 var(--ink),0 0 16px #5BE38A}60%{border-color:#3EC1FF;box-shadow:3px 3px 0 var(--ink),0 0 16px #3EC1FF}80%{border-color:#B05CFF;box-shadow:3px 3px 0 var(--ink),0 0 16px #B05CFF}}
.dl-draft .dl-card.prismatic::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 35%,#FFFFFF2E 50%,transparent 65%);background-size:250% 100%;animation:dl-sheen 2.6s ease-in-out infinite}
@keyframes dl-sheen{0%{background-position:120% 0}60%,100%{background-position:-120% 0}}
.dl-draft .dl-card::before{content:"";position:absolute;inset:0;pointer-events:none}
.dl-draft .dl-card.rare::before{background:linear-gradient(105deg,transparent 42%,#FFFFFF24 50%,transparent 58%);background-size:300% 100%;animation:dl-sweep 4.5s ease-in-out infinite}
@keyframes dl-sweep{0%{background-position:130% 0}45%,100%{background-position:-130% 0}}
.dl-draft .dl-card.prismatic::before{background:linear-gradient(115deg,#FF4D6D2E,#FFB5472E,#5BE38A2E,#3EC1FF2E,#B05CFF2E,#FF4D6D2E);background-size:300% 300%;mix-blend-mode:screen;animation:dl-holo 5s linear infinite}
@keyframes dl-holo{to{background-position:300% 300%}}
.dl-draft .dl-card.mythic::before{background:repeating-linear-gradient(120deg,transparent 0 10px,#FFD27A14 12px,transparent 16px),linear-gradient(135deg,#B05CFF1A,transparent 50%,#FFD27A1A);background-size:200% 200%,100% 100%;mix-blend-mode:screen;animation:dl-foil 3.2s linear infinite}
@keyframes dl-foil{to{background-position:200% 0,0 0}}
.dl-draft .pips{display:inline-flex;gap:4px;margin-top:2px}.dl-draft .pips i{width:8px;height:8px;border:2px solid var(--dim);display:inline-block}
.dl-draft .pips i.on{background:var(--accent);border-color:var(--accent)}.dl-draft .pips i.next{border-color:var(--accent);animation:dl-blink 1s steps(2) infinite}
.dl-draft .revealing .pips{visibility:hidden}
/* Calm: the FX button (reduce effects) stills every card finish and motion. */
.dl-calm .dl-draft .dl-card,.dl-calm .dl-draft .dl-card::before,.dl-calm .dl-draft .dl-card::after,.dl-calm .dl-draft .pips i{animation:none!important}
.dl-calm .dl-draft .dl-card::before{display:none}
.dl-draft .dl-card.mythic{animation:dl-bob 3.2s ease-in-out infinite,dl-heat 1.6s ease-in-out infinite}
@keyframes dl-heat{50%{box-shadow:3px 3px 0 var(--ink),0 0 22px 4px var(--mythic)}}
.dl-draft .dl-card.mythic::after{content:"";position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(circle,#FFD27A 0 1.5px,transparent 2.5px) 12% 100%/100% 100% no-repeat,radial-gradient(circle,#FF9F1A 0 1.5px,transparent 2.5px) 48% 100%/100% 100% no-repeat,radial-gradient(circle,#FFD27A 0 1px,transparent 2px) 83% 100%/100% 100% no-repeat;
  animation:dl-sparks 2.2s linear infinite}
@keyframes dl-sparks{0%{background-position:12% 105%,48% 115%,83% 110%;opacity:0}15%{opacity:1}100%{background-position:16% -10%,44% -5%,86% -15%;opacity:0}}
.dl-draft .dl-card.picked{animation:dl-picked .45s ease-out forwards;z-index:2}
@keyframes dl-picked{30%{transform:scale(1.08) rotate(-1.5deg)}100%{transform:scale(1.04)}}
.dl-draft .dl-card.gone{animation:dl-gone .32s ease-in forwards}.dl-draft .dl-card.gone.left{animation-name:dl-gone-left}
@keyframes dl-gone{to{opacity:0;transform:translateX(48px) scale(.9)}}@keyframes dl-gone-left{to{opacity:0;transform:translateX(-48px) scale(.9)}}
.dl-stamp{position:absolute;left:50%;top:50%;z-index:3;transform:translate(-50%,-50%) rotate(-12deg) scale(2.4);opacity:0;font:400 30px ${FONT};color:#D8263C;border:3px solid #D8263C;
  padding:0 10px;letter-spacing:.08em;-webkit-text-stroke:0;text-shadow:none;background:#07060F99;animation:dl-stamp .2s ease-in forwards .05s;pointer-events:none}
@keyframes dl-stamp{to{opacity:.95;transform:translate(-50%,-50%) rotate(-12deg) scale(1)}}
.dl-vnote{position:absolute;z-index:4;font:26px/1 'Gochi Hand',cursive;color:#F4F1E8;-webkit-text-stroke:0;text-shadow:2px 2px 0 #07060F,-1px -1px 0 #07060F,1px -1px 0 #07060F,-1px 1px 0 #07060F;
  transform:rotate(-5deg);opacity:0;animation:dl-vnote .25s ease-out forwards .22s;pointer-events:none;white-space:nowrap}
@keyframes dl-vnote{to{opacity:1}}
@media (prefers-reduced-motion:reduce){.dl-draft .dl-card,.dl-draft .dl-card::before,.dl-draft .dl-card::after,.dl-stamp,.dl-vnote{animation:none!important}.dl-stamp,.dl-vnote{opacity:1;transform:translate(-50%,-50%) rotate(-12deg)}.dl-vnote{transform:rotate(-5deg)}}
@media (prefers-reduced-motion:reduce){.dl,.dl-podbar,.dl-bar.low i,.dl-draft .revealing .dl-ic,.dl-draft .dl-card.lock,.dl-draft .dl-card.pulse{animation:none}}
.dl-has-frame .dl{border:8px solid transparent;border-image:var(--dl-frame) 8 fill/8px stretch;box-shadow:none;image-rendering:pixelated}
.dl *{box-sizing:border-box}
.dl-scroll{overflow-y:auto;overflow-x:hidden}
.dl-hd{display:flex;justify-content:space-between;align-items:center;font-weight:700}
.dl-bar{flex:0 0 8px;background:${PALETTE.world.edge};overflow:hidden;border:2px solid var(--ink)}
.dl-bar i{display:block;height:100%;background:var(--fg)}
.dl-bar.low i{background:var(--accent);animation:dl-blink .5s ease-in-out infinite}
@keyframes dl-blink{50%{opacity:.45}}
.dl-hint{text-align:center;color:var(--dim);font-size:12px}
.dl-note{text-align:center;color:var(--fg);font-size:16px;margin:-4px 16px 6px}
.dl-ic{display:inline-flex;align-items:center;justify-content:center;flex:none;border:3px solid var(--common);border-radius:0;background:${PALETTE.world.abyss} var(--tile,none) center/100% 100% no-repeat;
  image-rendering:pixelated;line-height:1;text-shadow:none;-webkit-text-stroke:0}
.dl-ic.s1{width:32px;height:32px;font-size:18px}.dl-ic.s2{width:60px;height:60px;font-size:30px}.dl-ic.s3{width:84px;height:84px;font-size:44px}
.dl-ic img{image-rendering:pixelated}.dl-ic.s1 img{width:24px;height:24px}.dl-ic.s2 img{width:48px;height:48px}.dl-ic.s3 img{width:72px;height:72px}
.dl-ic.rare{border-color:var(--rare)}.dl-ic.prismatic{border-color:var(--prism)}.dl-ic.mythic{border-color:var(--mythic)}
.dl-ic.ph{border-radius:22%;border-color:${PALETTE.ink};color:${PALETTE.ink};font-weight:700;font-family:${TEXT_FONT};background:${PALETTE.loot.common}}
.dl-ic.ph.rare{background:${PALETTE.loot.rare}}.dl-ic.ph.prismatic{background:${PALETTE.loot.prismatic}}.dl-ic.ph.mythic{background:${PALETTE.loot.mythic}} /* literal colours: the tile also shows outside .dl (the pause list) */
.dl-ic.ph.s1{font-size:12px}.dl-ic.ph.s2{font-size:22px}.dl-ic.ph.s3{font-size:32px}
.dl-has-tiles .dl-ic{border-color:transparent}
.dl-has-tiles .dl-ic.ph{border-color:${PALETTE.ink}}
.dl-has-tiles .dl-ic.common{--tile:var(--dl-tile-common)}.dl-has-tiles .dl-ic.rare{--tile:var(--dl-tile-rare)}
.dl-has-tiles .dl-ic.prismatic{--tile:var(--dl-tile-prismatic)}.dl-has-tiles .dl-ic.mythic{--tile:var(--dl-tile-mythic)}
.dl-btn{min-height:44px;border:3px solid var(--common);border-radius:0;background:${PALETTE.term.panel};color:var(--accent);
  font:400 21px ${FONT};padding:0 18px;cursor:pointer;paint-order:stroke fill;-webkit-text-stroke:3px var(--ink);text-shadow:2px 2px 0 var(--ink);box-shadow:3px 3px 0 var(--ink)}
.dl-btn:active:not(:disabled){background:${PALETTE.world.abyss};box-shadow:1px 1px 0 var(--ink);transform:translate(2px,2px)}
.dl-btn:disabled{opacity:.45;cursor:default}
.dl-btn.alt{color:var(--fg)}
.dl-has-btn .dl-btn{border:6px solid transparent;border-image:var(--dl-btn) 6 fill/6px stretch;background:none;padding:0 12px;image-rendering:pixelated;box-shadow:none}
.dl-has-btn .dl-btn:active:not(:disabled){border-image-source:var(--dl-btn-down);padding-top:0;transform:none}
.dl-has-btn .dl-btn:disabled{border-image-source:var(--dl-btn-off)}
.dl-row{display:flex;gap:8px;align-items:center}
.dl-offer{display:flex;gap:10px;align-items:center;background:var(--panel);border:3px solid var(--common);border-radius:0;box-shadow:3px 3px 0 var(--ink);padding:8px 10px;min-height:64px}
.dl-offer.rare{border-color:var(--rare)}.dl-offer.mythic{border-color:var(--mythic)}.dl-offer.prismatic{border-color:var(--prism)}
.dl-offer .ic{font-size:30px}.dl-offer .dl-ic{font-size:30px}.dl-offer .tx{flex:1;min-width:0}.dl-offer .nm{font-weight:700}.dl-offer .ln{font-size:12px;color:var(--dim)}
.dl-offer.ghost{opacity:.5;filter:grayscale(.6)}
.dl-title{font-family:${FONT};font-size:34px;font-weight:400;text-align:center;color:var(--common);-webkit-text-stroke:3px var(--ink);text-shadow:3px 3px 0 var(--ink)}
.dl-pre{user-select:text;-webkit-user-select:text;white-space:pre-wrap;background:var(--panel);border:3px solid var(--common);box-shadow:3px 3px 0 var(--ink);padding:12px;font-size:16px;text-align:center;line-height:1.5}
.dl-react{color:var(--accent);text-align:center;font-weight:700}
`;

// Shrinking bar: set(frac, left) fills it to frac and turns it orange at 3 s or less.
export function timeBar() {
  const el = h("div", "dl-bar"), fill = h("i");
  el.appendChild(fill);
  return { el, set(frac, left) { fill.style.width = `${frac * 100}%`; el.classList.toggle("low", left <= 3); } };
}

// Runs a bar with requestAnimationFrame and calls onEnd once at 0. Returns stop(), which cancels it.
export function runCountdown(seconds, bar, onEnd) {
  const start = Date.now();
  let raf = 0, stopped = false;
  const step = () => {
    if (stopped) return;
    const c = countdown(start, Date.now(), seconds);
    bar.set(c.frac, c.left);
    if (c.left > 0) { raf = requestAnimationFrame(step); return; }
    stopped = true;
    onEnd();
  };
  step();
  return () => { stopped = true; cancelAnimationFrame(raf); };
}

export function ensureStyle() {
  if (document.getElementById("dl-ui-style")) return;
  const s = document.createElement("style");
  s.id = "dl-ui-style";
  s.textContent = TERMINAL_CSS;
  document.head.appendChild(s);
}

// Tiny element builder.
export function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export const PULSE_MS = 5000;
export const AUTO_MS = 8000;
export const LONG_PRESS_MS = 450;
// A tap may choose once the cards are revealed and holdMs has passed since (holdMs 0: at once).
export const canChoose = ({ revealing, sinceReveal, holdMs }) => !revealing && (holdMs <= 0 || sinceReveal >= holdMs);

// One reel for every pick (opening draft, between floors, endless reward). Cards spin, lock left to right, one tap picks.
// The middle card pulses PULSE_MS after the last lock and is auto-picked at AUTO_MS (unless autoPick is false: the opening draft must not spend the day's attempt without a tap).
// With no offers: one Continue button. `reroll` ({ left, onReroll }) adds a reroll button (between-floor reels only).
// `layers: false` leaves the element-against-layer stat line off (a new player); `note` is a one-time line under the title, never on a card; `vNote: false` leaves Dr. V's card note off (the intro); `holdMs` keeps a tap from choosing until that long after the reveal (long-press to read still works).
export function showReel(root, { offers, owned, title, labels, autoPick = true, reroll = null, layers = true, note = null, vNote = true, holdMs = 0 }, onPick) {
  ensureStyle();
  let done = false;
  let revealing = offers.length > 0 && !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let revealedAt = Date.now();
  let reelTimer = null, pressTimer = null, pressed = false, tip = null;
  const timers = [], autoTimers = [];
  let armed = false;

  const screen = h("div", "dl dl-lab");
  const grid = h("div", "dl-draft");
  screen.append(h("div", "dl-title", title), ...(note ? [h("div", "dl-note", note)] : []), grid);
  root.appendChild(screen);

  const hideTip = () => {
    clearTimeout(pressTimer);
    if (!tip) return;
    tip.remove(); tip = null;
    if (!done && armed) armAuto(); // auto-pick restarts when the tooltip closes
  };
  const showTip = (id) => {
    hideTip();
    disarmAuto(); // the auto-pick waits while the tooltip is open
    const have = owned.get(id) || 0;
    const levels = [1, 2, 3].map((l) => `Lv${l}${l === have ? " (yours)" : ""}: ${effectLine(id, l)}`); // the real rule at every level
    tip = h("div", "dl-tip", [...levels, ...statLines(id, Math.max(1, have), { layers }), AUGMENT_COPY[id]?.flavor].filter(Boolean).join("\n"));
    screen.appendChild(tip);
  };

  const cardIcon = (id) => { const a = getAugment(id), ic = iconEl(id, a.tier, 3); ic.setAttribute("aria-hidden", "true"); return ic; };
  const cards = offers.map((id, i) => {
    const a = getAugment(id), lvl = owned.get(id) || 0, el = AUGMENT_ELEMENT_MAP[id];
    const c = h("div", `dl-card ${a.tier}`);
    c.setAttribute("role", "button");
    c.tabIndex = 0;
    c.classList.toggle("revealing", revealing);
    const tx = h("div", "tx");
    if (labels?.[i]) tx.appendChild(h("span", "br", labels[i]));
    tx.appendChild(h("span", "nm", a.name));
    if (el && el !== "kinetic" && ELEMENT_COLOUR[el]) {
      const tag = h("span", "tag"), pip = h("span", "pip");
      pip.style.background = ELEMENT_COLOUR[el];
      tag.append(pip, h("span", "", el[0].toUpperCase() + el.slice(1)));
      tx.appendChild(tag);
    }
    const pips = h("span", "pips");
    pips.setAttribute("aria-label", `Level ${lvl} of 3`);
    for (const p of pipsFor(lvl)) pips.appendChild(h("i", p));
    tx.appendChild(pips);
    tx.appendChild(h("span", "line", cardLine(id, lvl)));
    const st = statLines(id, Math.min(3, lvl + 1), { layers }); // the stat block: every number behind the rule
    if (st.length) { const box = h("div", "stats"); for (const l of st) box.appendChild(h("span", "", l)); tx.appendChild(box); }
    c.append(cardIcon(id), tx);
    const tilt = (e) => { // the pressed card leans toward the finger
      if (revealing || !c.getBoundingClientRect) return;
      const t = tiltFor(e.clientX, e.clientY, c.getBoundingClientRect());
      c.style.setProperty?.("--rx", `${t.rx}deg`); c.style.setProperty?.("--ry", `${t.ry}deg`);
      c.classList.add("tilting");
    };
    c.addEventListener("pointerdown", tilt);
    c.addEventListener("pointermove", (e) => { if (c.classList.contains("tilting")) tilt(e); });
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) c.addEventListener(type, () => c.classList.remove("tilting"));
    c.addEventListener("click", () => { if (pressed) { pressed = false; return; } choose(id); });
    c.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      choose(id);
    });
    c.addEventListener("pointerdown", () => { if (revealing) return; pressed = false; clearTimeout(pressTimer); pressTimer = setTimeout(() => { pressed = true; showTip(id); }, LONG_PRESS_MS); });
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) c.addEventListener(type, hideTip);
    c.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !revealing) showTip(id); }); // a touch tap must not open it: long-press is the touch path
    grid.appendChild(c);
    return c;
  });

  // A pick lands: the card is stamped, the others slide away and Dr. V reacts, then the pick goes through PICK_MS later.
  // With reduced motion it goes through at once.
  function choose(id) {
    if (done || !canChoose({ revealing, sinceReveal: Date.now() - revealedAt, holdMs })) return;
    if (globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { destroy(); onPick(id); return; }
    done = true;
    clearTimeout(pressTimer); clearInterval(reelTimer); disarmAuto();
    if (tip) { tip.remove(); tip = null; }
    const i = offers.indexOf(id), card = cards[i];
    if (card) {
      card.classList.add("picked");
      card.appendChild(h("div", "dl-stamp", "SPLICED"));
      cards.forEach((c, k) => { if (k !== i) { c.classList.add("gone"); if (k < i) c.classList.add("left"); } }); // the others slide away from it
      if (vNote) {
        const note = h("div", "dl-vnote", drVNote(id)), cr = card.getBoundingClientRect?.(), sr = screen.getBoundingClientRect?.();
        if (cr && sr) Object.assign(note.style, { left: `${Math.max(8, cr.right - sr.left - 150)}px`, top: `${cr.bottom - sr.top - 14}px` });
        screen.appendChild(note);
      }
    }
    timers.push(setTimeout(() => { destroy(); onPick(id); }, PICK_MS));
  }

  function destroy() {
    done = true;
    clearInterval(reelTimer);
    clearTimeout(pressTimer);
    for (const t of timers) clearTimeout(t);
    disarmAuto();
    screen.remove();
  }

  // After the last lock: pulse the middle card, then take it.
  function disarmAuto() { for (const t of autoTimers.splice(0)) clearTimeout(t); }
  function armAuto() {
    armed = true;
    disarmAuto();
    for (const c of cards) c.setAttribute("aria-disabled", "false");
    const mid = cards[1] ?? cards[0], id = offers[cards[1] ? 1 : 0];
    mid.classList.remove("pulse");
    autoTimers.push(setTimeout(() => mid.classList.add("pulse"), PULSE_MS));
    if (autoPick) autoTimers.push(setTimeout(() => choose(id), AUTO_MS));
  }

  if (owned.size) {
    const strip = h("div", "dl-strip");
    for (const [id, lvl] of owned) {
      const item = h("span", "sitem");
      item.append(iconEl(id, getAugment(id).tier, 1), h("span", "sl", `Lv${lvl}`));
      strip.appendChild(item);
    }
    screen.appendChild(strip);
  }

  // Between-floor reels only: redraw the cards in the same rarity (reroll.left per run). Live once the cards lock.
  if (reroll && offers.length) {
    const btn = h("button", "dl-btn alt dl-reroll", reroll.left > 0 ? `REROLL · ${reroll.left} LEFT` : "NO REROLLS");
    btn.disabled = reroll.left <= 0;
    btn.addEventListener("click", () => { if (done || revealing || reroll.left <= 0) return; destroy(); reroll.onReroll(); });
    screen.appendChild(btn);
  }

  if (!offers.length) {
    const btn = h("button", "dl-btn", "Continue");
    btn.addEventListener("click", () => { if (done) return; destroy(); onPick(null); });
    screen.appendChild(btn);
  } else if (revealing) {
    for (const c of cards) c.setAttribute("aria-disabled", "true");
    const revealStart = Date.now();
    const total = DRAFT_LOCK_MS.at(-1);
    const progress = () => Math.max(0, Math.min(1, (Date.now() - revealStart) / total));
    let frame = 0;
    // Spinning cards cycle through the offered icons; cosmetic only, never draws from an RNG.
    reelTimer = setInterval(() => {
      frame++;
      audio.playReelTick(progress());
      cards.forEach((card, i) => {
        if (!card.classList.contains("revealing")) return;
        const id = offers[(frame + i) % offers.length];
        card.querySelector(".ic").replaceWith(cardIcon(id));
      });
    }, REEL_TICK_MS);
    cards.forEach((card, i) => {
      timers.push(setTimeout(() => {
        card.querySelector(".ic").replaceWith(cardIcon(offers[i]));
        card.classList.remove("revealing");
        card.classList.add("lock");
        audio.playReelLock(i);
        if (i === cards.length - 1) {
          clearInterval(reelTimer);
          revealing = false;
          revealedAt = Date.now();
          armAuto();
        }
      }, DRAFT_LOCK_MS[Math.min(i, DRAFT_LOCK_MS.length - 1)]));
    });
  } else armAuto();
  return { destroy };
}

// Dr. V's one-line reaction to a pick, by rarity. Chosen from the id, never Math.random: lab visuals draw no randomness.
export const DR_V_NOTES = {
  common: ["noted.", "sensible.", "a classic.", "steady hands."],
  rare: ["interesting.", "ooh.", "good instinct.", "now we're talking."],
  prismatic: ["bold.", "that one bites.", "noted. for the autopsy.", "the readings just spiked."],
  mythic: ["oh no. do it.", "this will be loud.", "Dr. V approves. probably.", "evacuate the observation deck."],
};
export const drVNote = (id) => {
  const lines = DR_V_NOTES[getAugment(id)?.tier] ?? DR_V_NOTES.common;
  return lines[[...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % lines.length];
};
export const PICK_MS = 650; // the stamp and the note before the pick goes through

// Opening draft: day.draft on the shared reel; onRelease(id).
export function showLab(root, day, onRelease, { layers = true } = {}) {
  return showReel(root, { offers: day.draft, owned: new Map(), title: "Pick your starter", labels: DRAFT_LABELS, autoPick: false, layers }, onRelease);
}
