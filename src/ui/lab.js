// Reel screen: the shared 3-card slot-reel for the opening draft, between-floor picks and endless rewards. Cards spin, lock left to right, one tap picks.
// Also hosts the shared UI helpers (style injection, formatTime, countdown, timeBar, cardText) used by the pod bar, result and the final choice.
// Every screen is a comic-loot pixel terminal (scanlines, flicker-on, ink outlines, hard offset shadows, rarity-coloured rims); frame, button and rarity-tile art arrive via CSS variables once the sheets load.
// No DOM access at import time, so Node tests can import this module.
import { getAugment } from "../augments.js";
import { PALETTE, ELEMENT_COLOUR } from "../render/palette.js";
import { FONT } from "../render/type.js";
import { AUGMENT_ELEMENT_MAP } from "../elements.js";
import { AUGMENT_COPY, cardLine } from "./augment-copy.js";
import { comboFor } from "../reactions.js";
import { isBossCounter } from "../offers.js";
import { getSheet } from "../render/assets.js";
import * as audio from "../audio.js";

export const DRAFT_LABELS = ["Element", "Kinetic", "Defense"];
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

// Augment icon: { src } when icons/icon_<id> is loaded, else the emoji. `lookup` is injectable for tests.
export function iconFor(id, lookup = getSheet) {
  const s = lookup(`icons/icon_${id}`);
  return s?.img?.src ? { src: s.img.src } : { emoji: getAugment(id).icon };
}

// Icon on its rarity tile: scale 1 = 24 px art on a 28 px tile, 2 = 48 px on 56 px (whole-number scales only).
export function iconEl(id, tier, scale = 2) {
  const box = h("span", `ic dl-ic s${scale} ${tier}`);
  const ic = iconFor(id);
  if (ic.src) {
    const img = h("img");
    img.src = ic.src; img.alt = ""; img.draggable = false;
    box.appendChild(img);
  } else box.textContent = ic.emoji;
  return box;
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
  font:400 14px/1.25 ${FONT};display:flex;flex-direction:column;
  padding:8px 10px;gap:6px;overflow-x:hidden;user-select:none;-webkit-user-select:none;touch-action:manipulation;
  paint-order:stroke fill;-webkit-text-stroke:2px var(--ink);text-shadow:2px 2px 0 var(--ink);
  box-shadow:inset 0 0 0 3px var(--ink);animation:dl-on 180ms linear}
.dl::after,.dl-podbar::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,${PALETTE.world.abyss}14 0 1px,transparent 1px 3px)}
@keyframes dl-on{0%{opacity:0}30%{opacity:.85}45%{opacity:.25}65%{opacity:1}80%{opacity:.7}100%{opacity:1}}
.dl-title{padding:0 44px}
.dl-lab{padding:calc(8px + env(safe-area-inset-top,0px)) calc(10px + env(safe-area-inset-right,0px)) calc(8px + env(safe-area-inset-bottom,0px)) calc(10px + env(safe-area-inset-left,0px))}
@keyframes dl-reel{from{transform:translateY(-4px);opacity:.55}to{transform:translateY(4px);opacity:1}}
.dl-draft{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-items:center;align-content:center}
.dl-draft .dl-card{position:relative;min-width:0;max-height:260px;min-height:200px;margin:12px 0;background:${PALETTE.term.panel};border:3px solid var(--common);border-radius:0;padding:10px 6px;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;cursor:pointer;overflow:hidden;
  box-shadow:3px 3px 0 var(--ink);transition:transform .12s}
