// End-of-run synergy web. webModel is pure; showWeb draws it as inline SVG.
// Hidden reactions are only ever named here once they fired (result.reactions).
import { getAugment, iconCode } from "../augments.js";
import { BOSS_LAYERS, bossForDay } from "../bosses.js";
import { ELEMENTS, AUGMENT_ELEMENT_MAP, calculateDamage } from "../elements.js";
import { REACTIONS } from "../reactions.js";
import { PALETTE, ELEMENT_COLOUR } from "../render/palette.js";
import { TEXT_FONT } from "../render/type.js";
import { ensureStyle, h, iconFor } from "./lab.js";

const ELEMENT_LIST = Object.values(ELEMENTS).filter((e) => e !== ELEMENTS.KINETIC);
const ELEMENT_ICON = { plasma: "PL", radiation: "RA", nanites: "NA", gravity: "GR", cryo: "CR" }; // two-letter tags, no emoji
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export function webModel(result) {
  const path = result.path ?? [];
  const nodes = [];
  const links = [];
  const layers = BOSS_LAYERS[bossForDay(result.key)] ?? [];
  const firstPick = new Map(); // augment id -> pick node id
  const firstPassed = new Map(); // augment id -> passed node id
  let prev = null;
  path.forEach((e, order) => {
    if (e.pick != null) {
      const id = `pick:${order}`;
      nodes.push({ id, kind: "pick", order, source: e.source, aug: e.pick });
      if (!firstPick.has(e.pick)) firstPick.set(e.pick, id);
      if (prev) links.push({ a: prev, b: id, kind: "path" });
      prev = id;
      const el = AUGMENT_ELEMENT_MAP[e.pick];
      if (el && el !== ELEMENTS.KINETIC) links.push({ a: id, b: el, kind: "element" });
    }
    for (const aug of e.offers) {
      if (aug === e.pick) continue;
      const id = `pass:${order}:${aug}`;
      nodes.push({ id, kind: "passed", order, aug });
      if (!firstPassed.has(aug)) firstPassed.set(aug, id);
    }
  });
  for (const el of ELEMENT_LIST) {
    const counter = layers.some((layer) => calculateDamage(el, layer, 1).isStrong);
    nodes.push({ id: el, kind: "element", counter });
  }
  const foundNames = new Set(result.reactions ?? []);
  // An L3 upgrade shares its base's pair: one line per pair, named by the upgrade once it fired.
  const upgraded = new Set(REACTIONS.filter((r) => r.supersedes && foundNames.has(r.name)).map((r) => r.supersedes));
  for (const r of REACTIONS) {
    const [x, y] = r.needs;
    const px = firstPick.get(x), py = firstPick.get(y);
    if (upgraded.has(r.id)) continue;
    if (foundNames.has(r.name)) {
      if (px && py) links.push({ a: px, b: py, kind: "reaction", name: r.name });
    } else if (!r.supersedes && ((px && !py && firstPassed.has(y)) || (py && !px && firstPassed.has(x)))) {
      links.push(px ? { a: px, b: firstPassed.get(y), kind: "nearMiss" } : { a: py, b: firstPassed.get(x), kind: "nearMiss" });
    }
  }
  return { nodes, links };
}

const SVG_NS = "http://www.w3.org/2000/svg";
const W = 360, H = 300, MID = 150;
function s(tag, attrs, text) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text != null) el.textContent = text;
  return el;
}

function layout(model, visits) {
  const pos = new Map();
  const x = (order) => (visits <= 1 ? W / 2 : 28 + (order * (W - 56)) / (visits - 1));
  const seen = new Map();
  for (const n of model.nodes) {
    if (n.kind === "pick") pos.set(n.id, [x(n.order), MID]);
    else if (n.kind === "passed") {
      const k = seen.get(n.order) ?? 0;
      seen.set(n.order, k + 1);
      pos.set(n.id, [x(n.order), MID + (k % 2 ? 1 : -1) * (48 + 28 * Math.floor(k / 2))]);
    }
  }
  const els = model.nodes.filter((n) => n.kind === "element");
  els.forEach((n, i) => {
    const top = i < 3;
    const count = top ? 3 : els.length - 3;
    const j = top ? i : i - 3;
    pos.set(n.id, [((j + 1) * W) / (count + 1), top ? 14 : H - 14]);
  });
  return pos;
}

