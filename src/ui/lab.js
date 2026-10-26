// Mutation lab screen: drag (or tap) augment cards onto the subject within LAB_SECONDS.
// Also hosts the shared UI helpers (style injection, formatTime, countdown, timeBar, cardText) used by shop, result, reward and the final choice.
// The last 5 s of the lab clock turn orange and pulse. Every screen is a glowing station terminal (scanlines, glow, flicker-on); frame, button and rarity-tile art arrive via CSS variables once the sheets load.
// No DOM access at import time, so Node tests can import this module.
import { getAugment, TIERS } from "../augments.js";
import { priceOf, createLabWallet, labBuy, endLab } from "../economy.js";
import { PALETTE } from "../render/palette.js";
import { getSheet } from "../render/assets.js";
import * as audio from "../audio.js";

export const LAB_SECONDS = 20;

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
.dl-lab .dl-card.revealing{cursor:wait}
.dl-lab .revealing .dl-ic{animation:dl-reel 70ms linear infinite}
.dl-lab .dl-card:focus-visible{outline:2px solid var(--ink);outline-offset:-4px}
@keyframes dl-reel{from{transform:translateY(-4px);opacity:.55}to{transform:translateY(4px);opacity:1}}
@media (prefers-reduced-motion:reduce){.dl,.dl-podbar,.dl-time.warn,.dl-bar.low i,.dl-lab .revealing .dl-ic{animation:none}}
.dl-has-frame .dl{border:8px solid transparent;border-image:var(--dl-frame) 8 fill/8px stretch;box-shadow:none;image-rendering:pixelated}
.dl *{box-sizing:border-box}
.dl-scroll{overflow-y:auto;overflow-x:hidden}
.dl-hd{display:flex;justify-content:space-between;align-items:center;font-weight:700}
.dl-time{display:inline-block;color:var(--ink);font-size:20px;font-variant-numeric:tabular-nums}
.dl-time.warn{color:var(--accent);animation:dl-pulse .5s ease-in-out infinite}
@keyframes dl-pulse{50%{transform:scale(1.12)}}
.dl-bar{flex:0 0 6px;border-radius:3px;background:${PALETTE.world.edge};overflow:hidden;box-shadow:0 0 6px ${PALETTE.term.text}99}
.dl-bar i{display:block;height:100%;background:${PALETTE.term.text}}
.dl-bar.low i{background:${PALETTE.hope.orange};animation:dl-blink .5s ease-in-out infinite}
@keyframes dl-blink{50%{opacity:.45}}
.dl-bank{display:flex;gap:3px}.dl-bank i{flex:1;height:8px;border-radius:2px;background:var(--coin)}.dl-bank i.u{background:${PALETTE.world.plate}}
.dl-stage{position:relative;flex:0 0 190px;display:flex;align-items:center;justify-content:center}
.dl-subject{position:relative;width:110px;height:110px;border-radius:50%;background:radial-gradient(circle at 35% 30%,${PALETTE.hero.hi},${PALETTE.hero.shade} 70%);
  box-shadow:0 0 0 4px ${PALETTE.world.abyss},0 0 24px ${PALETTE.hero.main}59;transition:transform .15s}
