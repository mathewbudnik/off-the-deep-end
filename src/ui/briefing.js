// Briefing dossier shown before each dive: dive number, a grey "?" unknown-specimen box (the boss look stays secret), the strain name
// and three hidden layer tiles. The layers and their weaknesses are not shown: the diver finds them on the way down, from the
// specimens and the VULNERABLE / RESISTED reads (docs/2026-11-03-hit-word-deduction-design.md, slice D2). Around it: the subject
// (the diver's idle frame) facing the specimen box, the Gun of the Day card pinned on, today's top three and the streak.
// No DOM access at import time, so Node tests can import this module.
import { diveNumber, featuredOf, dayName } from "../daily.js";
import { QUIET_EVERY, ruleOf } from "../rules.js";
import { getAugment } from "../augments.js";
import { bossForDay } from "../bosses.js";
import { PALETTE } from "../render/palette.js";
import { STRAIN_NAMES } from "./result.js";
import { ensureStyle, h, codeTile, isCode } from "./lab.js";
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
  const sealed = getSheet("ui/dossier/sealed")?.img; // Gemini's frosted, taped canister (2026-11-12)
  const src = sealed?.src ?? getSheet("icons/icon_event_unknown_specimen")?.img?.src; // else the specimen crate, else the grey "?" box
  if (src) { const b = h("div", "dl-brief-unknown"); const i = h("img"); i.src = src; i.alt = ""; i.style.cssText = sealed ? `width:${sealed.width}px;height:${sealed.height}px;image-rendering:pixelated` : "width:80px;height:80px;image-rendering:pixelated"; b.appendChild(i); b.setAttribute("aria-label", "Unknown specimen"); return b; }
  const b = h("div", "dl-brief-unknown", "?");
  b.setAttribute("aria-label", "Unknown specimen");
  return b;
}

