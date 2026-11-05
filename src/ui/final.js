// Boss down: dive deeper (endless) or file the report (end the run). Waits for a tap (Mathew, 2026-11-04). No DOM access at import time.
// It follows the kill beat (boss-to-ending design §3 beat 5): the NEUTRALISED stamp and the clear time carry on from it, so the choice reads as the win.
import { ensureStyle, formatTime, h } from "./lab.js";
import { INK } from "./lab-type.css.js";

// onChoose(true) continues into endless, onChoose(false) ends the run. time: the clear time in seconds, or null.
export function showFinalChoice(root, onChoose, { time = null } = {}) {
  ensureStyle();
  const box = h("div", "dl dl-final");
  const stamp = h("div", "dl-title", "NEUTRALISED");
  stamp.style.cssText = `color:${INK.green};border:4px solid ${INK.green};padding:2px 14px;transform:rotate(-7deg);margin-bottom:6px`;
  const go = h("button", "dl-btn", "DIVE DEEPER");
  const stop = h("button", "dl-btn alt", "FILE THE REPORT");
  let chosen = false;
  const choose = (v) => { if (chosen) return; chosen = true; onChoose(v); };
  box.append(stamp);
  if (time != null) {
    const t = h("div", "dl-note", formatTime(time));
    t.style.cssText = "font-size:40px;letter-spacing:.04em;color:var(--fg);margin:0 0 10px";
    box.append(h("div", "dl-note", "clear time"), t);
  }
  box.append(go, stop);
  root.appendChild(box);
  go.addEventListener("click", () => choose(true));
  stop.addEventListener("click", () => choose(false));
  return { destroy: () => { chosen = true; box.remove(); } };
}
