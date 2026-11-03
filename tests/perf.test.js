import test from "node:test";
import assert from "node:assert/strict";
import { createPerf, perfFrame, perfStats, PERF_WINDOW, SLOW_MS } from "../src/render/perf.js";

test("perfStats reports fps and the slowest 5% of the recent frames", () => {
  const p = createPerf();
  for (let i = 0; i < PERF_WINDOW; i++) perfFrame(p, i % 20 === 0 ? 40 : 16);
  const s = perfStats(p);
  assert.ok(s.fps > 50 && s.fps < 60);
  assert.equal(s.p95, 40);
});

test("a full window of slow frames switches to reduced effects, and it stays on", () => {
  const p = createPerf();
  for (let i = 0; i < PERF_WINDOW - 1; i++) assert.equal(perfFrame(p, SLOW_MS + 5), false); // not before the window is full
  assert.equal(perfFrame(p, SLOW_MS + 5), true); // true once, on the frame it trips
  assert.equal(p.slow, true);
  for (let i = 0; i < PERF_WINDOW; i++) perfFrame(p, 16);
  assert.equal(p.slow, true);
});

test("smooth play and a backgrounded tab never trip it", () => {
  const p = createPerf();
  for (let i = 0; i < PERF_WINDOW * 3; i++) perfFrame(p, 16.7);
  for (let i = 0; i < 20; i++) perfFrame(p, 2000); // a hidden tab's throttled frames are ignored
  assert.equal(p.slow, false);
});
