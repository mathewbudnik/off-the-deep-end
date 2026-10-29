import { test } from "node:test";
import assert from "node:assert/strict";
import { createStorage } from "../src/storage.js";

const run = (over = {}) => ({ key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: ["a"], reactionIds: ["pinball"], stats: { kills: 3, time: 90, weapon: "rifle" }, ...over });
const throwing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };

test("recordDive is idempotent and history survives a throwing backend", () => {
  const s = createStorage(throwing);
  s.recordDive(run());
  s.recordDive(run());
  assert.equal(s.history().length, 1);
  assert.equal(s.history()[0].weapon, "rifle");
  assert.match(s.getProfile().subject, /^\d{4}$/);
});

test("history is sorted by key and persists through the backend", () => {
  const map = new Map();
  const backend = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k) };
  const s = createStorage(backend);
  s.recordDive(run({ key: "2026-10-28" }));
  s.recordDive(run({ key: "2026-10-26" }));
  const again = createStorage(backend);
  assert.deepEqual(again.history().map((r) => r.key), ["2026-10-26", "2026-10-28"]);
});

test("profile is created once and saved", () => {
  const s = createStorage();
  const p = s.getProfile();
  assert.equal(s.getProfile().subject, p.subject);
  assert.equal(p.onboarded, false);
  s.saveProfile({ ...p, onboarded: true });
  assert.equal(s.getProfile().onboarded, true);
});

test("logDiscoveries keeps first sightings only", () => {
  const s = createStorage();
  s.logDiscoveries(run());
  s.logDiscoveries(run({ key: "2026-10-29", dive: 9 }));
  const d = s.discoveries();
  const pin = d.filter((x) => x.id === "pinball");
  assert.equal(pin.length, 1);
  assert.deepEqual(pin[0], { id: "pinball", kind: "reaction", key: "2026-10-28", dive: 8 });
  for (const kind of ["mutation", "specimen", "gun"]) assert.ok(d.some((x) => x.kind === kind), kind);
});

test("recordDive fills in an Anomaly that arrived after the dive was filed", () => {
  const s = createStorage();
  s.recordDive(run());
  s.recordDive(run({ anomaly: { cls: 3, name: "Aberrant", oneIn: 40, rareFact: "x" } }));
  assert.equal(s.history().length, 1);
  assert.equal(s.history()[0].anomaly.cls, 3);
});

test("clearing an attempt also forgets that day's history record (review: Important 2)", () => {
  const s = createStorage();
  s.startAttempt("2026-10-28");
  s.recordDive(run());
  s.recordDive(run({ key: "2026-10-27", dive: 7 }));
  s.clearAttempt("2026-10-28");
  assert.equal(s.getAttempt("2026-10-28"), null);
  assert.deepEqual(s.history().map((r) => r.key), ["2026-10-27"]);
});
