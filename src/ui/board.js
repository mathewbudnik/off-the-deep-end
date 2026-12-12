// The daily board in the UI: the rank line on the result, and the board page. The text builders are pure (tested); the DOM is built in code.
//   rankLine({ ranked, rank, verdict }) -> string       topLine(top) -> "#1 name · 41,220 · 6/6 · 5:00" (no score: "#1 name · 6/6 · 5:00")
//   rivalLine(rank) -> "Kelp_Queen is 340 ahead" | "top of the board" | null      histModel(histogram) -> { bars: [{ h, mine }], mine } | null
//   resultRankLine(client, result, runId) -> Promise<{ text, top, guest, histogram, rival } | null>   (null: nothing to say, no call without a client)
//   histogramEl(histogram), rivalEl(text): the debrief's score histogram (a CRT, ui/board/histogram.png) and rival tag (ui/board/rival_tag.png)
//   mineModel(history) -> { best, rows, records }       (MINE: this device's dives, docs/2026-11-10-board-views-design.md)
//   recordsModel(history) -> { bests: [{ label, value }], line: { bins, mine }, lifetime } | null   (records on MINE, score S4)
//   showBoard(root, { rows, mine, failed, history, onTab, onSearch, onPlayer, onBack, labs }) -> { set({ rows, mine, failed }), tab(), destroy }
//     labs: the LAB tab's handlers (ui/lab-board.js showLabPanel); without them the board keeps its three tabs
//     onTab(tab, by): TODAY also takes a stat (STAT_TABS: score, chain, kills, clear, deep; score S4); onRow(row): a plate with a runId was
//     tapped (main.js opens ui/runfile.js over the board)
import { getSuit } from "../suits.js";
import { depthOf, labDepth } from "../depth.js";
import { compareRank, rankOf, rankOfResult } from "../rank.js";
import { ensureStyle, formatTime, h } from "./lab.js";
import { createScene } from "./scene.js";
import { RULES } from "../rules.js";
import { showLabPanel } from "./lab-board.js";

const SMALL_BOARD = 20;
export function rankLine({ ranked, rank, verdict = null }) {
  if (verdict?.status === "rejected") return "this run couldn't be verified";
  if (!rank || rank.percentile == null || !(rank.total > 0)) return "rank unavailable";
  const place = `#${rank.position} of ${rank.total.toLocaleString("en-US")}`;
  if (rank.total < SMALL_BOARD) return ranked ? `${place} today so far` : `Would have placed ${place} today. Claim a name to rank tomorrow.`; // a percent of a handful reads wrong ("Top 100%" for #1 of 1)
  return ranked
    ? `Top ${rank.percentile}% today · ${place} so far`
    : `Would have placed top ${rank.percentile}% today. Claim a name to rank tomorrow.`;
}

const fmtN = (n) => Math.round(n).toLocaleString("en-US");
const scored = (r) => Number.isInteger(r?.score);
export const topLine = (top) => (top ? [`#1 ${top.username}`, scored(top) && fmtN(top.score), depthOf(top.tier), formatTime(top.timeAlive)].filter(Boolean).join(" · ") : "");

// The rival (score design §3.3, provisional; Need for Speed's Autolog and Trackmania's next-ghost: one name to beat, not a table).
export function rivalLine(rank) {
  if (!rank || !(rank.total > 0)) return null;
  const rv = rank.rival;
  if (!rv) return rank.position === 1 ? "top of the board" : null;
  return rv.ahead > 0 ? `${rv.username} is ${fmtN(rv.ahead)} ahead` : `${rv.username} is just ahead`;
}

// The histogram's bars, 0..1 of the fullest bin; a bin with any run is at least a sliver so one run still shows (Opus Magnum's histograms).
export function histModel(hist) {
  if (!hist || !Array.isArray(hist.bins) || !hist.bins.length) return null;
  const top = Math.max(1, ...hist.bins);
  return { bars: hist.bins.map((n, i) => ({ h: n ? Math.max(0.08, n / top) : 0, mine: i === hist.mine })), mine: hist.mine ?? null };
}

