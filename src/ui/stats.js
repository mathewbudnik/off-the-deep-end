// Stats terminal: the lab's records on a green-phosphor CRT (docs/mockups/2026-10-28-lab-screens/boards/Stats.dc.html).
// Bars and day squares are drawn boxes, never block glyphs (VT323 has none).
//   statsModel(history, todayKey, subject) -> model (pure, tested)
//   showStats(root, model, { onNotebook, onShare, onLab }) -> { destroy }
import { BOSS_LAYERS, bossForDay } from "../bosses.js";
import { FINAL_TIER } from "../waves.js";
import { depthCounts, last28, specimenRecord, streak, totals } from "../journey.js";
import { formatTime } from "./lab.js";
import { createScene } from "./scene.js";
import { CRT } from "./lab-type.css.js";
import { ROMAN } from "./home.js";
import { depthOf } from "../depth.js";
import { bindTransmit } from "./transmit.js";

// Rows in lab depth, the score every other screen says (depth.js): where each dive ended, "6/6" lost at the boss, DOWN the specimen.
const DEPTH = [["f1", depthOf(1)], ["f2", depthOf(2)], ["f3", depthOf(3)], ["f4", depthOf(4)], ["f5", depthOf(5)], ["boss", depthOf(FINAL_TIER)], ["clear", "DOWN"]];
const STRAIN_LABEL = {
  sentinel: "SENTINEL",
  hive_mother: "HIVE MOTHER",
  prism_core: "PRISM CORE",
  dread_maw: "DREAD MAW",
  pyroclast: "PYROCLAST",
  vector: "VECTOR",
  rime_stalker: "RIME STALKER",
};
const bucket = (r) => (r.cleared ? "clear" : (r.tierReached ?? 1) >= FINAL_TIER ? "boss" : "f" + Math.max(1, r.tierReached ?? 1));

function highlights(history) {
  const filed = history.filter((r) => r.anomaly);
  const peak = filed.reduce((a, r) => (!a || r.anomaly.cls > a.anomaly.cls ? r : a), null);
  const guns = new Map();
  for (const r of history) {
    if (!r.weapon) continue;
    const g = guns.get(r.weapon) ?? { down: 0, met: 0 };
    g.met++; if (r.cleared) g.down++;
    guns.set(r.weapon, g);
  }
  const best = [...guns].sort((a, b) => b[1].down - a[1].down || b[1].met - a[1].met)[0];
  const finds = filed.map((r) => /^Found (.+) \(([\d.]+)%\)\.$/.exec(r.anomaly.rareFact ?? "")).filter(Boolean);
  const rarest = finds.sort((a, b) => Number(a[2]) - Number(b[2]))[0];
  return {
    peakAnomaly: peak ? `CLASS ${ROMAN[peak.anomaly.cls - 1]} · DIVE ${String(peak.dive ?? 0).padStart(3, "0")}` : "--",
    bestGun: best ? `${best[0].toUpperCase()} · ${best[1].down} OF ${best[1].met} DOWN` : "--",
    rarestFind: rarest ? `${rarest[1]} · ${rarest[2]}%` : "--",
  };
}

// career: storage.getCareer() (optional): the Clearance line under the header.
export function statsModel(history, todayKey, subject, career = null) {
  const t = totals(history), depth = depthCounts(history), rec = specimenRecord(history);
  const today = history.find((r) => r.key === todayKey);
  const deepest = Math.max(0, ...history.map((r) => r.endlessTier ?? (r.cleared ? FINAL_TIER : Math.min(r.tierReached ?? 1, FINAL_TIER))));
  return {
    header: `DIVER ${subject} · ${t.dives} DIVE${t.dives === 1 ? "" : "S"} ON FILE`,
    clearance: career ? `CLEARANCE ${career.level} · ${career.title}` : null,
    deepest: deepest ? depthOf(deepest) : "--",
    big: { dives: String(t.dives), clearedPct: `${t.clearedPct}%`, streak: String(streak(history, todayKey)), best: t.best == null ? "--" : formatTime(t.best) },
    depth: DEPTH.map(([k, label]) => ({ label, count: depth[k], today: !!today && bucket(today) === k })),
    days: last28(history, todayKey),
    specimens: Object.keys(BOSS_LAYERS).map((id) => ({ name: STRAIN_LABEL[id], down: rec[id].down, met: rec[id].met, today: bossForDay(todayKey) === id })),
    highlights: highlights(history),
  };
}

