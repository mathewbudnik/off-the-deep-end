// Update check (Mathew 2026-11-19: a friend kept playing an old build on a tab left open). The page notes the deployed build
// (/__build, written by tools/stage_pages.mjs and answered by tools/serve.mjs) when it boots, asks again every few minutes and
// whenever the tab comes back into view, and reports a new build once. main.js reloads on that only on the home screen, never
// mid-dive, so the next look at home runs the new code and its patch notes. Borrowed from web apps that refresh to a new
// deploy at a safe moment (Discord, Slack); provisional.
//   isNewBuild(boot, latest) -> true when both are commit hashes and differ
//   watchBuild({ fetchBuild, onNew, every, timers, doc }) -> { check, stale, stop }
const HASH = /^[0-9a-f]{4,40}$/i;
export const isNewBuild = (boot, latest) => HASH.test(boot ?? "") && HASH.test(latest ?? "") && boot !== latest;

export function watchBuild({ fetchBuild, onNew, every = 5 * 60_000, timers = globalThis, doc = globalThis.document } = {}) {
  let boot = null, stale = null, busy = false;
  async function check() {
    if (busy || stale) return;
    busy = true;
    try {
      const hash = (await fetchBuild())?.hash ?? null;
      if (boot == null) { if (HASH.test(hash ?? "")) boot = hash; } // offline at boot: the first answer is the page's build
      else if (isNewBuild(boot, hash)) { stale = hash; onNew?.(hash); }
    } catch { /* offline: ask again later */ } finally { busy = false; }
  }
  const onShow = () => { if (doc.visibilityState === "visible") check(); };
  const id = timers.setInterval(check, every);
  id?.unref?.(); // Node (tests import main.js): never hold the process open; browsers return a number
  doc?.addEventListener?.("visibilitychange", onShow);
  const first = check();
  return { check, first, stale: () => stale, stop: () => { timers.clearInterval(id); doc?.removeEventListener?.("visibilitychange", onShow); } };
}
