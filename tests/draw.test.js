import { test } from "node:test";
import { PALETTE } from "../src/render/palette.js";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { CHALLENGE_TYPES, CHALLENGE_DEFS, startChallenge } from "../src/challenges.js";
import { landPod, BREACH_WARN, ARRIVE_SECONDS } from "../src/pods.js";
import { TIER_SECONDS, BUILD_END } from "../src/waves.js";
import { podOffers } from "../src/offers.js";
import { draw, computeView, heartSlots, challengeHudText, REWARD_LABEL, breachPoints, breachFrame, edgeArrows, cueText, countdownFrac, bossBodyScale, bossFeet, BOSS_BODY } from "../src/render/draw.js";
import { SPRITE_K } from "../src/render/assets.js";
import { startTier, FLOOR_CARD_SECONDS, CLEAR_SECONDS, MELEE_WINDUP } from "../src/world.js";
import { skipCue } from "./skip-cue.js";

const make = () => {
  const day = buildDay("2026-10-24");
  return skipCue(createWorld(day, new Map(), rngFor(day.seedKey, "run")));
};
const spec = (type) => ({ tier: 1, type, at: 5, reward: "heal", zone: { x: 100, y: 200, r: 45 }, edge: 0,
  canisters: [{ x: 50, y: 60 }, { x: 80, y: 90 }, { x: 120, y: 60 }, { x: 200, y: 300 }],
  waypoints: [{ x: 60, y: 100 }, { x: 200, y: 200 }, { x: 100, y: 400 }] });

