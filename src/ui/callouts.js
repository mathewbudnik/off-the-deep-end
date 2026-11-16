// One callout at a time in the fight (viral loop V8, docs/2026-11-15-viral-loop-design.md call 6). Banners and first-time toasts share
// one channel: one shows, the rest wait in line, and nothing shows while the canvas has the floor (a cue card, the boss warning, a layer
// break, the kill or the death). Hades queues its boon and objective notices the same way; Celeste keeps the screen quiet so a tell reads.
// Damage numbers stay out of it: they're feedback, not reading.
//   createCallouts(root, { hold, cut }) -> { push(item), poke(), clear(), destroy(), showing() }
//     item: { key, text, className, style?, seconds, stale, priority = 0, onShow? }
//       key: a callout already showing or waiting with the same key is not added again.
//       priority: a higher one goes ahead of lower ones still waiting (a banner before a toast); equal ones keep their order.
//       stale: seconds it may wait in line before it is dropped unseen. Time spent held by a beat doesn't count: the moment is still on.
//       onShow: called as it appears (the hint marks itself seen).
//   hold(): nothing new shows while true. cut(): a big beat; the callout on screen is taken down and goes back to the front of the line,
//     to show again whole once the beat is over (onShow is not called twice).
//   screenBeat(world): the canvas is calling something out (hold). screenCut(world): a cue card, a layer break, the kill or the death (cut).
//     A boss attack or the boss warning only holds: a toast already up may finish under it.
import { bossWarning } from "../render/draw.js";

export const screenCut = (world) => !!world && (world.state !== "fight" || world.deathT != null);
export const screenBeat = (world) => !!world && (screenCut(world) || !!bossWarning(world) || world.enemies.some((e) => e.busy));

export function createCallouts(root, { hold = () => false, cut = () => false } = {}) {
  const line = [];
  let current = null, el = null, timer = null, dead = false, heldAt = null;

  function takeDown() {
    if (timer) clearTimeout(timer);
    if (el) el.remove();
    el = null; current = null; timer = null;
  }
  function next() {
    if (dead) return;
    if (current) {
      if (!cut()) return;
      const back = current;
      takeDown();
      back.at = Date.now();
      line.unshift(back);
    }
    const now = Date.now();
    if (hold()) { heldAt ??= now; return; }
    if (heldAt != null) { for (const it of line) it.at += now - heldAt; heldAt = null; } // the wait behind a beat is forgiven
    while (line.length && now - line[0].at > line[0].stale * 1000) line.shift();
    if (!line.length) return;
    current = line.shift();
    if (!current.seen) { current.seen = true; current.onShow?.(); }
    el = (root.ownerDocument ?? document).createElement("div");
    el.className = current.className;
    if (current.style) el.style.cssText = current.style;
    el.textContent = current.text;
    root.appendChild(el);
    timer = setTimeout(() => { takeDown(); next(); }, current.seconds * 1000);
  }

  return {
    push(item) {
      if (dead || current?.key === item.key || line.some((it) => it.key === item.key)) return;
      const it = { priority: 0, ...item, at: Date.now() };
      const at = line.findIndex((q) => q.priority < it.priority);
      if (at < 0) line.push(it); else line.splice(at, 0, it);
      next();
    },
    poke: () => next(),
    showing: () => current?.key ?? null,
    clear() {
      line.length = 0;
      takeDown();
      heldAt = null;
    },
    destroy() { dead = true; this.clear(); },
  };
}
