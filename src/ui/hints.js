// First-time hints: a one-line toast at the bottom the first time a player meets a pod, an event type or the boss.
// Never pauses the game. Seen-state lives in storage (hintSeen/markHint), which falls back to memory when the backend throws.
// A queued hint that could not show within HINT_STALE_SECONDS is dropped unseen (it shows the next time), so a toast never lands after its moment;
// clear() drops the current and queued toasts (main.js calls it when the fight hands off to a menu).
import { CHALLENGE_TYPES } from "../challenges.js";
import { TEXT_FONT } from "../render/type.js";

export const HINT_SECONDS = 2.5;
export const HINT_STALE_SECONDS = 3;
export const HINTS = {
  pod: "Swim into a supply pod for a free pick",
  boss: "Each boss layer is weak to one element",
  "event:holdZone": "Stay inside the ring until it fills",
  "event:noDash": "Dashing now fails the event",
  "event:untouched": "Take no hits until the timer ends",
  "event:hunt": "Catch the marked one before it escapes",
  "event:frenzy": "Chain kills fast to win",
  "event:collector": "Touch every canister before they fade",
  "event:closeCall": "Kill them from point-blank range",
  "event:keepAway": "Keep enemies off the drone",
  "event:elite": "Elites hit hard. Focus it down",
  "event:vent": "The vent slows you. Swim out of it",
};
for (const t of CHALLENGE_TYPES) if (!HINTS["event:" + t]) throw new Error("missing hint for " + t);

// z-index 0 keeps the toast under the .dl overlays (z-index 1 in lab.js): it never covers a pick screen's cards.
const STYLE = `position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:92%;box-sizing:border-box;padding:6px 10px;
  font:400 17px/1.15 ${TEXT_FONT};font-variant-ligatures:none;color:#e8f4f0;background:rgba(10,24,32,.85);border:2px solid #0a1820;text-align:center;pointer-events:none;z-index:0`;

export function createHintQueue(root, storage) {
  const pending = [];
  let current = null, el = null, timer = null, dead = false;

  function next() {
    while (pending.length && Date.now() - pending[0].at > HINT_STALE_SECONDS * 1000) pending.shift();
    if (dead || current || !pending.length) return;
    current = pending.shift().kind;
    storage.markHint(current);
    el = (root.ownerDocument ?? document).createElement("div");
    el.className = "dl-hint";
    el.style.cssText = STYLE;
    el.textContent = HINTS[current];
    root.appendChild(el);
    timer = setTimeout(() => { el.remove(); el = null; current = null; timer = null; next(); }, HINT_SECONDS * 1000);
  }

  return {
    push(kind) {
      if (dead || !HINTS[kind] || kind === current || pending.some((p) => p.kind === kind) || storage.hintSeen(kind)) return;
      pending.push({ kind, at: Date.now() });
      next();
    },
    clear() {
      pending.length = 0;
      if (timer) clearTimeout(timer);
      if (el) el.remove();
      el = null; current = null; timer = null;
    },
    destroy() {
      dead = true;
      this.clear();
    },
  };
}
