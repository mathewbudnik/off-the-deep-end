import test from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS } from "../src/augments.js";
import { BASE_SHOT, SHOT_CAPS, composeShotSpec, splitShotSpec } from "../src/shots.js";
import { createWorld, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

const idle = { mx: 0, my: 0, dash: false };
const owned = (...entries) => new Map(entries.map((e) => Array.isArray(e) ? e : [e, 1]));
const enemy = (id, x, y) => ({ id, type: "swarmer", x, y, hp: 1e6, maxHp: 1e6, radius: 9, xp: 0, status: {}, dmg: 0, speedMult: 0 });

function projectileWorld(build, enemies) {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, build, rngFor(day.seedKey, "run")));
  w.enemies = enemies;
  w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0 };
  w.spawnAcc = 0; w.lungerAcc = 0; w.fireT = -1e9;
  w.player.x = 400; w.player.y = 700;
  w.bonusMaxHp = 1e6; w.player.hp = w.player.maxHp + w.bonusMaxHp;
  return w;
}

function launch(w, dt, spec = w.shotSpec) {
  w.shots.push({ x: 0, y: 100, vx: spec.speed, vy: 0, spec });
  update(w, dt, idle);
}

const finiteNumbers = (value) => {
  if (typeof value === "number") return Number.isFinite(value);
  if (value && typeof value === "object") return Object.values(value).every(finiteNumbers);
  return true;
};

test("the base weapon is a complete, deeply frozen straight-dart record", () => {
  assert.equal(BASE_SHOT.count, 1);
  assert.equal(BASE_SHOT.body, "dart");
  assert.equal(BASE_SHOT.path, "straight");
  assert.equal(BASE_SHOT.speed, 520);
  assert.equal(BASE_SHOT.range, Math.hypot(450, 800));
  assert.ok(Object.isFrozen(BASE_SHOT));
  assert.ok(Object.isFrozen(BASE_SHOT.proc));
  assert.ok(Object.isFrozen(BASE_SHOT.visual));
  assert.ok(finiteNumbers(BASE_SHOT));
});

test("physical behaviors stack additively and commutatively with deterministic sources", () => {
  const entries = [["skewer-storm", 1], ["boing-bullets", 1], ["ricochet-rapture", 1], ["prism-splitter", 1]];
  const a = composeShotSpec(owned(...entries));
  const b = composeShotSpec(owned(...entries.toReversed()));
  assert.deepEqual(a, b);
  assert.equal(a.pierce, 3);
  assert.equal(a.bounce, 4);
  assert.equal(a.split, 2);
  assert.deepEqual(a.sources.map((s) => s.id), [...a.sources.map((s) => s.id)].sort());
  assert.ok(Object.isFrozen(a));
  assert.ok(Object.isFrozen(a.sources));
});

test("R1 levels: boing-bullets adds a bounce per level at the same damage; the visual still intensifies", () => {
  for (const [id, k] of [["boing-bullets", "bounce"]]) {
    const [one, two, three] = [1, 2, 3].map((l) => composeShotSpec(owned([id, l])));
    assert.deepEqual([one[k], two[k], three[k]], [1, 3, 5]);
    assert.equal(two.secondaryDamageMult, one.secondaryDamageMult);
    assert.equal(three.secondaryDamageMult, one.secondaryDamageMult);
    assert.ok(two.visual.scale > one.visual.scale && three.visual.scale > two.visual.scale);
  }
});

test("retired prism-splitter keeps its factor levels (old runs still replay)", () => {
  const [one, two, three] = [1, 2, 3].map((l) => composeShotSpec(owned(["prism-splitter", l])));
  assert.equal(two.split, one.split);
  assert.equal(two.secondaryDamageMult / one.secondaryDamageMult, 2);
  assert.equal(three.secondaryDamageMult / one.secondaryDamageMult, 2.6);
  assert.equal(two.splitDamageMult, 0.8);
});

