# Lab-Journey Screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the briefing-first entry and the terminal-style result with the lab-journey screens: home before and after, autopsy report, stats terminal, archive, share card, practice, intake and coaching. Back them with a per-device history, a discoveries log and simulated rarity.

**Architecture:**
- **Data:** pure, DOM-free modules (`src/journey.js`, `src/rarity.js`) derive everything the screens show from `storage` plus the run `result`.
- **Screens:** each one is a `src/ui/<screen>.js` file that exports a pure `<screen>Model(...)`, which the tests cover, and a `show<Screen>(root, model, handlers)`, which builds DOM over a fixed 390×844 scene (`src/ui/scene.js`).
- **Rarity:** `tools/build_rarity.mjs` precomputes per-day tables into `data/rarity/<key>.json`.
- **Flow:** `main.js` routing gains a `home` screen in front of the existing game states.

**Tech Stack:** plain ES modules, DOM, Canvas 2D, Web Share API, `node --test`, Node v24.14.0.

**Spec:** `docs/superpowers/specs/2026-10-28-lab-journey-screens-design.md` (read it and open the boards in `docs/mockups/2026-10-28-lab-screens/boards/`: every coordinate, colour, font and line of copy below comes from there). Rarity background: `docs/2026-10-28-rarity-and-recognition-design.md` §3.2, §4.1.

## Global Constraints

- **No emojis** in any screen, share text or share image. The existing `♪` mute glyph stays.
- **Fonts:** Allerta Stencil, VT323, Special Elite, Gochi Hand and IBM Plex Mono, self-hosted as `.woff2` under `assets/fonts/` (all OFL, with the licence files copied alongside). They are not loaded from Google at runtime. Pixelify Sans stays for the fight HUD.
- **Layout:**
  - every scene is laid out in 390×844 design pixels and scaled uniformly to fit the viewport, letterboxed with `#07060F`;
  - pixel art uses `image-rendering: pixelated`;
  - no element may overlap text.
- **Accessibility:** every tappable object is a `<button>` or `<a>` with an `aria-label`. Body text has at least 4.5:1 contrast.
- **Modules:** no DOM access at module import time, because the tests import every `src/` module under Node.
- **Share card:** no build, item, reaction or boss-counter names, in either the image or the text.
- **Archive:** never shows a name, recipe or hint for an entry the player hasn't found.
- **Practice:** never writes history, streak or discoveries, and never uses today's or tomorrow's day key.
- **Gates for every task:** `node --test` (697 pass now, the count only grows) and `node tools/verify_build.mjs` ("ALL GATES PASSED"). For art changes, also `python3 tools/verify_art_guardrails.py`.
- **Commits:** stage explicit paths only. Never stage `docs/agent-handoff.md` or `tools/autonomous_midnight_runner.py`. End every message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Don't push.

## Review Focus

1. **Storage blocked or empty** (private mode, first launch): every screen renders with zero dives. Stats shows 0s, and the archive shows only dark jars.
2. **Saved results from before this change** have no `layersBroken`, `reactionIds` or `anomaly`. The autopsy and home-after screens render them and skip the missing lines.
3. **Day rollover while the app is open:** once the countdown reaches 0, home-after must offer the new day's dive, not stay on "FILED".
4. **No rarity table for the day** (offline, a 404, or a day past the precomputed range): Anomaly lines are hidden everywhere and nothing throws.
5. **Phones that aren't 390×844** (360×640, 430×932, landscape tablet): the scene scales without cropping text or tap targets.

Each item is pinned by a test in the task that owns the code; it's named in that task.

---

### Task 1: Run record, history and journey derivations

**Files:**
- Modify: `src/game.js` (`finish`)
- Modify: `src/combat.js:100` (layer-break branch)
- Modify: `src/world.js:106` (world init)
- Modify: `src/storage.js`
- Create: `src/journey.js`
- Test: `tests/journey.test.js`, `tests/game.test.js`, `tests/storage.test.js` (new)

**Interfaces:**
- **Produces, in the `result` from `finish`:**
  - `result.layersBroken: 0..3`, read from `world.layersBroken`, a new counter starting at 0. It goes up wherever `events.layerBreak` is pushed, and also on the final kill: on a clear it is 3.
  - `result.reactionIds: string[]`.
  - `result.firstPick: string|null`, which is `w.picks[0] ?? null`.
