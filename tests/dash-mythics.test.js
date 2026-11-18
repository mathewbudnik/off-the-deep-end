// Dash mythics (docs/2026-11-07-mythic-abilities-design.md, round 3): Bloodrush (dash kills refresh the dash) and Rewind Rift (Tracer's Recall).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, refreshStats, update, RECALL_TIME, aimsAtRift } from "../src/world.js";
import { getAugment, hookAt } from "../src/augments.js";
import { onDashThrough, RUSH_RAMP } from "../src/combat.js";
import { createBoss, bossForDay } from "../src/bosses.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };
const quiet = (owned) => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, owned, rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.shots = [];
  refreshStats(w); w.player.hp = w.player.maxHp; w.bonusMaxHp = 0;
  return w;
};
// A dash aimed back at the rift origin (only that dash rewinds, dash synergy 2026-11-12).
const home = (w, to) => { const dx = to.x - w.player.x, dy = to.y - w.player.y, d = Math.hypot(dx, dy) || 1; return { mx: dx / d, my: dy / d, dash: true }; };
const dash = (w, mx = 1, my = 0) => { update(w, DT, { mx, my, dash: true }); for (let i = 0; i < 20; i++) update(w, DT, { mx, my, dash: false }); };
const RUSH = getAugment("bloodrush").hooks[0];
const RIFT = getAugment("rewind-rift").hooks[0];
// A grunt just ahead of the diver, on the dash line: one dash cut kills it (3x damage), two darts don't.
const victim = (w, ahead = 40, side = 0) => Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + ahead, y: w.player.y + side, hp: 25, maxHp: 25, speedMult: 0 });

test("bloodrush: a dash kill refreshes the dash; a dash with no kill doesn't", () => {
  const w = quiet(new Map([["bloodrush", 1]]));
  victim(w);
  dash(w);
  assert.equal(w.dashT, 0, "refreshed");
  assert.equal(w.rushChain, 1);
  dash(w);
  assert.ok(w.dashT > 0, "no kill, no refresh");
});

test("bloodrush: at most `chain` refreshes in a row (6/9/12 by level), then the normal cooldown", () => {
  assert.deepEqual([1, 2, 3].map((l) => hookAt(RUSH, l).chain), [6, 9, 12]); // item pass I3 (was 5 at every level)
  const w = quiet(new Map([["bloodrush", 3]]));
  const chain = hookAt(RUSH, 3).chain;
  for (let i = 0; i < chain + 1; i++) { victim(w); dash(w); }
  assert.equal(w.rushChain, chain);
  assert.ok(w.dashT > 0, "the chain ran out");
});

test("bloodrush: cutting a boss refreshes the dash once per chain (item pass I3: it used to end the chain)", () => {
  const w = quiet(new Map([["bloodrush", 3]]));
  victim(w); dash(w);
  assert.equal(w.rushChain, 1);
  w.rushChain = 1;
  const boss = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + 40, y: w.player.y, hp: 1e9, maxHp: 1e9, speedMult: 0 });
  boss.boss = createBoss(bossForDay("2026-10-24"), 1);
  w.rushReady = false;
  onDashThrough(w, boss);
  assert.ok(w.rushReady && w.rushChain === 2, "the first boss cut refreshes");
  w.rushReady = false;
  onDashThrough(w, boss);
  assert.ok(!w.rushReady && w.rushChain === 2, "only once per chain");
});

test("bloodrush: a dash aimed near a foe bends toward it", () => {
  const w = quiet(new Map([["bloodrush", 1]]));
  const e = victim(w, 60, 25); e.hp = e.maxHp = 1e6;
  update(w, DT, { mx: 1, my: 0, dash: true });
  const [fx, fy] = w.moveFacing, d = Math.hypot(60, 25);
  assert.ok(Math.abs(fx - 60 / d) < 1e-6 && Math.abs(fy - 25 / d) < 1e-6, `facing ${fx},${fy}`);
});

test("rift: the second dash rewinds along the swum path over RECALL_TIME, eased, and cuts what it passes", () => {
  const w = quiet(new Map([["rewind-rift", 1]]));
  const start = { x: w.player.x, y: w.player.y };
  dash(w, 1, 0);
  while (w.dashT > 0) update(w, DT, { mx: 0, my: 1, dash: false }); // swim down until the dash is back: the path turns a corner
  const corner = w.rift.path.find((q) => q.y > start.y + 5);
  assert.ok(corner, "the path is recorded");
  const mid = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: start.x + 40, y: start.y, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  const from = { x: w.player.x, y: w.player.y };
  update(w, DT, home(w, start));
  assert.ok(w.recall, "recalling");
  const first = Math.hypot(w.player.x - from.x, w.player.y - from.y);
  assert.ok(first < 8, `eased start, not a snap (moved ${first})`);
  for (let t = DT; t < RECALL_TIME + 2 * DT; t += DT) update(w, DT, idle);
  assert.equal(w.recall, null);
  assert.ok(Math.hypot(w.player.x - start.x, w.player.y - start.y) < 1, `back at the rift: ${w.player.x},${w.player.y} vs ${start.x},${start.y}`);
  assert.ok(mid.hp < 1e6 - w.stats.damage * RIFT.dmgMult * 0.9, "the rewind cut the foe on its path");
});

test("rift: an expired rift is gone, and the next dash is a plain dash that opens a new one", () => {
  const w = quiet(new Map([["rewind-rift", 1]]));
  dash(w, 1, 0);
  for (let t = 0; t < RIFT.window + 0.1; t += DT) update(w, DT, idle);
  assert.equal(w.rift, null);
  dash(w, 1, 0);
  assert.equal(w.recall ?? null, null);
  assert.ok(w.rift, "a new rift");
});

