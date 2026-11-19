// The diver release on a desk. Tick three boxes, then sign with a finger. Since viral loop V1 it is signed after the first dive, on the way
// into the lab (the paperwork catches up with you), so ENTER THE LAB replaces BEGIN DIVE.
// A read-only mode (all ticked, signature shown) exists but nothing opens it today.
// PRINT NAME (playtest 2026-11-19: "a solid way to capture the player's name"): while the board still shows a name the game gave
// (Subject_1234), the form asks for the diver's own, the way Pokemon asks your name before the first step and an arcade asks for your
// initials. It is required to enter (askName), checked as you type, and claimed on ENTER THE LAB through h.onName; a taken name keeps
// you on the form. Provisional.
//   inkLength(strokes) / isSigned(strokes) / waiverState / countLine (pure, tested); WAIVER holds all the copy
//   showIntake(root, { date, count?, signature?, readOnly?, reduced?, askName?, name? }, { onDone(strokes, name), onBack, onTick, onName(name) }) -> { destroy }
//   onName(name) -> Promise<{ ok } | { error }>: "taken", "invalid" and "named" keep the form open with the reason; anything else goes on in.
// The living form (polish P7): it slides out of the tray, a tick pops in with a sound, a pen follows the finger, the SIGN HERE
// flag peels off once the signature counts, and ENTER THE LAB tears the copy away. Read-only and reduced motion skip all of it.
import { createScene } from "./scene.js";
import { INK, PAPER } from "./lab-type.css.js";
import { usernameProblem } from "./claim.js";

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
  job: "Recover Dr. Vey and compound HV-1 from Station 4.",
  ticks: ["I am not infected.", "I will take what the station's dispensary gives me.", "I understand Station 4 has been sealed since March."],
  tickLabel: "TICK EACH",
  payLabel: "PAYMENT",
  pay: "Fee, plus the first dose of HV-1.",
  countLabel: "DIVERS ON THIS FORM TODAY",
  sigLabel: "SIGNATURE OF DIVER",
  nameLabel: "PRINT NAME · SHOWN ON THE DAILY BOARD",
  footer: "Previous revisions of this form are void. Do not ask about revisions 1 to 30.",
};
// Boxes gate the pad; the button needs a signature too. Read-only shows the signed form, always allowed back.
export function waiverState({ ticks, strokes, readOnly = false, askName = false, name = "" }) {
  if (readOnly) return { padEnabled: false, canEnter: true, ticked: ticks.map(() => true) };
  const padEnabled = ticks.every(Boolean);
  return { padEnabled, canEnter: padEnabled && isSigned(strokes) && (!askName || !usernameProblem(name)), ticked: ticks.slice() };
}
// Typed names: spaces become underscores and anything the board can't show is dropped, so what you see is what it stores.
export const printName = (raw) => raw.replace(/\s/g, "_").replace(/[^A-Za-z0-9_]/g, "").slice(0, 16);
export const NAME_ERRORS = Object.freeze({ taken: "That name is taken. Try another.", invalid: "letters, digits and _ only, 3-16", named: "This diver already has a name on file." });
export const countLine = (count) => (count == null || !Number.isFinite(count) ? null : count.toLocaleString("en-US"));

