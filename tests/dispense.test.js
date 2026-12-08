import { test } from "node:test";
import assert from "node:assert/strict";
import { TIERS } from "../src/augments.js";
import { mulberry, rngFor } from "../src/rng.js";
import { PACES, FAKE_RATE, dispensePace, revealPlan, hurryAllowed, hurryTarget, arrivalBeats, buildBeats, releaseBeats, phaseLength, BURST_FREEZE_CAP } from "../src/dispense.js";
import { DOSE_LINES, BOOP_LINES, VEY_NOTES, VEY_STICKIES, BOOP_NOTE, words } from "../src/ui/dose-lines.js";
import { DOSE_TRIGGERS, createDoseMemory, noteTaken, doseLine, doseBand, stationHealth, decayLine } from "../src/dose-brain.js";

test("dispensary pace: starter and depth 1 cinematic, depth 2 brisk, 3-4 standard, 5 and rewards fast, pods pod", () => {
  assert.equal(dispensePace({ kind: "starter" }), "cinematic");
  assert.deepEqual([1, 2, 3, 4, 5].map((depth) => dispensePace({ kind: "reel", depth })), ["cinematic", "brisk", "standard", "standard", "fast"]);
  assert.equal(dispensePace({ kind: "reward", depth: 9 }), "fast");
  assert.equal(dispensePace({ kind: "pod", depth: 1 }), "pod");
  assert.deepEqual(Object.keys(PACES).filter((k) => PACES[k].hold), Object.keys(PACES)); // every pace is pull-and-hold (2026-11-09)
});

test("dispensary fake-out: only ever one class up, never commons, pods or the starter, at about 1 in 6", () => {
  for (const kind of ["starter", "pod"]) for (const tier of TIERS) {
    const rng = mulberry(7);
    for (let i = 0; i < 200; i++) assert.deepEqual(revealPlan({ tier, kind, rng }), { startTier: tier, upgrade: false });
  }
  const rng = rngFor("2026-11-06", "fake-test");
  let fakes = 0, n = 0;
  for (const tier of TIERS) for (let i = 0; i < 10000; i++) {
    const p = revealPlan({ tier, kind: "reel", rng });
    if (tier === "common") { assert.equal(p.upgrade, false); continue; }
    n++;
    if (p.upgrade) { fakes++; assert.equal(TIERS.indexOf(p.startTier), TIERS.indexOf(tier) - 1); } else assert.equal(p.startTier, tier);
  }
  assert.ok(Math.abs(fakes / n - FAKE_RATE) < 0.01, `fake rate ${fakes / n}`);
});

test("dispensary fake-out is seeded: the same seed plans the same reveal", () => {
  const a = rngFor("2026-11-06", "fake|reel|3"), b = rngFor("2026-11-06", "fake|reel|3");
  for (let i = 0; i < 50; i++) assert.deepEqual(revealPlan({ tier: "rare", kind: "reel", rng: a }), revealPlan({ tier: "rare", kind: "reel", rng: b }));
});

test("dispensary hurry: never in the first six openings or for a mythic; prismatic from ten views", () => {
  for (const t of TIERS) assert.equal(hurryAllowed(t, 5), false);
  assert.equal(hurryAllowed("common", 6), true);
  assert.equal(hurryAllowed("rare", 6), true);
  assert.equal(hurryAllowed("prismatic", 9), false);
  assert.equal(hurryAllowed("prismatic", 10), true);
  assert.equal(hurryAllowed("mythic", 1000), false);
});

test("dispensary arrival: three identical thunks on slow paces, one merged thunk fast, one for a pod", () => {
  assert.equal(arrivalBeats("cinematic").filter((b) => b.name === "thunk").length, 3);
  assert.equal(arrivalBeats("fast").filter((b) => b.name === "thunk").length, 1);
  assert.equal(arrivalBeats("pod", 1).filter((b) => b.name === "thunk").length, 1);
  for (const pace of Object.keys(PACES)) assert.deepEqual(buildBeats(pace), [], `${pace}: every pace is pull-and-hold, built live`);
});

test("dispensary release: a BSL-1 opening gets faster pace by pace and stays inside each pace's budget", () => {
  const total = (pace) => phaseLength(arrivalBeats(pace, pace === "pod" ? 1 : 3)) + PACES[pace].holdMs + PACES[pace].build + phaseLength(releaseBeats(pace, "common"));
  const budget = { cinematic: 5500, brisk: 4500, standard: 3600, fast: 2600, pod: 2300 }; // every pace is the full sequence, scaled (2026-11-09)
  let prev = Infinity;
  for (const pace of ["cinematic", "brisk", "standard", "fast", "pod"]) {
    assert.ok(total(pace) <= budget[pace], `${pace} ${total(pace)}ms`);
    assert.ok(total(pace) < prev, pace);
    prev = total(pace);
  }
});

