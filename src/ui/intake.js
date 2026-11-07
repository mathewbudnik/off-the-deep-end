// First-run intake: a canary carbon-copy form in an in-tray; the player signs it with a finger and is admitted.
// Layout: docs/mockups/2026-10-28-lab-screens/boards/Intake.dc.html. Reopened read-only from the lab's "how to?" note.
//   inkLength(strokes) / isSigned(strokes) (pure, tested)
//   showIntake(root, { subject, date, signature?, readOnly? }, { onDone(strokes), onBack }) -> { destroy }
import { createScene } from "./scene.js";
import { INK, PAPER } from "./lab-type.css.js";

export const SIGNED_MIN_INK = 120; // design pixels of ink; length, not point count, so one long scribble signs
export const SIG_W = 252, SIG_H = 92;

export function inkLength(strokes) {
  let n = 0;
  for (const s of strokes) for (let i = 1; i < s.length; i++) n += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  return n;
}
export const isSigned = (strokes) => inkLength(strokes) >= SIGNED_MIN_INK;

export const WAIVER = {
  header: "ABYSSAL RECOVERY CO. · FORM 7 · REV. 31",
  title: "DIVER RELEASE",
  job: "Recover Dr. A. Vey and compound HV-1 from Station 4.",
  ticks: ["I am not infected.", "I will take what the station's dispensary gives me.", "I understand Station 4 has been sealed since March."],
  tickLabel: "TICK EACH",
  payLabel: "PAYMENT",
  pay: "Fee, plus the first dose of HV-1.",
  countLabel: "DIVERS ON THIS FORM TODAY",
  sigLabel: "SIGNATURE OF DIVER",
  footer: "Previous revisions of this form are void. Do not ask about revisions 1 to 30.",
};
// Boxes gate the pad; the button needs a signature too. Read-only shows the signed form, always allowed back.
export function waiverState({ ticks, strokes, readOnly = false }) {
  if (readOnly) return { padEnabled: false, canEnter: true, ticked: ticks.map(() => true) };
  const padEnabled = ticks.every(Boolean);
  return { padEnabled, canEnter: padEnabled && isSigned(strokes), ticked: ticks.slice() };
}
export const countLine = (count) => (count == null || !Number.isFinite(count) ? null : count.toLocaleString("en-US"));

const CSS = `
.in-form{background-color:${PAPER.form};background-image:radial-gradient(#7A6A2010 1px,transparent 1px);background-size:4px 4px;box-shadow:2px 4px 0 #07060F80;
  box-sizing:border-box;padding:22px 18px 16px;font-family:'Special Elite',monospace;color:#1A1626;font-size:12.5px;line-height:1.45}
.in-lbl{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.06em;color:#2A4A9A;text-transform:uppercase}
.in-field{border:1.5px solid #2A4A9A;padding:3px 6px 4px;margin-top:-1.5px}
.in-tick{display:inline-block;width:11px;height:11px;border:1.5px solid #2A4A9A;vertical-align:-1px;margin-right:6px;box-sizing:border-box}
.in-enter{border:0;padding:9px 14px;background:${INK.green};color:${PAPER.form};font-family:'Allerta Stencil',monospace;font-size:14px;letter-spacing:.06em;white-space:nowrap;box-shadow:2px 3px 0 #07060F80}
.in-clear{background:transparent;font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.1em;color:#2A4A9A;padding:2px 4px;border:1px solid #2A4A9A88}
.in-stamp{transition:opacity .2s}`;
let styled = false;
function ensureCss() { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

function el(tag, cls, text, style) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (style) e.style.cssText = style;
  return e;
}
const SVG = "http://www.w3.org/2000/svg";
const pathD = (strokes) => strokes.map((s) => "M" + s.map((p) => p[0] + " " + p[1]).join(" L")).join(" ");

const ARRANGEMENT = [
  "One specimen is released each day.",
  "Every subject faces the same one, with the same gun.",
  "One attempt. About three minutes.",
  "Pick a mutation between tiers.",
  "Some mutations react. We will not say which.",
];