const CSS = `
.bf-sheet{box-sizing:border-box;padding:4px 10px 8px;display:flex;flex-direction:column;gap:8px;font-family:VT323,monospace;color:#C9D6D2;font-size:17px;line-height:1.1}
.bf-in{animation:bf-in .35s cubic-bezier(.2,1.2,.4,1) both}
@keyframes bf-in{from{translate:0 60px;opacity:0}}
.bf-lbl{font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.12em;color:#9FB3AE}
.bf-dive{font-family:'Allerta Stencil',monospace;font-size:28px;letter-spacing:.04em;line-height:1;color:#F4F1E8;text-shadow:2px 2px 0 #07060F}
.bf-strain{font-family:'Allerta Stencil',monospace;font-size:24px;letter-spacing:.05em;color:#FF4058;text-align:center;text-shadow:0 0 8px #FF405888,2px 2px 0 #07060F}
.dl-brief-vs{display:flex;align-items:center;justify-content:center;gap:12px;position:relative}
.dl-brief-who{display:flex;flex-direction:column;align-items:center;gap:2px;font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.12em;color:#9FB3AE}
.bf-frame{box-sizing:border-box;width:104px;height:100px;display:flex;align-items:center;justify-content:center;border:14px solid transparent;border-image:url(assets/ui/parts/portrait_frame.png) 14 fill / 14px stretch;image-rendering:pixelated}
.dl-brief-hero{width:84px;height:84px;background-repeat:no-repeat;image-rendering:pixelated;animation:dl-brief-bob 2.4s ease-in-out infinite}
@keyframes dl-brief-bob{50%{transform:translateY(-4px)}}
.dl-brief-x{font-family:'Allerta Stencil',monospace;font-size:18px;color:#FF4058}
.dl-brief-unknown{width:72px;height:72px;display:flex;align-items:center;justify-content:center;font-family:'Allerta Stencil',monospace;font-size:44px;color:#F4C542}
.bf-classified{position:absolute;right:0;top:-2px;padding:1px 6px;border:3px solid #FF4058;color:#FF4058;font-family:'Allerta Stencil',monospace;font-size:13px;letter-spacing:.08em;transform:rotate(12deg);opacity:.9;animation:bf-stamp .2s .3s ease-out both}
@keyframes bf-stamp{from{transform:rotate(12deg) scale(1.8);opacity:0}}
.dl-brief-tiles{display:flex;flex-direction:column;align-items:center;gap:4px}
.dl-brief-tiles div{display:flex;gap:6px}
.dl-brief-tiles i{font-style:normal;width:90px;height:27px;line-height:27px;text-align:center;font-family:'Allerta Stencil',monospace;font-size:15px;color:#E0A82E;text-shadow:1px 1px 0 #07060F;background:url(assets/ui/dossier/slot_shut.png) 0 0/90px 27px no-repeat;image-rendering:pixelated} /* Gemini's shut slot plates */
.dl-brief-tiles span{font-size:15px;color:#9FB3AE}
.dl-brief-reels{display:flex;align-items:center;justify-content:center;gap:6px;font-family:'Allerta Stencil',monospace;font-size:12px;letter-spacing:.12em;color:#9FB3AE}
.dl-brief-pip{position:relative;width:14px;height:14px;background:url(assets/ui/dossier/pip_on.png) 0 0/14px 14px no-repeat;image-rendering:pixelated;filter:drop-shadow(0 0 4px var(--c))}
.dl-brief-pip::after{content:"";position:absolute;inset:2px;border-radius:50%;background:var(--c);mix-blend-mode:multiply} /* Gemini's lamp, lit in the reel's rarity */
.dl-brief-pip.common{--c:${PALETTE.loot.common}}.dl-brief-pip.rare{--c:${PALETTE.loot.rare}}
.dl-brief-pip.prismatic{--c:${PALETTE.loot.prismatic}}.dl-brief-pip.mythic{--c:${PALETTE.loot.mythic}}
.bf-feat{display:flex;flex-direction:column;align-items:center;gap:4px}
.bf-feat-name{font-family:'Allerta Stencil',monospace;font-size:16px;letter-spacing:.06em;color:#F4C542;text-shadow:2px 2px 0 #07060F}
.bf-feat-row{display:flex;justify-content:center;gap:8px}
.bf-rule-line{font-size:17px;line-height:1.05;text-align:center;color:#C9D6D2}
.bf-rule-head{display:flex;align-items:center;gap:8px}
.bf-rule-icon{width:32px;height:32px;image-rendering:pixelated;flex:none}
.bf-feat-row div{display:flex;flex-direction:column;align-items:center;width:96px;font-size:15px;line-height:1;text-align:center;color:#C9D6D2}
.bf-feat-row img{width:32px;height:32px;image-rendering:pixelated}
.dl-brief-gun{position:relative;display:flex;align-items:center;gap:10px;padding:2px 4px;border:14px solid transparent;border-image:url(assets/ui/parts/gun_card.png) 16 fill / 14px stretch;image-rendering:pixelated;text-align:left}
.dl-brief-gun img,.dl-brief-gun-icon{height:36px;image-rendering:pixelated}
.dl-brief-gun-icon{background-repeat:no-repeat;background-position:0 0;flex-shrink:0}
.dl-brief-gun b{display:block;font-family:'Allerta Stencil',monospace;font-size:16px;color:#F4F1E8}
.dl-brief-gun span{font-size:16px;color:#9FE8E0}
.bf-board{padding:2px 6px;border:10px solid transparent;border-image:url(assets/ui/parts/lcd.png) 10 fill / 10px stretch;image-rendering:pixelated;font-size:17px;line-height:1.05;color:#1C2A10}
.bf-board .bf-lbl{color:#2C3A1C}
.bf-board .bf-row{display:flex;justify-content:space-between}
.bf-streak{font-family:'Gochi Hand',cursive;font-size:19px;color:#5FE08A;transform:rotate(-2deg);text-align:center}
.bf-alt{align-self:center;min-height:40px;padding:0 18px;border:10px solid transparent;border-image:url(assets/ui/parts/file_btn_up.png) 10 fill / 10px stretch;image-rendering:pixelated;background:transparent;color:#E8FFFA;font-family:'Allerta Stencil',monospace;font-size:14px;letter-spacing:.08em;cursor:pointer;text-shadow:1px 1px 0 #07060F}
.bf-alt:active{border-image-source:url(assets/ui/parts/file_btn_down.png)}
.bf-go{border:0;padding:0 0 4px;background:url(assets/ui/parts/dive_bar_up.png) center/315px 96px no-repeat;image-rendering:pixelated;color:#FFE8EC;font-family:'Allerta Stencil',monospace;font-size:24px;letter-spacing:.16em;text-shadow:2px 2px 0 #5A0F1F;cursor:pointer}
.bf-go:active{background-image:url(assets/ui/parts/dive_bar_down.png);padding-top:4px}
@media (prefers-reduced-motion: reduce){.bf-in,.bf-classified,.dl-brief-hero{animation:none}}`;

