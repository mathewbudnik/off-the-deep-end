import test from "node:test";
import assert from "node:assert/strict";
import { resolveHit, onKill, onDash, onDashEnd, tickEffects, applyDamage, healGap } from "../src/combat.js";
import { buildStats } from "../src/augments.js";
import { createBoss } from "../src/bosses.js";

const ALWAYS = () => 0; // every proc/crit roll succeeds
const NEVER = () => 0.99; // every chance roll fails

function enemy(id, x, y, extra = {}) {
  return { id, type: "swarmer", x, y, hp: 100, maxHp: 100, radius: 8, xp: 1, status: {}, ...extra };
}

// Stub world with plain data, matching the T6 world contract.
function makeWorld({ owned = [], enemies = [], rng = NEVER, stats = {} } = {}) {
  const map = new Map(owned.map((o) => (Array.isArray(o) ? o : [o, 1])));
  return {
    t: 0, lastKillHealT: -Infinity,
    rng,
    player: { x: 0, y: 0, hp: 50, maxHp: 100, xp: 0, level: 1 },
    owned: map,
    stats: { ...buildStats(map, 1), ...stats },
    enemies,
    effects: [],
    helpers: [],
    events: { firstReaction: null, seen: new Set(), damage: [] },
    kills: 0,
  };
}
const attackerOf = (w) => ({ stats: w.stats, owned: w.owned, rng: w.rng });

test("crit 0: hit deals exactly stats.damage, not a crit", () => {
  const t = enemy("a", 50, 0);
  const w = makeWorld({ enemies: [t], rng: ALWAYS, stats: { crit: 0 } });
  const [ev, ...rest] = resolveHit(attackerOf(w), t, w.stats.damage, w);
  assert.equal(rest.length, 0);
  assert.equal(ev.amount, w.stats.damage);
  assert.equal(ev.crit, false);
  assert.equal(ev.source, "hit");
  assert.equal(ev.targetId, "a");
  assert.equal(t.hp, 100 - w.stats.damage);
});

test("crit 1, critMult 2: hit deals double and is a crit", () => {
  const t = enemy("a", 50, 0);
  const w = makeWorld({ enemies: [t], stats: { crit: 1, critMult: 2 } });
  const [ev] = resolveHit(attackerOf(w), t, w.stats.damage, w);
  assert.equal(ev.amount, 2 * w.stats.damage);
  assert.equal(ev.crit, true);
});

test("onHit chain hits only nearby other enemies as augment events; hooks do not recurse", () => {
  const t = enemy("a", 50, 0), near = enemy("b", 90, 0), far = enemy("c", 900, 0);
  const w = makeWorld({ owned: ["daisy-zapper"], enemies: [t, near, far], stats: { crit: 0 } });
  const evs = resolveHit(attackerOf(w), t, 10, w);
  const aug = evs.filter((e) => e.source === "augment" && !e.mark); // e.mark: the nanite element's own arc (S6), not the hook
  assert.deepEqual(aug.map((e) => e.targetId), ["b"]);
  assert.equal(aug[0].amount, 6);
  assert.equal(evs.filter((e) => e.source === "hit").length, 1);
  assert.equal(far.hp, 100);
  assert.equal(w.events.damage.length, evs.length);
});

test("owning both reaction ids fires it; firstReaction set only the first time", () => {
  const mk = () => enemy("k", 50, 0, { hp: 1 });
  const w = makeWorld({ owned: ["boing-bullets", "pocket-boom"], rng: ALWAYS });
  const near = enemy("n", 80, 0);
  w.enemies.push(mk(), near);
  const k1 = w.enemies[0];
  const evs = resolveHit(attackerOf(w), k1, 10, w);
  const rx = evs.filter((e) => e.source === "reaction");
  assert.ok(rx.length > 0);
  assert.equal(rx[0].reactionId, "pinball-blast");
  assert.equal(rx[0].colour, "#ff7a45");
  assert.equal(w.events.firstReaction, "pinball-blast");
  w.events.firstReaction = null; // the game clears it after the banner
  const k2 = enemy("k2", 60, 0, { hp: 1 });
  w.enemies.push(k2);
  const evs2 = resolveHit(attackerOf(w), k2, 10, w);
  assert.ok(evs2.some((e) => e.source === "reaction"));
  assert.equal(w.events.firstReaction, null);
});