test("dispensary release: color comes on the final crack, weight after the burst, and fake-outs add a stutter", () => {
  const names = releaseBeats("cinematic", "rare").map((b) => b.name);
  assert.deepEqual(names, ["tell", "silence", "freeze", "burst", "land", "open", "rise", "settle"]);
  const fake = releaseBeats("cinematic", "rare", { startTier: "common", upgrade: true }).map((b) => b.name);
  assert.deepEqual(fake.slice(4, 7), ["land", "stutter", "swap"]);
  for (const pace of Object.keys(PACES)) for (const t of TIERS) {
    const f = releaseBeats(pace, t).find((b) => b.name === "freeze");
    assert.ok(f.dur <= BURST_FREEZE_CAP);
  }
});

test("dispensary vault: same length at every pace, and hurry can't skip it or the stutter", () => {
  const vaultLen = (pace) => releaseBeats(pace, "mythic").filter((b) => b.name.startsWith("vault")).reduce((s, b) => s + b.dur, 0);
  assert.equal(vaultLen("cinematic"), vaultLen("fast"));
  assert.ok(vaultLen("fast") >= 1500 && vaultLen("fast") <= 1800, "a beat, not a stall (Mathew 2026-11-18)");
  const beats = releaseBeats("fast", "mythic", { startTier: "prismatic", upgrade: true });
  for (const b of beats.filter((x) => x.name.startsWith("vault") || x.name === "stutter")) assert.equal(hurryTarget(beats, b.at + 1), b.at + 1);
  const burst = beats.find((b) => b.name === "burst");
  assert.equal(hurryTarget(beats, burst.at + 1), beats.find((b) => b.name === "land").at); // one beat at a time
});

test("DOSE lines are 3-9 words or a short boop; every trigger has a pool; Vey's notes are lowercase, 6 words or fewer", () => {
  for (const [k, pool] of Object.entries(DOSE_LINES)) { assert.ok(DOSE_TRIGGERS[k], k); for (const line of pool) assert.ok(words(line) >= 3 && words(line) <= 9, line); }
  for (const k of Object.keys(DOSE_TRIGGERS)) assert.ok(DOSE_LINES[k]?.length, k);
  for (const l of BOOP_LINES) assert.ok(words(l) <= 9, l);
  for (const n of [...VEY_NOTES, ...VEY_STICKIES, BOOP_NOTE]) { assert.ok(words(n) <= 6, n); assert.equal(n, n.toLowerCase()); }
});

test("DOSE brain: no line repeats within the last 10, cooldowns count picks, fast paces go quiet, pods are silent", () => {
  const mem = createDoseMemory(), rng = mulberry(5);
  const seen = [];
  for (let i = 0; i < 40; i++) { const l = doseLine("flush", { mem, rng: () => 0, pace: "standard" }); if (l) seen.push(l.text); }
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
  const cool = createDoseMemory();
  assert.ok(doseLine("taken", { mem: cool, rng: () => 0 }));
  assert.equal(doseLine("taken", { mem: cool, rng: () => 0 }), null); // cooling down for 2 picks
  noteTaken(cool); assert.equal(doseLine("taken", { mem: cool, rng: () => 0 }), null);
  noteTaken(cool); assert.ok(doseLine("taken", { mem: cool, rng: () => 0 }));
  assert.equal(doseLine("dispatch", { mem: createDoseMemory(), rng: () => 0.5, pace: "fast" }), null); // 0.6 x 0.3
  assert.ok(doseLine("mythic", { mem: createDoseMemory(), rng: () => 0.99, pace: "fast" }));
  for (const k of Object.keys(DOSE_TRIGGERS)) assert.equal(doseLine(k, { mem: createDoseMemory(), rng, pace: "pod" }), null);
});

test("DOSE decay: crisp on depths 1-2, stutters on 3-4, cuts off on 5+, seeded", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(doseBand), [0, 0, 1, 1, 2, 2]);
  assert.equal(stationHealth(1), 1); assert.equal(stationHealth(6), 0);
  const line = "Take as directed. Directions unclear.";
  assert.equal(decayLine(line, 0, mulberry(1)), line);
  assert.equal(decayLine(line, 1, () => 0), "T-Take as directed. Directions unclear.");
  assert.ok(decayLine(line, 2, () => 0).endsWith("—"));
  assert.equal(decayLine(line, 2, mulberry(9)), decayLine(line, 2, mulberry(9)));
});