// The range guns state their real range numbers (cycle 2: shots.js rangeMult).
const near = (f) => `x${f.at[0]} up close, x${f.at[1]} far`;
export const GUN_LINE = { pistol: "Fires in quick bursts, then has a reload", rifle: `A fast stream: ${near(RIFLE_FALLOFF)}`, shotgun: `Six pellets: ${near(SHOTGUN_FALLOFF)}`, sniper: `One heavy round per bolt, through ${WEAPONS.sniper.pierce} foe` };
// The first dive describes the gun in plain words.
const PLAIN_GUN_LINE = { pistol: "Fires in quick bursts, then has a reload.", rifle: "Fast shots. Stronger at long range.", shotgun: "Six pellets. Strongest up close.", sniper: "Very slow, but every shot hits extremely hard." };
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

// The day's featured items (S7; Slay the Spire's daily modifiers): the day's name and the three items, icon and name only.
// They turn up more often today; the block says which, never which to take.
export function featuredBlock(day) {
  const box = h("div", "bf-feat"), row = h("div", "bf-feat-row");
  box.setAttribute("aria-label", "Featured today");
  for (const id of featuredOf(day)) {
    const cell = h("div"), src = getSheet(`icons/icon_${id}`)?.img?.src;
    if (src) { const i = h("img"); i.src = src; i.alt = ""; cell.appendChild(i); } else if (isCode(getAugment(id).icon)) cell.appendChild(codeTile(id)); // placeholder until its icon lands
    cell.appendChild(h("span", "", getAugment(id).name));
    row.appendChild(cell);
  }
  box.append(h("div", "bf-lbl", "FEATURED TODAY"), h("div", "bf-feat-name", dayName(day).toUpperCase()), row);
  return box;
}

// Today's rule (docs/2026-11-16-daily-rule-design.md, slice R2): its name and one line, read once before the dive (Slay the Spire shows its
// daily modifiers only at the start). A quiet day says so. Nothing for the orientation tank or practice before the first daily dive.
// Shown on every dive, the first included: unlike the featured items, the rule changes the run whether or not you read it.
export function ruleModel(day) {
  const r = ruleOf(day), n = diveNumber(day.key);
  if (r) return { name: r.name, line: r.line, icon: `assets/ui/rules/${r.id.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase())}.png` }; // Gemini's rule icons (longChain -> long_chain)
  return n >= 1 && n % QUIET_EVERY === 0 ? { name: "QUIET DAY", line: "No rule today." } : null;
}
export function ruleBlock(day) {
  const m = ruleModel(day);
  if (!m) return null;
  const box = h("div", "bf-feat bf-rule");
  box.setAttribute("aria-label", `Today's rule: ${m.name}. ${m.line}`);
  let name = h("div", "bf-feat-name", m.name);
  if (m.icon) {
    const icon = h("img", "bf-rule-icon");
    icon.src = m.icon; icon.alt = ""; icon.onerror = () => icon.remove(); // decorative: the name says it; a missing file leaves the text
    const head = h("div", "bf-rule-head"); head.append(icon, name); name = head;
  }
  box.append(h("div", "bf-lbl", "TODAY'S RULE"), name, h("div", "bf-rule-line", m.line));
  return box;
}