const CSS = `
.in-form{box-sizing:border-box;padding:14px 14px 12px;font-family:'Special Elite',monospace;color:#1A1626;font-size:12.5px;line-height:1.45}
.in-lbl{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.06em;color:#4A2E08;text-transform:uppercase}
.in-panel{margin-top:10px;padding:6px 8px 8px;border:22px solid transparent;border-image:url(assets/ui/parts/intake_panel.png) 30 fill / 22px stretch;image-rendering:pixelated;color:#E8E2CC}
.in-panel .in-lbl{color:#E0A82E}
.in-panel .in-tick{border-color:#E0A82E}
.in-trow{display:flex;align-items:flex-start;gap:8px;width:100%;margin-top:7px;padding:0;border:0;background:transparent;text-align:left;font:inherit;color:inherit}
.in-tick{position:relative;flex:none;width:16px;height:16px;margin-top:1px;border:1.5px solid #4A2E08;box-sizing:border-box}
.in-check{position:absolute;left:3px;top:0;width:5px;height:9px;border:solid ${INK.red};border-width:0 2px 2px 0;transform:rotate(40deg)}
.in-pop{animation:in-pop .16s ease-out both}
@keyframes in-pop{from{transform:rotate(40deg) scale(1.8);opacity:0}}
.in-slide{animation:in-slide .45s cubic-bezier(.2,1.2,.4,1) both}
@keyframes in-slide{from{translate:0 140px;opacity:0}}
.in-peel{animation:in-peel .5s ease-in both}
@keyframes in-peel{to{translate:-20px 140px;rotate:-38deg;opacity:0}}
.in-tear{animation:in-tear .34s ease-in both}
@keyframes in-tear{to{translate:30px 420px;rotate:9deg}}
.in-pen{position:absolute;width:6px;height:64px;pointer-events:none;background:linear-gradient(#2A4A9A 0 78%,#C9C3D6 78% 92%,#1A1626 92%);transform-origin:50% 100%;transform:translate(-3px,-64px) rotate(28deg);box-shadow:2px 3px 0 #07060F55;display:none}
.in-enter{display:block;width:100%;height:84px;border:0;padding:0 0 4px;background:url(assets/ui/parts/dive_bar_up.png) center/276px 84px no-repeat;image-rendering:pixelated;color:#FFE8EC;font-family:'Allerta Stencil',monospace;font-size:19px;letter-spacing:.14em;white-space:nowrap;text-shadow:2px 2px 0 #5A0F1F}
.in-enter:active{background-image:url(assets/ui/parts/dive_bar_down.png);padding-top:4px}
.in-name{box-sizing:border-box;display:block;width:100%;height:30px;margin-top:2px;padding:0 2px;border:0;border-bottom:2px solid #1A1626;border-radius:0;background:transparent;font-family:'Special Elite',monospace;font-size:20px;letter-spacing:.04em;color:${INK.blue};outline:none;user-select:text;-webkit-user-select:text}
.in-name::placeholder{color:#4A2E0866;font-size:15px}
.in-name:focus{border-bottom-color:${INK.blue}}
.in-nerr{min-height:16px;margin-top:2px;font-family:'Gochi Hand',cursive;font-size:15px;color:${INK.red}}
.in-clear{background:transparent;font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.1em;color:#4A2E08;padding:2px 4px;border:1px solid #4A2E0888}`;
// The intake's motion classes; read-only and reduced-motion forms use none of them.
export const INTAKE_MOTION = ["in-slide", "in-pop", "in-peel", "in-tear"];
export const TEAR_MS = 340;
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

