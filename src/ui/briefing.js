// Briefing card shown before each dive: dive number, a dimmed boss portrait, the strain name and three layer icons (no hint words).
// No DOM access at import time, so Node tests can import this module.
import { BOSS_LAYERS, bossForDay } from "../bosses.js";
import { PALETTE } from "../render/palette.js";
import { getSheet } from "../render/assets.js";
import { STRAIN_NAMES } from "./result.js";
import { ensureStyle, h } from "./lab.js";

const FIRST_DIVE = Date.UTC(2026, 9, 27);

// Days since 2026-10-27 plus 1, in UTC like bossForDay.
export function diveNumber(key) {
  return Math.round((new Date(`${key}T00:00:00Z`).getTime() - FIRST_DIVE) / 86400000) + 1;
}

const SVG_NS = "http://www.w3.org/2000/svg";
const ICONS = {
  plating: [["polygon", { points: "12,2 21,7 21,17 12,22 3,17 3,7" }]],
  barrier: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "M7 12a5 5 0 0 1 5-5", "stroke-linecap": "round" }]],
  flesh: [["path", { d: "M4 13c0-5 4-9 9-8 4 1 7 4 7 8s-4 7-8 6c-2 0-3 1-5 0-2-1-3-3-3-6z" }]],
  swarm: [[[6, 6], [17, 7], [12, 12], [6, 17], [17, 17]].map(([cx, cy]) => ["circle", { cx, cy, r: 2.2 }])].flat(),
};
const el = (tag, attrs) => {
  const e = document.createElementNS ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

function layerIcon(layer) {
  const svg = el("svg", { viewBox: "0 0 24 24", width: 40, height: 40, fill: "none", stroke: PALETTE.term.text, "stroke-width": 2, "stroke-linejoin": "round", "data-layer": layer });
  svg.setAttribute("class", "dl-brief-icon");
  for (const [tag, attrs] of ICONS[layer]) svg.appendChild(el(tag, attrs));
  return svg;
}

// Boss frame 0 at 2x on a canvas, or a plain circle when the sheet is missing.
function portrait() {
  const s = getSheet("mutants/boss_amalgam_idle");
  const cv = s?.img ? h("canvas", "dl-brief-boss") : null;
  const ctx = cv?.getContext?.("2d");
  if (!ctx) return h("div", "dl-brief-boss dl-brief-boss-dot");
  cv.width = s.frameW * 2; cv.height = s.frameH * 2;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s.img, 0, 0, s.frameW, s.frameH, 0, 0, cv.width, cv.height);
  return cv;
}

const CSS = `
.dl-brief{justify-content:center;align-items:center;gap:18px;text-align:center}
.dl-brief-boss{filter:brightness(.15) drop-shadow(0 0 14px ${PALETTE.world.sheen});max-width:70%;height:auto;image-rendering:pixelated}
.dl-brief-boss-dot{width:96px;height:96px;border-radius:50%;background:${PALETTE.world.plate};box-shadow:0 0 28px ${PALETTE.world.sheen}}
.dl-brief-icons{display:flex;gap:22px;opacity:0;animation:dl-brief-in .6s ease-out .2s forwards}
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
  const icons = h("div", "dl-brief-icons");
  icons.append(...BOSS_LAYERS[strain].map(layerIcon));
  const btn = h("button", "dl-btn", "DIVE");
  let done = false;
  btn.addEventListener("click", () => { if (done) return; done = true; onDive(); });
  box.append(h("div", "dl-title", `DIVE #${diveNumber(day.key)}`), portrait(), h("div", "dl-title", STRAIN_NAMES[strain]), icons, btn);
  root.appendChild(box);
  return { destroy: () => box.remove() };
}
