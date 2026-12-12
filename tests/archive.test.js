import { test } from "node:test";
import assert from "node:assert/strict";
import { archiveModel, JARS_PER_PAGE } from "../src/ui/archive.js";
import { REACTIONS } from "../src/reactions.js";

test("unfound jars leak nothing", () => {
  for (const tab of ["reactions", "mutations", "specimens", "guns"]) {
    const m = archiveModel([], tab, null);
    assert.equal(m.found, 0);
    assert.ok(m.total > 0);
    for (const j of m.jars) assert.deepEqual(Object.keys(j).sort(), ["code", "found"]);
  }
});

test("reaction codes run in catalogue order", () => {
  const m = archiveModel([], "reactions", null);
  assert.equal(m.total, REACTIONS.length);
  assert.deepEqual(m.jars.slice(0, 2).map((j) => j.code), ["R-01", "R-02"]);
});

test("a found reaction carries its name, recipe, effect and first sighting", () => {
  const d = [{ id: "pinball-blast", kind: "reaction", key: "2026-10-21", dive: 3 }];
  const m = archiveModel(d, "reactions", null);
  const j = m.jars.find((x) => x.found);
  assert.equal(m.found, 1);
  assert.equal(j.name, "PINBALL BLAST");
  assert.match(j.recipe, / \+ /);
  assert.equal(j.effect, "Kills set off a blast.");
  assert.equal(j.firstSeen, "dive 003 · 21 Oct");
  assert.equal(j.foundBy, null);
  assert.match(j.colour, /^#[0-9a-f]{6}$/i);
});

test("found-by comes from today's table when it has the entry", () => {
  const d = [{ id: "pinball-blast", kind: "reaction", key: "2026-10-21", dive: 3 }];
  const m = archiveModel(d, "reactions", { n: 100, builds: {}, firstPicks: {}, reactions: { "pinball-blast": 9 } });
  assert.equal(m.jars.find((x) => x.found).foundBy, 9);
});

test("other tabs: mutations, specimens and guns", () => {
  const d = [{ id: "rage-juice", kind: "mutation", key: "2026-10-21", dive: 3 }, { id: "sentinel", kind: "specimen", key: "2026-10-21", dive: 3 }, { id: "rifle", kind: "gun", key: "2026-10-21", dive: 3 }];
  assert.equal(archiveModel(d, "mutations", null).jars.find((j) => j.found).name, "RAGE JUICE");
  assert.equal(archiveModel(d, "specimens", null).jars.find((j) => j.found).name, "THE SENTINEL");
  const g = archiveModel(d, "guns", null);
  assert.equal(g.total, 4);
  assert.equal(g.jars.find((j) => j.found).name, "PLASMA RIFLE");
  assert.equal(JARS_PER_PAGE, 12);
});

test("discoveries of retired content (cut 2026-11-01) are skipped, not counted or crashed on", async () => {
  const { archiveModel } = await import("../src/ui/archive.js");
  const old = [{ kind: "reaction", id: "cash-cow", day: "2026-10-30" }, { kind: "mutation", id: "loot-goblin", day: "2026-10-30" }];
  for (const tab of ["reactions", "mutations"]) {
    const m = archiveModel(old, tab, null);
    assert.equal(m.found, 0, tab);
    assert.ok(m.jars.every((j) => !j.found), tab);
  }
});

test("the mutations tab reads as items to the player", async () => {
  const { TAB_LABELS, KIND_LABELS, TABS } = await import("../src/ui/archive.js");
  assert.equal(TAB_LABELS.mutations, "items");
  assert.equal(KIND_LABELS.mutations, "ITEM");
  for (const t of TABS) assert.ok(TAB_LABELS[t], t);
  assert.ok(TABS.includes("mutations"), "the tab key is unchanged");
});

test("archive copy says divers, not subjects", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/ui/archive.js", import.meta.url), "utf8");
  assert.ok(src.includes("of divers"));
  assert.ok(!/of subjects/.test(src));
});

// The Bestiary (ROADMAP 2.1): the specimens tab, ten enemies then seven bosses, filling in by stage.
test("the bestiary lists the ten enemies then the seven bosses, all dark until met", async () => {
  const { TAB_LABELS } = await import("../src/ui/archive.js");
  assert.equal(TAB_LABELS.specimens, "bestiary");
  const m = archiveModel([], "specimens", null, []);
  assert.equal(m.total, 17);
  assert.ok(m.jars.every((j) => !j.found));
});