function fakeCtx() {
  const texts = [];
  const rec = { texts, arcs: 0, arcAt: [], rects: [], labels: [], transforms: [] };
  let state = { globalAlpha: 1, fillStyle: "#000000", strokeStyle: "#000000", lineWidth: 1, transform: [1, 0, 0, 1, 0, 0] };
  const stack = [];
  const rectangle = (kind, x, y, w, h) => rec.rects.push({ kind, x, y, w, h, ...state });
  const target = { fillText: (s) => texts.push(String(s)), arc: (x, y) => { rec.arcs++; rec.arcAt.push([x, y]); }, measureText: (s) => ({ width: String(s).length * 6.5 }) };
  Object.assign(target, {
    fillText: (s) => { texts.push(String(s)); rec.labels.push({ text: String(s), ...state }); },
    fillRect: (...args) => rectangle("fill", ...args),
    strokeRect: (...args) => rectangle("stroke", ...args),
    setTransform: (...transform) => { state.transform = transform; rec.transforms.push(transform); },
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
  landPod(p, { tier: 1, at: 0, candidates: Array(6).fill({ x: 200, y: 300 }) }, podOffers(p.day, p.picks, 1, 0, p.owned));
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
  assert.equal(h.title, CHALLENGE_DEFS.holdZone.label); assert.equal(h.goal, "STAND IN THE ZONE"); assert.equal(h.progressText, "Zone 3/7s");
  assert.equal(h.reward, "heal"); assert.equal(h.ring, 3 / 7); assert.equal(h.timeLeft, 12);
  assert.equal(at("untouched", (v, c) => { c.progress = 4; }).ring, 0.5);
  assert.equal(at("closeCall", (v, c) => { c.progress = 1; }).ring, 1 / 7);
  assert.equal(at("noDash", (v, c) => { c.t = 6; }).ring, 0.5);
  assert.equal(at("noDash", (v, c) => { c.t = 6; }).timeLeft, 6);
  h = at("vent", (v, c) => { c.t = 2; c.inVent = 1; });
  assert.equal(h.ring, 0.4); assert.equal(h.timeLeft, 6); assert.equal(h.progressText, "In vent 1.0/2.5s");
  h = at("elite", (v, c) => { c.t = 2; const e = v.enemies.find((q) => q.id === c.eliteId); e.hp = e.maxHp / 2; });
  assert.equal(h.ring, 0.5); assert.equal(h.timeLeft, 10);
  h = at("frenzy", (v, c) => {
    v.killLog.push(...[0, 1, 2, 3, 4].map((i) => ({ t: c.startT + i, id: i, near: 99 })), { t: c.startT + 20, id: 9, near: 99 });
  });
  assert.equal(h.ring, 5 / 12); assert.equal(h.progressText, "5/12 kills");
  h = at("hunt", (v, c) => { c.t = 3; const m = v.enemies.find((e) => e.id === c.markedId); m.hp = m.maxHp / 4; });
  assert.equal(h.ring, 0.75); assert.equal(h.timeLeft, 9);
  h = at("collector", (v, c) => { c.canisters[0].taken = true; c.progress = 1; c.fadeT = 7; });
  assert.equal(h.ring, 0.25); assert.equal(h.timeLeft, 7); assert.equal(h.progressText, "1/4 grabbed");
  h = at("keepAway", (v, c) => { c.t = 4; });
  assert.equal(h.ring, 0.4); assert.equal(h.timeLeft, 6);
  const v = make(); startChallenge(v, spec("holdZone")); v.challenge.status = "won";
  assert.equal(challengeHudText(v), null);
});

test("HUD shows LAB DEPTH 6/6 +4 in endless", () => {
  const w = make();
  w.endless = true; w.tier = 10; w.endlessT = 75;
  const rec = run(w);
  assert.ok(rec.texts.includes("LAB DEPTH 6/6 +4"));
  assert.ok(rec.texts.includes("1:15"));
  const f = run(make());
  assert.ok(f.texts.includes("LAB DEPTH 1/6"));
});

test("the HUD line fits: the measured title text is under 340 units", () => {
  for (const type of CHALLENGE_TYPES) {
    const w = make();
    startChallenge(w, spec(type));
    const rec = run(w);
    const line = rec.texts.find((s) => s.includes(CHALLENGE_DEFS[type].goal));
    assert.ok(line, type);
    assert.ok(line.length * 6.5 < 340, `${type}: ${line}`);
  }
});

test("the event card shows the goal and REWARD during an event cue, the tracker shows goal and progress after it", () => {
  for (const type of CHALLENGE_TYPES) {
    const goal = CHALLENGE_DEFS[type].goal, w = make();
    startChallenge(w, spec(type));
    let rec = run(cueAt(w, "event", 0.5, 0.2));
    assert.ok(rec.texts.includes(goal), type);
    assert.ok(rec.texts.includes("REWARD"), type);
    assert.ok(!rec.texts.includes(challengeHudText(w).progressText), `${type}: no tracker during the card`);
    w.state = "fight"; w.cue = null;
    rec = run(w);
    assert.equal(rec.texts.filter((t) => t === goal).length, 1, type);
    assert.ok(rec.texts.includes(challengeHudText(w).progressText), `${type}: tracker shows progress`);
    assert.ok(rec.texts.includes(REWARD_LABEL.heal));
    assert.ok(rec.labels.find((l) => l.text === goal).fillStyle !== undefined);
  }
  const w = make(); startChallenge(w, spec("holdZone")); w.challenge.status = "won";
  assert.ok(!run(w).texts.includes(CHALLENGE_DEFS.holdZone.goal)); // nothing once it is over
});

test("DONE (green, with the reward icon) and MISSED (grey) stamp for 1 s after an event ends", () => {
  const stampOf = (kind, since) => {
    const w = make(); startChallenge(w, spec("holdZone")); w.challenge.status = kind;
    w.hud = { since: w.t - since, kind };
    return run(w);
  };
  let rec = stampOf("won", 0.3);
  const done = rec.labels.find((l) => l.text === "DONE");
  assert.ok(done && done.fillStyle === PALETTE.done);
  assert.ok(rec.texts.includes(REWARD_LABEL.heal));
  rec = stampOf("failed", 0.3);
  assert.ok(rec.texts.includes("MISSED") && !rec.texts.includes("DONE") && !rec.texts.includes(REWARD_LABEL.heal));
  for (const kind of ["won", "failed"]) assert.ok(!stampOf(kind, 1.1).texts.some((t) => t === "DONE" || t === "MISSED"));
});

test("an active challenge zone adds arcs", () => {
  const a = run(make());
  const w = make(); startChallenge(w, spec("holdZone"));
  assert.ok(run(w).arcs > a.arcs);
});

const cueAt = (w, kind, total, elapsed) => { w.state = "cue"; w.cue = { kind, total, left: total - elapsed }; return w; };

test("cueText counts 3-2-1 over the floor card, says BOSS on floor 6, DEPTH CLEAR on a clear cue, null in a fight", () => {
  const w = skipCue(make()); startTier(w, 3); skipCue(w);
  assert.equal(cueText(w), null);
  const floor = cueText(cueAt(w, "floor", FLOOR_CARD_SECONDS, 0));
  assert.equal(floor.big, "DEPTH 3"); assert.equal(floor.small, "3");
  assert.equal(cueText(cueAt(w, "floor", FLOOR_CARD_SECONDS, FLOOR_CARD_SECONDS * 0.5)).small, "2");
  assert.equal(cueText(cueAt(w, "floor", FLOOR_CARD_SECONDS, FLOOR_CARD_SECONDS * 0.9)).small, "1");
  const b = make(); startTier(b, 6);
  assert.equal(cueText(cueAt(b, "floor", FLOOR_CARD_SECONDS, 0)).big, "BOSS");
  assert.deepEqual(cueText(cueAt(make(), "clear", CLEAR_SECONDS, 0.3)), { big: "DEPTH CLEAR", small: "" });
  assert.equal(cueText(cueAt(make(), "event", 0.5, 0.1)), null);
});

test("the DEPTH CLEAR stamp fades out before its cue ends", () => {
  const alphaAt = (el) => run(cueAt(make(), "clear", CLEAR_SECONDS, el)).labels.find((l) => l.text === "DEPTH CLEAR").globalAlpha;
  assert.ok(alphaAt(CLEAR_SECONDS - 0.05) < 0.1 && alphaAt(0.2) > 0.8);
});

test("countdownFrac runs 1 to 0 over the floor, is null on the boss floor, and uses tier time in endless", () => {
  const w = make();
  assert.equal(countdownFrac(w), 1);
  w.tierT = 10; assert.ok(Math.abs(countdownFrac(w) - 0.6) < 1e-9);
  w.tierT = TIER_SECONDS + 3; assert.equal(countdownFrac(w), 0);
  const b = make(); startTier(b, 6); assert.equal(countdownFrac(b), null);
  const e = make(); e.endless = true; e.tier = 8; e.tierT = 5; e.endlessT = 100;
  assert.ok(Math.abs(countdownFrac(e) - 0.8) < 1e-9);
});

test("the floor card, countdown bar, HOLD ON stamp, edge pulse, DEPTH CLEAR and TIER N stamps draw; GO is gone", () => {
  const w = make();
  assert.ok(!run(w).texts.some((t) => t.includes("GO")));
  const barOf = (rec) => rec.rects.filter((r) => r.kind === "fill" && r.y === 4 && r.h === 5).at(-1); // the fill is drawn after the track
  const bar = barOf(run(w));
  assert.ok(bar && bar.fillStyle === PALETTE.hero.main);
  w.tierT = w.t = BUILD_END + 0.3;
  assert.ok(run(w).texts.includes("HOLD ON!"));
  assert.equal(barOf(run(w)).fillStyle, PALETTE.siren);
  w.tierT = w.t = BUILD_END + 2;
  assert.ok(!run(w).texts.includes("HOLD ON!"));
  const edge = run(w).rects.filter((r) => r.kind === "fill" && r.fillStyle === PALETTE.siren && !(r.y === 4 && r.h === 5) && r.w > 0);
  assert.ok(edge.length > 0 && edge.every((r) => r.globalAlpha > 0 && r.globalAlpha <= 0.25), "edge pulse is faint");
  w.tierT = w.t = 10;
  assert.equal(run(w).rects.filter((r) => r.fillStyle === PALETTE.siren).length, 0);
  const f = cueAt(make(), "floor", FLOOR_CARD_SECONDS, 0);
  const t = run(f).texts;
  assert.ok(t.includes("DEPTH 1") && t.includes("3"));
  assert.ok(run(cueAt(make(), "clear", CLEAR_SECONDS, 0.5)).texts.includes("DEPTH CLEAR"));
  const e = make(); e.endless = true; e.tier = 8; e.tierStartT = e.t = 20.5;
  assert.ok(run(e).texts.includes("DEPTH 6/6 +2"));
  e.t = 21.6;
  assert.ok(!run(e).texts.includes("DEPTH 6/6 +2"));
});

test("draw handles a just-hit enemy (white flash fallback) and a shake offset", () => {
  const w = make();
  const e = spawnEnemy(w, "swarmer", 1, 1);
  e.x = w.player.x + 20; e.y = w.player.y; // spawns are off-screen now: put it in view
  e.hitT = w.t;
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

test("breachFrame dents across the warning, tears across the flight, then holds the last frame", () => {
  const sheet = { fps: 4, frames: 4, loop: false }; // intact, dented, cracking, torn open
  const at = (state, warnT, arriveT) => breachFrame(sheet, { state, warnT, arriveT });
  assert.deepEqual([0, 0.2, 0.3, BREACH_WARN].map((w) => at("breaching", w, 0)), [0, 0, 1, 1]);
  assert.deepEqual([0, 0.2, 0.3, ARRIVE_SECONDS].map((a) => at("flying", BREACH_WARN, a)), [2, 2, 3, 3]);
  assert.equal(at("landed", BREACH_WARN, ARRIVE_SECONDS), 3);
});

test("draw does not stroke a siren perimeter when the player is hurt", () => {
  for (const age of [0, 0.05, 0.1]) {
    const w = make(), c = fakeCtx();
    w.player.hurtT = age;
    draw(c, w, computeView(390, 844));
    assert.equal(c.rec.rects.filter((r) => r.strokeStyle === PALETTE.siren && r.kind === "stroke").length, 0);
  }
});

const near = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9);

test("world pass is translated so the camera centre is the canvas centre", () => {
  const w = make(), view = computeView(390, 844), cam = { x: 200, y: 300 }, s = view.scale;
  let c = fakeCtx();
  draw(c, w, view, null, null, null, cam);
  assert.deepEqual(c.rec.transforms[0], [1, 0, 0, 1, 0, 0]);
  assert.ok(near(c.rec.transforms[1], [s, 0, 0, s, 195 - 200 * s, 422 - 300 * s]), String(c.rec.transforms[1]));
  c = fakeCtx();
  draw(c, w, view, null, null, { x: 2, y: -1 }, cam);
  assert.ok(near(c.rec.transforms[1], [s, 0, 0, s, 195 - 200 * s + 2 * s, 422 - 300 * s - s]), String(c.rec.transforms[1]));
});

test("HUD text is drawn with the hud transform, not the camera", () => {
  const w = make(), view = computeView(390, 844), c = fakeCtx();
  draw(c, w, view, null, null, null, { x: 200, y: 300 });
  const label = c.rec.labels.find((l) => l.text === "LAB DEPTH 1/6");
  assert.ok(label);
  assert.ok(near(label.transform, [view.hud.scale, 0, 0, view.hud.scale, view.hud.ox, 0]), String(label.transform));
  assert.ok(view.hud.ox >= 0 && view.hud.ox + 360 * view.hud.scale <= 390 + 1e-9);
});

test("enemies outside the visible rect plus 40 units are not drawn", () => {
  const w = make(), view = computeView(390, 844), cam = { x: w.player.x, y: w.player.y };
  w.enemies.length = 0;
  const far = spawnEnemy(w, "swarmer", 1, 1), close = spawnEnemy(w, "swarmer", 1, 1);
  Object.assign(far, { x: 5, y: 5 });
  Object.assign(close, { x: cam.x + 30, y: cam.y - 20 });
  const c = fakeCtx();
  draw(c, w, view, null, null, null, cam);
  assert.ok(!c.rec.arcAt.some(([x, y]) => x === 5 && y === 5), "far enemy culled");
  assert.ok(c.rec.arcAt.some(([x, y]) => x === close.x && y === close.y), "near enemy drawn");
});

// Edge arrows (screen pixels, inset ARROW_INSET HUD units x hud.scale from the canvas edge).
const INSET = (view) => 28 * view.hud.scale;
const arrowSetup = () => {
  const w = make(), view = computeView(390, 844), cam = { x: 225, y: 400 };
  w.enemies = [];
  return { w, view, cam };
};
const fakePod = (x, y) => ({ state: "landed", x, y });

test("no arrow for an on-screen pod", () => {
  const { w, view, cam } = arrowSetup();
  w.pod = fakePod(cam.x, cam.y + 20);
  assert.equal(edgeArrows(w, cam, view).length, 0);
});

test("an off-screen pod to the right gives an arrow on the right edge pointing right", () => {
  const { w, view, cam } = arrowSetup();
  w.pod = fakePod(cam.x + view.cw / view.scale, cam.y);
  const a = edgeArrows(w, cam, view);
  assert.equal(a.length, 1);
  assert.ok(Math.abs(a[0].x - (view.cw - INSET(view))) < 1e-6);
  assert.ok(Math.abs(a[0].y - view.ch / 2) < 1e-6);
  assert.ok(Math.abs(a[0].angle) < 1e-6);
  assert.equal(a[0].tone, "pod"); // pods get their own green tone, apart from every enemy tell
});

test("grunts never get arrows", () => {
  const { w, view, cam } = arrowSetup();
  spawnEnemy(w, "swarmer", 1, 1, 0);
  w.enemies[0].x = cam.x + 5000; w.enemies[0].y = cam.y;
  assert.equal(edgeArrows(w, cam, view).length, 0);
});

test("boss arrow tone is danger; elites too; marked and drone are hope", () => {
  const { w, view, cam } = arrowSetup();
  w.enemies = [
    { id: 1, type: "boss", x: cam.x - 3000, y: cam.y },
    { id: 2, type: "swarmer", elite: true, x: cam.x, y: cam.y - 3000 },
    { id: 3, type: "marked", x: cam.x, y: cam.y + 3000 },
  ];
  w.vip = { x: cam.x + 3000, y: cam.y, r: 10 };
  const a = edgeArrows(w, cam, view);
  assert.deepEqual(a.map((k) => k.tone), ["hope", "danger", "danger", "hope"]);
});

test("untaken collector canisters get off-screen pod arrows, taken ones get none", () => {
  const { w, view, cam } = arrowSetup();
  w.challenge = {
    type: "collector",
    status: "active",
    canisters: [
      { x: cam.x + 3000, y: cam.y, taken: false },
      { x: cam.x - 3000, y: cam.y, taken: true },
    ],
  };
  const a = edgeArrows(w, cam, view);
  assert.equal(a.length, 1);
  assert.equal(a[0].tone, "pod");
});

test("draw: the boss's layer adds no shapes around it (no orbiting squares or tendrils); the rim is its silhouette", () => {
  const w = make();
  const boss = spawnEnemy(w, "boss", 1, 1);
  boss.x = w.player.x; boss.y = w.player.y - 20;
  const shapes = (layer) => {
    boss.boss.layer = layer;
    const c = fakeCtx(); let n = 0;
    const ctx = new Proxy(c, { get: (t, k) => (k === "fillRect" || k === "closePath" || k === "quadraticCurveTo" ? (...a) => { n++; return t[k]?.(...a); } : t[k]) });
    draw(ctx, w, computeView(750, 1280));
    return n;
  };
  const counts = ["plating", "barrier", "flesh", "swarm"].map(shapes);
  assert.deepEqual(counts, [counts[0], counts[0], counts[0], counts[0]]);
});

test("bossBodyScale draws every boss sheet about BOSS_BODY units across, in whole multiples", () => {
  assert.equal(bossBodyScale({ frameW: 64 }), 3); // the Warden and the endless bosses: 32 units at scale 1, the diver's size
  assert.equal(bossBodyScale({ frameW: 160 }), 1); // the Amalgam and the Lens already draw 80 units
  assert.ok(Math.abs(64 * SPRITE_K * bossBodyScale({ frameW: 64 }) - BOSS_BODY) <= BOSS_BODY * 0.25);
  assert.equal(bossFeet({ frameH: 64, anchor: [32, 34] }, 3), (64 * 0.95 - 34) * SPRITE_K * 3);
  assert.equal(bossFeet({ frameH: 160, anchor: [80, 152] }, 1), 0);
});

test("computeView takes the top safe-area inset into hud.oy and the HUD is drawn below it", () => {
  assert.equal(computeView(390, 844).hud.oy, 0);
  const view = computeView(780, 1688, 94), w = make(), c = fakeCtx();
  assert.equal(view.hud.oy, 94);
  draw(c, w, view, null, null, null, { x: 200, y: 300 });
  const label = c.rec.labels.find((l) => l.text === "LAB DEPTH 1/6");
  assert.equal(label.transform[5], 94);
});

test("edge arrows at the top clear the top safe-area inset", () => {
  const w = make(), view = computeView(780, 1688, 94), cam = { x: 225, y: 400 };
  w.enemies = [];
  w.pod = fakePod(cam.x, cam.y - view.ch / view.scale);
  const a = edgeArrows(w, cam, view);
  assert.equal(a.length, 1);
  assert.ok(a[0].y >= 94 + INSET(view) - 1e-6, String(a[0].y));
});

test("the boss bar stays clear of the right 48 HUD units reserved for the mute button", () => {
  const w = make(), c = fakeCtx();
  spawnEnemy(w, "boss", 1, 1);
  draw(c, w, computeView(360, 640), null, null, null, { x: 200, y: 300 });
  const bars = c.rec.rects.filter((r) => r.kind === "fill" && r.h === 14 && r.y === 53); // the boss strip's three ink frames
  assert.equal(bars.length, 3);
  assert.ok(bars.every((r) => r.x + r.w <= 360 - 48 + 1e-9), JSON.stringify(bars));
});

test("the boss strip's intel tiles sit below the FX and mute buttons (their bottom is ~49 units down)", () => {
  const w = make(), c = fakeCtx();
  draw(c, w, computeView(390, 844), null, null, null, { x: 200, y: 300 });
  const tiles = c.rec.rects.filter((r) => r.kind === "fill" && r.h === 14 && r.y === 53);
  assert.equal(tiles.length, 3);
  assert.ok(tiles.every((r) => r.y >= 49), JSON.stringify(tiles));
});

test("heartSlots fills hp hearts of maxHp and never draws more than 10", () => {
  assert.deepEqual(heartSlots(3, 5), ["full", "full", "full", "empty", "empty"]);
  assert.equal(heartSlots(12, 12).length, 10);
  assert.deepEqual(heartSlots(-1, 2), ["empty", "empty"]);
});

test("the hearts HUD replaces the hp bar, and the last heart pulses the edges at alpha <= 0.3 sharing the surge vignette", () => {
  const w = make(); w.player.hp = 3; w.player.maxHp = 5;
  const hpBar = (rec) => rec.rects.filter((r) => r.kind === "fill" && r.y === 26 && r.w === 110);
  assert.equal(hpBar(run(w)).length, 0, "no bar");
  const edge = (rec) => rec.rects.filter((r) => r.kind === "fill" && r.fillStyle === PALETTE.siren && !(r.y === 4 && r.h === 5) && r.w > 0);
  assert.equal(edge(run(w)).length, 0, "no pulse with hearts to spare");
  w.player.hp = 1; w.t = 0.2;
  const last = edge(run(w));
  assert.ok(last.length > 0 && last.every((r) => r.globalAlpha > 0 && r.globalAlpha <= 0.3));
  w.tierT = w.t = BUILD_END + 2; // surge and last heart together: still one capped vignette
  assert.ok(edge(run(w)).every((r) => r.globalAlpha <= 0.3));
});

test("the diver draws while flashing red after a hurt and blinking through the invulnerability", () => {
  const w = make(); w.player.hurtT = 0.05; w.iframes = 1;
  assert.doesNotThrow(() => run(w));
  w.player.hurtT = 0.55;
  assert.doesNotThrow(() => run(w));
});

test("the hearts row (outline and beat included) stays above y 35, for 5 and 10 hearts", () => {
  for (const [hp, max] of [[5, 5], [1, 5], [10, 10], [1, 10]]) for (const t of [0, 0.2, 0.208, 0.4]) {
    const w = make(); w.player.hp = hp; w.player.maxHp = max; w.t = t;
    const colours = new Set([PALETTE.ink, PALETTE.heart.full, PALETTE.heart.empty, PALETTE.heart.shine]);
    const cells = run(w).rects.filter((r) => r.kind === "fill" && colours.has(r.fillStyle) && r.w <= 14 && r.h <= 5 && r.y < 60 && r.y > 12);
    assert.ok(cells.length > 0);
    assert.ok(Math.max(...cells.map((r) => r.y + r.h)) < 35, `hp ${hp}/${max} t ${t}`);
  }
});

test("a hurt: the diver is hidden at a blink-off phase, drawn at an on phase, and red-tinted at hurtT 0.05", async () => {
  const { loadAssets } = await import("../src/render/assets.js");
  globalThis.Image = class { set src(_) { setTimeout(() => this.onload()); } };
  globalThis.fetch = async () => ({ ok: true, json: async () => [{ file: "hero/hero_s0_idle.png", frameW: 32, frameH: 32, frames: 1, anchor: [16, 28], slots: [{}] }] });
  const doc = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }), width: 0, height: 0 }) };
  try { await loadAssets("x/"); } finally { delete globalThis.Image; delete globalThis.fetch; }
  try {
    const heroDraws = (hurtT) => {
      const w = make(); w.player.hurtT = hurtT; w.iframes = 1;
      const imgs = [], c = fakeCtx();
      const ctx = new Proxy(c, { get: (t, k) => k === "drawImage" ? (img, ...a) => imgs.push({ alpha: t.globalAlpha }) : t[k], set: (t, k, v) => { t[k] = v; return true; } });
      draw(ctx, w, computeView(750, 1280));
      return imgs;
    };
    const on = heroDraws(0.25), off = heroDraws(0.15);
    assert.ok(on.some((d) => d.alpha > 0), "visible phase draws the diver");
    assert.ok(off.every((d) => d.alpha === 0) || off.length === 0, "hidden phase draws nothing visible");
    assert.ok(heroDraws(0.05).length > heroDraws(0.5).length, "the red tint adds a stamped silhouette");
  } finally { if (doc === undefined) delete globalThis.document; else globalThis.document = doc; }
});

