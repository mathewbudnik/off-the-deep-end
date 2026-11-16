// The daily board in the UI: the rank line on the result, and the board page. The text builders are pure (tested); the DOM is built in code.
//   rankLine({ ranked, rank, verdict }) -> string       topLine(top) -> "#1 name · 6/6 · 5:00"
//   resultRankLine(client, result, runId) -> Promise<{ text, top, guest } | null>   (null: nothing to say, no call made without a client)
//   mineModel(history) -> { best, rows }                 (MINE: this device's dives, docs/2026-11-10-board-views-design.md)
//   showBoard(root, { rows, mine, failed, history, onTab, onSearch, onPlayer, onBack, labs }) -> { set({ rows, mine, failed }), tab(), destroy }
//     labs: the LAB tab's handlers (ui/lab-board.js showLabPanel); without them the board keeps its three tabs
import { getSuit } from "../suits.js";
import { depthOf, labDepth } from "../depth.js";
import { compareRank, rankOf, rankOfResult } from "../rank.js";
import { ensureStyle, formatTime, h } from "./lab.js";
import { createScene } from "./scene.js";
import { showLabPanel } from "./lab-board.js";

export function rankLine({ ranked, rank, verdict = null }) {
  if (verdict?.status === "rejected") return "this run couldn't be verified";
  if (!rank || rank.percentile == null || !(rank.total > 0)) return "rank unavailable";
  return ranked
    ? `Top ${rank.percentile}% today · #${rank.position} of ${rank.total.toLocaleString("en-US")} so far`
    : `Would have placed top ${rank.percentile}% today. Claim a name to rank tomorrow.`;
}