// A board row is a riveted plate (ui/board/row.png, yours row_you.png): the placing in the badge socket (gold, silver, copper tags for the top
// three), the suit swatch, name and worn title, then the score over its depth and time. rowText is the plain line (search results).
// The stat tabs on TODAY (score S4): filing tabs over the list (ui/board/stat_tab.png, stat_tab_on.png); a row's big number follows the tab.
export const STAT_TABS = [["score", "SCORE"], ["chain", "CHAIN"], ["kills", "KILLS"], ["clear", "CLEAR"], ["deep", "DEEP"]];
export function statValue(r, by = "score") {
  if (by === "chain" && Number.isInteger(r.bestChain)) return `${r.bestChain} chain`;
  if (by === "kills" && Number.isInteger(r.kills)) return `${r.kills} kills`;
  if (by === "clear" && r.clearTime != null) return formatTime(r.clearTime);
  if (by === "deep") return depthOf(r.tier);
  return scored(r) ? fmtN(r.score) : depthOf(r.tier);
}
const statUnder = (r, by) => (by === "score" || !scored(r) ? (scored(r) ? `${depthOf(r.tier)} · ${formatTime(r.timeAlive)}` : formatTime(r.timeAlive)) : `${fmtN(r.score)} · ${depthOf(r.tier)}`);

function rowEl(r, cls = "bd-row bd-plate", by = "score", onRow = null) {
  const e = h("div", cls);
  if (onRow && r.runId) { // the run file (S4)
    e.className += " bd-open";
    e.setAttribute("role", "button");
    e.setAttribute("tabindex", "0");
    e.addEventListener("click", () => onRow(r));
    e.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") onRow(r); });
  }
  const rank = h("span", r.position <= 3 ? `bd-rank bd-badge${r.position}` : "bd-rank", String(r.position));
  if (String(r.position).length > 3) rank.style.fontSize = "14px";
  e.appendChild(rank);
  const body = h("span", "bd-body");
  const line = h("span", "bd-line");
  if (r.suit) { const chip = h("span", "bd-suit"); const [a, b] = getSuit(r.suit).chip; chip.style.background = `linear-gradient(135deg,${a} 0 55%,${b} 55% 100%)`; chip.setAttribute("aria-hidden", "true"); line.appendChild(chip); }
  line.appendChild(h("span", "bd-who", r.username));
  body.appendChild(line);
  const under = [r.day && dayLabel(r.day).toUpperCase(), r.title].filter(Boolean).join(" · "); // an all-time row's day sits with the title
  if (under) body.appendChild(h("span", "bd-title", under));
  e.appendChild(body);
  const right = h("span", "bd-pts");
  right.append(h("span", "bd-score", statValue(r, by)), h("span", "bd-depth", statUnder(r, by)));
  e.appendChild(right);
  e.setAttribute("aria-label", rowText(r));
  return e;
}
const isMe = (r, mine) => !!mine && r.username === mine.username && r.position === mine.position;
const rowText = (r) => [`#${r.position} ${r.username}`, scored(r) && fmtN(r.score), depthOf(r.tier), formatTime(r.timeAlive)].filter(Boolean).join(" · ");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayLabel = (key) => { const [, m, d] = key.split("-"); return `${Number(d)} ${MONTHS[Number(m) - 1]}`; };

