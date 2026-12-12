// The public-release switch (launch plan L3, docs/2026-11-22-launch-plan.md). While false, the build is the friends' playtest build: the
// dev kit loads for a player with no board client and "Reset run" forgets today's attempt. Set it true at soft launch (L7), in the same
// commit as wrangler.toml's ORIGIN losing the playtest tunnel; tests/release.test.js holds both to it. On localhost, ?dev still opens the
// dev kit and the reset either way. Not a sim file.
export const RELEASE = true; // flipped 2026-12-12 for the soft launch
