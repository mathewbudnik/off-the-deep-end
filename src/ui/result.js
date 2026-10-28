// Result screen and the shareable text. No DOM access at import time.
import { getAugment } from "../augments.js";
import { BOSS_LAYERS, bossForDay } from "../bosses.js";
import { AUGMENT_ELEMENT_MAP, ELEMENTS, calculateDamage } from "../elements.js";
import { PALETTE } from "../render/palette.js";
import { FINAL_TIER } from "../waves.js";
import { ensureStyle, h, formatTime, iconEl } from "./lab.js";
import { WEAPON_NAMES } from "../shots.js";
import { getSheet } from "../render/assets.js";
import { showWeb } from "./web.js";

export { formatTime };

export const STRAIN_NAMES = { sentinel: "THE SENTINEL", hive_mother: "THE HIVE MOTHER", prism_core: "THE PRISM CORE" };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// The day's boss, its layers, the intended counter (strong element for each of the first two layers)
// and the elements the player drafted, most-drafted first. Kinetic is not an element here.
export function autopsy(result) {
  const strainId = bossForDay(result.key);
  const layers = BOSS_LAYERS[strainId];
  const counter = layers.slice(0, 2).map((layer) =>
    Object.values(ELEMENTS).find((el) => calculateDamage(el, layer, 1).isStrong));
  const counts = new Map();
  for (const id of result.build) {
    const el = AUGMENT_ELEMENT_MAP[id];
    if (el && el !== ELEMENTS.KINETIC) counts.set(el, (counts.get(el) || 0) + 1);
  }
  const drafted = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a));
  return { strain: STRAIN_NAMES[strainId], layers: layers.map(cap), counter: counter.map(cap), drafted: drafted.map(cap) };
}

export function autopsyText(result) {
  const a = autopsy(result);
  const drafted = !a.drafted.length ? "no elements" : a.drafted.length === 1 ? `pure ${a.drafted[0]}` : a.drafted.join(" + ");
  return [
    "EXPERIMENT TERMINATED.",
    `Today's Boss was ${a.strain}: ${a.layers.join(" → ")}.`,
    `Intended Counter: ${a.counter.join(" + ")}.`,
    `You drafted ${drafted}.`,
  ].join("\n");
}

// Share text: plain text and geometric blocks only, no emojis (Mathew 2026-10-28). One block per floor: filled up to the floor reached.
const floorBar = (reached) => "■".repeat(Math.min(FINAL_TIER, reached)) + "□".repeat(Math.max(0, FINAL_TIER - reached));

// Victory card: no strain, counter or build, so it can be posted before others have played.
function solvedText(result) {
  const lines = [`DAILY LAB #${result.dive ?? result.key} · DIVE SOLVED ${formatTime(result.clearTime ?? 0)}`, floorBar(FINAL_TIER)];
  if (result.endless) {
    const { tier, bosses } = result.endless;
    lines.push(`Endless: tier ${tier}, ${bosses} boss${bosses === 1 ? "" : "es"} beaten`);
  }
  return lines.join("\n");
}

// result = { key, build: id[], tierReached, cleared, clearTime?, endless?: { tier, bosses }, reactions?: string[], path?: pickLog, dive?: number, stats? }
export function shareText(result) {
  if (result.cleared) return solvedText(result);
  const n = result.build.length;
  return `DAILY LAB #${result.dive ?? result.key} · TERMINATED\nFloor ${result.tierReached} of ${FINAL_TIER}  ${floorBar(result.tierReached)}\nBuild: ${n ? `${n} mutation${n === 1 ? "" : "s"}` : "no mutations"}`;
}

// Each boss layer with the drafted elements that beat it (empty: the layer resisted the whole build).
export function layerVerdicts(result) {
  const counts = new Set(result.build.map((id) => AUGMENT_ELEMENT_MAP[id]).filter((el) => el && el !== ELEMENTS.KINETIC));
  return BOSS_LAYERS[bossForDay(result.key)].map((layer) => ({ layer: cap(layer), by: [...counts].filter((el) => calculateDamage(el, layer, 1).isStrong).map(cap) }));
}

