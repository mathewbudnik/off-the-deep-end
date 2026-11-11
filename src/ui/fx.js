// The UI kit's feel (docs/2026-11-11-polish-audit.md P4): one screen transition, press feedback on every lab button, and count-ups.
// Borrowed from Hades (every menu change is a wipe with a sound) and Balatro (every button clicks and wobbles; scores roll).
//   SHUTTERED: lab screens that change behind the shutter    shuttered(from, to) -> bool
//   shutter(root, { reduced, onClunk }) -> { el, done: Promise }   a metal blind that starts closed and lifts off the new screen
//   installPress(root, { onPress }) -> uninstall   every <button> under root presses in and calls onPress(button) (sound, haptic)
//   countValue(from, to, t) -> number at t in 0..1 (eased, exact at 1)   countUp(el, from, to, { ms, format, onTick, reduced }) -> Promise
export const SHUTTERED = new Set(["intake", "howto", "home", "stats", "career", "archive", "board", "report", "briefing", "result", "locked"]);
export const SHUTTER_MS = 260;

// Only between two lab screens, or from a lab screen into the briefing: the fight, the dispensary and the death beat keep their own entrances.
export const shuttered = (from, to) => from != null && from !== to && SHUTTERED.has(from) && SHUTTERED.has(to);

const CSS = `
.fx-shutter{position:fixed;inset:0;z-index:2000;pointer-events:none;background:
  repeating-linear-gradient(180deg,#3A3560 0 30px,#2A2548 30px 33px,#4A4570 33px 36px),#3A3560;
  box-shadow:0 6px 0 #07060F;animation:fx-lift ${SHUTTER_MS}ms cubic-bezier(.5,0,.6,1) both}
.fx-shutter::after{content:"";position:absolute;left:0;right:0;bottom:0;height:16px;
  background:repeating-linear-gradient(135deg,#F4E04D 0 12px,#07060F 12px 24px);border-top:3px solid #07060F}
@keyframes fx-lift{0%,25%{transform:translateY(0)}100%{transform:translateY(-104%)}}
button.fx-down{transform:translate(1px,2px)!important;filter:brightness(1.08)}
@media (prefers-reduced-motion: reduce){.fx-shutter{display:none}button.fx-down{transform:none!important}}`;
let styled = false;
function ensureCss() {
  if (styled || !globalThis.document?.head) return;
  styled = true;
  const s = document.createElement("style");
  s.textContent = CSS;
  document.head.appendChild(s);
}

export function shutter(root, { reduced = false, onClunk } = {}) {
  if (reduced || !globalThis.document) return { el: null, done: Promise.resolve() };
  ensureCss();
  const el = document.createElement("div");
  el.className = "fx-shutter";
  el.setAttribute("aria-hidden", "true");
  root.appendChild(el);
  onClunk?.();
  const done = new Promise((res) => setTimeout(() => { el.remove(); res(); }, SHUTTER_MS + 20));
  return { el, done };
}

export function installPress(root, { onPress } = {}) {
  ensureCss();
  let held = null;
  const down = (e) => {
    const b = e.target?.closest?.("button");
    if (!b || b.disabled) return;
    held?.classList.remove("fx-down");
    held = b;
    b.classList.add("fx-down");
    onPress?.(b);
  };
  const up = () => { held?.classList.remove("fx-down"); held = null; };
  root.addEventListener("pointerdown", down, true);
  root.addEventListener("pointerup", up, true);
  root.addEventListener("pointercancel", up, true);
  return () => { root.removeEventListener("pointerdown", down, true); root.removeEventListener("pointerup", up, true); root.removeEventListener("pointercancel", up, true); };
}

const easeOut = (t) => 1 - (1 - t) ** 3;
export function countValue(from, to, t) {
  if (t >= 1) return to;
  if (t <= 0) return from;
  return from + (to - from) * easeOut(t);
}

// Rolls el's text from `from` to `to`; onTick(value) on each whole-number change (a tick sound). Lands on `to` exactly.
export function countUp(el, from, to, { ms = 700, format = (v) => String(Math.round(v)), onTick, reduced = false, delay = 0 } = {}) {
  if (reduced || ms <= 0 || from === to || typeof requestAnimationFrame !== "function") { el.textContent = format(to); return Promise.resolve(); }
  el.textContent = format(from);
  return new Promise((res) => {
    let start = null, last = Math.round(from);
    const step = (now) => {
      if (start == null) start = now + delay;
      const t = Math.max(0, (now - start) / ms), v = countValue(from, to, t), r = Math.round(v);
      el.textContent = format(t >= 1 ? to : v);
      if (r !== last) { last = r; onTick?.(r); }
      if (t >= 1) res(); else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