test("an enemy is sighted at its first kill, studied at 25 and dissected at 250, with real numbers only then", () => {
  const dive = (key, dive, n) => ({ key, dive, killsByType: { runner: n } });
  const page = (h) => archiveModel([], "specimens", null, h).jars.find((j) => j.found && j.name === "RUNNER");
  assert.equal(page([]), undefined);
  const one = page([dive("2026-11-01", 4, 3)]);
  assert.deepEqual([one.stage, one.effect, one.progress, one.firstSeen], ["SIGHTED", "", "3 killed · STUDIED at 25", "dive 004 · 1 Nov"]);
  assert.equal(one.art.sheet, "mutants/runner_idle.png");
  const two = page([dive("2026-11-01", 4, 20), dive("2026-11-02", 5, 10)]);
  assert.equal(two.stage, "STUDIED");
  assert.doesNotMatch(two.effect, /Health/);
  const three = page([dive("2026-11-01", 4, 300)]);
  assert.equal(three.stage, "DISSECTED");
  assert.match(three.effect, /Health 18 · speed 115/);
  assert.equal(three.progress, "300 killed");
});

test("a boss is sighted when met, studied when downed once and dissected at five", () => {
  const met = [{ id: "sentinel", kind: "specimen", key: "2026-10-26", dive: 1 }];
  const sentinel = (h) => archiveModel(met, "specimens", null, h).jars.find((j) => j.name === "THE SENTINEL");
  assert.equal(sentinel([]).stage, "SIGHTED");
  assert.equal(sentinel([]).art.sheet, "mutants/boss_warden_idle.png");
  const mondays = ["2026-10-26", "2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23"].map((key) => ({ key, cleared: true }));
  assert.equal(sentinel(mondays.slice(0, 1)).stage, "STUDIED");
  const all = sentinel(mondays);
  assert.equal(all.stage, "DISSECTED");
  assert.match(all.effect, /Layers .+ → .+\. Down 5 times\./);
});

// Roadmap 2.3: daily mutations met, on the boss's Bestiary page. A mutation is met on a dive that reached the boss floor that day.
test("a boss page counts the daily mutations met and names only those", () => {
  const met = [{ id: "sentinel", kind: "specimen", key: "2026-10-05", dive: 1 }];
  const sentinel = (h) => archiveModel(met, "specimens", null, h).jars.find((j) => j.name === "THE SENTINEL");
  const history = [
    { key: "2026-10-05", tierReached: 6, cleared: false }, // IRON RAIN, reached the boss
    { key: "2026-10-12", tierReached: 6, cleared: true }, // TWIN CHARGE, downed
    { key: "2026-10-19", tierReached: 6, cleared: true }, // TWIN CHARGE again: counted once
    { key: "2026-11-23", tierReached: 4, cleared: false }, // LONG SHIELD, died before the boss: not met
    { key: "2026-10-06", tierReached: 6, cleared: true }, // another strain's day
  ];
  assert.equal(sentinel(history).record, "variants met 2 of 4: TWIN CHARGE, IRON RAIN");
  assert.equal(sentinel(history.slice(3, 4)).record, null, "never reached the boss: no mutation line");
  assert.doesNotMatch(sentinel(history).record, /LONG SHIELD|AFTERSHOCK/, "an unmet mutation leaks no name");
});

