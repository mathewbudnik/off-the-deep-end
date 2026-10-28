// Briefing card shown before each dive: dive number, a grey "?" unknown-specimen box (the boss look stays secret), the strain name
// and a WEAK TO row: the elements strong against the boss's layers, in layer order (code-drawn circles, no portrait, no emoji).
// This is the only boss hint in the game.
// No DOM access at import time, so Node tests can import this module.
import { diveNumber } from "../daily.js";
import { BOSS_LAYERS, bossForDay } from "../bosses.js";
import { ELEMENTS, calculateDamage } from "../elements.js";
import { PALETTE, ELEMENT_COLOUR } from "../render/palette.js";
import { STRAIN_NAMES } from "./result.js";
import { ensureStyle, h } from "./lab.js";

export { diveNumber };

const SVG_NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs) => {
  const e = document.createElementNS ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

// The elements strong against the strain's layers (calculateDamage isStrong, the rule bossLayerMultiplier uses), one group per layer in layer order, de-duplicated.
export function weakElements(strain) {
  const seen = new Set();
  return BOSS_LAYERS[strain].map((layer) => Object.values(ELEMENTS).filter((e) => calculateDamage(e, layer, 1).isStrong && !seen.has(e) && seen.add(e)));
}

// A filled circle in the element's colour with its name under it in caps.
function elementMark(element, small) {
  const r = small ? 11 : 16, d = r * 2 + 4;
  const svg = el("svg", { viewBox: `0 0 ${d} ${d}`, width: d, height: d });
  svg.appendChild(el("circle", { cx: d / 2, cy: d / 2, r, fill: ELEMENT_COLOUR[element], stroke: PALETTE.ink, "stroke-width": 2 }));
  const box = h("div", "dl-brief-el");
  box.setAttribute("data-element", element);
  box.append(svg, h("div", small ? "dl-brief-elname dl-brief-small" : "dl-brief-elname", element.toUpperCase()));
  return box;
}

// A grey "unknown specimen" box: the boss stays hidden until its floor.
function unknownBox() {
  const b = h("div", "dl-brief-unknown", "?");
  b.setAttribute("aria-label", "Unknown specimen");
  return b;
}

const CSS = `
.dl-brief{justify-content:center;align-items:center;gap:18px;text-align:center}
.dl-brief-unknown{width:96px;height:96px;display:flex;align-items:center;justify-content:center;font-size:56px;border-radius:14px;background:#6B6B73;color:${PALETTE.ink};border:4px solid ${PALETTE.ink};box-shadow:3px 3px 0 ${PALETTE.ink}}
.dl-brief-weak{display:flex;flex-direction:column;align-items:center;gap:8px;opacity:0;animation:dl-brief-in .6s ease-out .2s forwards}
.dl-brief-weak-label{font-size:14px;color:${PALETTE.term.dim}}
.dl-brief-els{display:flex;flex-wrap:wrap;gap:14px;justify-content:center}
.dl-brief-el{display:flex;flex-direction:column;align-items:center;gap:4px}
.dl-brief-elname{font-size:12px;color:${PALETTE.term.text}}
.dl-brief-small{font-size:10px}
.dl-brief .dl-btn{min-width:200px;opacity:0;animation:dl-brief-in .6s ease-out .2s forwards}
@keyframes dl-brief-in{to{opacity:1}}`;

export function showBriefing(root, day, onDive) {
  ensureStyle();
  if (!document.getElementById?.("dl-brief-style")) {
    const s = h("style"); s.id = "dl-brief-style"; s.textContent = CSS;
    (document.head || root).appendChild(s);
  }
  const strain = bossForDay(day.key);
  const box = h("div", "dl dl-brief");
  const weak = h("div", "dl-brief-weak"), els = h("div", "dl-brief-els");
  weakElements(strain).forEach((group) => els.append(...group.map((e) => elementMark(e, group.length > 1))));
  weak.append(h("div", "dl-brief-weak-label", "WEAK TO"), els);
  const btn = h("button", "dl-btn", "DIVE");
  let done = false;
  btn.addEventListener("click", () => { if (done) return; done = true; onDive(); });
  box.append(h("div", "dl-title", `DIVE #${diveNumber(day.key)}`), unknownBox(), h("div", "dl-title", STRAIN_NAMES[strain]), weak, btn);
  root.appendChild(box);
  return { destroy: () => box.remove() };
}
