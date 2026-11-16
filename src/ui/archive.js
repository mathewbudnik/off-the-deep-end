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
import { ENEMY_TYPES } from "../waves.js";
import { EPITHETS, MUTATIONS, bossForDay, mutationForDay } from "../bosses.js";
import { specimenRecord, streak } from "../journey.js";
import { depthOf } from "../depth.js";
import { CHALLENGE_TYPES, CHALLENGE_DEFS } from "../challenges.js";
import { HINTS } from "./hints.js";
import { FINAL_TIER } from "../waves.js";

export const JARS_PER_PAGE = 12; // three shelves of four
const SHELF_TOPS = [206, 403, 610]; // the top edge of each shelf on ui/scenes/archive.png (Gemini 2026-11-12)
export const TABS = ["reactions", "mutations", "specimens", "events", "guns", "notes"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TRIGGER = { onKill: "Kills", onHit: "Hits", onDash: "Dashes" };
const EFFECT = { nova: "set off a blast.", firestorm: "leave fire behind.", lifeNova: "burst into healing.", burst: "burst into shards.", lightning: "throw chain lightning.",
  beam: "fire a beam.", shatter: "shatter frozen foes.", singularity: "open a black hole." };
// What the player reads for each tab and each jar kind; the keys stay the code names (specimens is the Bestiary, ROADMAP 2.1).
export const TAB_LABELS = { reactions: "reactions", mutations: "items", specimens: "bestiary", events: "events", guns: "guns", notes: "notes" };
export const KIND_LABELS = { reactions: "REACTION", mutations: "ITEM", specimens: "SPECIMEN", events: "EVENT", guns: "GUN", notes: "NOTE" };
// Floor events (ROADMAP 2.3): each borrows the sprite it wears in the fight; noDash, untouched and closeCall have none and show the blob.
const EVENT_SHEET = { holdZone: "hope/zone_emitter.png", hunt: "fx/hunt_reticle.png", frenzy: "fx/frenzy_trigger.png", collector: "hope/canister_grab.png",
  keepAway: "hope/drone_vip_saved.png", elite: "fx/elite_crown.png", vent: "world/prop_pipe_vent.png" };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Dr. Vey's notes (ROADMAP 2.3; after the Hades codex and Hollow Knight's lore tablets): short entries in her hand (dry, lowercase,
// honest; dose bible §1), each written on the first dive that meets its milestone. met(r, before) gets the dive and every dive up to it.
// Draft copy for the copy pass.
const strainNote = (id, text) => ({ id: "strain_" + id, name: STRAIN_NAMES[id], text, met: (r) => r.cleared && bossForDay(r.key) === id });
export const VEY_NOTES = [
  { id: "intake", name: "INTAKE", text: "new diver. the suit fits. they always do, at first.", met: () => true },
  { id: "deck_three", name: "DECK THREE", text: "deck three is where the lights stop. bring your own.", met: (r) => (r.tierReached ?? 1) >= 3 },
  { id: "the_door", name: "THE DOOR", text: "you saw the thing on six. it sleeps against my door.", met: (r) => diveTier(r) >= FINAL_TIER },
  { id: "first_clear", name: "FIRST CLEAR", text: "it's down. i can hear the pumps again. it grows back by morning.", met: (r) => r.cleared },
  strainNote("sentinel", "the sentinel was the door guard. it still thinks it's on shift."),
  strainNote("hive_mother", "the hive mother came out of the eel tanks. we fed it too well."),
  strainNote("prism_core", "the prism core was the reactor lens. it still bends whatever goes through it."),
  strainNote("dread_maw", "the dread maw only eats what moves. i didn't move for a week."),
  strainNote("pyroclast", "the pyroclast sleeps in the boiler. nobody turned the boiler off."),
  strainNote("vector", "vector was the station's wiring. now the wiring has opinions."),
  strainNote("rime_stalker", "the rime stalker came out of cold storage. so did the cold."),
  { id: "below_six", name: "BELOW SIX", text: "there is more station under six. there shouldn't be.", met: (r) => (r.endlessTier ?? 0) > FINAL_TIER },
  { id: "ten_dives", name: "TEN DIVES", text: "dose still sets out 300 cups. one of them is yours now.", met: (r, before) => before.length >= 10 },
  { id: "seven_days", name: "SEVEN DAYS", text: "seven days running. i've started waiting by the door.", met: (r, before) => streak(before, r.key) >= 7 },
  { id: "thirty_dives", name: "THIRTY DIVES", text: "thirty. you've outlasted the last crew. i stopped counting them.", met: (r, before) => before.length >= 30 },
];
// The first dive that wrote each note, oldest dive first.
function notesWritten(history) {
  const dives = [...history].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)), out = {};
  dives.forEach((r, i) => { for (const n of VEY_NOTES) if (!out[n.id] && n.met(r, dives.slice(0, i + 1))) out[n.id] = r; });
  return out;
}

