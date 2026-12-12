// The settings sheet (docs/2026-11-11-polish-audit.md P2): a lab form on the clipboard, opened from home's maintenance panel
// and from the pause sheet. Sliders for levels, ticked boxes for switches (the intake form's boxes), every change applied at once.
//   settingsRows(settings) -> [{ key, label, kind: "slider" | "box", value, text }] (pure, tested)
//   showSettings(root, settings, { onChange(key, value), onClose, onCredits?, onWhatsNew?, account? }) -> { destroy }
//     account: { username|null, code() -> string|null, restore(code) -> Promise<{ ok, username } | { error }>, onRestored() } (name recovery, launch plan L6)
//   maintenancePanel(onOpen) -> the wall panel on home that opens it
import { ensureLabType } from "./lab-type.css.js";

const ROWS = [
  ["music", "Music", "slider"],
  ["sfx", "Effects volume", "slider"],
  ["muted", "All sound off", "box"],
  ["shake", "Screen shake", "slider"],
  ["haptics", "Vibration", "box"],
  ["numbers", "Damage numbers", "box"],
  ["reduceFx", "Reduced effects", "box"],
  ["leftHanded", "Left-handed (swim right, dash left)", "box"],
  ["flashing", "Screen flashes", "box"],
  ["largeText", "Larger paper text", "box"],
];

export function settingsRows(s) {
  return ROWS.map(([key, label, kind]) => ({ key, label, kind, value: s[key], text: kind === "slider" ? `${Math.round(s[key] * 100)}%` : s[key] ? "ON" : "OFF" }));
}

