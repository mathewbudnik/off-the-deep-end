import { test } from "node:test";
import { PALETTE } from "../src/render/palette.js";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { CHALLENGE_TYPES, CHALLENGE_DEFS, startChallenge } from "../src/challenges.js";
import { landPod } from "../src/pods.js";
import { podOffers } from "../src/daily.js";
import { draw, computeView, challengeHudText, breachPoints, breachFrame } from "../src/render/draw.js";

const make = () => {
  const day = buildDay("2026-10-24");
  return createWorld(day, new Map(), rngFor(day.seedKey, "run"));
};
const spec = (type) => ({ tier: 1, type, at: 5, reward: 99999, zone: { x: 100, y: 200, r: 45 }, edge: 0,
  canisters: [{ x: 50, y: 60 }, { x: 80, y: 90 }, { x: 120, y: 60 }, { x: 200, y: 300 }],
  waypoints: [{ x: 60, y: 100 }, { x: 200, y: 200 }, { x: 100, y: 400 }] });

function fakeCtx() {
  const texts = [];
  const rec = { texts, arcs: 0, rects: [], labels: [] };
  let state = { globalAlpha: 1, fillStyle: "#000000", strokeStyle: "#000000", lineWidth: 1, transform: [1, 0, 0, 1, 0, 0] };
  const stack = [];
  const rectangle = (kind, x, y, w, h) => rec.rects.push({ kind, x, y, w, h, ...state });
  const target = { fillText: (s) => texts.push(String(s)), arc: () => { rec.arcs++; }, measureText: (s) => ({ width: String(s).length * 6.5 }) };
  Object.assign(target, {
    fillText: (s) => { texts.push(String(s)); rec.labels.push({ text: String(s), ...state }); },
    fillRect: (...args) => rectangle("fill", ...args),
    strokeRect: (...args) => rectangle("stroke", ...args),
    setTransform: (...transform) => { state.transform = transform; },
    save: () => stack.push({ ...state }),
    restore: () => { state = stack.pop(); },
  });
  const ctx = new Proxy(target, {
    get: (t, k) => (k in t ? t[k] : k === "rec" ? rec : k in state ? state[k] : () => {}),
    set: (t, k, v) => { state[k] = v; return true; },
  });
  return ctx;
}
const run = (w) => { const c = fakeCtx(); draw(c, w, computeView(750, 1280)); return c.rec; };

test("draw runs on a fresh world, a world with each challenge type active, a pod and endless", () => {
  const w = make();
  run(w);
  for (const type of CHALLENGE_TYPES) {
    const v = make();
    startChallenge(v, spec(type));
    v.hud = { since: v.t, kind: "start" };
    run(v);
    v.hud = { since: v.t, kind: "won" }; run(v);
    v.hud = { since: v.t, kind: "failed" }; run(v);
  }
  const l = make();
  const e = spawnEnemy(l, "lunger", 1, 1);
  for (const [mode, modeT] of [["windup", 0.3], ["lunge", 0.1], ["recover", 0.5]]) { Object.assign(e, { mode, modeT, lx: 1, ly: 0 }); run(l); }
  const p = make();
  landPod(p, { tier: 1, at: 0, candidates: Array(6).fill({ x: 200, y: 300 }) }, podOffers(p.day.seedKey, 1));
  run(p);
  p.pod.open = true; p.pod.life = 1; run(p);
  const n = make();
  n.endless = true; n.tier = 10; n.endlessT = 75; run(n);
});

