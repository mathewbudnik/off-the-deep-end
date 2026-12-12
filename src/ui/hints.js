// First-time hints: a one-line toast at the bottom the first time a player meets a pod, an event type or the boss.
// Never pauses the game. Seen-state lives in storage (hintSeen/markHint), which falls back to memory when the backend throws.
// A queued hint that could not show within HINT_STALE_SECONDS is dropped unseen (it shows the next time), so a toast never lands after its moment;
// clear() drops the current and queued toasts (main.js calls it when the fight hands off to a menu).
import { CHALLENGE_TYPES } from "../challenges.js";
import { TEXT_FONT } from "../render/type.js";
import { createCallouts } from "./callouts.js";

export const HINT_SECONDS = 2.5;
export const HINT_STALE_SECONDS = 3;
export const HINTS = {
  pod: "Swim into a pod: its pick opens when the floor ends",
  boss: "Each boss layer is weak to one element",
  "event:holdZone": "Stay inside the ring until it fills",
  "event:gas": "Gas rises where you stand: swim out of the ring",
  "event:bulkhead": "A door shuts you in: take no hits until it lifts",
  "event:noDash": "Dashing now fails the event",
  "event:untouched": "Take no hits until the timer ends",
  "event:hunt": "Catch the marked one before it escapes",
  "event:frenzy": "Chain kills fast to win",
  "event:collector": "Touch every canister before they fade",
  "event:closeCall": "Kill them from point-blank range",
  "event:keepAway": "Keep enemies off the drone",
  "event:elite": "Elites hit hard. Focus it down",
  "event:vent": "The vent follows you. Stay out of it",
  // First sightings of a system (flow design §3): what it is, once, never what to pick.
  meter: "Hits fill a foe's meter. A full meter sets it off",
  "status:rupture": "Rupture: a full meter tears off a chunk of health",
  "status:toxin": "Toxin: a full meter poisons, then puffs on foes nearby",
  layerBreak: "Layer down. The boss speeds up and calls in grunts",
  frenzy: "Fight For Your Life: no hits land, huge damage, hearts regrow",
  deep: "This deep, every hit cracks the suit for an extra heart",
  // First sighting of each special enemy (cycle 3; Hollow Knight's Hunter's Journal, one line): what it does, in its own words.
  "enemy:lunger": "Lungers shake, then charge in a straight line",
  "enemy:spitter": "Spitters hang back and glow before they shoot",
  "enemy:eel": "Eels lock on, then fire a beam down that line",
  "enemy:puffer": "Puffers swell, then burst a ring of shots",
  "enemy:bloater": "Bloaters burst after they die: back away",
  "enemy:shieldbearer": "Shield-bearers stop darts in front: get behind",
  "enemy:brood": "A Brood hatches swarmers: swim to it",
};
export const INTRODUCED = ["lunger", "spitter", "eel", "puffer", "bloater", "shieldbearer", "brood"];

// Reel lines: a caption under the reel title (the toast sits under menus), once each, never on a card.
export const REEL_NOTES = {
  pip: "The squares are an item's level. One you own goes up",
  reroll: "Reroll deals three new cards of the same rarity",
};
// Which reel line to show, if any: the level squares when an offer is already owned, else the reroll when one is on offer.
export function reelNote({ offers, owned, rerolls = 0 }, seen) {
  if (!seen("pip") && offers.some((id) => (owned.get(id) || 0) > 0)) return "pip";
  if (!seen("reroll") && rerolls > 0 && offers.length) return "reroll";
  return null;
}

// The first-sighting kinds this frame's world shows: a filling status meter, a status going off, a boss layer breaking.
// Reads the events before main.js drains them; UI only, never touches the sim.
export function fightHints(world) {
  const out = [];
  if (world.enemies.some((e) => e.meters && Object.values(e.meters).some((m) => m.v > 0))) out.push("meter");
  for (const st of world.events.status ?? []) if (!out.includes("status:" + st.kind)) out.push("status:" + st.kind);
  if (world.events.layerBreak?.length) out.push("layerBreak");
  for (const type of INTRODUCED) if (world.enemies.some((e) => e.type === type && e.hp > 0)) out.push("enemy:" + type);
  return out;
}
for (const t of CHALLENGE_TYPES) if (!HINTS["event:" + t]) throw new Error("missing hint for " + t);

// z-index 0 keeps the toast under the .dl overlays (z-index 1 in lab.js): it never covers a pick screen's cards. It sits 36px up, clear of the
// PRACTICE · UNRANKED tag (main.js practiceTag: 10px up, ~21px tall), so the two never overlap (viral loop V8).
export const TOAST_BOTTOM = 36;
const STYLE = `position:absolute;left:50%;bottom:calc(${TOAST_BOTTOM}px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:92%;box-sizing:border-box;padding:6px 10px;
  font:400 17px/1.15 ${TEXT_FONT};font-variant-ligatures:none;color:#e8f4f0;background:rgba(10,24,32,.85);border:2px solid #0a1820;text-align:center;pointer-events:none;z-index:0`;

// The toast is one client of the fight's callout channel (callouts.js, viral loop V8): it waits behind a banner and behind the canvas's beats.
// hold(): while true, the next toast waits; poke() (each frame) shows it once the hold ends. channel: a shared createCallouts (main.js
// shares one with the banners); without one the queue makes its own on hold.
export function createHintQueue(root, storage, hold = () => false, channel = createCallouts(root, { hold })) {
  let dead = false;
  return {
    push(kind) {
      if (dead || !HINTS[kind] || storage.hintSeen(kind)) return;
      channel.push({ key: "hint:" + kind, text: HINTS[kind], className: "dl-hint", style: STYLE, seconds: HINT_SECONDS, stale: HINT_STALE_SECONDS, onShow: () => storage.markHint(kind) });
    },
    poke: () => channel.poke(),
    clear: () => channel.clear(),
    destroy() { dead = true; channel.clear(); },
  };
}
