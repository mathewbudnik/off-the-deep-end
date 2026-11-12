// Briefing dossier shown before each dive: dive number, a grey "?" unknown-specimen box (the boss look stays secret), the strain name
// and three hidden layer tiles. The layers and their weaknesses are not shown: the diver finds them on the way down, from the
// specimens and the VULNERABLE / RESISTED reads (docs/2026-11-03-hit-word-deduction-design.md, slice D2). Around it: the subject
// (the diver's idle frame) facing the specimen box, the Gun of the Day card pinned on, today's top three and the streak.
// No DOM access at import time, so Node tests can import this module.
import { diveNumber } from "../daily.js";
import { bossForDay } from "../bosses.js";
import { PALETTE } from "../render/palette.js";
import { STRAIN_NAMES } from "./result.js";
import { ensureStyle, h } from "./lab.js";
import { WEAPONS, WEAPON_NAMES, SHOTGUN_FALLOFF, RIFLE_FALLOFF } from "../shots.js";
import { getSheet } from "../render/assets.js";
import { heroPortrait } from "../render/hero.js";
import { createScene } from "./scene.js";
import { INK, PAPER } from "./lab-type.css.js";

export { diveNumber, gunCard };

export const LAYER_COUNT = 3;
export const TILES_NOTE = "three layers · find them on the way down";

// A grey "unknown specimen" box: the boss stays hidden until its floor.
function unknownBox() {
  const src = getSheet("icons/icon_event_unknown_specimen")?.img?.src; // Gemini's specimen crate, else the grey "?" box
  if (src) { const b = h("div", "dl-brief-unknown"); const i = h("img"); i.src = src; i.alt = ""; i.style.cssText = "width:80px;height:80px;image-rendering:pixelated"; b.appendChild(i); b.setAttribute("aria-label", "Unknown specimen"); return b; }
  const b = h("div", "dl-brief-unknown", "?");
  b.setAttribute("aria-label", "Unknown specimen");
  return b;
}

const CSS = `
.bf-sheet{box-sizing:border-box;padding:16px 18px 14px 30px;display:flex;flex-direction:column;gap:9px;background-color:${PAPER.report};
  background-image:repeating-linear-gradient(180deg,transparent 0 21px,#D9D3E61A 21px 22px);box-shadow:3px 5px 0 #07060F66;font-family:'Special Elite',monospace;color:#2A2340;font-size:13px;line-height:1.35}
.bf-in{animation:bf-in .35s cubic-bezier(.2,1.2,.4,1) both}
@keyframes bf-in{from{translate:0 60px;opacity:0}}
.bf-lbl{font-size:11px;letter-spacing:.12em;color:#6B6480}
.bf-dive{font-family:'Allerta Stencil',monospace;font-size:26px;letter-spacing:.04em;line-height:1}
.bf-strain{font-family:'Allerta Stencil',monospace;font-size:22px;letter-spacing:.05em;color:${INK.red};text-align:center}
.dl-brief-vs{display:flex;align-items:center;justify-content:center;gap:16px;position:relative}
.dl-brief-who{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;letter-spacing:.12em;color:#6B6480}
.dl-brief-hero{width:84px;height:84px;background-repeat:no-repeat;image-rendering:pixelated;animation:dl-brief-bob 2.4s ease-in-out infinite}
@keyframes dl-brief-bob{50%{transform:translateY(-4px)}}
.dl-brief-x{font-family:'Allerta Stencil',monospace;font-size:16px;color:${INK.red}}
.dl-brief-unknown{width:84px;height:84px;display:flex;align-items:center;justify-content:center;font-size:48px;background:#3A3550;color:#C9C3D6;border:2px solid #2A2340;box-shadow:2px 3px 0 #07060F55}
.bf-classified{position:absolute;right:6px;top:4px;padding:1px 6px;border:3px solid ${INK.red};color:${INK.red};font-family:'Allerta Stencil',monospace;font-size:13px;letter-spacing:.08em;transform:rotate(12deg);opacity:.85;animation:bf-stamp .2s .3s ease-out both}
@keyframes bf-stamp{from{transform:rotate(12deg) scale(1.8);opacity:0}}
.dl-brief-tiles{display:flex;flex-direction:column;align-items:center;gap:5px}
.dl-brief-tiles div{display:flex;gap:8px}
.dl-brief-tiles i{font-style:normal;width:58px;padding:2px 0;text-align:center;font-size:16px;border:2px dashed #6B6480;color:#6B6480}
.dl-brief-tiles span{font-size:12px;color:#6B6480}
.dl-brief-reels{display:flex;align-items:center;justify-content:center;gap:6px;font-size:11px;letter-spacing:.12em;color:#6B6480}
.dl-brief-pip{width:12px;height:12px;border:2px solid #2A2340}
.dl-brief-pip.common{background:${PALETTE.loot.common}}.dl-brief-pip.rare{background:${PALETTE.loot.rare}}
.dl-brief-pip.prismatic{background:${PALETTE.loot.prismatic}}.dl-brief-pip.mythic{background:${PALETTE.loot.mythic}}
.dl-brief-gun{position:relative;display:flex;align-items:center;gap:10px;padding:8px 10px;background:${PAPER.tag};border:0;box-shadow:2px 3px 0 #07060F55;transform:rotate(-1.5deg);text-align:left}
.dl-brief-gun::before{content:"";position:absolute;left:50%;top:-5px;width:10px;height:10px;border-radius:50%;background:${INK.red};box-shadow:1px 2px 0 #07060F66}
.dl-brief-gun img,.dl-brief-gun-icon{height:36px;image-rendering:pixelated}
.dl-brief-gun-icon{background-repeat:no-repeat;background-position:0 0;flex-shrink:0}
.dl-brief-gun b{display:block;font-family:'Allerta Stencil',monospace;font-size:16px;color:#2A2340}
.dl-brief-gun span{font-size:12px;color:#4A4360}
.bf-board{border:1.5px solid #2A2340;padding:5px 8px;font-size:12px;line-height:1.35}
.bf-board .bf-row{display:flex;justify-content:space-between}
.bf-streak{font-family:'Gochi Hand',cursive;font-size:18px;color:${INK.green};transform:rotate(-2deg)}
.bf-alt{align-self:center;min-height:44px;padding:0 16px;background:transparent;border:2px dashed #6B6480;color:#4A4360;font-family:'Special Elite',monospace;font-size:14px;cursor:pointer}
.bf-go{margin-top:auto;min-height:52px;border:0;background:${INK.red};color:#F4F1E8;font-family:'Allerta Stencil',monospace;font-size:20px;letter-spacing:.12em;box-shadow:2px 4px 0 #07060F80;cursor:pointer}
.bf-go:active{transform:translate(1px,2px);box-shadow:1px 1px 0 #07060F80}
@media (prefers-reduced-motion: reduce){.bf-in,.bf-classified,.dl-brief-hero{animation:none}}`;