test("a reaction that fails its chance roll does not fire or set firstReaction", () => {
  const k = enemy("k", 50, 0, { hp: 1 });
  const w = makeWorld({ owned: ["boing-bullets", "pocket-boom"], enemies: [k, enemy("n", 80, 0)], rng: NEVER });
  const evs = resolveHit(attackerOf(w), k, 10, w);
  assert.equal(evs.filter((e) => e.source === "reaction").length, 0);
  assert.equal(w.events.firstReaction, null);
});

test("onKill explode damages nearby enemies, not far ones", () => {
  const dead = enemy("d", 100, 0, { hp: 0 });
  const near = enemy("n", 120, 0), far = enemy("f", 400, 0);
  const w = makeWorld({ owned: ["pocket-boom"], enemies: [dead, near, far] });
  onKill(w, dead);
  assert.equal(near.hp, 100 - 14); // 1.4 x 10 damage (tuning pass 2026-11-19; was 0.9)
  assert.equal(far.hp, 100);
});

test("burn ticks via tickEffects, then expires", () => {
  const t = enemy("a", 50, 0);
  const w = makeWorld({ owned: ["smoldering-spit"], enemies: [t], stats: { crit: 0 } });
  resolveHit(attackerOf(w), t, 10, w);
  assert.equal(t.hp, 90);
  assert.ok(t.status.burn);
  for (let i = 0; i < 10; i++) tickEffects(w, 0.1); // 1s at 5 dps (tuning pass 2026-11-19; was 3)
  assert.equal(t.hp, 85);
  for (let i = 0; i < 40; i++) tickEffects(w, 0.1);
  assert.equal(t.status.burn, undefined);
  assert.equal(t.hp, 75); // 3s total burn
});

test("burn stacking keeps the stronger dps and refreshes duration", () => {
  const t = enemy("a", 50, 0);
  const w = makeWorld({ owned: ["smoldering-spit", "pilot-light"], enemies: [t], stats: { crit: 0 } });
  resolveHit(attackerOf(w), t, 10, w);
  assert.equal(t.status.burn.dps, 8);
  assert.equal(t.status.burn.life, 4);
});

test("the dash-end slam hits enemies in radius", () => {
  const near = enemy("n", 50, 0), far = enemy("f", 300, 0);
  const w = makeWorld({ owned: ["quake-boots"], enemies: [near, far] });
  onDashEnd(w);
  assert.equal(near.hp, 100 - 35); // 3.5 x 10 (item pass I2; design 2026-11-02 V2b: 3, was 1.5)
  assert.equal(far.hp, 100);
});

test("onDash clones and trail create timed effects that expire", () => {
  const w = makeWorld({ owned: ["shadow-legion", "skid-marks"] });
  onDash(w);
  assert.equal(w.effects.filter((e) => e.kind === "clone").length, 5);
  assert.equal(w.effects.filter((e) => e.kind === "zone").length, 1);
  tickEffects(w, 10);
  assert.equal(w.effects.length, 0);
});

test("a kill awards xp exactly once", () => {
  const t = enemy("a", 50, 0, { hp: 5, xp: 5 });
  const w = makeWorld({ owned: ["fountain-fangs"], enemies: [t], stats: { crit: 0 } });
  resolveHit(attackerOf(w), t, 10, w);
  onKill(w, t); // second call must be a no-op
  assert.equal(w.player.xp, 5);
  assert.equal(w.kills, 1);
  assert.ok(t.dead);
});

test("onKill appends {t,id,near} to world.killLog", () => {
  const t = enemy("a", 30, 40, { hp: 1 });
  const w = makeWorld({ enemies: [t] });
  w.t = 7;
  w.killLog = [];
  onKill(w, t);
  onKill(w, t);
  assert.deepEqual(w.killLog, [{ t: 7, id: "a", near: 50 }]);
});

test("heal on kill restores 1 heart every N kills, capped at max hearts", () => {
  const w = makeWorld({ owned: [["fountain-fangs", 2]] }); // every 8 at L1; 8 / 2 = 4 at L2
  w.player.hp = 1; w.player.maxHp = 5;
  for (let i = 0; i < 3; i++) onKill(w, enemy("k" + i, 0, 0, { hp: 0 }));
  assert.equal(w.player.hp, 1);
  onKill(w, enemy("k3", 0, 0, { hp: 0 }));
  assert.equal(w.player.hp, 2);
  w.player.hp = 5;
  for (let i = 0; i < 5; i++) onKill(w, enemy("m" + i, 0, 0, { hp: 0 }));
  assert.equal(w.player.hp, 5);
});

