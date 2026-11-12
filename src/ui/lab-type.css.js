// The lab screens' type and ink (design doc §3). Fonts are self-hosted in assets/fonts (OFL / Apache), never loaded from Google at runtime.
export const INK = { red: "#D8263C", green: "#2F7A4E", purple: "#8B3FD9", blue: "#1F3FA8" };
export const PAPER = { report: "#F4F1E8", form: "#F6E7A1", tag: "#E6CF9A" };
export const CRT = "#5BE38A";
export const WALL = "#232055";

const FACES = [
  ["Allerta Stencil", "allerta-stencil", 400, "stencil"], // painted signs, stamps, titles
  ["VT323", "vt323", 400, "crt"], // CRT and machine text
  ["Special Elite", "special-elite", 400, "type"], // typewritten paperwork
  ["Gochi Hand", "gochi-hand", 400, "hand"], // handwriting
  ["IBM Plex Mono", "ibm-plex-mono-500", 500, "form"], // printed form labels
];
export const FONT_FAMILIES = FACES.map(([fam]) => fam); // the credits page lists each with its licence
export const FONT_STACK = Object.fromEntries(FACES.map(([fam, , , cls]) => [cls, `"${fam}", monospace`]));

export const LAB_FONTS_CSS = FACES.map(([fam, file, wt]) =>
  `@font-face{font-family:"${fam}";src:url(assets/fonts/${file}.woff2) format("woff2");font-weight:${wt};font-display:swap}`).join("\n") + "\n" +
  FACES.map(([fam, , wt, cls]) => `.ff-${cls}{font-family:"${fam}",monospace;font-weight:${wt}}`).join("\n");

let injected = false;
export function ensureLabType() {
  if (injected) return;
  injected = true;
  const s = document.createElement("style");
  s.textContent = LAB_FONTS_CSS + `
.lab-scene{position:fixed;inset:0;background:${WALL};overflow:hidden;pointer-events:auto;z-index:5}
.lab-overlay{background:transparent;pointer-events:none}
.lab-back{position:absolute;inset:-40px;background-size:cover;background-position:center;background-repeat:no-repeat;filter:blur(14px) brightness(.4) saturate(.8);pointer-events:none} /* the room out of focus past the stage's edges */
.lab-stage{position:absolute;width:390px;height:844px;transform-origin:0 0;overflow:hidden;box-shadow:0 0 28px #000000B0;image-rendering:pixelated;background-size:390px 844px;background-repeat:no-repeat}
.lab-stage button,.lab-stage a{cursor:pointer}
.lab-hit{position:absolute;background:transparent;border:0;padding:0;margin:0}
.lab-hit:focus-visible,.lab-stage button:focus-visible{outline:2px dashed ${CRT};outline-offset:2px}
@media (prefers-reduced-motion: reduce){.lab-stage *{animation:none!important;transition:none!important}}`;
  document.head.appendChild(s);
}
