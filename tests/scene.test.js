import { test } from "node:test";
import assert from "node:assert/strict";
import { fitScale, STAGE_W, STAGE_H } from "../src/ui/scene.js";
import { LAB_FONTS_CSS, INK, PAPER, CRT } from "../src/ui/lab-type.css.js";

test("fitScale letterboxes without cropping (Review Focus 5)", () => {
  for (const [w, h] of [[390, 844], [360, 640], [430, 932], [1024, 768], [844, 390]]) {
    const { scale, left, top } = fitScale(w, h);
    assert.ok(STAGE_W * scale <= w + 0.01 && STAGE_H * scale <= h + 0.01, `${w}x${h}`);
    assert.ok(left >= 0 && top >= 0);
    assert.ok(Math.abs(left * 2 + STAGE_W * scale - w) < 0.01 || Math.abs(top * 2 + STAGE_H * scale - h) < 0.01, "centred, one axis full");
  }
  assert.equal(fitScale(390, 844).scale, 1);
});

test("lab fonts are self-hosted, never Google at runtime", () => {
  for (const f of ["Allerta Stencil", "VT323", "Special Elite", "Gochi Hand", "IBM Plex Mono"]) assert.ok(LAB_FONTS_CSS.includes(`font-family:"${f}"`), f);
  assert.ok(!LAB_FONTS_CSS.includes("googleapis"));
  assert.ok(LAB_FONTS_CSS.includes("assets/fonts/"));
  assert.equal(INK.red, "#D8263C");
  assert.equal(PAPER.form, "#F6E7A1");
  assert.equal(CRT, "#5BE38A");
});

test("edge fillers stretch the scene's outermost pixels over the letterbox (playtest: black borders)", async () => {
  const { edgeFills } = await import("../src/ui/scene.js");
  const f = edgeFills(430, 700); // wider than the scene's shape: side bars
  assert.equal(f.length, 2);
  const [l, r] = f;
  assert.equal(l.x, 0); assert.ok(l.w > 0);
  assert.ok(Math.abs(r.x + r.w - 430) < 0.01);
  assert.equal(l.pos, "left top"); assert.equal(r.pos, "right top");
  const t = edgeFills(390, 1000); // taller: top and bottom bars
  assert.deepEqual(t.map((b) => b.pos), ["center top", "center bottom"]);
  assert.deepEqual(edgeFills(390, 844), []);
});
