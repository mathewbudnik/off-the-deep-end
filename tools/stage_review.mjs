// Diver review on the phone, away from this Mac (docs/2026-11-21-diver-artist-brief.md §10). Writes the drop folder's file list
// (assets/hero_review/diver-v2/index.json, read by diver-review.html), stages the game as tools/stage_pages.mjs does, adds the
// review page, and with --deploy uploads it to the Pages project's `review` branch. The live game (branch main) is untouched.
// The page is then at https://review.daily-lab.pages.dev/diver-review.html
//   node tools/stage_review.mjs            # index + stage only (also run it to see a new drop on the local server)
//   node tools/stage_review.mjs --deploy   # ... and upload (needs `npx wrangler login` once)
import { readdirSync, statSync, writeFileSync, mkdirSync, cpSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DROPS = ["diver-cleanup", "diver-v2"].map((d) => path.join(ROOT, "assets/hero_review", d)); // cleanup pass first; v2 drafts are shelved
const OUT = path.join(ROOT, ".pages-dist");

export function writeIndex(dir = DROPS[0]) {
  mkdirSync(dir, { recursive: true });
  const files = readdirSync(dir).filter((f) => /\.(png|gif)$/i.test(f)).sort();
  const newest = Math.max(0, ...files.map((f) => statSync(path.join(dir, f)).mtimeMs));
  const index = { updated: newest ? new Date(newest).toISOString().slice(0, 16).replace("T", " ") + " UTC" : null, files };
  writeFileSync(path.join(dir, "index.json"), JSON.stringify(index, null, 1) + "\n");
  return index;
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  for (const dir of DROPS) {
    const index = writeIndex(dir);
    console.log(`indexed ${index.files.length} files in ${path.relative(ROOT, dir)} (newest ${index.updated ?? "none"})`);
  }
  execFileSync(process.execPath, [path.join(ROOT, "tools/stage_pages.mjs")], { stdio: "inherit" });
  cpSync(path.join(ROOT, "diver-review.html"), path.join(OUT, "diver-review.html"));
  mkdirSync(path.join(OUT, "tools"), { recursive: true });
  cpSync(path.join(ROOT, "tools/diver-review.js"), path.join(OUT, "tools/diver-review.js"));
  if (!existsSync(path.join(OUT, "assets/hero_review/diver-cleanup/index.json"))) throw new Error("staging missed the drop folder");
  if (process.argv.includes("--deploy")) {
    execFileSync("npx", ["--yes", "wrangler", "pages", "deploy", OUT, "--project-name", "daily-lab", "--branch", "review", "--commit-dirty=true"], { stdio: "inherit", cwd: ROOT });
    console.log("review page: https://review.daily-lab.pages.dev/diver-review.html");
  } else console.log("staged. Local: http://localhost:8790/diver-review.html · upload: node tools/stage_review.mjs --deploy");
}