- **Produces, on storage:**
  - `storage.getProfile(): { subject: string, signature: number[][][]|null, onboarded: boolean }`. On the first call it creates the profile, with `subject` a 4-digit string from `mulberry(hash(String(Date.now())))`, 1000–9999.
  - `storage.saveProfile(profile)`.
  - `storage.history(): DiveRecord[]`, sorted by key ascending.
  - `storage.recordDive(result)`, which is idempotent per key.
  - `storage.discoveries(): { id, kind, key, dive }[]`.
  - `storage.logDiscoveries(result)`, which adds each `reactionId` (kind `"reaction"`), each `build` id (`"mutation"`), the boss strain id (`"specimen"`) and the gun (`"gun"`), first-seen only.
- **`DiveRecord`** is `{ key, dive, cleared, tierReached, layersBroken, time, clearTime, kills, weapon, build, reactionIds, anomaly }`.
- **Produces, in `src/journey.js`:**
  - `streak(history, todayKey) -> number`;
  - `nextKey(key) -> string`;
  - `msUntilNextDay(now: Date) -> number`;
  - `last28(history, todayKey) -> ("dived"|"missed"|"future")[]`, oldest first and ending on today;
  - `depthCounts(history) -> { f2, f3, f4, f5, boss, clear }`;
  - `specimenRecord(history) -> { [strainId]: { met, down } }`;
  - `totals(history) -> { dives, clearedPct, best: number|null }`, where `best` is the fastest clearTime.

- [ ] **Step 1: Write the failing tests**

```js
// tests/journey.test.js
test("streak counts back from today, or from yesterday if today not dived", () => {
  const h = ["2026-10-25","2026-10-26","2026-10-27"].map((key) => ({ key }));
  assert.equal(streak(h, "2026-10-27"), 3);
  assert.equal(streak(h, "2026-10-28"), 3);   // today still open
  assert.equal(streak(h, "2026-10-29"), 0);   // missed the 28th
  assert.equal(streak([], "2026-10-28"), 0);
});
test("last28 ends on today and marks dived/missed", () => {
  const out = last28([{ key: "2026-10-28" }], "2026-10-28");
  assert.equal(out.length, 28); assert.equal(out[27], "dived"); assert.equal(out[26], "missed");
});
test("totals with no dives", () => assert.deepEqual(totals([]), { dives: 0, clearedPct: 0, best: null }));
// tests/storage.test.js
test("recordDive is idempotent and history survives a throwing backend", () => {
  const s = createStorage({ getItem() { throw 0; }, setItem() { throw 0; } });
  s.recordDive({ key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: [], stats: { kills: 3, time: 90, weapon: "rifle" } });
  s.recordDive({ key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: [], stats: { kills: 3, time: 90, weapon: "rifle" } });
  assert.equal(s.history().length, 1);
  assert.match(s.getProfile().subject, /^\d{4}$/);
});
// tests/game.test.js
test("finish records layersBroken, reactionIds and firstPick", () => { /* drive a game to result with the harness; assert typeof r.layersBroken === "number", Array.isArray(r.reactionIds), "firstPick" in r */ });
```

- [ ] **Step 2: Run** `node --test tests/journey.test.js tests/storage.test.js tests/game.test.js`. Expected: FAIL (the module is missing and the fields are undefined).
- [ ] **Step 3: Implement** the counter, the result fields, the storage methods and `journey.js`.
  - **Storage keys:** `profile`, `history`, `discoveries`. They go through the existing `PREFIX` and memory fallback but skip the `started` check, using a new `readRaw`.
  - **Day keys** are `YYYY-MM-DD`. Do the date arithmetic in UTC on the key string, not on local `Date` parsing.
- [ ] **Step 4: Run** the full `node --test` and `node tools/verify_build.mjs`. Expected: all pass.
- [ ] **Step 5: Commit** `src/game.js src/combat.js src/world.js src/storage.js src/journey.js tests/journey.test.js tests/storage.test.js tests/game.test.js` with the message `feat(journey): dive history, discoveries and derived stats`.

### Task 2: Simulated rarity tables and Anomaly

**Files:**
- Create: `src/rarity.js`, `tools/build_rarity.mjs`, `data/rarity/` (generated JSON)
- Modify: `src/harness.js` (`simulateRun` return)
- Test: `tests/rarity.test.js`

