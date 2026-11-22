import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS } from "../src/augments.js";
import { REACTIONS } from "../src/reactions.js";
import { AUGMENT_COPY } from "../src/ui/augment-copy.js";

test("presentation copy covers exactly the existing augment ids", () => {
  assert.equal(AUGMENTS.length, 65); // + 11 defence and ally cards (ported 2026-11-19), + Healer Drone (2026-11-11), + Bubble Bladder (2026-11-12)
  assert.equal(Object.getPrototypeOf(AUGMENT_COPY), Object.prototype);
  assert.deepEqual(Object.keys(AUGMENT_COPY).sort(), AUGMENTS.map((a) => a.id).sort());
});

test("each entry contains only concise plain-text headline and flavor", () => {
  for (const [id, copy] of Object.entries(AUGMENT_COPY)) {
    assert.deepEqual(Object.keys(copy).sort(), ["flavor", "headline"], id);
    for (const [field, text] of Object.entries(copy)) {
      assert.equal(typeof text, "string", `${id}.${field}`);
      assert.equal(text, text.trim(), `${id}.${field}`);
      assert.match(text, /^[A-Za-z0-9][A-Za-z0-9 ,;:'%().-]*$/, `${id}.${field}`);
      assert.doesNotMatch(text, /\s{2,}|https?:|\b(?:combo|synergy|best|strongest|overpowered)\b/i, id);
      const words = text.split(/\s+/).length;
      assert.ok(words >= 3 && words <= (field === "headline" ? 5 : 12), `${id}.${field}: ${words} words`);
    }
    assert.match(copy.flavor, /^[^.?!]+\.$/, `${id}: one flavor sentence`);
  }
});

test("copy reveals neither hidden pair names nor other augment names", () => {
  const normalize = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  for (const a of AUGMENTS) {
    const copy = AUGMENT_COPY[a.id];
    const text = ` ${normalize(`${copy.headline} ${copy.flavor}`)} `;
    for (const r of REACTIONS) {
      assert.ok(!text.includes(` ${normalize(r.name)} `), `${a.id} reveals ${r.id}`);
      assert.ok(!text.includes(` ${normalize(r.id)} `), `${a.id} reveals ${r.id}`);
    }
    for (const b of AUGMENTS) {
      if (a.id !== b.id) assert.ok(!text.includes(` ${normalize(b.name)} `), `${a.id} mentions ${b.id}`);
    }
  }
});

test("conditional headlines retain their health conditions", () => {
  assert.match(AUGMENT_COPY["desperado-dose"].headline, /last hearts/i);
  assert.match(AUGMENT_COPY["glass-cannon-heart"].headline, /full hearts/i);
  assert.match(AUGMENT_COPY["last-gasp-glory"].headline, /last heart/i);
});

test("scaling headlines identify what is counted, including per-kill damage", () => {
  for (const [id, condition] of [
    ["bloodlust-meter", /damage per kill/i],
    ["veterans-itch", /damage per survived tier/i],
    ["level-up-lunacy", /damage per level/i],
    ["kill-spree-fever", /fire rate per kill/i],
  ]) assert.match(AUGMENT_COPY[id].headline, condition, id);
});

test("kill and dash headlines preserve their triggers", () => {
  for (const a of AUGMENTS) {
    if (a.kind === "onKill") assert.match(AUGMENT_COPY[a.id].headline, /\bkills?\b/i, a.id);
    if (a.kind === "onDash") assert.match(AUGMENT_COPY[a.id].headline, /\bdash(?:ing)?\b/i, a.id);
  }
  assert.match(AUGMENT_COPY["mini-me-maker"].headline, /\bgunbots?\b/i); // Gunbot Brood: a fixed kill count, no "may", no "helper" (playtest 2026-11-12)
  for (const id of ["fountain-fangs"]) {
    assert.match(AUGMENT_COPY[id].headline, /\bheal\b/i, id);
    assert.doesNotMatch(`${AUGMENT_COPY[id].headline} ${AUGMENT_COPY[id].flavor}`, /lifesteal|on hit/i, id);
  }
});

test("copy avoids mechanics absent from combat, including wall bounces and clone taunts", () => {
  for (const [id, copy] of Object.entries(AUGMENT_COPY)) {
    assert.doesNotMatch(`${copy.headline} ${copy.flavor}`, /\b(?:lifesteal|homing|invulnerab\w*|immortal\w*|taunt\w*|decoys?|walls?|unlimited|uncapped)\b/i, id);
  }
  assert.match(AUGMENT_COPY["immortal-meat-pact"].headline, /fight for your life/i, "a save card now (mythic abilities 2026-11-07)");
  assert.match(AUGMENT_COPY["beefcake-gland"].headline, /bubble.*hit/i, "Beefcake is a bubble now (design 2026-11-01 §12.4)");
  assert.match(AUGMENT_COPY["bubble-bladder"].headline, /extra dash/i); // dash split 2026-11-12: the charges card
  assert.match(AUGMENT_COPY["echo-of-violence"].headline, /hit again/i);
});

test("no headline talks about the old health bar", () => {
  for (const [id, c] of Object.entries(AUGMENT_COPY)) assert.doesNotMatch(c.headline, /health|%/i, id);
});

test("cardLine: every item shows the numbers it really uses, current→next while levelling", async () => {
  const { cardLine } = await import("../src/ui/augment-copy.js");
  assert.equal(cardLine("rage-juice", 0), "For 5s after you lose a heart: +50% damage, +40% fire rate, +20% speed"); // uptime pass 2026-11-21
  assert.equal(cardLine("rage-juice", 1), "Lv1→Lv2: For 5s after you lose a heart: +50→90% damage, +40→70% fire rate, +20→30% speed");
  assert.equal(cardLine("battle-scars", 0), "+3% crit, +10% crit damage per heart lost (up to 10 hearts)");
  assert.equal(cardLine("beefcake-gland", 0), "A bubble blocks one hit of any size, then regrows after 7s");
  assert.equal(cardLine("beefcake-gland", 1), "Lv1→Lv2: A bubble blocks one hit of any size, then regrows after 7→5.5s"); // 2026-11-22 board audit (was 7→5)
  // Playtest 2026-11-10: "it doesn't tell you what's going on". The rule leads with what happens and names every frenzy number.
  assert.equal(cardLine("immortal-meat-pact", 0), "Survive a killing blow: 5s unhurt, +900% damage, +200% fire rate, +1 heart every 1s, and a 12x blast that clears shots. 1 save per run, +3 hearts");
  assert.equal(cardLine("overcharged-spleen", 0), "+30% damage, +10% fire rate");
  assert.equal(cardLine("fizzy-legs", 0), "-15% dash cooldown"); // dash split 2026-11-12: held dashes moved to Bubble Bladder
  assert.equal(cardLine("fizzy-legs", 2), "Lv2→Lv3: -30→45% dash cooldown");
  assert.equal(cardLine("bubble-bladder", 2), "Lv2→Lv3: Hold 3 dashes, -30→45% dash cooldown"); // 2026-11-22: Fizzy Legs folded in
  assert.equal(cardLine("quake-boots", 1), "Lv1→Lv2: Your dash ends in a slam 60→90 wide for 350→600% damage, -0→12% dash cooldown");
  // the condition stays visible, and its numbers level too
  assert.equal(cardLine("desperado-dose", 1), "Lv1→Lv2: Up to +200→320% damage, +80→128% fire rate, +20→32% speed on your last heart, growing with every heart you're missing (none at full health)");
  // the playtest reports: heal thresholds, per-kill scaling, capped slow
  assert.match(cardLine("fountain-fangs", 2), /Every 4→3 kills/);
  assert.equal(cardLine("fountain-fangs", 0), "Every 8 kills, at most once per 8s: +1 heart");
  assert.equal(cardLine("fountain-fangs", 1), "Lv1→Lv2: Every 8→4 kills, at most once per 8→5s: +1 heart"); // the cooldown upgrade shows too
  assert.match(cardLine("bloodlust-meter", 1), /\+0\.6→1% damage per kill/);
  assert.match(cardLine("frostbite-fang", 2), /70→90%/);
  // a level-3 item has no next level
  assert.doesNotMatch(cardLine("rage-juice", 3), /→/);
});

test("effectLine never prints undefined or NaN for any item at any level", async () => {
  const { cardLine, effectLine } = await import("../src/ui/augment-copy.js");
  for (const a of AUGMENTS) for (const lvl of [0, 1, 2, 3]) {
    for (const text of [cardLine(a.id, lvl), effectLine(a.id, Math.max(1, lvl))]) {
      assert.doesNotMatch(text, /undefined|NaN|Infinity/, `${a.id} L${lvl}: ${text}`);
      assert.ok(text.length > 5, `${a.id} L${lvl}`);
    }
  }
});
