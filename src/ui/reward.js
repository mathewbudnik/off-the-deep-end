// Endless boss reward: pick one of three free augments, or skip. No DOM access at import time.
import { getAugment } from "../augments.js";
import { ensureStyle, h } from "./lab.js";

export function showReward(root, offers, owned, onPick) {
  ensureStyle();
  const screen = h("div", "dl");
  const body = h("div", "dl-scroll");
  body.style.cssText = "flex:1;display:flex;flex-direction:column;gap:8px";
  for (const id of offers) {
    const a = getAugment(id);
    const lvl = owned.get(id) || 0;
    const row = h("div", `dl-offer ${a.tier}`);
    const tx = h("div", "tx");
    tx.append(h("div", "nm", lvl ? `${a.name}  ·  Lv${lvl} → Lv${lvl + 1}` : a.name), h("div", "ln", a.line));
    const pick = h("button", "dl-btn", "Take");
    pick.disabled = lvl >= 3;
    pick.addEventListener("click", () => onPick(id));
    row.append(h("span", "ic", a.icon), tx, pick);
    body.appendChild(row);
  }
  const skip = h("button", "dl-btn alt", "Skip");
  skip.addEventListener("click", () => onPick(null));
  screen.append(h("div", "dl-title", "Pick one"), body, skip);
  root.appendChild(screen);
  return { destroy: () => screen.remove() };
}