// Returns "shared" | "copied" | "cancelled" | "failed". Native share first, then clipboard, then execCommand.
export async function defaultShare(text) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return "shared";
    } catch (err) {
      if (err && err.name === "AbortError") return "cancelled"; // user closed the share sheet
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch { /* fall through */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (ok) return "copied";
  } catch { /* fall through */ }
  return "failed";
}

const CSS = `
.dl-res{gap:12px;padding-top:28px;padding-bottom:28px}
.dl-res > *{opacity:0;animation:dl-res-in .45s ease-out forwards}
@keyframes dl-res-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.dl-stamp{font-size:clamp(26px,8vw,40px);letter-spacing:.08em;padding:6px 16px;border:4px solid currentColor;transform:rotate(-4deg);margin:4px auto 0;
  text-shadow:2px 2px 0 ${PALETTE.ink};box-shadow:3px 3px 0 ${PALETTE.ink};animation:dl-stamp .5s cubic-bezier(.2,1.6,.4,1) forwards!important}
@keyframes dl-stamp{0%{opacity:0;transform:rotate(-4deg) scale(2.2)}100%{opacity:1;transform:rotate(-4deg) scale(1)}}
.dl-res-sub{font-size:13px;color:${PALETTE.term.dim};letter-spacing:.06em}
.dl-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:100%;max-width:420px}
.dl-tile{background:${PALETTE.world.plate};border:2px solid ${PALETTE.term.dim};padding:8px 4px;text-align:center;box-shadow:2px 2px 0 ${PALETTE.ink}}
.dl-tile b{display:block;font-size:20px;color:${PALETTE.term.text}}
.dl-tile span{font-size:10px;color:${PALETTE.term.dim};letter-spacing:.05em}
.dl-tile img{height:20px;image-rendering:pixelated;display:block;margin:2px auto 0}
.dl-sec{width:100%;max-width:420px;text-align:left}
.dl-sec-h{font-size:12px;color:${PALETTE.term.dim};letter-spacing:.08em;margin-bottom:6px}
.dl-strip{display:flex;flex-wrap:wrap;gap:6px}
.dl-strip .dl-pip{display:flex;flex-direction:column;align-items:center;gap:2px}
.dl-pips{font-size:8px;color:${PALETTE.hope.peach};letter-spacing:1px}
.dl-layers{display:flex;gap:6px}
.dl-layer{flex:1;padding:8px 4px;text-align:center;border:2px solid;box-shadow:2px 2px 0 ${PALETTE.ink};font-size:13px}
.dl-layer small{display:block;font-size:10px;margin-top:3px}
.dl-layer.hit{border-color:${PALETTE.hope.peach};color:${PALETTE.hope.peach};background:${PALETTE.hope.peach}1A}
.dl-layer.miss{border-color:${PALETTE.term.dim};color:${PALETTE.term.dim}}
.dl-chips{display:flex;flex-wrap:wrap;gap:6px}
.dl-chip{padding:5px 10px;border:2px solid ${PALETTE.hope.orange};color:${PALETTE.hope.orange};font-size:13px;box-shadow:2px 2px 0 ${PALETTE.ink}}
.dl-res .dl-pre{font-size:13px;line-height:1.5}`;

function addStyle() {
  if (document.getElementById?.("dl-res-style")) return;
  const st = h("style"); st.id = "dl-res-style"; st.textContent = CSS;
  document.head.appendChild(st);
}

const tile = (value, label, img) => {
  const t = h("div", "dl-tile");
  if (img) { const i = h("img"); i.src = img; i.alt = ""; t.appendChild(i); }
  t.append(h("b", "", String(value)), h("span", "", label));
  return t;
};
const section = (title, ...kids) => { const s = h("div", "dl-sec"); s.append(h("div", "dl-sec-h", title), ...kids); return s; };

