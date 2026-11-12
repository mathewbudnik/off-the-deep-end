// Home: the lab room. Before today's dive the diver waits in a lit tank (DIVE releases it); after it the tank is drained,
// a countdown runs and the specimen file sits in the console slot. Layout: docs/mockups/2026-10-28-lab-screens/boards/HomeLab*.dc.html.
//   homeModel({ todayKey, history, profile, result?, anomaly?, spent?, now }) -> model (pure, tested)
//   showHome(root, model, handlers) -> { destroy }
import { BOSS_LAYERS, bossForDay } from "../bosses.js";
import { diveNumber } from "../daily.js";
import { msUntilNextDay, nextKey, streak } from "../journey.js";
import { boardDayKey } from "../clock.js";
import { bindTransmit } from "./transmit.js";
import { getSheet } from "../render/assets.js";
import { heroPortrait } from "../render/hero.js";
import { createScene } from "./scene.js";
import { CRT, INK, PAPER } from "./lab-type.css.js";
import { formatTime } from "./lab.js";
import { labDepth } from "../depth.js";
import { maintenancePanel } from "./settings.js";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
export const ROMAN = ["I", "II", "III", "IV", "V"];

const pad2 = (n) => String(n).padStart(2, "0");
export function countdownLabel(ms) {
  const mins = Math.max(0, Math.ceil(ms / 60000));
  return `${pad2(Math.floor(mins / 60))}:${pad2(mins % 60)}`;
}

// True once the Eastern board day differs from the one the lab was drawn for. A key comparison, so a tick that
// lands seconds (or hours, on a sleeping phone) after midnight still sees it.
export const dayRolledOver = (todayKey, now) => boardDayKey(now) !== todayKey;

export function outcomeLine(result) {
  if (!result) return "ABANDONED";
  return `${result.cleared ? "NEUTRALISED" : "TERMINATED"} · LAB DEPTH ${labDepth(result)}`;
}

export function homeModel({ todayKey, history, profile, result = null, anomaly = null, spent = false, now, title = null }) {
  const after = history.some((r) => r.key === todayKey) || spent;
  const days = streak(history, todayKey);
  const tomorrow = BOSS_LAYERS[bossForDay(nextKey(todayKey))][0];
  const [, m, d] = todayKey.split("-");
  const dive = diveNumber(todayKey);
  const firstDive = !after && history.length === 0; // no ranked dive yet: practice is open, and says it doesn't count
  return {
    after, practiceOpen: after || firstDive, practiceNote: firstDive ? "doesn't count" : null, subject: profile.subject, title, streakDays: days, tally: days, dive,
    dateLabel: `${d} ${MONTHS[Number(m) - 1]}`,
    outcomeLine: after ? outcomeLine(result) : null,
    countdown: countdownLabel(msUntilNextDay(now)),
    file: after && result ? { dive: result.dive ?? dive, stamp: anomaly ? anomaly.name.toUpperCase() : "FILED", cls: anomaly ? ROMAN[anomaly.cls - 1] : null, oneIn: anomaly?.oneIn ?? null, fact: anomaly?.rareFact ?? null } : null,
    teaser: "tmrw: " + String(tomorrow).toLowerCase(),
  };
}

