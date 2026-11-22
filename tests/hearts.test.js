import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, healPlayer, refreshStats, resumeEndless, update, HURT_IFRAMES, BOSS_TOUCH_HEARTS } from "../src/world.js";
import { applyHeal } from "../src/challenges.js";
import { onKill } from "../src/combat.js";
import { AUGMENTS, MAX_HEARTS, buildStats, levelFactor } from "../src/augments.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };
// A quiet world: nothing spawns, no enemies, player at the arena centre with full hearts.
const quiet = (owned = new Map()) => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, owned, rngFor(day.seedKey, "run")));
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = []; w.shots = [];
  refreshStats(w); w.player.hp = w.player.maxHp;
  return w;
};
const onPlayer = (w, type, over = {}) => Object.assign(spawnEnemy(w, type, 1, 1), { x: w.player.x, y: w.player.y, ...over });
const step = (w, seconds) => { for (let i = 0; i < Math.round(seconds / DT); i++) { w.shots.length = 0; update(w, DT, idle); } };

test("hearts: a new world starts with 5 hearts", () => {
  const w = quiet();
  assert.equal(w.player.hp, 5);
  assert.equal(w.player.maxHp, 5);
});

// Damage tiers (design 2026-11-01 §12.1): heavy hits only for heavy tells. Grunts 1, elites and the boss's touch 2.
test("hearts: a grunt's touch costs 1 heart, an elite's or the boss's touch costs 2", () => {
  assert.equal(BOSS_TOUCH_HEARTS, 2);
  for (const [type, dmgMult, cost, over] of [["swarmer", 1, 1, {}], ["runner", 99, 1, {}], ["swarmer", 1, 2, { elite: true }], ["boss", 1, BOSS_TOUCH_HEARTS, {}]]) {
    const w = quiet();
    const e = onPlayer(w, type, over); e.dmgMult = dmgMult; e.dmg = 1e6;
    update(w, DT, idle);
    assert.equal(w.player.hp, 5 - cost, type);
    assert.equal(w.events.hurt.length, 1);
    assert.equal(w.events.hurt[0].hearts, cost);
    assert.equal(w.events.hurt[0].left, 5 - cost);
  }
});

test("hearts: an enemy shot costs 1 heart and a lunge 2, regardless of dmgMult", () => {
  const w = quiet();
  w.enemyShots.push({ x: w.player.x, y: w.player.y, vx: 0, vy: 0, life: 1, dmg: 1e6 });
  update(w, DT, idle);
  assert.equal(w.player.hp, 4);
  const l = quiet();
  const e = spawnEnemy(l, "lunger", 1, 50);
  e.x = l.player.x; e.y = l.player.y - 120; e.hp = e.maxHp = 1e9;
  for (let i = 0; i < 600 && !e.hitThisLunge; i++) { l.shots.length = 0; update(l, DT, idle); }
  assert.ok(e.hitThisLunge);
  assert.equal(l.player.hp, 3);
});

test("hearts: an eel's beam costs 2 hearts", () => {
  const w = quiet();
  const e = spawnEnemy(w, "eel", 1, 1);
  e.x = w.player.x; e.y = w.player.y - 120; e.hp = e.maxHp = 1e9;
  for (let i = 0; i < 600 && w.player.hp === 5; i++) { w.shots.length = 0; update(w, DT, idle); }
  assert.equal(w.player.hp, 3);
  assert.equal(w.events.hurt.at(-1).hearts, 2);
});

test("hearts: two hits on the same frame cost 1 heart", () => {
  const w = quiet();
  onPlayer(w, "swarmer");
  w.enemyShots.push({ x: w.player.x, y: w.player.y, vx: 0, vy: 0, life: 1, dmg: 1 });
  update(w, DT, idle);
  assert.equal(w.player.hp, 4);
  assert.equal(w.events.hurt.length, 1);
});

test("hearts: a hit pushes the diver away from the attacker", () => {
  const w = quiet();
  const x0 = w.player.x;
  onPlayer(w, "swarmer", { x: x0 - 3 });
  update(w, DT, idle);
  assert.ok(w.player.x - x0 > 10, `pushed ${w.player.x - x0}`);
});