**Interfaces:**
- **Consumes:** `result.reactionIds` and `result.firstPick` (Task 1), and `simulateRun(key, strategy, seed)`.
- **Produces:**
  - `simulateRun(...)` also returns `reactionIds: string[]`, `firstPick: string|null` and `buildIds: string[]` (no levels).
  - `buildSignature(ids: string[]) -> string`: sorted, unique, joined with `"+"`.
  - `buildTable(key, runs: SimRun[]) -> RarityTable`, where `RarityTable` is `{ key, n, builds: {sig: count}, firstPicks: {id: count}, reactions: {id: count} }`.
  - `anomalyFor(result, table) -> { cls: 1..5, name, oneIn: number, rareFact: string } | null` (null when the table is null).
  - `foundByPct(id, table) -> number|null`.
  - `loadRarity(key, fetchImpl = fetch) -> Promise<RarityTable|null>`, which fetches `data/rarity/<key>.json` and returns null on any failure.
  - `CLASS_NAMES = ["Baseline","Deviant","Aberrant","Anomaly","Unclassified"]`.
- **Scoring** (decided here; tune later on real feel):
  - `f(x) = (count(x) + 1) / (n + 1)`.
  - `p = min(f(build signature), f(firstPick), min over the player's reactions of f(reaction))`.
  - `oneIn = Math.round(1 / p)`.
  - Class: V if `p < 0.001` or any of the player's reactions has count 0; IV if `p < 0.01`; III if `p < 0.05`; II if `p < 0.25`; otherwise I.
  - `rareFact` names whichever feature gave `p`. That is internal-only text for the autopsy and the specimen file, never for the share card.

- [ ] **Step 1: Write the failing tests**

```js
test("anomalyFor classes by rarest feature", () => {
  const table = { key: "k", n: 999, builds: { "a+b": 900 }, firstPicks: { a: 900 }, reactions: { pinball: 4 } };
  const common = anomalyFor({ build: ["b","a"], firstPick: "a", reactionIds: [] }, table);
  assert.equal(common.cls, 1);
  const rare = anomalyFor({ build: ["b","a"], firstPick: "a", reactionIds: ["pinball"] }, table);
  assert.equal(rare.cls, 4); assert.equal(rare.oneIn, 200);
  const unseen = anomalyFor({ build: ["a"], firstPick: "a", reactionIds: ["nova"] }, table);
  assert.equal(unseen.cls, 5);
});
test("no table, no anomaly", () => assert.equal(anomalyFor({ build: [], reactionIds: [] }, null), null));
test("loadRarity returns null on 404 or throw", async () => {
  assert.equal(await loadRarity("2026-10-28", async () => ({ ok: false })), null);
  assert.equal(await loadRarity("2026-10-28", async () => { throw new Error("offline"); }), null);
});
test("buildTable is deterministic for a key", () => { /* two buildTable(simulate 30 runs) calls deep-equal */ });
```