test("dispensary offers: podOffers generates 3 items across depths, vault sequence strictly for mythic tier", async () => {
  const { podOffers } = await import("../src/offers.js");
  const { buildDay } = await import("../src/daily.js");
  const day = buildDay("2026-11-08");
  for (let tier = 1; tier <= 5; tier++) {
    const offers = podOffers(day, [], tier, 0, new Map());
    assert.equal(offers.length, 3, `podOffers in tier ${tier} must provide 3 choices`);
  }
  const nonMythicBeats = releaseBeats("pod", "rare");
  assert.equal(nonMythicBeats.some((b) => b.name.startsWith("vault")), false);
  const mythicBeats = releaseBeats("pod", "mythic");
  assert.equal(mythicBeats.some((b) => b.name.startsWith("vault")), true);
});

test("every dispensary pace keeps the starter's whole sequence: a hold, and no beat cut to zero (2026-11-09)", () => {
  for (const [name, p] of Object.entries(PACES)) {
    assert.ok(p.hold && p.holdMs > 0, `${name} holds`);
    for (const k of ["rattle", "tell", "silence", "freeze", "burst", "land", "rise", "settle"]) assert.ok(p[k] > 0, `${name}.${k}`);
    assert.ok(p.open.every((ms) => ms > 0), `${name}.open`);
    assert.ok(releaseBeats(name, "rare").map((b) => b.name).join() === releaseBeats("cinematic", "rare").map((b) => b.name).join(), `${name}: same beats as the starter`);
  }
});

// Daily cut step 1 (docs/2026-11-25-daily-cut.md): DOSE pulls his own handle, and a later roll of one visit swaps its cards in place.
import { swapBeats, autoPulls, releaseBeats as relBeats, phaseLength as lenOf } from "../src/dispense.js";
test("swapBeats: a silent burst marker, then land, open, rise and settle, under a second at pod pace", () => {
  const b = swapBeats("pod", "rare");
  assert.deepEqual(b.map((x) => x.name), ["burst", "land", "open", "rise", "settle"]);
  assert.equal(b[0].dur, 1, "the burst is only a marker");
  assert.ok(lenOf(b) < 1000, `${lenOf(b)} ms`);
  for (const tier of ["common", "rare", "prismatic"]) assert.ok(lenOf(swapBeats("standard", tier)) < lenOf(relBeats("standard", tier)), tier);
});
test("swapBeats: a mythic gets no swap, so it keeps the whole vault", () => {
  assert.equal(swapBeats("pod", "mythic"), null);
});
test("autoPulls: only with the option on, only while the machine waits, never over a finger or a locked handle", () => {
  assert.equal(autoPulls({ autoPull: true, phase: "await" }), true);
  assert.equal(autoPulls({ autoPull: false, phase: "await" }), false, "the starter: the player pulls");
  for (const phase of ["approach", "arrival", "build", "release", "choose"]) assert.equal(autoPulls({ autoPull: true, phase }), false, phase);
  assert.equal(autoPulls({ autoPull: true, phase: "await", locked: true }), false);
  assert.equal(autoPulls({ autoPull: true, phase: "await", grabbed: true }), false, "a finger on the handle wins");
});
test("main.js: every roll but the starter auto-pulls; the orientation tank and the starter keep the pull", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.equal((src.match(/autoPull: !tutorial/g) || []).length, 2, "the reel and the pod rolls");
  assert.match(src, /kind: "reward",\s*autoPull: true/);
  const starter = src.slice(src.indexOf('kind: "starter"'), src.indexOf('kind: "starter"') + 600);
  assert.doesNotMatch(starter.slice(0, starter.indexOf("}, (id)")), /autoPull/, "the starter is the player's pull");
});

test("the machine's shake follows the screen-shake setting (L5)", async () => {
  const { machineShake } = await import("../src/dispense.js");
  const r = () => 1; // the far edge of the shake
  assert.equal(machineShake(4, 1, 1, r), 4);
  assert.equal(machineShake(4, 1, 0, r), 0); // shake off: no offset at any trauma
  assert.equal(machineShake(4, 1, 0.5, r), 2);
  assert.equal(machineShake(4, 0.5, 1, r), 1); // trauma squared
});
