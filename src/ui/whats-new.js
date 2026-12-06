// What's new (src/patch-notes.js): a bulletin sheet in the settings sheet's style, like the credits page. It opens from
// home's "what's new" tag (the unread entries, or the latest three) and from the settings sheet's link. Never by itself (Mathew 2026-11-20).
//   showWhatsNew(root, notes, { onClose }) -> { destroy }
import { ensureCss, scrollCue } from "./settings.js";

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

const CSS = `
.wn-sec{margin-top:10px}
.wn-title{font-family:'Allerta Stencil',monospace;font-size:16px;letter-spacing:.06em;color:#1A1626;margin:2px 0 4px}
.wn-line{position:relative;padding-left:14px;font-size:15px;line-height:1.25;color:#2A2018;margin:3px 0}
.wn-line::before{content:"";position:absolute;left:2px;top:7px;width:6px;height:6px;background:#4A2E08}`;
let styled = false;

export function showWhatsNew(root, notes, { onClose } = {}) {
  ensureCss();
  if (!styled && typeof document !== "undefined") { styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
  const wrap = el("div", "st-wrap");
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-label", "What's new");
  const sheet = el("div", "st-sheet dl-scroll"); // dl-scroll: the page swallows touch scrolling everywhere else (main.js SCROLLERS)
  sheet.append(el("div", "st-lbl", "Station 4 · bulletin"), el("div", "st-head", "WHAT'S NEW"));
  for (const n of notes) {
    const s = el("div", "wn-sec");
    s.append(el("div", "st-lbl", `Update ${n.id} · ${n.date}`), el("div", "wn-title", n.title.toUpperCase()));
    for (const line of n.lines) s.appendChild(el("div", "wn-line", line));
    sheet.appendChild(s);
  }
  const foot = el("div", "st-foot");
  const done = el("button", "st-done", "GOT IT");
  done.addEventListener("click", () => onClose?.());
  foot.appendChild(done);
  sheet.appendChild(foot);
  scrollCue(sheet);
  wrap.appendChild(sheet);
  wrap.addEventListener("click", (e) => { if (e.target === wrap) onClose?.(); });
  root.appendChild(wrap);
  return { destroy: () => wrap.remove() };
}