function describe(n) {
  if (n.kind === "element") return [cap(n.id), n.counter ? "Today's boss is weak to this." : "Not a counter today."];
  const a = getAugment(n.aug) ?? { name: n.aug, line: "" };
  return [`${a.name}${n.kind === "passed" ? " (passed)" : ""}`, a.line];
}

export function showWeb(root, result) {
  ensureStyle();
  const model = webModel(result);
  const pos = layout(model, (result.path ?? []).length);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", style: "max-width:360px;display:block;margin:0 auto" });
  const info = h("div", "dl-hint", "Tap a node");
  const link = (l) => {
    const [x1, y1] = pos.get(l.a) ?? [0, 0], [x2, y2] = pos.get(l.b) ?? [0, 0];
    const base = { x1, y1, x2, y2 };
    if (l.kind === "path") return s("line", { ...base, stroke: PALETTE.term.dim, "stroke-width": 2 });
    if (l.kind === "element") return s("line", { ...base, stroke: ELEMENT_COLOUR[model.nodes.find((n) => n.id === l.b)?.id] ?? PALETTE.term.dim, "stroke-width": 1, opacity: 0.35 });
    if (l.kind === "reaction") return s("line", { ...base, stroke: PALETTE.hope.orange, "stroke-width": 3 });
    return s("line", { ...base, stroke: PALETTE.term.dim, "stroke-width": 1.5, "stroke-dasharray": "2 4" });
  };
  for (const l of model.links) svg.appendChild(link(l));
  for (const l of model.links) {
    if (l.kind !== "reaction" && l.kind !== "nearMiss") continue;
    const [x1, y1] = pos.get(l.a) ?? [0, 0], [x2, y2] = pos.get(l.b) ?? [0, 0];
    svg.appendChild(s("text", { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 4, "text-anchor": "middle", "font-size": 15, "font-family": TEXT_FONT, stroke: PALETTE.ink, "stroke-width": 3, "paint-order": "stroke fill", fill: l.kind === "reaction" ? PALETTE.hope.orange : PALETTE.term.dim }, l.kind === "reaction" ? l.name : "?"));
  }
  for (const n of model.nodes) {
    const [x, y] = pos.get(n.id);
    const g = s("g", { style: "cursor:pointer", opacity: n.kind === "passed" ? 0.45 : 1 });
    const fill = n.kind === "element" ? ELEMENT_COLOUR[n.id] : n.kind === "pick" ? PALETTE.term.panel : PALETTE.world.plate;
    const stroke = n.kind === "element" ? (n.counter ? PALETTE.hope.peach : PALETTE.world.edge) : PALETTE.term.text;
    const circle = s("circle", { cx: x, cy: y, r: n.kind === "pick" ? 14 : n.kind === "element" ? 11 : 10, fill, stroke, "stroke-width": n.counter ? 3 : 1.5 });
    if (n.counter) circle.setAttribute("style", `filter:drop-shadow(2px 2px 0 ${PALETTE.hope.peach})`);
    const ic = n.kind === "element" ? null : iconFor(n.aug), size = n.kind === "pick" ? 20 : 14;
    if (ic?.src) g.append(circle, s("image", { href: ic.src, x: x - size / 2, y: y - size / 2, width: size, height: size, style: "image-rendering:pixelated" }));
    else g.append(circle, s("text", { x, y: y + 4, "text-anchor": "middle", "font-size": n.kind === "element" ? 12 : ic?.code ? 10 : 15, "font-family": TEXT_FONT, fill: n.kind === "element" ? PALETTE.ink : PALETTE.term.text }, n.kind === "element" ? ELEMENT_ICON[n.id] : iconCode(n.aug))); // an item still waiting on its icon shows its code
    g.addEventListener("click", () => { const [name, line] = describe(n); info.textContent = `${name} - ${line}`; });
    svg.appendChild(g);
  }
  const box = h("div", "dl-web");
  box.append(svg, info);
  root.appendChild(box);
  return { destroy: () => box.remove() };
}
