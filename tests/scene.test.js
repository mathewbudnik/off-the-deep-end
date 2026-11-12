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

