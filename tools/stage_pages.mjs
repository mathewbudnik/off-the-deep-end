// Stage the playable game for Cloudflare Pages: copies only what index.html loads into .pages-dist/ and writes the build
// stamp the local server answers at /__build. Usage: node tools/stage_pages.mjs, then
// npx wrangler pages deploy .pages-dist --project-name daily-lab --branch main
import { cpSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, ".pages-dist");
// Pages refuses files over 25 MiB; the game plays the .m4a tracks, never the .wav masters.
const keep = (src) => !src.endsWith(".wav") && !src.endsWith(".DS_Store");

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const entry of ["index.html", "privacy.html", "terms.html", "app.webmanifest", "src", "assets", "audio"]) {
  cpSync(path.join(ROOT, entry), path.join(OUT, entry), { recursive: true, filter: keep });
}
const [hash, time] = execFileSync("git", ["log", "-1", "--format=%h|%cI"], { cwd: ROOT, encoding: "utf8" }).trim().split("|");
writeFileSync(path.join(OUT, "__build"), JSON.stringify({ hash, time }));
console.log(`staged ${OUT} at ${hash}`);