// The Bestiary (ROADMAP 2.1, provisional; after the Hades codex and Monster Hunter's notes): a page fills in as you hunt.
// Sighted at the first kill (a boss: when met), studied at 25 kills (a boss: 1), dissected at 250 (a boss: 5).
export const STAGES = ["SIGHTED", "STUDIED", "DISSECTED"];
export const STUDY_AT = { enemy: [1, 25, 250], boss: [1, 1, 5] };
const ENEMIES = ["swarmer", "runner", "lunger", "marked", "spitter", "eel", "puffer"];
const ENEMY_NAMES = { swarmer: "SWARMER", runner: "RUNNER", lunger: "LUNGER", marked: "MARKED TARGET", spitter: "SPITTER", eel: "EEL", puffer: "PUFFER" };
const ENEMY_SHEET = { marked: "marked_target" };
export const BOSS_SHEET = { sentinel: "boss_warden", hive_mother: "boss_amalgam", prism_core: "boss_lens", dread_maw: "boss_dread_maw", pyroclast: "boss_pyroclast", vector: "boss_vector", rime_stalker: "boss_rime_stalker" };
// How it moves and attacks, in the lab's voice (the STUDIED stage).
const HABITS = {
  swarmer: "Comes in packs, straight at you. Weak alone; never alone.",
  runner: "Thin and fast. Darts in, nicks you and is gone.",
  lunger: "Plants its feet and glows, then throws its whole body at where you stood.",
  marked: "Carries something the lab wants back. It runs from you; it is worth the chase.",
  spitter: "Keeps its distance and spits. Close the gap and it backs off.",
  eel: "Locks a beam on you, holds, then fires down the line. Step off the line.",
  puffer: "Swells, then bursts a ring of spines. Be elsewhere when it pops.",
  sentinel: "Charges down straight lanes, and pounds a ring with one gap in it.",
  hive_mother: "Raises tentacles along lines, lobs egg sacs and sweeps an arm across half the room.",
  prism_core: "Sweeps a beam that bends off its crystals; from afar, a fan of shards.",
  dread_maw: "Lures you in, rushes down a line, then bites until it beaches itself.",
  pyroclast: "Vents fire all round but behind, and raises geysers and magma under you.",
  vector: "Strings live wires across the floor, then reboots, open.",
  rime_stalker: "Cleaves with a scythe, raises ice spikes and blinks past you to strike from behind.",
};
const stageOf = (n, at) => (n >= at[2] ? 3 : n >= at[1] ? 2 : n >= at[0] ? 1 : 0);
// Each stage's page: name and sprite always; habits once studied; real numbers once dissected.
function bestiaryPage(e, n, stage, at) {
  const lines = [];
  if (stage >= 2) lines.push(HABITS[e.id]);
  if (stage >= 3) lines.push(e.boss ? `Layers ${e.layers}. Down ${n} times.` : `Health ${ENEMY_TYPES[e.id].hp} · speed ${ENEMY_TYPES[e.id].speed}.`);
  const next = at[stage];
  const count = e.boss ? `${n} down` : `${n} killed`;
  return { stage: STAGES[stage - 1], effect: lines.join(" "), progress: next != null ? `${count} · ${STAGES[stage]} at ${next}` : count };
}

