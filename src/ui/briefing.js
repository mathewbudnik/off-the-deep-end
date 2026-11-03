// Briefing card shown before each dive: dive number, a grey "?" unknown-specimen box (the boss look stays secret), the strain name
// and a WEAK TO row: the elements strong against the boss's layers, in layer order (code-drawn circles, no portrait, no emoji).
// This is the only boss hint in the game. Around it: the subject (the diver's idle frame) facing the specimen box, the Gun of the Day card,
// the strain's layer order and a field of rising bubbles, so the card never sits in empty space.
// No DOM access at import time, so Node tests can import this module.
import { diveNumber } from "../daily.js";
import { BOSS_LAYERS, bossForDay } from "../bosses.js";
import { ELEMENTS, calculateDamage } from "../elements.js";
import { PALETTE, ELEMENT_COLOUR } from "../render/palette.js";
import { STRAIN_NAMES } from "./result.js";
import { ensureStyle, h } from "./lab.js";
import { WEAPON_NAMES, SHOTGUN_FALLOFF, RIFLE_FALLOFF } from "../shots.js";
import { getSheet } from "../render/assets.js";

export { diveNumber };

const SVG_NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs) => {
  const e = document.createElementNS ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

// The elements strong against the strain's layers (calculateDamage isStrong, the rule bossLayerMultiplier uses), one group per layer in layer order, de-duplicated.
export function weakElements(strain) {
  const seen = new Set();
  return BOSS_LAYERS[strain].map((layer) => Object.values(ELEMENTS).filter((e) => calculateDamage(e, layer, 1).isStrong && !seen.has(e) && seen.add(e)));
}

// A filled circle in the element's colour with its name under it in caps.
function elementMark(element, small) {
  const r = small ? 11 : 16, d = r * 2 + 4;
  const svg = el("svg", { viewBox: `0 0 ${d} ${d}`, width: d, height: d });
  svg.appendChild(el("circle", { cx: d / 2, cy: d / 2, r, fill: ELEMENT_COLOUR[element], stroke: PALETTE.ink, "stroke-width": 2 }));
  const box = h("div", "dl-brief-el");
  box.setAttribute("data-element", element);
  box.append(svg, h("div", small ? "dl-brief-elname dl-brief-small" : "dl-brief-elname", element.toUpperCase()));
  return box;
}

// A grey "unknown specimen" box: the boss stays hidden until its floor.
function unknownBox() {
  const src = getSheet("icons/icon_event_unknown_specimen")?.img?.src; // Gemini's specimen crate, else the grey "?" box
  if (src) { const b = h("div", "dl-brief-unknown"); const i = h("img"); i.src = src; i.alt = ""; i.style.cssText = "width:80px;height:80px;image-rendering:pixelated"; b.appendChild(i); b.setAttribute("aria-label", "Unknown specimen"); return b; }
  const b = h("div", "dl-brief-unknown", "?");
  b.setAttribute("aria-label", "Unknown specimen");
  return b;
}

const CSS = `
.dl-brief{justify-content:center;align-items:center;gap:18px;text-align:center}
.dl-brief-unknown{width:96px;height:96px;display:flex;align-items:center;justify-content:center;font-size:56px;border-radius:14px;background:#6B6B73;color:${PALETTE.ink};border:4px solid ${PALETTE.ink};box-shadow:3px 3px 0 ${PALETTE.ink}}
.dl-brief-weak{display:flex;flex-direction:column;align-items:center;gap:8px;opacity:0;animation:dl-brief-in .6s ease-out .2s forwards}
.dl-brief-weak-label{font-size:18px;color:${PALETTE.term.dim}}
.dl-brief-els{display:flex;flex-wrap:wrap;gap:14px;justify-content:center}
.dl-brief-el{display:flex;flex-direction:column;align-items:center;gap:4px}
.dl-brief-elname{font-size:16px;color:${PALETTE.term.text}}
.dl-brief-small{font-size:14px}
.dl-brief .dl-btn{min-width:200px;opacity:0;animation:dl-brief-in .6s ease-out .2s forwards}
@keyframes dl-brief-in{to{opacity:1}}
.dl-brief{position:relative;overflow:hidden}
.dl-brief > *{position:relative;z-index:1}
.dl-brief-vs{display:flex;align-items:center;gap:18px}
.dl-brief-file{display:flex;flex-direction:column;align-items:center;gap:18px}
.dl-brief-who{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:15px;color:${PALETTE.term.dim};letter-spacing:.08em}
.dl-brief-hero{width:96px;height:96px;background-repeat:no-repeat;image-rendering:pixelated;animation:dl-brief-bob 2.4s ease-in-out infinite}
@keyframes dl-brief-bob{50%{transform:translateY(-4px)}}
.dl-brief-x{font-size:18px;color:${PALETTE.danger}}
.dl-brief-gun{display:flex;align-items:center;gap:12px;padding:10px 14px;background:${PALETTE.world.plate};border:2px solid ${PALETTE.hero.main};box-shadow:3px 3px 0 ${PALETTE.ink};opacity:0;animation:dl-brief-in .6s ease-out .1s forwards}
.dl-brief-gun img{height:36px;image-rendering:pixelated}
.dl-brief-gun b{display:block;color:${PALETTE.hero.hi};font-size:20px}
.dl-brief-gun span{font-size:15px;color:${PALETTE.term.dim}}
.dl-brief-layers{display:flex;align-items:center;gap:6px;font-size:16px;color:${PALETTE.term.text}}
.dl-brief-layers i{font-style:normal;padding:4px 8px;border:2px solid ${PALETTE.term.dim};box-shadow:2px 2px 0 ${PALETTE.ink}}
.dl-brief-reels{display:flex;align-items:center;gap:6px;font-size:15px;color:${PALETTE.term.dim};letter-spacing:.08em;opacity:0;animation:dl-brief-in .6s ease-out .2s forwards}
.dl-brief-pip{width:14px;height:14px;border:2px solid ${PALETTE.ink};box-shadow:2px 2px 0 ${PALETTE.ink}}
.dl-brief-pip.common{background:${PALETTE.loot.common}}.dl-brief-pip.rare{background:${PALETTE.loot.rare}}
.dl-brief-pip.prismatic{background:${PALETTE.loot.prismatic}}.dl-brief-pip.mythic{background:${PALETTE.loot.mythic}}
.dl-brief-bubble{position:absolute;bottom:-20px;border-radius:50%;border:1px solid ${PALETTE.term.text}55;z-index:0;animation:dl-brief-rise linear infinite}
@keyframes dl-brief-rise{to{transform:translateY(-110vh)}}`;

// The range guns state their real range numbers (cycle 2: shots.js rangeMult).
const near = (f) => `x${f.at[0]} up close, x${f.at[1]} far`;
export const GUN_LINE = { pistol: "Slow, heavy plasma bolts", rifle: `A fast stream: ${near(RIFLE_FALLOFF)}`, shotgun: `Six pellets: ${near(SHOTGUN_FALLOFF)}`, dart: "Steady darts" };
const GUN_SPRITE = { pistol: "hero/hero_weapon_plasma_pistol", rifle: "hero/hero_weapon_plasma_rifle", shotgun: "hero/hero_weapon_trench_shotgun", dart: "hero/hero_weapon_dartgun" };

// The diver holding the Gun of the Day (menu pose), else the first idle frame, as a scaled CSS sprite (blank until the sheet loads).
function heroFrame(weapon) {
  const d = h("div", "dl-brief-hero"), sh = getSheet(`hero/hero_menu_pose_${weapon}`) ?? getSheet("hero/hero_s0_idle");
  if (sh?.img?.src) Object.assign(d.style, { backgroundImage: `url(${sh.img.src})`, backgroundSize: `${(sh.img.width / sh.frameW) * 96}px 96px` });
  return d;
}

function gunCard(weapon = "dart") {
  const card = h("div", "dl-brief-gun"), src = getSheet(GUN_SPRITE[weapon])?.img?.src;
  if (src) { const i = h("img"); i.src = src; i.alt = ""; card.appendChild(i); }
  const t = h("div");
  t.append(h("span", "", "GUN OF THE DAY"), h("b", "", WEAPON_NAMES[weapon] ?? WEAPON_NAMES.dart), h("span", "", GUN_LINE[weapon] ?? GUN_LINE.dart));
  card.appendChild(t);
  return card;
}

// A seeded-looking but fixed field of bubbles (no rng: the layout is the same every day).
function bubbles(box) {
  for (let i = 0; i < 14; i++) {
    const b = h("div", "dl-brief-bubble"), r = 4 + ((i * 7) % 11);
    Object.assign(b.style, { left: `${(i * 37) % 100}%`, width: `${r}px`, height: `${r}px`, animationDuration: `${9 + ((i * 5) % 8)}s`, animationDelay: `-${(i * 13) % 9}s` });
    box.appendChild(b);
  }
}

export function showBriefing(root, day, onDive, { firstDive = false } = {}) {
  ensureStyle();
  if (!document.getElementById?.("dl-brief-style")) {
    const s = h("style"); s.id = "dl-brief-style"; s.textContent = CSS;
    (document.head || root).appendChild(s);
  }
  const strain = bossForDay(day.key);
  const box = h("div", "dl dl-brief");
  const weak = h("div", "dl-brief-weak"), els = h("div", "dl-brief-els");
  weakElements(strain).forEach((group) => els.append(...group.map((e) => elementMark(e, group.length > 1))));
  weak.append(h("div", "dl-brief-weak-label", "WEAK TO"), els);
  const btn = h("button", "dl-btn", "DIVE");
  let done = false;
  btn.addEventListener("click", () => { if (done) return; done = true; onDive(); });
  const vs = h("div", "dl-brief-vs"), who = (el, label) => { const w = h("div", "dl-brief-who"); w.append(el, h("div", "", label)); return w; };
  vs.append(who(heroFrame(day.weapon), "SUBJECT"), h("div", "dl-brief-x", "VS"), who(unknownBox(), "SPECIMEN"));
  const layers = h("div", "dl-brief-layers");
  BOSS_LAYERS[strain].forEach((l, i) => { if (i) layers.appendChild(h("span", "", "›")); layers.appendChild(h("i", "", l.toUpperCase())); });
  // Today's reel rarities, one pip per between-floor reel (League Arena shows the round's rarity up front). Rarity only, never items.
  const reels = h("div", "dl-brief-reels");
  reels.appendChild(h("span", "", "REELS"));
  (day.reelTiers ?? []).forEach((tier, i) => { const p = h("i", `dl-brief-pip ${tier}`); p.setAttribute("aria-label", `Reel ${i + 1}: ${tier}`); reels.appendChild(p); });
  bubbles(box);
  // First dive (Hades-style, flow design §3): name and gun only; the layers, weaknesses and reels wait behind SPECIMEN FILE.
  const file = h("div", "dl-brief-file");
  if (firstDive) {
    const open = h("button", "dl-btn alt", "SPECIMEN FILE");
    open.addEventListener("click", () => { open.remove(); file.append(layers, weak, reels); });
    file.appendChild(open);
  } else file.append(layers, weak, reels);
  box.append(h("div", "dl-title", `DIVE #${diveNumber(day.key)}`), vs, h("div", "dl-title", STRAIN_NAMES[strain]), file, gunCard(day.weapon), btn);
  root.appendChild(box);
  return { destroy: () => box.remove() };
}
