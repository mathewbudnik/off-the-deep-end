// The intro's notes (src/tutorial.js): Vey's line shows on a fixed radio strip, high by default and low on the pick, door and end beats (a beat with no line shows only its label row, so skip stays reachable).
// A note on something in the arena also puts a pulsing ring on it, which follows it; the descent beat shows the drop down the station.
//   showTutorialNotes(root, { onSkip }) -> { update(note, pos), descent(on), destroy }   pos: {x, y} in CSS px, or null for a screen note
import { DESCENT_S } from "../tutorial.js";
const DESCENT_H = 1440; // descent_section.png (180 x 720) at 2x
const CSS = `
.tn{position:fixed;inset:0;pointer-events:none;z-index:50}
.tn-radio{position:absolute;left:16px;right:16px;top:calc(64px + env(safe-area-inset-top,0px));box-sizing:border-box;padding:8px 10px;
  background:#07060F;border:2px solid #1D4A31;box-shadow:4px 4px 0 #0B0A1F}
.tn-radio.pick{top:auto;bottom:calc(190px + env(safe-area-inset-bottom,0px))}
.tn-radio.low{top:auto;bottom:calc(64px + env(safe-area-inset-bottom,0px))}
.tn-row{display:flex;justify-content:space-between;align-items:center}
.tn-label{font:16px VT323,monospace;color:#2F9E5C;letter-spacing:1px}
.tn-text{font:22px/1.1 VT323,monospace;color:#5BE38A}
.tn-ring{position:absolute;width:52px;height:52px;margin:-26px 0 0 -26px;border:3px solid #F4E04D;border-radius:50%;box-sizing:border-box;animation:tn-pulse 1.2s ease-in-out infinite}
@keyframes tn-pulse{50%{transform:scale(1.15);opacity:.6}}
.tn-zone{position:absolute;right:8%;bottom:22%;width:84px;height:84px;border:3px dashed #F4E04D;border-radius:50%;box-sizing:border-box;animation:tn-pulse 1.2s ease-in-out infinite}
.tn-skip{pointer-events:auto;background:transparent;border:0;padding:0 0 0 12px;
  font:18px VT323,monospace;color:#C9B8FF;text-decoration:underline;cursor:pointer}
.tn-descent{position:absolute;inset:0;overflow:hidden;background:#07060F}
.tn-descent img{position:absolute;left:50%;top:0;margin-left:-180px;width:360px;height:${DESCENT_H}px;image-rendering:pixelated;
  animation:tn-drop ${DESCENT_S}s steps(24,end) forwards}
@keyframes tn-drop{from{transform:translateY(0)}to{transform:translateY(calc(100vh - ${DESCENT_H}px))}}
@media (prefers-reduced-motion: reduce){.tn-ring,.tn-zone{animation:none}.tn-descent img{animation:none;transform:translateY(calc(100vh - ${DESCENT_H}px))}}`;

// Where a pinned note's ring sits (2026-11-01 playtest: on the first enemy it jumped as darts knocked the enemy about).
// A new note snaps to its anchor; while the same note follows its anchor it eases NOTE_EASE of the way each frame. -> { id, x, y }
export const NOTE_EASE = 0.25;
export function placeNote(prev, n, pos) {
  if (!prev || prev.id !== n.id) return { id: n.id, x: pos.x, y: pos.y };
  return { id: n.id, x: prev.x + (pos.x - prev.x) * NOTE_EASE, y: prev.y + (pos.y - prev.y) * NOTE_EASE };
}

// Where the radio strip sits: the top for notes on the arena, low on the pick screen (clear of the cards and the build strip) and low for the door and the end.
export const stripSlot = (n) => n.id === "pick" ? "pick" : n.id === "door" || n.id === "end" ? "low" : "top";

let styled = false;
function ensureCss() {
  if (styled) return;
  styled = true;
  const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s);
}
const el = (cls, text) => { const e = document.createElement("div"); e.className = cls; if (text != null) e.textContent = text; return e; };

export function showTutorialNotes(root, { onSkip }) {
  ensureCss();
  const box = el("tn"), radio = el("tn-radio"), ring = el("tn-ring"), zone = el("tn-zone"); // zone: where a tap dashes
  const text = el("tn-text");
  text.setAttribute("role", "status"); text.setAttribute("aria-live", "polite");
  const skip = document.createElement("button"); skip.className = "tn-skip"; skip.textContent = "skip";
  skip.addEventListener("click", () => onSkip?.());
  const row = el("tn-row"); row.append(el("tn-label", "VEY · CH 16"), skip); // skip sits in the label row, so it follows the strip
  radio.append(row, text);
  box.append(ring, zone, radio);
  root.appendChild(box);
  let shownId = null, placed = null, drop = null;
  return {
    update(n, pos) {
      if (n.id !== shownId) { shownId = n.id; text.textContent = n.text; }
      text.style.display = n.text ? "" : "none"; // an empty line leaves the label row (and skip) on its own
      radio.className = `tn-radio ${stripSlot(n)}`;
      zone.style.display = n.dashZone ? "" : "none";
      ring.style.display = pos ? "" : "none";
      if (!pos) { placed = null; return; }
      placed = placeNote(placed, n, pos);
      const rw = pos.w ?? 52; // pos.w: a wider ring (the hearts row)
      Object.assign(ring.style, { left: `${placed.x}px`, top: `${placed.y}px`, width: `${rw}px`, marginLeft: `${-rw / 2}px` });
    },
    descent(on) {
      if (!on) { drop?.remove(); drop = null; return; }
      if (drop) return;
      drop = el("tn-descent");
      const img = document.createElement("img"); img.src = "assets/world/descent_section.png"; img.alt = "";
      drop.appendChild(img);
      box.insertBefore(drop, radio); // under the strip and its skip button
    },
    destroy: () => box.remove(),
  };
}
