// The stat block on every card (Mathew 2026-11-02: show every number). Each line comes from the numbers combat uses,
// so a card can never promise what the game doesn't do. Real numbers only: no hints, no pick advice.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS, getAugment } from "../src/augments.js";
import { statLines } from "../src/ui/augment-copy.js";
import { CHAIN_RANGE, AOE_HOOK, CHAIN_PROC, BLACK_HOLE_CAP, KILL_HEAL_GAP, healGap } from "../src/combat.js";
import { STATUS, BASE_THRESHOLD } from "../src/status.js";

const text = (id) => statLines(id, 1).join(" | ");

test("every item with a trigger shows at least one stat line, and none gives pick advice", () => {
  for (const a of AUGMENTS) {
    const lines = statLines(a.id, 1);
    if (a.hooks) assert.ok(lines.length >= 1, `${a.id} has no stat lines`);
    for (const l of lines) {
      assert.equal(typeof l, "string");
      assert.doesNotMatch(l, /\b(best|synergy|combo|strongest|recommended|pair with)\b/i, `${a.id}: ${l}`);
      assert.ok(l.length <= 60, `${a.id}: "${l}" is too long for a card row`);
    }
  }
});

test("the numbers are the ones combat uses", () => {
  assert.match(text("daisy-zapper"), new RegExp(`Reach ${CHAIN_RANGE}\\b`));
  const boom = getAugment("pocket-boom").hooks[0];
  assert.match(text("pocket-boom"), new RegExp(`Radius ${Math.round(boom.radius * AOE_HOOK)}\\b`));
  assert.match(text("pocket-boom"), new RegExp(`${Math.round(CHAIN_PROC * 100)}%`), "says how often non-dart kills set it off");
  assert.match(text("smoldering-spit"), /Lasts 3s/);
  assert.match(text("black-hole-burps"), new RegExp(`At most ${BLACK_HOLE_CAP} at once`));
  assert.match(text("fountain-fangs"), new RegExp(`${KILL_HEAL_GAP}s`));
  assert.match(statLines("fountain-fangs", 2).join(" | "), new RegExp(`once per ${Math.round(healGap(2) * 10) / 10}s`), "the cooldown on the card is the level's own (playtest 2026-11-03)");
  assert.ok(healGap(2) < healGap(1) && healGap(3) < healGap(2));
  assert.match(text("rusty-hook"), new RegExp(`Meter ${BASE_THRESHOLD * STATUS.gruntFirst}, \\+${Math.round((STATUS.rise - 1) * 100)}% per trigger`));
  assert.match(text("rusty-hook"), new RegExp(`Boss meter ${BASE_THRESHOLD * STATUS.bossResist}`));
});

test("an element item states what its element does to boss layers, as a number", () => {
  assert.match(text("daisy-zapper"), /Barrier x1→x2 at 1→4 Nanites/);
  assert.match(text("daisy-zapper"), /Nanite hits arc 15% to a 2nd foe/);
  assert.match(text("toxic-drool"), /Plating x1→x2 at 1→4 Radiation/);
  assert.match(text("toxic-drool"), /Radiation hits add 4 toxin/);
  assert.doesNotMatch(text("rage-juice"), /layers/, "kinetic items have no layer line");
});

test("before the player has met a boss, the layer line is left out and the rest stays", () => {
  const lines = statLines("daisy-zapper", 1, { layers: false });
  const layerLine = (l) => /^Barrier x/.test(l); // the commitment-curve line names the layer it counters
  assert.ok(!lines.some(layerLine));
  assert.deepEqual(lines, statLines("daisy-zapper", 1).filter((l) => !layerLine(l)));
  assert.ok(lines.some((l) => /Nanite hits arc/.test(l)), "the element's own mark is always shown");
});