// The range guns state their real range numbers (cycle 2: shots.js rangeMult).
const near = (f) => `x${f.at[0]} up close, x${f.at[1]} far`;
export const GUN_LINE = { pistol: "Slow, heavy plasma bolts", rifle: `A fast stream: ${near(RIFLE_FALLOFF)}`, shotgun: `Six pellets: ${near(SHOTGUN_FALLOFF)}`, sniper: `One heavy round per bolt, through ${WEAPONS.sniper.pierce} foe` };
// The first dive describes the gun in plain words.
const PLAIN_GUN_LINE = { pistol: "An all-rounder. Steady, reliable shots.", rifle: "Fast shots. Stronger at long range.", shotgun: "Six pellets. Strongest up close.", sniper: "Very slow, but every shot hits extremely hard." };
export function gunLine(weapon, { firstDive = false } = {}) {
  if (firstDive && PLAIN_GUN_LINE[weapon]) return PLAIN_GUN_LINE[weapon];
  return GUN_LINE[weapon] ?? GUN_LINE.pistol;
}
const GUN_SPRITE = { pistol: "hero/hero_weapon_plasma_pistol", rifle: "hero/hero_weapon_plasma_rifle", shotgun: "hero/hero_weapon_trench_shotgun", sniper: "hero/hero_weapon_bolt_sniper" };

// The diver holding the Gun of the Day as drawn in the fight, else the old menu pose or idle frame (blank until a sheet loads).
function heroFrame(weapon) {
  const d = h("div", "dl-brief-hero"), art = heroPortrait(weapon);
  if (art) { Object.assign(d.style, { backgroundImage: `url(${art})`, backgroundSize: "contain", backgroundPosition: "center bottom" }); return d; }
  const sh = getSheet(`hero/hero_menu_pose_${weapon}`) ?? getSheet("hero/hero_s0_idle");
  if (sh?.img?.src) Object.assign(d.style, { backgroundImage: `url(${sh.img.src})`, backgroundSize: `${(sh.img.width / sh.frameW) * 96}px 96px` });
  return d;
}

function gunCard(weapon = "pistol", firstDive = false) {
  const card = h("div", "dl-brief-gun"), sh = getSheet(GUN_SPRITE[weapon]);
  if (sh?.img?.src) {
    const fw = sh.frameW || 48, fh = sh.frameH || 24;
    const w = Math.round(36 * (fw / fh));
    const totalW = (sh.img?.width && sh.frameW) ? Math.round((sh.img.width / sh.frameW) * w) : Math.round((sh.frames || 1) * w);
    const icon = h("div", "dl-brief-gun-icon");
    Object.assign(icon.style, {
      width: `${w}px`,
      backgroundImage: `url(${sh.img.src})`,
      backgroundSize: `${totalW}px 36px`
    });
    card.appendChild(icon);
  }
  const t = h("div");
  t.append(h("span", "", "GUN OF THE DAY"), h("b", "", WEAPON_NAMES[weapon] ?? WEAPON_NAMES.pistol), h("span", "", gunLine(weapon, { firstDive })));
  card.appendChild(t);
  return card;
}

