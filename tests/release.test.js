// The public-release switch (src/release.js; launch plan L3). The public build must not reset an attempt or load the dev kit, and the
// Worker must not take requests from the playtest tunnel. These hold the code to that whichever way the switch is set.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RELEASE } from "../src/release.js";
import { BOARD_URL } from "../src/board-config.js";

const main = readFileSync("src/main.js", "utf8");
const line = (re) => { const m = main.match(re); assert.ok(m, `main.js lost ${re}`); return m[0]; };

test("main.js: dev and sim hooks need localhost; PLAYTEST is the release switch's opposite", () => {
  line(/\nconst local = \["localhost", "127\.0\.0\.1", "\[::1\]"\]\.includes\(location\.hostname\);\n/);
  line(/\nconst sim = local && params\.has\("sim"\);/);
  line(/\nconst dev = local && params\.has\("dev"\);/);
  line(/\nconst PLAYTEST = !RELEASE;\n/);
});

// What the public build (not localhost) gets, read off main.js's own gates with dev = false.
function publicBuild(release) {
  const PLAYTEST = !release, dev = false;
  const reset = line(/\nconst onReset = PLAYTEST \|\| dev \? /) && (PLAYTEST || dev);
  const devKit = line(/\nif \(dev \|\| \(PLAYTEST && !client\)\) import\("\.\/dev\.js"\)/) && ((client) => dev || (PLAYTEST && !client));
  return { reset, devKit };
}

test("the public build: no Reset run and no dev kit, signed in or not", () => {
  const { reset, devKit } = publicBuild(true);
  assert.equal(reset, false);
  assert.equal(devKit(null), false);
  assert.equal(devKit({}), false);
  // every Reset run button is built only when onReset is given: main.js's locked screen, the result screen and the dev kit
  assert.match(main, /if \(onReset\) \{ const b = h\("button", "dl-btn", "Reset run"\)/);
  assert.match(readFileSync("src/ui/result.js", "utf8"), /if \(onReset\) \{\n\s+const reset = el\("button", "rp-knob", "Reset run"/);
  assert.match(readFileSync("src/dev.js", "utf8"), /\.\.\.\(onReset \? \[btn\("Reset run", onReset\)\] : \[\]\)/);
});

test("the playtest build keeps its tools, but the dev kit never reaches a ranked run", () => {
  const { reset, devKit } = publicBuild(false);
  assert.equal(reset, true);
  assert.equal(devKit(null), true);
  assert.equal(devKit({}), false, "a board client means no dev kit");
});

test("released: the Worker takes no requests from the playtest tunnel, and the board is on", () => {
  const origin = readFileSync("server/wrangler.toml", "utf8").match(/\nORIGIN = "([^"]*)"/)[1];
  if (RELEASE) {
    assert.ok(!origin.includes("trycloudflare"), `ORIGIN still allows the tunnel: ${origin}`);
    assert.ok(!origin.includes("*"), `ORIGIN has a wildcard: ${origin}`);
  }
  assert.ok(BOARD_URL.startsWith("https://"), "the board is on");
});

// Launch plan L6: the privacy and terms pages ship with the game and are linked from Settings; a public build can't carry the [CONTACT] blank.
test("privacy and terms: staged for Pages, linked from Settings, and filled in before release", () => {
  const stage = readFileSync("tools/stage_pages.mjs", "utf8"), settings = readFileSync("src/ui/settings.js", "utf8");
  for (const page of ["privacy.html", "terms.html"]) {
    assert.ok(stage.includes(`"${page}"`), `stage_pages.mjs ships ${page}`);
    assert.ok(settings.includes(`"${page}"`), `Settings links ${page}`);
    if (RELEASE) assert.ok(!readFileSync(page, "utf8").includes("[CONTACT]"), `${page} still has the [CONTACT] blank`);
  }
});