const CSS = `
.hm-bubble{position:absolute;border:2px solid #9FF5DCAA;border-radius:50%;animation:hm-rise linear infinite}
@keyframes hm-rise{0%{transform:translateY(0);opacity:0}10%{opacity:.9}100%{transform:translateY(-200px);opacity:0}}
.hm-cursor{display:inline-block;width:9px;height:15px;background:${CRT};vertical-align:-2px;animation:hm-blink 1s steps(1) infinite}
@keyframes hm-blink{50%{opacity:0}}
.hm-dive{border:0;padding:0;background:url(assets/ui/home/dive_button.png) 0 0/180px 93px no-repeat;image-rendering:pixelated;
  color:#FFE8EC;font-size:18px;letter-spacing:.06em;text-shadow:1px 2px 0 #5A0F1F;display:flex;align-items:center;justify-content:center}
.hm-dive:active{background-position:-90px 0;padding-top:6px}
.hm-onplate{background:transparent!important;border-color:transparent!important;box-shadow:none!important}
.hm-paper{background:${PAPER.report};color:#2A2340;text-align:left;border:0;box-shadow:0 6px 0 #07060F55;font-size:11px;line-height:1.3;padding:9px 8px 0;box-sizing:border-box;
  clip-path:polygon(0 0,100% 0,100% 92%,94% 100%,86% 93%,77% 100%,68% 94%,58% 100%,49% 93%,39% 100%,30% 94%,20% 100%,11% 93%,0 99%)}
.hm-paper span{display:block}
.hm-print{animation:hm-print .6s steps(12) both}
@keyframes hm-print{from{clip-path:inset(100% 0 0 0);transform:translateY(40px) rotate(1.2deg)}to{transform:translateY(0) rotate(1.2deg)}}
.hm-tx{position:relative;background:transparent;color:${CRT};border:1px solid ${CRT};font-size:18px;line-height:17px;padding:0 3px}
.hm-tx::after{content:"";position:absolute;inset:-14px -8px}
.hm-tx:active{background:${CRT};color:#06140F}
.hm-crt{text-shadow:0 0 6px #5BE38A99}
.hm-nixie{text-shadow:0 0 6px #FF8A1A,0 0 14px #FF8A1A88}
.hm-idle{animation:hm-breathe 2.6s ease-in-out infinite}
@keyframes hm-breathe{0%,100%{translate:0 0;scale:1 1}50%{translate:0 -3px;scale:1 1.015}}
.hm-diver{transition:transform .18s}
.hm-flinch{animation:hm-flinch .32s ease-out}
@keyframes hm-flinch{0%{translate:0 0}20%{translate:-4px 2px}45%{translate:3px -1px}70%{translate:-2px 1px}100%{translate:0 0}}
.hm-pop{position:absolute;border:2px solid #9FF5DCCC;border-radius:50%;pointer-events:none;animation:hm-pop .9s ease-out both}
@keyframes hm-pop{from{transform:translate(0,0) scale(.6);opacity:1}to{transform:translate(var(--dx),-90px) scale(1.1);opacity:0}}
.hm-flicker{position:absolute;inset:0;pointer-events:none;background:#07060F;opacity:0;animation:hm-flicker 9s steps(1) infinite}
@keyframes hm-flicker{0%,61%,63%,64.5%,100%{opacity:0}61.5%{opacity:.22}63.5%{opacity:.12}}
.hm-glow{animation:hm-glow 3.4s ease-in-out infinite}
@keyframes hm-glow{50%{text-shadow:0 0 10px #5BE38ACC,0 0 18px #5BE38A55}}
.hm-settle{animation:hm-settle .7s cubic-bezier(.2,1.5,.4,1) both}
@keyframes hm-settle{from{translate:0 -60px;opacity:0}60%{opacity:1}}
.hm-issued{position:absolute;pointer-events:none;background:linear-gradient(180deg,transparent,#7CF5D088 45%,#F4F1E8CC 50%,#7CF5D088 55%,transparent);animation:hm-sweep 1.1s ease-in-out both}
@keyframes hm-sweep{from{background-position:0 -340px}to{background-position:0 340px}}
.hm-issued-tag{animation:hm-tag 1.6s ease-out both}
@keyframes hm-tag{0%{opacity:0}15%,75%{opacity:1}100%{opacity:0}}`;
// The home's animation classes (polish P6); a reduced-motion home uses none of them.
export const HOME_MOTION = ["hm-idle", "hm-flicker", "hm-glow", "hm-settle", "hm-issued", "hm-bubble"];
let styled = false;
function ensureCss() { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

function el(tag, cls, text, style) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (style) e.style.cssText = style;
  return e;
}
function hit(label, fn, { disabled = false } = {}) {
  const b = el("button", "lab-hit");
  b.setAttribute("aria-label", label);
  if (disabled) b.disabled = true; else b.addEventListener("click", fn);
  return b;
}