const CSS = `
.st-glass{background:radial-gradient(ellipse at 50% 45%,#0B2A1C 0%,#06140F 70%,#030A07 100%);border-radius:12px;overflow:hidden}
.st-ph{font-family:VT323,monospace;font-size:16px;line-height:17px;color:${CRT};text-shadow:0 0 5px #5BE38A88;padding:10px 10px 8px 12px;position:absolute;inset:0 0 40px 0;overflow-y:auto;scrollbar-width:none;animation:st-flicker 4s steps(2) infinite}
@keyframes st-flicker{0%,100%{opacity:1}50%{opacity:.97}}
.st-scan{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(180deg,#00000000 0 2px,#00000038 2px 3px)}
.st-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,#00000000 60%,#000000A0 100%)}
.st-rule{margin:6px 0;border-top:1px dashed #2F8F57}
.st-row{display:flex;justify-content:space-between;gap:8px}
.st-hi{color:#B6FFD0}
.st-cmd{position:relative;background:transparent;border:0;color:#B6FFD0;font:inherit;padding:2px 4px}
.st-cmd::after{content:"";position:absolute;inset:-12px -4px}
.st-cmd:active,.st-cmd:focus-visible{background:${CRT};color:#06140F}
.st-blink{animation:st-blink 1s steps(1) infinite}
@keyframes st-blink{50%{opacity:0}}`;
let styled = false;
function ensureCss() { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

function el(tag, cls, text, style) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (style) e.style.cssText = style;
  return e;
}
const box = (w, h, filled, dim = false) => el("span", "", null, `display:inline-block;width:${w}px;height:${h}px;margin-right:2px;box-sizing:border-box;vertical-align:middle;` +
  (filled ? `background:${CRT};box-shadow:0 0 4px #5BE38A66` : `border:1px solid ${CRT}`) + (dim ? ";opacity:.25" : ""));