// MINE: the device's dive history (storage.history() records), the best by the board's own rank key, then every dive newest first.
const recordRank = (r) => rankOf({ tier: r.endlessTier ?? r.tierReached ?? 1, killed: r.clearTime != null, timeAlive: r.time ?? 0, clearTime: r.clearTime });
// { text, sub }: the score and kills go on a second line so a row fits 360 px.
const depthLabel = (r) => labDepth({ endless: r.endlessTier ? { tier: r.endlessTier } : null, cleared: r.cleared, tierReached: r.tierReached });
const recordLine = (r) => ({
  text: `${dayLabel(r.key)} · ${depthLabel(r)} · ${formatTime(r.time ?? 0)}`,
  sub: [Number.isInteger(r.score) && fmtN(r.score), `${r.kills ?? 0} kills`].filter(Boolean).join(" · "),
});
export function mineModel(history = []) {
  if (!history.length) return { best: null, rows: [], records: null };
  const best = history.reduce((a, b) => (compareRank(recordRank(b), recordRank(a)) < 0 ? b : a));
  return { best: recordLine(best), rows: [...history].sort((a, b) => (a.key < b.key ? 1 : -1)).map(recordLine), records: recordsModel(history) };
}

// Records on MINE (score S4; Hades' and Spelunky's journals keep a best for each stat): a best per stat tab, the last 14 days' scores
// ending on the newest dive, and lifetime totals that never reset (the history is never trimmed).
const LINE_DAYS = 14;
const dayBefore = (key, n) => { const [y, m, d] = key.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10); };
export function recordsModel(history = []) {
  if (!history.length) return null;
  const top = (f) => history.reduce((a, r) => (f(r) != null && (a == null || f(r) > f(a)) ? r : a), null);
  const num = (k) => (r) => (Number.isInteger(r[k]) ? r[k] : null);
  const s = top(num("score")), c = top(num("bestChain")), k = top(num("kills"));
  const fast = history.filter((r) => r.clearTime != null).reduce((a, r) => (a == null || r.clearTime < a.clearTime ? r : a), null);
  const deep = history.reduce((a, b) => (compareRank(recordRank(b), recordRank(a)) < 0 ? b : a));
  const bests = [
    { label: "SCORE", value: s ? fmtN(s.score) : "--" }, { label: "CHAIN", value: c ? String(c.bestChain) : "--" },
    { label: "KILLS", value: k ? String(k.kills) : "--" }, { label: "CLEAR", value: fast ? formatTime(fast.clearTime) : "--" },
    { label: "DEEP", value: depthLabel(deep) },
  ];
  const last = history.reduce((a, r) => (r.key > a ? r.key : a), history[0].key);
  const byDay = new Map(history.map((r) => [r.key, Number.isInteger(r.score) ? r.score : 0]));
  const bins = Array.from({ length: LINE_DAYS }, (_, i) => byDay.get(dayBefore(last, LINE_DAYS - 1 - i)) ?? 0);
  const lifetime = { dives: history.length, kills: history.reduce((a, r) => a + (r.kills ?? 0), 0), cleared: history.filter((r) => r.cleared).length };
  return { bests, line: { bins, mine: LINE_DAYS - 1 }, lifetime, byRule: ruleBests(history) };
}

// Per-rule bests (rule design R4; Slay the Spire keeps one daily best, Hades a best per weapon): a SWARM day scores higher than a
// LONG CHAIN day, so MINE also shows your best score under each rule, once you've dived it twice (one dive is not yet a record).
// Quiet days count as QUIET. Dives saved before the rule was recorded (rule undefined) are left out. Best score first.
export const RULE_BEST_AFTER = 2;
export function ruleBests(history = []) {
  const by = new Map();
  for (const r of history) {
    if (r.rule === undefined || !Number.isInteger(r.score)) continue;
    const id = r.rule ?? "quiet", b = by.get(id) ?? { id, dives: 0, best: -1 };
    b.dives++; b.best = Math.max(b.best, r.score); by.set(id, b);
  }
  return [...by.values()].filter((b) => b.dives >= RULE_BEST_AFTER && (b.id === "quiet" || RULES[b.id]))
    .sort((a, b) => b.best - a.best)
    .map((b) => ({ name: b.id === "quiet" ? "QUIET" : RULES[b.id].name, value: fmtN(b.best), dives: b.dives }));
}
export const lifetimeLine = (l) => `${fmtN(l.dives)} ${l.dives === 1 ? "dive" : "dives"} · ${fmtN(l.kills)} kills · ${fmtN(l.cleared)} contained`;