// Loads every boss's idle sheet (160x160, anchor 80,150, as the Amalgam's in the manifest: the floor card shows the day's boss) and, when asked, a fake document so drawTinted can stamp a silhouette.
async function withBossSheet(fn, { dom = false } = {}) {
  const { loadAssets } = await import("../src/render/assets.js");
  globalThis.Image = class { set src(_) { setTimeout(() => this.onload()); } };
  globalThis.fetch = async () => ({ ok: true, json: async () => ["amalgam", "warden", "lens", "dread_maw", "pyroclast", "vector", "rime_stalker"].map((b) => ({ file: `mutants/boss_${b}_idle.png`, frameW: 160, frameH: 160, frames: 1, anchor: [80, 150] })) });
  const doc = globalThis.document;
  if (dom) globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }), width: 0, height: 0, isSilhouette: true }) };
  try { await loadAssets("x/"); } finally { delete globalThis.Image; delete globalThis.fetch; }
  try { return fn(); } finally { if (doc === undefined) delete globalThis.document; else globalThis.document = doc; }
}

// Every drawImage during the floor card: the source, the alpha and the vertical span it covers on the HUD.
const portraitDraws = (w) => {
  const out = [], c = fakeCtx();
  let ty = 0; const stack = [];
  const ctx = new Proxy(c, {
    get: (t, k) => k === "save" ? () => { stack.push(ty); t.save(); } : k === "restore" ? () => { ty = stack.pop(); t.restore(); }
      : k === "translate" ? (x, y) => { ty += y; } : k === "setTransform" ? (...a) => { ty = 0; t.setTransform(...a); }
      : k === "drawImage" ? (img, ...a) => { const [dy, , dh] = a.slice(-3); out.push({ img, alpha: t.globalAlpha, top: ty + dy, bottom: ty + dy + dh }); } : t[k],
    set: (t, k, v) => { t[k] = v; return true; },
  });
  draw(ctx, w, computeView(750, 1280));
  return out.filter((d) => d.bottom - d.top > 32); // the boss portrait, not the small world sprites other tests loaded
};
const HUD_CENTRE = 320;

