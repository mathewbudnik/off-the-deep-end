// Input: keyboard (WASD/arrows, Space/Shift = dash) and touch (floating thumbstick that appears where
// the first finger lands in the left 60% of the screen; a second finger or a tap on the right = dash).
// createInput(el) returns readInput() -> {mx, my, dash}; dash is true once per press.
// readInput.stick is {x0, y0, x, y} in client pixels while the thumbstick is held, else null.
// readInput.enabled (default true) gates preventDefault so menus keep normal Space/arrow behaviour.
export const STICK_RADIUS = 50; // the anchor trails a thumb dragged further than this
export const STICK_DEAD = 6, STICK_FULL = 26; // px: still inside DEAD; full speed by FULL (a short throw, so swimming feels immediate)

// Stick offset (px) -> move vector. Past the dead zone the diver starts at 45% speed and reaches full speed by STICK_FULL.
export function stickVector(dx, dy) {
  const len = Math.hypot(dx, dy);
  if (len < STICK_DEAD) return { mx: 0, my: 0 };
  const mag = Math.min(1, 0.45 + 0.55 * (len - STICK_DEAD) / (STICK_FULL - STICK_DEAD));
  return { mx: (dx / len) * mag, my: (dy / len) * mag };
}

// A floating stick: when the thumb travels past STICK_RADIUS the anchor follows, so reversing direction is instant.
export function followAnchor(s) {
  const dx = s.x - s.x0, dy = s.y - s.y0, len = Math.hypot(dx, dy);
  if (len <= STICK_RADIUS) return;
  const k = (len - STICK_RADIUS) / len;
  s.x0 += dx * k; s.y0 += dy * k;
}
const KEYS = {
  KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r", KeyW: "u", ArrowUp: "u", KeyS: "d", ArrowDown: "d",
};
const DASH_KEYS = new Set(["Space", "ShiftLeft", "ShiftRight"]);

// Which half of the screen starts the swim stick: the left 60% normally, the right 60% for a left-handed player (settings.js).
export const onStickSide = (x, width, leftHanded = false) => (leftHanded ? x > width * 0.4 : x < width * 0.6);

export function createInput(el) {
  const down = new Set();
  let dashQueued = false;
  let stickId = null;
  let stick = null;

  const onKeyDown = (e) => {
    if (!readInput.enabled) return;
    if (KEYS[e.code] || DASH_KEYS.has(e.code)) e.preventDefault();
    if (KEYS[e.code]) down.add(KEYS[e.code]);
    if (DASH_KEYS.has(e.code) && !e.repeat) dashQueued = true;
  };
  const onKeyUp = (e) => { if (KEYS[e.code]) down.delete(KEYS[e.code]); };
  const reset = () => { down.clear(); stickId = null; stick = null; };

  const onPointerDown = (e) => {
    if (e.pointerType === "mouse" || !readInput.enabled) return;
    const r = typeof el.getBoundingClientRect === "function" ? el.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth };
    const cx = e.clientX - (r.left || 0), cy = e.clientY - (r.top || 0);
    const left = onStickSide(cx, r.width || window.innerWidth, readInput.leftHanded);
    if (left && stickId === null) {
      stickId = e.pointerId;
      stick = { x0: cx, y0: cy, x: cx, y: cy };
    } else {
      dashQueued = true;
    }
    e.preventDefault();
  };
  const onPointerMove = (e) => {
    if (e.pointerId === stickId && stick) {
      const r = typeof el.getBoundingClientRect === "function" ? el.getBoundingClientRect() : { left: 0, top: 0 };
      stick.x = e.clientX - (r.left || 0);
      stick.y = e.clientY - (r.top || 0);
      followAnchor(stick);
    }
  };
  const onPointerEnd = (e) => {
    if (e.pointerId === stickId) { stickId = null; stick = null; }
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", reset);
  el.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerEnd);
  window.addEventListener("pointercancel", onPointerEnd);

  function readInput() {
    let mx = (down.has("r") ? 1 : 0) - (down.has("l") ? 1 : 0);
    let my = (down.has("d") ? 1 : 0) - (down.has("u") ? 1 : 0);
    if (stick) {
      const v = stickVector(stick.x - stick.x0, stick.y - stick.y0);
      if (v.mx || v.my) { mx = v.mx; my = v.my; }
    }
    const dash = dashQueued;
    dashQueued = false;
    return { mx, my, dash };
  }
  readInput.enabled = true;
  readInput.leftHanded = false;
  Object.defineProperty(readInput, "stick", { get: () => stick });
  readInput.stickRadius = STICK_RADIUS;
  return readInput;
}
