// Endless boss reward: pick one of three free augments, or skip. After REWARD_SECONDS the first offer is taken (once). No DOM access at import time.
import { getAugment } from "../augments.js";
import { ensureStyle, iconEl, h, runCountdown, timeBar } from "./lab.js";

export const REWARD_SECONDS = 6;

export function showReward(root, offers, owned, onPick) {
  ensureStyle();
  const screen = h("div", "dl");
  const bar = timeBar();
  let stop = null, picked = false;
  const choose = (id) => { if (picked) return; picked = true; stop?.(); onPick(id); };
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
    pick.addEventListener("click", () => choose(id));
    row.append(iconEl(id, a.tier), tx, pick);
    body.appendChild(row);
  }
  const skip = h("button", "dl-btn alt", "Skip");
  skip.addEventListener("click", () => choose(null));
  screen.append(h("div", "dl-title", "Pick one"), bar.el, body, skip);
  root.appendChild(screen);
  stop = runCountdown(REWARD_SECONDS, bar, () => choose(offers[0] ?? null));
  return { destroy: () => { picked = true; stop(); screen.remove(); } };
}
