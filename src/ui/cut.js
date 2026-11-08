// Fade the current screen to black, then navigate. The next page's loader starts black, so the handoff reads as a cut.
import { PALETTE } from "../render/palette.js";

const GRACE_MS = 2500; // navigation that never lands must not leave the screen black
let overlay = null;
const watched = new WeakSet();

export function clearCut() {
  overlay?.remove();
  overlay = null;
}

export function cutTo(go, { doc = document, win = window, ms = 250, reduced = false } = {}) {
  if (overlay) return;
  if (!watched.has(win)) { // a page restored from the back-forward cache comes back with the overlay still on it
    watched.add(win);
    win.addEventListener("pageshow", (e) => { if (e.persisted) clearCut(); });
  }
  const o = doc.createElement("div");
  Object.assign(o.style, { position: "fixed", inset: "0", background: PALETTE.ink, zIndex: "99998", pointerEvents: "auto", opacity: "0" });
  if (!reduced) o.style.transition = `opacity ${ms}ms ease-out`;
  doc.body.appendChild(o);
  overlay = o;
  const navigate = () => {
    try { go(); } catch { if (overlay === o) clearCut(); }
  };
  win.setTimeout(() => { if (overlay === o) clearCut(); }, ms + GRACE_MS);
  if (reduced) { o.style.opacity = "1"; navigate(); return; }
  void o.offsetWidth; // commit opacity 0 so the fade runs
  o.style.opacity = "1";
  win.setTimeout(navigate, ms);
}