- [ ] **Step 2: Run** `node --test tests/rarity.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** `src/rarity.js`, the `simulateRun` fields and `tools/build_rarity.mjs`.
  - **CLI:** `--from YYYY-MM-DD --days N --runs R`, with defaults: from today, 60 days, 600 runs.
  - **Strategies:** seeds `0..R-1`, cycling `synergy`, `firstCard` and `random`.
  - **Output:** one JSON per day, under 20 KB each.
  - One run takes about 67 ms, so 60 days × 600 runs is about 40 minutes. Run it in the background.
- [ ] **Step 4: Generate** with `node tools/build_rarity.mjs --days 14 --runs 600` (in the background), then run the gates.
- [ ] **Step 5: Commit** `src/rarity.js src/harness.js tools/build_rarity.mjs data/rarity tests/rarity.test.js` with the message `feat(rarity): simulated per-day rarity tables and Anomaly class`. Note in the commit body that the remaining 46 days still have to be generated before release.

### Task 3: Scene foundation (fonts, scene art, scaler)

**Files:**
- Create: `assets/fonts/*.woff2` plus `assets/fonts/OFL-*.txt`, `src/ui/scene.js`, `src/ui/lab-type.css.js`
- Create: `assets/ui/scenes/{lab_scene,lab_after,desk,desk_top,intake_desk,intake_top,crt,archive,silhouette}.png`, copied from `docs/mockups/2026-10-28-lab-screens/art/`
- Modify: `assets/manifest.json` (register the scenes, following the existing `ui` entries)
- Test: `tests/scene.test.js`

**Interfaces:**
- **Produces:**
  - `fitScale(vw, vh) -> { scale, left, top }` for a 390×844 stage, centred and letterboxed. It's pure and tested.
  - `createScene(root, { art, label }) -> { stage: HTMLElement, place(el, { x, y, w?, h?, rot? }), destroy() }`. It builds a fixed 390×844 stage with `transform: scale(...)` and refits on `resize`.
  - `LAB_FONTS_CSS: string`, the `@font-face` rules plus `.ff-stencil`, `.ff-crt`, `.ff-type`, `.ff-hand` and `.ff-form`. It's injected once by `ensureLabType()`.
  - `INK = { red: "#D8263C", green: "#2F7A4E", purple: "#8B3FD9", blue: "#1F3FA8" }`, the paper colours `PAPER = { report: "#F4F1E8", form: "#F6E7A1", tag: "#E6CF9A" }`, and `CRT = "#5BE38A"`.

- [ ] **Step 1: Failing test** (Review Focus 5):

```js
test("fitScale letterboxes without cropping", () => {
  for (const [w, h] of [[390,844],[360,640],[430,932],[1024,768]]) {
    const { scale, left, top } = fitScale(w, h);
    assert.ok(390 * scale <= w + 0.01 && 844 * scale <= h + 0.01);
    assert.ok(left >= 0 && top >= 0);
  }
});
```

- [ ] **Step 2: Run** `node --test tests/scene.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Download the five font families as latin-subset woff2 from the Google Fonts CSS API (`fonts.gstatic.com` URLs), plus each family's OFL licence.
  - Copy the scene PNGs and register them.
- [ ] **Step 4: Run** the gates plus `python3 tools/verify_art_guardrails.py`. Expected: all pass.
- [ ] **Step 5: Commit** `assets/fonts assets/ui/scenes assets/manifest.json src/ui/scene.js src/ui/lab-type.css.js tests/scene.test.js` with the message `feat(ui): lab scene stage, self-hosted lab fonts, scene art`.

### Task 4: Home before and after, plus routing

**Files:**
- Create: `src/ui/home.js`
- Modify: `src/main.js` (`sync`, `showLocked`), `index.html` (drop nothing; Pixelify stays)
- Test: `tests/home.test.js`

**Interfaces:**
- **Consumes:** `streak`, `msUntilNextDay` and `nextKey` (Task 1), `storage.history()` and `getProfile()`, `anomalyFor` and `loadRarity` (Task 2), and `createScene` (Task 3).
- **Produces:**
  - `homeModel({ todayKey, history, profile, result, anomaly, now }) -> HomeModel`, where `HomeModel` is `{ after: boolean, subject, streakDays, tally: number, dive, dateLabel, outcomeLine, countdown: "HH:MM", file: { dive, stamp, cls, oneIn, fact } | null, teaser }`.
    - `after` is true when `history` has `todayKey`.
    - `outcomeLine` is `"TERMINATED · FLOOR 4"`, or `"NEUTRALISED · 2:51"` on a clear.
    - `teaser` is `"tmrw: " + <tomorrow's strain first layer, lowercased>`, using `bossForDay(nextKey(todayKey))` and `BOSS_LAYERS`. The teaser names only the first layer, as in the mockup.
  - `showHome(root, model, { onDive, onNotebook, onStats, onPractice, onHowTo, onTransmit, onOpenFile }) -> { destroy }`.
- **Layout:**
  - **Before:** use the coordinates in `boards/HomeLab.dc.html`.
  - **After:** use `boards/HomeLabAfter.dc.html`.
  - **The diver** is `assets/hero/hero_menu_pose_<day.weapon>.png` at left 150, top 418, 90×106. If that file is missing from the manifest, fall back to `hero_s0_stand_<weapon>.png`.
  - **Tally marks** are drawn as divs (one 3×18 bar per day, grouped in fives with a diagonal), not text glyphs.
  - **The countdown** re-renders every 30 s. When `msUntilNextDay` hits 0, call `onDayRollover` (passed in from main), which reloads the page.
  - **Practice hatch label:** before the dive it reads `PRACTICE · AFTER TODAY'S DIVE` and is disabled; after the dive it reads `PRACTICE`.
  - **Motion** (CSS only):
    - 6 bubbles rise through the tank on staggered 3–5 s loops, before the dive only;
    - the console cursor blinks at 1 s;
    - DIVE sinks 4 px with a darker inset while pressed;
    - after the dive, the specimen file slides up out of the slot over 600 ms the first time home-after is shown that day.
  - Honour `prefers-reduced-motion` by turning all of these off.
- **Routing in `main.js`:** a new screen value `"home"` is shown when `game.state` is `"briefing"` (before) or `"locked"` (after), unless the player has moved past it. DIVE runs `game` briefing → `showBriefing` as now. "Back to lab" from the result screen shows the home-after screen. The `?sim` and `?dev` paths keep their current behaviour.

- [ ] **Step 1: Failing tests:**

```js
test("before-dive model", () => {
  const m = homeModel({ todayKey: "2026-10-28", history: [{ key: "2026-10-27" }], profile: { subject: "0427" }, now: new Date("2026-10-28T09:38:00Z") });
  assert.equal(m.after, false); assert.equal(m.streakDays, 1); assert.equal(m.subject, "0427");
});
test("after-dive model hides Anomaly with no table (Review Focus 4) and tolerates old results (Review Focus 2)", () => {
  const old = { key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: [] }; // no layersBroken/reactionIds
  const m = homeModel({ todayKey: "2026-10-28", history: [old], profile: { subject: "0427" }, result: old, anomaly: null, now: new Date() });
  assert.equal(m.after, true); assert.equal(m.file.cls, null); assert.equal(m.outcomeLine, "TERMINATED · FLOOR 4");
});
test("rollover: after-dive becomes before-dive on the next key (Review Focus 3)", () => {
  const h = [{ key: "2026-10-28" }];
  assert.equal(homeModel({ todayKey: "2026-10-29", history: h, profile: { subject: "0427" }, now: new Date() }).after, false);
});
test("no emoji in any home copy", () => { /* JSON.stringify(model) has no /\p{Extended_Pictographic}/u */ });
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `home.js` and the routing. After `finish`, `main.js` calls `storage.recordDive(result)` and `storage.logDiscoveries(result)`. Load the rarity table at startup with `loadRarity(key)`, and store `result.anomaly = anomalyFor(result, table)` before saving.
- [ ] **Step 4: Verify.** Run the gates. Then start the preview, `preview_start` with `{ name }` from `.claude/launch.json` (add a static-server entry if there isn't one), on `?sim&fresh`. Screenshot the before and after states at 390×844 and at 360×640, and confirm against the boards that nothing overlaps.
- [ ] **Step 5: Commit** `src/ui/home.js src/main.js tests/home.test.js` with the message `feat(ui): lab home before and after the dive`.

### Task 5: Autopsy report

**Files:**
- Modify: `src/ui/result.js` (keep `shareText`, `autopsy`, `layerVerdicts`, `formatTime` and `defaultShare`; replace `showResult`'s DOM)
- Modify: `src/audio.js` (add `playStamp()`, a short low thump, through the same instance pattern as `playBoom`)
- Test: `tests/result.test.js`

**Interfaces:**
- **Consumes:** `autopsy`, `layerVerdicts`, `anomalyFor` output on `result.anomaly`, `profile.subject` and `createScene`.
- **Produces:**
  - `reportModel(result, { subject, discoveries }) -> ReportModel`, where `ReportModel` is `{ stamp: "TERMINATED"|"NEUTRALISED", header: { dive, date, subject }, fields: [label, value][], layers: { name, state: "countered"|"resisted"|"not reached", by }[], margin: string, mutations: id[], reactions: { name, newToScience }[], anomaly: { name, cls, oneIn } | null, signoff: string }`.
  - `showResult(root, result, { subject, discoveries, onShare, onBack, onReset, note })` keeps its call shape for `main.js`. `onBack` replaces the old locked note.
- **Copy:**
  - **Fields:** `Cause` (or `Outcome` on a clear), `Time in water`, `Confirmed kills`, `Issued weapon`.
  - **Layer states:** a broken layer is "countered", plus its `by` elements. The first unbroken layer is "resisted", and later layers are "not reached". Use `result.layersBroken` when present; otherwise, on a clear, all three are countered, and otherwise none are.
  - **Margin note:**
    - on a clear: `"all three. textbook."`;
    - otherwise: `"needed " + counter for the resisting layer, lowercased`.
  - **`newToScience`** is true when `foundByPct(id, table) < 5` (the threshold from the rarity note §3.3).
  - **Sign-off:** one line from a fixed list of six Dr. V lines, chosen by `hash(result.key)`. Write them in the mockup's voice: lowercase and deadpan.
- **Layout:**
  - **Terminated:** `boards/Autopsy.dc.html`. **Cleared:** `boards/AutopsySolved.dc.html`. The polaroid uses the boss sprite already used by the briefing.
  - The stamp lands with a 180 ms scale-in from 1.6 to 1 plus `playStamp()`.
  - The actions sit at the sheet bottom (`margin-top: auto`).
  - The path map (`web.js`) is no longer shown.
  - When `profile.signature` exists, draw it small (an SVG path scaled to 90×30, in blue ink) beside "Subject 0427" in the header.

- [ ] **Step 1: Failing tests** (Review Focus 2):

```js
test("report for an old saved result without new fields", () => {
  const m = reportModel({ key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: [] }, { subject: "0427", discoveries: [] });
  assert.equal(m.stamp, "TERMINATED"); assert.equal(m.anomaly, null);
  assert.deepEqual(m.layers.map((l) => l.state), ["resisted", "not reached", "not reached"]);
});
test("cleared report", () => { /* cleared:true, layersBroken:3 -> stamp NEUTRALISED, margin "all three. textbook." */ });
test("share text still has no build or counter names", () => { /* existing shareText tests stay green */ });
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Verify.** Run the gates, then screenshot both outcomes in the preview (`?dev` can force a result) and check them against the boards.
- [ ] **Step 5: Commit** `src/ui/result.js src/audio.js tests/result.test.js` with the message `feat(ui): autopsy report sheet`.

### Task 6: Share card image

**Files:**
- Create: `src/ui/sharecard.js`
- Modify: `src/ui/result.js` (TRANSMIT uses the image), `src/ui/home.js` (TRANSMIT FILE)
- Test: `tests/sharecard.test.js`

**Interfaces:**
- **Produces:**
  - `cardModel(result, { subject, discoveries, table }) -> { dive, date, subject, cls: string|null, oneIn, outcome, layers: "2 of 3", time, gun, log: ("clear"|"died"|"none")[6], finds: number, newFinds: number }`. The six log cells are floors 1–5 plus the boss.
  - `drawShareCard(ctx, model, images) -> void`, drawn at 1080×1350 (the board's 540×675 × 2) to `boards/ShareCard.dc.html`.
  - `shareCard(result, opts) -> Promise<"shared"|"downloaded"|"copied"|"failed">`, which tries the steps below in order:
    1. `navigator.share({ files: [png] })` when `canShare` allows it;
    2. download (an `<a download="daily-lab-<dive>.png">`);
    3. fall back to `defaultShare(shareText(result))`.
- **The text version** stays `shareText`, with one change: a line `Anomaly class IV · 1 in 240` when the anomaly exists. Still no build names.

- [ ] **Step 1: Failing tests:**

```js
test("card model carries no build, reaction or counter names", () => {
  const r = { key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: ["frostbite_fang"], reactionIds: ["pinball"], layersBroken: 1, stats: { time: 151, weapon: "rifle" } };
  const s = JSON.stringify(cardModel(r, { subject: "0427", discoveries: [], table: null }));
  for (const banned of ["frostbite", "pinball", "Radiation", "Frost"]) assert.ok(!s.toLowerCase().includes(banned.toLowerCase()));
});
test("dive log cells", () => { /* tierReached 4, not cleared -> ["clear","clear","clear","died","none","none"] */ });
test("shareCard falls back to text when files cannot be shared", async () => { /* stub navigator without canShare; expect defaultShare called */ });
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Draw with the lab fonts. `await document.fonts.load(...)` before drawing.
- [ ] **Step 4: Verify.** Run the gates. In the preview, export the PNG and view it (save via `javascript_tool` to a data URL and screenshot it), checking that the footer isn't clipped and the barcode doesn't overlap text.
- [ ] **Step 5: Commit** `src/ui/sharecard.js src/ui/result.js src/ui/home.js tests/sharecard.test.js` with the message `feat(share): specimen label share card`.

### Task 7: Stats terminal

**Files:**
- Create: `src/ui/stats.js`
- Test: `tests/stats.test.js`

**Interfaces:**
- **Consumes:** `totals`, `streak`, `depthCounts`, `last28` and `specimenRecord` (Task 1); `STRAIN_NAMES`.
- **Produces:**
  - `statsModel(history, todayKey) -> { header, big: { dives, clearedPct, streak, best }, depth: { label, count, today }[], days: string[28], specimens: { name, down, met }[], highlights: { peakAnomaly, bestGun, rarestFind } }`.
  - `showStats(root, model, { onNotebook, onShare, onLab })`.
- **Layout:** `boards/Stats.dc.html`, on the `crt.png` casing.
  - Bars and squares are divs; no block glyphs.
  - Add scanlines with a repeating-linear-gradient overlay, plus a CSS flicker of 4 s steps at an opacity of 0.97–1.
  - Keys N, S and L work as well as taps.

- [ ] **Step 1: Failing tests:** an empty history gives `big.dives === 0`, `best === null`, 28 days and 3 specimen rows with `met === 0` (Review Focus 1). A history with today's floor-4 death marks `depth.find(d => d.today).label === "F4"`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Verify.** Run the gates and take a preview screenshot, checking that the "14"-style big numbers don't overflow.
- [ ] **Step 5: Commit** `src/ui/stats.js tests/stats.test.js` with the message `feat(ui): stats terminal`.

### Task 8: The Archive (lab notebook)

**Files:**
- Create: `src/ui/archive.js`
- Test: `tests/archive.test.js`

**Interfaces:**
- **Consumes:** `storage.discoveries()` and `foundByPct` with today's table; `REACTIONS`, the augment catalogue, `STRAIN_NAMES` and `WEAPONS`.
- **Produces:**
  - `archiveModel(discoveries, tab, table) -> { tab, found: number, total: number, jars: { code, found, colour?, name?, recipe?, effect?, firstSeen?, foundBy? }[] }`.
    - Codes are `R-01`… for reactions, `M-01`… for mutations, `S-01`… for specimens and `G-01`… for guns, in catalogue order.
  - `showArchive(root, model, { onTab, onBack })`.
- **The rule:** an unfound jar object has only `code` and `found: false`. Tests assert this key set exactly.
- **Layout:** `boards/Notebook.dc.html`.
  - Tapping a found jar shows the manila tag.
  - Tapping a dark jar does nothing except a dull clink (reuse `playHit` at low gain, or skip the sound).

- [ ] **Step 1: Failing test:**

```js
test("unfound jars leak nothing", () => {
  const m = archiveModel([], "reactions", null);
  assert.equal(m.found, 0);
  for (const j of m.jars) assert.deepEqual(Object.keys(j).sort(), ["code", "found"]);
});
```

  Also test that a found reaction carries its name, recipe and `firstSeen`, and that `foundBy` is null when the table is null.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Verify.** Run the gates and take a preview screenshot of the reactions tab and one open tag.
- [ ] **Step 5: Commit** `src/ui/archive.js tests/archive.test.js` with the message `feat(ui): the archive notebook`.

### Task 9: Practice tank

**Files:**
- Create: `src/practice.js`
- Modify: `src/main.js`
- Test: `tests/practice.test.js`

**Interfaces:**
- **Produces:**
  - `practiceKey(rng) -> string`: a random day key between `2001-01-01` and `2019-12-31`. That range is before any real dive, so it can never be today or tomorrow.
  - `main.js`, on the PRACTICE hatch, reloads with `?practice=<key>`. When that parameter is present, `main` builds the game on `createStorage(undefined)` (in memory), skips `recordDive`, `logDiscoveries` and the rarity load, and shows a stencil tag `PRACTICE · UNRANKED` in the corner. The result screen shows the report with the TRANSMIT button removed and a "back to lab" action.
  - The hatch only works when `history` has today's key.

- [ ] **Step 1: Failing test:** over 1000 RNG draws, `practiceKey` always matches `/^20(0\d|1\d)-\d\d-\d\d$/` and is a valid date.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Verify.** Run the gates. In the preview, play a practice run to death, confirm that `localStorage` history is unchanged (via `javascript_tool`), and that the result has no TRANSMIT.
- [ ] **Step 5: Commit** `src/practice.js src/main.js tests/practice.test.js` with the message `feat(practice): unranked practice after the daily dive`.

### Task 10: Intake form and first-dive coaching

**Files:**
- Create: `src/ui/intake.js`, `src/ui/coaching.js`
- Modify: `src/main.js`, `src/world.js` (a `world.hold` flag)
- Test: `tests/intake.test.js`, `tests/coaching.test.js`

**Interfaces:**
- **Consumes:** `getProfile()` and `saveProfile()` (Task 1), and `createScene`.
- **Produces:**
  - `inkLength(strokes: number[][][]) -> number`, the summed segment length in design pixels.
  - `SIGNED_MIN_INK = 120`.
  - `showIntake(root, { subject, date }, onDone(strokes))`. The layout comes from `boards/Intake.dc.html`, and the stroke logic is the same as the board's `renderVals`.
  - **The gate:** ENTER THE TANK appears and the ADMITTED stamp goes solid at opacity 0.9 when `inkLength >= SIGNED_MIN_INK`. Use length, not the board's point count, so one long scribble works.
  - **On done:** `saveProfile({ ...p, onboarded: true, signature: strokes })`.
  - **`coachSteps`** is `[{ id: "move", text: "this is you, 0427. drag anywhere to swim." }, { id: "aim", text: "your gun fires on its own, at whatever is closest." }, { id: "enemy", text: "those things want to touch you. don't let them." }, { id: "dash", text: "tap to dash. you can't be hurt mid-dash." }]`. Substitute the subject number for 0427.
  - **`coachState(prev, events) -> { stepIndex, done }`.** It advances on these events:
    - `move`: the player has moved at least 40 px;
    - `aim`: 2 s after move;
    - `enemy`: the first enemy has come within 120 px, or 4 s have passed;
    - `dash`: the first dash.
  - **`showCoaching(root, getState, onSkip)`** draws the yellow marker notes (Gochi Hand, `#F4E04D`) as an overlay, plus "REC · DR. V OBSERVING · FIRST RELEASE" and "tap to skip".
  - **`world.hold`:** while it is true, `update` leaves the floor timer and spawns alone, and enemies stay at their bulkheads. It's set at release when `!profile.onboarded`, and cleared on the first `move` event or on skip.
- **Routing:** on the first launch (`!profile.onboarded`), intake is shown in front of home.

- [ ] **Step 1: Failing tests:**
  - `inkLength([[[0,0],[3,4]]]) === 5`;
  - a 10-point dot cluster stays below `SIGNED_MIN_INK`;
  - `coachState` advances move → aim → enemy → dash and ends `done`;
  - a world with `hold: true` has the same `tierT` and enemy count after `update(world, 1)` with no input.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Verify.** Run the gates; `verify_build` must still pass, since bots never set `hold`. Then, in the preview on `?sim&fresh`, sign with a drawn stroke via `left_click_drag`, enter the tank, and confirm the notes appear and fade as you move and dash.
- [ ] **Step 5: Commit** `src/ui/intake.js src/ui/coaching.js src/main.js src/world.js tests/intake.test.js tests/coaching.test.js` with the message `feat(onboarding): intake form and first-dive coaching`.

### Task 11: Full-journey pass

**Files:** fixes only, in whatever files the pass turns up.

- [ ] **Step 1:** On `?sim&fresh` in the preview, play the journey at 390×844:
  1. intake;
  2. home before;
  3. briefing and draft;
  4. run to death;
  5. autopsy;
  6. TRANSMIT image;
  7. back to lab (home after);
  8. stats;
  9. archive;
  10. practice run.

  Repeat at 360×640. Screenshot each screen.
- [ ] **Step 2:** Run an overlap check on each screen with `javascript_tool`. For every pair of text-bearing elements, compare their `getBoundingClientRect()`s; there must be no intersections. Fix any that appear.
- [ ] **Step 3:** Grep `src/` for emoji: `grep -nP "[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]" src -r`. Expected: only the existing mute glyph line, if any.
- [ ] **Step 4:** Run the full gates and the art audit.
- [ ] **Step 5:** Commit the fixes with the message `fix(ui): journey pass`, then append a short entry to the shared log only if Mathew asks. `docs/agent-handoff.md` is not staged by this plan.
