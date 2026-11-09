// The station's one-page report after the intro dive, on the waiver's paper and desk. Then TAKE TODAY'S DIVE goes home.
//   introReportModel({ subject, dive, reachedDeck, picks, skipped }) -> { header, diver, lines, stamp, open, bridge: { label, lines }, issued, button } (pure, tested)
//   showIntroReport(root, model, { onDive }) -> { destroy }
import { createScene } from "./scene.js";
import { INK, PAPER } from "./lab-type.css.js";

export const REPORT = {
  header: "STATION 4 · INTAKE LOG",
  signal: "Signal: lost",
  stamp: "RECEIVED",
  issued: "FORM 7 · REV. 32 ISSUED",
  open: "You didn't make it back. The job is still open.",
  skipped: "Dive skipped. The job is still open.",
  bridgeLabel: "TODAY'S DIVE",
  bridge: [
    "Get down six decks, kill the strain and bring Dr. Vey back.",
    "You get one dive a day. Everyone gets the same one.",
    "How deep you get is your score.",
  ],
  button: "TAKE TODAY'S DIVE",
};

export function introReportModel({ subject, dive, reachedDeck, picks, skipped = false }) {
  return {
    header: REPORT.header,
    diver: "DIVER " + subject + " · ENTRY " + String(dive).padStart(3, "0"),
    lines: ["Reached: deck " + reachedDeck, REPORT.signal, "Items taken: " + picks],
    stamp: REPORT.stamp,
    open: skipped ? REPORT.skipped : REPORT.open,
    bridge: { label: REPORT.bridgeLabel, lines: REPORT.bridge },
    issued: REPORT.issued,
    button: REPORT.button,
  };
}

const CSS = `
.ir-form{background-color:${PAPER.report};background-image:radial-gradient(#7A6A2010 1px,transparent 1px);background-size:4px 4px;box-shadow:2px 4px 0 #07060F80;
  box-sizing:border-box;padding:22px 18px 16px;font-family:'Special Elite',monospace;color:#1A1626;font-size:15px;line-height:1.45}
.ir-lbl{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.06em;color:#2A4A9A;text-transform:uppercase}
.ir-stamp{position:absolute;left:50%;top:330px;transform:translateX(-50%) rotate(-8deg);border:3px solid ${INK.red};color:${INK.red};padding:4px 12px;
  font-family:'Allerta Stencil',monospace;font-size:26px;letter-spacing:.08em;white-space:nowrap;opacity:.9}
.ir-go{border:0;padding:9px 14px;background:${INK.green};color:${PAPER.report};font-family:'Allerta Stencil',monospace;font-size:14px;letter-spacing:.06em;white-space:nowrap;box-shadow:2px 3px 0 #07060F80}`;
let styled = false;
function ensureCss() { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

function el(tag, cls, text, style) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (style) e.style.cssText = style;
  return e;
}

export function showIntroReport(root, model, h = {}) {
  ensureCss();
  const scene = createScene(root, { art: "ui/scenes/intake_desk.png", label: model.header });
  const form = el("div", "ir-form");
  scene.place(form, { x: 30, y: 60, w: 290, h: 744, rot: -0.8 });
  form.append(
    el("div", "ir-lbl", model.header, "white-space:nowrap"),
    el("div", "", model.diver, "margin-top:10px;font-family:'Allerta Stencil',monospace;font-size:20px;letter-spacing:.02em;white-space:nowrap;color:#2A4A9A"),
  );
  const list = el("div", "", null, "margin-top:34px;display:flex;flex-direction:column;gap:22px");
  for (const line of model.lines) list.appendChild(el("div", "", line));
  form.appendChild(list);
  form.appendChild(el("div", "ir-stamp", model.stamp));
  form.appendChild(el("div", "", model.open, "position:absolute;left:18px;right:18px;top:392px"));
  const bridge = el("div", "", null, "position:absolute;left:18px;right:18px;top:480px;display:flex;flex-direction:column;gap:8px");
  bridge.appendChild(el("div", "ir-lbl", model.bridge.label));
  for (const line of model.bridge.lines) bridge.appendChild(el("div", "", line));
  form.appendChild(bridge);
  form.appendChild(el("div", "ir-lbl", model.issued, "position:absolute;left:18px;right:18px;bottom:64px;white-space:nowrap"));
  const foot = el("div", "", null, "position:absolute;left:18px;right:18px;bottom:16px");
  const go = el("button", "ir-go", model.button);
  go.addEventListener("click", () => h.onDive?.());
  foot.appendChild(go);
  form.appendChild(foot);

  scene.place(el("div", "", null, "pointer-events:none;background:url(assets/ui/scenes/intake_top.png) 0 0/390px 844px no-repeat;image-rendering:pixelated"), { x: 0, y: 0, w: 390, h: 844 });
  return { destroy: () => scene.destroy() };
}
