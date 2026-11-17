// Movement items (Mathew 2026-11-08: items change how you attack, not just add damage): Scald Aura, Slip Wake, Barnacle Orbit, Deadeye Stance.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, refreshStats, update } from "../src/world.js";
import { getAugment } from "../src/augments.js";
import { steadyShot } from "../src/combat.js";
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
const dummy = (w, dx, dy = 0) => Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x + dx, y: w.player.y + dy, hp: 1e6, maxHp: 1e6, speedMult: 0 });
const run = (w, s, input = idle) => { for (let i = 0; i < s / DT; i++) update(w, DT, input); };

test("scald aura hurts a foe inside its radius and not one outside", () => {
  const w = quiet(new Map([["scald-aura", 1]]));
  w.player.stillT = 0;
  const near = dummy(w, 30), far = dummy(w, 0, 120);
  w.fireT = -1e9; // no darts: only the aura
  run(w, 1);
  assert.ok(near.hp < 1e6, "inside the aura");
  assert.equal(far.hp, 1e6, "outside the aura");
  assert.equal(w.effects.filter((fx) => fx.kind === "aura").length, 1, "one aura, riding on the diver");
});

test("slip wake leaves stinging zones only while swimming", () => {
  const w = quiet(new Map([["slip-wake", 1]]));
  run(w, 0.5);
  assert.equal(w.effects.filter((fx) => fx.kind === "wake").length, 0, "standing still leaves no wake");
  run(w, 0.5, { mx: 1, my: 0, dash: false });
  assert.ok(w.effects.filter((fx) => fx.kind === "wake").length >= 2, "swimming leaves a wake");
});

test("slip wake builds rupture and toxin on foes in its trail until both trigger", () => {
  const w = quiet(new Map([["slip-wake", 1]]));
  const e = dummy(w, 8, 0); // foe right next to diver
  w.fireT = -1e9; // no dart shots
  run(w, 0.3, { mx: 1, my: 0, dash: false });
  assert.ok(e.meters?.rupture?.v > 0, "rupture builds up");
  assert.ok(e.meters?.toxin?.v > 0, "toxin builds up");
  run(w, 1.2, { mx: 0.05, my: 0, dash: false });
  assert.ok(w.events.damage.some((d) => d.targetId === e.id && d.source === "rupture"), "rupture bursts");
  assert.ok(e.status?.toxin, "toxin DoT applied");
});

test("barnacle orbit hits a foe on its ring, at most once per gap", () => {
  const O = getAugment("barnacle-orbit").hooks[0];
  const w = quiet(new Map([["barnacle-orbit", 1]]));
  const e = dummy(w, O.r);
  w.fireT = -1e9;
  run(w, 2);
  const hits = w.events.damage.filter((d) => d.targetId === e.id).length;
  assert.ok(hits >= 1, "the barnacles reach the ring");
  assert.ok(hits <= Math.ceil(2 / O.gap) + 1, `capped by the gap: ${hits}`);
  assert.equal(w.orbiters.length, O.n);
});

test("deadeye stance arms after holding still and breaks on moving", () => {
  const D = getAugment("deadeye-stance").hooks[0];
  const w = quiet(new Map([["deadeye-stance", 1]]));
  dummy(w, 0, -200);
  run(w, D.still + 0.1);
  assert.ok(steadyShot(w), "armed");
  run(w, 0.3);
  assert.ok(w.shots.some((s) => s.spec.heavy), "darts fired while still are heavy");
  update(w, DT, { mx: 1, my: 0, dash: false });
  assert.equal(steadyShot(w), null, "moving breaks the stance");
});

test("scald aura sets foes in its ring on fire, and they keep burning a moment after leaving it (2026-11-09)", () => {
  const S = getAugment("scald-aura").hooks[0];
  const w = quiet(new Map([["scald-aura", 1]]));
  const e = dummy(w, S.radius - 5);
  w.fireT = -1e9;
  run(w, 0.5);
  assert.ok(e.status?.burn?.dps > 0, "on fire: wears flames and floats a burn number");
  assert.ok(w.events.damage.some((d) => d.targetId === e.id && d.tick && d.element === "plasma"), "burn ticks");
  e.x = w.player.x + 400; // out of the ring
  run(w, S.linger * 0.5);
  assert.ok(e.status?.burn, "still burning just after leaving");
  run(w, S.linger);
  assert.equal(e.status?.burn, undefined, "the fire goes out");
});

test("barnacles build rupture on a foe they keep hitting, until it bursts (2026-11-09)", () => {
  const O = getAugment("barnacle-orbit").hooks[0];
  const w = quiet(new Map([["barnacle-orbit", 1]]));
  const e = dummy(w, O.r);
  w.fireT = -1e9;
  run(w, 0.4);
  assert.ok(e.meters?.rupture?.v > 0, "rupture builds");
  run(w, 4);
  assert.ok(w.events.damage.some((d) => d.targetId === e.id && d.source === "rupture"), "and bursts");
});