.dl-draft .dl-card.rare{border-color:var(--rare)}
.dl-draft .dl-card:hover:not(.revealing),.dl-draft .dl-card:focus-visible{transform:translate(-2px,-3px);box-shadow:5px 6px 0 var(--ink);outline:none}
.dl-draft .dl-card.revealing{cursor:wait}
.dl-draft .revealing .dl-ic{animation:dl-reel 70ms linear infinite}
.dl-draft .dl-card.lock{animation:dl-lock .35s ease-out}
.dl-draft .br{font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
.dl-draft .nm{font-size:14px;font-weight:700;color:var(--common);-webkit-text-stroke:3px var(--ink)}
.dl-draft .dl-card.rare .nm{color:var(--rare)}.dl-draft .dl-card.prismatic .nm{color:var(--prism)}.dl-draft .dl-card.mythic .nm{color:var(--mythic)}
.dl-draft .pip{width:10px;height:10px;border-radius:0;flex:none;border:2px solid var(--ink)}
.dl-draft .dl-card.prismatic{border-color:var(--prism)}.dl-draft .dl-card.mythic{border-color:var(--mythic)}
.dl-draft .dl-card.pulse{animation:dl-pulse .6s ease-in-out infinite alternate}
@keyframes dl-pulse{to{transform:scale(1.06)}}
.dl-draft .tx{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.dl-draft .tag{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--dim)}
.dl-draft .line{font-size:12px;font-weight:700;color:var(--fg)}
.dl-draft .combo{font-size:11px;font-weight:700;color:${PALETTE.crit};animation:dl-glow .8s ease-in-out infinite alternate}
.dl-draft .dl-card.comboing{box-shadow:3px 3px 0 var(--ink),0 0 10px 2px ${PALETTE.crit}}
@keyframes dl-glow{from{opacity:.65}to{opacity:1}}
.dl-draft .revealing .line,.dl-draft .revealing .combo,.dl-draft .revealing .tag,.dl-draft .revealing .counter{visibility:hidden}
.dl-draft .counter{position:absolute;top:4px;right:4px;width:24px;height:24px;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(2px 2px 0 var(--ink))}
.dl-draft .counter-dot{background:${PALETTE.world.plate};border:2px solid var(--ink)}
.dl-strip{flex:none;display:flex;flex-wrap:wrap;gap:4px 8px;justify-content:center;align-items:center;min-height:36px}
.dl-strip .sitem{display:inline-flex;align-items:center;gap:2px}.dl-strip .sl{font-size:10px;color:var(--dim)}
@media (max-width:519px){
.dl-draft{grid-template-columns:1fr;overflow-y:auto;align-content:start}
.dl-draft .dl-card{flex-direction:row;min-height:0;max-height:none;margin:4px 0;padding:8px 10px;text-align:left;justify-content:flex-start}
.dl-draft .tx{align-items:flex-start;flex:1}
}
.dl-tip{position:absolute;left:10px;right:10px;bottom:16px;background:var(--bg);border:3px solid var(--common);box-shadow:3px 3px 0 var(--ink);padding:8px 10px;
  font-size:12px;white-space:pre-wrap;text-align:center;pointer-events:none;z-index:2}
@keyframes dl-lock{0%{outline:6px solid var(--accent)}100%{outline:6px solid transparent}}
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
.dl-ic{display:inline-flex;align-items:center;justify-content:center;flex:none;border:3px solid var(--common);border-radius:0;background:${PALETTE.world.abyss} var(--tile,none) center/100% 100% no-repeat;
  image-rendering:pixelated;line-height:1;text-shadow:none;-webkit-text-stroke:0}
.dl-ic.s1{width:32px;height:32px;font-size:18px}.dl-ic.s2{width:60px;height:60px;font-size:30px}.dl-ic.s3{width:84px;height:84px;font-size:44px}
.dl-ic img{image-rendering:pixelated}.dl-ic.s1 img{width:24px;height:24px}.dl-ic.s2 img{width:48px;height:48px}.dl-ic.s3 img{width:72px;height:72px}
.dl-ic.rare{border-color:var(--rare)}.dl-ic.prismatic{border-color:var(--prism)}.dl-ic.mythic{border-color:var(--mythic)}
.dl-has-tiles .dl-ic{border-color:transparent}
.dl-has-tiles .dl-ic.common{--tile:var(--dl-tile-common)}.dl-has-tiles .dl-ic.rare{--tile:var(--dl-tile-rare)}
.dl-has-tiles .dl-ic.prismatic{--tile:var(--dl-tile-prismatic)}.dl-has-tiles .dl-ic.mythic{--tile:var(--dl-tile-mythic)}
.dl-btn{min-height:44px;border:3px solid var(--common);border-radius:0;background:${PALETTE.term.panel};color:var(--accent);
  font:700 16px ${FONT};padding:0 18px;cursor:pointer;paint-order:stroke fill;-webkit-text-stroke:3px var(--ink);text-shadow:2px 2px 0 var(--ink);box-shadow:3px 3px 0 var(--ink)}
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
.dl-title{font-size:26px;font-weight:700;text-align:center;color:var(--common);-webkit-text-stroke:3px var(--ink);text-shadow:3px 3px 0 var(--ink)}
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

// Small boss-strain mark for cards that counter today's boss: boss frame 0 on a canvas, or a plain square when the sheet is missing.
function counterMark() {
  const s = getSheet("mutants/boss_amalgam_idle");
  const cv = s?.img ? h("canvas", "counter") : null;
  const ctx = cv?.getContext?.("2d");
  let mark = cv;
  if (!ctx) mark = h("div", "counter counter-dot");
  else {
    cv.width = s.frameW; cv.height = s.frameH;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(s.img, 0, 0, s.frameW, s.frameH, 0, 0, cv.width, cv.height);
  }
  mark.setAttribute("title", "Counters today's boss");
  return mark;
}

export const PULSE_MS = 5000;
export const AUTO_MS = 8000;
export const LONG_PRESS_MS = 450;

// One reel for every pick (opening draft, between floors, endless reward). Cards spin, lock left to right, one tap picks.
// The middle card pulses PULSE_MS after the last lock and is auto-picked at AUTO_MS (unless autoPick is false: the opening draft must not spend the day's attempt without a tap).
// With no offers: one Continue button.
export function showReel(root, { offers, owned, title, labels, autoPick = true, dayKey }, onPick) {
  ensureStyle();
  let done = false;
  let revealing = offers.length > 0 && !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let reelTimer = null, pressTimer = null, pressed = false, tip = null;
  const timers = [], autoTimers = [];
  let armed = false;

  const screen = h("div", "dl dl-lab");
  const grid = h("div", "dl-draft");
  screen.append(h("div", "dl-title", title), grid);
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
    const c = AUGMENT_COPY[id];
    tip = h("div", "dl-tip", [c?.headline, c?.flavor].filter(Boolean).join("\n"));
    screen.appendChild(tip);
  };

  const cardIcon = (id) => { const a = getAugment(id), ic = iconEl(id, a.tier, 3); ic.setAttribute("aria-hidden", "true"); return ic; };
  const combos = new Set(); // cards whose glow waits for their lock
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
    tx.appendChild(h("span", "line", cardLine(id, lvl)));
    const combo = comboFor(id, owned);
    if (combo) { combos.add(c); if (!revealing) c.classList.add("comboing"); tx.appendChild(h("span", "combo", `⚡ Combos with ${combo.partner} → ${combo.reaction}`)); }
    c.append(cardIcon(id), tx);
    if (dayKey && isBossCounter(dayKey, id)) c.appendChild(counterMark());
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

  function choose(id) {
    if (done || revealing) return;
    destroy();
    onPick(id);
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
        if (combos.has(card)) card.classList.add("comboing");
        audio.playReelLock(i);
        if (i === cards.length - 1) {
          clearInterval(reelTimer);
          revealing = false;
          armAuto();
        }
      }, DRAFT_LOCK_MS[Math.min(i, DRAFT_LOCK_MS.length - 1)]));
    });
  } else armAuto();
  return { destroy };
}

// Opening draft: day.draft on the shared reel; onRelease(id).
export function showLab(root, day, onRelease) {
  return showReel(root, { offers: day.draft, owned: new Map(), title: "Pick your starter", labels: DRAFT_LABELS, autoPick: false, dayKey: day.key }, onRelease);
}
