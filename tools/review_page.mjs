// Builds one self-contained review page from the screenshots tools/review_shots.mjs took: every view with its note and flag.
//   node tools/review_page.mjs <shotsDir> <out.html>
// The page inlines the PNGs, so it can be published as an artifact or opened from disk. The publish step wraps it in <html>/<body>.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { VIEWS, REVIEW } from "./review-views.mjs";

const [shots, out] = process.argv.slice(2);
if (!shots || !out) { console.error("usage: node tools/review_page.mjs <shotsDir> <out.html>"); process.exit(2); }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const card = (v) => `
    <article class="shot">
      <header><h2>${esc(v.title)}</h2><p>${esc(v.note)}</p></header>
      <img src="data:image/png;base64,${readFileSync(join(shots, v.id + ".png")).toString("base64")}" width="780" height="1688" alt="${esc(v.title)}: screenshot of the game screen at phone size">
      ${v.flag ? `<p class="flag"><span>Rough edge</span>${esc(v.flag)}</p>` : ""}
    </article>`;

writeFileSync(out, `<title>${esc(REVIEW.title)}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600&display=swap">
<style>
  /* Layout: a short brief, then a wall of phone screenshots, each with what to look at above it and any rough edge below. */
  :root {
    --bg: #F3F2F7; --panel: #FFFFFF; --fg: #1D1A33; --dim: #5E5A7A; --line: #D9D6E6; --accent: #1F7A5C; --flag: #9A5B00; --flag-bg: #FFF4DC;
    --display: "Space Grotesk", "Inter", system-ui, sans-serif; --body: "Inter", system-ui, sans-serif; --mono: "IBM Plex Mono", ui-monospace, monospace;
  }
  @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #100E24; --panel: #1A1736; --fg: #ECEAF8; --dim: #A7A2C6; --line: #2F2B55; --accent: #7CF5D0; --flag: #FFCB6B; --flag-bg: #2E2410; color-scheme: dark } }
  :root[data-theme="dark"] { --bg: #100E24; --panel: #1A1736; --fg: #ECEAF8; --dim: #A7A2C6; --line: #2F2B55; --accent: #7CF5D0; --flag: #FFCB6B; --flag-bg: #2E2410; color-scheme: dark }
  body { background: var(--bg); color: var(--fg); font-family: var(--body); font-size: 15px; line-height: 1.5; }
  .wrap { max-width: 1240px; margin: 0 auto; padding-block: 32px 56px; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); display: flex; flex-direction: column; gap: 28px; }
  .brief { display: flex; flex-direction: column; gap: 10px; max-width: 68ch; }
  .eyebrow { font-family: var(--mono); font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: var(--accent); margin: 0; }
  h1 { font-family: var(--display); font-size: 34px; line-height: 1.1; font-weight: 600; margin: 0; text-wrap: balance; }
  .brief p { margin: 0; color: var(--dim); }
  .brief ul { margin: 4px 0 0; padding-left: 20px; display: flex; flex-direction: column; gap: 4px; }
  .wall { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 28px 24px; align-items: start; }
  .shot { display: flex; flex-direction: column; gap: 10px; min-width: 0; max-width: 390px; }
  .shot h2 { font-family: var(--display); font-size: 18px; font-weight: 600; margin: 0; text-wrap: balance; }
  .shot header p { margin: 2px 0 0; color: var(--dim); font-size: 14px; }
  .shot img { display: block; width: 100%; height: auto; border: 1px solid var(--line); border-radius: 14px; background: var(--panel); }
  .flag { margin: 0; padding: 10px 12px; background: var(--flag-bg); border-radius: 8px; font-size: 14px; }
  .flag span { display: block; font-family: var(--mono); font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--flag); }
</style>
<div class="wrap">
  <section class="brief">
    <p class="eyebrow">${esc(REVIEW.slice)}</p>
    <h1>${esc(REVIEW.title)}</h1>
    <p>${esc(REVIEW.summary)}</p>
    <ul>${REVIEW.changes.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
  </section>
  <section class="wall">${VIEWS.map(card).join("")}
  </section>
</div>
`);
console.log(`wrote ${out}`);
