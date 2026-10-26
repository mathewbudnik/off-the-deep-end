// Shop between tiers: 3 offers, buy, reroll, continue. A shrinking 8 s bar (orange at 3 s) auto-continues; rerolls add no time. No DOM access at import time.
import { getAugment, TIERS } from "../augments.js";
import { shopPrice, shopBuy, reroll, rerollCost } from "../economy.js";
import { rerollOffers } from "../daily.js";
import { countdown, iconEl, ensureStyle, h, runCountdown, timeBar } from "./lab.js";
import * as audio from "../audio.js";

export const SHOP_SECONDS = 8;

// Whole seconds left on the shop clock, rounded up and never below 0.
export function shopSecondsLeft(startMs, nowMs) {
  return Math.ceil(countdown(startMs, nowMs, SHOP_SECONDS).left);
}

// bonus: optional note shown in the header (e.g. "No dash +80").
export function showShop(root, { offers, tier, key, wallet, owned, mythicPreview, bonus }, onDone) {
  ensureStyle();
  if (!document.getElementById("dl-shop-style")) {
    const style = h("style");
    style.id = "dl-shop-style";
    style.textContent = `
.dl-shop{padding:calc(8px + env(safe-area-inset-top,0px)) calc(10px + env(safe-area-inset-right,0px)) calc(8px + env(safe-area-inset-bottom,0px)) calc(10px + env(safe-area-inset-left,0px))}
.dl-shop .dl-btn{min-width:44px;min-height:44px}
.dl-shop .revealing .dl-ic{animation:dl-reel 70ms linear infinite}
@media (prefers-reduced-motion:reduce){.dl-shop .revealing .dl-ic{animation:none}}
`;
    document.head.appendChild(style);
  }
  let list = [...offers];
  let rerolls = 0;
  let finished = false;
  let revealing = !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let stop = null;
  let reelTimer = null;
  const revealTimers = [];
  const revealRows = [];

  const screen = h("div", "dl dl-shop");
  const coins = h("div", "dl-coins");
  const bar = timeBar();
  const body = h("div", "dl-scroll");
  body.style.cssText = "flex:1;display:flex;flex-direction:column;gap:8px";
  const rr = h("button", "dl-btn alt", `Reroll (${rerollCost(tier)})`);
  const next = h("button", "dl-btn", "Next tier");
  const foot = h("div", "dl-row");
  foot.append(rr, next);
  next.style.flex = "1";
  const hd = h("div", "dl-hd");
  hd.append(h("span", "dl-title", `Shop ${tier}`), ...(bonus ? [h("span", "dl-bonus", bonus)] : []), coins);
  screen.append(hd, bar.el, body, foot);
  root.appendChild(screen);

  function offerRow(id, preview) {
    const a = getAugment(id);
    const lvl = owned.get(id) || 0;
    const row = h("div", `dl-offer ${a.tier}${preview ? " ghost" : ""}`);
    row.classList.toggle("revealing", revealing);
    if (revealing) revealRows.push([id, row]);
    const tx = h("div", "tx");
    tx.append(h("div", "nm", lvl ? `${a.name}  ·  Lv${lvl} → Lv${lvl + 1}` : a.name), h("div", "ln", a.line));
    row.append(iconEl(id, a.tier), tx);
    row.querySelector(".ic").setAttribute("aria-hidden", "true");
    const price = shopPrice(id, tier);
    const btn = h("button", "dl-btn buy", lvl >= 3 ? "Max" : `${price}`);
    btn.disabled = revealing || preview || lvl >= 3 || wallet.coins < price;
    btn.addEventListener("click", () => {
      if (finished || revealing || btn.disabled || !shopBuy(wallet, owned, id, tier)) return;
      render();
    });
    row.appendChild(btn);
    return row;
  }

  function render() {
    coins.textContent = `🪙 ${wallet.coins.toLocaleString("en-US")}`;
    rr.disabled = revealing || wallet.coins < rerollCost(tier);
    next.disabled = revealing;
    body.replaceChildren(...list.map((id) => offerRow(id, false)));
    if (mythicPreview && !list.includes(mythicPreview) && wallet.coins < shopPrice(mythicPreview, tier)) {
      body.append(h("div", "dl-hint", "Coming later"), offerRow(mythicPreview, true));
    }
  }

  function finish() {
    if (finished || revealing) return;
    destroy();
    onDone();
  }

  function destroy() {
    finished = true;
    clearInterval(reelTimer);
    for (const timer of revealTimers) clearTimeout(timer);
    stop?.();
    screen.remove();
  }

  rr.addEventListener("click", () => {
    if (finished || revealing || !reroll(wallet, tier)) return;
    rerolls++;
    list = rerollOffers(key, tier, rerolls);
    render();
  });
  next.addEventListener("click", finish);
  render();
  bar.set(1, SHOP_SECONDS);

  function startChoices() {
    clearInterval(reelTimer);
    revealing = false;
    render();
    stop = runCountdown(SHOP_SECONDS, bar, finish);
  }

  function setOfferIcon(row, id, tier) {
    const icon = iconEl(id, tier);
    icon.setAttribute("aria-hidden", "true");
    row.querySelector(".ic").replaceWith(icon);
  }

  if (revealing && revealRows.length) {
    const order = revealRows.sort(([a], [b]) => TIERS.indexOf(getAugment(a).tier) - TIERS.indexOf(getAugment(b).tier));
    const revealStart = Date.now();
    const progress = () => Math.max(0, Math.min(1, (Date.now() - revealStart) / 1200));
    let frame = 0;
    // Cosmetic cycling uses only these fixed offers, never an RNG draw.
    reelTimer = setInterval(() => {
      frame++;
      audio.playReelTick(progress());
      order.forEach(([id, row], i) => {
        if (row.classList.contains("revealing")) setOfferIcon(row, order[(frame + i) % order.length][0], getAugment(id).tier);
      });
    }, 70);
    order.forEach(([id, row], i) => {
      revealTimers.push(setTimeout(() => {
        setOfferIcon(row, id, getAugment(id).tier);
        row.classList.remove("revealing");
        audio.playReelTick(progress(), true);
        if (i === order.length - 1) startChoices();
      }, 300 + 900 * i / Math.max(1, order.length - 1)));
    });
  } else startChoices();
  return { destroy };
}
