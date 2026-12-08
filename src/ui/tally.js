// The score tally on the autopsy (docs/2026-11-16-score-and-board-design.md §3.2, slice S2). Balatro's layers: each ledger line ticks in
// with a rising tick, the total rolls up on nixie tubes, the sheet shakes in proportion to the total, and a new personal best sets the
// total burning (blue chemical fire; the orange is the digits') and stamps NEW BEST. Every number is the run's own (result.score).
//   tallyModel(result, history) -> { rows, total, best, newBest, first } | null (a result from before the score)
//   nixieGlyphs(n, tubes) -> glyph per tube: 0-9 digits, 10 ",", -1 an unlit tube (left padding)
//   showTally(parent, model, { reveal, buzz }) -> { el, play() -> Promise, finish() }
// Art (brief A2-A4): ui/result/ledger.png (the paper, 300 x 260), ui/font/nixie*.png (14 x 24 tubes), ui/result/burn*.png (260 x 60).
import { countUp } from "./fx.js";
import { getSheet } from "../render/assets.js";
import { playReelTick, playStamp } from "../audio.js";
import { MASTERY } from "../score.js";
import { RULES } from "../rules.js";

export const TUBES = 8, TALLY_ROW_MS = 160, TALLY_ROLL_MS = 900;
const INK = "#2A2238", DIM = "#7A7088", RED = "#C8323C";
const fmt = (n) => Math.round(n).toLocaleString("en-US");

export function tallyModel(result, history = []) {
  const s = result?.score;
  if (!s || typeof s.total !== "number") return null;
  const rows = [];
  const depth = [String(s.depths)]; // depths survived ("DEPTH 6 · 3 layers · contained")
  if (s.layers) depth.push(`${s.layers} ${s.layers === 1 ? "layer" : "layers"}`);
  if (s.cleared) depth.push("contained");
  if (s.stalledFloors) depth.push(`${s.stalledFloors} stalled`); // floors survived under the kill quota climb no rung
  rows.push({ label: "DEPTH", detail: depth.join(" · "), points: s.dive ?? s.progress });
  if (s.endless) rows.push({ label: "ENDLESS", detail: `${s.endlessFloors} floors${s.endlessBosses ? ` · ${s.endlessBosses} bosses` : ""}`, points: s.endless });
  rows.push({ label: "KILLS", detail: `${result.stats?.kills ?? 0} · best x${s.bestMultiplier}`, points: s.combat });
  if (s.cleanFloors) rows.push({ label: "CLEAN FLOORS", detail: String(s.cleanFloors), points: s.cleanFloors * MASTERY.cleanFloor });
  if (s.events) rows.push({ label: "EVENTS WON", detail: String(s.events), points: s.events * MASTERY.event });
  if (s.bossSpeed) rows.push({ label: "BOSS SPEED", detail: `${Math.round(s.bossSpeed / MASTERY.bossPerSecond)}s under par`, points: s.bossSpeed });
  // The lines add up to the total by construction (score.js breakdown); tests/tally.test.js holds it.
  const prior = history.filter((h) => h.key !== result.key && typeof h.score === "number").map((h) => h.score);
  const best = prior.length ? Math.max(...prior) : null;
  const rule = RULES[result.rule]?.name ?? null; // the ledger header names the day's rule, so a score is read against its day (daily rule R2)
  return { rows, total: s.total, best, newBest: best != null && s.total > best, first: best == null, rule };
}

export function nixieGlyphs(n, tubes = TUBES) {
  let text = fmt(Math.max(0, n));
  if (text.length > tubes) text = text.replace(/,/g, ""); // past 8 tubes the commas go first
  text = text.slice(-tubes);
  const glyphs = [...text].map((c) => (c === "," ? 10 : Number(c)));
  return [...Array(tubes - glyphs.length).fill(-1), ...glyphs];
}

// The ledger's empty boxes (brief A3), in its own 300 x 260 pixels.
const BOX = { rows: { x: 20, y: 40, w: 260, h: 150 }, stamp: { x: 200, y: 8 }, railY: 226, socket0: 36.5, socketStep: 32, best: { x: 20, y: 236 } };
const TUBE_SCALE = 1.5;

function div(cls, style, text) { const d = document.createElement("div"); if (cls) d.className = cls; if (style) d.style.cssText = style; if (text != null) d.textContent = text; return d; }
const sprite = (name) => (getSheet(name) ? `url(assets/${name}.png)` : null);

let styled = false;
function ensureCss() {
  if (styled || typeof document === "undefined") return; styled = true;
  const s = document.createElement("style");
  s.textContent = `
.tl-ledger{position:relative;width:300px;height:260px;margin:8px auto 2px;image-rendering:pixelated;font-family:VT323,monospace;color:${INK}}
.tl-row{position:absolute;left:${BOX.rows.x}px;width:${BOX.rows.w}px;height:25px;display:flex;align-items:flex-end;gap:6px;font-size:17px;line-height:1}
.tl-row b{font-weight:400;letter-spacing:.04em} .tl-row i{font-style:normal;color:${DIM};font-size:14px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .tl-row span{min-width:58px;text-align:right}
.tl-tube{position:absolute;z-index:1;width:${14 * TUBE_SCALE}px;height:${24 * TUBE_SCALE}px;background-repeat:no-repeat;background-size:auto 100%;image-rendering:pixelated}
.tl-burn{position:absolute;left:20px;width:260px;height:60px;top:${BOX.railY - 60 + 6}px;background-repeat:no-repeat;background-size:auto 100%;image-rendering:pixelated;pointer-events:none;z-index:0} /* behind the tubes: the flames lick round them, the digits stay read */
.tl-stamp{position:absolute;left:${BOX.stamp.x}px;top:${BOX.stamp.y}px;padding:1px 6px;border:3px solid ${RED};color:${RED};font-size:19px;transform:rotate(-8deg);opacity:.9}
.tl-rule{position:absolute;left:20px;top:12px;font-size:17px;letter-spacing:.04em;color:${INK}}
.tl-best{position:absolute;left:${BOX.best.x}px;top:${BOX.best.y}px;font-size:15px;color:${DIM}}
@keyframes tl-burn{to{background-position-x:-1560px}}
@keyframes tl-ignite{to{background-position-x:-1040px}}`;
  document.head.appendChild(s);
}

