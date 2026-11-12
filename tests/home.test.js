import { test } from "node:test";
import assert from "node:assert/strict";
import { homeModel } from "../src/ui/home.js";

const profile = { subject: "0427" };
const EMOJI = /\p{Extended_Pictographic}/u;

test("before-dive model", () => {
  const m = homeModel({ todayKey: "2026-10-28", history: [{ key: "2026-10-27" }], profile, now: new Date("2026-10-28T13:38:00Z") });
  assert.equal(m.after, false);
  assert.equal(m.streakDays, 1);
  assert.equal(m.tally, 1);
  assert.equal(m.subject, "0427");
  assert.equal(m.dateLabel, "28 OCT");
  assert.equal(m.countdown, "14:22");
  assert.match(m.teaser, /^tmrw: [a-z]+$/);
});

test("after-dive model hides Anomaly with no table (Review Focus 4) and tolerates old results (Review Focus 2)", () => {
  const old = { key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: [] };
  const m = homeModel({ todayKey: "2026-10-28", history: [old], profile, result: old, anomaly: null, now: new Date() });
  assert.equal(m.after, true);
  assert.equal(m.file.cls, null);
  assert.equal(m.file.dive, 8);
  assert.equal(m.outcomeLine, "TERMINATED · LAB DEPTH 4/6");
});

test("after-dive model with an Anomaly and a clear", () => {
  const r = { key: "2026-10-28", dive: 8, cleared: true, clearTime: 171, tierReached: 6, build: [] };
  const m = homeModel({ todayKey: "2026-10-28", history: [r], profile, result: r, anomaly: { cls: 3, name: "Aberrant", oneIn: 240, rareFact: "Found PINBALL BLAST (6%)." }, now: new Date() });
  assert.equal(m.outcomeLine, "NEUTRALISED · LAB DEPTH 6/6");
  assert.deepEqual(m.file, { dive: 8, stamp: "ABERRANT", cls: "III", oneIn: 240, fact: "Found PINBALL BLAST (6%)." });
});

test("an abandoned attempt still shows the after-dive lab", () => {
  const m = homeModel({ todayKey: "2026-10-28", history: [], profile, spent: true, now: new Date() });
  assert.equal(m.after, true);
  assert.equal(m.outcomeLine, "ABANDONED");
});

test("rollover: after-dive becomes before-dive on the next key (Review Focus 3)", () => {
  const h = [{ key: "2026-10-28" }];
  assert.equal(homeModel({ todayKey: "2026-10-29", history: h, profile, now: new Date() }).after, false);
});

test("no emoji in any home copy", () => {
  const r = { key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: [] };
  for (const m of [homeModel({ todayKey: "2026-10-28", history: [], profile, now: new Date() }), homeModel({ todayKey: "2026-10-28", history: [r], profile, result: r, now: new Date() })])
    assert.ok(!EMOJI.test(JSON.stringify(m)));
});

test("rollover is detected from the day key, however late the tick lands (review: Critical 1)", async () => {
  const { dayRolledOver } = await import("../src/ui/home.js");
  assert.equal(dayRolledOver("2026-10-28", new Date("2026-10-29T03:59:59Z")), false); // EDT: Eastern midnight = 04:00Z
  assert.equal(dayRolledOver("2026-10-28", new Date("2026-10-29T04:00:25Z")), true); // a tick 25 s after midnight
  assert.equal(dayRolledOver("2026-10-28", new Date("2026-10-29T11:00:00Z")), true); // a phone woken in the morning
});

test("a brand-new diver can practise before the first ranked dive, and the note says it doesn't count", () => {
  const m = homeModel({ todayKey: "2026-10-28", history: [], profile, now: new Date("2026-10-28T13:38:00Z") });
  assert.equal(m.after, false);
  assert.equal(m.practiceOpen, true);
  assert.equal(m.practiceNote, "doesn't count");
});

test("once a ranked dive is in history the practice rule is unchanged", () => {
  const before = homeModel({ todayKey: "2026-10-28", history: [{ key: "2026-10-27" }], profile, now: new Date() });
  assert.equal(before.practiceOpen, false);
  assert.equal(before.practiceNote, null);
  const after = homeModel({ todayKey: "2026-10-28", history: [{ key: "2026-10-28" }], profile, now: new Date() });
  assert.equal(after.practiceOpen, true);
  assert.equal(after.practiceNote, null);
});

test("the dive console names the job", async () => {
  const { showHome } = await import("../src/ui/home.js");
  const src = String(showHome);
  assert.ok(src.includes("> JOB: BRING BACK DR. VEY") || src.includes("JOB_LINE"));
});

test("buildLine: the commit and its local time, or nothing without a build", async () => {
  const { buildLine } = await import("../src/ui/home.js");
  assert.equal(buildLine(null), null);
  assert.equal(buildLine({}), null);
  assert.equal(buildLine({ hash: "1849e98" }), "BUILD 1849e98");
  const t = new Date(2026, 10, 10, 21, 5);
  assert.equal(buildLine({ hash: "1849e98", time: t.toISOString() }), "BUILD 1849e98 · 10 NOV 21:05");
  assert.equal(buildLine({ hash: "1849e98", time: "junk" }), "BUILD 1849e98");
});
