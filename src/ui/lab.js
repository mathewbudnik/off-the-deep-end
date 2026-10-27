// Mutation lab screen: the opening 3-card slot-reel draft. Three cards spin, lock left to right, and one tap equips the pick and launches Floor 1.
// Also hosts the shared UI helpers (style injection, formatTime, countdown, timeBar, cardText) used by shop, result, reward and the final choice.
// Every screen is a glowing station terminal (scanlines, glow, flicker-on); frame, button and rarity-tile art arrive via CSS variables once the sheets load.
// No DOM access at import time, so Node tests can import this module.
import { getAugment } from "../augments.js";
import { DRAFT_BRANCHES } from "../daily.js";
import { PALETTE } from "../render/palette.js";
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
.dl{--bg:${PALETTE.term.panel};--panel:${PALETTE.world.deep};--ink:${PALETTE.term.text};--dim:${PALETTE.term.text}99;--accent:${PALETTE.hope.orange};--coin:${PALETTE.hope.peach};
  --common:${PALETTE.world.sheen};--rare:${PALETTE.hope.peach};--prism:linear-gradient(135deg,${PALETTE.hope.pink},${PALETTE.hope.orange});--mythic:${PALETTE.hero.tank};
  position:absolute;inset:0;box-sizing:border-box;background:var(--bg);color:var(--ink);pointer-events:auto;
  font:14px/1.25 system-ui,-apple-system,"Segoe UI",sans-serif;display:flex;flex-direction:column;
  padding:8px 10px;gap:6px;overflow-x:hidden;user-select:none;-webkit-user-select:none;touch-action:manipulation;
  box-shadow:inset 0 0 0 2px ${PALETTE.term.text}55,inset 0 0 18px ${PALETTE.term.text}22;text-shadow:0 0 6px ${PALETTE.term.text}99;animation:dl-on 180ms linear}
.dl::after,.dl-podbar::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,${PALETTE.world.abyss}14 0 1px,transparent 1px 3px)}
@keyframes dl-on{0%{opacity:0}30%{opacity:.85}45%{opacity:.25}65%{opacity:1}80%{opacity:.7}100%{opacity:1}}
.dl-lab{padding:calc(8px + env(safe-area-inset-top,0px)) calc(10px + env(safe-area-inset-right,0px)) calc(8px + env(safe-area-inset-bottom,0px)) calc(10px + env(safe-area-inset-left,0px))}
@keyframes dl-reel{from{transform:translateY(-4px);opacity:.55}to{transform:translateY(4px);opacity:1}}
.dl-draft{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-items:stretch}
.dl-draft .dl-card{position:relative;min-width:0;background:var(--panel);border:2px solid var(--common);border-radius:10px;padding:10px 6px;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;cursor:pointer;overflow:hidden;
  box-shadow:0 0 14px ${PALETTE.term.text}33;transition:transform .12s,box-shadow .12s}
