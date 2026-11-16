// The personnel file (career design §5): Clearance level, the worn title and suit, feats and lifetime numbers, typed on a
// sheet on the desk like the autopsy report. No DOM access at import time.
//   careerModel(career, history, subject) -> model (pure, tested). career is storage.getCareer().
//   showCareer(root, model, { onTitle(text), onSuit(id), onBack }) -> { destroy }
// No hints: an unearned feat is "?", and a suit issued by a feat is "?" until it is; suits issued by level show the level.
// Suits come in two rows: the wardrobe (standard issue and the suits on the Clearance track) and the strain colours (feats).
import { getAugment } from "../augments.js";
import { MAX_LEVEL } from "../career.js";
import { RANK_TITLES, featBoard } from "../feats.js";
import { SUITS, MINT, recolourPixels } from "../suits.js";
import { getSheet } from "../render/assets.js";
import { heroPortrait } from "../render/hero.js";
import { createScene } from "./scene.js";

// A wardrobe slot shows the diver in that suit (2026-11-12): the first south idle frame, as loaded (mint), recoloured with
// the suit's ramp exactly as the fight recolours it (render/assets.js applySuit). Browser only; null (the colour chip) without a canvas.
const thumbs = new Map();
function suitThumb(id) {
  if (thumbs.has(id)) return thumbs.get(id);
  const sheet = getSheet("hero/diver_s_idle"), src = sheet?.art ?? sheet?.img, suit = SUITS.find((x) => x.id === id);
  let url = null;
  try {
    if (src?.width && suit && typeof document !== "undefined") {
      const c = document.createElement("canvas");
      const g = c.getContext?.("2d");
      if (g) {
        c.width = sheet.frameW; c.height = sheet.frameH ?? src.height;
        g.drawImage(src, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
        if (suit.ramp !== MINT) { const px = g.getImageData(0, 0, c.width, c.height); recolourPixels(px.data, suit.ramp); g.putImageData(px, 0, 0); }
        url = c.toDataURL();
      }
    }
  } catch { url = null; } // a tainted canvas: the chip
  if (url) thumbs.set(id, url);
  return url;
}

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
    nextRank: next ? `NEXT RANK · ${next[1]} AT C${next[0]}` : null, // "C20", as the badge: the long form ran off the plate // the rank track is the visible one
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
.cr-chip{flex:none;min-height:26px;padding:0 8px;background:transparent;border:2px solid #4A555C;color:#9FB3AE;font-family:'Allerta Stencil',monospace;font-size:11px;letter-spacing:.06em}
.cr-chip.on{border-color:#5FE08A;color:#5FE08A;text-shadow:0 0 6px #5FE08A88}
.cr-suit{position:absolute;padding:0;border:0;background:url(assets/ui/personnel/slot_open.png) 0 0/100% 100% no-repeat;image-rendering:pixelated;display:flex;align-items:center;justify-content:center;font-family:VT323,monospace;font-size:15px;color:#9FB3AE}
.cr-suit.locked{background-image:url(assets/ui/personnel/slot_locked.png);color:#E0A82E;text-shadow:1px 1px 0 #07060F}
.cr-suit.on{background-image:url(assets/ui/personnel/slot_selected.png)}
.cr-suit i{position:absolute;inset:9px;display:block}
.cr-suit:not(.locked):active{transform:translateY(2px)}
.cr-lbl{font-family:'Allerta Stencil',monospace;font-size:11px;letter-spacing:.1em;color:#9FB3AE}
.cr-pip{display:inline-block;width:14px;height:14px;background:url(assets/ui/personnel/feat_locked.png) 0 0/14px 14px no-repeat;image-rendering:pixelated}
.cr-pip.on{background-image:url(assets/ui/personnel/feat_on.png);box-shadow:0 0 6px #5FE08A}
.cr-back{border:0;padding:0 0 4px;background:url(assets/ui/parts/dive_bar_up.png) center/315px 96px no-repeat;image-rendering:pixelated;color:#FFE8EC;font-family:'Allerta Stencil',monospace;font-size:20px;letter-spacing:.12em;text-shadow:2px 2px 0 #5A0F1F}
.cr-back:active{background-image:url(assets/ui/parts/dive_bar_down.png);padding-top:4px}
.cr-chip:active{filter:brightness(1.3)}`;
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
  // Gemini's personnel board (ui/scenes/personnel.png, 2026-11-11): everything sits in the plate's own boxes and sockets.
  const scene = createScene(root, { art: "ui/scenes/personnel.png", label: "Personnel file" });
  const P = scene.place;
  const stencil = "font-family:'Allerta Stencil',monospace", crt = "font-family:VT323,monospace";
  P(el("div", "", "PERSONNEL FILE", `${stencil};font-size:20px;letter-spacing:.04em;color:#F4F1E8;text-shadow:2px 2px 0 #07060F`), { x: 48, y: 92, w: 220 });
  P(el("div", "", `STATION 4 · ${m.header}`, `${crt};font-size:16px;line-height:1;color:#9FB3AE;white-space:nowrap`), { x: 48, y: 114, w: 220 });

  const photo = el("div", "cr-photo", null, "image-rendering:pixelated;background-repeat:no-repeat");
  photo.setAttribute("role", "img"); photo.setAttribute("aria-label", "The diver in the issued suit");
  const art = heroPortrait(h.weapon); // the diver as drawn in the fight, holding today's gun
  const sh = art ? null : getSheet("hero/hero_s0_stand") ?? getSheet("hero/hero_s0_idle");
  if (art) Object.assign(photo.style, { backgroundImage: `url(${art})`, backgroundSize: "contain", backgroundPosition: "center 70%" });
  else if (sh?.img?.src) Object.assign(photo.style, { backgroundImage: `url(${sh.img.src})`, backgroundSize: `${(sh.img.width / sh.frameW) * 64}px 64px`, backgroundPosition: "2px 2px" });
  P(photo, { x: 46, y: 142, w: 68, h: 66 }); // in the plate's portrait socket

  const lvl = el("div", "cr-level", `CLEARANCE ${m.level}`, `${stencil};font-size:15px;letter-spacing:.06em;color:#F4F1E8;white-space:nowrap`);
  P(lvl, { x: 140, y: 144, w: 160 });
  // The plate's bar slot is x 140-300, y 166-178 in the art; the worn title sits on the small plate under it (x 138-232, y 188-200).
  P(el("div", "", null, `height:12px;width:${(m.bar.pct * 160).toFixed(1)}px;background:#5FE08A;box-shadow:0 0 8px #5FE08A`), { x: 140, y: 166 }); // fills the plate's bar
  P(el("div", "", m.bar.text, `${crt};font-size:15px;line-height:12px;text-align:center;color:#E8FFF0;text-shadow:1px 1px 0 #07060F,0 0 3px #07060F;white-space:nowrap`), { x: 140, y: 166, w: 160 });
  const title = P(el("div", "cr-title", null, `${stencil};font-size:11px;line-height:12px;letter-spacing:.02em;color:#5FE08A;text-align:center;white-space:nowrap`), { x: 138, y: 188, w: 94, h: 12 });
  const words = title.appendChild(el("span", "", m.title, "display:inline-block;transform-origin:left"));
  const wide = words.offsetWidth; // a long title ("CHIEF OF THE DEEP") is squeezed onto the plate, never shrunk under 11px
  if (wide > 94) { title.style.textAlign = "left"; words.style.transform = `scaleX(${(94 / wide).toFixed(3)})`; }
  P(el("div", "", `C${m.level}`, `${crt};font-size:26px;line-height:44px;text-align:center;color:#E0A82E;text-shadow:0 0 6px #E0A82E88`), { x: 304, y: 150, w: 46, h: 46 });
  if (m.nextRank) P(el("div", "", m.nextRank, `${crt};font-size:15px;line-height:1;color:#9FB3AE;white-space:nowrap`), { x: 140, y: 208, w: 204 });

  const titles = el("div", "dl-scroll-x", null, "display:flex;gap:6px;align-items:center;overflow-x:auto;scrollbar-width:none;height:100%;padding:0 6px");
  for (const t of m.titles) {
    const b = el("button", t.worn ? "cr-chip on" : "cr-chip", t.text);
    b.setAttribute("aria-pressed", String(t.worn));
    if (!t.worn && h.onTitle) b.addEventListener("click", () => h.onTitle(t.text));
    titles.appendChild(b);
  }
  P(titles, { x: 40, y: 238, w: 310, h: 32 }); // the title strip

  // The wardrobe in the plate's 5 + 4 sockets; the strain colours in a row of seven below.
  let w = 0, st = 0;
  for (const s of m.suits) {
    const big = s.row === "wardrobe";
    const b = el("button", "cr-suit" + (big ? " big" : "") + (s.unlocked ? "" : " locked") + (s.worn ? " on" : ""), s.unlocked ? null : s.lock);
    b.setAttribute("aria-label", s.unlocked ? `${s.name}${s.worn ? ", worn" : ""}` : s.lock === "?" ? "Not issued" : `${s.name}, issued at Clearance ${s.lock.slice(1)}`);
    b.title = s.name;
    const swatch = big ? `linear-gradient(135deg,${s.colour} 0 55%,${s.shade} 55% 100%)` : `linear-gradient(180deg,${s.colour} 0 62%,${s.shade} 62% 100%)`;
    const thumb = s.unlocked ? suitThumb(s.id) : null;
    if (s.unlocked) { b.appendChild(el("i", "", null, thumb ? `inset:5px;background:url(${thumb}) center/contain no-repeat;image-rendering:pixelated` : `background:${swatch};${big ? "" : "inset:8px"}`)); if (!s.worn && h.onSuit) b.addEventListener("click", () => h.onSuit(s.id)); }
    else b.disabled = true;
    if (big) { const i = w++; P(b, { x: 42 + (i % 5) * 52.5, y: i < 5 ? 289 : 341, w: 44, h: 44 }); }
    else { const i = st++; P(b, { x: 42 + i * 44, y: 428, w: 38, h: 38 }); }
  }
  const worn = m.suits.find((s) => s.worn);
  P(el("div", "cr-lbl", "SUIT ISSUE"), { x: 254, y: 342, w: 98 });
  P(el("div", "cr-suitname", worn?.name ?? "", `${crt};font-size:17px;line-height:1;color:#F4F1E8`), { x: 254, y: 356, w: 98 });
  if (worn?.line) P(el("div", "cr-suitline", worn.line, `${crt};font-size:14px;line-height:1;color:#9FB3AE;overflow:hidden;max-height:28px`), { x: 254, y: 372, w: 98 });
  P(el("div", "cr-lbl", "STRAIN COLOURS"), { x: 42, y: 398 });

  // Feats: the plate's dashed boxes are covered by a panel holding one pip per feat, then the earned titles.
  const fp = el("div", "dl-scroll", null, "box-sizing:border-box;height:100%;padding:5px 8px;background:#262D31;box-shadow:inset 0 0 0 2px #07060F,inset 0 3px 0 #39434A;overflow-y:auto;scrollbar-width:none");
  fp.appendChild(el("div", "cr-lbl", `FEATS ON RECORD (${m.featCount})`));
  const pips = el("div", "", null, "margin-top:5px;display:flex;flex-wrap:wrap;gap:3px");
  const earned = m.feats.filter((x) => x.earned);
  for (const f of [...earned, ...m.feats.filter((x) => !x.earned)]) { const pip = el("span", f.earned ? "cr-pip on" : "cr-pip"); pip.title = f.earned ? f.title : "?"; pips.appendChild(pip); } // earned first: the order gives nothing away
  fp.appendChild(pips);
  const names = el("div", "cr-feats", null, "margin-top:5px;display:flex;flex-wrap:wrap;gap:2px 10px");
  for (const f of earned) names.appendChild(el("span", "cr-feat", f.title, `${stencil};font-size:11px;letter-spacing:.06em;color:#5FE08A`));
  fp.appendChild(names);
  P(fp, { x: 38, y: 484, w: 316, h: 102 });

  // The service record on the olive LCD: two columns, the favourite item across the bottom.
  const lcd = el("div", "", null, `${crt};box-sizing:border-box;height:100%;padding:3px 8px;font-size:15px;line-height:13px;color:#0E1608;display:grid;grid-template-columns:1fr 1fr;column-gap:12px;align-content:center`);
  m.stats.forEach(([k, v], i) => {
    const r = el("div", "cr-stat", null, `display:flex;justify-content:space-between;gap:4px;white-space:nowrap;${i === m.stats.length - 1 ? "grid-column:1 / 3" : ""}`);
    r.append(el("span", "", k, "overflow:hidden;text-overflow:ellipsis"), el("span", "", v, "flex:none"));
    lcd.appendChild(r);
  });
  P(lcd, { x: 40, y: 604, w: 310, h: 60 });

  const back = el("button", "cr-back", "back to lab");
  if (h.onBack) back.addEventListener("click", h.onBack);
  P(back, { x: 38, y: 709, w: 315, h: 96 }); // the red bar in the plate's socket
  return { destroy: () => scene.destroy() };
}
