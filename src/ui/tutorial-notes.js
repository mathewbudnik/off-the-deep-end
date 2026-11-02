// The orientation tank's notes (src/tutorial.js): one of Dr. V's marker notes at a time. A note on something in the arena sits just
// above it with a ring and an arrow, and follows it; a screen note sits below the cards on the pick and reel screens, at the top for the last note.
//   showTutorialNotes(root, { onSkip, onDone }) -> { update(note, pos), destroy }   pos: {x, y} in CSS px, or null for a screen note
const CSS = `
.tn{position:fixed;inset:0;pointer-events:none;z-index:50}
.tn-note{position:absolute;max-width:220px;font:22px/1.05 'Gochi Hand',cursive;color:#F4F1E8;text-align:center;
  text-shadow:2px 2px 0 #07060F,-1px -1px 0 #07060F,1px -1px 0 #07060F,-1px 1px 0 #07060F;transition:opacity .25s}
.tn-screen{left:16px;right:16px;max-width:none;top:calc(64px + env(safe-area-inset-top,0px));bottom:auto;font-size:24px;background:#07060FCC;padding:8px 10px;border:2px dashed #F4E04D}
.tn-ring{position:absolute;width:52px;height:52px;margin:-26px 0 0 -26px;border:3px solid #F4E04D;border-radius:50%;box-sizing:border-box;animation:tn-pulse 1.2s ease-in-out infinite}
.tn-screen.tn-low{top:auto;bottom:calc(190px + env(safe-area-inset-bottom,0px))} /* pick and reel: below the cards, above a card's tooltip, the strip and reroll */
@keyframes tn-pulse{50%{transform:scale(1.15);opacity:.6}}
.tn-zone{position:absolute;right:8%;bottom:22%;width:84px;height:84px;border:3px dashed #F4E04D;border-radius:50%;box-sizing:border-box;animation:tn-pulse 1.2s ease-in-out infinite}
.tn-arrow{position:absolute;width:3px;background:#F4E04D;transform-origin:top center}
.tn-skip{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(64px + env(safe-area-inset-bottom,0px));pointer-events:auto;background:transparent;border:0;
  font:18px VT323,monospace;color:#C9B8FF;text-decoration:underline;cursor:pointer}
.tn-go{position:absolute;left:50%;transform:translateX(-50%);top:calc(150px + env(safe-area-inset-top,0px));pointer-events:auto;min-height:48px;padding:0 20px;
  font:26px 'Jersey 10',monospace;color:#07060F;background:#F4E04D;border:3px solid #07060F;box-shadow:3px 3px 0 #07060F;cursor:pointer}
@media (prefers-reduced-motion: reduce){.tn-ring,.tn-zone{animation:none}}`;

// Where a pinned note sits (2026-11-01 playtest: on the first enemy it jumped as darts knocked the enemy about, and near the
// top it flipped above/below every frame). A new note snaps to its anchor and picks its side once; while the same note
// follows its anchor it eases NOTE_EASE of the way each frame and keeps its side. -> { id, x, y, below }
export const NOTE_EASE = 0.25;
export function placeNote(prev, n, pos, h, vw) {
  if (!prev || prev.id !== n.id) return { id: n.id, x: pos.x, y: pos.y, below: !!n.below || pos.y - 46 - h < 12 };
  return { id: n.id, x: prev.x + (pos.x - prev.x) * NOTE_EASE, y: prev.y + (pos.y - prev.y) * NOTE_EASE, below: prev.below };
}

let styled = false;
function ensureCss() {
  if (styled) return;
  styled = true;
  const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s);
}
const el = (cls, text) => { const e = document.createElement("div"); e.className = cls; if (text != null) e.textContent = text; return e; };

export function showTutorialNotes(root, { onSkip, onDone }) {
  ensureCss();
  const box = el("tn"), note = el("tn-note"), ring = el("tn-ring"), arrow = el("tn-arrow"), zone = el("tn-zone"); // zone: where a tap dashes
  const skip = document.createElement("button"); skip.className = "tn-skip"; skip.textContent = "skip orientation";
  skip.addEventListener("click", () => onSkip?.());
  const go = document.createElement("button"); go.className = "tn-go"; go.textContent = "START TODAY'S DIVE"; go.style.display = "none";
  go.addEventListener("click", () => onDone?.());
  box.append(arrow, ring, zone, note, skip, go);
  root.appendChild(box);
  let shownId = null, placed = null;
  return {
    update(n, pos) {
      if (n.id !== shownId) { shownId = n.id; note.textContent = n.text; }
      const done = n.id === "done";
      go.style.display = done ? "" : "none";
      zone.style.display = n.dashZone ? "" : "none";
      skip.style.display = pos ? "" : "none"; // only over the arena: on the pick and reel screens it would sit on the reroll button
      note.classList.toggle("tn-screen", !pos);
      note.classList.toggle("tn-low", !pos && !done);
      ring.style.display = arrow.style.display = pos ? "" : "none";
      if (!pos) { note.style.left = note.style.top = note.style.width = ""; placed = null; return; }
      // Above the anchor, or below it (no room above, or the note asks); kept on screen, the arrow joining note and ring.
      const vw = window.innerWidth || 360, w = Math.min(220, vw - 24), h = note.offsetHeight || 50;
      placed = placeNote(placed, n, pos, h, vw);
      const { x, y, below } = placed, rw = pos.w ?? 52; // pos.w: a wider ring (the hearts row)
      const left = Math.max(12, Math.min(vw - w - 12, x - w / 2)), top = below ? y + 46 : y - 46 - h;
      Object.assign(note.style, { left: `${left}px`, top: `${top}px`, width: `${w}px` });
      Object.assign(ring.style, { left: `${x}px`, top: `${y}px`, width: `${rw}px`, marginLeft: `${-rw / 2}px` });
      const a0 = below ? y + 26 : top + h + 4, a1 = below ? top - 4 : y - 26;
      Object.assign(arrow.style, { left: `${x - 1}px`, top: `${a0}px`, height: `${Math.max(0, a1 - a0)}px` });
    },
    destroy: () => box.remove(),
  };
}
