// Area hits are drawn at their real size (playtest 2026-11-10: "the animation for its damage is so small compared to the range").
// Every blast sprite's art reaches its frame edge (measured: 95-100%), so the drawn radius is half the drawn width.
import { test } from "node:test";
import assert from "node:assert/strict";
import { blastSprites } from "../src/render/fx.js";
import { PALETTE } from "../src/render/palette.js";
import { SPRITE_K } from "../src/render/assets.js";
const drawnR = (name, scale) => SHEETS[name] * SPRITE_K * scale / 2; // drawSprite draws frameW * SPRITE_K * scale wide

const SHEETS = { "fx/fx_quake_slam": 96, "fx/fx_phase_stomp": 112, "world/fx_shockwave_ring": 48, "fx/fx_volcano_burp": 96,
  "fx/fx_pocket_boom": 64, "fx/fx_pinata_burst": 64, "world/fx_explosion_fire": 80, "world/fx_explosion_plasma": 80 };
const sheet = (name) => (SHEETS[name] ? { frameW: SHEETS[name], frames: 6 } : null);

test("every area hit's sprite is drawn with the hit's radius, small or large, with no cap", () => {
  const cases = [
    { kind: "shock", r: 60 }, { kind: "shock", r: 82.5 }, { kind: "shock", r: 105 }, { kind: "quake", r: 30 }, { kind: "shock", r: 20 },
    { kind: "blast", r: 30 }, { kind: "blast", r: 52.5, colour: PALETTE.loot.rare }, { kind: "blast", r: 82.5 }, { kind: "blast", r: 140 },
    { kind: "reaction", r: 45 }, { kind: "reaction", r: 120 },
  ];
  for (const b of cases) {
    const sprites = blastSprites(b, sheet);
    assert.ok(sprites.length, `${b.kind} ${b.r}: a sprite`);
    for (const { name, scale } of sprites) assert.equal(drawnR(name, scale), b.r, `${b.kind} r ${b.r}: ${name}`);
  }
});

test("Quake Boots at each level draws its full shockwave", () => {
  for (const r of [80, 110, 140].map((x) => x * 0.75)) { // quake-boots levels x AOE_HOOK
    const [s] = blastSprites({ kind: "shock", r }, sheet);
    assert.equal(drawnR(s.name, s.scale), r);
  }
});

test("no sprite to draw: the placeholder ring (already drawn at r) takes over", () => {
  assert.deepEqual(blastSprites({ kind: "blast", r: 40 }, () => null), []);
});

// Black Hole Burps (playtest 2026-11-10: "too big, it blocks too much of the screen"): the vortex was drawn at a fixed scale 2, 23-37%
// past the hole's real radius. It is drawn at the radius, see-through, so foes inside stay readable.
test("the gut vortex is drawn at the hole's radius at every size, and see-through", async () => {
  const { vortexStage, vortexLook, HOLE_ALPHA } = await import("../src/render/mythic-fx.js");
  const W = { "fx/gut_vortex_s": 96, "fx/gut_vortex_m": 160, "fx/gut_vortex_l": 224 };
  for (const r of [35, 60, 61, 90, 91, 110]) {
    const look = vortexLook(r, (n) => (W[n] ? { frameW: W[n] } : null));
    assert.equal(look.sheet, vortexStage(r));
    assert.equal(W[look.sheet] * SPRITE_K * look.scale / 2, r, `r ${r}`);
    assert.equal(look.alpha, HOLE_ALPHA);
  }
  assert.ok(HOLE_ALPHA > 0.3 && HOLE_ALPHA < 0.8);
  assert.equal(vortexLook(50, () => null), null);
});