test("hearts: invulnerability lasts HURT_IFRAMES", () => {
  assert.equal(HURT_IFRAMES, 1.0);
  const w = quiet();
  const touch = () => { for (const e of w.enemies) e.dead = true; w.enemies = [onPlayer(w, "swarmer")]; update(w, DT, idle); };
  touch();
  assert.equal(w.player.hp, 4);
  step(w, 0.9 - DT);
  touch();
  assert.equal(w.player.hp, 4, "still invulnerable at +0.9 s");
  step(w, 0.15 - DT);
  touch();
  assert.equal(w.player.hp, 3, "vulnerable again at +1.05 s");
});

test("hearts: dash invulnerability never shortens a hurt window", () => {
  const w = quiet();
  onPlayer(w, "swarmer");
  update(w, DT, idle);
  const left = w.iframes;
  update(w, DT, { mx: 1, my: 0, dash: true });
  assert.ok(w.iframes >= left - DT - 1e-9, `iframes ${w.iframes} vs ${left}`);
});

test("hearts: health augments add whole hearts and cap at 10", () => {
  const hp = (id, lvl = 1) => buildStats(new Map([[id, lvl]]), 1, {}).maxHp;
  assert.equal(hp("beefcake-gland"), 5, "Beefcake is a bubble now, not a heart (§12.4)");
  assert.equal(hp("immortal-meat-pact"), 8, "+3 hearts; its power is Fight For Your Life now (2026-11-07)");
  for (const lvl of [1, 2, 3]) for (const a of AUGMENTS) assert.ok(Number.isInteger(hp(a.id, lvl)), `${a.id} L${lvl}`);
  assert.ok(buildStats(new Map(AUGMENTS.map((a) => [a.id, 3])), 30, {}).maxHp <= MAX_HEARTS); // Meat Pact's +3 was the only way to the cap (now +1)
});

test("hearts: level-ups add no hearts", () => {
  assert.equal(buildStats(new Map(), 1, {}).maxHp, 5);
  assert.equal(buildStats(new Map(), 25, {}).maxHp, 5);
});

test("hearts: healPlayer never exceeds max and returns what it restored", () => {
  const w = quiet();
  w.player.hp = 3;
  assert.equal(healPlayer(w, 1), 1);
  assert.equal(w.player.hp, 4);
  assert.equal(healPlayer(w, 5), 1);
  assert.equal(w.player.hp, 5);
  assert.equal(healPlayer(w, 2), 0);
  assert.deepEqual(w.events.heal, [{ n: 1 }, { n: 1 }]);
});

test("hearts: heal-on-kill restores 1 heart every N kills", () => {
  for (const [id, every] of [["fountain-fangs", 8]]) {
    for (const lvl of [1, 2, 3]) {
      const w = quiet(new Map([[id, lvl]]));
      const n = Math.max(1, Math.round(every / levelFactor(lvl)));
      w.player.maxHp = MAX_HEARTS; w.player.hp = 1;
      const kill = (i) => onKill(w, { id: 100 + i, type: "swarmer", x: 0, y: 0, hp: 0, xp: 1, status: {} });
      for (let i = 0; i < n - 1; i++) kill(i);
      assert.equal(w.player.hp, 1, `${id} L${lvl} before kill ${n}`);
      kill(n);
      assert.equal(w.player.hp, 2, `${id} L${lvl} at kill ${n}`);
      assert.equal(w.healKills.get(id), 0);
    }
  }
});

test("hearts: an event heal restores 1 heart; the endless reward restores 2", () => {
  const w = quiet();
  w.player.hp = 1;
  applyHeal(w);
  assert.equal(w.player.hp, 2);
  resumeEndless(w, 2);
  assert.equal(w.player.hp, 4);
  resumeEndless(w, 2);
  assert.equal(w.player.hp, 5);
});

test("hearts: Desperado Dose is active at 3 hearts or fewer (half the max once that is more), Last Gasp Glory at 1, Glass Cannon Heart only when full", () => {
  const dmg = (id, hearts, maxHp = 5) => buildStats(new Map([[id, 1]]), 1, { hearts, maxHearts: maxHp, hpFrac: hearts / maxHp }).damage;
  assert.equal(dmg("desperado-dose", 5), 10, "full hearts: nothing");
  assert.ok(dmg("desperado-dose", 4) > 10, "one heart down: a little");
  assert.ok(dmg("desperado-dose", 3) > dmg("desperado-dose", 4) && dmg("desperado-dose", 1) > dmg("desperado-dose", 2), "more with every heart missing");
  assert.equal(dmg("desperado-dose", 8, 8), 10);
  assert.ok(Math.abs(dmg("desperado-dose", 1, 8) - dmg("desperado-dose", 1, 5)) < 1e-9, "the last heart is the full payoff at any max");
  assert.ok(dmg("last-gasp-glory", 1) > 10);
  assert.equal(dmg("last-gasp-glory", 2), 10);
  assert.ok(dmg("glass-cannon-heart", 5) > 10);
  assert.equal(dmg("glass-cannon-heart", 4), 10);
});