test("the boss floor portrait stays clear of the diver at HUD centre", async () => {
  await withBossSheet(() => {
    const b = make(); startTier(b, 6); skipCue(b);
    const big = portraitDraws(cueAt(b, "floor", FLOOR_CARD_SECONDS, 0.1));
    assert.equal(big.length, 1);
    assert.ok(big[0].bottom < HUD_CENTRE - 40 && big[0].top >= 0, `spans ${big[0].top}..${big[0].bottom}`);
  });
});
test("floors 1-5 draw no boss portrait at all; the boss floor draws the sheet in full brightness", async () => {
  await withBossSheet(() => {
    assert.equal(portraitDraws(cueAt(make(), "floor", FLOOR_CARD_SECONDS, 0.1)).length, 0);
    const b = make(); startTier(b, 6); skipCue(b);
    const big = portraitDraws(cueAt(b, "floor", FLOOR_CARD_SECONDS, 0.1));
    assert.equal(big.length, 1);
    assert.ok(!big[0].img.isSilhouette && big[0].alpha === 1);
  }, { dom: true });
});

test("the HUD text starts below the countdown bar (y 4-9) so they never touch", () => {
  const ys = [], c = fakeCtx();
  const ctx = new Proxy(c, { get: (t, k) => k === "fillText" ? (text, x, y) => { ys.push({ text: String(text), y }); t.fillText(text); } : t[k], set: (t, k, v) => { t[k] = v; return true; } });
  draw(ctx, make(), computeView(750, 1280));
  const top = ys.filter((l) => l.text.startsWith("LAB DEPTH 1/") || /^\d+:\d\d$/.test(l.text));
  assert.equal(top.length, 2, "floor label and timer drawn");
  assert.ok(top.every((l) => l.y >= 11), JSON.stringify(top));
});