test("challengeHudText gives the right title and ring for each type", () => {
  const w = make();
  assert.equal(challengeHudText(w), null);
  const at = (type, f) => { const v = make(); startChallenge(v, spec(type)); f?.(v, v.challenge); return challengeHudText(v); };
  let h = at("holdZone", (v, c) => { c.progress = 3; });
  assert.equal(h.title, CHALLENGE_DEFS.holdZone.label); assert.equal(h.detail, CHALLENGE_DEFS.holdZone.detail);
  assert.equal(h.reward, 99999); assert.equal(h.ring, 0.5); assert.equal(h.timeLeft, 30);
  assert.equal(at("untouched", (v, c) => { c.progress = 4; }).ring, 0.5);
  assert.equal(at("closeCall", (v, c) => { c.progress = 1; }).ring, 0.2);
  assert.equal(at("noDash", (v) => { v.tierT = 15; }).ring, 0.5);
  assert.equal(at("noDash", (v) => { v.tierT = 15; }).timeLeft, 15);
  h = at("frenzy", (v, c) => {
    v.killLog.push(...[0, 1, 2, 3, 4].map((i) => ({ t: c.startT + i, id: i, near: 99 })), { t: c.startT + 20, id: 9, near: 99 });
  });
  assert.equal(h.ring, 0.5);
  h = at("hunt", (v, c) => { c.t = 3; const m = v.enemies.find((e) => e.id === c.markedId); m.hp = m.maxHp / 4; });
  assert.equal(h.ring, 0.75); assert.equal(h.timeLeft, 9);
  h = at("collector", (v, c) => { c.canisters[0].taken = true; c.progress = 1; c.fadeT = 7; });
  assert.equal(h.ring, 0.25); assert.equal(h.timeLeft, 7);
  h = at("keepAway", (v, c) => { c.t = 4; });
  assert.equal(h.ring, 0.4); assert.equal(h.timeLeft, 6);
  const v = make(); startChallenge(v, spec("holdZone")); v.challenge.status = "won";
  assert.equal(challengeHudText(v), null);
});

test("HUD shows ENDLESS · Tier 10 in endless", () => {
  const w = make();
  w.endless = true; w.tier = 10; w.endlessT = 75;
  const rec = run(w);
  assert.ok(rec.texts.includes("ENDLESS · Tier 10"));
  assert.ok(rec.texts.includes("1:15"));
  const f = run(make());
  assert.ok(f.texts.includes("Tier 1/8"));
});

test("the HUD line fits: the measured title text is under 340 units", () => {
  for (const type of CHALLENGE_TYPES) {
    const w = make();
    startChallenge(w, spec(type));
    const rec = run(w);
    const line = rec.texts.find((s) => s.includes(CHALLENGE_DEFS[type].label));
    assert.ok(line, type);
    assert.ok(line.length * 6.5 < 340, `${type}: ${line}`);
  }
});

test("an active challenge zone adds arcs", () => {
  const a = run(make());
  const w = make(); startChallenge(w, spec("holdZone"));
  assert.ok(run(w).arcs > a.arcs);
});

test("the tier-start GO shows for 0.6 s of world time", () => {
  const w = make();
  w.tierStartT = w.t = 10.2;
  assert.ok(run(w).texts.some((t) => t.includes("GO")));
  w.t = 10.7;
  assert.ok(run(w).texts.some((t) => t.includes("GO")));
  w.t = 10.9;
  assert.ok(!run(w).texts.some((t) => t.includes("GO")));
});

test("draw handles a stunned enemy (white flash fallback) and a shake offset", () => {
  const w = make();
  const e = spawnEnemy(w, "swarmer", 1, 1);
  e.stunT = 0.1;
  const fills = [];
  const c = new Proxy({ fillText() {}, arc() {}, measureText: () => ({ width: 1 }) }, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { if (k === "fillStyle") fills.push(v); return true; } });
  draw(c, w, computeView(750, 1280), null, null, { x: 2, y: -1 });
  assert.ok(fills.includes(PALETTE.flash));
});

test("breachPoints stay inside the arena and reach inward on every side", () => {
  const edge = { top: { x: 180, y: 0 }, left: { x: 0, y: 300 }, right: { x: 360, y: 300 } };
  for (const [side, from] of Object.entries(edge)) {
    const pts = breachPoints(side, from);
    for (const [x, y] of pts) assert.ok(x >= 0 && x <= 360 && y >= 0 && y <= 640, side);
    const depth = Math.max(...pts.map(([x, y]) => (side === "top" ? y : side === "left" ? x : 360 - x)));
    assert.ok(depth > 10, side + " reaches into the arena");
  }
  for (const [x, y] of breachPoints("top", { x: 3, y: 0 })) assert.ok(x >= 0 && y >= 0);
});