export function showIntake(root, { subject, date, signature = null, readOnly = false }, h = {}) {
  ensureCss();
  const scene = createScene(root, { art: "ui/scenes/intake_desk.png", label: "New subject intake" });
  const form = el("div", "in-form");
  scene.place(form, { x: 30, y: 60, w: 290, h: 744, rot: -0.8 });
  form.append(el("div", "in-lbl", "Station 4 · form 01 · copy 2 of 3"), el("div", "", "NEW SUBJECT INTAKE", "margin-top:4px;font-family:'Allerta Stencil',monospace;font-size:20px;letter-spacing:.02em;white-space:nowrap;color:#2A4A9A"));
  const ids = el("div", "", null, "margin-top:14px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))");
  const f1 = el("div", "in-field"); f1.append(el("div", "in-lbl", "Assigned number"), el("div", "", subject, "margin-top:3px;font-family:'Allerta Stencil',monospace;font-size:26px;line-height:1.1"));
  const f2 = el("div", "in-field", null, "margin-left:-1.5px"); f2.append(el("div", "in-lbl", "Intake date"), el("div", "", date, "font-size:15px;line-height:1.6"));
  ids.append(f1, f2);
  form.appendChild(ids);
  const arr = el("div", "in-field", null, "margin-top:12px;padding:6px 8px 8px");
  arr.appendChild(el("div", "in-lbl", "The arrangement"));
  ARRANGEMENT.forEach((line, i) => { const r = el("div", "", null, i ? "" : "margin-top:4px"); r.append(el("span", "in-tick"), line); arr.appendChild(r); });
  const ops = el("div", "in-field", null, "margin-top:12px;padding:6px 8px 8px");
  ops.append(el("div", "in-lbl", "Operating the subject"), el("div", "", "Drag on the left to swim. The gun fires itself. Tap on the right to dash.", "margin-top:4px"));
  form.append(arr, ops);

  // The signature box: finger strokes become ink.
  const sigWrap = el("div", "", null, "position:absolute;left:18px;right:18px;bottom:74px");
  sigWrap.appendChild(el("div", "in-lbl", "Signature of subject"));
  const pad = el("div", "", null, `position:relative;margin-top:4px;height:96px;border:1.5px solid #2A4A9A;background:#FBF1C4`);
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("width", SIG_W); svg.setAttribute("height", SIG_H); svg.setAttribute("viewBox", `0 0 ${SIG_W} ${SIG_H}`);
  svg.setAttribute("role", "img"); svg.setAttribute("aria-label", readOnly ? "Your signature" : "Signature area. Draw your signature with your finger.");
  svg.style.cssText = `position:absolute;left:0;top:0;touch-action:none;${readOnly ? "" : "cursor:crosshair"}`;
  const ink = document.createElementNS(SVG, "path");
  ink.setAttribute("fill", "none"); ink.setAttribute("stroke", INK.blue); ink.setAttribute("stroke-width", "3"); ink.setAttribute("stroke-linecap", "round"); ink.setAttribute("stroke-linejoin", "round");
  svg.appendChild(ink);
  const hint = el("div", "", null, `position:absolute;left:10px;bottom:8px;display:flex;align-items:center;gap:6px;pointer-events:none;font-family:'Gochi Hand',cursive;font-size:18px;color:${INK.red}`);
  hint.append(el("span", "", "✕", "font-family:'IBM Plex Mono',monospace;font-size:18px"), "sign here");
  pad.append(svg, hint, el("div", "", null, "position:absolute;left:8px;right:8px;bottom:22px;border-bottom:1px dashed #2A4A9A88;pointer-events:none"));
  const row = el("div", "", null, "margin-top:5px;display:flex;justify-content:space-between;align-items:center;gap:12px");
  const clear = el("button", "in-clear", "CLEAR");
  clear.setAttribute("aria-label", "Clear the signature");
  row.append(el("span", "in-lbl", "signing = consent to release", "white-space:nowrap"));
  if (!readOnly) row.appendChild(clear);
  sigWrap.append(pad, row);
  form.appendChild(sigWrap);

  const foot = el("div", "", null, "position:absolute;left:18px;right:18px;bottom:16px;display:flex;align-items:center;justify-content:space-between");
  const enter = el("button", "in-enter", readOnly ? "BACK TO LAB" : "ENTER THE TANK");
  const stamp = el("span", "in-stamp", "ADMITTED", `margin-left:auto;padding:2px 10px;border:3px solid ${INK.green};color:${INK.green};font-family:'Allerta Stencil',monospace;font-size:15px;letter-spacing:.08em;transform:rotate(-8deg)`);
  foot.append(enter, stamp);
  form.appendChild(foot);

  let strokes = signature ? signature.map((s) => s.map((p) => [...p])) : [], drawing = false;
  const refresh = () => {
    ink.setAttribute("d", pathD(strokes));
    hint.style.display = strokes.length ? "none" : "flex";
    const ok = readOnly || isSigned(strokes);
    stamp.style.opacity = ok ? "0.9" : "0.25";
    enter.style.visibility = ok ? "visible" : "hidden";
  };
  if (!readOnly) {
    // Pointer position in signature-box units (the stage is scaled, so divide by the rendered size).
    const pt = (e) => { const r = svg.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * SIG_W), Math.round(((e.clientY - r.top) / r.height) * SIG_H)]; };
    svg.addEventListener("pointerdown", (e) => { drawing = true; svg.setPointerCapture?.(e.pointerId); strokes.push([pt(e)]); refresh(); });
    svg.addEventListener("pointermove", (e) => { if (!drawing) return; strokes[strokes.length - 1].push(pt(e)); refresh(); });
    const end = () => { drawing = false; };
    svg.addEventListener("pointerup", end); svg.addEventListener("pointercancel", end);
    clear.addEventListener("click", () => { strokes = []; refresh(); });
  }
  enter.addEventListener("click", () => (readOnly ? h.onBack?.() : isSigned(strokes) && h.onDone?.(strokes)));
  refresh();

  const flag = el("div", "", "SIGN HERE", "display:flex;align-items:center;padding-left:8px;box-sizing:border-box;font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.08em;color:#FFFFFF;background:#D8263C;clip-path:polygon(0 0,82% 0,100% 50%,82% 100%,0 100%);box-shadow:1px 2px 0 #07060F66;pointer-events:none");
  if (!readOnly) scene.place(flag, { x: 14, y: 642, w: 92, h: 28, rot: -4 });
  const note = el("div", "", null, "box-sizing:border-box;padding:10px 8px;background:#FF9EC7;box-shadow:2px 4px 0 #07060F66;font-family:'Gochi Hand',cursive;font-size:15px;line-height:1.1;color:#3A1028;pointer-events:none");
  note.append("you'll be fine. probably.", el("br"), "— Dr. V");
  scene.place(note, { x: 300, y: 404, w: 82, h: 90, rot: 7 });
  scene.place(el("div", "", null, "pointer-events:none;background:url(assets/ui/scenes/intake_top.png) 0 0/390px 844px no-repeat;image-rendering:pixelated"), { x: 0, y: 0, w: 390, h: 844 });
  return { destroy: () => scene.destroy() };
}