test("the death pose: a white flash, then the diver tilts, sinks and fades (playtest: death was anticlimactic)", async () => {
  const { deathPose } = await import("../src/render/hero.js");
  const a = deathPose(0), b = deathPose(0.8), c = deathPose(1.6);
  assert.ok(a.white > 0.8 && b.white === 0);
  assert.ok(b.sink > a.sink && c.sink > b.sink);
  assert.ok(b.tilt > 0 && c.tilt >= b.tilt);
  assert.ok(a.alpha === 1 && c.alpha === 0);
  assert.ok(deathPose(0.3).screen > 0 && deathPose(1.2).screen > deathPose(0.3).screen, "the screen darkens");
});

test("the boss strip empties right to left: layer 0 is the rightmost frame, the same order as the intel tiles before it", async () => {
  const { bossSegmentX, STRIP } = await import("../src/render/draw.js");
  assert.ok(bossSegmentX(0) > bossSegmentX(1));
  assert.ok(bossSegmentX(1) > bossSegmentX(2));
  assert.equal(bossSegmentX(2), STRIP.x);
  assert.ok(Math.abs(bossSegmentX(0) + (STRIP.w - 2 * STRIP.gap) / 3 - (STRIP.x + STRIP.w)) < 1e-9, "the strip ends at its right edge");
});

