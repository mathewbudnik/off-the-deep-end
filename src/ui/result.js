// Result screen and the shareable text. No DOM access at import time.
import { getAugment } from "../augments.js";
import { ensureStyle, h, formatTime } from "./lab.js";

export { formatTime };

// result = { key, build: id[], tierReached, cleared, clearTime?, overtime?, reactions?: string[] }
export function shareText(result) {
  const icons = result.build.map((id) => getAugment(id)?.icon ?? "").join("");
  const last = result.cleared
    ? `Cleared ${formatTime(result.clearTime ?? 0)}${result.overtime != null ? ` · overtime ${formatTime(result.overtime)}` : ""}`
    : `Tier ${result.tierReached}`;
  return `Daily Lab ${result.key}\nBuild: ${icons}\n${last}`;
}

async function defaultShare(text) {
  if (navigator.share) {
    await navigator.share({ text });
    return true;
  }
  await navigator.clipboard.writeText(text);
  return false;
}

export function showResult(root, result, { onShare, note } = {}) {
  ensureStyle();
  const screen = h("div", "dl");
  screen.style.justifyContent = "center";
  const text = shareText(result);
  const btn = h("button", "dl-btn", "Share");
  if (note) screen.append(h("div", "dl-title", note));
  screen.append(h("div", "dl-title", result.cleared ? "Cleared!" : "Lost in the deep"), h("div", "dl-pre", text));
  if (result.reactions && result.reactions.length) {
    screen.append(h("div", "dl-hint", "Found this run"), ...result.reactions.map((n) => h("div", "dl-react", n)));
  }
  screen.appendChild(btn);
  root.appendChild(screen);

  btn.addEventListener("click", async () => {
    try {
      const shared = await defaultShare(text);
      btn.textContent = shared ? "Shared!" : "Copied!";
      if (onShare) onShare(text);
    } catch {
      /* share cancelled or unavailable */
    }
  });
  return { destroy: () => screen.remove() };
}
