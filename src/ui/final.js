// Boss down: dive deeper (endless) or file the report (end the run). Waits for a tap (Mathew, 2026-11-04). No DOM access at import time.
// It follows the kill beat (boss-to-ending design §3 beat 5): the NEUTRALISED stamp and the clear time carry on from it, so the choice reads as the win.
// Drawn as a console over the frozen arena from the lab's existing parts (2026-11-12): the intake's dark panel, the dossier's red bar
// (DIVE DEEPER) and settings' green plate (FILE THE REPORT). Gemini's own console plate (docs/2026-11-12-screens-art-audit.md G4) replaces the panel when it lands.
import { formatTime, h } from "./lab.js";
import { ensureLabType } from "./lab-type.css.js";

const CSS = `
.fc-wrap{position:absolute;inset:0;z-index:1;pointer-events:auto;display:flex;align-items:center;justify-content:center;background:#07060FB0;animation:fc-dim .2s ease-out both}
@keyframes fc-dim{from{opacity:0}}
.fc-panel{box-sizing:border-box;width:min(340px,calc(100vw - 24px));display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 6px 10px;
  border:22px solid transparent;border-image:url(assets/ui/parts/intake_panel.png) 30 fill / 22px stretch;image-rendering:pixelated;animation:fc-in .28s cubic-bezier(.2,1.4,.4,1) both}
@keyframes fc-in{from{transform:translateY(60px);opacity:0}}
.fc-stamp{font-family:'Allerta Stencil',monospace;font-size:34px;letter-spacing:.06em;color:#5BE38A;border:4px solid #5BE38A;padding:2px 14px;transform:rotate(-7deg);margin:2px 0 10px;text-shadow:0 0 10px #5BE38A66}
.fc-lbl{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.1em;color:#B8B29C;text-transform:uppercase}
.fc-time{font:44px/1 VT323,monospace;letter-spacing:.06em;color:#E0A82E;background:#0B1410;box-shadow:inset 0 0 0 2px #07060F,inset 0 3px 0 #1D2A22;padding:4px 18px 2px;margin-bottom:10px;text-shadow:0 0 8px #E0A82E88}
.fc-go{width:100%;height:96px;border:0;padding:0 0 4px;background:url(assets/ui/parts/dive_bar_up.png) center/315px 96px no-repeat;image-rendering:pixelated;color:#FFE8EC;font-family:'Allerta Stencil',monospace;font-size:22px;letter-spacing:.14em;text-shadow:2px 2px 0 #5A0F1F;cursor:pointer}
.fc-go:active{background-image:url(assets/ui/parts/dive_bar_down.png);padding-top:4px}
.fc-stop{width:100%;height:70px;border:0;padding:0 0 4px;background:url(assets/ui/prefs/btn_save_up.png) center/contain no-repeat;image-rendering:pixelated;color:#F4FFE8;font-family:'Allerta Stencil',monospace;font-size:16px;letter-spacing:.08em;text-shadow:1px 2px 0 #0C3A10;cursor:pointer}
.fc-stop:active{background-image:url(assets/ui/prefs/btn_save_down.png);padding-top:4px}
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
  panel.append(h("div", "fc-stamp", "NEUTRALISED"));
  if (time != null) panel.append(h("div", "fc-lbl", "clear time"), h("div", "fc-time", formatTime(time)));
  const go = h("button", "fc-go", "DIVE DEEPER");
  const stop = h("button", "fc-stop", "FILE THE REPORT");
  let chosen = false;
  const choose = (v) => { if (chosen) return; chosen = true; onChoose(v); };
  panel.append(go, stop);
  box.append(panel);
  root.appendChild(box);
  go.addEventListener("click", () => choose(true));
  stop.addEventListener("click", () => choose(false));
  return { destroy: () => { chosen = true; box.remove(); } };
}