test("HUD hearts never overlap: each outlined heart (7 cells + a 1 cell ink edge each side) fits its step, at any count", async () => {
  const { heartCell, heartStep } = await import("../src/render/draw.js");
  for (let n = 1; n <= 10; n++) assert.ok(heartStep(n) >= 9 * heartCell(n), `${n} hearts: step ${heartStep(n)} < ${9 * heartCell(n)}`);
});

test("Beefcake's bubble is drawn around the diver while up, as a filling arc while it regrows, and not at all without the item", async () => {
  const { drawBubble } = await import("../src/render/draw.js");
  const calls = [];
  const ctx = new Proxy({}, { get: (_t, k) => (k in _t ? _t[k] : (...a) => calls.push([k, ...a])), set: (t, k, v) => { t[k] = v; return true; } });
  const day = buildDay("2026-10-24");
  const w = createWorld(day, new Map([["beefcake-gland", 1]]), rngFor(day.seedKey, "run"));
  drawBubble(ctx, w);
  const full = calls.filter((c) => c[0] === "arc");
  assert.ok(full.some((c) => c[5] - c[4] >= Math.PI * 2 - 1e-9), "a full ring while up");
  calls.length = 0; w.bubbleT = 4; // half of 8 s regrown
  drawBubble(ctx, w);
  const part = calls.filter((c) => c[0] === "arc");
  assert.ok(part.length && part.every((c) => c[5] - c[4] < Math.PI * 2 - 0.1), "only a partial arc while regrowing");
  calls.length = 0;
  drawBubble(ctx, createWorld(day, new Map(), rngFor(day.seedKey, "run")));
  assert.equal(calls.filter((c) => c[0] === "arc").length, 0);
});

