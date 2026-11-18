// The run file (docs/2026-11-16-score-and-board-design.md §3.3, slice S4): a board row opens another diver's run as a specimen file over
// the board (no new screen): who, the build at its levels, the route (doors taken, doses paid as red tags), their ledger, best chain and
// killer, and WATCH. Borrowed from Spelunky 2's daily (a row opens that run) and Trackmania (watch the run above you).
//   readRunFile(log) -> { result, doors, doses, killer, finished }   replays the log headless (replay.js) and reads what the row can't hold
//   runFileModel(row, file) -> { head, build, route, ledger, total, facts }   (file null: the row's own numbers only)
//   showRunFile(root, row, { load, sealed, onWatch, onClose }) -> { destroy, ready: Promise }
//     load() -> Promise<file | null>; sealed: "after-dive" (today's run before your own dive: Wordle keeps the answer back) | "old-sim" | null
// Art (brief A6): ui/board/run_file.png (360 x 600), run_file_watch.png and run_file_watch_on.png (200 x 56).
import { createReplayer } from "../replay.js";
import { createTally, tallyFrame, killerOf } from "../postmortem.js";
import { breakdown } from "../score.js";
import { bossForDay } from "../bosses.js";
import { DOORS } from "../doors.js";
import { getAugment } from "../augments.js";
import { depthOf } from "../depth.js";
import { getSuit } from "../suits.js";
import { formatTime, h, iconEl } from "./lab.js";
import { tallyModel } from "./tally.js";
import { STRAIN_NAMES } from "./result.js";
import { createScene } from "./scene.js";

const fmt = (n) => Math.round(n).toLocaleString("en-US");

export function readRunFile(log) {
  const rp = createReplayer(log), tally = createTally();
  rp.seek(Infinity, (g) => { if (g.world) tallyFrame(tally, g.world); });
  const g = rp.game, w = g.world;
  const result = g.result ?? { key: log.key, score: w ? breakdown(w) : null, stats: { kills: w?.kills ?? 0 }, tierReached: w?.tier ?? 1 };
  const k = killerOf(tally, bossForDay(log.key));
  return {
    result, finished: !!g.result, doors: [...(g.route ?? [])], doses: (w?.doses ?? []).map((d) => ({ ...d })),
    killer: k ? `${k.boss ? STRAIN_NAMES[bossForDay(log.key)] ?? "the strain" : k.name} · depth ${k.depth}` : null,
  };
}

export function runFileModel(row, file = null) {
  const head = { place: row.position, name: row.username, title: row.title ?? null, suit: row.suit ?? null, depth: depthOf(row.tier), time: formatTime(row.timeAlive ?? 0) };
  const levels = row.build && typeof row.build === "object" && !Array.isArray(row.build) ? row.build : file?.result?.stats?.levels ?? {};
  const build = Object.entries(levels).filter(([id, l]) => l > 0 && getAugment(id)).sort((a, b) => b[1] - a[1]).map(([id, level]) => ({ id, level, tier: getAugment(id).tier, name: getAugment(id).name }));
  // The route in the order it was dived: the door after reel n leads to depth n + 1; a dose is paid at its reel.
  const route = file ? [
    ...file.doors.map((kind, i) => ({ at: i + 1.5, dose: false, text: `${i + 2} ${DOORS[kind]?.name ?? String(kind).toUpperCase()}` })),
    ...file.doses.map((d) => ({ at: d.reel, dose: true, text: `DOSE ${getAugment(d.id)?.name ?? d.id} · ${d.cost === "heart" ? "a heart" : "a dash"}` })),
  ].sort((a, b) => a.at - b.at).map(({ dose, text }) => ({ dose, text })) : null;
  const t = file ? tallyModel(file.result) : null;
  const total = Number.isInteger(row.score) ? row.score : t?.total ?? null;
  const chain = row.bestChain ?? file?.result?.score?.bestChain ?? null, kills = row.kills ?? file?.result?.stats?.kills ?? null;
  const end = !file ? null : file.killer ? `Terminated by ${file.killer}` : file.finished ? (file.result.cleared ? "Contained" : "Filed") : `Abandoned at depth ${head.depth}`;
  return { head, build, route, ledger: t?.rows ?? null, total, facts: { chain, kills, end } };
}