// The briefing as a lab dossier on the desk (docs/2026-11-11-polish-audit.md P8; Hades' boss title card, Slay the Spire's daily panel):
// the dive, the subject facing the classified specimen, the strain, its hidden layers, the reel pips, the gun card pinned on,
// and in the space below today's top three (board on) and your streak.
// opts: { firstDive, streakDays (null for none), boardTop (a promise of board rows, or null), onOpen (the sting) }
// onClaim(done): a guest's "Claim a name" before DIVE (Mathew 2026-11-11: name yourself off the bat, so the first run ranks); the caller
// opens the claim sheet and calls done() after a successful claim, which removes the button. The ticket is asked at DIVE, after the claim.
export function showBriefing(root, day, onDive, { firstDive = false, featured = true, streakDays = null, boardTop = null, onOpen, onClaim, onLab } = {}) {
  ensureStyle();
  if (!document.getElementById?.("dl-brief-style")) {
    const s = h("style"); s.id = "dl-brief-style"; s.textContent = CSS;
    (document.head || root).appendChild(s);
  }
  const strain = bossForDay(day.key);
  const scene = createScene(root, { art: "ui/scenes/dossier.png", label: "Specimen dossier" });
  const sheet = h("div", "bf-sheet bf-in dl-scroll");
  scene.place(sheet, { x: 26, y: 86, w: 338, h: 576 }); // the dark board's face (ui/scenes/dossier.png, Gemini 2026-11-11)
  const head = h("div");
  head.append(h("div", "bf-lbl", "STATION 4 · SPECIMEN DOSSIER"), h("div", "bf-dive", diveNumber(day.key) >= 1 ? `DIVE #${diveNumber(day.key)}` : "PRACTICE"));
  const tiles = h("div", "dl-brief-tiles"), row = h("div");
  for (let i = 0; i < LAYER_COUNT; i++) row.appendChild(h("i", "", "?"));
  tiles.append(row, h("span", "", TILES_NOTE));
  const btn = h("button", "bf-go", "DIVE");
  let done = false;
  btn.addEventListener("click", () => { if (done) return; done = true; onDive(); });
  const vs = h("div", "dl-brief-vs"), who = (el, label) => { const w = h("div", "dl-brief-who"); w.append(el, h("div", "", label)); return w; };
  const framed = (el) => { const f = h("div", "bf-frame"); f.appendChild(el); return f; };
  vs.append(who(framed(heroFrame(day.weapon)), "DIVER"), h("div", "dl-brief-x", "VS"), who(framed(unknownBox()), "STRAIN"), h("div", "bf-classified", "CLASSIFIED"));
  // Today's reel rarities, one pip per between-floor reel (League Arena shows the round's rarity up front). Rarity only, never items.
  const reels = h("div", "dl-brief-reels");
  reels.appendChild(h("span", "", "REELS"));
  (day.reelTiers ?? []).forEach((tier, i) => { const p = h("i", `dl-brief-pip ${tier}`); p.setAttribute("aria-label", `Reel ${i + 1}: ${tier}`); reels.appendChild(p); });
  // First dive (Hades-style, flow design §3): name and gun only; the hidden layers and reels wait behind SPECIMEN FILE. The featured
  // items wait for a first clear (viral loop V7: disclosure.js), when the build they nudge toward means something.
  const file = h("div", "dl-brief-file"), more = () => [tiles, reels, ...(featured ? [featuredBlock(day)] : [])];
  if (firstDive) {
    const open = h("button", "bf-alt", "SPECIMEN FILE");
    open.addEventListener("click", () => { open.remove(); file.append(...more()); });
    file.appendChild(open);
  } else file.append(...more());
  file.style.cssText = "display:flex;flex-direction:column;gap:8px";
  sheet.append(head, vs, h("div", "bf-strain", STRAIN_NAMES[strain]), ...[ruleBlock(day)].filter(Boolean), file, gunCard(day.weapon, firstDive));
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
  scene.place(btn, { x: 38, y: 709, w: 315, h: 96 }); // the red bar in the plate's socket
  if (onLab) { // the way into the lab (home: settings, practice, the file) from the page's first screen (daily cut step 5)
    const back = h("button", "bf-alt bf-lab", "LAB");
    back.setAttribute("aria-label", "Open the lab");
    back.addEventListener("click", () => { if (!done) onLab(); });
    scene.place(back, { x: 26, y: 28, w: 96, h: 48 });
  }
  onOpen?.();
  return { destroy: () => scene.destroy() };
}
