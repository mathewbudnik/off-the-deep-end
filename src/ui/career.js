// The personnel file (career design §5): Clearance level, the worn title and suit, feats and lifetime numbers, typed on a
// sheet on the desk like the autopsy report. No DOM access at import time.
//   careerModel(career, history, subject) -> model (pure, tested). career is storage.getCareer().
//   showCareer(root, model, { onTitle(text), onSuit(id), onBack }) -> { destroy }
// No hints: an unearned feat is "?", and a suit issued by a feat is "?" until it is; suits issued by level show the level.
// Suits come in two rows: the wardrobe (standard issue and the suits on the Clearance track) and the strain colours (feats).
import { getAugment } from "../augments.js";
import { MAX_LEVEL } from "../career.js";
import { RANK_TITLES, featBoard } from "../feats.js";
import { SUITS } from "../suits.js";
import { getSheet } from "../render/assets.js";
import { heroPortrait } from "../render/hero.js";
import { createScene } from "./scene.js";
import { INK, PAPER } from "./lab-type.css.js";

const DAY = 86400000;
function longestStreak(history) {
  const days = [...new Set(history.map((r) => Date.parse(r.key + "T00:00:00Z")))].sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const d of days) { run = prev != null && d - prev === DAY ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}
function favourite(history) {
  const n = new Map();
  for (const r of history) for (const id of r.build ?? []) n.set(id, (n.get(id) || 0) + 1);
  const top = [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  return top ? `${(getAugment(top[0])?.name ?? top[0]).toUpperCase()} · ${top[1]}` : "--";
}

export function careerModel(career, history, subject) {
  const feats = featBoard(career.feats);
  const next = RANK_TITLES.find(([at]) => at > career.level);
  return {
    header: `SUBJECT ${subject}`,
    level: career.level, title: career.title,
    bar: { pct: career.need ? Math.min(1, career.into / career.need) : 1, text: career.need ? `${career.into} / ${career.need}` : `${career.total} · CLEARANCE ${MAX_LEVEL} HELD` },
    nextRank: next ? `NEXT RANK · ${next[1]} AT CLEARANCE ${next[0]}` : null, // the rank track is the visible one
    titles: career.titles.map((text) => ({ text, worn: text === career.title })),
    suits: SUITS.map((s) => {
      const unlocked = career.suits.includes(s.id);
      const row = s.feat ? "strain" : "wardrobe";
      return unlocked ? { id: s.id, name: s.name, row, unlocked, worn: s.id === career.suit, colour: s.chip[0], shade: s.chip[1], line: s.line ?? null }
        : { id: s.level ? s.id : null, name: s.level ? s.name : "?", row, unlocked, worn: false, colour: null, shade: null, line: null, lock: s.level ? `C${s.level}` : "?" }; // a feat-issued suit gives nothing away, not even its id
    }),
    feats, featCount: `${feats.filter((f) => f.earned).length} of ${feats.length}`,
    stats: [["Dives on file", String(history.length)], ["Specimens down", String(history.filter((r) => r.cleared).length)],
      ["Deepest floor", history.length ? String(Math.max(...history.map((r) => r.endlessTier ?? r.tierReached ?? 1))) : "--"],
      ["Confirmed kills", String(history.reduce((s, r) => s + (r.kills ?? 0), 0))], ["Longest streak", `${longestStreak(history)} day${longestStreak(history) === 1 ? "" : "s"}`], ["Most issued", favourite(history)]],
  };
}

const CSS = `
.cr-sheet{background-color:${PAPER.report};background-image:repeating-linear-gradient(180deg,transparent 0 21px,#D9D3E61A 21px 22px);box-shadow:3px 5px 0 #07060F66;
  box-sizing:border-box;padding:18px 18px 14px 34px;display:flex;flex-direction:column;font-family:'Special Elite',monospace;color:#2A2340;font-size:13px;line-height:1.38;overflow-x:hidden;overflow-y:auto}
.cr-h{margin-top:9px;font-size:11px;letter-spacing:.1em;color:#6B6480}
.cr-row{display:flex;align-items:flex-end}
.cr-lead{flex:1;border-bottom:2px dotted #B9B2C8;margin:0 6px 4px}
.cr-chip{min-height:32px;padding:4px 9px;background:transparent;border:2px dashed #6B6480;color:#4A4360;font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.06em}
.cr-chip.on{border:3px solid ${INK.green};color:${INK.green}}
.cr-suit{position:relative;width:34px;height:40px;padding:0;background:transparent;border:2px solid #2A2340;display:flex;align-items:center;justify-content:center;font-family:'Allerta Stencil',monospace;font-size:11px;color:#6B6480}
.cr-suit.locked{border-style:dashed;border-color:#B9B2C8}
.cr-suit.on{outline:3px solid ${INK.green};outline-offset:2px}
.cr-suit i{position:absolute;inset:3px;display:block}
.cr-suit.big{width:44px;height:52px}
.cr-back{margin-top:8px;height:44px;flex:none;background:transparent;border:2px dashed #6B6480;color:#4A4360;font-family:'Special Elite',monospace;font-size:14px}
.cr-chip:active,.cr-back:active,.cr-suit:active{background:#2A23400F}`;
let styled = false;
function ensureCss() { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
function el(tag, cls, text, style) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (style) e.style.cssText = style;
  return e;
}

export function showCareer(root, m, h = {}) {
  ensureCss();
  const scene = createScene(root, { art: "ui/scenes/desk.png", label: "Personnel file" });
  const sheet = el("div", "cr-sheet");
  scene.place(sheet, { x: 28, y: 58, w: 334, h: 760, rot: -0.6 });
  sheet.appendChild(el("div", "", null, "position:absolute;left:22px;top:0;bottom:0;width:2px;background:#E8A3AE88"));
  sheet.append(el("div", "", "STATION 4 · CONTAINMENT LAB", "font-size:11px;letter-spacing:.12em;color:#6B6480"), el("div", "", "PERSONNEL FILE", "margin-top:2px;font-size:22px;letter-spacing:.04em"), el("div", "", m.header, "font-size:12px;color:#4A4360"));

  const id = el("div", "", null, "margin-top:10px;display:flex;gap:12px;align-items:center");
  const photo = el("div", "cr-photo", null, "flex:none;width:76px;height:84px;background-color:#1B1830;border:3px solid #FFFFFF;box-shadow:1px 2px 0 #07060F33;image-rendering:pixelated;background-repeat:no-repeat;background-position:center 6px;transform:rotate(-2deg)");
  photo.setAttribute("role", "img"); photo.setAttribute("aria-label", "The diver in the issued suit");
  const art = heroPortrait(h.weapon); // the diver as drawn in the fight, holding today's gun
  const sh = art ? null : getSheet("hero/hero_s0_stand") ?? getSheet("hero/hero_s0_idle");
  if (art) Object.assign(photo.style, { backgroundImage: `url(${art})`, backgroundSize: "contain", backgroundPosition: "center 70%" });
  else if (sh?.img?.src) Object.assign(photo.style, { backgroundImage: `url(${sh.img.src})`, backgroundSize: `${(sh.img.width / sh.frameW) * 72}px 72px`, backgroundPosition: "2px 6px" });
  const who = el("div", "", null, "flex:1;min-width:0");
  who.append(el("div", "cr-level", `CLEARANCE ${m.level}`, "font-size:20px"), el("div", "cr-title", m.title, `font-family:'Allerta Stencil',monospace;font-size:14px;letter-spacing:.08em;color:${INK.green}`));
  const track = el("div", "", null, "margin-top:6px;height:10px;border:2px solid #2A2340");
  track.appendChild(el("div", "", null, `height:100%;width:${(m.bar.pct * 100).toFixed(1)}%;background:${INK.green}`));
  who.append(track, el("div", "", m.bar.text, "font-size:12px;letter-spacing:.06em"));
  id.append(photo, who);
  sheet.appendChild(id);
  if (m.nextRank) sheet.appendChild(el("div", "", m.nextRank, "margin-top:6px;font-size:11px;letter-spacing:.06em;color:#6B6480"));

  sheet.appendChild(el("div", "cr-h", "TITLE ON RECORD"));
  const titles = el("div", "", null, "margin-top:5px;display:flex;flex-wrap:wrap;gap:6px");
  for (const t of m.titles) {
    const b = el("button", t.worn ? "cr-chip on" : "cr-chip", t.text);
    b.setAttribute("aria-pressed", String(t.worn));
    if (!t.worn && h.onTitle) b.addEventListener("click", () => h.onTitle(t.text));
    titles.appendChild(b);
  }
  sheet.appendChild(titles);

  sheet.appendChild(el("div", "cr-h", "SUIT ISSUE"));
  const suits = el("div", "", null, "margin-top:6px;display:flex;flex-wrap:wrap;gap:7px"); // the wardrobe: five to a row
  const strains = el("div", "", null, "margin-top:6px;display:flex;flex-wrap:wrap;gap:7px"); // the strain colours: seven to a row
  for (const s of m.suits) {
    const b = el("button", "cr-suit" + (s.row === "wardrobe" ? " big" : "") + (s.unlocked ? "" : " locked") + (s.worn ? " on" : ""), s.unlocked ? null : s.lock);
    b.setAttribute("aria-label", s.unlocked ? `${s.name}${s.worn ? ", worn" : ""}` : s.lock === "?" ? "Not issued" : `${s.name}, issued at Clearance ${s.lock.slice(1)}`);
    b.title = s.name;
    const swatch = s.row === "wardrobe" ? `linear-gradient(135deg,${s.colour} 0 55%,${s.shade} 55% 100%)` : `linear-gradient(180deg,${s.colour} 0 62%,${s.shade} 62% 100%)`;
    if (s.unlocked) { b.appendChild(el("i", "", null, `background:${swatch}`)); if (!s.worn && h.onSuit) b.addEventListener("click", () => h.onSuit(s.id)); }
    else b.disabled = true;
    (s.row === "wardrobe" ? suits : strains).appendChild(b);
  }
  const worn = m.suits.find((s) => s.worn);
  sheet.append(suits, el("div", "cr-suitname", worn?.name ?? "", "margin-top:4px;font-size:12px;letter-spacing:.06em"));
  if (worn?.line) sheet.appendChild(el("div", "cr-suitline", worn.line, "font-size:11px;color:#6B6480"));
  sheet.append(el("div", "cr-h", "STRAIN COLOURS"), strains);

  sheet.appendChild(el("div", "cr-h", `FEATS ON RECORD (${m.featCount})`));
  const feats = el("div", "cr-feats", null, "margin-top:4px;display:flex;flex-wrap:wrap;gap:4px 10px");
  for (const f of [...m.feats.filter((x) => x.earned), ...m.feats.filter((x) => !x.earned)]) feats.appendChild( // earned first: the order gives nothing away
    el("span", f.earned ? "cr-feat" : "cr-unknown", f.title, f.earned ? `font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.06em;color:${INK.green}` : "color:#B9B2C8"));
  sheet.appendChild(feats);

  sheet.appendChild(el("div", "cr-h", "SERVICE RECORD"));
  for (const [k, v] of m.stats) { const r = el("div", "cr-row"); r.append(el("span", "", k), el("span", "cr-lead"), el("span", "", v)); sheet.appendChild(r); }

  const back = el("button", "cr-back", "back to lab");
  if (h.onBack) back.addEventListener("click", h.onBack);
  sheet.appendChild(back);

  const topArt = el("div", "", null, "pointer-events:none;background:url(assets/ui/scenes/desk_top.png) 0 0/390px 844px no-repeat;image-rendering:pixelated");
  scene.place(topArt, { x: 0, y: 0, w: 390, h: 844 });
  return { destroy: () => scene.destroy() };
}
