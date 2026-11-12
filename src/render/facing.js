// The diver's body facing, in 8 octants (docs/2026-11-08-art-brief-diver-8dir.md §1, §6 M-1/M-2). Render only: the sim's
// world.facing (the exact aim) is untouched; this decides which drawn direction the body shows.
//   OCTANTS[i] faces angle i * 45 deg, screen y down: 0 e, 1 se, 2 s, 3 sw, 4 w, 5 nw, 6 n, 7 ne.
//   createFacing(angle) -> state; stepFacing(state, aimAngle, dt) moves it; dirOf(name) -> the drawn sheet direction and flip.
export const OCTANTS = ["e", "se", "s", "sw", "w", "nw", "n", "ne"];
export const HYSTERESIS = 12; // degrees past an octant boundary before the body turns, so a wobbling aim never flickers
export const HOLD = 0.09; // seconds a newly reached octant is held before another turn starts
export const TURN_STEP = 0.045; // seconds per octant while turning through the ones between

const STEP = Math.PI / 4, BAND = Math.PI / 8 + (HYSTERESIS * Math.PI) / 180;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export const octantOf = (angle) => ((Math.round(angle / STEP) % 8) + 8) % 8;

// Five directions are drawn; sw, w and nw are se, e and ne mirrored.
const MIRROR = { sw: "se", w: "e", nw: "ne" };
export const dirOf = (name) => (MIRROR[name] ? { dir: MIRROR[name], flip: true } : { dir: name, flip: false });

export const createFacing = (angle = -Math.PI / 2) => ({ oct: octantOf(angle), target: octantOf(angle), holdT: HOLD, stepT: 0, turning: false });

export function stepFacing(f, aim, dt) {
  f.holdT += dt; f.stepT += dt;
  // Inside the current octant's band (its 45 deg plus the hysteresis margin) the body stays put.
  f.target = Math.abs(wrap(aim - f.oct * STEP)) > BAND ? octantOf(aim) : f.oct;
  if (f.target === f.oct) { f.turning = false; return f; }
  if (f.turning ? f.stepT < TURN_STEP : f.holdT < HOLD) return f;
  const d = (f.target - f.oct + 8) % 8;
  f.oct = (f.oct + (d <= 4 ? 1 : 7)) % 8; // the short way round, one octant at a time
  f.stepT = 0;
  f.turning = f.oct !== f.target;
  if (!f.turning) f.holdT = 0;
  return f;
}
