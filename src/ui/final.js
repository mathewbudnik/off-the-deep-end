// Boss down: dive deeper (endless) or file the report (end the run). Waits for a tap (Mathew, 2026-11-04). No DOM access at import time.
// It follows the kill beat (boss-to-ending design §3 beat 5): the NEUTRALISED stamp and the clear time carry on from it, so the choice reads as the win.
// Drawn on Gemini's console (ui/final/console.png, 340x311, 2026-11-12) over the frozen arena: the stamp on its brown plate,
// the clear time on its LCD, and the two choices lit inside its two bays (red DIVE DEEPER, green FILE THE REPORT).
// Positions are the console's own pixels as percentages, so it scales with the screen; type is in container units.
import { formatTime, h } from "./lab.js";
import { ensureLabType } from "./lab-type.css.js";

const CW = 340, CH = 311;
const at = (x, y, w, hh) => `left:${(x / CW) * 100}%;top:${(y / CH) * 100}%;width:${(w / CW) * 100}%;height:${(hh / CH) * 100}%`;
const CSS = `
.fc-wrap{position:absolute;inset:0;z-index:1;pointer-events:auto;display:flex;align-items:center;justify-content:center;background:#07060FB0;animation:fc-dim .2s ease-out both}
@keyframes fc-dim{from{opacity:0}}
.fc-panel{position:relative;width:min(380px,calc(100vw - 16px));aspect-ratio:${CW}/${CH};container-type:inline-size;background:url(assets/ui/final/console.png) 0 0/100% 100% no-repeat;image-rendering:pixelated;animation:fc-in .28s cubic-bezier(.2,1.4,.4,1) both}
@keyframes fc-in{from{transform:translateY(60px);opacity:0}}
.fc-panel>*{position:absolute;box-sizing:border-box;display:flex;align-items:center;justify-content:center;margin:0}
.fc-stamp{font-family:'Allerta Stencil',monospace;font-size:7.6cqw;letter-spacing:.05em;color:#5BE38A;transform:rotate(-5deg);text-shadow:0 0 10px #5BE38A88,2px 2px 0 #07060F}
.fc-time{font:12cqw/1 VT323,monospace;letter-spacing:.06em;color:#E0A82E;text-shadow:0 0 8px #E0A82E99}
.fc-lbl{font-family:'IBM Plex Mono',monospace;font-size:2.6cqw;letter-spacing:.12em;color:#B8CFC8;text-transform:uppercase;text-shadow:1px 1px 0 #07060F}
.fc-go,.fc-stop{border:0;padding:0;background:transparent;font-family:'Allerta Stencil',monospace;font-size:5.4cqw;letter-spacing:.1em;cursor:pointer}
.fc-go{color:#FF5A6E;text-shadow:0 0 10px #FF405899,2px 2px 0 #07060F}
.fc-stop{color:#5BE38A;text-shadow:0 0 10px #5BE38A88,2px 2px 0 #07060F;font-size:4.6cqw}
.fc-go::before,.fc-stop::before{content:"";position:absolute;inset:-6px -4px}
.fc-go:active,.fc-stop:active{transform:translateY(2px);filter:brightness(1.5)}
@media (prefers-reduced-motion: reduce){.fc-wrap,.fc-panel{animation:none}}`;
let styled = false;
function ensureCss() { if (styled) return; styled = true; ensureLabType(); const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

// onChoose(true) continues into endless, onChoose(false) ends the run. time: the clear time in seconds, or null.
export function showFinalChoice(root, onChoose, { time = null } = {}) {
  ensureCss();
  const box = h("div", "fc-wrap");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Strain neutralised");
  const panel = h("div", "fc-panel");
  const put = (e, x, y, w, hh) => { e.style.cssText += ";" + at(x, y, w, hh); panel.append(e); return e; };
  put(h("div", "fc-stamp", "NEUTRALISED"), 82, 36, 176, 50); // the brown plate
  if (time != null) { put(h("div", "fc-time", formatTime(time)), 114, 99, 106, 48); put(h("div", "fc-lbl", "clear time"), 114, 148, 106, 16); } // the LCD
  const go = put(h("button", "fc-go", "DIVE DEEPER"), 72, 167, 190, 42); // bay 1
  const stop = put(h("button", "fc-stop", "FILE THE REPORT"), 74, 229, 188, 42); // bay 2
  let chosen = false;
  const choose = (v) => { if (chosen) return; chosen = true; onChoose(v); };
  box.append(panel);
  root.appendChild(box);
  go.addEventListener("click", () => choose(true));
  stop.addEventListener("click", () => choose(false));
  return { destroy: () => { chosen = true; box.remove(); } };
}
