// The daily board in the UI: the rank line on the result, and the board page. The text builders are pure (tested); the DOM is built in code.
//   rankLine({ ranked, rank, verdict }) -> string       topLine(top) -> "#1 name · 6/6 · 5:00"
//   resultRankLine(client, result, runId) -> Promise<{ text, top, guest } | null>   (null: nothing to say, no call made without a client)
//   showBoard(root, { rows, mine, failed, onSearch, onPlayer, onBack }) -> { set({ rows, mine, failed }), destroy }
import { suitRamp } from "../suits.js";
import { depthOf } from "../depth.js";
import { rankOfResult } from "../rank.js";
import { ensureStyle, formatTime, h } from "./lab.js";

export function rankLine({ ranked, rank, verdict = null }) {
  if (verdict?.status === "rejected") return "this run couldn't be verified";
  if (!rank || rank.percentile == null || !(rank.total > 0)) return "rank unavailable";
  return ranked
    ? `Top ${rank.percentile}% today · #${rank.position} of ${rank.total.toLocaleString("en-US")} so far`
    : `Would have placed top ${rank.percentile}% today. Claim a name to rank tomorrow.`;
}

export const topLine = (top) => (top ? `#1 ${top.username} · ${depthOf(top.tier)} · ${formatTime(top.timeAlive)}` : "");
// A board row: the suit's colour as a chip, the placing, and the worn title after it (career). rowText is the plain line.
function rowEl(r, cls = "bd-row") {
  const e = h("div", cls);
  if (r.suit) { const chip = h("span", "bd-suit"); chip.style.background = suitRamp(r.suit).main; chip.setAttribute("aria-hidden", "true"); e.appendChild(chip); }
  e.appendChild(h("span", "bd-who", rowText(r)));
  if (r.title) e.appendChild(h("span", "bd-title", r.title));
  return e;
}
const rowText = (r) => `#${r.position} ${r.username} · ${depthOf(r.tier)} · ${formatTime(r.timeAlive)}`;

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
.bd-suit{display:inline-block;width:10px;height:14px;margin-right:6px;vertical-align:-1px;border:1px solid #07060F}
.bd-title{display:block;margin:1px 0 0 17px;font-size:12px;letter-spacing:.08em;color:var(--dim);white-space:normal} /* its own line: a long title is never cut off */
.bd-q{box-sizing:border-box;width:100%;min-height:44px;padding:0 10px;font:inherit;color:var(--fg);background:var(--panel);border:3px solid var(--common);border-radius:0;-webkit-text-stroke:0;text-shadow:none;user-select:text;-webkit-user-select:text}
.bd-names{display:flex;flex-wrap:wrap;gap:6px}
.bd-names .dl-btn{min-height:44px;padding:0 12px;font-size:18px}
.bd-note{text-align:center;color:var(--dim);font-size:12px}`;
let styled = false;

// onSearch(q) -> Promise<usernames | null>; onPlayer(name) -> Promise<row | null> (that player's row for today).
export function showBoard(root, { rows, mine = null, failed = false, onSearch, onPlayer, onBack } = {}) {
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
  let seq = 0, gone = false;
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
        const row = await onPlayer?.(n).catch(() => null);
        if (gone) return;
        found.className = row ? "bd-row" : "bd-note";
        found.textContent = row ? `${rowText(row)}${row.title ? " · " + row.title : ""}` : `${n}: no run today`;
      });
      return b;
    }));
  });
  page.append(h("div", "dl-title", "TODAY"), list, pinned, q, names, found, back);
  root.appendChild(page);

  function set({ rows, mine = null, failed = false }) {
    if (!rows) list.replaceChildren(h("div", "bd-note", failed ? "board unavailable" : "loading"));
    else if (!rows.length) list.replaceChildren(h("div", "bd-note", "no runs yet today"));
    else list.replaceChildren(...rows.map((r) => rowEl(r)));
    pinned.replaceChildren(...(mine ? [rowEl(mine, "bd-row mine")] : []));
  }
  set({ rows, mine, failed });
  return { set, destroy: () => { gone = true; page.remove(); } };
}