// The briefing as a lab dossier on the desk (docs/2026-11-11-polish-audit.md P8; Hades' boss title card, Slay the Spire's daily panel):
// the dive, the subject facing the classified specimen, the strain, its hidden layers, the reel pips, the gun card pinned on,
// and in the space below today's top three (board on) and your streak.
// opts: { firstDive, streakDays (null for none), boardTop (a promise of board rows, or null), onOpen (the sting) }
// onClaim(done): a guest's "Claim a name" before DIVE (Mathew 2026-11-11: name yourself off the bat, so the first run ranks); the caller
// opens the claim sheet and calls done() after a successful claim, which removes the button. The ticket is asked at DIVE, after the claim.
export function showBriefing(root, day, onDive, { firstDive = false, streakDays = null, boardTop = null, onOpen, onClaim } = {}) {
  ensureStyle();
  if (!document.getElementById?.("dl-brief-style")) {
    const s = h("style"); s.id = "dl-brief-style"; s.textContent = CSS;
    (document.head || root).appendChild(s);
  }
  const strain = bossForDay(day.key);
  const scene = createScene(root, { art: "ui/scenes/desk.png", label: "Specimen dossier" });
  const sheet = h("div", "bf-sheet bf-in");
  scene.place(sheet, { x: 28, y: 58, w: 334, h: 760, rot: -0.6 });
  const head = h("div");
  head.append(h("div", "bf-lbl", "STATION 4 · SPECIMEN DOSSIER"), h("div", "bf-dive", `DIVE #${diveNumber(day.key)}`));
  const tiles = h("div", "dl-brief-tiles"), row = h("div");
  for (let i = 0; i < LAYER_COUNT; i++) row.appendChild(h("i", "", "?"));
  tiles.append(row, h("span", "", TILES_NOTE));
  const btn = h("button", "bf-go", "DIVE");
  let done = false;
  btn.addEventListener("click", () => { if (done) return; done = true; onDive(); });
  const vs = h("div", "dl-brief-vs"), who = (el, label) => { const w = h("div", "dl-brief-who"); w.append(el, h("div", "", label)); return w; };
  vs.append(who(heroFrame(day.weapon), "DIVER"), h("div", "dl-brief-x", "VS"), who(unknownBox(), "STRAIN"), h("div", "bf-classified", "CLASSIFIED"));
  // Today's reel rarities, one pip per between-floor reel (League Arena shows the round's rarity up front). Rarity only, never items.
  const reels = h("div", "dl-brief-reels");
  reels.appendChild(h("span", "", "REELS"));
  (day.reelTiers ?? []).forEach((tier, i) => { const p = h("i", `dl-brief-pip ${tier}`); p.setAttribute("aria-label", `Reel ${i + 1}: ${tier}`); reels.appendChild(p); });
  // First dive (Hades-style, flow design §3): name and gun only; the hidden layers and reels wait behind SPECIMEN FILE.
  const file = h("div", "dl-brief-file");
  if (firstDive) {
    const open = h("button", "bf-alt", "SPECIMEN FILE");
    open.addEventListener("click", () => { open.remove(); file.append(tiles, reels); });
    file.appendChild(open);
  } else file.append(tiles, reels);
  file.style.cssText = "display:flex;flex-direction:column;gap:8px";
  sheet.append(head, vs, h("div", "bf-strain", STRAIN_NAMES[strain]), file, gunCard(day.weapon, firstDive));
  if (boardTop) { // filled when the board answers; nothing waits on it
    const board = h("div", "bf-board");
    board.style.display = "none";
    sheet.appendChild(board);
    Promise.resolve(boardTop).then((rows) => {
      if (!rows?.length) return;
      board.append(h("div", "bf-lbl", "TODAY'S BOARD SO FAR"));
      for (const r of rows.slice(0, 3)) { const line = h("div", "bf-row"); line.append(h("span", "", `#${r.position} ${String(r.username).slice(0, 14)}`), h("span", "", r.tier > 6 ? `6/6 +${r.tier - 6}` : `${r.tier}/6`)); board.appendChild(line); }
      board.style.display = "";
    }).catch(() => {});
  }
  if (streakDays) sheet.appendChild(h("div", "bf-streak", streakDays === 1 ? "this dive starts a streak" : `this dive makes ${streakDays} days in a row`));
  if (onClaim) {
    const claim = h("button", "bf-alt", "Claim a name");
    claim.addEventListener("click", () => onClaim(() => claim.remove()));
    sheet.appendChild(claim);
  }
  sheet.appendChild(btn);
  const clip = h("div");
  clip.style.cssText = "pointer-events:none;background:url(assets/ui/scenes/desk_top.png) 0 0/390px 844px no-repeat;image-rendering:pixelated";
  scene.place(clip, { x: 0, y: 0, w: 390, h: 844 });
  onOpen?.();
  return { destroy: () => scene.destroy() };
}