// onReset (playtest builds only) adds a "Reset run" button that replays the day.
export function showResult(root, result, { onShare, onReset, note, share = defaultShare } = {}) {
  ensureStyle(); addStyle();
  const screen = h("div", "dl dl-res");
  // Opaque and scrollable: the frozen fight must not show through.
  Object.assign(screen.style, { justifyContent: "safe center", background: PALETTE.term.panel, overflowY: "auto" });
  const text = shareText(result), st = result.stats ?? {};
  const btn = h("button", "dl-btn", "Share");
  if (note) screen.append(h("div", "dl-title", note));
  screen.append(h("div", "dl-res-sub", `DAILY LAB #${result.dive ?? result.key} · ${result.cleared ? "SPECIMEN DEFEATED" : "DAILY AUTOPSY"}`));
  const stamp = h("div", "dl-title dl-stamp", result.cleared ? "SOLVED" : "TERMINATED");
  stamp.style.color = result.cleared ? PALETTE.hero.hi : PALETTE.danger;
  screen.appendChild(stamp);
  const gun = getSheet(`hero/hero_weapon_${{ pistol: "plasma_pistol", rifle: "plasma_rifle", shotgun: "trench_shotgun" }[st.weapon] ?? "dartgun"}`)?.img?.src;
  const tiles = h("div", "dl-tiles");
  tiles.append(
    tile(result.cleared ? "6/6" : `${Math.min(result.tierReached, FINAL_TIER)}/${FINAL_TIER}`, "FLOOR"),
    tile(formatTime(result.clearTime ?? st.time ?? 0), "TIME"),
    tile(st.kills ?? "–", "KILLS"),
    tile((WEAPON_NAMES[st.weapon] ?? "DART GUN").split(" ").pop(), "GUN", gun),
  );
  screen.appendChild(tiles);
  if (result.build.length) {
    const strip = h("div", "dl-strip");
    for (const id of result.build) {
      const a = getAugment(id); if (!a) continue;
      const cell = h("div", "dl-pip"), lvl = st.levels?.[id] ?? 1;
      cell.title = a.name;
      cell.append(iconEl(id, a.tier, 1), h("div", "dl-pips", "■".repeat(lvl)));
      strip.appendChild(cell);
    }
    screen.appendChild(section(`MUTATIONS (${result.build.length})`, strip));
  }
  const a = autopsy(result), layers = h("div", "dl-layers");
  for (const v of layerVerdicts(result)) {
    const c = h("div", `dl-layer ${v.by.length ? "hit" : "miss"}`, v.layer);
    c.appendChild(h("small", "", v.by.length ? `COUNTERED · ${v.by.join(" + ")}` : "RESISTED"));
    layers.appendChild(c);
  }
  screen.appendChild(section(`${a.strain} · WEAK TO ${a.counter.join(" + ").toUpperCase()}`, layers));
  if (!result.cleared) screen.appendChild(h("div", "dl-pre", autopsyText(result)));
  if (result.reactions && result.reactions.length) {
    const chips = h("div", "dl-chips");
    chips.append(...result.reactions.map((n) => h("div", "dl-chip dl-react", n)));
    screen.appendChild(section("REACTIONS FOUND", chips));
  }
  if (result.path) { const web = section("YOUR PATH"); showWeb(web, result); screen.appendChild(web); } // older saved results have no path
  screen.appendChild(h("div", "dl-pre", text));
  screen.appendChild(btn);
  if (onReset) {
    const reset = h("button", "dl-btn", "Reset run");
    reset.addEventListener("click", onReset);
    screen.appendChild(reset);
  }
  [...screen.children].forEach((el, i) => { if (!el.classList?.contains("dl-stamp")) el.style.animationDelay = `${0.08 * i}s`; });
  root.appendChild(screen);

  btn.addEventListener("click", async () => {
    const outcome = await share(text);
    if (outcome === "cancelled") return;
    btn.textContent = { shared: "Shared!", copied: "Copied!" }[outcome] || "Copy failed";
    if (outcome !== "failed" && onShare) onShare(text);
  });
  return { destroy: () => screen.remove() };
}
