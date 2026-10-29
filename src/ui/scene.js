// A lab scene: one 390x844 stage of pixel art, scaled uniformly to fit the viewport and letterboxed with the wall colour.
// Everything on it is placed in design pixels (the mockup boards' coordinates).
import { ensureLabType } from "./lab-type.css.js";

export const STAGE_W = 390, STAGE_H = 844;

export function fitScale(vw, vh) {
  const scale = Math.min(vw / STAGE_W, vh / STAGE_H);
  return { scale, left: Math.max(0, (vw - STAGE_W * scale) / 2), top: Math.max(0, (vh - STAGE_H * scale) / 2) };
}

// The letterbox bars around the stage, each filled by stretching the art's outermost design pixel to the screen edge,
// so walls, pipes and floors run on instead of stopping at black. { x, y, w, h } in CSS px, size/pos for background-*.
export function edgeFills(vw, vh) {
  const { scale, left, top } = fitScale(vw, vh), w = STAGE_W * scale, h = STAGE_H * scale, out = [];
  if (left > 0.5) {
    out.push({ x: 0, y: top, w: left, h, size: `${STAGE_W * left}px ${h}px`, pos: "left top" });
    out.push({ x: left + w, y: top, w: vw - left - w, h, size: `${STAGE_W * (vw - left - w)}px ${h}px`, pos: "right top" });
  } else if (top > 0.5) {
    out.push({ x: 0, y: 0, w: vw, h: top, size: `${vw}px ${STAGE_H * top}px`, pos: "center top" });
    out.push({ x: 0, y: top + h, w: vw, h: vh - top - h, size: `${vw}px ${STAGE_H * (vh - top - h)}px`, pos: "center bottom" });
  }
  return out;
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
  const fills = [];
  if (art) for (let i = 0; i < 2; i++) {
    const f = document.createElement("div");
    f.className = "lab-fill";
    f.style.backgroundImage = `url(assets/${art})`;
    fills.push(f); wrap.appendChild(f);
  }
  wrap.appendChild(stage);
  root.appendChild(wrap);
  const win = globalThis.window; // absent in the DOM-less tests
  const fit = () => {
    const { scale, left, top } = fitScale(win.innerWidth, win.innerHeight);
    Object.assign(stage.style, { left: left + "px", top: top + "px", transform: `scale(${scale})` });
    const bars = edgeFills(win.innerWidth, win.innerHeight);
    fills.forEach((f, i) => {
      const b = bars[i];
      f.style.display = b ? "block" : "none";
      if (b) Object.assign(f.style, { left: b.x + "px", top: b.y + "px", width: b.w + "px", height: b.h + "px", backgroundSize: b.size, backgroundPosition: b.pos });
    });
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
