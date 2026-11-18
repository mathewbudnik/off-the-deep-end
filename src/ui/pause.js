// The pause sheet and the resume count (docs/2026-11-11-polish-audit.md P1): the amber clipboard (settings' 9-slice) over the frozen arena with RESUME,
// the build with each item's real numbers (Vampire Survivors' and Brotato's pause screens), and LEAVE only outside the ranked daily.
//   showPause(root, { title, items, extras? }, { onResume, onLeave? }) -> { destroy }   items: pause.js buildModel rows
//   showCount(root) -> { set(n | null), destroy }   the 3-2-1 over the arena
//   pauseButton(onPause) -> button element (the steel key sprite, no glyph)
import { ensureLabType, INK } from "./lab-type.css.js";
import { iconEl } from "./lab.js";

const CSS = `
.ps-wrap{position:fixed;inset:0;z-index:1000;pointer-events:auto;display:flex;align-items:center;justify-content:center;background:#07060FB8;animation:ps-dim .16s ease-out both}
@keyframes ps-dim{from{opacity:0}}
.ps-sheet{position:relative;box-sizing:border-box;width:min(340px,calc(100vw - 20px));max-height:calc(100vh - 40px);max-height:calc(100dvh - 40px);display:flex;flex-direction:column;color:#1A1626;
  border-style:solid;border-width:58px 22px 30px;border-color:transparent;border-image:url(assets/ui/scenes/intake_desk.png) 58 22 30 fill / 58px 22px 30px stretch;image-rendering:pixelated;padding:12px 4px 4px;
  font-family:'Special Elite',monospace;font-size:13px;line-height:1.35;animation:ps-in .2s cubic-bezier(.2,1.4,.4,1) both} /* Gemini's amber clipboard, as settings */
@keyframes ps-in{from{transform:translateY(40px);opacity:0}}
.ps-lbl{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.08em;color:#4A2E08;text-transform:uppercase}
.ps-title{font-family:'Allerta Stencil',monospace;font-size:26px;letter-spacing:.06em;color:${INK.red};border:3px solid ${INK.red};width:fit-content;padding:0 10px;transform:rotate(-4deg);margin:4px 0 8px}
.ps-items{overflow-y:auto;margin:6px 0 10px;display:flex;flex-direction:column;gap:8px;min-height:0;padding:4px 6px 6px;border:22px solid transparent;border-image:url(assets/ui/parts/intake_panel.png) 30 fill / 22px stretch;image-rendering:pixelated;color:#E8E2CC;scrollbar-width:none}
.ps-item{display:flex;gap:10px;align-items:flex-start}
.ps-ic{flex:none;width:44px;display:flex;justify-content:center}
.ps-item b{font-family:'Allerta Stencil',monospace;font-weight:400;font-size:13px;letter-spacing:.04em;color:#F4F1E8}
.ps-item small{display:block;font-size:12px;color:#B8B29C}
.ps-row{display:flex;gap:8px;align-items:center}
.ps-btn{min-height:44px;padding:0 14px;background:transparent;font-family:'Allerta Stencil',monospace;letter-spacing:.08em;cursor:pointer}
.ps-go{flex:none;height:70px;border:0;padding:0 0 4px;background:url(assets/ui/prefs/btn_save_up.png) center/contain no-repeat;image-rendering:pixelated;color:#F4FFE8;font-size:20px;text-shadow:1px 2px 0 #0C3A10}
.ps-go:active{background-image:url(assets/ui/prefs/btn_save_down.png);padding-top:4px}
.ps-alt{border:0;background:#23272B;box-shadow:inset 0 0 0 2px #07060F,inset 0 3px 0 #3A4148;color:#E8E2CC;font-family:'Special Elite',monospace;font-size:13px;letter-spacing:0} /* settings' dark metal slots */
.ps-alt:active{transform:translate(1px,2px)}
.ps-count{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;pointer-events:none;
  font:400 120px/1 'Allerta Stencil',monospace;color:#F4F1E8;text-shadow:4px 6px 0 #07060F}
.ps-count span{animation:ps-tick 1s ease-out both}
@keyframes ps-tick{0%{transform:scale(1.6);opacity:0}15%{transform:scale(1);opacity:1}80%{opacity:1}100%{opacity:.2}}
.dl-pause-btn{position:absolute;top:calc(12px + env(safe-area-inset-top));right:calc(12px + env(safe-area-inset-right));z-index:999;width:44px;height:44px;padding:0;border:0;
  background:url(assets/ui/hud/pause_up.png) 0 0/44px 44px no-repeat;image-rendering:pixelated;cursor:pointer} /* Gemini's riveted steel key (2026-11-12) */
.dl-pause-btn:active{background-image:url(assets/ui/hud/pause_down.png)}
@media (prefers-reduced-motion: reduce){.ps-wrap,.ps-sheet,.ps-count span{animation:none}}`;
let styled = false;
function ensureCss() { if (styled) return; styled = true; ensureLabType(); const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function pauseButton(onPause) {
  ensureCss();
  const b = el("button", "dl-pause-btn");
  b.setAttribute("aria-label", "Pause");
  b.addEventListener("click", (e) => { e.stopPropagation(); onPause(); });
  return b;
}

// extras: [{ label() -> text, onClick }] small buttons under the build (sound and effects; settings once P2 lands).
export function showPause(root, { title = "", items = [], extras = [], leaveLabel = null } = {}, { onResume, onLeave } = {}) {
  ensureCss();
  const wrap = el("div", "ps-wrap");
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-label", "Paused");
  const sheet = el("div", "ps-sheet");
  sheet.append(el("div", "ps-lbl", title), el("div", "ps-title", "PAUSED"));
  const go = el("button", "ps-btn ps-go", "RESUME");
  go.addEventListener("click", () => onResume?.());
  sheet.append(go);
  sheet.append(el("div", "ps-lbl", items.length ? `Items on the subject (${items.length})` : "No items yet"));
  const list = el("div", "ps-items dl-scroll"); // dl-scroll: the page swallows every other drag (main.js SCROLLERS)
  list.style.marginTop = "6px";
  for (const it of items) {
    const row = el("div", "ps-item");
    const txt = el("div");
    txt.append(el("b", "", `${it.name.toUpperCase()} · LV${it.level}`), el("small", "", it.line));
    const ic = el("div", "ps-ic");
    ic.append(iconEl(it.id, it.tier, 1));
    row.append(ic, txt);
    list.appendChild(row);
  }
  if (items.length) sheet.append(list); // no empty dark panel before the first item
  const row = el("div", "ps-row");
  for (const x of extras) {
    const b = el("button", "ps-btn ps-alt", x.label());
    b.addEventListener("click", () => { x.onClick(); b.textContent = x.label(); });
    row.append(b);
  }
  if (onLeave && leaveLabel) {
    const leave = el("button", "ps-btn ps-alt", leaveLabel);
    leave.style.marginLeft = "auto";
    leave.addEventListener("click", () => onLeave());
    row.append(leave);
  }
  if (row.children.length) sheet.append(row);
  wrap.append(sheet);
  root.appendChild(wrap);
  go.focus?.();
  return { destroy: () => wrap.remove() };
}

export function showCount(root) {
  ensureCss();
  const box = el("div", "ps-count");
  box.setAttribute("aria-live", "assertive");
  root.appendChild(box);
  let shownN = null;
  return {
    set(n) {
      if (n === shownN) return;
      shownN = n;
      box.textContent = "";
      if (n != null) box.append(el("span", "", String(n)));
    },
    destroy: () => box.remove(),
  };
}