// The result screen's line. A guest (no account) sees what the run would have placed; a player whose run was ranked (runId) sees the
// real placing; an account whose run never got a ticket sees nothing. Never throws.
export async function resultRankLine(client, result, runId) {
  try {
    if (!client) return null;
    const guest = !client.account();
    if (!guest && !runId) return null;
    const rank = await client.rank(result.key, rankOfResult(result), result.score?.total ?? null);
    const say = () => rankLine({ ranked: !guest, rank, verdict: guest || !runId ? null : client.verdict(runId) });
    // recheck() re-reads the verdict: the finish's answer can land after the rank does (the result screen calls it again later).
    return { text: say(), top: rank?.top && rank.total > 0 ? topLine(rank.top) : "", guest, recheck: say, histogram: rank?.total > 0 ? rank.histogram ?? null : null, rival: rivalLine(rank) };
  } catch { return null; }
}

// The debrief's histogram: a small CRT (art 350 x 90, its screen x 16-333, y 8-81) with a bar per bin; yours burns amber with YOU over it.
export function histogramEl(hist, mark = "YOU") {
  const m = histModel(hist);
  if (!m) return null;
  ensureBoardCss();
  const e = h("div", "bd-hist");
  e.setAttribute("aria-label", m.mine == null ? "Today's scores" : `Today's scores; yours is in band ${m.mine + 1} of ${m.bars.length}`);
  const screen = h("div", "bd-hist-screen");
  for (const b of m.bars) {
    const bar = h("div", b.mine ? "bd-bar mine" : "bd-bar");
    bar.style.height = `${(b.h * 100).toFixed(1)}%`;
    if (b.mine) { bar.style.minHeight = "3px"; bar.appendChild(h("span", "bd-you", mark)); }
    screen.appendChild(bar);
  }
  e.appendChild(screen);
  return e;
}
// The rival tag: a paper tag on a string (art 160 x 24, paper x 21-157), the name and the gap written on it.
export function rivalEl(text) {
  if (!text) return null;
  ensureBoardCss();
  return h("div", "bd-rival", text);
}

