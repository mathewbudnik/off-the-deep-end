import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update, ARENA, spawnEnemy } from "../src/world.js";
import { AUGMENTS } from "../src/augments.js";
import { buildDay } from "../src/daily.js";
import { podOffers } from "../src/offers.js";
import { rngFor } from "../src/rng.js";
import { BUILD_END, FINAL_TIER, OPEN_SECONDS, TIER_SECONDS } from "../src/waves.js";
import { ARRIVE_SECONDS, BREACH_WARN, SCATTER, POD, ENDLESS_POD_SPARSE_FROM, endlessPod, endlessPodDue, landPod, podPos, podSchedule, tickPod } from "../src/pods.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };
const make = (key = "2026-10-24") => {
  const day = buildDay(key);
  return skipCue(createWorld(day, new Map(), rngFor(day.seedKey, "run")));
};
const keys = (n) => Array.from({ length: n }, (_, i) => buildDay(new Date(2026, 0, 1 + i).toISOString().slice(0, 10)).seedKey);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const land = (w) => { for (let t = 0; t < BREACH_WARN + ARRIVE_SECONDS + 0.001 || w.pod?.state === "breaching" || w.pod?.state === "flying"; t += DT) tickPod(w, DT); };
// A world with an open pod on the player.
const opened = () => {
  const w = make();
  const spec = { tier: 1, at: 0, candidates: Array(6).fill({ x: 200, y: 300 }) };
  w.player.x = 200; w.player.y = 300;
  landPod(w, spec, podOffers(w.day, w.picks, 1, 0, w.owned));
  land(w);
  tickPod(w, DT);
  return w;
};

test("podSchedule is seeded: 1,1,1,2,1 pods for tiers 1-5, at within [5, 19], candidates in the arena", () => {
  assert.deepEqual(podSchedule("2026-10-24"), podSchedule("2026-10-24"));
  for (const k of keys(100)) {
    const s = podSchedule(k);
    assert.deepEqual(s.map((l) => l.length), [1, 1, 1, 2, 1]);
    s.forEach((list, ti) => list.forEach((e, i) => {
      assert.equal(e.tier, ti + 1);
      assert.equal(e.index, i);
      assert.ok(e.at >= OPEN_SECONDS && e.at <= BUILD_END);
      assert.equal(e.candidates.length, 6);
      for (const c of e.candidates) assert.ok(c.x >= POD.radius && c.x <= ARENA.w - POD.radius && c.y >= POD.radius && c.y <= ARENA.h - POD.radius);
    }));
  }
  const e = endlessPod("2026-10-24", 9);
  assert.deepEqual(e, endlessPod("2026-10-24", 9));
  assert.equal(e.tier, 9);
  assert.ok(e.at >= 3 && e.at <= TIER_SECONDS - POD.life);
});

test("tier 4 schedules 2 pods at least 8 s apart", () => {
  for (const k of keys(100)) {
    const [a, b] = podSchedule(k)[3];
    assert.ok(b.at - a.at >= 8, k);
  }
});

test("no pod lands too late to live out its life before the tier ends", () => {
  for (const k of keys(100)) for (const list of podSchedule(k)) for (const e of list) assert.ok(e.at <= TIER_SECONDS - POD.life, k);
  for (let t = 1; t < 30; t++) assert.ok(endlessPod("2026-10-24", t).at <= TIER_SECONDS - POD.life);
});

test("a landed pod is at least clearance from the player wherever the player stands", () => {
  for (const k of keys(30)) {
    const w = make(k);
    for (const spec of podSchedule(k).flat()) {
      for (const c of spec.candidates) {
        w.player.x = c.x; w.player.y = c.y;
        const pod = landPod(w, spec, []);
        const farthest = Math.max(...spec.candidates.map((q) => dist(q, w.player)));
        assert.ok(dist(pod, w.player) >= POD.clearance || dist(pod, w.player) === farthest, k);
      }
    }
  }
});

test("a pod never lands inside an active challenge zone", () => {
  const w = make();
  w.challenge = { zone: { x: 180, y: 320, r: 60 } };
  w.player.x = 10; w.player.y = 10;
  const spec = { tier: 1, at: 0, candidates: [{ x: 200, y: 330 }, { x: 180, y: 400 }, { x: 300, y: 600 }, { x: 50, y: 50 }, { x: 60, y: 60 }, { x: 70, y: 70 }] };
  const pod = landPod(w, spec, []);
  assert.deepEqual({ x: pod.x, y: pod.y }, { x: 300, y: 600 });
});