.dl-subject.hot{transform:scale(1.12);box-shadow:0 0 0 4px var(--coin),0 0 30px ${PALETTE.hero.main}99}
.dl-subject.pop{animation:dl-pop .35s}
@keyframes dl-pop{40%{transform:scale(1.25)}}
.dl-att{position:absolute;transform:translate(-50%,-50%);line-height:1;filter:drop-shadow(0 2px 2px #000a)}
.dl-att b{position:absolute;right:-8px;bottom:-6px;font-size:10px;background:var(--accent);color:${PALETTE.world.abyss};border-radius:6px;padding:0 3px}
.dl-hint{text-align:center;color:var(--dim);font-size:12px}
.dl-tray{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;gap:5px}
.dl-card{position:relative;min-width:0;min-height:44px;background:var(--panel);border:2px solid var(--common);border-radius:8px;padding:3px 4px;
  text-align:center;touch-action:none;cursor:grab;overflow:hidden;display:flex;flex-direction:column;justify-content:center;align-items:center}
.dl-card .ic{font-size:20px;line-height:1.1}.dl-card .nm{font-size:11px;font-weight:700}
.dl-card .ln{font-size:9.5px;color:var(--dim);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dl-card .pr{position:absolute;top:1px;right:3px;font-size:11px;font-weight:700;color:var(--coin)}
.dl-card .lv{position:absolute;top:1px;left:3px;font-size:10px;font-weight:700;color:var(--accent)}
.dl-card.rare{border-color:var(--rare)}
.dl-card.prismatic{border:2px solid transparent;background:linear-gradient(var(--panel),var(--panel)) padding-box,var(--prism) border-box}
.dl-card.mythic{border-color:var(--mythic)}
.dl-card.off{opacity:.38;cursor:default}
.dl-ghost{position:fixed;z-index:50;pointer-events:none;font-size:40px;transform:translate(-50%,-50%)}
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

export function showLab(root, day, onRelease) {
  ensureStyle();
  const wallet = createLabWallet();
  const owned = new Map();
  let end = null;
  let done = false;
  let revealing = !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let timer = null;
  let reelTimer = null;
  const revealTimers = [];
  const cleanups = [];

  const screen = h("div", "dl dl-lab");
  const time = h("span", "dl-time", formatTime(LAB_SECONDS));
  const credits = h("span", "", "");
  const hd = h("div", "dl-hd");
  hd.append(h("span", "", "LAB"), credits, time);
  const bank = h("div", "dl-bank");
  const stage = h("div", "dl-stage");
  const subject = h("div", "dl-subject");
  stage.appendChild(subject);
  const tray = h("div", "dl-tray");
  const release = h("button", "dl-btn", "Release");
  screen.append(hd, bank, stage, h("div", "dl-hint", "Drag, tap or press Enter/Space to add mutations"), tray, release);
  root.appendChild(screen);

  const cards = new Map();
  for (const id of day.labPool) {
    const a = getAugment(id);
    const c = h("div", `dl-card ${a.tier}`);
    c.setAttribute("role", "button");
    c.tabIndex = 0;
    c.classList.toggle("revealing", revealing);
    c.append(h("span", "pr", String(priceOf(id))), h("span", "lv", ""), iconEl(id, a.tier, 1), h("span", "nm", a.name), h("span", "ln", a.line));
    c.querySelector(".ic").setAttribute("aria-hidden", "true");
    let keyClick = false, keyClickTimer = null;
    const resetKeyClick = () => { clearTimeout(keyClickTimer); keyClick = false; };
    cleanups.push(resetKeyClick);
    c.addEventListener("blur", resetKeyClick);
    c.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (done) return;
      clearTimeout(keyClickTimer);
      keyClick = true;
      if (!e.repeat) buy(id);
    });
    c.addEventListener("keyup", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (done || !keyClick) return;
      // Keep suppression through the keyup default action, then allow independent AT clicks.
      clearTimeout(keyClickTimer);
      keyClickTimer = setTimeout(resetKeyClick, 0);
    });
    c.addEventListener("click", (e) => {
      // Pointerup already handles taps/drops; keyboard handlers already handle key activation.
      if (e.detail > 0 || keyClick) return;
      buy(id);
    });
    tray.appendChild(c);
    cards.set(id, c);
    attachDrag(c, id);
  }

  function refresh() {
    release.disabled = revealing;
    credits.textContent = `Credits ${wallet.credits}`;
    credits.style.color = "var(--coin)";
    bank.replaceChildren(...Array.from({ length: 10 }, (_, i) => h("i", i < wallet.credits ? "" : "u")));
    for (const [id, c] of cards) {
      const lvl = owned.get(id) || 0;
      const unavailable = lvl >= 3 || wallet.credits < priceOf(id);
      c.classList.toggle("off", unavailable);
      c.setAttribute("aria-disabled", String(revealing || unavailable));
      c.querySelector(".lv").textContent = lvl ? `Lv${lvl}` : "";
    }
    subject.replaceChildren();
    const ids = [...owned.keys()];
    ids.forEach((id, i) => {
      const lvl = owned.get(id);
      const ang = -Math.PI / 2 + (i / Math.max(ids.length, 1)) * Math.PI * 2;
      const att = h("span", "dl-att");
      att.appendChild(iconEl(id, getAugment(id).tier, lvl > 1 ? 2 : 1));
      att.style.left = `${50 + 62 * Math.cos(ang)}%`;
      att.style.top = `${50 + 62 * Math.sin(ang)}%`;
      if (lvl > 1) att.appendChild(h("b", "", `${lvl}`));
      subject.appendChild(att);
    });
  }

  function buy(id) {
    if (done || revealing || !labBuy(wallet, owned, id)) return;
    subject.classList.remove("pop");
    void subject.offsetWidth;
    subject.classList.add("pop");
    refresh();
  }

  function attachDrag(card, id) {
    card.addEventListener("pointerdown", (e) => {
      if (done || revealing) return;
      const x0 = e.clientX, y0 = e.clientY, pid = e.pointerId; // only this finger drives the drag
      let ghost = null;
      const overSubject = (x, y) => {
        const r = subject.getBoundingClientRect();
        const pad = 24;
        return x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad;
      };
      const move = (ev) => {
        if (ev.pointerId !== pid) return;
        if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) {
          ghost = h("div", "dl-ghost");
          ghost.appendChild(iconEl(id, getAugment(id).tier, 2));
          document.body.appendChild(ghost);
        }
        if (ghost) {
          ghost.style.left = `${ev.clientX}px`;
          ghost.style.top = `${ev.clientY}px`;
          subject.classList.toggle("hot", overSubject(ev.clientX, ev.clientY));
        }
      };
      const up = (ev) => {
        if (ev.pointerId !== pid) return;
        stop();
        if (!ghost || overSubject(ev.clientX, ev.clientY)) buy(id);
      };
      const stop = (ev) => {
        if (ev && ev.pointerId !== undefined && ev.pointerId !== pid) return;
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", stop);
        if (ghost) ghost.remove();
        subject.classList.remove("hot");
        const i = cleanups.indexOf(stop);
        if (i >= 0) cleanups.splice(i, 1);
      };
      cleanups.push(stop);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", stop);
      e.preventDefault();
    });
  }

  function finish() {
    if (done || revealing) return;
    endLab(wallet);
    destroy();
    onRelease(owned);
  }

  function tick() {
    const left = Math.max(0, (end - Date.now()) / 1000);
    time.textContent = formatTime(Math.ceil(left));
    time.classList.toggle("warn", left <= 5);
    if (left <= 0) finish();
  }

  function destroy() {
    done = true;
    clearInterval(timer);
    clearInterval(reelTimer);
    for (const t of revealTimers) clearTimeout(t);
    for (const c of [...cleanups]) c();
    screen.remove();
  }

  release.addEventListener("click", finish);
  refresh();

  function startChoices() {
    clearInterval(reelTimer);
    revealing = false;
    refresh();
    end = Date.now() + LAB_SECONDS * 1000;
    timer = setInterval(tick, 250);
  }

  function setCardIcon(card, id, tier) {
    const icon = iconEl(id, tier, 1);
    icon.setAttribute("aria-hidden", "true");
    card.querySelector(".ic").replaceWith(icon);
  }

  if (revealing && cards.size) {
    const order = [...cards].sort(([a], [b]) => TIERS.indexOf(getAugment(a).tier) - TIERS.indexOf(getAugment(b).tier));
    const revealStart = Date.now();
    const progress = () => Math.max(0, Math.min(1, (Date.now() - revealStart) / 1200));
    let frame = 0;
    // Cosmetic cycling uses only the fixed offers; it never draws from an RNG.
    reelTimer = setInterval(() => {
      frame++;
      audio.playReelTick(progress());
      order.forEach(([id, card], i) => {
        if (card.classList.contains("revealing")) setCardIcon(card, order[(frame + i) % order.length][0], getAugment(id).tier);
      });
    }, 70);
    order.forEach(([id, card], i) => {
      revealTimers.push(setTimeout(() => {
        setCardIcon(card, id, getAugment(id).tier);
        card.classList.remove("revealing");
        audio.playReelTick(progress(), true);
        if (i === order.length - 1) startChoices();
      }, 300 + 900 * i / Math.max(1, order.length - 1)));
    });
  } else startChoices();
  return { destroy };
}
