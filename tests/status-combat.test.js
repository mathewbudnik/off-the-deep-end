// Rupture and toxin in combat (design 2026-11-02 §3 V2): the five status items.
import test from "node:test";
import assert from "node:assert/strict";
import { resolveHit, onKill, tickEffects, applyDamage } from "../src/combat.js";
import { buildStats, getAugment } from "../src/augments.js";
import { createBoss } from "../src/bosses.js";
import { STATUS, BASE_THRESHOLD } from "../src/status.js";
import { AUGMENT_ELEMENT_MAP } from "../src/elements.js";

const NEVER = () => 0.99;
const enemy = (id, x, y, extra = {}) => ({ id, type: "lunger", x, y, hp: 1000, maxHp: 1000, radius: 8, xp: 1, status: {}, ...extra });
function makeWorld({ owned = [], enemies = [] } = {}) {
  const map = new Map(owned.map((o) => (Array.isArray(o) ? o : [o, 1])));
  return {
    t: 0, lastKillHealT: -Infinity, rng: NEVER,
    player: { x: 0, y: 0, hp: 50, maxHp: 100, xp: 0, level: 1 },
    owned: map, stats: buildStats(map, 1), enemies, effects: [], helpers: [],
    events: { firstReaction: null, seen: new Set(), damage: [], kills: [] }, kills: 0,
  };
}
const atk = (w) => ({ stats: w.stats, owned: w.owned, rng: w.rng });
const hitsToFill = (id, need = BASE_THRESHOLD * STATUS.gruntFirst) => Math.ceil(need / getAugment(id).hooks[0].amount);

test("Rusty Hook: hits build rupture; the hit that fills it takes 35% of max health on top", () => { // under the rupture cap (status.js RUPTURE_DMG_CAP)
  const e = enemy(1, 20, 0, { hp: 400, maxHp: 400 }), w = makeWorld({ owned: ["rusty-hook"], enemies: [e] });
  const n = hitsToFill("rusty-hook");
  for (let i = 0; i < n - 1; i++) resolveHit(atk(w), e, 10, w);
  assert.equal(e.hp, 400 - 10 * (n - 1), "no rupture before the meter fills");
  resolveHit(atk(w), e, 10, w);
  assert.equal(e.hp, 400 - 10 * n - STATUS.rupture.pct * 400);
});

test("rupture on a boss takes 5% of the current layer, through the layer matchup", () => {
  const boss = createBoss("sentinel", 1, 1);
  const e = { id: 9, type: "boss", x: 20, y: 0, radius: 34, xp: 1, status: {}, boss, hp: boss.hp, maxHp: boss.maxHp };
  const w = makeWorld({ owned: ["rusty-hook"], enemies: [e] });
  const before = boss.hp, layerMax = boss.maxHp;
  w.events.layerBreak = [];
  const n = hitsToFill("rusty-hook", BASE_THRESHOLD * STATUS.bossResist);
  for (let i = 0; i < n; i++) resolveHit(atk(w), e, 1, w);
  const ruptureEv = w.events.damage.find((ev) => ev.source === "rupture");
  assert.ok(ruptureEv, "the rupture burst is its own damage event");
  assert.ok(Math.abs(ruptureEv.amount - STATUS.rupture.bossPct * layerMax * 0.5) < 1e-6, "kinetic rupture is resisted (x0.5) like any off-element hit");
  assert.ok(boss.hp < before);
});

test("Toxic Drool: a toxin trigger poisons for 6 s at 250% of the diver's damage per second", () => {
  const e = enemy(1, 20, 0), w = makeWorld({ owned: ["toxic-drool"], enemies: [e] });
  for (let i = 0; i < hitsToFill("toxic-drool"); i++) resolveHit(atk(w), e, 0, w);
  assert.ok(e.status.toxin, "poisoned");
  const hp = e.hp;
  for (let i = 0; i < 70; i++) tickEffects(w, 0.1);
  const dealt = hp - e.hp;
  const want = STATUS.toxin.dmgMult * w.stats.damage * STATUS.toxin.dur;
  assert.ok(Math.abs(dealt - want) <= 1, `toxin dealt ${dealt}, want ${want}`);
  assert.equal(e.status.toxin, undefined, "and wears off");
});