test("every existing augment pair at levels 1-3 composes finitely and deterministically", () => {
  for (let i = 0; i < AUGMENTS.length; i++) for (let j = i; j < AUGMENTS.length; j++) {
    for (const la of [1, 2, 3]) for (const lb of [1, 2, 3]) {
      if (i === j && la !== lb) continue; // one owned id has one level; reversed maps cannot represent both
      const a = AUGMENTS[i].id, b = AUGMENTS[j].id;
      const forward = composeShotSpec(owned([a, la], [b, lb]));
      const reverse = composeShotSpec(owned([b, lb], [a, la]));
      assert.deepEqual(forward, reverse, `${a} L${la} + ${b} L${lb}`);
      assert.ok(finiteNumbers(forward), `${a} + ${b} produced a non-finite value`);
      assert.ok(forward.pierce >= 0 && forward.pierce <= SHOT_CAPS.pierce);
      assert.ok(forward.bounce >= 0 && forward.bounce <= SHOT_CAPS.bounce);
      assert.ok(forward.split >= 0 && forward.split <= SHOT_CAPS.split);
      assert.ok(forward.proc.coefficient >= 0 && forward.proc.coefficient <= 1);
    }
  }
});

test("auto-fired shots carry the world's immutable composed record", () => {
  const w = projectileWorld(owned("skewer-storm"), [enemy(1, 400, 600)]);
  w.fireT = 1 / w.stats.fireRate;
  update(w, 0, idle);
  assert.equal(w.shots.length, 1);
  assert.equal(w.shots[0].spec, w.shotSpec);
  assert.ok(Object.isFrozen(w.shots[0].spec));
  assert.equal(w.shots[0].spec.pierce, 3);
});

test("pierce physically continues through distinct enemies in sweep order", () => {
  const w = projectileWorld(owned(["skewer-storm", 1]), [enemy(1, 100, 100), enemy(2, 170, 100), enemy(3, 250, 100), enemy(4, 330, 100), enemy(5, 410, 100)]);
  launch(w, 0.5);
  const hits = w.events.damage.filter((e) => ["hit", "augment"].includes(e.source) && !e.mark); // not the nanite arc (S6)
  assert.deepEqual(hits.map((e) => e.targetId), [1, 2, 3], "in sweep order, each once");
  assert.equal(hits[0].source, "hit");
  assert.equal(hits[1].source, "augment");
});

test("a piercing projectile cannot hit the same enemy twice", () => {
  const w = projectileWorld(owned("skewer-storm"), [enemy(1, 100, 100)]);
  launch(w, 0.1);
  launch(w, 0.1);
  assert.equal(w.events.damage.filter((e) => e.targetId === 1).length, 1);
});

test("bounce visibly redirects toward the nearest valid unhit enemy", () => {
  const w = projectileWorld(owned("boing-bullets"), [enemy(1, 100, 100), enemy(2, 110, 170), enemy(3, 400, 100)]);
  launch(w, 0.2);
  assert.deepEqual(w.events.damage.map((e) => e.targetId), [1]);
  assert.equal(w.shots.length, 1);
  assert.ok(w.shots[0].vx > 0 && w.shots[0].vy > 0);
  assert.ok(Math.abs(Math.hypot(w.shots[0].vx, w.shots[0].vy) - 520) < 1e-9);
  update(w, 0.2, idle);
  assert.deepEqual(w.events.damage.map((e) => e.targetId), [1, 2]);
});

test("split creates deferred real children with reduced, non-recursing proc metadata", () => {
  const w = projectileWorld(owned("prism-splitter"), [enemy(1, 100, 100), enemy(2, 110, 170), enemy(3, 170, 110)]);
  launch(w, 0.2);
  assert.deepEqual(w.events.damage.map((e) => e.targetId), [1]);
  assert.equal(w.shots.length, 2);
  for (const child of w.shots) {
    assert.equal(child.spec.body, "shard");
    assert.equal(child.spec.proc.coefficient, 0);
    assert.equal(child.spec.proc.generation, 1);
    assert.equal(child.spec.split, 0);
    assert.equal(child.bornAt, w.t);
    assert.ok(Object.isFrozen(child.spec));
  }
  update(w, 0.25, idle);
  assert.equal(w.events.damage.filter((e) => e.source === "augment").length, 2);
  assert.equal(w.events.damage.filter((e) => e.source === "hit").length, 1, "children do not run direct-hit hooks");
  assert.equal(w.shots.length, 0);
});