// Playtest 2026-11-03: past level 1 the kill count dropped but the shared 8 s cooldown capped it, so upgrades did nothing.
// Playtest 2026-11-10: each level should cut the heal cooldown clearly, not by a square root. L3 4 s (was 3): 2026-11-22 board audit.
test("fountain-fangs heals at most once per 8s, 5s, 4s at levels 1-3", () => {
  assert.deepEqual([1, 2, 3].map(healGap), [8, 5, 4]);
});

test("a higher fountain-fangs level also heals again sooner", () => {
  const healsAfter = (lvl, gap) => {
    const w = makeWorld({ owned: [["fountain-fangs", lvl]] });
    w.player.hp = 1; w.player.maxHp = 5;
    for (let i = 0; i < 8; i++) onKill(w, enemy("a" + i, 0, 0, { hp: 0 }));
    w.t += gap;
    for (let i = 0; i < 8; i++) onKill(w, enemy("b" + i, 0, 0, { hp: 0 }));
    return w.player.hp - 1;
  };
  const between = (healGap(1) + healGap(2)) / 2;
  assert.equal(healsAfter(1, between), 1, "level 1 is still on its cooldown");
  assert.equal(healsAfter(2, between), 2, "level 2's shorter cooldown has passed");
});

// ---- level scaling: every hook effect gets stronger with level (physical shots are in shots.test.js) ----
const totalDamage = (w) => w.events.damage.reduce((s, e) => s + e.amount, 0);
test("echo-of-violence: level 2 deals more total damage than level 1", () => {
  const run = (lvl) => {
    const t = enemy("a", 50, 0, { hp: 1e6 });
    const w = makeWorld({ owned: [["echo-of-violence", lvl]], enemies: [t], stats: { crit: 0 } });
    resolveHit(attackerOf(w), t, 10, w);
    return totalDamage(w);
  };
  assert.ok(run(2) > run(1));
});

test("gunbots and clones carry their card's level (their shots scale by it)", () => {
  const helper = (lvl) => { // Gunbot Brood hatches after a fixed number of kills; its dmg share grows by level
    const w = makeWorld({ owned: [["mini-me-maker", lvl]] });
    for (let i = 0; i < 10 && !w.helpers.length; i++) { const d = enemy("d" + i, 0, 0, { hp: 0 }); w.enemies.push(d); onKill(w, d); }
    return w.helpers[0];
  };
  const clone = (lvl) => { const w = makeWorld({ owned: [["shadow-legion", lvl]] }); onDash(w); return w.effects.find((e) => e.kind === "clone"); };
  assert.ok(helper(2).dmg > helper(1).dmg && helper(3).dmg > helper(2).dmg);
  assert.ok(clone(3).f > clone(2).f);
});

test("direct hit element cycles the build's non-kinetic elements by shotN (sorted)", () => {
  const t = enemy("a", 50, 0, { hp: 1e6 });
  const w = makeWorld({ owned: ["smoldering-spit", "frostbite-fang"], enemies: [t], stats: { crit: 0 } });
  const seen = [];
  for (let n = 0; n < 4; n++) { w.shotN = 99; seen.push(resolveHit({ ...attackerOf(w), shotN: n }, t, 10, w).find((e) => e.source === "hit").element); }
  assert.deepEqual(seen, ["cryo", "plasma", "cryo", "plasma"]);
});

test("kinetic-only build hits are kinetic", () => {
  const t = enemy("a", 50, 0, { hp: 1e6 });
  const w = makeWorld({ owned: ["rage-juice"], enemies: [t], stats: { crit: 0 } });
  w.shotN = 3;
  assert.equal(resolveHit(attackerOf(w), t, 10, w).find((e) => e.source === "hit").element, "kinetic");
});

test("burn ticks are plasma; augment hook damage uses its augment's element", () => {
  const t = enemy("a", 50, 0, { hp: 1e6, status: { burn: { dps: 10, life: 3, acc: 0 } } });
  const w = makeWorld({ enemies: [t] });
  tickEffects(w, 0.5);
  assert.equal(w.events.damage.at(-1).element, "plasma");
  const t2 = enemy("b", 50, 0, { hp: 1e6 }), near = enemy("c", 90, 0, { hp: 1e6 });
  const w2 = makeWorld({ owned: ["daisy-zapper"], enemies: [t2, near], stats: { crit: 0 } });
  const aug = resolveHit(attackerOf(w2), t2, 10, w2).find((e) => e.source === "augment");
  assert.equal(aug.element, "nanites");
});

