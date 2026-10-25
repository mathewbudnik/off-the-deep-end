import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update } from "../src/world.js";
import { AUGMENTS } from "../src/augments.js";
import { buildDay, podOffers } from "../src/daily.js";
import { shopPrice } from "../src/economy.js";
import { rngFor } from "../src/rng.js";
import { FINAL_TIER } from "../src/waves.js";
import { POD, buyFromPod, endlessPod, landPod, podSchedule, tickPod } from "../src/pods.js";

const DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };
const make = (key = "2026-10-24") => {
  const day = buildDay(key);
  return createWorld(day, new Map(), rngFor(day.seedKey, "run"));
};
const keys = (n) => Array.from({ length: n }, (_, i) => buildDay(new Date(2026, 0, 1 + i).toISOString().slice(0, 10)).seedKey);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// A world with an open pod on the player.
const opened = () => {
  const w = make();
  const spec = { tier: 1, at: 0, candidates: Array(6).fill({ x: 200, y: 300 }) };
  w.player.x = 200; w.player.y = 300;
  landPod(w, spec, podOffers(w.day.seedKey, 1));
  tickPod(w, POD.openAfter + DT);
  return w;
};

test("podSchedule is seeded, has 7 entries, some null, at within [4,18]", () => {
  assert.deepEqual(podSchedule("2026-10-24"), podSchedule("2026-10-24"));
  let nulls = 0, specs = 0;
  for (const k of keys(100)) {
    const s = podSchedule(k);
    assert.equal(s.length, FINAL_TIER - 1);
    for (const e of s) {
      if (!e) { nulls++; continue; }
      specs++;
      assert.ok(e.at >= 4 && e.at <= 18);
      assert.equal(e.candidates.length, 6);
      for (const c of e.candidates) assert.ok(c.x >= POD.radius && c.x <= 360 - POD.radius && c.y >= POD.radius && c.y <= 640 - POD.radius);
    }
  }
  assert.ok(nulls > 0 && specs > 0);
  const e = endlessPod("2026-10-24", 9);
  assert.deepEqual(e, endlessPod("2026-10-24", 9));
  assert.equal(e.tier, 9);
});

test("a landed pod is at least clearance from the player wherever the player stands", () => {
  for (const k of keys(30)) {
    const w = make(k);
    for (const spec of podSchedule(k)) {
      if (!spec) continue;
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

test("update lands the tier's pod at its time, and clearField removes it", () => {
  const key = keys(60).find((k) => podSchedule(k)[0]);
  const w = make(key);
  w.bonusMaxHp = 1e9;
  w.plan.spawnRate = () => 0;
  const at = w.pods[0].at;
  while (w.tierT < at - 0.05) update(w, DT, idle);
  assert.equal(w.pod, null);
  while (w.tierT < at + 0.05) update(w, DT, idle);
  assert.ok(w.pod);
  assert.equal(w.pod.offers.length, 3);
  w.pod = null;
  update(w, DT, idle);
  assert.equal(w.pod, null, "only one pod lands per tier");
});

test("podOffers are 3 distinct real augments and avoid the following shop's offers", () => {
  const real = new Set(AUGMENTS.map((a) => a.id));
  for (const k of keys(100)) {
    const day = buildDay(k);
    for (let t = 1; t < FINAL_TIER; t++) {
      const o = podOffers(day.seedKey, t, day.shops[t - 1]);
      assert.equal(new Set(o).size, 3);
      for (const id of o) { assert.ok(real.has(id)); assert.ok(!day.shops[t - 1].includes(id)); }
    }
    assert.equal(podOffers(day.seedKey, 12).length, 3);
  }
  assert.deepEqual(podOffers("x", 2), podOffers("x", 2));
});

test("the pod opens only after standing 0.4 s inside it", () => {
  const w = make();
  const spec = { tier: 1, at: 0, candidates: Array(6).fill({ x: 200, y: 300 }) };
  w.player.x = 10; w.player.y = 10;
  landPod(w, spec, podOffers(w.day.seedKey, 1));
  tickPod(w, 1);
  assert.equal(w.pod.open, false);
  w.player.x = 200; w.player.y = 300;
  tickPod(w, 0.3);
  assert.equal(w.pod.open, false);
  tickPod(w, 0.15);
  assert.equal(w.pod.open, true);
});

test("buyFromPod charges shopPrice at the current tier and consumes the pod; a second buy is refused", () => {
  const w = opened();
  const [a, b] = w.pod.offers;
  w.tier = 3;
  w.wallet.coins = shopPrice(a, 3) + shopPrice(b, 3);
  assert.equal(buyFromPod(w, a), true);
  assert.equal(w.wallet.coins, shopPrice(b, 3));
  assert.equal(w.owned.get(a), 1);
  assert.equal(w.pod, null);
  assert.equal(buyFromPod(w, b), false);
  assert.equal(w.wallet.coins, shopPrice(b, 3));
});

test("buying an unaffordable offer is refused and costs nothing", () => {
  const w = opened();
  const id = w.pod.offers[0];
  w.wallet.coins = shopPrice(id, w.tier) - 1;
  assert.equal(buyFromPod(w, id), false);
  assert.equal(w.wallet.coins, shopPrice(id, w.tier) - 1);
  assert.equal(w.owned.size, 0);
  assert.ok(w.pod && !w.pod.bought);
});

test("a closed pod cannot be bought from", () => {
  const w = make();
  w.player.x = 10; w.player.y = 10;
  landPod(w, { tier: 1, at: 0, candidates: Array(6).fill({ x: 300, y: 500 }) }, podOffers(w.day.seedKey, 1));
  w.wallet.coins = 1e6;
  assert.equal(buyFromPod(w, w.pod.offers[0]), false);
});

test("an unpicked pod despawns after 10 s", () => {
  const w = opened();
  w.player.x = 10; w.player.y = 10;
  for (let t = 0; t < 9.4; t += DT) tickPod(w, DT);
  assert.ok(w.pod);
  tickPod(w, 0.2);
  assert.equal(w.pod, null);
});

test("no pod survives the tier end", () => {
  const w = opened();
  startTier(w, 2);
  assert.equal(w.pod, null);
});

test("a pod avoids the zone of this tier's challenge even before it starts", () => {
  const w = make();
  w.challenge = null;
  w.challenges = [{ tier: 1, type: "holdZone", at: 20, zone: { x: 180, y: 320, r: 60 } }];
  w.player.x = 10; w.player.y = 10;
  const pod = landPod(w, { tier: 1, at: 5, candidates: [{ x: 200, y: 330 }, { x: 300, y: 600 }, { x: 60, y: 60 }, { x: 50, y: 50 }, { x: 70, y: 70 }, { x: 40, y: 40 }] }, []);
  assert.ok(dist(pod, w.challenges[0].zone) >= 90);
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

test("leaving closes the pod, and a remote buy is refused", () => {
  const w = opened();
  const id = w.pod.offers[0];
  w.wallet.coins = 1e6;
  w.player.x = 10; w.player.y = 10;
  tickPod(w, DT);
  assert.equal(w.pod.open, false);
  assert.equal(buyFromPod(w, id), false);
  assert.equal(w.wallet.coins, 1e6);
  assert.equal(w.owned.size, 0);
});
