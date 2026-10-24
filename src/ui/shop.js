// Shop between tiers: 3 offers, buy, reroll, continue. No DOM access at import time.
import { getAugment } from "../augments.js";
import { priceOf, shopBuy, reroll, REROLL_COST } from "../economy.js";
import { rerollOffers } from "../daily.js";
import { ensureStyle, h } from "./lab.js";

export function showShop(root, { offers, tier, key, wallet, owned, mythicPreview }, onDone) {
  ensureStyle();
  let list = [...offers];
  let rerolls = 0;
  let finished = false;

  const screen = h("div", "dl");
  const coins = h("div", "dl-coins");
  const body = h("div", "dl-scroll");
  body.style.cssText = "flex:1;display:flex;flex-direction:column;gap:8px";
  const rr = h("button", "dl-btn alt", `Reroll (${REROLL_COST})`);
  const next = h("button", "dl-btn", "Next tier");
  const foot = h("div", "dl-row");
  foot.append(rr, next);
  next.style.flex = "1";
  const hd = h("div", "dl-hd");
  hd.append(h("span", "dl-title", `Shop ${tier}`), coins);
  screen.append(hd, body, foot);
  root.appendChild(screen);

  function offerRow(id, preview) {
    const a = getAugment(id);
    const lvl = owned.get(id) || 0;
    const row = h("div", `dl-offer ${a.tier}${preview ? " ghost" : ""}`);
    const tx = h("div", "tx");
    tx.append(h("div", "nm", lvl ? `${a.name}  ·  Lv${lvl} → Lv${lvl + 1}` : a.name), h("div", "ln", a.line));
    row.append(h("span", "ic", a.icon), tx);
    const price = priceOf(id);
    const btn = h("button", "dl-btn", lvl >= 3 ? "Max" : `${price}`);
    btn.disabled = preview || lvl >= 3 || wallet.coins < price;
    btn.addEventListener("click", () => {
      if (finished || !shopBuy(wallet, owned, id)) return;
      render();
    });
    row.appendChild(btn);
    return row;
  }

  function render() {
    coins.textContent = `🪙 ${wallet.coins.toLocaleString("en-US")}`;
    rr.disabled = wallet.coins < REROLL_COST;
    body.replaceChildren(...list.map((id) => offerRow(id, false)));
    if (mythicPreview && !list.includes(mythicPreview) && wallet.coins < priceOf(mythicPreview)) {
      body.append(h("div", "dl-hint", "Coming later"), offerRow(mythicPreview, true));
    }
  }

  rr.addEventListener("click", () => {
    if (finished || !reroll(wallet)) return;
    rerolls++;
    list = rerollOffers(key, tier, rerolls);
    render();
  });
  next.addEventListener("click", () => {
    if (finished) return;
    finished = true;
    screen.remove();
    onDone();
  });
  render();
  return { destroy: () => { finished = true; screen.remove(); } };
}
