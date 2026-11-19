// The watch screens (viral loop V3): a run played back in the real renderer, with a bar over it, a card for each pick, and an end card
// that turns watching into diving (Spelunky's daily: you watch a friend's run, then you want the same seed). Models are pure (tested).
//   pickCard(action, arg, game) -> { title, offers: [{ id, name, picked }] } | null   (null: an action with nothing to show; a door has no icon)
//   endModel(meta, result, mine, { today }) -> { name, line, vs, turn }   mine: the viewer's own result for that day, or null
//   showWatchBar(root, { name, dive }, { onSpeed, onSkip, onExit }) -> { setSpeed(n), hide(on), destroy }   (hidden while a clip records)
//   showPickCard(root, model) -> { destroy }    showWatchEnd(root, model, { onTurn, onAgain, onClip, onExit }) -> { destroy }
//   showWatchNote(root, { title, text, cta }, { onGo, onExit }) -> { destroy }   (dive first, an old sim, a run that's gone)
import { getAugment } from "../augments.js";
import { DOORS } from "../doors.js";
import { labDepth } from "../depth.js";
import { formatTime, codeTile, isCode } from "./lab.js";
import { getSheet } from "../render/assets.js";
import { ensureLabType, CRT } from "./lab-type.css.js";

const TITLES = { release: "FIRST PICK", takePick: "POD", takeReward: "BOSS REWARD" };
export function pickCard(action, arg, game) {
  const offers = action === "release" ? game.day.draft : action === "takePick" ? game.world?.pendingPick?.offers
    : action === "takeReel" ? game.reelOffers : action === "takeReward" ? game.rewardOffers : null;
  if (action === "takeDoor" && game.doors) return { title: `DOOR TO DEPTH ${game.world.tier + 1}`, offers: game.doors.map((k, i) => ({ id: "door_" + k, name: DOORS[k].name, picked: i === (arg === 1 ? 1 : 0) })), skipped: false };
  if (!offers) return action === "chooseEndless" ? { title: arg ? "ON INTO ENDLESS" : "FILED AT THE BOSS", offers: [] } : null;
  const title = action === "takeReel" ? `DECK ${game.world.tier} REEL` : TITLES[action];
  return { title, offers: offers.map((id) => ({ id, name: getAugment(id)?.name ?? id, picked: id === arg })), skipped: arg == null };
}

const outcome = (r) => (r.cleared ? `${labDepth(r)} in ${formatTime(r.clearTime ?? 0)}` : labDepth(r));
export function endModel(meta, result, mine = null, { today } = {}) {
  const line = result ? (result.cleared ? `broke it: ${outcome(result)}` : `reached ${outcome(result)}`) : "the log ends here";
  const vs = mine && result ? `you ${outcome(mine)} · ${meta.username} ${outcome(result)}` : null;
  return { name: meta.username, line, vs, turn: meta.day === today && !mine };
}