test("update lands each of the tier's pods at its time, one at a time, and clearField removes it", () => {
  const w = make(keys(60).find((k) => podSchedule(k)[3].length === 2));
  startTier(w, 4); skipCue(w);
  w.challenges = w.challenges.map(() => []); // no event card in the way
  w.bonusMaxHp = 1e9;
  update(w, DT, idle); w.player.hp = w.player.maxHp;
  w.plan.spawnRate = () => 0;
  w.player.x = 10; w.player.y = 10;
  const [a, b] = w.podSpecs;
  while (w.tierT < a.at - 0.05 && w.state === "fight") update(w, DT, idle);
  assert.equal(w.pod, null);
  while (w.tierT < a.at + 0.05 && w.state === "fight") update(w, DT, idle);
  assert.ok(w.pod);
  assert.equal(w.pod.offers.length, 3);
  const first = w.pod;
  w.pod = null;
  update(w, DT, idle);
  assert.equal(w.pod, null, "a spec lands only once");
  while (w.tierT < b.at + 0.05 && w.state === "fight") update(w, DT, idle);
  assert.equal(w.state, "fight");
  assert.ok(w.pod && w.pod !== first, "the second pod lands");
});

test("pod opens on the first tick inside", () => {
  const w = make();
  w.player.x = 200; w.player.y = 300;
  landPod(w, { tier: 1, at: 0, candidates: Array(6).fill({ x: 200, y: 300 }) }, podOffers(w.day, w.picks, 1, 0, w.owned));
  assert.equal(w.pod.open, false);
  land(w);
  tickPod(w, DT);
  assert.equal(w.pod.open, true);
  w.player.x = 10; w.player.y = 10;
  tickPod(w, DT);
  assert.equal(w.pod.open, false);
});

test("pod despawns after its life", () => {
  const w = opened();
  w.player.x = 10; w.player.y = 10;
  for (let t = 0; t < POD.life - 0.2; t += DT) tickPod(w, DT);
  assert.ok(w.pod);
  tickPod(w, 0.4);
  assert.equal(w.pod, null);
});

test("no pod survives the tier end", () => {
  const w = opened();
  startTier(w, 2); skipCue(w);
  assert.equal(w.pod, null);
});

test("a pod avoids the zone of this tier's challenge even before it starts", () => {
  const w = make();
  w.challenge = null;
  w.challenges = [[{ tier: 1, type: "holdZone", at: 20, zone: { x: 180, y: 320, r: 60 } }]];
  w.player.x = 10; w.player.y = 10;
  const pod = landPod(w, { tier: 1, at: 5, candidates: [{ x: 200, y: 330 }, { x: 300, y: 600 }, { x: 60, y: 60 }, { x: 50, y: 50 }, { x: 70, y: 70 }, { x: 40, y: 40 }] }, []);
  assert.ok(dist(pod, w.challenges[0][0].zone) >= 90);
});

test("the fallback prefers an outside-zone candidate", () => {
  const w = make();
  w.challenge = { zone: { x: 180, y: 320, r: 60 } };
  w.player.x = 100; w.player.y = 100;
  // none is 80 away from the player and outside the zone; (150,150) is outside, (180,320) is farther but inside
  const spec = { tier: 1, at: 0, candidates: [{ x: 180, y: 320 }, { x: 170, y: 300 }, { x: 150, y: 150 }, { x: 120, y: 120 }, { x: 110, y: 110 }, { x: 130, y: 130 }] };
  const pod = landPod(w, spec, []);
  assert.deepEqual({ x: pod.x, y: pod.y }, { x: 150, y: 150 });
});