// Roadmap 2.3: Dr. Vey's notes, each written on the first dive that meets its milestone; unwritten notes leak nothing.
test("dr. vey's notes are written by milestones, dated to the dive that met them", async () => {
  const { TABS, TAB_LABELS, VEY_NOTES } = await import("../src/ui/archive.js");
  assert.ok(TABS.includes("notes") && TAB_LABELS.notes === "notes");
  const dark = archiveModel([], "notes", null, []);
  assert.equal(dark.total, VEY_NOTES.length);
  assert.ok(dark.jars.every((j) => !j.found && !("name" in j) && !("effect" in j)), "an unwritten note leaks nothing");
  const history = [
    { key: "2026-10-05", dive: 1, tierReached: 2 },
    { key: "2026-10-06", dive: 2, tierReached: 4 },
    { key: "2026-10-12", dive: 3, tierReached: 6, cleared: true }, // a Sentinel day, downed
    ...["2026-10-13", "2026-10-14", "2026-10-15", "2026-10-16", "2026-10-17", "2026-10-18"].map((key, i) => ({ key, dive: 4 + i, tierReached: 1 })),
  ];
  const m = archiveModel([], "notes", null, history), note = (id) => m.jars[VEY_NOTES.findIndex((n) => n.id === id)];
  assert.equal(note("intake").firstSeen, "dive 001 · 5 Oct");
  assert.equal(note("deck_three").firstSeen, "dive 002 · 6 Oct");
  assert.equal(note("the_door").firstSeen, "dive 003 · 12 Oct");
  assert.equal(note("first_clear").firstSeen, "dive 003 · 12 Oct");
  assert.equal(note("strain_sentinel").name, "THE SENTINEL");
  assert.equal(note("seven_days").firstSeen, "dive 009 · 18 Oct", "seven days running from the 12th");
  for (const id of ["strain_vector", "below_six", "ten_dives", "thirty_dives"]) assert.equal(note(id).found, false, id);
  assert.match(note("intake").effect, /^[a-z0-9 .,'-]+$/, "her hand is lowercase");
});

test("found jars carry their real art: an item's icon, a reaction's two items, a gun's sheet", () => {
  const d = [{ id: "rage-juice", kind: "mutation", key: "2026-10-21", dive: 3 }, { id: "pinball-blast", kind: "reaction", key: "2026-10-21", dive: 3 }, { id: "rifle", kind: "gun", key: "2026-10-21", dive: 3 }];
  assert.deepEqual(archiveModel(d, "mutations", null).jars.find((j) => j.found).art, { icons: ["icons/icon_rage-juice.png"] });
  assert.deepEqual(archiveModel(d, "reactions", null).jars.find((j) => j.found).art, { icons: ["icons/icon_boing-bullets.png", "icons/icon_pocket-boom.png"] });
  // A gun's jar shows the detailed held-gun sheet, the one drawn in the fight (Mathew 2026-11-20: the small gun_* sprites looked awful).
  assert.deepEqual(archiveModel(d, "guns", null).jars.find((j) => j.found).art, { gun: "hero/hero_weapon_plasma_rifle.png" });
});

test("every jar's art file exists, with all item icons in place", async () => {
  const { existsSync } = await import("node:fs");
  const { AUGMENTS } = await import("../src/augments.js");
  const { WEAPON_IDS } = await import("../src/shots.js");
  const all = [
    ...AUGMENTS.map((a) => ({ id: a.id, kind: "mutation" })), ...REACTIONS.map((r) => ({ id: r.id, kind: "reaction" })),
    ...WEAPON_IDS.map((id) => ({ id, kind: "gun" })), ...["sentinel", "hive_mother", "prism_core", "dread_maw", "pyroclast", "vector", "rime_stalker"].map((id) => ({ id, kind: "specimen" })),
  ].map((d) => ({ ...d, key: "2026-10-21", dive: 1 }));
  const { CHALLENGE_TYPES } = await import("../src/challenges.js");
  const kills = [{ key: "2026-10-21", killsByType: Object.fromEntries(["swarmer", "runner", "lunger", "marked", "spitter", "eel", "puffer", "bloater", "shieldbearer", "brood"].map((t) => [t, 1])),
    eventsByType: Object.fromEntries(CHALLENGE_TYPES.map((t) => [t, { seen: 1, won: 0, best: 0 }])) }];
  // Cards ported 2026-11-19 wait on Gemini's icons: until each lands, its jar shows the code-drawn tile (art.code), never a blank.
  const AWAITING_ART = new Set(["callus-patch", "thick-hide", "slick-mucus", "heavy-heart", "retaliation-gland", "plant-and-charge", "sentry-spawn",
    "possession-spores", "drone-dock", "body-slam", "colossus-gland"]);
  const missing = [];
  for (const tab of ["mutations", "reactions", "specimens", "events", "guns"]) for (const j of archiveModel(all, tab, null, kills).jars) {
    assert.ok(j.found, `${tab} ${j.code} is found in this fixture`);
    if (!j.art) continue; // an event with no sprite of its own shows the blob
    for (const f of j.art.icons ?? [j.art.sheet ?? j.art.gun]) {
      if (existsSync(new URL(`../assets/${f}`, import.meta.url))) continue;
      if (tab === "mutations" && AWAITING_ART.has(j.art.id)) assert.match(j.art.code, /^[A-Z]{2}$/, `${j.art.id} has a placeholder code`);
      else missing.push(f);
    }
  }
  assert.deepEqual([...new Set(missing)], [], "every jar has its art file on disk");
});

// Roadmap 2.2: a found page carries its record from saved dives.
test("a found page shows its record: items by dives, best level and depth; reactions by dives; guns by dives and clears", async () => {
  const { pageRecord } = await import("../src/ui/archive.js");
  const history = [
    { key: "2026-11-01", build: ["rusty-hook"], levels: { "rusty-hook": 2 }, reactionIds: [], weapon: "rifle", tierReached: 3, cleared: false },
    { key: "2026-11-02", build: ["rusty-hook", "boing-bullets"], levels: { "rusty-hook": 3 }, reactionIds: ["r1"], weapon: "rifle", tierReached: 6, cleared: true, endlessTier: 8 },
    { key: "2026-11-03", build: ["rusty-hook"], reactionIds: [], weapon: "pistol", tierReached: 4, cleared: false }, // filed before levels were saved
  ];
  assert.equal(pageRecord("mutations", "rusty-hook", history), "taken on 3 dives · best L3 · deepest 6/6 +2");
  assert.equal(pageRecord("mutations", "boing-bullets", history.slice(2)), null, "never taken: no record");
  assert.equal(pageRecord("mutations", "rusty-hook", history.slice(2)), "taken on 1 dive · deepest 4/6", "no saved level: no best level");
  assert.equal(pageRecord("reactions", "r1", history), "fired on 1 dive · deepest 6/6 +2");
  assert.equal(pageRecord("guns", "rifle", history), "issued 2 dives · 1 clear · deepest 6/6 +2");
  assert.equal(pageRecord("guns", "pistol", history), "issued 1 dive · 0 clears · deepest 4/6");
  assert.equal(pageRecord("specimens", "runner", history), null, "the bestiary keeps its own stages");
  const d = [{ id: "rusty-hook", kind: "mutation", key: "2026-11-01", dive: 6 }];
  assert.equal(archiveModel(d, "mutations", null, history).jars.find((j) => j.found).record, "taken on 3 dives · best L3 · deepest 6/6 +2");
  assert.ok(archiveModel(d, "mutations", null, history).jars.filter((j) => !j.found).every((j) => !("record" in j)), "an unfound jar leaks nothing");
});

// Roadmap 2.3: the events tab. An event is met the first dive one ends (won or failed); its tag counts wins and the deepest win.
test("the events tab lists every floor event, dark until one ends on a dive, then won X of Y and the deepest win", async () => {
  const { CHALLENGE_TYPES, CHALLENGE_DEFS } = await import("../src/challenges.js");
  const { TABS, TAB_LABELS } = await import("../src/ui/archive.js");
  assert.ok(TABS.includes("events") && TAB_LABELS.events === "events");
  const dark = archiveModel([], "events", null, []);
  assert.equal(dark.total, CHALLENGE_TYPES.length);
  assert.ok(dark.jars.every((j) => !j.found && !("name" in j)), "an unmet event leaks no name");
  const history = [
    { key: "2026-11-01", dive: 6, eventsByType: { holdZone: { seen: 2, won: 1, best: 3 } } },
    { key: "2026-11-02", dive: 7, eventsByType: { holdZone: { seen: 1, won: 1, best: 5 }, vent: { seen: 1, won: 0, best: 0 } } },
    { key: "2026-11-03", dive: 8 }, // filed before events were counted
  ];
  const m = archiveModel([], "events", null, history), byName = (n) => m.jars.find((j) => j.name === n);
  assert.equal(m.found, 2);
  const hold = byName(CHALLENGE_DEFS.holdZone.label);
  assert.equal(hold.record, "won 2 of 3 · deepest win floor 5");
  assert.match(hold.firstSeen, /^dive 006 · 1 Nov$/);
  assert.equal(byName("VENT").record, "won 0 of 1", "a never-won event names no floor");
});

test("the tally counts each floor event as it ends, with wins and the deepest floor won", async () => {
  const { createTally, tallyFrame } = await import("../src/postmortem.js");
  const t = createTally(), world = (tier, challenge) => ({ tier, enemies: [], events: { damage: [], kills: [], challenge } });
  tallyFrame(t, world(2, { type: "hunt", status: "start" }));
  tallyFrame(t, world(2, { type: "hunt", status: "won" }));
  tallyFrame(t, world(4, { type: "hunt", status: "failed" }));
  tallyFrame(t, world(5, { type: "hunt", status: "won" }));
  tallyFrame(t, world(5, null));
  assert.deepEqual(t.events, { hunt: { seen: 3, won: 2, best: 5 } });
});
