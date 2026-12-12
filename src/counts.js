// Counting the loop (viral loop V9, docs/2026-11-15-viral-loop-design.md call 8): counts only, kept per day, no personal data.
// Not a sim file. The Worker (server/src/counts.js) imports COUNT_KINDS and validCount; main.js drives createCounter.
//   share     dare (the autopsy's TRANSMIT), clip (a clip shared or saved), invite (a lab invite sent)
//   open      the page opened from a link: r (a dare's run link), lab (a lab invite), watch (a shared replay)
//   link_dive a device's first dive ever, after arriving by one of those links
//   dive      a device's daily dive (the return rate's denominator)
//   return    a daily dive by a device that dived the board day before
//   orient    the orientation tank: start (it opened), then done (played to its report) or skip (skipped to it) (launch plan L6 funnel)
//   depth     a daily run reached depth 3 (launch plan L6 funnel)
//   end       where the ranked daily ended: the lab depth it died on (1-6), or clear (completion plan 1.6: where do runs stop?)
//   again     DIVE AGAIN pressed after the ranked daily (completion plan 1.6: do they want another go?)
// A device counts each (day, kind, src) once (createCounter remembers today's in its store), so a count reads as "devices that did it".
// Wordle's own numbers came from the same few counts: shares, opens from a share, and who came back the next day.
export const COUNT_KINDS = Object.freeze({
  share: ["dare", "clip", "invite"],
  open: ["r", "lab", "watch"],
  link_dive: ["r", "lab", "watch"],
  dive: [""],
  return: [""],
  orient: ["done", "skip", "start"],
  depth: ["3"],
  end: ["1", "2", "3", "4", "5", "6", "clear"],
  again: [""],
});
export const validCount = (kind, src = "") => Object.hasOwn(COUNT_KINDS, kind) && COUNT_KINDS[kind].includes(src);

// The board day before a "YYYY-MM-DD" key (calendar arithmetic on the key itself, so no time zone enters).
export function prevDay(key) {
  const d = new Date(key + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

// Which link opened the page: ?r=<runId>, ?lab=<code>, ?watch=<runId> (not ?watch=mine, which is your own dive). null for none.
export function linkSource(params) {
  if (params.get("r")) return "r";
  if (params.get("lab")) return "lab";
  const w = params.get("watch");
  return w && w !== "mine" ? "watch" : null;
}

const COUNTED_KEY = "dailylab:counted", CAME_KEY = "dailylab:came-from";
// send(kind, src): posts one count (best effort; a lost one is not retried). store: localStorage or null (then counts aren't deduped
// across reloads). today: the board day key.
export function createCounter({ send, store = null, today }) {
  const load = (k) => { try { return JSON.parse(store?.getItem(k) ?? "null"); } catch { return null; } };
  const save = (k, v) => { try { if (v === null) store?.removeItem(k); else store?.setItem(k, JSON.stringify(v)); } catch { /* memory is enough */ } };
  let sent = load(COUNTED_KEY);
  if (!sent || sent.day !== today || !Array.isArray(sent.keys)) sent = { day: today, keys: [] };
  function count(kind, src = "") {
    const k = `${kind}:${src}`;
    if (!validCount(kind, src) || sent.keys.includes(k)) return false;
    sent.keys.push(k);
    save(COUNTED_KEY, sent);
    try { send(kind, src); } catch { /* best effort */ }
    return true;
  }
  return {
    count,
    // The page was opened from a link: counted, and kept until this device's first dive (link_dive), however many days later.
    arrived(src) {
      if (!validCount("open", src)) return;
      count("open", src);
      if (!load(CAME_KEY)) save(CAME_KEY, { src, day: today });
    },
    // A daily dive starts. history: the device's filed dives ({ key }), today's not among them yet.
    dived(history = []) {
      count("dive");
      if (history.some((r) => r.key === prevDay(today))) count("return");
      const came = load(CAME_KEY);
      if (came && !history.some((r) => r.key !== today)) count("link_dive", came.src);
      if (came) save(CAME_KEY, null); // only a first dive is the link's
    },
  };
}
