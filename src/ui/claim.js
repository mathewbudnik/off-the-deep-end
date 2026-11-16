// The claim sheet: pick the name the daily board shows. Opens over whatever screen called it.
//   showClaim(root, onClaim, onClose) -> { destroy }   onClaim(name) -> Promise<{ ok } | { error }> (board client's claim)
//   onClose(claimed) runs when the sheet closes, true after a successful claim.
//   { given }: the name the game gave this guest (viral loop V1); the sheet then swaps it for a chosen one, once.
import { h } from "./lab.js";
import { ensureCss } from "./settings.js";

export const NAME_RULE = "letters, digits and _ only, 3-16";
export const usernameProblem = (name) => (/^[A-Za-z0-9_]{3,16}$/.test(name) ? null : NAME_RULE);
// The names a guest is given at its first dive (viral loop V1): Subject_1234, then with a short tail when that one is taken (3-16 characters).
export function givenNames(subject, rand = Math.random) {
  const tail = () => Array.from({ length: 3 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(rand() * 31)]).join("");
  return [`Subject_${subject}`, `Subject_${subject}_${tail()}`, `Subject_${subject}_${tail()}`];
}
const ERRORS = { taken: "taken", invalid: NAME_RULE, named: "this account already chose its name" };

// On the amber clipboard (settings' sheet and 9-slice): the name goes in a dark metal slot, CLAIM is the green plate.
const CSS = `
.cl-in{box-sizing:border-box;width:100%;min-height:44px;margin-top:8px;padding:0 10px;font:20px VT323,monospace;color:#E8E2CC;background:#23272B;border:0;border-radius:0;box-shadow:inset 0 0 0 2px #07060F,inset 0 3px 0 #3A4148;user-select:text;-webkit-user-select:text}
.cl-err{min-height:20px;margin-top:4px;color:#8A1020;font-family:'Special Elite',monospace;font-size:13px}
.st-done:disabled{filter:grayscale(.7) brightness(.8);cursor:default}`;
let styled = false;

export function showClaim(root, onClaim, onClose, { given = null } = {}) {
  ensureCss();
  if (!styled && document.head) { styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
  const box = h("div", "st-wrap");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Claim a name");
  const sheet = h("div", "st-sheet");
  const input = h("input", "cl-in");
  input.setAttribute("maxlength", "16");
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("autocomplete", "off");
  input.setAttribute("spellcheck", "false");
  input.setAttribute("aria-label", "Username");
  const err = h("div", "cl-err", "");
  const go = h("button", "st-done", given ? "Save" : "Claim");
  go.disabled = true;
  const cancel = h("button", "st-link", "Not now");
  let busy = false;
  const check = () => {
    const name = input.value;
    const bad = name ? usernameProblem(name) : null;
    err.textContent = bad ?? "";
    go.disabled = !name || !!bad || busy;
  };
  input.addEventListener("input", check);
  go.addEventListener("click", async () => {
    if (busy || go.disabled) return;
    busy = true; go.disabled = true; err.textContent = "";
    let r;
    try { r = await onClaim(input.value); } catch { r = { error: "failed" }; }
    busy = false;
    if (r?.ok) { box.remove(); onClose?.(true); return; }
    err.textContent = ERRORS[r?.error] ?? "couldn't reach the board, try again";
    go.disabled = false;
  });
  cancel.addEventListener("click", () => { box.remove(); onClose?.(false); });
  const foot = h("div", "st-foot");
  foot.append(go, cancel);
  sheet.append(h("div", "st-lbl", "Station 4 · form 12 · daily board"), h("div", "st-head", given ? "PICK YOUR NAME" : "CLAIM A NAME"),
    h("div", "", given ? `You dived as ${given}. Pick the name the board shows; you can change it once.` : "Shown on the daily board. Name and device stay together."), input, err, foot);
  box.append(sheet);
  root.appendChild(box);
  input.focus?.();
  return { destroy: () => box.remove() };
}