// Each tab's catalogue, in a fixed order: { id, kind, prefix, name, recipe, effect, colour }.
function catalogue(tab) {
  if (tab === "reactions") return REACTIONS.map((r) => ({
    id: r.id, kind: "reaction", prefix: "R", name: r.name, colour: r.effect.colour,
    recipe: r.needs.map((id) => getAugment(id)?.name ?? id).join(" + "), effect: `${TRIGGER[r.effect.on] ?? "It"} ${EFFECT[r.effect.effect] ?? "react."}`,
  }));
  if (tab === "mutations") return AUGMENTS.map((a) => ({
    id: a.id, kind: "mutation", prefix: "M", name: a.name.toUpperCase(), recipe: null, effect: a.line, colour: ELEMENT_COLOUR[AUGMENT_ELEMENT_MAP[a.id]] ?? "#7CF5D0",
  }));
  if (tab === "specimens") return [
    ...ENEMIES.map((id) => ({ id, kind: "specimen", prefix: "S", name: ENEMY_NAMES[id], recipe: null, colour: ENEMY_TYPES[id].colour, boss: false })),
    ...Object.keys(BOSS_LAYERS).map((id) => ({ id, kind: "specimen", prefix: "S", name: STRAIN_NAMES[id], recipe: cap(EPITHETS[id]) + ".", colour: "#FF4D6D", boss: true,
      layers: BOSS_LAYERS[id].map(cap).join(" → ") })),
  ];
  if (tab === "events") return CHALLENGE_TYPES.map((type) => ({
    id: type, kind: "event", prefix: "E", name: CHALLENGE_DEFS[type].label.replace(/!$/, ""), recipe: null, effect: HINTS["event:" + type] + ".", colour: "#F4C542",
  }));
  if (tab === "notes") return VEY_NOTES.map((n) => ({ id: n.id, kind: "note", prefix: "N", name: n.name, recipe: null, effect: n.text, colour: "#F2D16B" }));
  return WEAPON_IDS.map((id) => ({ id, kind: "gun", prefix: "G", name: WEAPON_NAMES[id], recipe: null, effect: GUN_LINE[id], colour: "#F4E04D" }));
}

// What sits in a found jar (paths under assets/): an item's icon, a reaction's two items, a creature's idle sheet, a gun.
function artOf(e, tab) {
  if (tab === "mutations") return { icons: [`icons/icon_${e.id}.png`] };
  if (tab === "reactions") return { icons: REACTIONS.find((r) => r.id === e.id).needs.map((id) => `icons/icon_${id}.png`) };
  if (tab === "events") return EVENT_SHEET[e.id] ? { sheet: EVENT_SHEET[e.id] } : null;
  if (tab === "notes") return { icons: ["ui/radio/vey.png"] }; // her ID photo from the intercom
  if (tab === "specimens") return { sheet: `mutants/${e.boss ? BOSS_SHEET[e.id] : ENEMY_SHEET[e.id] ?? e.id}_idle.png` };
  return { sheet: `hero/gun_${e.id}.png` };
}

// history: storage.history(), for the Bestiary's kill counts (killsByType on each dive) and bosses downed.
// A found page's record from saved dives (2.2; the Hades codex counts what you did): items, reactions and guns.
// A dive's depth is its endless tier, else the boss floor if cleared, else the floor reached. Old dives without levels give no best level.
const diveTier = (r) => r.endlessTier ?? (r.cleared ? FINAL_TIER : Math.min(r.tierReached ?? 1, FINAL_TIER));
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
// A boss's daily mutations met (2.3; Monster Hunter's variants get their own entries): one per dive that reached its floor,
// seeded from the day (bosses.js mutationForDay), so no save is needed. Unmet mutations stay unnamed; only the count shows.
function mutationsMet(id, dives) {
  const met = new Set(dives.map((r) => mutationForDay(r.key).id));
  const names = MUTATIONS[id].filter((mu) => met.has(mu.id)).map((mu) => mu.name);
  return `variants met ${names.length} of ${MUTATIONS[id].length}: ${names.join(", ")}`;
}
export function pageRecord(tab, id, history) {
  const on = history.filter((r) => (tab === "mutations" ? r.build?.includes(id) : tab === "reactions" ? r.reactionIds?.includes(id) : tab === "guns" ? r.weapon === id
    : tab === "events" ? r.eventsByType?.[id]?.seen > 0 : tab === "specimens" ? MUTATIONS[id] != null && bossForDay(r.key) === id && diveTier(r) >= FINAL_TIER : false));
  if (!on.length) return null;
  const deepest = `deepest ${depthOf(Math.max(...on.map(diveTier)))}`;
  if (tab === "mutations") {
    const best = Math.max(0, ...on.map((r) => r.levels?.[id] ?? 0));
    return [`taken on ${plural(on.length, "dive")}`, best ? `best L${best}` : null, deepest].filter(Boolean).join(" · ");
  }
  if (tab === "reactions") return `fired on ${plural(on.length, "dive")} · ${deepest}`;
  if (tab === "specimens") return mutationsMet(id, on);
  if (tab === "events") {
    let seen = 0, won = 0, best = 0;
    for (const r of on) { const e = r.eventsByType[id]; seen += e.seen; won += e.won; best = Math.max(best, e.best); }
    return `won ${won} of ${seen}` + (best ? ` · deepest win floor ${best}` : "");
  }
  return `issued ${plural(on.length, "dive")} · ${plural(on.filter((r) => r.cleared).length, "clear")} · ${deepest}`;
}