test("heartsRow gives the HUD hearts' centre and span (HUD units), so the tutorial ring can circle them on any screen", async () => {
  const { heartsRow, heartStep } = await import("../src/render/draw.js");
  for (const maxHp of [5, 8, 10]) {
    const r = heartsRow({ player: { hp: maxHp, maxHp } });
    assert.ok(r.x - r.w / 2 <= 8 && r.x + r.w / 2 >= 8 + (maxHp - 1) * heartStep(maxHp) + 7, `${maxHp} hearts: ${JSON.stringify(r)}`);
    assert.ok(r.y > 20 && r.y < 35);
  }
});

test("the low-heart fury aura (placeholder ring) shows only while Desperado or Last Gasp is actually active", async () => {
  const { drawFury } = await import("../src/render/draw.js");
  const arcs = (owned, hp) => {
    const calls = [];
    const ctx = new Proxy({}, { get: (_t, k) => (k in _t ? _t[k] : (...a) => calls.push([k, ...a])), set: (t, k, v) => { t[k] = v; return true; } });
    const day = buildDay("2026-10-24");
    const w = createWorld(day, new Map(owned), rngFor(day.seedKey, "run"));
    w.player.hp = hp;
    drawFury(ctx, w);
    return calls.filter((c) => c[0] === "arc").length;
  };
  assert.ok(arcs([["desperado-dose", 1]], 3) > 0, "Desperado at 3 hearts");
  assert.equal(arcs([["desperado-dose", 1]], 4), 0, "not at 4");
  assert.ok(arcs([["last-gasp-glory", 1]], 1) > 0, "Last Gasp at 1 heart");
  assert.equal(arcs([["last-gasp-glory", 1]], 2), 0);
  assert.equal(arcs([], 1), 0, "no item, no aura");
});

test("tentacle placeholders: a warning ring on the floor, the real hit line while aiming (dashed, then solid once locked), the body on top", async () => {
  const { drawTentacles } = await import("../src/render/draw.js");
  const rec = (tentacles, layer) => {
    const calls = [];
    const ctx = new Proxy({ setLineDash: (d) => calls.push(["dash", d.length]) }, { get: (t, k) => (k in t ? t[k] : (...a) => calls.push([k, ...a])), set: (t, k, v) => { t[k] = v; return true; } });
    drawTentacles(ctx, { tentacles, t: 1 }, layer);
    return calls;
  };
  const base = { x: 100, y: 100, dx: 1, dy: 0, locked: false, t: 0 };
  assert.ok(rec([{ ...base, phase: "warn" }], "floor").some((c) => c[0] === "arc"), "a warning ring");
  assert.equal(rec([{ ...base, phase: "warn" }], "body").filter((c) => c[0] === "stroke" || c[0] === "fill").length, 0, "no body yet");
  const tracking = rec([{ ...base, phase: "aim", t: 1 }], "floor"), locked = rec([{ ...base, phase: "aim", t: 1.4, locked: true }], "floor");
  assert.ok(tracking.some((c) => c[0] === "dash" && c[1] > 0), "dashed while tracking");
  assert.ok(locked.some((c) => c[0] === "dash" && c[1] === 0), "solid once locked");
  assert.ok(rec([{ ...base, phase: "aim", t: 1 }], "body").some((c) => c[0] === "stroke"), "the risen tentacle");
  assert.equal(rec([{ ...base, phase: "wait", t: -0.3 }], "floor").length, 0, "a staggered one is not drawn before its turn");
  assert.equal(rec([], "floor").length, 0);
});

// Art hook (docs/ART-HOOKS.md): once a "vfx/bubble" sheet is in the manifest, the up bubble is that sprite instead of the
// placeholder circles; the regrow ring stays a code-drawn meter. Last in this file: loaded sheets stay loaded.
test("art hook: a vfx/bubble sheet replaces the placeholder circles while the bubble is up", async () => {
  const { loadAssets } = await import("../src/render/assets.js");
  const { drawBubble } = await import("../src/render/draw.js");
  globalThis.Image = class { set src(_) { setTimeout(() => this.onload()); } };
  globalThis.fetch = async () => ({ ok: true, json: async () => [{ file: "vfx/bubble.png", frameW: 104, frameH: 104, frames: 4, anchor: [52, 52], fps: 6 }] });
  try { await loadAssets("x/"); } finally { delete globalThis.Image; delete globalThis.fetch; }
  const calls = [];
  const ctx = new Proxy({}, { get: (_t, k) => (k in _t ? _t[k] : (...a) => calls.push([k, ...a])), set: (t, k, v) => { t[k] = v; return true; } });
  const day = buildDay("2026-10-24");
  const w = createWorld(day, new Map([["beefcake-gland", 1]]), rngFor(day.seedKey, "run"));
  drawBubble(ctx, w);
  assert.ok(calls.some((c) => c[0] === "drawImage"), "the sprite is drawn");
  assert.ok(!calls.some((c) => c[0] === "arc" && c[5] - c[4] >= Math.PI * 2 - 1e-9), "no placeholder ring");
  calls.length = 0; w.bubbleT = 4;
  drawBubble(ctx, w);
  assert.ok(calls.some((c) => c[0] === "arc"), "the regrow ring is still drawn in code");
});

