// The Archive (lab notebook): shelves of specimen jars, one per catalogue entry. Found entries glow; unfound ones are dark,
// labelled "?" and carry nothing else: no name, recipe or hint (no-signposting rule). Layout: boards/Notebook.dc.html.
//   archiveModel(discoveries, tab, table) -> model (pure, tested)
//   showArchive(root, model, { onTab, onBack }) -> { destroy }
import { AUGMENTS, getAugment } from "../augments.js";
import { BOSS_LAYERS } from "../bosses.js";
import { AUGMENT_ELEMENT_MAP } from "../elements.js";
import { REACTIONS } from "../reactions.js";
import { foundByPct } from "../rarity.js";
import { ELEMENT_COLOUR } from "../render/palette.js";
import { WEAPON_IDS, WEAPON_NAMES } from "../shots.js";
import { GUN_LINE } from "./briefing.js";
import { STRAIN_NAMES } from "./result.js";
import { createScene } from "./scene.js";
import { INK } from "./lab-type.css.js";

export const JARS_PER_PAGE = 12; // three shelves of four
export const TABS = ["reactions", "mutations", "specimens", "guns"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TRIGGER = { onKill: "Kills", onHit: "Hits", onDash: "Dashes" };
const EFFECT = { nova: "set off a blast.", firestorm: "leave fire behind.", lifeNova: "burst into healing.", burst: "burst into shards.", lightning: "throw chain lightning.",
  beam: "fire a beam.", shatter: "shatter frozen foes.", singularity: "open a black hole." };
// What the player reads for each tab and each jar kind; the keys stay the code names.
export const TAB_LABELS = { reactions: "reactions", mutations: "items", specimens: "specimens", guns: "guns" };
export const KIND_LABELS = { reactions: "REACTION", mutations: "ITEM", specimens: "SPECIMEN", guns: "GUN" };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Each tab's catalogue, in a fixed order: { id, kind, prefix, name, recipe, effect, colour }.
function catalogue(tab) {
  if (tab === "reactions") return REACTIONS.map((r) => ({
    id: r.id, kind: "reaction", prefix: "R", name: r.name, colour: r.effect.colour,
    recipe: r.needs.map((id) => getAugment(id)?.name ?? id).join(" + "), effect: `${TRIGGER[r.effect.on] ?? "It"} ${EFFECT[r.effect.effect] ?? "react."}`,
  }));
  if (tab === "mutations") return AUGMENTS.map((a) => ({
    id: a.id, kind: "mutation", prefix: "M", name: a.name.toUpperCase(), recipe: null, effect: a.line, colour: ELEMENT_COLOUR[AUGMENT_ELEMENT_MAP[a.id]] ?? "#7CF5D0",
  }));
  if (tab === "specimens") return Object.keys(BOSS_LAYERS).map((id, i) => ({
    id, kind: "specimen", prefix: "S", name: STRAIN_NAMES[id], recipe: null, effect: BOSS_LAYERS[id].map(cap).join(" → "), colour: ["#8B3FD9", "#FF4D6D", "#7CF5D0"][i],
  }));
  return WEAPON_IDS.map((id) => ({ id, kind: "gun", prefix: "G", name: WEAPON_NAMES[id], recipe: null, effect: GUN_LINE[id], colour: "#F4E04D" }));
}

export function archiveModel(discoveries, tab, table) {
  const cat = catalogue(tab);
  const seen = new Map(discoveries.filter((d) => d.kind === cat[0]?.kind).map((d) => [d.id, d]));
  const jars = cat.map((e, i) => {
    const code = `${e.prefix}-${String(i + 1).padStart(2, "0")}`;
    const d = seen.get(e.id);
    if (!d) return { code, found: false };
    const [, m, day] = d.key.split("-");
    return {
      code, found: true, colour: e.colour, name: e.name, recipe: e.recipe, effect: e.effect,
      firstSeen: `dive ${String(d.dive ?? 0).padStart(3, "0")} · ${Number(day)} ${MONTHS[Number(m) - 1]}`,
      foundBy: e.kind === "reaction" && table && table.reactions[e.id] != null ? foundByPct(e.id, table) : null,
    };
  });
  return { tab, found: jars.filter((j) => j.found).length, total: jars.length, jars };
}

const CSS = `
.ar-tape{border:0;padding:3px 9px;font-family:'Special Elite',monospace;font-size:13px;background:#F4F1E8E6;color:#07060F}
.ar-tape.off{background:#8A86A8B3;color:#1A1745}
.ar-jar{position:absolute;width:52px;height:96px;background:transparent;border:0;padding:0}
.ar-lid{position:absolute;left:4px;top:0;width:44px;height:12px;border:2px solid #07060F;box-sizing:border-box}
.ar-glass{position:absolute;left:0;top:12px;width:52px;height:82px;border:2px solid #07060F;border-radius:8px;box-sizing:border-box;overflow:hidden}
.ar-label{position:absolute;left:8px;top:70px;width:36px;height:14px;font-family:'Special Elite',monospace;font-size:10px;line-height:14px;text-align:center}
.ar-tag{background:#D9C39A;clip-path:polygon(14% 0,100% 0,100% 100%,14% 100%,0 50%);box-shadow:0 6px 0 #07060F55;box-sizing:border-box;padding:12px 16px 10px 64px;display:flex;flex-direction:column;
  font-family:'Special Elite',monospace;color:#2A2340;font-size:13px;line-height:1.4}
.ar-pg{border:0;background:transparent;color:#C9B8FF;font-family:'Special Elite',monospace;font-size:14px;padding:4px 8px;min-width:44px;min-height:44px}
.ar-pg:disabled{opacity:.3}`;
let styled = false;
function ensureCss() { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

function el(tag, cls, text, style) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (style) e.style.cssText = style;
  return e;
}

// A jar drawn in hard-edged boxes: lit glass with the specimen inside, or dark and dusty.
function jar(j) {
  const b = el("button", "ar-jar");
  b.setAttribute("aria-label", j.found ? j.name.toLowerCase() : "Uncatalogued entry");
  const lid = el("div", "ar-lid", null, `background:${j.found ? "#8A86A8" : "#46425F"}`);
  const glass = el("div", "ar-glass", null, j.found ? `background:color-mix(in srgb, ${j.colour} 35%, #15133A);box-shadow:0 0 18px ${j.colour}55` : "background:#1E1C46");
  if (j.found) {
    glass.append(el("div", "", null, `position:absolute;left:2px;right:2px;top:18px;bottom:2px;border-radius:5px;background:color-mix(in srgb, ${j.colour} 70%, #000)`),
      el("div", "", null, `position:absolute;left:16px;top:34px;width:20px;height:20px;border-radius:50%;background:${j.colour}`),
      el("div", "", null, "position:absolute;left:4px;top:6px;width:2px;height:58px;background:#D9FFF35A"));
  } else {
    for (let i = 0; i < 6; i++) glass.appendChild(el("div", "", null, `position:absolute;left:${6 + ((i * 13) % 36)}px;top:${8 + ((i * 23) % 50)}px;width:2px;height:2px;background:#2D2A5C`));
  }
  b.append(lid, glass, el("div", "ar-label", j.found ? j.code : "?", `background:${j.found ? "#F4F1E8" : "#6E6A82"};color:${j.found ? "#2A2340" : "#3A3550"}`));
  return b;
}

// handlers: { onTab(tab), onBack }
export function showArchive(root, m, h = {}) {
  ensureCss();
  const scene = createScene(root, { art: "ui/scenes/archive.png", label: "The Archive" });
  const { place } = scene;
  place(el("div", "", "THE ARCHIVE", "font-family:'Allerta Stencil',monospace;font-size:34px;letter-spacing:.06em;color:#F4F1E8;opacity:.9;text-shadow:2px 3px 0 #07060F"), { x: 20, y: 22, rot: -1 });
  // under the tabs, clear of the title and of the mute button in the top-right corner
  place(el("div", "", `${m.found} of ${m.total} catalogued`, "font-family:'Special Elite',monospace;font-size:12px;line-height:14px;color:#C9B8FF"), { x: 22, y: 96 });
  const tabs = el("div", "", null, "display:flex;gap:8px");
  TABS.forEach((t, i) => {
    const b = el("button", "ar-tape" + (t === m.tab ? "" : " off"), TAB_LABELS[t], `transform:rotate(${[-2, 1, -1, 2][i]}deg)`);
    b.setAttribute("aria-pressed", String(t === m.tab));
    b.addEventListener("click", () => h.onTab?.(t));
    tabs.appendChild(b);
  });
  place(tabs, { x: 20, y: 70, w: 350 });

  let page = 0, slots = [], tag = null;
  const pages = Math.max(1, Math.ceil(m.jars.length / JARS_PER_PAGE));
  const pager = el("div", "", null, "display:flex;align-items:center;gap:4px;font-family:'Special Elite',monospace;font-size:13px;color:#C9B8FF");
  const prev = el("button", "ar-pg", "◀"), next = el("button", "ar-pg", "▶"), label = el("span", "");
  prev.setAttribute("aria-label", "Previous shelf"); next.setAttribute("aria-label", "Next shelf");
  pager.append(prev, label, next);
  if (pages > 1) place(pager, { x: 262, y: 586 });
  place(el("div", "", "dark jars: not yet seen by you", "font-family:'Gochi Hand',cursive;font-size:14px;color:#C9B8FF;opacity:.8"), { x: 20, y: 590, rot: -3 });
  const back = el("button", "ar-pg", "back to lab", "position:absolute;border:2px dashed #8A86A8;color:#C9B8FF");
  back.addEventListener("click", () => h.onBack?.());
  place(back, { x: 20, y: 790 });

  function showTag(j) {
    tag?.remove(); tag = null;
    const t = el("div", "ar-tag");
    t.append(el("div", "", null, "position:absolute;left:22px;top:82px;width:14px;height:14px;border-radius:50%;background:#15133A;box-shadow:inset 0 0 0 2px #8A6E44"),
      el("div", "", `${KIND_LABELS[m.tab]} ${j.code}`, "font-size:11px;letter-spacing:.1em;color:#5A4A30"),
      el("div", "", j.name, "margin-top:3px;font-size:20px;line-height:1.1"));
    if (j.recipe) t.appendChild(el("div", "", j.recipe, "margin-top:6px"));
    t.appendChild(el("div", "", j.effect, j.recipe ? "" : "margin-top:6px"));
    const seen = el("div", "", null, "margin-top:6px;color:#5A4A30");
    seen.append(`First seen ${j.firstSeen}`);
    if (j.foundBy != null) seen.append(el("br"), `Found by ${j.foundBy}% of divers`);
    t.appendChild(seen);
    t.appendChild(el("div", "", "CATALOGUED", `align-self:flex-end;margin-top:auto;padding:2px 8px;border:3px solid ${INK.green};color:${INK.green};font-family:'Allerta Stencil',monospace;font-size:13px;letter-spacing:.06em;transform:rotate(-8deg)`));
    tag = el("div", "", null, "pointer-events:none");
    tag.appendChild(el("div", "", null, "position:absolute;left:150px;top:612px;width:2px;height:24px;background:#C9B8FF88;transform:rotate(18deg);transform-origin:top"));
    const holder = el("div", "", null, "position:absolute;left:34px;top:628px;width:330px;min-height:186px;transform:rotate(-2deg)");
    holder.appendChild(t); t.style.cssText += ";width:100%;min-height:186px;position:relative"; // grows for long effect lines; the stamp follows the text
    tag.appendChild(holder);
    scene.stage.appendChild(tag);
    back.style.display = "none"; // the tag covers the bottom of the room; tapping the open jar again closes it
  }
  function render() {
    for (const s of slots) s.remove();
    slots = [];
    tag?.remove(); tag = null; back.style.display = "";
    label.textContent = `${page + 1}/${pages}`;
    prev.disabled = page === 0; next.disabled = page === pages - 1;
    m.jars.slice(page * JARS_PER_PAGE, (page + 1) * JARS_PER_PAGE).forEach((j, i) => {
      const slot = { x: 26 + (i % 4) * 96, y: 112 + Math.floor(i / 4) * 184 };
      const b = place(jar(j), slot);
      let open = false;
      if (j.found) b.addEventListener("click", () => { open = !open; if (open) showTag(j); else { tag?.remove(); tag = null; back.style.display = ""; } });
      slots.push(b);
    });
  }
  prev.addEventListener("click", () => { page = Math.max(0, page - 1); render(); });
  next.addEventListener("click", () => { page = Math.min(pages - 1, page + 1); render(); });
  render();
  return { destroy: () => scene.destroy() };
}