export function showStats(root, m, h = {}) {
  ensureCss();
  const scene = createScene(root, { art: "ui/scenes/stats.png", label: "Stats terminal" }); // Gemini's records terminal (2026-11-12)
  scene.place(el("div", "", "LAB-4 RECORDS", "text-align:center;font-family:'Allerta Stencil',monospace;font-size:18px;letter-spacing:.12em;line-height:70px;color:#1B2A28;text-shadow:1px 1px 0 #9FC4B488"), { x: 70, y: 66, w: 250, h: 70 }); // on the nameplate
  const glass = scene.place(el("div", "st-glass"), { x: 50, y: 207, w: 292, h: 443 }); // the CRT's glass
  const ph = el("div", "st-ph dl-scroll"); // dl-scroll: the page swallows every other drag (main.js SCROLLERS)
  glass.append(ph, el("div", "st-scan"), el("div", "st-vig"));
  const add = (...kids) => { for (const k of kids) ph.appendChild(k); };
  add(el("div", "st-hi", "STATION 4 // RECORDS"), el("div", "", m.header));
  if (m.clearance) add(el("div", "", m.clearance));
  add(el("div", "st-rule"));

  const big = el("div", "", null, "display:grid;grid-template-columns:repeat(4,minmax(0,1fr));text-align:center");
  for (const [v, k] of [[m.big.dives, "DIVES"], [m.big.clearedPct, "CLEARED"], [m.big.streak, "STREAK"], [m.big.best, "BEST"]]) {
    const c = el("div", "", null, "min-width:0");
    c.append(el("div", "st-hi", v, "font-size:30px;line-height:30px;white-space:nowrap;overflow:hidden"), k);
    big.appendChild(c);
  }
  add(big, el("div", "st-rule"), el("div", "", "LAB DEPTH"));
  const most = Math.max(1, ...m.depth.map((d) => d.count));
  for (const d of m.depth) {
    const r = el("div", "", null, "display:flex;align-items:center;gap:8px");
    r.append(el("span", "", d.label, "width:52px"), el("span", "", null, `display:inline-block;height:11px;width:${Math.round((d.count / most) * 110)}px;background:${CRT};box-shadow:0 0 6px #5BE38A88`), el("span", "", String(d.count)));
    if (d.today) r.appendChild(el("span", "st-hi", "◀ TODAY"));
    add(r);
  }
  const deep = el("div", "st-row"); deep.append(el("span", "", "DEEPEST"), el("span", "st-hi", m.deepest)); add(deep); // endless counts on past 6/6
  add(el("div", "st-rule"), el("div", "", "LAST 28 DAYS"));
  const days = el("div", "", null, "margin-top:3px");
  for (const d of m.days) days.appendChild(box(7, 12, d === "dived", d === "future"));
  add(days, el("div", "", "filled dived · outline missed · dim still to come", "color:#2F8F57;font-size:15px"), el("div", "st-rule"));
  const sh = el("div", "st-row"); sh.append(el("span", "", "SPECIMEN RECORD"), el("span", "", "DOWN / MET")); add(sh);
  for (const s of m.specimens) {
    const r = el("div", "", null, "display:flex;align-items:center;gap:8px");
    const marks = el("span", "", null, "flex:1;overflow:hidden;white-space:nowrap");
    for (let i = 0; i < Math.min(s.met, 14); i++) marks.appendChild(box(9, 11, i < s.down));
    r.append(el("span", "", s.name, "width:104px;flex:none"), marks, el("span", "", `${s.down}/${s.met}`));
    add(r);
  }
  add(el("div", "st-rule"));
  for (const [k, v] of [["PEAK ANOMALY", m.highlights.peakAnomaly], ["BEST GUN", m.highlights.bestGun], ["RAREST FIND", m.highlights.rarestFind]]) {
    const r = el("div", "st-row"); r.append(el("span", "", k, "flex:none"), el("span", "", v, "text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap")); add(r);
  }
  const prompt = el("div", "", "> ", "margin-top:8px"); prompt.appendChild(el("span", "st-blink", " ", `background:${CRT};color:#06140F`)); add(prompt);

  const cmds = el("div", "", null, `position:absolute;left:10px;right:10px;bottom:10px;display:flex;justify-content:space-between;font-family:VT323,monospace;font-size:16px;line-height:18px;color:${CRT};text-shadow:0 0 5px #5BE38A88`); // below the scrolling records, never over them
  const keys = { n: h.onNotebook, s: h.onShare, l: h.onLab };
  const keyboard = !!globalThis.matchMedia?.("(hover: hover) and (pointer: fine)").matches; // the [N] key hints only where there is a keyboard to press them
  for (const [k, name, fn] of [["n", "NOTEBOOK", h.onNotebook], ["s", "SHARE", h.onShare], ["l", "LAB", h.onLab]]) {
    const b = el("button", "st-cmd", keyboard ? `[${k.toUpperCase()}] ${name}` : name);
    b.setAttribute("aria-label", name.toLowerCase());
    if (!fn) b.disabled = true;
    else if (k === "s") bindTransmit(b, fn);
    else b.addEventListener("click", fn);
    cmds.appendChild(b);
    keys[k] = fn;
  }
  glass.appendChild(cmds);
  const onKey = (e) => { const fn = keys[e.key?.toLowerCase()]; if (fn) { e.preventDefault(); fn(); } };
  globalThis.window?.addEventListener("keydown", onKey);
  return { destroy() { globalThis.window?.removeEventListener("keydown", onKey); scene.destroy(); } };
}