export const topLine = (top) => (top ? `#1 ${top.username} · ${depthOf(top.tier)} · ${formatTime(top.timeAlive)}` : "");
// A board row: the suit's two chip colours as a swatch, the placing, and the worn title after it (career). rowText is the plain line.
function rowEl(r, cls = "bd-row") {
  const e = h("div", cls);
  if (r.suit) { const chip = h("span", "bd-suit"); const [a, b] = getSuit(r.suit).chip; chip.style.background = `linear-gradient(135deg,${a} 0 55%,${b} 55% 100%)`; chip.setAttribute("aria-hidden", "true"); e.appendChild(chip); }
  e.appendChild(h("span", "bd-who", rowText(r)));
  const under = [r.day && dayLabel(r.day).toUpperCase(), r.title].filter(Boolean).join(" · "); // an all-time row's day sits with the title
  if (under) e.appendChild(h("span", "bd-title", under));
  return e;
}
const isMe = (r, mine) => !!mine && r.username === mine.username && r.position === mine.position;
const rowText = (r) => `#${r.position} ${r.username} · ${depthOf(r.tier)} · ${formatTime(r.timeAlive)}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayLabel = (key) => { const [, m, d] = key.split("-"); return `${Number(d)} ${MONTHS[Number(m) - 1]}`; };

// MINE: the device's dive history (storage.history() records), the best by the board's own rank key, then every dive newest first.
const recordRank = (r) => rankOf({ tier: r.endlessTier ?? r.tierReached ?? 1, killed: r.clearTime != null, timeAlive: r.time ?? 0, clearTime: r.clearTime });
// { text, sub }: the kills go on a second line so a row fits 360 px.
const recordLine = (r) => ({
  text: `${dayLabel(r.key)} · ${labDepth({ endless: r.endlessTier ? { tier: r.endlessTier } : null, cleared: r.cleared, tierReached: r.tierReached })} · ${formatTime(r.time ?? 0)}`,
  sub: `${r.kills ?? 0} kills`,
});
export function mineModel(history = []) {
  if (!history.length) return { best: null, rows: [] };
  const best = history.reduce((a, b) => (compareRank(recordRank(b), recordRank(a)) < 0 ? b : a));
  return { best: recordLine(best), rows: [...history].sort((a, b) => (a.key < b.key ? 1 : -1)).map(recordLine) };
}

// The result screen's line. A guest (no account) sees what the run would have placed; a player whose run was ranked (runId) sees the
// real placing; an account whose run never got a ticket sees nothing. Never throws.
export async function resultRankLine(client, result, runId) {
  try {
    if (!client) return null;
    const guest = !client.account();
    if (!guest && !runId) return null;
    const rank = await client.rank(result.key, rankOfResult(result));
    const say = () => rankLine({ ranked: !guest, rank, verdict: guest || !runId ? null : client.verdict(runId) });
    // recheck() re-reads the verdict: the finish's answer can land after the rank does (the result screen calls it again later).
    return { text: say(), top: rank?.top && rank.total > 0 ? topLine(rank.top) : "", guest, recheck: say };
  } catch { return null; }
}

const CSS = `
.bd-page{position:fixed;inset:0;z-index:5;display:block;padding:0}
.bd-title{font-family:'Allerta Stencil',monospace;font-size:28px;letter-spacing:.08em;text-align:center;color:#E0A82E;text-shadow:0 0 8px #E0A82E66,2px 2px 0 #07060F}
.bd-screen{box-sizing:border-box;display:flex;flex-direction:column;gap:6px;padding:6px 6px 4px;font-family:VT323,monospace;color:#B8F2D6;text-shadow:0 0 4px #5FE0A855}
.bd-list{flex:1;min-height:0;overflow-y:auto;scrollbar-width:none;display:flex;flex-direction:column;gap:3px}
.bd-row{font-size:19px;line-height:1.05;padding:3px 8px;border-left:4px solid #3E6B5C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bd-row.mine{border-left-color:#7CF5D0;color:#E8FFF6;background:url(assets/ui/board/row_bar.png) 0 0/100% 100% no-repeat;image-rendering:pixelated}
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
.bd-head{font-family:'Allerta Stencil',monospace;font-size:11px;letter-spacing:.1em;color:#6FA892;margin-top:4px}`;
let styled = false;

// onSearch(q) -> Promise<usernames | null>; onPlayer(name, tab) -> Promise<row | null> (that player's row for today, or their all-time best).
// onTab("today" | "alltime") asks for that board; the caller answers with set(). MINE draws `history` and makes no call.
const TABS3 = [["today", "TODAY"], ["alltime", "ALL TIME"], ["mine", "MINE"]];
const TABS4 = [["today", "TODAY"], ["alltime", "ALL TIME"], ["lab", "LAB"], ["mine", "MINE"]]; // friend labs (viral loop V5)
const BOARD_TABS = [{ x: 4, y: 186, w: 112, h: 36 }, { x: 139, y: 186, w: 112, h: 36 }, { x: 274, y: 186, w: 112, h: 36 }]; // the plate's three tab sockets
const BOARD_TABS4 = [0, 1, 2, 3].map((i) => ({ x: 4 + i * 96, y: 186, w: 94, h: 36 })); // four tabs over the same strip (the tab art covers it)
export function showBoard(root, { rows, mine = null, failed = false, history = [], onTab, onSearch, onPlayer, onBack, onStats, labs = null } = {}) {
  const TABS = labs ? TABS4 : TABS3;
  let panel = null;
  ensureStyle();
  if (!styled && document.head) { styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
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
  let seq = 0, gone = false, tab = "today";
  const title = h("div", "dl-title bd-title", "TODAY");
  const tabBtns = TABS.map(([id, label]) => {
    const b = h("button", id === tab ? "dl-btn bd-tab on" : "dl-btn bd-tab", label);
    b.addEventListener("click", () => {
      if (id === tab) return;
      tab = id; seq++;
      tabBtns.forEach((x, i) => { x.className = TABS[i][0] === tab ? "dl-btn bd-tab on" : "dl-btn bd-tab"; });
      title.textContent = label;
      q.value = ""; names.replaceChildren(); found.textContent = ""; found.className = "bd-note";
      q.style.display = tab === "mine" || tab === "lab" ? "none" : "";
      panel?.destroy(); panel = null;
      if (tab === "lab") { pinned.replaceChildren(); panel = showLabPanel(list, labs); panel.load(); }
      else if (tab === "mine") showMine();
      else { set({ rows: null }); onTab?.(tab); }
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
        found.className = row ? "bd-row" : "bd-note";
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
  screen.append(list, pinned, names, found);
  scene.place(screen, { x: 22, y: 280, w: 346, h: 310 });
  scene.place(q, { x: 36, y: 640, w: 320, h: 34 });
  if (records) scene.place(records, { x: 6, y: 714, w: 80, h: 100 });
  scene.place(back, { x: 302, y: 714, w: 80, h: 100 });

  const diveEl = (d, cls) => { const e = h("div", cls); e.append(h("span", "bd-who", d.text), h("span", "bd-title", d.sub)); return e; };
  function showMine() {
    const m = mineModel(history);
    list.replaceChildren(...(m.best
      ? [h("div", "bd-head", "BEST"), diveEl(m.best, "bd-row mine"), h("div", "bd-head", "EVERY DIVE"), ...m.rows.map((d) => diveEl(d, "bd-row"))]
      : [h("div", "bd-note", "no dives on this device yet")]));
    pinned.replaceChildren();
  }
  function set({ rows, mine = null, failed = false }) {
    if (tab === "mine" || tab === "lab") return;
    let meEl = null;
    if (!rows) list.replaceChildren(h("div", "bd-note", failed ? "board unavailable" : "loading"));
    else if (!rows.length) list.replaceChildren(h("div", "bd-note", tab === "today" ? "no runs yet today" : "no runs yet"));
    else list.replaceChildren(...rows.map((r) => (isMe(r, mine) ? (meEl = rowEl(r, "bd-row mine bd-flash")) : rowEl(r))));
    const inList = !!rows?.some((r) => isMe(r, mine));
    pinned.replaceChildren(...(mine && !inList ? [rowEl(mine, "bd-row mine")] : [])); // your place, pinned under the list when it is below the top rows
    if (inList) meEl?.scrollIntoView?.({ block: "center" }); // opened from the autopsy: land on your row (polish P3)
  }
  set({ rows, mine, failed });
  return { set, tab: () => tab, destroy: () => { gone = true; panel?.destroy(); scene.destroy(); page.remove(); } };
}