// The sheet's shake, in px, for a total: grows with the total, times the player's screen-shake setting (0 = none).
export const tallyShakeAmp = (total, scale = 1) => scale * Math.max(1, Math.min(5, Math.log10(Math.max(10, total)) - 2));

export function showTally(parent, model, { reveal = true, buzz = () => {}, reduced = false, shake = 1 } = {}) {
  ensureCss();
  const paper = sprite("ui/result/ledger");
  const el = div("tl-ledger", paper ? `background:${paper} 0 0/300px 260px no-repeat` : `background:#EFE7D6;border:2px solid #07060F`);
  el.setAttribute("aria-label", `Score ${fmt(model.total)}`);
  if (model.rule) el.appendChild(div("tl-rule", "", `${model.rule} DAY`));
  const rows = model.rows.map((r, i) => {
    const row = div("tl-row", `top:${BOX.rows.y + i * 25}px`);
    const label = document.createElement("b"), detail = document.createElement("i"), pts = document.createElement("span");
    label.textContent = r.label; detail.textContent = r.detail; pts.textContent = fmt(r.points);
    row.append(label, detail, pts);
    if (reveal) row.style.visibility = "hidden";
    el.appendChild(row);
    return row;
  });
  // The nixie rail: eight tubes standing on the ledger's sockets.
  const nixie = sprite("ui/font/nixie"), off = sprite("ui/font/nixie_off");
  const tubes = Array.from({ length: TUBES }, (_, i) => {
    const t = div("tl-tube", `left:${BOX.socket0 + i * BOX.socketStep - 7 * TUBE_SCALE}px;top:${BOX.railY - 24 * TUBE_SCALE}px`);
    el.appendChild(t);
    return t;
  });
  const setTubes = (n) => nixieGlyphs(n).forEach((g, i) => {
    const t = tubes[i];
    if (g < 0) { t.style.backgroundImage = off ?? "none"; t.style.backgroundPosition = "0 0"; t.textContent = ""; return; }
    if (nixie) { t.style.backgroundImage = nixie; t.style.backgroundPosition = `${-g * 14 * TUBE_SCALE}px 0`; t.textContent = ""; }
    else { t.style.cssText += ";background:#1B1424;color:#FFB36B;font:22px VT323,monospace;text-align:center;line-height:36px"; t.textContent = g === 10 ? "," : String(g); }
  });
  setTubes(reveal ? 0 : model.total);
  const best = div("tl-best", "", model.first ? "FIRST SCORE ON FILE" : model.newBest ? `OLD BEST ${fmt(model.best)}` : `PERSONAL BEST ${fmt(model.best)}`);
  el.appendChild(best);
  let burn = null, stamp = null, timers = [], done = false;
  const land = () => {
    if (!model.newBest) return;
    stamp = el.appendChild(div("tl-stamp", "", "NEW BEST"));
    const fire = sprite("ui/result/burn"), ignite = sprite("ui/result/burn_ignite");
    if (fire) {
      burn = el.appendChild(div("tl-burn", `background-image:${ignite ?? fire};background-size:${ignite ? 1040 : 1560}px 60px`));
      const loop = () => { burn.style.backgroundImage = fire; burn.style.backgroundSize = "1560px 60px"; burn.style.animation = reduced ? "none" : "tl-burn .6s steps(6) infinite"; };
      if (ignite && !reduced) { burn.style.animation = "tl-ignite .33s steps(4) 1"; timers.push(setTimeout(loop, 330)); } else loop();
    }
  };
  const finish = () => {
    if (done) return; done = true;
    timers.forEach(clearTimeout); timers = [];
    rows.forEach((r) => { r.style.visibility = ""; });
    setTubes(model.total);
    if (!stamp) land();
  };
  if (!reveal) finish();
  // Rows tick in, then the total rolls; the shake grows with the total (Balatro: you feel a big hand before you read it).
  const play = () => new Promise((res) => {
    if (done) return res();
    rows.forEach((r, i) => timers.push(setTimeout(() => { r.style.visibility = ""; playReelTick((i + 1) / rows.length, false); }, TALLY_ROW_MS * i)));
    timers.push(setTimeout(() => {
      countUp({ set textContent(_) {} }, 0, model.total, { ms: reduced ? 0 : TALLY_ROLL_MS, reduced, format: (v) => { if (!done) setTubes(v); return ""; } }).then(() => {
        if (done) return res();
        setTubes(model.total);
        const amp = tallyShakeAmp(model.total, shake);
        if (!reduced && amp > 0) el.animate?.([0, 1, 2, 3, 4].map((i) => ({ transform: `translate(${i % 2 ? amp : -amp}px,${i % 2 ? -amp / 2 : amp / 2}px)` })).concat({ transform: "none" }), { duration: 260 });
        buzz(model.newBest ? [30, 40, 60] : [20]);
        if (model.newBest) playStamp();
        land(); done = true; res();
      });
    }, TALLY_ROW_MS * rows.length));
  });
  return { el, play, finish, total: () => model.total };
}