// Playtesters 2026-11-03: "the arrow pointing up, idk what that does". Every reward is a code-drawn glyph plus a plain word, never an emoji.
import { rewardGlyph } from "../src/render/draw.js";
test("mini-mission rewards read as a word with a drawn glyph, never an emoji", () => {
  for (const [kind, word] of Object.entries(REWARD_LABEL)) {
    assert.match(word, /^[A-Z]+$/, kind);
    let filled = 0;
    const ctx = new Proxy({ fill() { filled++; } }, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
    rewardGlyph(ctx, kind, 0, 0, 20, "#fff");
    assert.ok(filled > 0, `${kind} draws a shape`);
  }
});

// Playtesters 2026-11-03: a short intro that flashes the boss's name. Boss-to-ending design §3 beat 2: it is the entrance cue's band.
import { bossCard } from "../src/render/draw.js";
test("the boss card names the strain and its layer order during the entrance, then is gone", () => {
  const boss = { type: "boss", boss: { strainId: "sentinel" } };
  const entrance = (left) => ({ state: "cue", cue: { kind: "entrance", total: 1.5, left }, enemies: [{ type: "swarmer" }, boss] });
  assert.equal(bossCard({ state: "cue", cue: { kind: "entrance", total: 1.5, left: 1 }, enemies: [{ type: "swarmer" }] }), null, "no boss, no card");
  const card = bossCard(entrance(1.5));
  assert.equal(card.name, "THE SENTINEL");
  assert.deepEqual(card.layers, ["PLATING", "BARRIER", "FLESH"]);
  assert.ok(Math.abs(bossCard(entrance(0.75)).k - 0.5) < 1e-9, "on the cue's own clock");
  assert.equal(bossCard({ state: "fight", cue: null, enemies: [boss] }), null, "gone once the fight resumes");
  const next = { type: "boss", boss: { strainId: "vector" } }; // an endless boss gets its own card
  assert.deepEqual(bossCard({ ...entrance(1), enemies: [next] }).layers, ["SWARM", "BARRIER", "PLATING"]);
});

// Hit-word deduction D2: three "?" tiles on the HUD flip to the layer's name (with color-blind geometric glyph) when a hit first reads it.
import { layerTiles } from "../src/render/draw.js";
import { ALL_BOSS_LAYERS as ALL_LAYERS, bossForDay as dayBoss } from "../src/bosses.js";
import { LAYER_GLYPHS } from "../src/elements.js";
test("the HUD's layer tiles are hidden until a hit reads the layer, then show its name and the read's tone; none in endless", () => {
  const w = make(), today = ALL_LAYERS[dayBoss(w.day.key)];
  assert.deepEqual(layerTiles(w).map((t) => t.label), ["?", "?", "?"]);
  w.layerReads = { [today[1]]: "resist" };
  const glyph = LAYER_GLYPHS[today[1]] ?? "";
  assert.deepEqual(layerTiles(w).map((t) => [t.label, t.tone]), [["?", null], [`${glyph} ${today[1].toUpperCase()}`, "resist"], ["?", null]]);
  assert.ok(run(w).texts.includes(`${glyph} ${today[1].toUpperCase()}`), "drawn on the HUD");
  w.endless = true;
  assert.equal(layerTiles(w), null);
});

// The boss strip (Mathew 2026-11-16): the intel tiles and the boss bar are one row, so they can never run opposite ways.
import { bossStrip } from "../src/render/draw.js";
test("the boss strip: intel tiles before the boss, the same frames as its health once it is up", () => {
  const w = make(), today = ALL_LAYERS[dayBoss(w.day.key)];
  w.layerReads = { [today[0]]: "strong" };
  assert.deepEqual(bossStrip(w).map((s) => [s.layer, s.state, s.tone, s.label === "?"]), today.map((l, i) => [l, "intel", i === 0 ? "strong" : null, i !== 0]));
  w.enemies = [{ type: "boss", hp: 30, maxHp: 120, boss: { strainId: dayBoss(w.day.key), phaseIndex: 1 } }];
  const s = bossStrip(w);
  assert.deepEqual(s.map((q) => q.state), ["broken", "active", "waiting"]);
  assert.deepEqual(s.map((q) => q.fill), [0, 0.25, 1]);
  assert.ok(s.every((q) => q.label !== "?"), "every layer is named once the boss is up");
  assert.deepEqual(s.map((q) => q.layer), today, "the bar's layers are the tiles' layers, in the same order");
});

test("a swarmer or runner winding up its bite draws without a lunge def (crashed the game on touch, 2026-11-04)", () => {
  for (const type of ["swarmer", "runner"]) {
    const w = make(), e = spawnEnemy(w, type, 1, 1);
    for (const modeT of [MELEE_WINDUP, MELEE_WINDUP / 2, 0]) { Object.assign(e, { mode: "windup", modeT, bx: 1, by: 0 }); run(w); }
  }
});

// Endless boss attack sheets (Gemini 2026-11-15) are timed from the start of the phase, counting up: the sim's timers count down.
import { phaseAge } from "../src/render/draw.js";
test("an endless boss's attack animation clock counts up from the phase start and restarts on the next phase", () => {
  const e = {};
  assert.equal(phaseAge(e, "prowl_tell", 10), 0);
  assert.ok(Math.abs(phaseAge(e, "prowl_tell", 10.3) - 0.3) < 1e-9);
  assert.equal(phaseAge(e, "prowl_rush", 10.7), 0);
  assert.ok(Math.abs(phaseAge(e, "prowl_rush", 11) - 0.3) < 1e-9);
});
