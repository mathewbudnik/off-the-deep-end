// The claim sheet: pick the name the daily board shows. Opens over whatever screen called it.
//   showClaim(root, onClaim, onClose) -> { destroy }   onClaim(name) -> Promise<{ ok } | { error }> (board client's claim)
//   onClose(claimed) runs when the sheet closes, true after a successful claim.
import { ensureStyle, h } from "./lab.js";

export const NAME_RULE = "letters, digits and _ only, 3-16";
export const usernameProblem = (name) => (/^[A-Za-z0-9_]{3,16}$/.test(name) ? null : NAME_RULE);
const ERRORS = { taken: "taken", invalid: NAME_RULE };

const CSS = `
.cl-sheet{position:fixed;inset:0;z-index:20;justify-content:center;gap:12px}
.cl-in{box-sizing:border-box;width:100%;min-height:44px;padding:0 10px;font:inherit;color:var(--fg);background:var(--panel);border:3px solid var(--common);border-radius:0;-webkit-text-stroke:0;text-shadow:none;user-select:text;-webkit-user-select:text}
.cl-err{min-height:22px;text-align:center;color:var(--accent);font-size:18px}`;
let styled = false;

export function showClaim(root, onClaim, onClose) {
  ensureStyle();
  if (!styled && document.head) { styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
  const box = h("div", "dl cl-sheet");
  const input = h("input", "cl-in");
  input.setAttribute("maxlength", "16");
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("autocomplete", "off");
  input.setAttribute("spellcheck", "false");
  input.setAttribute("aria-label", "Username");
  const err = h("div", "cl-err", "");
  const go = h("button", "dl-btn", "Claim");
  go.disabled = true;
  const cancel = h("button", "dl-btn alt", "Not now");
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
  box.append(h("div", "dl-title", "Claim a name"), h("div", "dl-hint", "Shown on the daily board. Name and device stay together."), input, err, go, cancel);
  root.appendChild(box);
  input.focus?.();
  return { destroy: () => box.remove() };
}