test("Plague Pustule: a kill passes its status meters to the nearest foe, even from a tick kill", () => {
  const dying = enemy(1, 0, 0, { hp: 1, meters: { rupture: { v: 80, need: 100 } } });
  const near = enemy(2, 30, 0), far = enemy(3, 300, 0);
  const w = makeWorld({ owned: ["plague-pustule"], enemies: [dying, near, far] });
  applyDamage(w, dying, 5, { source: "augment", tick: true });
  assert.ok(dying.dead);
  const share = getAugment("plague-pustule").hooks[0].share;
  assert.equal(near.meters.rupture.v, 80 * share);
  assert.equal(far.meters, undefined);
});

test("Popped Rivets: a rupture trigger builds rupture on foes nearby, and a sprayed trigger never sprays again", () => {
  const e = enemy(1, 20, 0), a = enemy(2, 40, 0, { meters: { rupture: { v: 99, need: 100 } } }), b = enemy(3, 60, 0);
  const w = makeWorld({ owned: ["rusty-hook", "popped-rivets"], enemies: [e, a, b] });
  for (let i = 0; i < hitsToFill("rusty-hook"); i++) resolveHit(atk(w), e, 1, w);
  assert.ok(a.hp < 1000, "the spray filled a's meter and bled it");
  assert.ok(!b.meters || b.meters.rupture.v === 0 || b.meters.rupture.v === getAugment("popped-rivets").hooks[0].amount,
    "b got one spray from e, never a second from a's sprayed trigger");
});

test("Meltdown Core: after any trigger the foe takes extra damage from everything for a while", () => {
  const e = enemy(1, 20, 0), w = makeWorld({ owned: ["toxic-drool", "meltdown-core"], enemies: [e] });
  for (let i = 0; i < hitsToFill("toxic-drool"); i++) resolveHit(atk(w), e, 0, w);
  const mult = 1 + getAugment("meltdown-core").hooks[0].mult;
  const hp = e.hp;
  applyDamage(w, e, 100, { source: "hit" });
  assert.equal(hp - e.hp, 100 * mult);
  const dur = getAugment("meltdown-core").hooks[0].dur;
  w.t += dur + 0.1; tickEffects(w, dur + 0.1);
  const hp2 = e.hp;
  applyDamage(w, e, 100, { source: "hit" });
  assert.ok(hp2 - e.hp < 100 * mult, "the exposure wore off");
});

test("a toxin trigger puffs toxin buildup onto foes close by; a puffed trigger never puffs again", () => {
  const e = enemy(1, 20, 0), a = enemy(2, 20 + STATUS.toxin.puff.radius - 5, 0, { meters: { toxin: { v: 100 - STATUS.toxin.puff.amount, need: 100 } } });
  const b = enemy(3, a.x + STATUS.toxin.puff.radius - 5, 0);
  const w = makeWorld({ owned: ["toxic-drool"], enemies: [e, a, b] });
  for (let i = 0; i < hitsToFill("toxic-drool"); i++) resolveHit(atk(w), e, 0, w);
  assert.ok(e.status.toxin && a.status.toxin, "the puff tipped a's meter over");
  assert.equal(b.meters?.toxin?.v ?? 0, 0, "b is out of e's puff, and a's puffed trigger does not puff on");
});

test("a kill by a status (poison tick or rupture burst) fuels on-kill items like a dart kill; other tick kills stay at CHAIN_PROC", () => {
  const blastsFrom = (setup) => {
    const e = enemy(1, 20, 0, { hp: 3, maxHp: 1000 }), near = enemy(2, 30, 0);
    const w = makeWorld({ owned: ["pocket-boom"], enemies: [e, near] });
    w.events.blasts = [];
    setup(w, e);
    return w.events.blasts.length;
  };
  assert.equal(blastsFrom((w, e) => { e.status.toxin = { dps: 10, life: 6, acc: 0 }; tickEffects(w, 1); }), 1, "a poison tick kill pops Pocket Boom");
  assert.equal(blastsFrom((w, e) => applyDamage(w, e, 5, { source: "rupture" })), 1, "a rupture kill pops it");
  assert.equal(blastsFrom((w, e) => applyDamage(w, e, 5, { source: "augment", tick: true })), 0, "a burn-zone tick kill still rolls CHAIN_PROC (NEVER here)");
});

test("rupture items are Kinetic; toxin items are Radiation (strong against Plating)", () => {
  for (const id of ["rusty-hook", "popped-rivets"]) assert.equal(AUGMENT_ELEMENT_MAP[id], "kinetic", id);
  for (const id of ["toxic-drool", "plague-pustule", "meltdown-core"]) assert.equal(AUGMENT_ELEMENT_MAP[id], "radiation", id);
});