export function showIntake(root, { date, count = null, signature = null, readOnly = false, reduced = false, askName = false, name: given = "" }, h = {}) {
  ensureCss();
  const scene = createScene(root, { art: "ui/scenes/intake_desk.png", label: "Diver release" });
  const still = readOnly || reduced, timers = [];
  const form = el("div", still ? "in-form" : "in-form in-slide");
  scene.place(form, { x: 18, y: 54, w: 354, h: 758 }); // the amber clipboard's face (ui/scenes/intake_desk.png, Gemini 2026-11-11)
  // Two set lines, the company then the form number, so no "·" ever starts or ends a line.
  const header = el("div", "in-lbl");
  const [company, ...form7] = WAIVER.header.split(" · ");
  header.append(el("div", "", company, "white-space:nowrap"), el("div", "", form7.join(" · "), "white-space:nowrap"));
  form.append(header, el("div", "", WAIVER.title, "margin-top:4px;font-family:'Allerta Stencil',monospace;font-size:20px;letter-spacing:.02em;white-space:nowrap;color:#1A1626"));
  form.appendChild(el("div", "", WAIVER.job, "margin-top:10px"));

  const ticks = WAIVER.ticks.map(() => false);
  const panel = el("div", "in-panel"); // the release's terms sit in the dark inset panel
  form.appendChild(panel);
  panel.appendChild(el("div", "in-lbl", WAIVER.tickLabel));
  const boxes = WAIVER.ticks.map((line, i) => {
    const b = el("button", "in-trow");
    b.setAttribute("role", "checkbox");
    const box = el("span", "in-tick");
    b.append(box, el("span", "", line));
    if (readOnly) b.disabled = true;
    else b.addEventListener("click", () => { ticks[i] = !ticks[i]; if (ticks[i]) { popped = i; h.onTick?.(); } refresh(); });
    panel.appendChild(b);
    return { b, box };
  });

  form.append(el("div", "in-lbl", WAIVER.payLabel, "margin-top:14px"), el("div", "", WAIVER.pay));
  let name = printName(given ?? ""), busy = false;
  const nameIn = el("input", "in-name"), nerr = el("div", "in-nerr", "");
  if (askName) {
    nameIn.setAttribute("maxlength", "16"); nameIn.setAttribute("autocapitalize", "off"); nameIn.setAttribute("autocomplete", "nickname");
    nameIn.setAttribute("spellcheck", "false"); nameIn.setAttribute("aria-label", "Print your name"); nameIn.setAttribute("placeholder", "your name");
    nameIn.value = name;
    nameIn.addEventListener("input", () => {
      const clean = printName(nameIn.value ?? "");
      if (clean !== nameIn.value) nameIn.value = clean;
      name = clean;
      nerr.textContent = name && usernameProblem(name) ? NAME_ERRORS.invalid : "";
      refresh();
    });
    form.append(el("div", "in-lbl", WAIVER.nameLabel, "margin-top:14px"), nameIn, nerr);
  }
  const shown = countLine(count);
  if (shown !== null) form.append(el("div", "in-lbl", WAIVER.countLabel, "margin-top:14px"), el("div", "", shown, "font-family:'Allerta Stencil',monospace;font-size:20px"));

  // The signature box: finger strokes become ink.
  const sigWrap = el("div", "", null, "position:absolute;left:14px;right:14px;bottom:104px");
  sigWrap.appendChild(el("div", "in-lbl", WAIVER.sigLabel));
  const pad = el("div", "", null, `position:relative;margin-top:4px;height:96px;box-sizing:border-box;border:14px solid transparent;border-image:url(assets/ui/parts/sig_plate.png) 18 fill / 14px stretch;image-rendering:pixelated`); // the steel signature plate
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("width", SIG_W); svg.setAttribute("height", SIG_H); svg.setAttribute("viewBox", `0 0 ${SIG_W} ${SIG_H}`); svg.setAttribute("preserveAspectRatio", "none"); // ink lands under the finger at any box size
  svg.setAttribute("role", "img"); svg.setAttribute("aria-label", readOnly ? "Your signature" : "Signature area. Draw your signature with your finger.");
  svg.style.cssText = `position:absolute;left:-14px;top:-14px;width:calc(100% + 28px);height:calc(100% + 28px);touch-action:none;${readOnly ? "" : "cursor:crosshair"}`;
  const ink = document.createElementNS(SVG, "path");
  ink.setAttribute("fill", "none"); ink.setAttribute("stroke", INK.blue); ink.setAttribute("stroke-width", "3"); ink.setAttribute("stroke-linecap", "round"); ink.setAttribute("stroke-linejoin", "round");
  svg.appendChild(ink);
  const cue = el("div", "", "tick each box first", `position:absolute;left:0;top:-4px;pointer-events:none;font-family:'Gochi Hand',cursive;font-size:18px;color:${INK.red}`);
  const hint = el("div", "", null, `position:absolute;left:84px;bottom:-2px;display:none;align-items:center;gap:6px;pointer-events:none;font-family:'Gochi Hand',cursive;font-size:18px;color:${INK.red}`);
  hint.append(el("span", "", "✕", "font-family:'IBM Plex Mono',monospace;font-size:18px"), "sign here");
  const pen = el("div", "in-pen");
  pad.append(svg, pen, cue, hint);
  const row = el("div", "", null, "margin-top:5px;display:flex;justify-content:flex-end;align-items:center;gap:12px");
  const clear = el("button", "in-clear", "CLEAR");
  clear.setAttribute("aria-label", "Clear the signature");
  if (!readOnly) row.appendChild(clear);
  sigWrap.append(pad, row);
  form.appendChild(sigWrap);

  const foot = el("div", "", null, "position:absolute;left:14px;right:14px;bottom:8px");
  const enter = el("button", "in-enter", readOnly ? "BACK TO LAB" : "ENTER THE LAB");
  foot.append(enter, el("div", "", WAIVER.footer, "margin-top:2px;font-family:'IBM Plex Mono',monospace;font-size:8.5px;line-height:1.3;color:#4A2E08;opacity:.7"));
  form.appendChild(foot);

  let strokes = signature ? signature.map((s) => s.map((p) => [...p])) : [], drawing = false, popped = -1, leaving = false;
  const flag = el("div", "", "SIGN HERE", "display:flex;align-items:center;padding-left:8px;box-sizing:border-box;font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.08em;color:#FFFFFF;background:#D8263C;clip-path:polygon(0 0,82% 0,100% 50%,82% 100%,0 100%);box-shadow:1px 2px 0 #07060F66;pointer-events:none");
  const state = () => waiverState({ ticks, strokes, readOnly, askName, name });
  const refresh = () => {
    const st = state();
    ink.setAttribute("d", pathD(strokes));
    boxes.forEach(({ b, box }, i) => {
      b.setAttribute("aria-checked", String(st.ticked[i]));
      if (!st.ticked[i]) box.replaceChildren();
      else if (!box.firstChild || popped === i) box.replaceChildren(el("span", popped === i && !still ? "in-check in-pop" : "in-check"));
    });
    const locked = !st.padEnabled && !readOnly;
    pad.style.opacity = locked ? ".55" : "1";
    svg.style.cursor = readOnly ? "" : locked ? "default" : "crosshair";
    if (locked) pad.setAttribute("aria-disabled", "true"); else pad.removeAttribute("aria-disabled");
    svg.setAttribute("aria-label", readOnly ? "Your signature" : locked ? "Signature area, locked until every box is ticked." : "Signature area. Draw your signature with your finger.");
    cue.style.display = locked ? "block" : "none";
    hint.style.display = !locked && !readOnly && !strokes.length ? "flex" : "none";
    const signed = isSigned(strokes);
    flag.style.display = st.padEnabled ? "flex" : "none"; // points at the pad only once it takes ink
    if (signed && !still) flag.classList.add("in-peel"); else flag.classList.remove("in-peel");
    if (signed && still) flag.style.display = "none";
    popped = -1;
    enter.style.visibility = st.canEnter ? "visible" : "hidden";
    enter.disabled = busy;
    enter.textContent = readOnly ? "BACK TO LAB" : busy ? "FILING..." : "ENTER THE LAB";
  };
  if (!readOnly) {
    // Pointer position in signature-box units (the stage is scaled, so divide by the rendered size).
    const pt = (e) => { const r = svg.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * SIG_W), Math.round(((e.clientY - r.top) / r.height) * SIG_H)]; };
    const penAt = (p) => { if (still) return; pen.style.display = p ? "block" : "none"; if (p) { pen.style.left = `${(p[0] / SIG_W) * 100}%`; pen.style.top = `${(p[1] / SIG_H) * 100}%`; } };
    svg.addEventListener("pointerdown", (e) => { if (!state().padEnabled) return; drawing = true; svg.setPointerCapture?.(e.pointerId); const p = pt(e); strokes.push([p]); penAt(p); refresh(); });
    svg.addEventListener("pointermove", (e) => { if (!drawing) return; const p = pt(e); strokes[strokes.length - 1].push(p); penAt(p); refresh(); });
    const end = () => { drawing = false; penAt(null); };
    svg.addEventListener("pointerup", end); svg.addEventListener("pointercancel", end);
    clear.addEventListener("click", () => { strokes = []; refresh(); });
  }
  const leave = () => {
    if (still) return h.onDone?.(strokes, askName ? name : null);
    leaving = true; // the copy tears off and drops away, then the lab's shutter takes over
    form.classList.add("in-tear");
    timers.push(setTimeout(() => h.onDone?.(strokes, askName ? name : null), TEAR_MS));
  };
  enter.addEventListener("click", async () => {
    if (readOnly) return h.onBack?.();
    if (!state().canEnter || leaving || busy) return;
    if (!askName || !h.onName) return leave();
    busy = true; nerr.textContent = ""; refresh();
    let r;
    try { r = await h.onName(name); } catch { r = { error: "failed" }; }
    busy = false;
    const why = NAME_ERRORS[r?.error];
    if (why) { nerr.textContent = why; refresh(); return; } // the board said no: stay and fix it
    refresh();
    leave(); // saved, or the board is out of reach: main.js keeps the name and files it later
  });
  refresh();
  if (!readOnly) scene.place(flag, { x: 14, y: 642, w: 92, h: 28, rot: -4 });

  return { destroy: () => { timers.forEach(clearTimeout); scene.destroy(); } };
}