// Low-heart payoffs (Mathew, 2026-11-12): "borderline game-breaking", high risk high reward, past the hard bounds if need be.
// Slay the Spire's Red Skull (a big payoff at half HP), Isaac's Whore of Babylon (a burst on the last heart).
// Tuning pass 2026-11-19 (Mathew): Desperado grows with every missing heart, ((max - hearts) / (max - 1))^1.5 of +250% damage, +80% fire rate, +20% speed.
test("hearts: Desperado Dose grows with every missing heart, to +200% damage, +80% fire rate and +20% speed on the last", () => {
  const st = (hearts) => buildStats(new Map([["desperado-dose", 1]]), 1, { hearts, maxHearts: 5, hpFrac: hearts / 5 });
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} vs ${b}`);
  near(st(5).damage, 10);
  near(st(4).damage, 10 * (1 + 2 * 0.125)); // one heart down: 1/8 of the payoff
  near(st(1).damage, 30);
  near(st(1).fireRate, 3 * 1.8);
  near(st(1).speed, 140 * 1.2);
});

test("hearts: Last Gasp Glory gives +500% damage, +100% fire rate, +50% crit, +1 crit damage, +40% speed and -30% dash cooldown on the last heart", () => {
  const st = (hearts) => buildStats(new Map([["last-gasp-glory", 1]]), 1, { hearts, maxHearts: 5, hpFrac: hearts / 5 });
  assert.equal(st(1).damage, 60);
  assert.equal(st(1).fireRate, 6);
  assert.equal(st(1).crit, 0.55);
  assert.equal(st(1).critMult, 3);
  assert.equal(st(1).speed, 140 * 1.4);
  assert.equal(st(1).dashCd, 1.12);
  assert.equal(st(2).damage, 10);
});

test("hearts: dying at 0 hearts sets state dead", () => {
  const w = quiet();
  w.player.hp = 1;
  onPlayer(w, "swarmer");
  update(w, DT, idle);
  assert.equal(w.player.hp, 0);
  assert.equal(w.state, "dead");
});

// Beefcake Gland (design 2026-11-01 §12.4): a bubble absorbs one hit of any size, then regrows SHIELD_REGROW[level-1] s after it pops.
test("hearts: Beefcake's bubble absorbs one hit of any size, then the next hit lands", async () => {
  const { bubbleUp } = await import("../src/world.js");
  const w = quiet(new Map([["beefcake-gland", 1]]));
  assert.equal(w.player.maxHp, 5, "no extra heart any more");
  assert.equal(bubbleUp(w), true);
  onPlayer(w, "boss"); // a 2-heart touch
  update(w, DT, idle);
  assert.equal(w.player.hp, 5, "the bubble took it");
  assert.equal(bubbleUp(w), false);
  assert.ok(w.events.blasts.some((b) => b.kind === "bubble"), "it pops visibly");
  step(w, HURT_IFRAMES + 0.1);
  assert.equal(w.player.hp, 3, "the next touch lands in full");
});

test("hearts: the bubble regrows 8 / 6 / 4 s after it pops, by level", async () => {
  const { bubbleUp, SHIELD_REGROW } = await import("../src/world.js");
  assert.deepEqual(SHIELD_REGROW, [7, 5.5, 4.5]); // 2026-11-22 board audit (was 7 / 5 / 3.5)
  for (const lvl of [1, 2, 3]) {
    const w = quiet(new Map([["beefcake-gland", lvl]]));
    const e = onPlayer(w, "swarmer");
    update(w, DT, idle);
    w.enemies = [];
    assert.equal(bubbleUp(w), false);
    step(w, SHIELD_REGROW[lvl - 1] - 0.1);
    assert.equal(bubbleUp(w), false, `L${lvl} still down`);
    step(w, 0.2);
    assert.equal(bubbleUp(w), true, `L${lvl} regrown`);
  }
  assert.equal(bubbleUp(quiet()), false, "no bubble without the item");
});