const CSS = `
.st-wrap{position:fixed;inset:0;z-index:1001;pointer-events:auto;display:flex;align-items:center;justify-content:center;background:#07060FB8;animation:st-dim .16s ease-out both}
@keyframes st-dim{from{opacity:0}}
.st-sheet{position:relative;box-sizing:border-box;width:min(350px,calc(100vw - 20px));max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow-y:auto;scrollbar-width:none;color:#1A1626;
  border-style:solid;border-width:58px 22px 30px;border-color:transparent;border-image:url(assets/ui/scenes/intake_desk.png) 58 22 30 fill / 58px 22px 30px stretch;image-rendering:pixelated;padding:16px 4px 4px;
  font-family:'Special Elite',monospace;font-size:13px;line-height:1.35;animation:st-in .2s cubic-bezier(.2,1.4,.4,1) both} /* Gemini's amber clipboard (the intake's), 9-sliced */
@keyframes st-in{from{transform:translateY(40px);opacity:0}}
.st-lbl{font-family:'IBM Plex Mono',monospace;font-size:12px;letter-spacing:.08em;color:#4A2E08;text-transform:uppercase}
.st-head{font-family:'Allerta Stencil',monospace;font-size:22px;letter-spacing:.03em;color:#1A1626;margin:2px 0 8px}
.st-sheet .st-row{margin-top:4px;padding:6px 8px;display:flex;align-items:center;gap:8px;min-height:30px;background:#23272B;box-shadow:inset 0 0 0 2px #07060F,inset 0 3px 0 #3A4148;color:#E8E2CC} /* the form's dark metal row slots */
.st-sheet .st-row label{flex:1}
.st-val{font-family:VT323,monospace;font-size:18px;color:#E0A82E;min-width:38px;text-align:right}
.st-range{-webkit-appearance:none;appearance:none;width:110px;height:24px;background:transparent;margin:0;image-rendering:pixelated}
.st-range::-webkit-slider-runnable-track{height:12px;background:url(assets/ui/prefs/slider_track.png) 0 0/100% 12px no-repeat}
.st-range::-moz-range-track{height:12px;background:url(assets/ui/prefs/slider_track.png) 0 0/100% 12px no-repeat}
.st-range::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-6px;background:url(assets/ui/prefs/slider_knob_up.png) center/24px 24px no-repeat;border:0}
.st-range:active::-webkit-slider-thumb{background-image:url(assets/ui/prefs/slider_knob_down.png);background-size:24px 18px}
.st-range::-moz-range-thumb{width:24px;height:24px;background:url(assets/ui/prefs/slider_knob_up.png) center/24px 24px no-repeat;border:0;border-radius:0}
.st-box{position:relative;width:26px;height:26px;flex:none;border:0;background:url(assets/ui/prefs/checkbox_off.png) center/26px 26px no-repeat;image-rendering:pixelated;padding:0;cursor:pointer}
.st-box::before{content:"";position:absolute;inset:-9px}
.st-box.on{background-image:url(assets/ui/prefs/checkbox_on.png);animation:st-tick .14s ease-out both}
@keyframes st-tick{from{transform:scale(1.4);filter:brightness(2)}}
.st-foot{margin-top:10px;display:flex;gap:8px;align-items:center}
.st-done{flex:1;height:70px;border:0;padding:0 0 4px;background:url(assets/ui/prefs/btn_save_up.png) center/contain no-repeat;image-rendering:pixelated;color:#F4FFE8;font-family:'Allerta Stencil',monospace;font-size:16px;letter-spacing:.08em;text-shadow:1px 2px 0 #0C3A10;cursor:pointer}
.st-done:active{background-image:url(assets/ui/prefs/btn_save_down.png);padding-top:4px}
.st-foot-prefs{flex-wrap:wrap;justify-content:space-around;row-gap:0}
.st-foot-prefs .st-done{flex:1 0 100%;white-space:nowrap}
.st-foot-prefs .st-link{display:inline-flex;align-items:center}
.st-link{min-height:44px;background:transparent;border:0;color:#4A2E08;font-family:'Special Elite',monospace;font-size:13px;text-decoration:underline;cursor:pointer}
.st-panel{position:absolute;box-sizing:border-box;padding:0;border:2px solid #07060F;background:linear-gradient(#5A5578,#3A3560);box-shadow:inset 0 0 0 2px #8A86A855,2px 3px 0 #07060F;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer}
.st-panel:active{transform:translate(1px,2px)}
.st-panel i{display:block;width:22px;height:4px;background:#F4E04D;box-shadow:0 0 6px #F4E04D88}
.st-panel i:nth-child(2){width:14px;background:#7CF5D0;box-shadow:0 0 6px #7CF5D088}
.st-panel span{font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.08em;color:#F4F1E8}
html.dl-large :is(.rp-sheet,.bf-sheet,.st-sheet,.ps-sheet,.in-form)>*{zoom:1.15}
html.dl-large :is(.bf-sheet){overflow-y:auto}
.st-acct{margin-top:10px;padding:8px;background:#23272B;box-shadow:inset 0 0 0 2px #07060F;color:#E8E2CC}
.st-acct .st-lbl{color:#E0A82E}
.st-acct p{margin:4px 0;font-size:12px}
.st-acct textarea,.st-acct input{box-sizing:border-box;width:100%;margin-top:4px;background:#0E1012;color:#7CF5D0;border:2px solid #07060F;font-family:'IBM Plex Mono',monospace;font-size:12px;padding:4px;word-break:break-all}
.st-acct textarea{height:58px;resize:none}
.st-acct .st-link{color:#E0A82E;min-height:36px}
.st-msg{color:#E0A82E}
.cr-sec{margin-top:10px}
.cr-row{display:flex;justify-content:space-between;gap:10px;border-bottom:1px dotted #2A4A9A55;padding:2px 0}
.cr-row span:last-child{text-align:right;color:#4A4360}
.st-cue{position:sticky;bottom:0;height:0;pointer-events:none;z-index:2}
.st-cue span{position:absolute;left:50%;bottom:4px;transform:translateX(-50%);display:none;align-items:center;gap:6px;padding:3px 8px;background:#1A1626;box-shadow:0 0 0 2px #07060F;color:#E8E2CC;font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.12em;animation:st-bob 1.2s ease-in-out infinite alternate}
.st-cue span::after{content:"";border:5px solid transparent;border-top-color:#E0A82E;border-bottom:0}
.st-more .st-cue span{display:flex}
@keyframes st-bob{to{bottom:1px}}
@media (prefers-reduced-motion: reduce){.st-wrap,.st-sheet,.st-box.on,.st-cue span{animation:none}}`;
let styled = false;
export function ensureCss() { if (styled) return; styled = true; ensureLabType(); const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

// Short phones (360x740) cut the sheet's foot off with no scrollbar shown: a MORE tag sits on the bottom edge until the end is in view.
export const moreBelow = ({ scrollTop, clientHeight, scrollHeight }) => scrollTop + clientHeight < scrollHeight - 4;
export function scrollCue(sheet) {
  const cue = el("div", "st-cue");
  cue.appendChild(el("span", null, "MORE"));
  sheet.appendChild(cue);
  let shown = false; // the window listener goes once the sheet has been shown and closed
  const update = () => {
    if (!sheet.isConnected) { if (shown) globalThis.removeEventListener?.("resize", update); return; }
    shown = true;
    sheet.classList.toggle("st-more", moreBelow(sheet));
  };
  sheet.addEventListener("scroll", update, { passive: true });
  sheet.addEventListener("click", () => requestAnimationFrame(update)); // a toggle (large text) can change the height
  globalThis.addEventListener?.("resize", update);
  globalThis.requestAnimationFrame?.(update);
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function showSettings(root, settings, { onChange, onClose, onCredits, onWhatsNew, account } = {}) {
  ensureCss();
  const wrap = el("div", "st-wrap");
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-label", "Settings");
  const sheet = el("div", "st-sheet dl-scroll");
  sheet.append(el("div", "st-lbl", "Station 4 · form 07 · maintenance"), el("div", "st-head", "SUBJECT PREFERENCES"));
  for (const r of settingsRows(settings)) {
    const row = el("div", "st-row");
    const id = `st-${r.key}`;
    const label = el("label", "", r.label);
    label.htmlFor = id;
    if (r.kind === "slider") {
      const val = el("span", "st-val", r.text);
      const range = el("input", "st-range");
      Object.assign(range, { type: "range", min: "0", max: "100", step: "5", value: String(Math.round(r.value * 100)), id });
      range.addEventListener("input", () => { const v = Number(range.value) / 100; onChange?.(r.key, v); val.textContent = `${Math.round(v * 100)}%`; });
      row.append(label, range, val);
    } else {
      const box = el("button", "st-box" + (r.value ? " on" : ""));
      box.id = id;
      box.setAttribute("role", "checkbox");
      box.setAttribute("aria-checked", String(!!r.value));
      box.addEventListener("click", () => {
        const on = !box.classList.contains("on");
        box.classList.toggle("on", on);
        box.setAttribute("aria-checked", String(on));
        onChange?.(r.key, on);
      });
      row.append(label, box);
    }
    sheet.append(row);
  }
  if (account) sheet.append(accountBox(account));
  const foot = el("div", "st-foot st-foot-prefs"); // the button on its own row, the links below it: side by side, the label wrapped at phone width
  const done = el("button", "st-done", "FILE AND CLOSE");
  done.addEventListener("click", () => onClose?.());
  foot.append(done);
  if (onWhatsNew) { const c = el("button", "st-link", "what's new"); c.addEventListener("click", () => onWhatsNew()); foot.append(c); } // patch notes (src/patch-notes.js)
  if (onCredits) { const c = el("button", "st-link", "credits"); c.addEventListener("click", () => onCredits()); foot.append(c); }
  for (const [href, text] of [["privacy.html", "privacy"], ["terms.html", "terms"]]) { const l = el("a", "st-link", text); Object.assign(l, { href, target: "_blank", rel: "noopener" }); foot.append(l); }
  sheet.append(foot);
  scrollCue(sheet);
  wrap.append(sheet);
  wrap.addEventListener("click", (e) => { if (e.target === wrap) onClose?.(); });
  root.appendChild(wrap);
  return { destroy: () => wrap.remove() };
}

const RESTORE_ERRORS = { invalid: "That isn't a recovery code.", wrong: "No name matches that code.", offline: "Can't reach the board. Try again online.", failed: "That didn't work. Try again." };

// Name recovery: the account lives on this device's secret, so a lost phone loses the name unless the player kept this code.
function accountBox({ username, code, restore, onRestored }) {
  const box = el("div", "st-acct");
  box.append(el("div", "st-lbl", "Name recovery"));
  const mine = code?.();
  box.append(el("p", "", mine ? `Your board name is ${username}. Keep this code somewhere safe: it puts your name on a new phone. Anyone with it can play as you.`
    : "No board name on this phone yet. Have a code from another phone? Restore it here."));
  if (mine) {
    const show = el("button", "st-link", "show my recovery code");
    show.addEventListener("click", () => {
      const t = el("textarea");
      Object.assign(t, { readOnly: true, value: mine });
      t.setAttribute("aria-label", "Recovery code");
      const copy = el("button", "st-link", "copy");
      copy.addEventListener("click", () => { t.select(); navigator.clipboard?.writeText(mine).then(() => { copy.textContent = "copied"; }, () => {}); });
      show.replaceWith(t, copy);
      t.select();
    });
    box.append(show);
  }
  const open = el("button", "st-link", mine ? "restore a different name" : "restore a name");
  open.addEventListener("click", () => {
    const input = el("input");
    Object.assign(input, { type: "text", placeholder: "paste your recovery code", autocomplete: "off", spellcheck: false });
    input.setAttribute("aria-label", "Recovery code to restore");
    const go = el("button", "st-link", "restore");
    const msg = el("p", "st-msg", mine ? `This replaces ${username} on this phone. Save its code first.` : "");
    go.addEventListener("click", async () => {
      go.disabled = true;
      msg.textContent = "Checking...";
      const r = await restore(input.value);
      go.disabled = false;
      if (r?.ok) { msg.textContent = `Welcome back, ${r.username}.`; onRestored?.(); }
      else msg.textContent = RESTORE_ERRORS[r?.error] ?? RESTORE_ERRORS.failed;
    });
    open.replaceWith(input, go, msg);
    input.focus();
  });
  box.append(open);
  return box;
}

export function maintenancePanel(onOpen, label = "SETTINGS", aria = "Settings") {
  ensureCss();
  const b = el("button", "st-panel");
  b.setAttribute("aria-label", aria);
  b.append(el("i"), el("i"), el("span", "", label));
  b.addEventListener("click", (e) => { e.stopPropagation(); onOpen(); });
  return b;
}