// The folder's empty boxes (brief A6), in its own 360 x 600 pixels.
const BOX = { head: [20, 20, 320, 40], build: [20, 70, 320, 120], route: [20, 200, 320, 60], ledger: [20, 270, 320, 150], facts: [20, 430, 320, 60], watch: [80, 517, 200, 56] };
const INK = "#2A2238", DIM = "#7A7088", RED = "#C8323C";
let styled = false;
function ensureCss() {
  if (styled || typeof document === "undefined" || !document.head) return; styled = true;
  const s = document.createElement("style");
  s.textContent = `
.rf-dim{background:#07060Fcc;pointer-events:auto}
.rf-file{pointer-events:auto;background:url(assets/ui/board/run_file.png) 0 0/360px 600px no-repeat;image-rendering:pixelated;font-family:VT323,monospace;color:${INK}}
.rf-box{position:absolute;box-sizing:border-box;padding:3px 6px;overflow:hidden}
.rf-name{font-family:'Allerta Stencil',monospace;font-size:19px;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rf-sub{font-size:15px;color:${DIM};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rf-close{position:absolute;right:2px;top:2px;min-height:0;padding:2px 6px;border:2px solid ${INK};background:transparent;font-family:VT323,monospace;font-size:16px;color:${INK};cursor:pointer}
.rf-build{display:flex;flex-wrap:wrap;gap:4px 6px;align-content:flex-start}
.rf-item{display:flex;flex-direction:column;align-items:center;font-size:13px;line-height:1}
.rf-route{display:flex;flex-wrap:wrap;gap:3px 5px;align-content:flex-start}
.rf-chip{padding:0 5px;border:2px solid ${INK};font-size:15px;line-height:17px;white-space:nowrap}
.rf-chip.dose{border-color:${RED};color:${RED}}
.rf-line{display:flex;gap:6px;font-size:16px;line-height:1.15} .rf-line i{font-style:normal;color:${DIM};font-size:14px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .rf-line span{min-width:56px;text-align:right}
.rf-total{display:flex;justify-content:space-between;margin-top:3px;padding-top:2px;border-top:2px solid ${INK};font-size:20px}
.rf-note{font-size:16px;color:${DIM};text-align:center;padding-top:8px}
.rf-head{align-self:center;font-size:13px;letter-spacing:.08em;color:${DIM};font-family:'Allerta Stencil',monospace}
.rf-watch{min-height:0;border:0;padding:0;background:url(assets/ui/board/run_file_watch.png) 0 0/100% 100% no-repeat;image-rendering:pixelated;font-family:'Allerta Stencil',monospace;font-size:20px;letter-spacing:.12em;color:#E8F0EC;text-shadow:1px 1px 0 #07060F;cursor:pointer}
.rf-watch:active{background-image:url(assets/ui/board/run_file_watch_on.png);padding-top:3px}`;
  document.head.appendChild(s);
}
const box = (file, [x, y, w, hh], cls = "") => { const b = h("div", `rf-box ${cls}`.trim()); Object.assign(b.style, { left: x + "px", top: y + "px", width: w + "px", height: hh + "px" }); file.appendChild(b); return b; };

export function showRunFile(root, row, { load = null, sealed = null, onWatch = null, onClose = () => {} } = {}) {
  ensureCss();
  const scene = createScene(root, { transparent: true, label: `${row.username}'s run file` });
  const wrap = scene.stage.parentNode;
  if (wrap?.style) wrap.style.zIndex = "6";
  let gone = false;
  const close = () => { if (gone) return; gone = true; scene.destroy(); onClose(); };
  const dim = scene.place(h("div", "rf-dim"), { x: -400, y: -400, w: 1190, h: 1644 });
  dim.addEventListener("click", close);
  const file = scene.place(h("div", "rf-file"), { x: 15, y: 110, w: 360, h: 600 });
  const parts = {
    head: box(file, BOX.head), build: box(file, BOX.build, "rf-build"), route: box(file, BOX.route, "rf-route"),
    ledger: box(file, BOX.ledger), facts: box(file, BOX.facts), watch: box(file, BOX.watch),
  };
  const shut = h("button", "rf-close", "CLOSE");
  shut.addEventListener("click", close);
  function draw(m, note = null) {
    const { head } = m;
    const name = h("div", "rf-name", `#${head.place} ${head.name}`);
    if (head.suit) { const chip = h("span", ""); const [a, b] = getSuit(head.suit).chip; chip.style.cssText = `display:inline-block;width:10px;height:14px;margin-right:6px;border:1px solid #07060F;background:linear-gradient(135deg,${a} 0 55%,${b} 55% 100%)`; name.prepend(chip); }
    parts.head.replaceChildren(name, h("div", "rf-sub", [head.title, `${head.depth} · ${head.time}`].filter(Boolean).join(" · ")), shut);
    parts.build.replaceChildren(...(m.build.length ? m.build.map((it) => { const e = h("div", "rf-item"); const ic = iconEl(it.id, it.tier, 1); ic.setAttribute("title", it.name); e.append(ic, h("span", "", `L${it.level}`)); return e; }) : [h("div", "rf-note", "no items")]));
    parts.route.replaceChildren(h("div", "rf-head", "ROUTE"), ...(m.route ? (m.route.length ? m.route.map((r) => h("span", r.dose ? "rf-chip dose" : "rf-chip", r.text)) : [h("span", "rf-sub", "no doors reached")]) : []));
    const lines = m.ledger ? m.ledger.map((r) => { const l = h("div", "rf-line"); l.append(h("b", "", r.label), h("i", "", r.detail), h("span", "", fmt(r.points))); l.firstChild.style.fontWeight = "400"; return l; }) : [h("div", "rf-note", note ?? "")];
    const total = h("div", "rf-total");
    total.append(h("span", "", "SCORE"), h("span", "", m.total == null ? "--" : fmt(m.total)));
    parts.ledger.replaceChildren(...lines, total);
    const f = m.facts;
    parts.facts.replaceChildren(h("div", "rf-line", [f.chain != null && `BEST CHAIN ${f.chain}`, f.kills != null && `${f.kills} KILLS`].filter(Boolean).join(" · ")), ...(f.end ? [h("div", "rf-sub", f.end)] : []));
  }
  draw(runFileModel(row), sealed === "after-dive" ? "Dive first. Their file opens after your own dive." : load ? "reading the file" : "file unavailable");
  if (onWatch && sealed !== "after-dive" && sealed !== "old-sim" && row.runId) {
    const w = h("button", "rf-watch", "WATCH");
    w.style.cssText += ";width:100%;height:100%";
    w.addEventListener("click", () => { close(); onWatch(row.runId); });
    parts.watch.appendChild(w);
  } else if (sealed === "old-sim") parts.watch.appendChild(h("div", "rf-note", "recorded on an older build"));
  const ready = sealed === "after-dive" || !load ? Promise.resolve() : Promise.resolve().then(load).catch(() => null).then((got) => {
    if (gone) return;
    draw(runFileModel(row, got), got ? null : "file unavailable");
  });
  return { destroy: close, ready };
}