.dl-draft .dl-card.rare{border-color:var(--rare)}
.dl-draft .dl-card:hover:not(.revealing),.dl-draft .dl-card:focus-visible{transform:translateY(-3px);box-shadow:0 0 22px ${PALETTE.term.text}88;outline:none}
.dl-draft .dl-card.revealing{cursor:wait}
.dl-draft .revealing .dl-ic{animation:dl-reel 70ms linear infinite}
.dl-draft .dl-card.lock{animation:dl-lock .35s ease-out}
.dl-draft .br{font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
.dl-draft .nm{font-size:13px;font-weight:800}
.dl-draft .ln{font-size:11px;color:var(--dim)}
@keyframes dl-lock{0%{transform:scale(1.1);box-shadow:0 0 0 4px var(--accent)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.dl,.dl-podbar,.dl-bar.low i,.dl-draft .revealing .dl-ic,.dl-draft .dl-card.lock{animation:none}}
.dl-has-frame .dl{border:8px solid transparent;border-image:var(--dl-frame) 8 fill/8px stretch;box-shadow:none;image-rendering:pixelated}
.dl *{box-sizing:border-box}
.dl-scroll{overflow-y:auto;overflow-x:hidden}
.dl-hd{display:flex;justify-content:space-between;align-items:center;font-weight:700}
.dl-bar{flex:0 0 6px;border-radius:3px;background:${PALETTE.world.edge};overflow:hidden;box-shadow:0 0 6px ${PALETTE.term.text}99}
.dl-bar i{display:block;height:100%;background:${PALETTE.term.text}}
.dl-bar.low i{background:${PALETTE.hope.orange};animation:dl-blink .5s ease-in-out infinite}
@keyframes dl-blink{50%{opacity:.45}}
.dl-hint{text-align:center;color:var(--dim);font-size:12px}
.dl-ic{display:inline-flex;align-items:center;justify-content:center;flex:none;border:2px solid ${PALETTE.term.text};border-radius:6px;background:${PALETTE.world.abyss} var(--tile,none) center/100% 100% no-repeat;
  image-rendering:pixelated;line-height:1;text-shadow:none}
.dl-ic.s1{width:32px;height:32px;font-size:18px}.dl-ic.s2{width:60px;height:60px;font-size:30px}
.dl-ic img{image-rendering:pixelated}.dl-ic.s1 img{width:24px;height:24px}.dl-ic.s2 img{width:48px;height:48px}
.dl-ic.rare{border-color:${PALETTE.hope.pink}}.dl-ic.prismatic{border-color:${PALETTE.hope.peach}}.dl-ic.mythic{border-color:${PALETTE.hope.orange}}
.dl-has-tiles .dl-ic{border-color:transparent}
.dl-has-tiles .dl-ic.common{--tile:var(--dl-tile-common)}.dl-has-tiles .dl-ic.rare{--tile:var(--dl-tile-rare)}
.dl-has-tiles .dl-ic.prismatic{--tile:var(--dl-tile-prismatic)}.dl-has-tiles .dl-ic.mythic{--tile:var(--dl-tile-mythic)}
.dl-btn{min-height:44px;border:2px solid ${PALETTE.term.text};border-bottom-width:4px;border-radius:6px;background:${PALETTE.term.panel};color:var(--accent);
  font:700 16px system-ui,sans-serif;padding:0 18px;cursor:pointer;text-shadow:0 0 6px ${PALETTE.term.text}99}
.dl-btn:active:not(:disabled){background:${PALETTE.world.abyss};border-bottom-width:2px;padding-top:2px}
.dl-btn:disabled{opacity:.45;cursor:default}
.dl-btn.alt{color:var(--ink)}
.dl-btn.buy{color:var(--coin)}
.dl-has-btn .dl-btn{border:6px solid transparent;border-image:var(--dl-btn) 6 fill/6px stretch;background:none;padding:0 12px;image-rendering:pixelated}
.dl-has-btn .dl-btn:active:not(:disabled){border-image-source:var(--dl-btn-down);padding-top:0}
.dl-has-btn .dl-btn:disabled{border-image-source:var(--dl-btn-off)}
.dl-row{display:flex;gap:8px;align-items:center}
.dl-offer{display:flex;gap:10px;align-items:center;background:var(--panel);border:2px solid var(--common);border-radius:10px;padding:8px 10px;min-height:64px}
.dl-offer.rare{border-color:var(--rare)}.dl-offer.mythic{border-color:var(--mythic)}
.dl-offer.prismatic{border:2px solid transparent;background:linear-gradient(var(--panel),var(--panel)) padding-box,var(--prism) border-box}
.dl-offer .ic{font-size:30px}.dl-offer .dl-ic{font-size:30px}.dl-offer .tx{flex:1;min-width:0}.dl-offer .nm{font-weight:700}.dl-offer .ln{font-size:12px;color:var(--dim)}
.dl-offer.ghost{opacity:.5;filter:grayscale(.6)}
.dl-coins{color:var(--coin);font-weight:700;font-size:18px}
.dl-bonus{color:var(--coin);font-size:14px;font-weight:700}
.dl-title{font-size:20px;font-weight:800;text-align:center}
.dl-pre{user-select:text;-webkit-user-select:text;white-space:pre-wrap;background:var(--panel);border-radius:10px;padding:12px;font-size:16px;text-align:center;line-height:1.5}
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

// Opening draft: one card per DRAFT_BRANCHES branch, from day.draft. Tapping a locked card calls onRelease(Map{id -> 1}) once.
export function showLab(root, day, onRelease) {
  ensureStyle();
  let done = false;
  let revealing = !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let reelTimer = null;
  const revealTimers = [];

  const screen = h("div", "dl dl-lab");
  const hd = h("div", "dl-hd");
  hd.append(h("span", "", "LAB"), h("span", "", day.key));
  const grid = h("div", "dl-draft");
  screen.append(hd, h("div", "dl-title", "Pick your starter mutation"), grid, h("div", "dl-hint", "Tap a card to dive into Floor 1"));
  root.appendChild(screen);

  const cards = day.draft.map((id, i) => {
    const a = getAugment(id);
    const c = h("div", `dl-card ${a.tier}`);
    c.setAttribute("role", "button");
    c.tabIndex = 0;
    c.classList.toggle("revealing", revealing);
    c.append(h("span", "br", DRAFT_LABELS[i]), iconEl(id, a.tier, 2), h("span", "nm", a.name), h("span", "ln", a.line));
    c.querySelector(".ic").setAttribute("aria-hidden", "true");
    c.addEventListener("click", () => choose(id));
    c.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      choose(id);
    });
    grid.appendChild(c);
    return c;
  });

  function refresh() {
    for (const c of cards) c.setAttribute("aria-disabled", String(revealing));
  }

  function choose(id) {
    if (done || revealing) return;
    destroy();
    onRelease(new Map([[id, 1]]));
  }

  function destroy() {
    done = true;
    clearInterval(reelTimer);
    for (const t of revealTimers) clearTimeout(t);
    screen.remove();
  }

  function setCardIcon(card, id, tier) {
    const icon = iconEl(id, tier, 2);
    icon.setAttribute("aria-hidden", "true");
    card.querySelector(".ic").replaceWith(icon);
  }

  refresh();
  if (revealing) {
    const revealStart = Date.now();
    const total = DRAFT_LOCK_MS.at(-1);
    const progress = () => Math.max(0, Math.min(1, (Date.now() - revealStart) / total));
    let frame = 0;
    // Each spinning card cycles through its own branch; cosmetic only, never draws from an RNG.
    reelTimer = setInterval(() => {
      frame++;
      audio.playReelTick(progress());
      cards.forEach((card, i) => {
        if (!card.classList.contains("revealing")) return;
        const branch = DRAFT_BRANCHES[i];
        setCardIcon(card, branch[(frame + i) % branch.length], getAugment(day.draft[i]).tier);
      });
    }, REEL_TICK_MS);
    cards.forEach((card, i) => {
      revealTimers.push(setTimeout(() => {
        setCardIcon(card, day.draft[i], getAugment(day.draft[i]).tier);
        card.classList.remove("revealing");
        card.classList.add("lock");
        audio.playReelLock(i);
        if (i === cards.length - 1) {
          clearInterval(reelTimer);
          revealing = false;
          refresh();
        }
      }, DRAFT_LOCK_MS[i]));
    });
  }
  return { destroy };
}