export function archiveModel(discoveries, tab, table, history = []) {
  const cat = catalogue(tab);
  const seen = new Map(discoveries.filter((d) => d.kind === cat[0]?.kind).map((d) => [d.id, d]));
  const kills = {};
  for (const r of history) for (const [t, n] of Object.entries(r.killsByType ?? {})) kills[t] = (kills[t] ?? 0) + n;
  const firstKill = (type) => history.find((r) => r.killsByType?.[type] > 0);
  const downed = tab === "specimens" ? specimenRecord(history) : null;
  const written = tab === "notes" ? notesWritten(history) : null;
  const jars = cat.map((e, i) => {
    const code = `${e.prefix}-${String(i + 1).padStart(2, "0")}`;
    let d = seen.get(e.id), page = null;
    if (tab === "specimens") { // a boss is met on its day (a discovery); an enemy is sighted at its first kill
      const at = e.boss ? STUDY_AT.boss : STUDY_AT.enemy, n = e.boss ? downed[e.id]?.down ?? 0 : kills[e.id] ?? 0;
      if (!e.boss) { const r = firstKill(e.id); d = r ? { key: r.key, dive: r.dive } : null; }
      const stage = d ? Math.max(1, stageOf(n, at)) : 0;
      if (stage) page = bestiaryPage(e, n, stage, at);
    }
    if (tab === "events") { const r = history.find((h) => h.eventsByType?.[e.id]?.seen > 0); d = r ? { key: r.key, dive: r.dive } : null; } // met when one first ends on a dive
    if (tab === "notes") { const r = written[e.id]; d = r ? { key: r.key, dive: r.dive } : null; }
    if (!d) return { code, found: false };
    const [, m, day] = d.key.split("-");
    return {
      code, found: true, colour: e.colour, name: e.name, recipe: e.recipe, effect: page ? page.effect : e.effect, art: artOf(e, tab),
      ...(page ? { stage: page.stage, progress: page.progress } : {}),
      record: pageRecord(tab, e.id, history),
      firstSeen: `dive ${String(d.dive ?? 0).padStart(3, "0")} · ${Number(day)} ${MONTHS[Number(m) - 1]}`,
      foundBy: e.kind === "reaction" && table && table.reactions[e.id] != null ? foundByPct(e.id, table) : null,
      id: e.id,
      reactionIcon: tab === "reactions" ? `icons/reactions/icon_rx_${e.id}.png` : null,
      noteIcon: tab === "notes" ? `icons/notes/icon_note_${e.id}.png` : null,
      specimenIcon: tab === "specimens" ? `icons/specimens/icon_specimen_${e.id}.png` : null,
    };
  });
  return { tab, found: jars.filter((j) => j.found).length, total: jars.length, jars };
}

