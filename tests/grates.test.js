import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update, ARENA, FLOOR_CARD_SECONDS } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { GRATE } from "../src/grates.js";
import { FINAL_TIER } from "../src/waves.js";

const DT = 1 / 60, still = { mx: 0, my: 0, dash: false };

// Plays `seconds` of one floor (TIER_SECONDS is 25; the floor card holds the first FLOOR_CARD_SECONDS and a little more) with an invincible diver standing still; returns every grate event with the world time it
// fired. A still diver barely kills, so the field would sit at the cap and hold the grates back: `sweep` clears it every step instead.
function play(key, tier, seconds, { sweep = false, onStep } = {}) {
  const day = buildDay(key), w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  startTier(w, tier);
  const out = [];
  for (let i = 0; i < seconds / DT; i++) {
    w.player.hp = w.player.maxHp;
    update(w, DT, still);
    for (const e of w.events.grate) out.push({ ...e, t: w.t, tierT: w.tierT });
    w.events.grate.length = 0;
    if (sweep) w.enemies = w.enemies.filter((e) => e.type === "boss");
    onStep?.(w);
  }
  return { w, out };
}

test("a grate alerts, then bursts GRATE.alert seconds later, every GRATE.every seconds of the floor", () => {
  const { out } = play("2026-11-04", 2, 24, { sweep: true });
  assert.equal(out.length, 6, JSON.stringify(out)); // alerts at 6, 13 and 20 s of a 25 s floor
  assert.equal(out[0].kind, "alert");
  assert.ok(out[0].tierT >= GRATE.first && out[0].tierT < GRATE.first + 0.1, String(out[0].tierT));
  for (let i = 0; i + 1 < out.length; i += 2) {
    assert.equal(out[i].kind, "alert"); assert.equal(out[i + 1].kind, "burst");
    assert.deepEqual([out[i + 1].x, out[i + 1].y], [out[i].x, out[i].y]);
    assert.ok(Math.abs(out[i + 1].t - out[i].t - GRATE.alert) < 2 * DT);
  }
  const alerts = out.filter((e) => e.kind === "alert");
  for (let i = 1; i < alerts.length; i++) assert.ok(alerts[i].tierT - alerts[i - 1].tierT >= GRATE.every - DT);
});

test("grates open on a floor tile in view of the diver, never on top of it, inside the walls", () => {
  const { out } = play("2026-11-03", 3, 24, { sweep: true });
  const c = { x: ARENA.w / 2, y: ARENA.h / 2 }; // the diver never moves
  for (const g of out.filter((e) => e.kind === "alert")) {
    assert.equal((g.x - 8) % 16, 0); assert.equal((g.y - 8) % 16, 0);
    assert.ok(Math.abs(g.x - c.x) <= GRATE.reach.x + 8 && Math.abs(g.y - c.y) <= GRATE.reach.y + 8, JSON.stringify(g));
    assert.ok(Math.hypot(g.x - c.x, g.y - c.y) >= GRATE.near, JSON.stringify(g));
    assert.ok(g.x >= GRATE.edge && g.x <= ARENA.w - GRATE.edge && g.y >= GRATE.edge && g.y <= ARENA.h - GRATE.edge);
  }
});

test("the pack climbs out at the grate, stunned for a beat, and the hole stays", () => {
  let seen = null;
  const { w } = play("2026-11-04", 2, FLOOR_CARD_SECONDS + 1 + GRATE.first + GRATE.alert, { onStep: (w) => {
    const burst = w.holes.at(-1);
    if (burst && !seen) seen = w.enemies.filter((e) => Math.hypot(e.x - burst.x, e.y - burst.y) <= GRATE.spread + 12 && e.stunT > 0); // separation nudges them a little the same step
  } });
  assert.ok(seen, "a grate burst");
  assert.equal(seen.length, GRATE.pack);
  assert.equal(w.holes.length, 1);
});

test("no grates on the boss floor", () => {
  assert.deepEqual(play("2026-11-04", FINAL_TIER, 24, { sweep: true }).out, []);
});

test("grates are seeded: the same day opens the same grates at the same times", () => {
  const a = play("2026-11-05", 2, 24, { sweep: true }).out, b = play("2026-11-05", 2, 24, { sweep: true }).out;
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, play("2026-11-06", 2, 24, { sweep: true }).out);
});
