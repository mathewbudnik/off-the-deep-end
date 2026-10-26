// Pod bar: a fixed bottom strip of three compact buy buttons shown while the player stands in an open pod.
// Only the bar itself takes pointer events, so the arena keeps its touch input. No DOM access at import time.
import { getAugment } from "../augments.js";
import { shopPrice } from "../economy.js";
import { ensureStyle, h } from "./lab.js";
import { PALETTE } from "../render/palette.js";

const CSS = `
.dl-podbar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:6px;padding:6px 8px calc(6px + env(safe-area-inset-bottom));
  background:${PALETTE.term.panel}E0;pointer-events:auto;box-sizing:border-box;z-index:20;touch-action:manipulation}
.dl-podbar .dl-btn{flex:1 1 0;min-width:0;padding:0 4px;font-size:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;
  line-height:1.15;overflow:hidden}
.dl-podbar .pn{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dl-podbar .dl-btn{background:${PALETTE.world.plate};color:${PALETTE.term.text}}
.dl-podbar .dl-btn:disabled{opacity:.45}
.dl-podbar .pp{color:${PALETTE.hope.peach};font-weight:800}`;

function ensurePodStyle() {
  ensureStyle();
  if (document.getElementById("dl-pod-style")) return;
  const s = document.createElement("style");
  s.id = "dl-pod-style";
  s.textContent = CSS;
  document.head.appendChild(s);
}

// The pod the bar should show: only in live states, and only once the pod has landed, is open and unbought.
export function podBarTarget(state, world) {
  const pod = world?.pod;
  return (state === "fight" || state === "endless") && pod?.state === "landed" && pod.open && !pod.bought ? pod : null;
}

export function showPodBar(root, { offers, tier, wallet, owned }, onBuy) {
  ensurePodStyle();
  const bar = h("div", "dl-podbar");
  const buttons = offers.map((id) => {
    const a = getAugment(id);
    const btn = h("button", "dl-btn");
    const name = h("span", "pn", `${a.icon} ${a.name}`);
    const price = h("span", "pp");
    btn.append(name, price);
    btn.addEventListener("click", () => onBuy(id));
    bar.appendChild(btn);
    return { id, btn, price };
  });
  root.appendChild(bar);

  function update() {
    for (const { id, btn, price } of buttons) {
      const lvl = owned.get(id) || 0;
      const cost = shopPrice(id, tier);
      price.textContent = lvl >= 3 ? "Max" : `${cost}`;
      btn.disabled = lvl >= 3 || wallet.coins < cost;
    }
  }
  update();
  return { update, destroy: () => bar.remove() };
}