const CSS = `
.ar-tape{border:0;padding:3px 5px;font-family:'Special Elite',monospace;font-size:12px;background:#F4F1E8E6;color:#07060F}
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

// A jar from Gemini's sheet (ui/archive/jar_*.png, 2026-11-12): lit glass tinted faintly with the entry's colour and the
// real thing inside (art), or dark and dusty. open swaps in the jar with its lid lifted (the entry's tag is showing).
const IMG = (name) => `assets/ui/archive/${name}.png`;
// The first frame of a sprite strip of square frames (creatures, guns), `size` px tall, or an icon. Falls back to the
// entry's coloured blob if the file is missing (an item still waiting on its icon).
function artEl(art, size, colour) {
  const wrap = el("div", "ar-art", null, `display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px`);
  const blob = () => el("div", "", null, `width:${size / 2}px;height:${size / 2}px;border-radius:50%;background:${colour};box-shadow:0 0 10px ${colour}`);
  if (art?.icons) for (const src of art.icons) {
    const img = el("img", "", null, `width:${size}px;height:${size}px;image-rendering:${size % 32 ? "auto" : "pixelated"}`);
    img.alt = ""; img.src = `assets/${src}`;
    img.onerror = () => img.replaceWith(blob());
    wrap.appendChild(img);
  } else if (art?.sheet) {
    const box = el("div", "", null, `width:${size}px;height:${size}px;background:url(assets/${art.sheet}) 0 0/auto ${size}px no-repeat;image-rendering:${size % 32 ? "auto" : "pixelated"}`);
    const probe = new Image(); probe.onerror = () => box.replaceWith(blob()); probe.src = `assets/${art.sheet}`;
    wrap.appendChild(box);
  } else wrap.appendChild(blob());
  return wrap;
}
function jar(j) {
  const b = el("button", "ar-jar");
  b.setAttribute("aria-label", j.found ? j.name.toLowerCase() : "Uncatalogued entry");
  const img = el("img");
  img.src = IMG(j.found ? "jar_lit" : "jar_dark");
  img.alt = "";
  b.append(img);
  if (j.found) {
    const artSpec = j.reactionIcon ? { icons: [j.reactionIcon] } : j.noteIcon ? { icons: [j.noteIcon] } : j.specimenIcon ? { icons: [j.specimenIcon] } : j.art;
    const pair = artSpec?.icons?.length > 1;
    const inside = artEl(artSpec, pair ? 24 : 32, j.colour);
    inside.style.cssText += `;position:absolute;left:10px;top:${pair ? 18 : 28}px;width:32px;pointer-events:none;filter:drop-shadow(0 0 4px ${j.colour}AA)`;
    b.append(el("div", "ar-tint", null, `background:${j.colour};opacity:.35`), inside);
  }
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
  const tabs = el("div", "", null, "display:flex;gap:4px");
  TABS.forEach((t, i) => {
    const b = el("button", "ar-tape" + (t === m.tab ? "" : " off"), TAB_LABELS[t], `transform:rotate(${[-2, 1, -1, 2, -1, 1][i]}deg)`);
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
  place(el("div", "", m.tab === "specimens" ? "dark jars: not yet met by you" : m.tab === "notes" ? "dark jars: not yet written" : "dark jars: not yet seen by you", "font-family:'Gochi Hand',cursive;font-size:14px;color:#B8E8DA;opacity:.85"), { x: 20, y: 660, rot: -3 });
  const back = el("button", "ar-pg", "back to lab", "position:absolute;width:150px;height:61px;padding:0 0 0 38px;background:url(assets/ui/archive/tag.png) 0 0/150px 61px no-repeat;image-rendering:pixelated;color:#2A2340;font-size:15px"); // Gemini's paper tag
  back.addEventListener("click", () => h.onBack?.());
  place(back, { x: 16, y: 770 });

  function showTag(j) {
    tag?.remove(); tag = null;
    const t = el("div", "ar-tag");
    const tagArt = j.reactionIcon ? { icons: [j.reactionIcon] } : j.noteIcon ? { icons: [j.noteIcon] } : j.specimenIcon ? { icons: [j.specimenIcon] } : j.art;
    const big = artEl(tagArt, tagArt?.icons?.length > 1 ? 32 : 64, j.colour); // the specimen itself, large, pinned to the tag
    big.style.cssText += ";position:absolute;right:14px;top:10px;flex-direction:row";
    t.append(el("div", "", null, "position:absolute;left:22px;top:82px;width:14px;height:14px;border-radius:50%;background:#15133A;box-shadow:inset 0 0 0 2px #8A6E44"), big,
      el("div", "", `${KIND_LABELS[m.tab]} ${j.code}${j.stage ? " · " + j.stage : ""}`, "font-size:11px;letter-spacing:.1em;color:#5A4A30"),
      el("div", "", j.name, "margin-top:3px;font-size:20px;line-height:1.1;padding-right:70px"));
    if (j.recipe) t.appendChild(el("div", "", j.recipe, "margin-top:6px;padding-right:70px"));
    if (j.effect) t.appendChild(el("div", "", j.effect, (j.recipe ? "" : "margin-top:6px;") + "padding-right:70px")); // clear of the art pinned top-right
    if (j.progress) t.appendChild(el("div", "", j.progress, "margin-top:4px;color:#5A4A30"));
    if (j.record) t.appendChild(el("div", "", j.record, "margin-top:4px;color:#5A4A30"));
    const seen = el("div", "", null, "margin-top:6px;color:#5A4A30");
    seen.append(`${m.tab === "notes" ? "Written" : "First seen"} ${j.firstSeen}`);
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
