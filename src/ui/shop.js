// Shop between tiers: 3 offers, buy, reroll, continue. A 15 s countdown auto-continues. No DOM access at import time.
import { getAugment } from "../augments.js";
import { shopPrice, shopBuy, reroll, rerollCost } from "../economy.js";
import { rerollOffers } from "../daily.js";
import { ensureStyle, formatTime, h } from "./lab.js";

export const SHOP_SECONDS = 15;

// Whole seconds left on the shop clock, rounded up and never below 0.
export function shopSecondsLeft(startMs, nowMs) {
  return Math.max(0, Math.ceil(SHOP_SECONDS - (nowMs - startMs) / 1000));
}

// bonus: optional note shown in the header (e.g. "No dash +80").
export function showShop(root, { offers, tier, key, wallet, owned, mythicPreview, bonus }, onDone) {
  ensureStyle();
  let list = [...offers];
  let rerolls = 0;
  let finished = false;
  let timer = null;
  const start = Date.now();

  const screen = h("div", "dl");
  const coins = h("div", "dl-coins");
  const time = h("span", "dl-time", formatTime(SHOP_SECONDS));
  const body = h("div", "dl-scroll");
  body.style.cssText = "flex:1;display:flex;flex-direction:column;gap:8px";
  const rr = h("button", "dl-btn alt", `Reroll (${rerollCost(tier)})`);
  const next = h("button", "dl-btn", "Next tier");
  const foot = h("div", "dl-row");
  foot.append(rr, next);
  next.style.flex = "1";
  const hd = h("div", "dl-hd");
  hd.append(h("span", "dl-title", `Shop ${tier}`), ...(bonus ? [h("span", "dl-bonus", bonus)] : []), coins, time);
  screen.append(hd, body, foot);
  root.appendChild(screen);

  function offerRow(id, preview) {
    const a = getAugment(id);
    const lvl = owned.get(id) || 0;
    const row = h("div", `dl-offer ${a.tier}${preview ? " ghost" : ""}`);
    const tx = h("div", "tx");
    tx.append(h("div", "nm", lvl ? `${a.name}  ·  Lv${lvl} → Lv${lvl + 1}` : a.name), h("div", "ln", a.line));
    row.append(h("span", "ic", a.icon), tx);
    const price = shopPrice(id, tier);
    const btn = h("button", "dl-btn", lvl >= 3 ? "Max" : `${price}`);
    btn.disabled = preview || lvl >= 3 || wallet.coins < price;
    btn.addEventListener("click", () => {
      if (finished || !shopBuy(wallet, owned, id, tier)) return;
      render();
    });
    row.appendChild(btn);
    return row;
  }

  function render() {
    coins.textContent = `🪙 ${wallet.coins.toLocaleString("en-US")}`;
    rr.disabled = wallet.coins < rerollCost(tier);
    body.replaceChildren(...list.map((id) => offerRow(id, false)));
    if (mythicPreview && !list.includes(mythicPreview) && wallet.coins < shopPrice(mythicPreview, tier)) {
      body.append(h("div", "dl-hint", "Coming later"), offerRow(mythicPreview, true));
    }
  }

  function finish() {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    screen.remove();
    onDone();
  }

  function tick() {
    const left = shopSecondsLeft(start, Date.now());
    time.textContent = formatTime(left);
    time.style.color = left <= 5 ? "#ff5a3c" : "";
    if (left <= 0) finish();
  }

  rr.addEventListener("click", () => {
    if (finished || !reroll(wallet, tier)) return;
    rerolls++;
    list = rerollOffers(key, tier, rerolls);
    render();
  });
  next.addEventListener("click", finish);
  render();
  timer = setInterval(tick, 250);
  return { destroy: () => { finished = true; clearInterval(timer); screen.remove(); } };
}
