// The release clock (launch plan L2, docs/2026-11-22-launch-plan.md). GitHub never fired this repo's own cron schedules: from
// 2026-11-06 to 2026-11-22 there was no scheduled run of promote-live or verify-board, so rollovers only happened by hand and the
// nightly verifier never ran. The Worker's cron triggers (wrangler.toml [triggers]) start those workflows instead, through GitHub's
// workflow_dispatch API.
//   DISPATCH[cron] -> [{ workflow, inputs }]   what each trigger starts; wrangler.toml's crons must be exactly these keys
//   dispatch(cron, env, fetchFn) -> [{ workflow, status }]   status: the HTTP status, or "no-token" when GITHUB_TOKEN is unset
// Secrets/vars: GITHUB_TOKEN (a fine-grained token with Actions: write on the repo; `wrangler secret put GITHUB_TOKEN`), GITHUB_REPO.
export const DISPATCH = Object.freeze({
  // ET 00-02 is 04-06 UTC in EDT and 05-07 UTC in EST: at least two runs a night fall inside tools/promote.mjs's rollover window.
  // Outside it the workflow decides "wait" and does nothing; once live is on main it stops at its up-to-date check.
  "15 4-7 * * *": [{ workflow: "promote-live.yml", inputs: { rollover: "true" } }],
  // 01:40 EST / 02:40 EDT: at least 90 minutes after midnight ET, as the verifier needs (verify-board.yml).
  "40 6 * * *": [{ workflow: "verify-board.yml", inputs: {} }],
  // After the window in both seasons: if live still isn't on main's sim, the rollover was missed and the watch opens an issue.
  "30 8 * * *": [{ workflow: "rollover-watch.yml", inputs: {} }],
});

export async function dispatch(cron, env, fetchFn = fetch) {
  const jobs = DISPATCH[cron] ?? [];
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return jobs.map(({ workflow }) => ({ workflow, status: "no-token" }));
  const out = [];
  for (const { workflow, inputs } of jobs) {
    const res = await fetchFn(`https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/${workflow}/dispatches`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "daily-lab-board", "Content-Type": "application/json" },
      body: JSON.stringify({ ref: "main", inputs }),
    });
    out.push({ workflow, status: res.status }); // 204 is success
  }
  return out;
}