// Tally marks scratched on the tank glass: one bar per day, every fifth a diagonal through the four before it. At most two bundles fit beside the day count.
function tally(n) {
  const box = el("div", "", null, "display:flex;gap:7px;align-items:flex-start");
  n = Math.min(n, 10);
  for (let g = 0; g < Math.ceil(n / 5); g++) {
    const grp = el("div", "", null, "position:relative;display:flex;gap:4px;height:18px");
    const inGroup = Math.min(5, n - g * 5);
    for (let i = 0; i < Math.min(4, inGroup); i++) grp.appendChild(el("div", "", null, "width:3px;height:18px;background:#F4F1E8;opacity:.75"));
    if (inGroup === 5) grp.appendChild(el("div", "", null, "position:absolute;left:-3px;top:8px;width:26px;height:3px;background:#F4F1E8;opacity:.8;transform:rotate(-28deg)"));
    box.appendChild(grp);
  }
  return box;
}

function diver(weapon, still) {
  const d = el("div", still ? "hm-diver" : "hm-diver hm-idle", null, "image-rendering:pixelated;background-repeat:no-repeat;filter:drop-shadow(0 0 10px #7CF5D066)");
  d.setAttribute("role", "img");
  d.setAttribute("aria-label", "The diver inside the containment tank");
  const art = heroPortrait(weapon); // the diver as drawn in the fight, holding today's gun
  if (art) { Object.assign(d.style, { backgroundImage: `url(${art})`, backgroundSize: "contain", backgroundPosition: "center bottom" }); return d; }
  const sh = getSheet(`hero/hero_menu_pose_${weapon}`) ?? getSheet(`hero/hero_s0_stand_${weapon}`) ?? getSheet("hero/hero_s0_stand");
  if (sh?.img?.src) Object.assign(d.style, { backgroundImage: `url(${sh.img.src})`, backgroundSize: `${(sh.img.width / sh.frameW) * 104}px 104px` });
  return d;
}

// buildLine(build) -> "BUILD 1849e98 · 10 NOV 21:42" for { hash, time } from the local server's /__build, else null.
export function buildLine(build) {
  if (!build?.hash) return null;
  const t = build.time ? new Date(build.time) : null;
  const when = t && !Number.isNaN(t.getTime()) ? ` · ${t.getDate()} ${MONTHS[t.getMonth()].toUpperCase()} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}` : "";
  return `BUILD ${build.hash}${when}`;
}

