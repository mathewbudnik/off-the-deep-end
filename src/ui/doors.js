// Section doors (ROADMAP 3.1, docs/2026-11-16-section-doors-design.md): after reels 1-4, two bulkhead doors into the next depth, each with
// its hazard and its reward in real numbers (no hints, no best pick). Code-drawn over the frozen arena, like the final choice. No DOM at import.
//   doorsModel(game) -> { depth, doors: [{ kind, name, hazard, reward }] }
//   showDoors(root, model, onChoose(i))
import { h } from "./lab.js";
import { ensureLabType } from "./lab-type.css.js";
import { DOORS, doorLines } from "../doors.js";

const CSS = `
.dr-wrap{position:absolute;inset:0;z-index:1;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#07060FC8;animation:dr-dim .2s ease-out both}
@keyframes dr-dim{from{opacity:0}}
.dr-title{font-family:'Allerta Stencil',monospace;font-size:26px;letter-spacing:.08em;color:#F4F1E8;text-shadow:2px 3px 0 #07060F}
.dr-sub{font-family:'IBM Plex Mono',monospace;font-size:12px;letter-spacing:.14em;color:#B8CFC8;text-transform:uppercase;margin-top:-10px}
.dr-row{display:flex;gap:12px;width:min(380px,calc(100vw - 20px))}
.dr-door{flex:1;min-height:250px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:10px;padding:16px 8px 14px;cursor:pointer;
  border:3px solid #3A4A52;border-radius:6px 6px 2px 2px;background:linear-gradient(#1C252B,#10161A);box-shadow:inset 0 0 0 2px #07060F,0 6px 0 #07060F;
  color:#F4F1E8;animation:dr-in .28s cubic-bezier(.2,1.4,.4,1) both}
.dr-door:nth-child(2){animation-delay:.06s}
@keyframes dr-in{from{transform:translateY(50px);opacity:0}}
.dr-door:active{transform:translateY(3px);filter:brightness(1.3)}
.dr-door.flooded{border-color:#2E7FB8}.dr-door.vents{border-color:#C8742E}.dr-door.quiet{border-color:#5B7A70}
.dr-hatch{width:64px;height:64px;image-rendering:pixelated;position:relative;flex-shrink:0;background-size:64px 64px;background-repeat:no-repeat;background-position:center}
.dr-door.flooded .dr-hatch{background-image:url(assets/ui/doors/hatch_flooded.png)}
.dr-door.vents .dr-hatch{background-image:url(assets/ui/doors/hatch_vents.png)}
.dr-door.quiet .dr-hatch{background-image:url(assets/ui/doors/hatch_quiet.png)}
.dr-door:hover .dr-hatch{transform:scale(1.05);filter:brightness(1.15);transition:transform .12s ease-out}
.dr-name{font-family:'Allerta Stencil',monospace;font-size:20px;letter-spacing:.1em}
.dr-k{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.14em;color:#8FA59E;text-transform:uppercase}
.dr-v{font-family:'IBM Plex Mono',monospace;font-size:14px;line-height:17px;text-align:center}
.dr-v.hz{color:#FF7A86}.dr-v.rw{color:#F2C14E}.dr-v.none{color:#8FA59E}
@media (prefers-reduced-motion: reduce){.dr-wrap,.dr-door{animation:none}}`;
let styled = false;
function ensureCss() { if (styled) return; styled = true; ensureLabType(); const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

export function doorsModel(game) {
  const depth = game.world.tier + 1, reelTier = game.day.reelTiers?.[depth - 1];
  return { depth, doors: (game.doors ?? []).map((kind) => ({ kind, name: DOORS[kind].name, ...doorLines(kind, reelTier) })) };
}

export function showDoors(root, model, onChoose) {
  ensureCss();
  const box = h("div", "dr-wrap");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", `Choose the door to depth ${model.depth}`);
  box.append(h("div", "dr-title", `DEPTH ${model.depth}`), h("div", "dr-sub", "choose a door"));
  const row = h("div", "dr-row");
  let chosen = false;
  model.doors.forEach((d, i) => {
    const b = h("button", `dr-door ${d.kind}`);
    b.setAttribute("aria-label", `${d.name}: ${d.hazard}, ${d.reward}`);
    const quiet = d.kind === "quiet";
    b.append(h("div", "dr-hatch"), h("div", "dr-name", d.name),
      h("div", "dr-k", "hazard"), h("div", "dr-v " + (quiet ? "none" : "hz"), d.hazard),
      h("div", "dr-k", "reward"), h("div", "dr-v " + (quiet ? "none" : "rw"), d.reward));
    b.addEventListener("click", () => { if (chosen) return; chosen = true; onChoose(i); });
    row.append(b);
  });
  box.append(row);
  root.appendChild(box);
  return { destroy: () => { chosen = true; box.remove(); } };
}
