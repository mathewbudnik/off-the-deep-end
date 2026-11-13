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
const SHELF_TOPS = [206, 403, 610]; // the top edge of each shelf on ui/scenes/archive.png (Gemini 2026-11-12)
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
.ar-tape.off{background:#5F7A78B3;color:#0B1A18}
.ar-jar{position:absolute;width:52px;height:104px;background:transparent;border:0;padding:0;image-rendering:pixelated}
.ar-jar>img{position:absolute;left:10px;bottom:0;width:32px;image-rendering:pixelated;pointer-events:none}
.ar-tint{position:absolute;left:15px;top:13px;width:22px;height:73px;mix-blend-mode:multiply;pointer-events:none}
.ar-blob{position:absolute;left:18px;top:38px;width:16px;height:16px;border-radius:50%;pointer-events:none}
.ar-label{position:absolute;left:14px;top:87px;width:24px;height:11px;font-family:VT323,monospace;font-size:11px;line-height:11px;text-align:center;color:#E8E2CC;text-shadow:1px 1px 0 #07060F;pointer-events:none}
.ar-tag{background:#D9C39A;clip-path:polygon(14% 0,100% 0,100% 100%,14% 100%,0 50%);box-shadow:0 6px 0 #07060F55;box-sizing:border-box;padding:12px 16px 10px 64px;display:flex;flex-direction:column;
  font-family:'Special Elite',monospace;color:#2A2340;font-size:13px;line-height:1.4}
.ar-pg{border:0;background:transparent;color:#B8E8DA;font-family:'Special Elite',monospace;font-size:14px;padding:4px 8px;min-width:44px;min-height:44px}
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

// A jar from Gemini's sheet (ui/archive/jar_*.png, 2026-11-12): lit glass tinted with the entry's colour and the specimen
// inside, or dark and dusty. open swaps in the jar with its lid lifted (the entry's tag is showing).
const IMG = (name) => `assets/ui/archive/${name}.png`;
function jar(j) {
  const b = el("button", "ar-jar");
  b.setAttribute("aria-label", j.found ? j.name.toLowerCase() : "Uncatalogued entry");
  const img = el("img");
  img.src = IMG(j.found ? "jar_lit" : "jar_dark");
  img.alt = "";
  b.append(img);
  if (j.found) b.append(el("div", "ar-tint", null, `background:${j.colour};opacity:.75`), el("div", "ar-blob", null, `background:${j.colour};box-shadow:0 0 10px ${j.colour}`));
  b.append(el("div", "ar-label", j.found ? j.code : "?"));
  b.style.filter = j.found ? `drop-shadow(0 0 8px ${j.colour}66)` : "";
  b.setOpen = (open) => {
    img.src = IMG(open ? "jar_open" : "jar_lit");
    for (const c of b.children) if (c !== img) c.style.display = open ? "none" : "";
  };
  return b;
}

// handlers: { onTab(tab), onBack }
export function showArchive(root, m, h = {}) {
  ensureCss();
  const scene = createScene(root, { art: "ui/scenes/archive.png", label: "The Archive" });
  const { place } = scene;
  place(el("div", "", "THE ARCHIVE", "font-family:'Allerta Stencil',monospace;font-size:34px;letter-spacing:.06em;color:#F4F1E8;opacity:.9;text-shadow:2px 3px 0 #07060F"), { x: 20, y: 22, rot: -1 });
  // under the tabs, clear of the title and of the mute button in the top-right corner
  place(el("div", "", `${m.found} of ${m.total} catalogued`, "font-family:'Special Elite',monospace;font-size:12px;line-height:14px;color:#B8E8DA;text-shadow:1px 1px 0 #07060F"), { x: 22, y: 96 });
  const tabs = el("div", "", null, "display:flex;gap:8px");
  TABS.forEach((t, i) => {
    const b = el("button", "ar-tape" + (t === m.tab ? "" : " off"), TAB_LABELS[t], `transform:rotate(${[-2, 1, -1, 2][i]}deg)`);
    b.setAttribute("aria-pressed", String(t === m.tab));
    b.addEventListener("click", () => h.onTab?.(t));
    tabs.appendChild(b);
  });
  place(tabs, { x: 20, y: 70, w: 350 });

  let page = 0, slots = [], tag = null, openJar = null;
  const pages = Math.max(1, Math.ceil(m.jars.length / JARS_PER_PAGE));
  const pager = el("div", "", null, "display:flex;align-items:center;gap:4px;font-family:'Special Elite',monospace;font-size:13px;color:#B8E8DA");
  const prev = el("button", "ar-pg", "◀"), next = el("button", "ar-pg", "▶"), label = el("span", "");
  prev.setAttribute("aria-label", "Previous shelf"); next.setAttribute("aria-label", "Next shelf");
  pager.append(prev, label, next);
  if (pages > 1) place(pager, { x: 262, y: 652 });
  place(el("div", "", "dark jars: not yet seen by you", "font-family:'Gochi Hand',cursive;font-size:14px;color:#B8E8DA;opacity:.85"), { x: 20, y: 660, rot: -3 });
  const back = el("button", "ar-pg", "back to lab", "position:absolute;width:150px;height:61px;padding:0 0 0 38px;background:url(assets/ui/archive/tag.png) 0 0/150px 61px no-repeat;image-rendering:pixelated;color:#2A2340;font-size:15px"); // Gemini's paper tag
  back.addEventListener("click", () => h.onBack?.());
  place(back, { x: 16, y: 770 });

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
    tag.appendChild(el("div", "", null, "position:absolute;left:150px;top:612px;width:2px;height:24px;background:#B8E8DA88;transform:rotate(18deg);transform-origin:top"));
    const holder = el("div", "", null, "position:absolute;left:34px;top:628px;width:330px;min-height:186px;transform:rotate(-2deg)");
    holder.appendChild(t); t.style.cssText += ";width:100%;min-height:186px;position:relative"; // grows for long effect lines; the stamp follows the text
    tag.appendChild(holder);
    scene.stage.appendChild(tag);
    back.style.display = "none"; // the tag covers the bottom of the room; tapping the open jar again closes it
  }
  function render() {
    for (const s of slots) s.remove();
    slots = []; openJar = null;
    tag?.remove(); tag = null; back.style.display = "";
    label.textContent = `${page + 1}/${pages}`;
    prev.disabled = page === 0; next.disabled = page === pages - 1;
    m.jars.slice(page * JARS_PER_PAGE, (page + 1) * JARS_PER_PAGE).forEach((j, i) => {
      const slot = { x: 37 + (i % 4) * 88, y: SHELF_TOPS[Math.floor(i / 4)] + 5 - 104 }; // standing on the plate's shelves
      const b = place(jar(j), slot);
      if (j.found) b.addEventListener("click", () => {
        const open = openJar !== b;
        openJar?.setOpen(false); openJar = open ? b : null;
        if (open) { b.setOpen(true); showTag(j); } else { tag?.remove(); tag = null; back.style.display = ""; }
      });
      slots.push(b);
    });
  }
  prev.addEventListener("click", () => { page = Math.max(0, page - 1); render(); });
  next.addEventListener("click", () => { page = Math.min(pages - 1, page + 1); render(); });
  render();
  return { destroy: () => scene.destroy() };
}