test("applyDamage stamps hitT with world.t on a hit, but not on a status tick", () => {
  const e = enemy(1, 0, 0), w = makeWorld({ enemies: [e] });
  w.t = 3.5;
  applyDamage(w, e, 5, { source: "hit" });
  assert.equal(e.hitT, 3.5);
  w.t = 4;
  applyDamage(w, e, 1, { source: "augment", tick: true });
  assert.equal(e.hitT, 3.5);
});

// --- quick fixes: shared on-kill heal cooldown, reaction damage cap ---
const opera = () => makeWorld({ owned: ["fountain-fangs", "immortal-meat-pact"], rng: ALWAYS, enemies: [] });

test("lifeNova kills within 8 s heal at most 1 heart; a kill after 8 s heals again", () => {
  const w = opera();
  w.player.hp = 3; w.player.maxHp = 10;
  const kill = (t) => { w.t = t; const e = enemy("k" + t, 400, 400, { hp: 1 }); w.enemies.push(e); onKill(w, e); };
  for (const t of [0, 1, 2, 3, 4, 5, 6, 7]) kill(t);
  assert.equal(w.player.hp, 4, "one heart in the burst (fountain-fangs heal count not yet reached)");
  kill(8.5);
  assert.equal(w.player.hp, 5);
});

test("heal-on-kill augment keeps its count while the cooldown runs, then heals on the next kill", () => {
  const w = makeWorld({ owned: ["fountain-fangs"], rng: NEVER });
  w.player.hp = 3; w.player.maxHp = 10;
  w.lastKillHealT = 0;
  const kill = (t) => { w.t = t; const e = enemy("k" + t + "-" + w.enemies.length, 400, 400, { hp: 1 }); w.enemies.push(e); onKill(w, e); };
  for (let i = 0; i < 9; i++) kill(1 + i * 0.1); // count reaches 8 inside the cooldown
  assert.equal(w.player.hp, 3);
  kill(9);
  assert.equal(w.player.hp, 4);
});

test("a reaction hit deals at most 50% of a normal enemy's max hp; a second kills it", () => {
  const t = enemy("a", 50, 0);
  const w = makeWorld({ enemies: [t] });
  applyDamage(w, t, 9999, { source: "reaction", reactionId: "r", colour: "#fff" });
  assert.equal(t.hp, 50);
  applyDamage(w, t, 9999, { source: "reaction", reactionId: "r", colour: "#fff" });
  assert.ok(t.dead);
});

test("non-reaction damage is not capped", () => {
  const t = enemy("a", 50, 0);
  const w = makeWorld({ enemies: [t] });
  applyDamage(w, t, 80, { source: "hit" });
  assert.equal(t.hp, 20);
});

test("a heal at full hearts does not burn the kill-heal cooldown or the augment count", () => {
  const w = makeWorld({ owned: ["fountain-fangs"], rng: NEVER });
  w.player.hp = w.player.maxHp = 10;
  const kill = (t, id) => { w.t = t; const e = enemy(id, 400, 400, { hp: 1 }); w.enemies.push(e); onKill(w, e); };
  for (let i = 0; i < 8; i++) kill(1, "f" + i);
  assert.equal(w.lastKillHealT, -Infinity);
  w.player.hp = 5;
  kill(1.5, "g");
  assert.equal(w.player.hp, 6, "heals right away; the full-hp attempt cost nothing");
});

test("bosses are not capped by the 50% reaction cap", () => {
  const w = makeWorld({ rng: NEVER });
  const b = { id: "b", type: "boss", x: 50, y: 0, radius: 30, status: {}, boss: createBoss("sentinel", 1, 1000) };
  b.hp = b.boss.hp; b.maxHp = b.boss.maxHp; w.enemies.push(b);
  const ev = applyDamage(w, b, 9000, { source: "reaction", reactionId: "r", colour: "#fff" });
  assert.equal(ev.amount, 9000 * 0.5, "only the layer resist applies"); // 4500 > 50% of the 1000-hp-scaled boss, so no cap
});
