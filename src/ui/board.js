// The daily board in the UI: the rank line on the result, and the board page. The text builders are pure (tested); the DOM is built in code.
//   rankLine({ ranked, rank, verdict }) -> string       topLine(top) -> "#1 name · 6/6 · 5:00"
//   resultRankLine(client, result, runId) -> Promise<{ text, top, guest } | null>   (null: nothing to say, no call made without a client)
//   mineModel(history) -> { best, rows }                 (MINE: this device's dives, docs/2026-11-10-board-views-design.md)
//   showBoard(root, { rows, mine, failed, history, onTab, onSearch, onPlayer, onBack }) -> { set({ rows, mine, failed }), tab(), destroy }
import { getSuit } from "../suits.js";
import { depthOf, labDepth } from "../depth.js";
import { compareRank, rankOf, rankOfResult } from "../rank.js";
import { ensureStyle, formatTime, h } from "./lab.js";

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
.bd-page{position:fixed;inset:0;z-index:5;gap:8px;padding-top:calc(12px + env(safe-area-inset-top,0px))}
.bd-page .dl-title{font-size:34px}
.bd-list{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:3px}
.bd-row{font-size:18px;padding:5px 8px;background:var(--panel);border-left:4px solid var(--common);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bd-row.mine{border-left-color:var(--accent);color:var(--accent)}
.bd-row.bd-flash{animation:bd-flash 1.2s ease-out 2}
@keyframes bd-flash{0%,60%{background:var(--accent);color:var(--ink)}100%{background:var(--panel)}}
@media (prefers-reduced-motion: reduce){.bd-row.bd-flash{animation:none}}
.bd-suit{display:inline-block;width:10px;height:14px;margin-right:6px;vertical-align:-1px;border:1px solid #07060F}
.bd-title{display:block;margin:1px 0 0 17px;font-size:12px;letter-spacing:.08em;color:var(--dim);white-space:normal} /* its own line: a long title is never cut off */
.bd-q{box-sizing:border-box;width:100%;min-height:44px;padding:0 10px;font:inherit;color:var(--fg);background:var(--panel);border:3px solid var(--common);border-radius:0;-webkit-text-stroke:0;text-shadow:none;user-select:text;-webkit-user-select:text}
.bd-names{display:flex;flex-wrap:wrap;gap:6px}
.bd-names .dl-btn{min-height:44px;padding:0 12px;font-size:18px}
.bd-note{text-align:center;color:var(--dim);font-size:12px}
.bd-tabs{display:flex;gap:6px}
.bd-tabs .dl-btn{flex:1;padding:0 4px;font-size:16px;opacity:.6}
.bd-tabs .dl-btn.on{opacity:1;border-color:var(--accent)}
.bd-foot{display:flex;gap:8px}
.bd-foot .dl-btn{flex:1}
.bd-head{font-size:12px;letter-spacing:.08em;color:var(--dim);margin-top:4px}`;
let styled = false;

// onSearch(q) -> Promise<usernames | null>; onPlayer(name, tab) -> Promise<row | null> (that player's row for today, or their all-time best).
// onTab("today" | "alltime") asks for that board; the caller answers with set(). MINE draws `history` and makes no call.
const TABS = [["today", "TODAY"], ["alltime", "ALL TIME"], ["mine", "MINE"]];
export function showBoard(root, { rows, mine = null, failed = false, history = [], onTab, onSearch, onPlayer, onBack, onStats } = {}) {
  ensureStyle();
  if (!styled && document.head) { styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
  const page = h("div", "dl bd-page");
  const list = h("div", "bd-list");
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
  const back = h("button", "dl-btn alt", "Back");
  back.addEventListener("click", () => onBack?.());
  const records = onStats ? h("button", "dl-btn alt", "My records") : null; // the lab's stats screen, whose monitor door the board took (polish P3)
  records?.addEventListener("click", () => onStats());
  let seq = 0, gone = false, tab = "today";
  const title = h("div", "dl-title", "TODAY");
  const tabs = h("div", "bd-tabs");
  const tabBtns = TABS.map(([id, label]) => {
    const b = h("button", id === tab ? "dl-btn on" : "dl-btn", label);
    b.addEventListener("click", () => {
      if (id === tab) return;
      tab = id; seq++;
      tabBtns.forEach((x, i) => { x.className = TABS[i][0] === tab ? "dl-btn on" : "dl-btn"; });
      title.textContent = label;
      q.value = ""; names.replaceChildren(); found.textContent = ""; found.className = "bd-note";
      q.style.display = tab === "mine" ? "none" : "";
      if (tab === "mine") showMine();
      else { set({ rows: null }); onTab?.(tab); }
    });
    return b;
  });
  tabs.append(...tabBtns);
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
  const foot = h("div", "bd-foot");
  foot.append(...[records, back].filter(Boolean));
  page.append(title, tabs, list, pinned, q, names, found, foot);
  root.appendChild(page);

  const diveEl = (d, cls) => { const e = h("div", cls); e.append(h("span", "bd-who", d.text), h("span", "bd-title", d.sub)); return e; };
  function showMine() {
    const m = mineModel(history);
    list.replaceChildren(...(m.best
      ? [h("div", "bd-head", "BEST"), diveEl(m.best, "bd-row mine"), h("div", "bd-head", "EVERY DIVE"), ...m.rows.map((d) => diveEl(d, "bd-row"))]
      : [h("div", "bd-note", "no dives on this device yet")]));
    pinned.replaceChildren();
  }
  function set({ rows, mine = null, failed = false }) {
    if (tab === "mine") return;
    let meEl = null;
    if (!rows) list.replaceChildren(h("div", "bd-note", failed ? "board unavailable" : "loading"));
    else if (!rows.length) list.replaceChildren(h("div", "bd-note", tab === "today" ? "no runs yet today" : "no runs yet"));
    else list.replaceChildren(...rows.map((r) => (isMe(r, mine) ? (meEl = rowEl(r, "bd-row mine bd-flash")) : rowEl(r))));
    const inList = !!rows?.some((r) => isMe(r, mine));
    pinned.replaceChildren(...(mine && !inList ? [rowEl(mine, "bd-row mine")] : [])); // your place, pinned under the list when it is below the top rows
    if (inList) meEl?.scrollIntoView?.({ block: "center" }); // opened from the autopsy: land on your row (polish P3)
  }
  set({ rows, mine, failed });
  return { set, tab: () => tab, destroy: () => { gone = true; page.remove(); } };
}
