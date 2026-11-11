import { test } from "node:test";
import assert from "node:assert/strict";
import { cardModel, shareCard } from "../src/ui/sharecard.js";
import { shareText } from "../src/ui/result.js";

const loss = { key: "2026-10-28", dive: 8, cleared: false, tierReached: 4, build: ["frostbite-fang"], reactionIds: ["pinball-blast"], layersBroken: 1, stats: { time: 151, weapon: "rifle" } };

test("card model carries no build, reaction or counter names", () => {
  const s = JSON.stringify(cardModel(loss, { subject: "0427", table: null })).toLowerCase();
  for (const banned of ["frostbite", "pinball", "radiation", "cryo", "nanites", "plasma pistol"]) assert.ok(!s.includes(banned), banned);
});

test("card fields for a floor-4 death", () => {
  const m = cardModel(loss, { subject: "0427", table: null });
  assert.deepEqual(m.log, ["clear", "clear", "clear", "died", "none", "none"]);
  assert.equal(m.outcome, "Lab depth 4/6");
  assert.equal(m.layers, "1 of 3");
  assert.equal(m.time, "2:31");
  assert.equal(m.gun, "Plasma rifle");
  assert.equal(m.date, "28 OCT 2026");
  assert.equal(m.cls, null);
  assert.equal(m.finds, 1);
  assert.equal(m.newFinds, 0);
});

test("card for a clear with an Anomaly", () => {
  const r = { ...loss, cleared: true, tierReached: 6, layersBroken: 3, clearTime: 171, anomaly: { cls: 4, name: "Anomaly", oneIn: 1900 } };
  const table = { n: 600, builds: {}, firstPicks: {}, reactions: { "pinball-blast": 6 } };
  const m = cardModel(r, { subject: "0427", table });
  assert.deepEqual(m.log, ["clear", "clear", "clear", "clear", "clear", "clear"]);
  assert.equal(m.cls, "ANOMALY IV");
  assert.equal(m.oneIn, 1900);
  assert.equal(m.newFinds, 1);
  assert.equal(m.stamp, "NEUTRALISED");
  assert.equal(m.serial, "SPEC-008-0427-IV");
});

test("share text adds the Anomaly line and still no build names", () => {
  const t = shareText({ ...loss, anomaly: { cls: 4, name: "Anomaly", oneIn: 240 } });
  assert.match(t, /Anomaly class IV · 1 in 240/);
  assert.ok(!/frostbite|pinball/i.test(t));
});

test("shareCard shares the image file when the browser can", async () => {
  const calls = [];
  const nav = { canShare: () => true, share: async (d) => calls.push(d) };
  const out = await shareCard(loss, { subject: "0427", nav, render: async () => new Blob(["png"]), textShare: async () => "copied" });
  assert.equal(out, "shared");
  assert.equal(calls[0].files[0].name, "daily-lab-008.png");
});

test("shareCard falls back to text when files cannot be shared", async () => {
  let text = null;
  const out = await shareCard(loss, { subject: "0427", nav: {}, render: async () => new Blob(["png"]), textShare: async (t) => { text = t; return "copied"; } });
  assert.equal(out, "copied");
  assert.equal(text, shareText(loss));
});

test("a cancelled share sheet stays cancelled", async () => {
  const nav = { canShare: () => true, share: async () => { const e = new Error("x"); e.name = "AbortError"; throw e; } };
  assert.equal(await shareCard(loss, { subject: "0427", nav, render: async () => new Blob(["png"]), textShare: async () => "copied" }), "cancelled");
});

test("the barcode and footer never overlap the discoveries line", async () => {
  const { drawShareCard } = await import("../src/ui/sharecard.js");
  const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 80 }) : k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  for (const anomaly of [null, { cls: 5, name: "Unclassified", oneIn: 12000 }]) {
    const m = cardModel({ ...loss, anomaly }, { subject: "0427", table: null });
    const { discoveriesY, barTop } = drawShareCard(ctx, m, {});
    assert.ok(barTop >= discoveriesY + 10, `bar ${barTop} vs text ${discoveriesY}`);
    assert.ok(barTop + 32 + 20 <= 596 - 14, "footer clear of the perforation");
  }
});

test("a transmit button shows the outcome and ignores taps while a share is pending (review: Important 4)", async () => {
  const { bindTransmit } = await import("../src/ui/sharecard.js");
  const listeners = {};
  const button = { textContent: "TRANSMIT FILE", addEventListener: (t, fn) => { listeners[t] = fn; } };
  let calls = 0, finish;
  bindTransmit(button, () => { calls++; return new Promise((r) => { finish = r; }); });
  listeners.click(); listeners.click();
  assert.equal(calls, 1);
  assert.equal(button.textContent, "SENDING…");
  finish("copied"); await new Promise((r) => setTimeout(r, 0));
  assert.equal(button.textContent, "COPIED");
  listeners.click();
  assert.equal(calls, 2);
});

test("the card names the worn title beside the subject number, and is unchanged without one", () => {
  assert.equal(cardModel(loss, { subject: "0427", title: "FIELD DIVER" }).who, "SUBJECT 0427 · FIELD DIVER");
  assert.equal(cardModel(loss, { subject: "0427" }).who, "SUBJECT 0427");
});
