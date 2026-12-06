// The credits page (docs/2026-11-11-polish-audit.md P10), opened from the settings sheet's "credits" link.
// Who made what, the tools, and every typeface with its licence (the licence texts ship in assets/fonts). Provisional wording.
//   CREDITS: [{ head, rows: [[left, right]] }]    showCredits(root, { onClose }) -> { destroy }
import { ensureCss, scrollCue } from "./settings.js";
import { FONT_FAMILIES } from "./lab-type.css.js";

export const FONTS = [
  ["Allerta Stencil", "Matt McInerney · SIL OFL 1.1"],
  ["VT323", "The VT323 Project Authors · SIL OFL 1.1"],
  ["Special Elite", "Astigmatic · Apache 2.0"],
  ["Gochi Hand", "Juan Pablo del Peral · SIL OFL 1.1"],
  ["IBM Plex Mono", "IBM Corp. · SIL OFL 1.1"],
];

export const CREDITS = [
  { head: "Station 4", rows: [["Design and direction", "Mathew"], ["Code", "built with Claude Code"], ["Pixel art", "made with Gemini"], ["Music", "made with Suno"], ["Sound effects", "synthesised in the browser"]] },
  { head: "Typefaces", rows: FONTS },
  { head: "Thanks", rows: [["Every subject who dived", "and filed a report"]] },
];

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function showCredits(root, { onClose } = {}) {
  ensureCss();
  const wrap = el("div", "st-wrap");
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-label", "Credits");
  const sheet = el("div", "st-sheet");
  sheet.append(el("div", "st-lbl", "Station 4 · form 00 · personnel"), el("div", "st-head", "CREDITS"));
  for (const sec of CREDITS) {
    const s = el("div", "cr-sec");
    s.appendChild(el("div", "st-lbl", sec.head));
    for (const [a, b] of sec.rows) { const r = el("div", "cr-row"); r.append(el("span", "", a), el("span", "", b)); s.appendChild(r); }
    sheet.appendChild(s);
  }
  sheet.appendChild(el("div", "cr-sec st-lbl", `${FONT_FAMILIES.length} typefaces · licences in assets/fonts`));
  const foot = el("div", "st-foot");
  const done = el("button", "st-done", "BACK");
  done.addEventListener("click", () => onClose?.());
  foot.appendChild(done);
  sheet.appendChild(foot);
  scrollCue(sheet);
  wrap.appendChild(sheet);
  wrap.addEventListener("click", (e) => { if (e.target === wrap) onClose?.(); });
  root.appendChild(wrap);
  return { destroy: () => wrap.remove() };
}
