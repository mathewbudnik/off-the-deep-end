// A lab scene: one 390x844 stage of pixel art, scaled uniformly to fit the viewport and letterboxed with the wall colour.
// Everything on it is placed in design pixels (the mockup boards' coordinates).
import { ensureLabType } from "./lab-type.css.js";

export const STAGE_W = 390, STAGE_H = 844;

// The art mirrored past all four of its edges, for screens that are not the art's shape. Size it and scale it to sit exactly on the art.
export function bleedEl(url, w, h) {
  ensureLabType();
  const bleed = document.createElement("div");
  bleed.className = "lab-bleed";
  bleed.style.width = w + "px"; bleed.style.height = h + "px";
  for (const side of ["bl", "br", "bt", "bb"]) {
    const panel = document.createElement("i");
    panel.className = side;
    panel.style.backgroundImage = `url(${url})`;
    bleed.appendChild(panel);
  }
  return bleed;
}

export function fitScale(vw, vh) {
  const scale = Math.min(vw / STAGE_W, vh / STAGE_H);
  return { scale, left: Math.max(0, (vw - STAGE_W * scale) / 2), top: Math.max(0, (vh - STAGE_H * scale) / 2) };
}

// art: a path under assets/ (e.g. "ui/scenes/lab_scene.png") or null. label: the scene's accessible name.
// transparent: an overlay over the live arena (no wall, no art; only its buttons take taps).
export function createScene(root, { art = null, label = "", transparent = false } = {}) {
  ensureLabType();
  const wrap = document.createElement("div");
  wrap.className = transparent ? "lab-scene lab-overlay" : "lab-scene";
  wrap.setAttribute("role", "region");
  if (label) wrap.setAttribute("aria-label", label);
  const stage = document.createElement("div");
  stage.className = "lab-stage";
  if (art) stage.style.backgroundImage = `url(assets/${art})`;
  // Past the stage's edges (a wide or tall window), the same room out of focus: no black bars (playtest), no stretched edge pixels (Mathew 2026-11-11).
  if (art) {
    const back = document.createElement("div");
    back.className = "lab-back";
    back.style.backgroundImage = `url(assets/${art})`;
    wrap.appendChild(back);
  }
  const bleed = art ? bleedEl(`assets/${art}`, STAGE_W, STAGE_H) : null;
  if (bleed) wrap.appendChild(bleed);
  wrap.appendChild(stage);
  root.appendChild(wrap);
  const win = globalThis.window; // absent in the DOM-less tests
  const fit = () => {
    const { scale, left, top } = fitScale(win.innerWidth, win.innerHeight);
    for (const el of bleed ? [stage, bleed] : [stage]) Object.assign(el.style, { left: left + "px", top: top + "px", transform: `scale(${scale})` });
  };
  if (win) { fit(); win.addEventListener("resize", fit); }
  // Places el at design-pixel coordinates; rot in degrees.
  function place(el, { x, y, w, h, rot } = {}) {
    Object.assign(el.style, { position: "absolute", left: x + "px", top: y + "px" });
    if (w != null) el.style.width = w + "px";
    if (h != null) el.style.height = h + "px";
    if (rot) el.style.transform = `rotate(${rot}deg)`;
    stage.appendChild(el);
    return el;
  }
  return { stage, place, destroy() { win?.removeEventListener("resize", fit); wrap.remove(); } };
}