test("rift compounds with trail: rewinding through foes burns them and deposits trail zones", () => {
  const w = quiet(new Map([["rewind-rift", 1], ["skid-marks", 1]]));
  const start = { x: w.player.x, y: w.player.y };
  dash(w, 1, 0);
  while (w.dashT > 0) update(w, DT, { mx: 0, my: 1, dash: false });
  const mid = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: start.x + 40, y: start.y, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  update(w, DT, home(w, start));
  assert.ok(w.recall, "recalling");
  for (let t = DT; t < RECALL_TIME + 2 * DT; t += DT) update(w, DT, idle);
  assert.ok(mid.status?.burn, "foe was burned by the rewind trail compound");
  const trailZones = w.effects.filter((e) => e.isTrail);
  assert.ok(trailZones.length > 0, "trail zones deposited during recall");
});

test("rift compounds with bloodrush: a rewind cut kill refreshes bloodrush chain", () => {
  const w = quiet(new Map([["rewind-rift", 1], ["bloodrush", 1]]));
  const start = { x: w.player.x, y: w.player.y };
  dash(w, 1, 0);
  while (w.dashT > 0) update(w, DT, { mx: 0, my: 1, dash: false });
  // Place a killable grunt along the rewind path
  const victimFoe = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: start.x + 40, y: start.y, hp: 40, maxHp: 40, speedMult: 0 });
  update(w, DT, home(w, start));
  for (let t = DT; t < RECALL_TIME + 2 * DT; t += DT) update(w, DT, idle);
  assert.ok(victimFoe.dead, "victim died from rewind cut");
  assert.ok(w.rushReady, "bloodrush was refreshed by the rewind cut kill");
  assert.equal(w.rushChain, 1, "rushChain incremented");
});

test("bloodrush: each link already in the chain cuts RUSH_RAMP harder", () => {
  const cut = (chain) => {
    const w = quiet(new Map([["bloodrush", 1]]));
    Object.assign(w, { rushing: chain > 0, rushChain: chain });
    const e = victim(w); e.hp = e.maxHp = 1e6;
    onDashThrough(w, e);
    return 1e6 - e.hp;
  };
  assert.ok(Math.abs(cut(2) / cut(0) - (1 + 2 * RUSH_RAMP)) < 1e-9);
});

test("bloodrush: each cut tells the sound which link of the chain it is (0 outside a rush)", () => {
  const link = (rushing, chain) => {
    const w = quiet(new Map([["bloodrush", 1]]));
    Object.assign(w, { rushing, rushChain: chain });
    const e = victim(w); e.hp = e.maxHp = 1e6;
    onDashThrough(w, e);
    return w.events.mythic.find((m) => m.sheet === "fx/rush_cut").link;
  };
  assert.equal(link(false, 3), 0);
  assert.equal(link(true, 0), 0);
  assert.equal(link(true, 3), 3);
});

// Dash synergy (Mathew 2026-11-12): every dash card rides the same dash; Rewind Rift no longer takes over the next one.
test("rift: only a dash aimed back toward the rift rewinds; any other dash is a normal dash and keeps the rift open", () => {
  const w = quiet(new Map([["rewind-rift", 1]]));
  const start = { x: w.player.x, y: w.player.y };
  dash(w, 1, 0);
  const rift = w.rift;
  while (w.dashT > 0) update(w, DT, { mx: 0, my: 1, dash: false });
  dash(w, 0, 1); // away from the rift
  assert.equal(w.recall ?? null, null, "no rewind");
  assert.equal(w.rift, rift, "the same rift, still open");
  while (w.dashT > 0) update(w, DT, idle);
  update(w, DT, home(w, start));
  assert.ok(w.recall, "dashing home rewinds");
  assert.ok(aimsAtRift({ x: 0, y: 0 }, { x: 5, y: 0 }, [0, 1]), "beside the rift, any dash rewinds");
});

test("rift + bloodrush: the chain dashes forward, then a dash home rewinds and cuts RUSH_RAMP harder per link", () => {
  const w = quiet(new Map([["rewind-rift", 1], ["bloodrush", 3]]));
  const start = { x: w.player.x, y: w.player.y };
  for (let i = 0; i < 3; i++) { victim(w); dash(w); assert.equal(w.recall ?? null, null, `link ${i} dashed forward, not back`); }
  assert.equal(w.rushChain, 3);
  assert.equal(w.rift.links, 3, "links cut while the rift was open");
  const e = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: (w.player.x + start.x) / 2, y: start.y, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  update(w, DT, home(w, start));
  assert.ok(w.recall && w.rushing, "a rushed rewind");
  assert.ok(w.iframes >= RECALL_TIME, `the whole rewind is safe: ${w.iframes}`);
  const hits = [];
  for (let t = 0; t < RECALL_TIME + 0.1; t += DT) { update(w, DT, idle); hits.push(...w.events.damage.filter((d) => d.targetId === e.id)); }
  const cut = w.stats.damage * RIFT.dmgMult * (1 + RUSH_RAMP * 3); // the rush cut lands on the same pass too: both cards ride the rewind
  assert.ok(hits.some((d) => Math.abs(d.amount - cut) < 1), `rewind cut ${cut} in ${hits.map((d) => d.amount)}`);
});

test("shadow legion: a dash's clones replace the last ones, never more than three at once", () => {
  const w = quiet(new Map([["shadow-legion", 1], ["bloodrush", 3]]));
  for (let i = 0; i < 5; i++) { victim(w); dash(w); }
  assert.ok(w.rushChain >= 4, "a long chain");
  assert.equal(w.effects.filter((e) => e.kind === "clone").length, getAugment("shadow-legion").hooks[0].n);
});
