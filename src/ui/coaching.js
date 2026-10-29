// First-dive coaching: Dr. V's yellow marker notes over the live arena (boards/Coaching.dc.html). Each note fades once the
// player has done that thing; the world is held (world.hold) until the first move so nothing rushes a new subject.
//   coachSteps(subject), coachState(prev, ev) (pure, tested)
//   showCoaching(root, subject, onSkip) -> { update(state), destroy }
import { createScene } from "./scene.js";

export const COACH_START = { stepIndex: 0, stepT: 0, done: false };
const MOVE_PX = 40, AIM_S = 2, ENEMY_PX = 120, ENEMY_S = 4;

export const coachSteps = (subject) => [
  { id: "move", text: `this is you, ${subject}. drag anywhere to swim.` },
  { id: "aim", text: "your gun fires on its own, at whatever is closest." },
  { id: "enemy", text: "those things want to touch you. don't let them." },
  { id: "dash", text: "tap to dash. you can't be hurt mid-dash." },
];

// ev: { t: seconds since the dive began, moved: px swum, nearest: px to the nearest enemy | null, dashed }
export function coachState(prev, ev) {
  if (prev.done) return prev;
  const since = ev.t - prev.stepT;
  const met = [
    ev.moved >= MOVE_PX,
    since >= AIM_S,
    (ev.nearest != null && ev.nearest <= ENEMY_PX) || since >= ENEMY_S,
    ev.dashed,
  ][prev.stepIndex];
  if (!met) return prev;
  const stepIndex = prev.stepIndex + 1;
  return { stepIndex, stepT: ev.t, done: stepIndex >= 4 };
}

const CSS = `
.co-note{font-family:'Gochi Hand',cursive;color:#F4F1E8;text-shadow:2px 2px 0 #07060F,-1px -1px 0 #07060F;line-height:1.05;transition:opacity .6s}
.co-ring{border:3px solid #F4E04D;border-radius:50%;box-sizing:border-box;transition:opacity .6s}
.co-pulse{animation:co-pulse 1.4s ease-in-out infinite}
@keyframes co-pulse{50%{transform:scale(1.12);opacity:.6}}
.co-skip{pointer-events:auto;background:transparent;border:0;font-family:VT323,monospace;font-size:17px;color:#C9B8FF}`;
let styled = false;
function ensureCss() { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

function el(tag, cls, text, style) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (style) e.style.cssText = style;
  return e;
}
const arrow = (w, h, d, x, y) => {
  const s = el("div", "", null, "transition:opacity .6s");
  s.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="#F4E04D" stroke-width="3" stroke-linecap="round"/></svg>`;
  return [s, { x, y }];
};

export function showCoaching(root, subject, onSkip) {
  ensureCss();
  const scene = createScene(root, { transparent: true, label: "Dr. V's notes" });
  const { place } = scene;
  place(el("div", "", "● REC · DR. V OBSERVING · FIRST RELEASE", "font-family:VT323,monospace;font-size:18px;color:#5BE38A;text-shadow:0 0 6px #5BE38A88"), { x: 14, y: 52 });
  const [s0, s1, s2, s3] = coachSteps(subject);
  // Each step's marks: a note, a ring or arrow, faded together when the step is done.
  const groups = [
    [place(el("div", "co-ring"), { x: 160, y: 418, w: 70, h: 70 }), place(el("div", "co-note", s0.text, "font-size:21px"), { x: 20, y: 340, w: 150, rot: -5 }), place(...arrow(70, 40, "M4 4 C30 6, 44 18, 58 32 M58 32 l-12 -2 M58 32 l-2 -12", 112, 394))],
    [place(el("div", "co-note", s1.text, "font-size:20px"), { x: 226, y: 600, w: 150, rot: 3 }), place(...arrow(40, 34, "M10 30 C14 18, 18 12, 26 4 M26 4 l-10 2 M26 4 l0 10", 300, 566))],
    [place(el("div", "co-note", s2.text, "font-size:19px"), { x: 24, y: 150, w: 200, rot: -3 }), place(...arrow(60, 70, "M6 4 C14 24, 18 36, 22 52 M22 52 l-8 -8 M22 52 l6 -10", 68, 190))],
    [place(el("div", "co-ring co-pulse", null, "border-style:dashed"), { x: 284, y: 722, w: 78, h: 78 }), place(el("div", "co-note", s3.text, "font-size:20px;text-align:right"), { x: 96, y: 724, w: 180, rot: -2 })],
  ];
  const skip = el("button", "co-skip", "notes fade as you do each thing · tap to skip");
  skip.addEventListener("click", () => onSkip?.());
  place(skip, { x: 66, y: 808, w: 318 }); // clear of the playtest DEV button in the bottom-left
  return {
    // hidden: true while the floor card is up, so no note sits on it
    update(state, { hidden = false } = {}) {
      scene.stage.style.visibility = hidden ? "hidden" : "visible";
      groups.forEach((g, i) => { for (const e of g) e.style.opacity = i < state.stepIndex ? "0" : "1"; });
    },
    destroy: () => scene.destroy(),
  };
}