test("pierce plus split remains bounded and children never split again", () => {
  const w = projectileWorld(owned("prism-splitter"), [enemy(1, 100, 100), enemy(2, 180, 100), enemy(3, 110, 170), enemy(4, 180, 170)]);
  launch(w, 0.35, { ...w.shotSpec, pierce: 1 }); // a one-pierce dart: no live card pierces once since Needle Nose became a lance
  assert.ok(w.shots.length > 0 && w.shots.length <= 4);
  assert.ok(w.shots.every((s) => s.spec.proc.generation === 1 && s.spec.split === 0));
  for (let i = 0; i < 20; i++) update(w, 1 / 60, idle);
  assert.ok(w.shots.length <= 4);
  assert.ok(w.events.damage.length <= 6);
});

for (const id of ["boing-bullets"]) {
  test(`${id}: each level reaches one more foe in a line`, () => {
    const total = (level) => {
      const w = projectileWorld(owned([id, level]), [enemy(1, 100, 100), enemy(2, 160, 100), enemy(3, 220, 100), enemy(4, 280, 100), enemy(5, 340, 100), enemy(6, 400, 100)]);
      launch(w, 1);
      return w.events.damage.reduce((sum, e) => sum + e.amount, 0);
    };
    assert.ok(total(3) > total(2) && total(2) > total(1));
  });
}

test("identical physical projectile builds stay in lockstep", () => {
  const build = owned("skewer-storm", "boing-bullets", "prism-splitter");
  const make = () => projectileWorld(build, [enemy(1, 100, 100), enemy(2, 180, 100), enemy(3, 110, 170), enemy(4, 190, 170)]);
  const a = make(), b = make();
  launch(a, 0); launch(b, 0);
  for (let i = 0; i < 90; i++) { update(a, 1 / 60, idle); update(b, 1 / 60, idle); }
  assert.deepEqual(a.enemies.map((e) => [e.id, e.x, e.y, e.hp]), b.enemies.map((e) => [e.id, e.x, e.y, e.hp]));
  assert.deepEqual(a.shots.map((s) => [s.x, s.y, s.vx, s.vy, s.life]), b.shots.map((s) => [s.x, s.y, s.vx, s.vy, s.life]));
  assert.deepEqual(a.events.damage, b.events.damage);
});

test("splitShotSpec caps generation and strips every physical trigger", () => {
  const child = splitShotSpec(composeShotSpec(owned(["prism-splitter", 3], ["skewer-storm", 3], ["ricochet-rapture", 3])));
  assert.equal(child.proc.generation, SHOT_CAPS.generation);
  assert.equal(child.proc.coefficient, 0);
  assert.equal(child.pierce, 0);
  assert.equal(child.bounce, 0);
  assert.equal(child.split, 0);
  assert.equal(splitShotSpec(child).proc.generation, SHOT_CAPS.generation);
});

// Mathew 2026-11-03: "going through enemies takes priority, so those don't combine". A dart with both bounces first, then pierces.
test("pierce and bounce combine: the dart bounces to a nearby enemy first, then pierces on", () => {
  const w = projectileWorld(owned("skewer-storm", "boing-bullets"), [enemy(1, 100, 100), enemy(2, 110, 170), enemy(3, 400, 100)]);
  launch(w, 0.2);
  update(w, 0.2, idle);
  const ids = w.events.damage.filter((e) => ["hit", "augment"].includes(e.source)).map((e) => e.targetId);
  assert.deepEqual(ids.slice(0, 2), [1, 2], "the bounce fires even though the dart could pierce");
});