const CSS = `
.wt-bar{position:fixed;left:0;right:0;bottom:0;z-index:30;display:flex;align-items:center;gap:8px;padding:10px 10px calc(8px + env(safe-area-inset-bottom));background:linear-gradient(#07060F00,#07060FE6 40%);font:18px VT323,monospace;color:${CRT};pointer-events:auto}
.wt-bar b{font:13px 'Allerta Stencil',monospace;letter-spacing:.08em;color:#F4F1E8}
.wt-bar .wt-who{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wt-btn{min-width:44px;min-height:36px;padding:0 10px;background:#07060FB3;border:2px solid ${CRT};color:${CRT};font:18px VT323,monospace;cursor:pointer}
.wt-card{position:fixed;left:50%;top:42%;z-index:31;transform:translate(-50%,-50%);width:min(340px,92vw);padding:12px;background:#07060FE6;border:2px solid ${CRT};font:18px VT323,monospace;color:#C9D6D2;text-align:center;animation:wt-in .18s ease-out both;pointer-events:none}
.wt-card h3{margin:0 0 8px;font:16px 'Allerta Stencil',monospace;letter-spacing:.1em;color:#F4E04D}
.wt-offers{display:flex;justify-content:center;gap:8px}
.wt-offer{width:96px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 2px;border:2px solid #3A4148;opacity:.45;line-height:1}
.wt-offer.on{opacity:1;border-color:${CRT};box-shadow:0 0 12px ${CRT}88}
.wt-offer img{width:32px;height:32px;image-rendering:pixelated}
.wt-end{pointer-events:auto;top:auto;bottom:calc(72px + env(safe-area-inset-bottom));transform:translateX(-50%)}
.wt-end .wt-big{font:24px 'Allerta Stencil',monospace;color:#F4F1E8;margin:4px 0}
.wt-end .wt-go{display:block;width:100%;min-height:48px;margin-top:10px;background:#D8263C;border:0;color:#FFE8EC;font:20px 'Allerta Stencil',monospace;letter-spacing:.12em;cursor:pointer}
.wt-end .wt-row{display:flex;gap:8px;margin-top:8px}.wt-end .wt-row .wt-btn{flex:1}
@keyframes wt-in{from{opacity:0;transform:translate(-50%,-46%)}}
@media (prefers-reduced-motion: reduce){.wt-card{animation:none}}`;
let styled = false;
function ensureCss() { ensureLabType(); if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function btn(text, onClick, cls = "wt-btn") { const b = el("button", cls, text); b.addEventListener("click", onClick); return b; }

export function showWatchBar(root, { name, dive }, { onSpeed, onSkip, onExit }) {
  ensureCss();
  const bar = el("div", "wt-bar");
  const who = el("div", "wt-who");
  who.append(el("b", "", "WATCHING "), `${name} · dive ${dive}`);
  const speed = btn("1x", () => onSpeed?.());
  speed.setAttribute("aria-label", "Playback speed");
  const skip = btn("end ›", () => onSkip?.());
  skip.setAttribute("aria-label", "Skip to the end");
  const exit = btn("×", () => onExit?.());
  exit.setAttribute("aria-label", "Stop watching");
  bar.append(who, speed, skip, exit);
  root.appendChild(bar);
  return { setSpeed: (n) => { speed.textContent = `${n}x`; }, hide: (on) => { bar.style.display = on ? "none" : ""; }, destroy: () => bar.remove() };
}

export function showPickCard(root, m) {
  ensureCss();
  const card = el("div", "wt-card");
  card.setAttribute("role", "status");
  card.appendChild(el("h3", "", m.title));
  if (m.offers.length) {
    const row = el("div", "wt-offers");
    for (const o of m.offers) {
      const cell = el("div", "wt-offer" + (o.picked ? " on" : ""));
      const src = getSheet(`icons/icon_${o.id}`)?.img?.src;
      if (src) { const i = el("img"); i.src = src; i.alt = ""; cell.appendChild(i); } else if (isCode(getAugment(o.id)?.icon)) cell.appendChild(codeTile(o.id)); // placeholder until its icon lands
      cell.appendChild(el("span", "", o.name));
      row.appendChild(cell);
    }
    card.appendChild(row);
    if (m.skipped) card.appendChild(el("div", "", "skipped"));
  }
  root.appendChild(card);
  return { destroy: () => card.remove() };
}

export function showWatchEnd(root, m, { onTurn, onAgain, onClip, onExit }) {
  ensureCss();
  const card = el("div", "wt-card wt-end");
  card.append(el("h3", "", m.name), el("div", "wt-big", m.line));
  if (m.vs) card.appendChild(el("div", "", m.vs));
  card.appendChild(btn(m.turn ? "YOUR TURN" : "BACK TO THE LAB", () => (m.turn ? onTurn : onExit)?.(), "wt-go"));
  const row = el("div", "wt-row");
  row.appendChild(btn("watch again", () => onAgain?.()));
  if (onClip) row.appendChild(btn("save clip", () => onClip()));
  card.appendChild(row);
  root.appendChild(card);
  return { destroy: () => card.remove() };
}

export function showWatchNote(root, { title, text, cta }, { onGo, onExit }) {
  ensureCss();
  const card = el("div", "wt-card wt-end");
  card.append(el("h3", "", title), el("div", "", text), btn(cta, () => onGo?.(), "wt-go"));
  if (onExit) card.appendChild(btn("back to the lab", () => onExit(), "wt-btn"));
  root.appendChild(card);
  return { destroy: () => card.remove() };
}
