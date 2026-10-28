// Result screen and the shareable text. No DOM access at import time.
import { getAugment } from "../augments.js";
import { BOSS_LAYERS, bossForDay } from "../bosses.js";
import { AUGMENT_ELEMENT_MAP, ELEMENTS, calculateDamage } from "../elements.js";
import { PALETTE } from "../render/palette.js";
import { FINAL_TIER } from "../waves.js";
import { ensureStyle, h, formatTime } from "./lab.js";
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

// Victory card: no strain, counter or build, so it can be posted before others have played.
function solvedText(result) {
  const lines = [`INTO THE DEEP #${result.dive ?? result.key} 🤿`, `Result: DIVE SOLVED 🏆 (${formatTime(result.clearTime ?? 0)})`];
  if (result.endless) {
    const { tier, bosses } = result.endless;
    lines.push(`Endless: Reached Tier ${tier} (${bosses} boss${bosses === 1 ? "" : "es"} beaten)`);
  }
  lines.push(`[${"🟩".repeat(FINAL_TIER - 1)}🏆]`);
  return lines.join("\n");
}

// result = { key, build: id[], tierReached, cleared, clearTime?, endless?: { tier, bosses }, reactions?: string[], path?: pickLog, dive?: number }
export function shareText(result) {
  if (result.cleared) return solvedText(result);
  const icons = result.build.map((id) => getAugment(id)?.icon ?? "").join("") || "(none)";
  return `Daily Lab #${result.dive ?? result.key}\nBuild: ${icons}\nTier ${result.tierReached}`;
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

// onReset (playtest builds only) adds a "Reset run" button that replays the day.
export function showResult(root, result, { onShare, onReset, note, share = defaultShare } = {}) {
  ensureStyle();
  const screen = h("div", "dl");
  // Opaque and scrollable: the frozen fight must not show through.
  Object.assign(screen.style, { justifyContent: "safe center", background: PALETTE.term.panel, overflowY: "auto" });
  const text = shareText(result);
  const btn = h("button", "dl-btn", "Share");
  if (note) screen.append(h("div", "dl-title", note));
  if (result.cleared) screen.append(h("div", "dl-title", "DIVE SOLVED"), h("div", "dl-pre", text));
  else screen.append(h("div", "dl-title", "Daily Autopsy 🔬"), h("div", "dl-pre", autopsyText(result)), h("div", "dl-pre", text));
  if (result.path) showWeb(screen, result); // older saved results have no path
  if (result.reactions && result.reactions.length) {
    screen.append(h("div", "dl-hint", "Found this run"), ...result.reactions.map((n) => h("div", "dl-react", n)));
  }
  screen.appendChild(btn);
  if (onReset) {
    const reset = h("button", "dl-btn", "Reset run");
    reset.addEventListener("click", onReset);
    screen.appendChild(reset);
  }
  root.appendChild(screen);

  btn.addEventListener("click", async () => {
    const outcome = await share(text);
    if (outcome === "cancelled") return;
    btn.textContent = { shared: "Shared!", copied: "Copied!" }[outcome] || "Copy failed";
    if (outcome !== "failed" && onShare) onShare(text);
  });
  return { destroy: () => screen.remove() };
}