test("a pod strains at an edge for BREACH_WARN, breaks through, and lands ARRIVE_SECONDS later", () => {
  const w = make();
  w.player.x = 10; w.player.y = 10;
  const pod = landPod(w, { tier: 1, at: 0, candidates: Array(6).fill({ x: ARENA.w - 60, y: 500 }) }, []);
  assert.equal(pod.state, "breaching");
  assert.equal(pod.side, "right");
  assert.deepEqual(pod.from, { x: ARENA.w, y: 500 });
  assert.deepEqual(podPos(pod), pod.from);
  tickPod(w, BREACH_WARN - 0.01);
  assert.equal(pod.state, "breaching");
  assert.deepEqual(w.events.pod, [{ kind: "warn", x: ARENA.w, y: 500, side: "right" }]);
  tickPod(w, 0.01);
  assert.equal(pod.state, "flying");
  assert.deepEqual(w.events.pod.at(-1), { kind: "breach", x: ARENA.w, y: 500, side: "right" });
  assert.deepEqual(podPos(pod), pod.from);
  tickPod(w, 0.25);
  assert.equal(pod.state, "flying");
  assert.ok(podPos(pod).x < ARENA.w && podPos(pod).x > ARENA.w - 60);
  tickPod(w, 0.25);
  assert.equal(pod.state, "landed");
  assert.deepEqual(podPos(pod), { x: ARENA.w - 60, y: 500 });
});

test("life does not tick while breaching or flying", () => {
  const w = make();
  w.player.x = 10; w.player.y = 10;
  const pod = landPod(w, { tier: 1, at: 0, candidates: Array(6).fill({ x: ARENA.w - 60, y: 500 }) }, []);
  tickPod(w, BREACH_WARN);
  assert.equal(pod.life, POD.life);
  tickPod(w, 0.4);
  assert.equal(pod.life, POD.life);
  tickPod(w, 0.1);
  tickPod(w, 1);
  assert.ok(Math.abs(pod.life - (POD.life - 1)) < 1e-9);
});

test("from-side is never the bottom edge", () => {
  const w = make();
  w.player.x = 10; w.player.y = 10;
  for (const k of keys(30)) for (const spec of podSchedule(k).flat()) {
    for (const c of spec.candidates) {
      const pod = landPod(w, { ...spec, candidates: Array(6).fill(c) }, []);
      assert.ok(["top", "left", "right"].includes(pod.side));
      assert.ok(pod.from.y < ARENA.h);
      assert.deepEqual(pod, landPod(w, { ...spec, candidates: Array(6).fill(c) }, []), "deterministic");
    }
  }
  assert.equal(landPod(w, { tier: 1, at: 0, candidates: Array(6).fill({ x: 180, y: 620 }) }, []).side, "left");
  assert.equal(landPod(w, { tier: 1, at: 0, candidates: Array(6).fill({ x: 30, y: 600 }) }, []).side, "left", "no bottom band any more");
  assert.equal(landPod(w, { tier: 1, at: 0, candidates: Array(6).fill({ x: 30, y: 400 }) }, []).side, "left");
  assert.equal(landPod(w, { tier: 1, at: 0, candidates: Array(6).fill({ x: 100, y: 40 }) }, []).side, "top");
});

test("a tier ending mid-flight clears the pod", () => {
  const w = make();
  landPod(w, { tier: 1, at: 0, candidates: Array(6).fill({ x: 200, y: 300 }) }, []);
  tickPod(w, 0.2);
  startTier(w, 2); skipCue(w);
  assert.equal(w.pod, null);
});

// A world standing in a landed pod (flight finished), player on it.
const landedOnPlayer = (w) => {
  w.player.x = 200; w.player.y = 300;
  landPod(w, { tier: 1, index: 0, at: 0, candidates: Array(6).fill({ x: 200, y: 300 }) }, podOffers(w.day, w.picks, 1, 0, w.owned));
  land(w);
};

test("walking into a landed pod banks it and the fight goes on (V6); on the boss floor, in endless and in the tank it pauses in pick state", () => {
  const w = make();
  w.bonusMaxHp = 1e9; w.player.hp = w.player.maxHp;
  landedOnPlayer(w);
  const offers = [...w.pod.offers];
  update(w, DT, idle);
  assert.equal(w.state, "fight");
  assert.equal(w.pendingPick, null);
  assert.deepEqual(w.banked, [{ source: "pod", offers }]);
  assert.equal(w.pod, null);
  const t = w.t;
  update(w, DT, idle);
  assert.ok(w.t > t, "the clock runs on");
  for (const flag of ["endless", "intro", "boss floor"]) {
    const v = make();
    v.bonusMaxHp = 1e9; v.player.hp = v.player.maxHp;
    if (flag === "boss floor") v.tier = FINAL_TIER; else v[flag] = true;
    landedOnPlayer(v);
    const o = [...v.pod.offers];
    update(v, DT, idle);
    assert.equal(v.state, "pick", flag);
    assert.deepEqual(v.pendingPick, { source: "pod", offers: o });
    assert.deepEqual(v.banked, []);
    const t2 = v.t, tierT = v.tierT;
    update(v, DT, idle); update(v, DT, idle);
    assert.equal(v.t, t2);
    assert.equal(v.tierT, tierT);
  }
});