const CSS = `
.bd-page{position:fixed;inset:0;z-index:5;display:block;padding:0}
.bd-title{font-family:'Allerta Stencil',monospace;font-size:28px;letter-spacing:.08em;text-align:center;color:#E0A82E;text-shadow:0 0 8px #E0A82E66,2px 2px 0 #07060F}
.bd-screen{box-sizing:border-box;display:flex;flex-direction:column;gap:6px;padding:6px 6px 4px;font-family:VT323,monospace;color:#B8F2D6;text-shadow:0 0 4px #5FE0A855}
.bd-list{flex:1;min-height:0;overflow-y:auto;scrollbar-width:none;display:flex;flex-direction:column;gap:3px}
.bd-row{font-size:19px;line-height:1.05;padding:3px 8px;border-left:4px solid #3E6B5C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bd-row.mine{border-left-color:#7CF5D0;color:#E8FFF6;background:url(assets/ui/board/row_bar.png) 0 0/100% 100% no-repeat;image-rendering:pixelated}
.bd-row.bd-plate{flex:none;display:grid;grid-template-columns:34px minmax(0,1fr) auto;align-items:center;column-gap:7px;box-sizing:border-box;height:42px;padding:0 9px 0 4px;border:0;background:url(assets/ui/board/row.png) 0 0/100% 100% no-repeat;image-rendering:pixelated}
.bd-row.bd-plate.mine{background-image:url(assets/ui/board/row_you.png);color:#E8FFF6}
.bd-rank{height:34px;line-height:34px;text-align:center;font-size:18px;color:#9FB3AE;background-size:100% 100%;image-rendering:pixelated}
.bd-badge1,.bd-badge2,.bd-badge3{color:#1B1424;text-shadow:0 1px 0 #FFFFFF66;font-size:20px}
.bd-badge1{background-image:url(assets/ui/board/badge_1.png)} .bd-badge2{background-image:url(assets/ui/board/badge_2.png)} .bd-badge3{background-image:url(assets/ui/board/badge_3.png)}
.bd-body{min-width:0;display:flex;flex-direction:column}
.bd-line{display:flex;align-items:center;min-width:0} .bd-line .bd-who{overflow:hidden;text-overflow:ellipsis}
.bd-rule{font-size:15px;letter-spacing:.12em;line-height:1;margin-top:2px;color:#9FB3AE;text-shadow:1px 1px 0 #07060F}
.bd-plate .bd-title{margin:1px 0 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bd-pts{display:flex;flex-direction:column;align-items:flex-end}
.bd-score{font-size:20px;color:#FFC86B;text-shadow:0 0 6px #E0A82E66}
.bd-depth{font-size:14px;color:#6FA892;text-shadow:none}
.bd-recs{flex:none;display:grid;grid-template-columns:repeat(5,1fr);gap:3px}
.bd-rec{display:flex;flex-direction:column;align-items:center;padding:2px 0;border:2px solid #3E6B5C;background:#0B1A16}
.bd-rec-k{font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.02em;color:#6FA892;text-shadow:none}
.bd-rec-v{font-size:19px;color:#FFC86B;text-shadow:0 0 6px #E0A82E66;white-space:nowrap}
.bd-life{flex:none;font-size:16px;color:#6FA892;text-align:center}
.bd-rrow{flex:none;display:flex;align-items:baseline;gap:8px;padding:2px 6px;border:2px solid #3E6B5C;background:#0B1A16}
.bd-rrow-k{font-family:'Allerta Stencil',monospace;font-size:13px;letter-spacing:.08em;color:#9FB3AE;text-shadow:none}
.bd-rrow-n{flex:1;font-size:12px;color:#6FA892;text-shadow:none}
.bd-list>*{flex-shrink:0} /* a long MINE scrolls; nothing in it squashes */
.bd-list .bd-hist{flex:none;margin-top:0}
.bd-row.bd-open{cursor:pointer} .bd-row.bd-open:active{filter:brightness(1.25)}
.bd-stats{flex:none;display:flex;gap:2px;height:26px}
.bd-page .dl-btn.bd-stat{flex:1;min-height:0;height:26px;padding:0;border:0;border-image:none;box-shadow:none;background:url(assets/ui/board/stat_tab.png) 0 0/100% 100% no-repeat;image-rendering:pixelated;font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.06em;color:#9FB3AE;text-shadow:1px 1px 0 #07060F;cursor:pointer}
.bd-page .dl-btn.bd-stat.on{background-image:url(assets/ui/board/stat_tab_on.png);color:#FFD27A;text-shadow:0 0 6px #E0A82E88,1px 1px 0 #07060F} /* the on tab's art is a lit teal (Gemini 2026-11-16): amber like the main tabs */
.bd-hist{position:relative;width:100%;aspect-ratio:350/90;margin-top:6px;background:url(assets/ui/board/histogram.png) 0 0/100% 100% no-repeat;image-rendering:pixelated}
.bd-hist-screen{position:absolute;left:4.57%;top:8.9%;width:90.9%;height:82.2%;box-sizing:border-box;padding:12px 4px 2px;display:flex;align-items:flex-end;gap:3px}
.bd-bar{position:relative;flex:1;background:#2F7F62;box-shadow:inset 0 2px 0 #5FE0A8}
.bd-bar.mine{background:#E0A82E;box-shadow:inset 0 2px 0 #FFE29A,0 0 6px #E0A82E}
.bd-you{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);font-family:VT323,monospace;font-size:13px;line-height:1;color:#FFC86B}
.bd-rival{box-sizing:border-box;width:240px;height:36px;margin-top:6px;padding:0 6px 0 34px;line-height:34px;font-family:VT323,monospace;font-size:19px;color:#2A2238;text-shadow:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:url(assets/ui/board/rival_tag.png) 0 0/100% 100% no-repeat;image-rendering:pixelated}
.bd-row.bd-flash{animation:bd-flash 1.2s ease-out 2}
@keyframes bd-flash{0%,60%{filter:brightness(1.8)}100%{filter:none}}
@media (prefers-reduced-motion: reduce){.bd-row.bd-flash{animation:none}}
.bd-suit{display:inline-block;width:10px;height:14px;margin-right:6px;vertical-align:-1px;border:1px solid #07060F}
.bd-title-sub,.bd-row .bd-title{display:block;margin:1px 0 0 17px;font-size:15px;letter-spacing:.04em;color:#6FA892;white-space:normal;font-family:inherit;text-align:left;text-shadow:none} /* its own line: a long title is never cut off */
.bd-q{box-sizing:border-box;width:100%;height:100%;padding:0 10px;font-family:VT323,monospace;font-size:20px;color:#B8F2D6;background:transparent;border:0;border-radius:0;outline:none;user-select:text;-webkit-user-select:text}
.bd-q::placeholder{color:#6FA892}
.bd-names{display:flex;flex-wrap:wrap;gap:6px}
.bd-names .dl-btn{min-height:36px;padding:0 10px;font-family:VT323,monospace;font-size:19px;background:transparent;border:2px solid #3E6B5C;color:#B8F2D6;box-shadow:none}
.bd-note{text-align:center;color:#6FA892;font-size:17px}
.bd-page .dl-btn.bd-tab{box-sizing:border-box;min-height:0;border:0;border-image:none;box-shadow:none;padding:0;line-height:1;background:url(assets/ui/board/tab_off.png) 0 0/100% 100% no-repeat;image-rendering:pixelated;font-family:'Allerta Stencil',monospace;font-size:15px;letter-spacing:.08em;color:#9FB3AE;text-shadow:1px 1px 0 #07060F;cursor:pointer}
.bd-page .dl-btn.bd-tab.on{background-image:url(assets/ui/board/tab_on.png);color:#FFD27A;text-shadow:0 0 6px #E0A82E88,1px 1px 0 #07060F}
.bd-page .dl-btn.bd-key{min-height:0;border:0;border-image:none;box-shadow:none;padding:0;background:transparent;font-family:'Allerta Stencil',monospace;font-size:14px;letter-spacing:.06em;line-height:1.15;color:#E8F0EC;text-shadow:1px 1px 0 #07060F;cursor:pointer}
.bd-page .dl-btn.bd-key:active,.bd-page .dl-btn.bd-tab:active{transform:translateY(2px);filter:brightness(.85)}
.bd-head{font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.1em;color:#6FA892;margin-top:4px}`;
let styled = false;
function ensureBoardCss() { if (!styled && typeof document !== "undefined" && document.head) { styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); } }

