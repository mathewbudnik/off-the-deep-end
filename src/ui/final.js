// Boss down: Continue (endless) or End run. Auto-continues after CHOICE_SECONDS, once. No DOM access at import time.
import { ensureStyle, h, runCountdown, timeBar } from "./lab.js";

export const CHOICE_SECONDS = 5;

// onChoose(true) continues into endless, onChoose(false) ends the run.
export function showFinalChoice(root, onChoose) {
  ensureStyle();
  const box = h("div", "dl dl-final");
  const go = h("button", "dl-btn", "Continue (endless)");
  const stop = h("button", "dl-btn alt", "End run");
  const bar = timeBar();
  bar.el.style.cssText = "width:220px;flex:0 0 6px";
  let cancel = null, chosen = false;
  const choose = (v) => { if (chosen) return; chosen = true; cancel?.(); onChoose(v); };
  box.append(h("div", "dl-title", "Boss down!"), go, stop, bar.el);
  root.appendChild(box);
  go.addEventListener("click", () => choose(true));
  stop.addEventListener("click", () => choose(false));
  cancel = runCountdown(CHOICE_SECONDS, bar, () => choose(true));
  return { destroy: () => { chosen = true; cancel(); box.remove(); } };
}
