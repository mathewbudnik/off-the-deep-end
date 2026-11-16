// The board's LAB tab (viral loop V5): your friend lab's board for today, who in it is still to dive, and the invite. A lab is a code;
// the invite link (?lab=CODE) joins it, even before the friend's first dive (main.js keeps the code until they have a name).
//   labLines(lab, board) -> { head, sub, waiting }       pure: the words (tested)
//   inviteText(code, loc) -> the invite's text with its link
//   showLabPanel(box, handlers) -> { load(), destroy }  handlers: { load() -> Promise<state>, make(), join(code), leave(code),
//     invite(code) -> Promise<"shared" | "copied" | "failed">, watch(runId), choose(code) }
//   state: { kind: "loading" | "offline" | "guest" | "none" } | { kind: "lab", labs: [{ code, owner, members }], lab, board } | { kind: "gone" }
import { h, formatTime } from "./lab.js";
import { depthOf } from "../depth.js";

export const labName = (lab) => (lab.owner ? `${lab.owner}'s lab` : "a lab");
export function labLines(lab, board) {
  const n = board?.members ?? lab.members;
  return {
    head: `LAB ${lab.code} · ${labName(lab)}`,
    sub: `${n} ${n === 1 ? "subject" : "subjects"} · ${board?.rows?.length ?? 0} dived today`,
    waiting: board?.waiting?.length ? `still to dive: ${board.waiting.join(", ")}` : board?.rows?.length ? "everyone has dived" : "",
  };
}
export function inviteText(code, loc = globalThis.location) {
  const link = loc?.origin ? `\n${loc.origin}${loc.pathname ?? "/"}?lab=${code}` : "";
  return `Join my lab on Daily Lab: one dive a day, the same for all of us. Code ${code}${link}`;
}
const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
export const cleanCode = (s) => String(s ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
const ERR = { not_found: "no lab with that code", full: "that lab is full", too_many: "you're in five labs already", offline: "can't reach the board", failed: "that didn't work" };

const CSS = `
.lb-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.lb-acts .dl-btn,.lb-join .dl-btn{min-height:36px;padding:0 10px;font-family:VT323,monospace;font-size:19px;background:transparent;border:2px solid #3E6B5C;color:#B8F2D6;box-shadow:none}
.lb-acts .dl-btn.lb-main{border-color:#7CF5D0;color:#E8FFF6}
.lb-join{display:flex;gap:6px;margin-top:6px}
.lb-code{flex:1;min-width:0;height:36px;padding:0 8px;font-family:VT323,monospace;font-size:22px;letter-spacing:.2em;text-transform:uppercase;color:#E8FFF6;background:#07060F99;border:2px solid #3E6B5C;border-radius:0;outline:none;user-select:text;-webkit-user-select:text}
.lb-labs{display:flex;gap:4px;flex-wrap:wrap}
.lb-labs .dl-btn{min-height:28px;padding:0 6px;font-family:VT323,monospace;font-size:17px;background:transparent;border:2px solid #3E6B5C;color:#6FA892;box-shadow:none}
.lb-labs .dl-btn.on{border-color:#7CF5D0;color:#E8FFF6}
.lb-row{display:block;width:100%;text-align:left;cursor:pointer;background:transparent;border-top:0;border-right:0;border-bottom:0;color:inherit;font:inherit}
.lb-wait{color:#F4E04D;font-size:17px;margin-top:4px}
.lb-say{font-size:17px;color:#6FA892;min-height:18px}`;
let styled = false;

export function showLabPanel(box, handlers) {
  if (!styled && document.head) { styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
  let gone = false, seq = 0;
  const say = h("div", "lb-say", "");
  const btn = (label, go, cls = "dl-btn") => { const b = h("button", cls, label); b.addEventListener("click", go); return b; };
  const busy = async (work) => { say.textContent = "…"; const out = await work(); if (!gone) say.textContent = ""; return out; };

  function joinRow() {
    const code = h("input", "lb-code");
    code.setAttribute("placeholder", "code");
    code.setAttribute("aria-label", "Lab code");
    code.setAttribute("maxlength", "6");
    code.setAttribute("autocapitalize", "characters");
    code.setAttribute("autocomplete", "off");
    code.setAttribute("spellcheck", "false");
    const go = btn("JOIN", async () => {
      const c = cleanCode(code.value);
      if (!CODE_RE.test(c)) { say.textContent = "a code is 6 letters and numbers"; return; }
      const r = await busy(() => handlers.join(c));
      if (gone) return;
      if (r?.lab) { handlers.choose?.(r.lab.code); load(); } else say.textContent = ERR[r?.error] ?? ERR.failed;
    });
    const row = h("div", "lb-join");
    row.append(code, go);
    return row;
  }
  function makeBtn() {
    return btn("START A LAB", async () => {
      const r = await busy(() => handlers.make());
      if (gone) return;
      if (r?.lab) { handlers.choose?.(r.lab.code); load(); } else say.textContent = ERR[r?.error] ?? ERR.failed;
    }, "dl-btn lb-main");
  }
  function draw(st, back = null) {
    const out = [];
    if (st.kind === "loading") out.push(h("div", "bd-note", "loading"));
    else if (st.kind === "offline") out.push(h("div", "bd-note", "labs unavailable"));
    else if (st.kind === "guest") out.push(h("div", "bd-note", "A lab is a board for your friends: the same dive, just you lot. Your first dive gives you a name; then start one here."));
    else if (st.kind === "none" || st.kind === "gone") {
      out.push(h("div", "bd-note", st.kind === "gone" ? "that lab has closed" : "A lab is a board for your friends: the same dive, just you lot."));
      const acts = h("div", "lb-acts");
      acts.appendChild(makeBtn());
      if (back) acts.appendChild(btn("back", back));
      out.push(acts, joinRow());
    } else {
      const { labs, lab, board } = st, t = labLines(lab, board);
      if (labs.length > 1) {
        const chips = h("div", "lb-labs");
        for (const l of labs) chips.appendChild(btn(l.code, () => { handlers.choose?.(l.code); load(); }, l.code === lab.code ? "dl-btn on" : "dl-btn"));
        out.push(chips);
      }
      out.push(h("div", "bd-head", t.head), h("div", "bd-title-sub", t.sub));
      if (!board) out.push(h("div", "bd-note", "board unavailable"));
      else for (const r of board.rows) {
        const row = btn(`#${r.position} ${r.username} · ${depthOf(r.tier)} · ${formatTime(r.timeAlive)}`, () => handlers.watch?.(r.runId), "bd-row lb-row");
        row.setAttribute("aria-label", `Watch ${r.username}'s run`);
        out.push(row);
      }
      if (t.waiting) out.push(h("div", "lb-wait", t.waiting));
      const acts = h("div", "lb-acts");
      acts.append(
        btn("INVITE", async () => { const how = await handlers.invite(lab.code); if (!gone) say.textContent = how === "copied" ? "invite link copied" : how === "failed" ? ERR.failed : ""; }, "dl-btn lb-main"),
        btn("+ lab", () => draw({ kind: "none" }, () => draw(st))),
        btn("leave", async () => { if (await busy(() => handlers.leave(lab.code))) { handlers.choose?.(null); load(); } else if (!gone) say.textContent = ERR.failed; }),
      );
      out.push(acts);
    }
    box.replaceChildren(...out, say);
  }
  async function load() {
    const mark = ++seq;
    draw({ kind: "loading" });
    const st = await handlers.load().catch(() => ({ kind: "offline" }));
    if (!gone && mark === seq) draw(st);
  }
  return { load, destroy: () => { gone = true; } };
}