test("a landed pod the player is not in does not pause", () => {
  const w = make();
  landedOnPlayer(w);
  w.player.x = 10; w.player.y = 10;
  update(w, DT, idle);
  assert.equal(w.state, "fight");
  assert.equal(w.pendingPick, null);
});

test("tier end on the same frame as entering a pod resolves the tier end, no pick", () => {
  const w = make();
  w.bonusMaxHp = 1e9; w.player.hp = w.player.maxHp;
  w.plan.spawnRate = () => 0;
  landedOnPlayer(w);
  w.tierT = TIER_SECONDS - DT / 2;
  update(w, DT, idle);
  assert.equal(w.cue.kind, "clear");
  assert.equal(w.pendingPick, null);
});

test("pod offers depend on picks so far", () => {
  const w = make();
  const day = w.day, none = podOffers(day, [], 2, 0, new Map());
  assert.deepEqual(none, podOffers(day, [], 2, 0, new Map()));
  const differs = AUGMENTS.slice(0, 12).map((a) => a.id).some((id) => podOffers(day, [id], 2, 0, new Map([[id, 1]])).join() !== none.join());
  assert.ok(differs);
  assert.notDeepEqual(podOffers(day, [], 2, 0, new Map()), podOffers(day, [], 2, 1, new Map()));
});

test("a landed pod stays long enough to reach (playtest: half were missed)", () => {
  assert.ok(POD.life >= 8);
});

test("the landing throws nearby enemies clear and stuns them, without hurting them or moving bosses", () => {
  const w = make();
  w.player.x = 10; w.player.y = 10;
  const pod = landPod(w, { tier: 1, at: 0, candidates: Array(6).fill({ x: 200, y: 400 }) }, []);
  w.enemies.length = 0;
  const near = spawnEnemy(w, "swarmer", 1, 1), edge = spawnEnemy(w, "swarmer", 1, 1), far = spawnEnemy(w, "swarmer", 1, 1);
  Object.assign(near, { x: 210, y: 400 }); Object.assign(edge, { x: 200, y: 400 + SCATTER.radius - 1 }); Object.assign(far, { x: 200, y: 400 + SCATTER.radius + 5 });
  const hp = near.hp;
  land(w);
  assert.equal(pod.state, "landed");
  assert.deepEqual(w.events.pod.at(-1), { kind: "land", x: 200, y: 400 });
  assert.ok(Math.abs(near.x - (210 + SCATTER.push * (1 - 0.5 * 10 / SCATTER.radius))) < 1e-9, "full push near the centre");
  assert.ok(edge.y - (400 + SCATTER.radius - 1) > SCATTER.push * 0.5 - 0.1, "about half the push at the edge");
  assert.equal(far.y, 400 + SCATTER.radius + 5, "outside the radius stays put");
  assert.equal(near.stunT, SCATTER.stun);
  assert.equal(near.hp, hp, "a shove, not a hit");
});

// 2026-11-22 board audit (docs/2026-11-22-endless-outlier-audit.md): every endless depth has a pod until ENDLESS_POD_SPARSE_FROM, then even depths only.
test("endless pods thin out to every other depth from ENDLESS_POD_SPARSE_FROM", () => {
  for (let t = 7; t < ENDLESS_POD_SPARSE_FROM; t++) assert.ok(endlessPodDue(t), `depth ${t}`);
  for (let t = ENDLESS_POD_SPARSE_FROM; t < ENDLESS_POD_SPARSE_FROM + 20; t++) assert.equal(endlessPodDue(t), t % 2 === 0, `depth ${t}`);
});
