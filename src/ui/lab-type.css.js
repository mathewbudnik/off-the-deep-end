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
  // .lab-scene clips, not hides: a hidden box still scrolls when focus or scrollIntoView reaches a child, which shoved a whole scene off screen.
  s.textContent = LAB_FONTS_CSS + `
.lab-scene{position:fixed;inset:0;background:${WALL};overflow:hidden;overflow:clip;pointer-events:auto;z-index:5}
.lab-overlay{background:transparent;pointer-events:none}
.lab-back{position:absolute;inset:-40px;background-size:cover;background-position:center;background-repeat:no-repeat;filter:blur(14px) brightness(.4) saturate(.8);pointer-events:none} /* the room out of focus past the stage's edges */
.lab-stage{position:absolute;width:390px;height:844px;transform-origin:0 0;overflow:hidden;image-rendering:pixelated;background-size:390px 844px;background-repeat:no-repeat}
.lab-bleed{position:absolute;transform-origin:0 0;pointer-events:none;image-rendering:pixelated} /* the art carries on past its edges, mirrored so every pipe and wall lines up, and falls into shadow */
.lab-bleed i{position:absolute;left:0;top:0;width:100%;height:100%;background-size:100% 100%;background-repeat:no-repeat}
.lab-bleed i::after{content:"";position:absolute;inset:0}
.lab-bleed .bl{left:-100%;transform:scaleX(-1)}.lab-bleed .br{left:100%;transform:scaleX(-1)}.lab-bleed .bt{top:-100%;transform:scaleY(-1)}.lab-bleed .bb{top:100%;transform:scaleY(-1)}
.lab-bleed .bl::after{background:linear-gradient(to right,#07060F70,#07060FF0 9%)}.lab-bleed .br::after{background:linear-gradient(to left,#07060F70,#07060FF0 9%)}
.lab-bleed .bt::after{background:linear-gradient(to bottom,#07060F70,#07060FF0 7%)}.lab-bleed .bb::after{background:linear-gradient(to top,#07060F70,#07060FF0 7%)}
.lab-stage button,.lab-stage a{cursor:pointer}
.lab-hit{position:absolute;background:transparent;border:0;padding:0;margin:0}
.lab-hit:focus-visible,.lab-stage button:focus-visible{outline:2px dashed ${CRT};outline-offset:2px}
@media (prefers-reduced-motion: reduce){.lab-stage *{animation:none!important;transition:none!important}}`;
  document.head.appendChild(s);
}