test("breachFrame animates while flying and holds the last frame once landed", () => {
  const sheet = { fps: 12, frames: 5, loop: true };
  assert.equal(breachFrame(sheet, { state: "flying", arriveT: 0.25 }), 3);
  assert.equal(breachFrame(sheet, { state: "landed", arriveT: 0.5 }), 4);
});

// Record actual arena paint, rather than canvas CSS size or a separate alpha helper.
const hurtRects = (c) => c.rec.rects.filter((r) => r.strokeStyle === PALETTE.siren && r.kind === "stroke");

test("player hurt adds only a thin arena perimeter at phone, tablet and desktop scales", () => {
  for (const [cw, ch] of [[390, 844], [1536, 2048], [1920, 1080]]) {
    const w = make(), view = computeView(cw, ch), c = fakeCtx(), baseline = fakeCtx();
    draw(baseline, w, view);
    w.player.hurtT = 0;
    const before = JSON.stringify(w);
    const rng = w.rng;
    w.rng = () => { assert.fail("draw consumed simulation RNG"); };
    draw(c, w, view);
    w.rng = rng;
    assert.equal(JSON.stringify(w), before, "draw must not mutate the simulation");
    const flashes = hurtRects(c);
    assert.equal(flashes.length, 1);
    const r = flashes[0];
    assert.equal(c.rec.rects.length, baseline.rec.rects.length + 1, "no full-screen fill");
    assert.equal(r.globalAlpha, 0.2);
    assert.ok(r.lineWidth > 0 && r.lineWidth <= 8);
    assert.deepEqual([r.x, r.y, r.w, r.h], [3, 3, 354, 634]);
    const [sx, b, d, sy, tx, ty] = r.transform;
    assert.deepEqual([b, d], [0, 0]);
    assert.equal(sx, view.scale); assert.equal(sy, view.scale);
    assert.equal(tx + (r.x - r.lineWidth / 2) * sx, view.ox);
    assert.equal(ty + (r.y - r.lineWidth / 2) * sy, view.oy);
    assert.equal(tx + (r.x + r.w + r.lineWidth / 2) * sx, view.ox + 360 * view.scale);
    assert.equal(ty + (r.y + r.h + r.lineWidth / 2) * sy, view.oy + 640 * view.scale);
    assert.deepEqual(c.rec.labels, baseline.rec.labels, "HUD and GO retain their alpha and styles");
    assert.equal(c.globalAlpha, baseline.globalAlpha);
    assert.equal(c.strokeStyle, baseline.strokeStyle);
    assert.equal(c.lineWidth, baseline.lineWidth);
  }
});

test("player hurt perimeter is absent without recent damage, including dash and invulnerability", () => {
  for (const age of [Infinity, undefined, -0.01, 0.2, 0.21, 1]) {
    const w = make(), c = fakeCtx();
    w.player.hurtT = age;
    w.dashLeft = 0.1; w.iframes = 0.2;
    draw(c, w, computeView(390, 844));
    assert.equal(hurtRects(c).length, 0, String(age));
  }
});

test("player hurt perimeter fades monotonically in simulation time and repeated damage stays low", () => {
  const w = make();
  const alphaAt = (age) => {
    w.player.hurtT = age;
    const c = fakeCtx(); draw(c, w, computeView(750, 1280));
    return hurtRects(c)[0]?.globalAlpha || 0;
  };
  let previous = 0.25;
  for (let frame = 0; frame <= 20; frame++) {
    const alpha = alphaAt(frame / 100);
    assert.ok(alpha <= previous && alpha >= 0);
    previous = alpha;
  }
  assert.equal(alphaAt(0.1), 0.1);
  assert.equal(alphaAt(0.2), 0);
  for (const t of [0, 0.017, 0.05, 1, 100]) {
    w.t = t;
    assert.equal(alphaAt(0), 0.2, "continuous damage holds steady without a world-time pulse");
  }
});
