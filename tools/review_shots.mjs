// Screenshots every review view (tools/review-views.mjs) at phone size with headless Chrome.
//   node tools/review_shots.mjs <outDir> [baseUrl=http://localhost:8790]
// Needs a running `node tools/serve.mjs` at baseUrl. Writes <outDir>/<id>.png (390x844 at 2x).
import { execFileSync } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { VIEWS } from "./review-views.mjs";

const out = process.argv[2], base = process.argv[3] ?? "http://localhost:8790";
if (!out) { console.error("usage: node tools/review_shots.mjs <outDir> [baseUrl]"); process.exit(2); }
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
mkdirSync(out, { recursive: true });
for (const v of VIEWS) {
  const file = join(out, `${v.id}.png`);
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=780,1688", "--force-device-scale-factor=1", // headless Chrome has a minimum window width, so the view sits in a 390x844 frame scaled 2x
    "--virtual-time-budget=8000", `--screenshot=${file}`, `${base}/review.html?shot=${v.id}`], { stdio: "ignore", timeout: 60000 });
  console.log(existsSync(file) ? `ok   ${v.id}` : `FAIL ${v.id}`);
}