// onSearch(q) -> Promise<usernames | null>; onPlayer(name, tab) -> Promise<row | null> (that player's row for today, or their all-time best).
// onTab("today" | "alltime") asks for that board; the caller answers with set(). MINE draws `history` and makes no call.
const TABS3 = [["today", "TODAY"], ["alltime", "SEASON"], ["mine", "MINE"]];
const TABS4 = [["today", "TODAY"], ["alltime", "SEASON"], ["lab", "LAB"], ["mine", "MINE"]]; // friend labs (viral loop V5)
const BOARD_TABS = [{ x: 4, y: 186, w: 112, h: 36 }, { x: 139, y: 186, w: 112, h: 36 }, { x: 274, y: 186, w: 112, h: 36 }]; // the plate's three tab sockets
const BOARD_TABS4 = [0, 1, 2, 3].map((i) => ({ x: 4 + i * 96, y: 186, w: 94, h: 36 })); // four tabs over the same strip (the tab art covers it)
export function showBoard(root, { rows, mine = null, failed = false, history = [], onTab, onSearch, onPlayer, onBack, onStats, onRow = null, labs = null, rule = null } = {}) { // rule: today's rule name (rules.js), on the TODAY title
  const TABS = labs ? TABS4 : TABS3;
  let panel = null;
  ensureStyle();
  ensureBoardCss();
  const page = h("div", "dl bd-page");
  const list = h("div", "bd-list dl-scroll");
  const pinned = h("div", "bd-pin");
  const names = h("div", "bd-names");
  const found = h("div", "bd-note", "");
  const q = h("input", "bd-q");
  q.setAttribute("placeholder", "find a player");
  q.setAttribute("aria-label", "Search players");
  q.setAttribute("autocapitalize", "off");
  q.setAttribute("autocomplete", "off");
  q.setAttribute("spellcheck", "false");
  q.setAttribute("maxlength", "16");
  const back = h("button", "dl-btn alt bd-key", "Back");
  back.addEventListener("click", () => onBack?.());
  const records = onStats ? h("button", "dl-btn alt bd-key", "My records") : null; // the lab's stats screen, whose monitor door the board took (polish P3)
  records?.addEventListener("click", () => onStats());
  let seq = 0, gone = false, tab = "today", by = "score";
  const stats = h("div", "bd-stats");
  const statBtns = STAT_TABS.map(([id, label]) => {
    const b = h("button", id === by ? "dl-btn bd-stat on" : "dl-btn bd-stat", label);
    b.setAttribute("aria-label", `Today by ${label.toLowerCase()}`);
    b.addEventListener("click", () => {
      if (id === by || tab !== "today") return;
      by = id; seq++;
      statBtns.forEach((x, i) => { x.className = STAT_TABS[i][0] === by ? "dl-btn bd-stat on" : "dl-btn bd-stat"; });
      set({ rows: null }); onTab?.("today", by);
    });
    return b;
  });
  stats.append(...statBtns);
  const title = h("div", "dl-title bd-title", "TODAY");
  const ruleLine = rule ? h("div", "bd-rule", rule) : null; // the day's board names its rule (daily rule R2), on its own line under TODAY
  if (ruleLine) title.appendChild(ruleLine);
  const tabBtns = TABS.map(([id, label]) => {
    const b = h("button", id === tab ? "dl-btn bd-tab on" : "dl-btn bd-tab", label);
    b.addEventListener("click", () => {
      if (id === tab) return;
      tab = id; seq++;
      tabBtns.forEach((x, i) => { x.className = TABS[i][0] === tab ? "dl-btn bd-tab on" : "dl-btn bd-tab"; });
      title.textContent = label;
      if (id === "today" && ruleLine) title.appendChild(ruleLine);
      q.value = ""; names.replaceChildren(); found.textContent = ""; found.className = "bd-note";
      q.style.display = tab === "mine" || tab === "lab" ? "none" : "";
      stats.style.display = tab === "today" ? "" : "none";
      panel?.destroy(); panel = null;
      if (tab === "lab") { pinned.replaceChildren(); panel = showLabPanel(list, labs); panel.load(); }
      else if (tab === "mine") showMine();
      else { set({ rows: null }); onTab?.(tab, tab === "today" ? by : undefined); }
    });
    return b;
  });
  q.addEventListener("input", async () => {
    const mark = ++seq, term = q.value.trim();
    found.textContent = "";
    found.className = "bd-note";
    if (!term || !onSearch) { names.replaceChildren(); return; }
    const list2 = await onSearch(term).catch(() => null);
    if (gone || mark !== seq) return;
    if (!list2?.length) { names.replaceChildren(); found.textContent = list2 ? "no player by that name" : "search unavailable"; return; }
    names.replaceChildren(...list2.map((n) => {
      const b = h("button", "dl-btn", n);
      b.addEventListener("click", async () => {
        const asked = tab, row = await onPlayer?.(n, asked).catch(() => null);
        if (gone || asked !== tab) return;
        found.className = row ? "bd-row" : "bd-note"; // the plain line: search answers in one row of text
        found.textContent = row ? [rowText(row), row.day && dayLabel(row.day), row.title].filter(Boolean).join(" · ") : `${n}: ${asked === "today" ? "no run today" : "no runs yet"}`;
      });
      return b;
    }));
  });
  // Gemini's comms console (ui/scenes/board.png, 2026-11-11): the tab name on its nameplate, three tab sockets, the CRT, the search bar, two keys.
  root.appendChild(page);
  const scene = createScene(page, { art: "ui/scenes/board.png", label: "Daily board" });
  scene.place(title, { x: 56, y: 88, w: 278 });
  tabBtns.forEach((b, i) => scene.place(b, (labs ? BOARD_TABS4 : BOARD_TABS)[i]));
  const screen = h("div", "bd-screen");
  screen.append(stats, list, pinned, names, found);
  scene.place(screen, { x: 22, y: 280, w: 346, h: 310 });
  scene.place(q, { x: 36, y: 640, w: 320, h: 34 });
  if (records) scene.place(records, { x: 6, y: 714, w: 80, h: 100 });
  scene.place(back, { x: 302, y: 714, w: 80, h: 100 });

  const diveEl = (d, cls) => { const e = h("div", cls); e.append(h("span", "bd-who", d.text), h("span", "bd-title", d.sub)); return e; };
  function recordsEls(r) {
    const grid = h("div", "bd-recs");
    for (const b of r.bests) { const c = h("div", "bd-rec"); c.append(h("span", "bd-rec-k", b.label), h("span", "bd-rec-v", b.value)); grid.appendChild(c); }
    const line = histogramEl(r.line, "LAST");
    line?.setAttribute("aria-label", "Your score on each of the last 14 days");
    const rules = (r.byRule ?? []).map((b) => { const e = h("div", "bd-rrow"); e.append(h("span", "bd-rrow-k", b.name), h("span", "bd-rrow-n", `${b.dives} dives`), h("span", "bd-rec-v", b.value)); return e; });
    return [h("div", "bd-head", "RECORDS"), grid, ...(rules.length ? [h("div", "bd-head", "BEST BY RULE"), ...rules] : []),
      h("div", "bd-head", "LAST 14 DAYS"), ...(line ? [line] : []), h("div", "bd-life", lifetimeLine(r.lifetime))];
  }
  function showMine() {
    const m = mineModel(history);
    list.replaceChildren(...(m.best
      ? [...recordsEls(m.records), h("div", "bd-head", "BEST"), diveEl(m.best, "bd-row mine"), h("div", "bd-head", "EVERY DIVE"), ...m.rows.map((d) => diveEl(d, "bd-row"))]
      : [h("div", "bd-note", "no dives on this device yet")]));
    pinned.replaceChildren();
  }
  const rowBy = () => (tab === "today" ? by : "score");
  function set({ rows, mine = null, failed = false }) {
    if (tab === "mine" || tab === "lab") return;
    let meEl = null;
    if (!rows) list.replaceChildren(h("div", "bd-note", failed ? "board unavailable" : "loading"));
    else if (!rows.length) list.replaceChildren(h("div", "bd-note", tab === "today" ? "no runs yet today" : "no runs yet"));
    else list.replaceChildren(...rows.map((r) => (isMe(r, mine) ? (meEl = rowEl(r, "bd-row bd-plate mine bd-flash", rowBy(), onRow)) : rowEl(r, undefined, rowBy(), onRow))));
    const inList = !!rows?.some((r) => isMe(r, mine));
    pinned.replaceChildren(...(mine && !inList ? [rowEl(mine, "bd-row bd-plate mine", rowBy(), onRow)] : [])); // your place, pinned under the list when it is below the top rows
    if (inList) meEl?.scrollIntoView?.({ block: "center" }); // opened from the autopsy: land on your row (polish P3)
  }
  set({ rows, mine, failed });
  return { set, tab: () => tab, by: () => by, destroy: () => { gone = true; panel?.destroy(); scene.destroy(); page.remove(); } };
}