// handlers: { reduced (no motion), firstShow (the title settles in), suitIssued (the tank sweeps and says so), onGlass (a tap on the tank glass: sound and buzz), build, onSettings, onCareer, weapon, todayKey, onDive, onNotebook, onStats, onPractice, onHowTo, onTransmit, onOpenFile, onDayRollover, printFile, onBoard? }
export function showHome(root, model, h = {}) {
  ensureCss();
  const m = model;
  const scene = createScene(root, { art: m.after ? "ui/scenes/lab_after.png" : "ui/scenes/lab_scene.png", label: "The lab" });
  const { place } = scene;
  const stencil = "font-family:'Allerta Stencil',monospace", type = "font-family:'Special Elite',monospace", crt = "font-family:VT323,monospace", hand = "font-family:'Gochi Hand',cursive";

  const still = !!h.reduced;
  if (!still) place(el("div", "hm-flicker"), { x: 0, y: 0, w: 390, h: 844 }); // the strip light catching now and then (Hades' House: the room is never still)
  place(el("div", h.firstShow && !still ? "hm-settle" : "", "DAILY LAB", `${stencil};text-align:center;font-size:50px;line-height:1;letter-spacing:.06em;color:#F4F1E8;opacity:.88;text-shadow:2px 3px 0 #07060F`), { x: 0, y: 92, w: 390, rot: -1.5 });
  place(el("div", "", "Station 4 · deep containment · one dive a day", `${type};text-align:center;font-size:13px;color:#C9B8FF;opacity:.8`), { x: 0, y: 150, w: 390 }); // below the tilted title

  if (buildLine(h.build)) place(el("div", "hm-build", buildLine(h.build), `${crt};font-size:13px;line-height:1;color:#C9B8FF;opacity:.7`), { x: 6, y: h.onBoard ? 84 : 8 }); // which build this is (playtest); under the BOARD plate when there is one
  place(tally(m.tally), { x: 168, y: 214 });
  place(el("div", "", m.streakDays === 1 ? "1 day" : `${m.streakDays} days`, `${crt};text-align:center;font-size:20px;line-height:22px;color:#F4F1E8;opacity:.9`), { x: 244, y: 219, w: 68 });
  place(el("div", "", m.after ? `${m.subject} · FILED` : `DIVER ${m.subject}`, `${crt};text-align:center;font-size:17px;line-height:16px;color:#7CF5D0`), { x: 140, y: 540, w: 112 });
  if (m.title) place(el("div", "hm-title", m.title, `${stencil};text-align:center;font-size:11px;letter-spacing:.1em;color:#F4F1E8;opacity:.8`), { x: 138, y: 572, w: 114 }); // the worn title (career)
  if (h.onCareer) place(hit("Personnel file: clearance, title and suit", h.onCareer), { x: 136, y: 536, w: 120, h: 56 });

  place(hit("Lab notebook", h.onNotebook), { x: 0, y: 296, w: 70, h: 110 });
  place(el("div", "", "notebook", `${type};padding:${m.after ? 0 : 2}px 8px;background:${m.after ? "transparent" : "#F4F1E8E6"};color:#07060F;font-size:13px`), m.after ? { x: 4, y: 412 } : { x: 6, y: 410, rot: -4 }); // after the dive the plate's own paper strip is the tag

  // After the dive the monitor is the daily board's door when the board is on (polish P3); the records stay a tap away on the board page.
  const monitorBoard = m.after && h.onBoard;
  place(hit(monitorBoard ? "Daily board: today's divers" : m.after ? "Stats: how today's divers did" : "Stats", monitorBoard ? h.onBoard : h.onStats), { x: 312, y: 298, w: 78, h: 82 });
  if (monitorBoard && h.boardTop) {
    const crtTop = place(el("div", "hm-crt hm-top", null, `${crt};font-size:13px;line-height:13px;color:${CRT};background:#06140FEE;padding:3px 4px;box-sizing:border-box;pointer-events:none;overflow:hidden;white-space:nowrap;display:none`), { x: 322, y: 309, w: 62, h: 52 });
    Promise.resolve(h.boardTop).then((rows) => {
      if (!rows?.length || !crtTop.isConnected) return;
      crtTop.replaceChildren(...rows.slice(0, 3).map((r) => el("div", "", topRow(r))));
      crtTop.style.display = "";
    }).catch(() => {});
  }
  place(el("div", "", m.after ? "TODAY'S DIVERS" : "STATS", `${stencil};text-align:center;font-size:${m.after ? 10 : 14}px;letter-spacing:.06em;color:#F4F1E8;opacity:.8`), { x: 306, y: 280, w: 84 });
  if (m.after) place(el("div", "", "▲YOU", `${crt};font-size:15px;line-height:14px;color:#7CF5D0`), { x: 330, y: 362 });

  place(hit(m.practiceOpen ? "Practice tank" : "Practice tank, opens after today's dive", h.onPractice, { disabled: !m.practiceOpen }), { x: 330, y: 440, w: 60, h: 160 });
  place(el("div", "", "PRACTICE", `${stencil};text-align:center;font-size:12px;letter-spacing:.06em;color:#F4E04D;opacity:${m.practiceOpen ? 0.85 : 0.5}`), { x: 312, y: 420, w: 78 });
  if (!m.after) place(el("div", "", m.practiceNote ?? "after today's dive", `${hand};text-align:center;font-size:12px;line-height:12px;color:#F4E04D;opacity:.7`), { x: 314, y: 436, w: 74 });

  if (h.onSettings) place(onPlate(maintenancePanel(h.onSettings)), { x: 336, y: 22, w: 54, h: 56 }); // the wall panel: settings (polish P2)
  if (h.onBoard) place(onPlate(boardPlate(h.onBoard)), { x: 0, y: 22, w: 54, h: 56 }); // the daily board's door, the twin of the SETTINGS panel (polish P3)

  // Both states watch the calendar: after the dive the countdown runs; before it, DIVE must never start yesterday's dive.
  let clock = null, rolled = false;
  const check = () => {
    if (clock) clock.textContent = countdownLabel(msUntilNextDay(new Date()));
    if (!rolled && h.todayKey && dayRolledOver(h.todayKey, new Date())) { rolled = true; h.onDayRollover?.(); }
  };
  const timer = setInterval(check, 30000);
  const onWake = () => { if (globalThis.document?.visibilityState !== "hidden") check(); };
  globalThis.document?.addEventListener?.("visibilitychange", onWake);
  globalThis.window?.addEventListener?.("focus", onWake);
  if (!m.after) {
    for (let i = 0; i < 6; i++) {
      const r = 5 + ((i * 3) % 6);
      if (!still) place(el("div", "hm-bubble", null, `width:${r}px;height:${r}px;animation-duration:${3 + (i % 3)}s;animation-delay:-${(i * 0.7).toFixed(1)}s`), { x: 150 + ((i * 17) % 90), y: 516 });
    }
    const d = place(diver(h.weapon ?? "pistol", still), { x: 149, y: 424, w: 104, h: 104 });
    // Tapping the glass: the diver looks toward the tap and flinches; bubbles burst from the tap (Hades' House: stations react).
    d.addEventListener("animationend", (ev) => { if (ev.animationName === "hm-flinch") d.classList.remove("hm-flinch"); }); // back to breathing
    const glass = el("button", "lab-hit hm-glass");
    glass.setAttribute("aria-label", "Tap the tank glass");
    glass.addEventListener("click", (e) => {
      const rect = glass.getBoundingClientRect?.(), w = rect?.width || GLASS.w;
      const fx = rect && e.clientX != null ? (e.clientX - rect.left) / w : 0.5, fy = rect && e.clientY != null ? (e.clientY - rect.top) / (rect.height || GLASS.h) : 0.6;
      d.style.transform = fx < 0.5 ? "scaleX(-1)" : ""; // the menu pose faces right
      h.onGlass?.();
      if (still) return;
      d.classList.remove("hm-flinch"); void d.offsetWidth; d.classList.add("hm-flinch");
      for (let i = 0; i < 5; i++) {
        const r = 4 + i * 2;
        place(el("div", "hm-pop", null, `width:${r}px;height:${r}px;--dx:${(i - 2) * 9}px;animation-delay:${(i * 0.05).toFixed(2)}s`), { x: GLASS.x + fx * GLASS.w - r / 2, y: GLASS.y + fy * GLASS.h }).addEventListener?.("animationend", (ev) => ev.target.remove());
      }
    });
    place(glass, GLASS);
    if (h.suitIssued) { // the suit changed since home was last seen: a light sweeps the tank and the plate says so
      place(el("div", still ? "" : "hm-issued", null), { x: 116, y: 250, w: 170, h: 290 });
      place(el("div", still ? "" : "hm-issued-tag", "SUIT ISSUED", `${stencil};text-align:center;font-size:13px;letter-spacing:.1em;color:#7CF5D0;text-shadow:0 0 8px #7CF5D0`), { x: 116, y: 400, w: 170 });
    }
    const con = el("div", still ? "hm-crt" : "hm-crt hm-glow", null, `${crt};font-size:18px;line-height:18px;color:${CRT}`);
    con.append(`> DIVE ${pad3(m.dive)} · ${m.dateLabel}`, el("br"), "> SPECIMEN: CONTAINED", el("br"), "> ATTEMPTS LEFT: 1 ", el("span", "hm-cursor"), el("br"), JOB_LINE);
    place(con, { x: 12, y: 724, w: 180 });
    place(el("div", "", "TODAY'S DIVE", `${stencil};text-align:center;font-size:13px;letter-spacing:.1em;color:#F4E04D`), { x: 262, y: 690, w: 128 });
    const dive = el("button", "hm-dive", "DIVE", stencil);
    dive.setAttribute("aria-label", "Begin today's dive");
    dive.addEventListener("click", () => h.onDive?.());
    place(dive, { x: 282, y: 720, w: 90, h: 90 });
    place(hit("How to play", h.onHowTo), { x: 208, y: 806, w: 70, h: 38 }); // the plate's sticky note says "how to"
  } else {
    place(el("div", "", "NEXT DIVE", `${stencil};text-align:center;font-size:11px;letter-spacing:.1em;color:#F4F1E8;opacity:.75`), { x: 2, y: 228, w: 78 });
    clock = place(el("div", "hm-nixie", m.countdown, `${crt};text-align:center;font-size:30px;line-height:30px;letter-spacing:.04em;color:#FFB36B`), { x: 2, y: 244, w: 78 });
    place(el("div", "", "VACANT", `${type};padding:3px 10px;background:#F4F1E8D9;color:#07060F;font-size:15px;letter-spacing:.1em`), { x: 160, y: 380, rot: 3 });
    const con = el("div", "hm-crt", null, `${crt};font-size:18px;line-height:18px;color:${CRT}`);
    const tx = el("button", "hm-tx", "TRANSMIT FILE", crt);
    tx.setAttribute("aria-label", "Transmit today's file (share)");
    if (h.onTransmit) bindTransmit(tx, h.onTransmit);
    con.append(`> DIVE ${pad3(m.file?.dive ?? m.dive)} FILED`, el("br"), `> ${m.outcomeLine}`, el("br"), "> ");
    if (m.file) con.appendChild(tx);
    con.append(el("br"), JOB_LINE);
    place(con, { x: 12, y: 724, w: 180 });
    if (m.file) {
      const f = m.file;
      const paper = el("button", "hm-paper" + (h.printFile ? " hm-print" : ""), null, type);
      paper.setAttribute("aria-label", "Open today's specimen file");
      paper.addEventListener("click", () => h.onOpenFile?.());
      paper.append(el("span", "", `SPECIMEN FILE ${pad3(f.dive)}`, "font-size:11px;white-space:nowrap"), el("span", "", `Diver ${m.subject}`, "margin-top:2px;color:#6B6480"));
      paper.append(el("span", "", f.stamp, `width:fit-content;margin:8px 0 6px;padding:1px 6px;border:2px solid ${f.cls ? INK.purple : INK.red};color:${f.cls ? INK.purple : INK.red};${stencil};font-size:14px;letter-spacing:.06em;transform:rotate(-5deg)`));
      if (f.cls) paper.append(el("span", "", `Anomaly class ${f.cls}`), el("span", "", `1 in ${f.oneIn} divers`));
      paper.append(el("span", "", f.fact ?? m.outcomeLine, "margin-top:4px;color:#6B6480"));
      place(paper, { x: 262, y: 660, w: 120, h: 176, rot: h.printFile ? 0 : 1.2 });
    }
    place(el("div", "", m.teaser, `${hand};font-size:12px;line-height:12px;color:#F4E04D;opacity:.75`), { x: 200, y: 690, w: 58, rot: 4 }); // clear of the specimen paper (x 262 on) and the plate's sticky
  }
  return { destroy() { clearInterval(timer); globalThis.document?.removeEventListener?.("visibilitychange", onWake); globalThis.window?.removeEventListener?.("focus", onWake); scene.destroy(); } };
}

const JOB_LINE = "> JOB: BRING BACK DR. VEY";
// The tank's glass on the plate (ui/scenes/lab_scene.png, Gemini 2026-11-11): taps, pops and the suit sweep use it.
const GLASS = { x: 112, y: 256, w: 178, h: 280 };
// A wall panel (settings, board) over the plate's own painted box: its label only, the box is the art.
const onPlate = (b) => { b.className += " hm-onplate"; return b; };
const pad3 = (n) => String(n ?? 0).padStart(3, "0");

// A board row on the monitor's 78 px screen: "1 Ace 6/6".
export const topRow = (r) => `${r.position} ${String(r.username).slice(0, 7)} ${r.tier > 6 ? "6+" + (r.tier - 6) : r.tier + "/6"}`;

const boardPlate = (onBoard) => maintenancePanel(onBoard, "BOARD", "Daily board");
