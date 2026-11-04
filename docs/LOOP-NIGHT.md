# The overnight loop: one iteration

Start it from the Claude desktop app, in the `feat/bosses` worktree, with `/loop` and the prompt **"follow docs/LOOP-NIGHT.md"**. Ask for keep-awake first. Each wake runs one iteration, below. Stop after **8 kept or reverted changes** in a night, or once nothing in the backlog fits the rules.

**Read before the first iteration of the night:**
- `docs/HOOK-SPEC.md`, which says what good means;
- `docs/HOOK-BACKLOG.md`, especially "Mathew's wishes";
- the `CLAUDE.md` rules;
- the last entries in `docs/loop-log.md`.

## Rules (they never bend)
1. **Branch:** work only on `feat/bosses`. Never merge to `main`, never push, never touch `assets/` (Gemini's).
2. **Scope:** feel and pacing only, meaning visuals, juice, UI, sound, text, and pacing numbers. A new mechanic or rule change becomes a backlog item marked "needs Mathew".
3. **Determinism and house rules:** `rngFor` only in the sim, no emoji in the game, no hints on cards, never loosen a balance bound.
4. **Size:** one change per iteration, small enough to revert with one `git reset`.

## One iteration
1. **Sync.**
   - Run `git merge main`. If it brings Gemini's commits, run `node tools/verify_build.mjs`.
   - If Gemini's change breaks a bound, tune Gemini's numbers the way `8fa1fff` did (keep the mechanic and the tell, name the knob), commit, and log it.
   - If it can't be tuned, run `git merge --abort`, log it, and skip the sync this iteration.
2. **Measure (before).**
   - Serve the worktree. Use `PORT=8793 node tools/serve.mjs` if nothing is serving 8793.
   - Open `http://localhost:8793/tools/capture.html?run=<n>-before&key=2026-11-03` in the built-in browser and wait for the text `done`.
   - Run `node tools/hook_report.mjs` if it exists.
   - Read the captures with the Read tool and score them against the rubric in `HOOK-SPEC.md` §2.
3. **Pick** one item, in this order:
   1. the first open item in "Mathew's wishes";
   2. a rubric score of 2 or lower;
   3. a hook metric missing its target;
   4. the highest reach × hurt item in the backlog.

   It must fit the scope rule. If the problem is new, write down two games that solved it and how.
4. **Build.**
   - Make the smallest change that moves the chosen score, with a test that pins its numbers.
   - Use `rngFor` for any randomness in the sim, and only render-side randomness elsewhere.
   - Commit it as a WIP commit (`wip(loop): …`).
5. **Gate:**
   - `node --test`;
   - `node tools/verify_build.mjs` must say ALL GATES PASSED;
   - `python3 tools/verify_art_guardrails.py`;
   - for any sim change, also the balance numbers (`tests/balance.test.js` bounds). Anything failing means revert.
6. **Measure (after).** Capture again with `run=<n>-after` and re-score the same captures.
   - **Keep** the change if its target score or metric improved and no other score fell by more than 0.5.
   - **Otherwise revert** it with `git reset --hard HEAD~1`; it's a WIP commit, so nothing else is lost.
   - The same backlog item reverted 3 times becomes "needs Mathew".
7. **Record.**
   - Reword the kept commit to `feat(feel): …` with the before and after numbers.
   - Update the backlog item's status.
   - Append to `docs/loop-log.md` (date, item, change, scores before and after, kept or reverted, commit).
   - Copy the before and after captures into the gallery data (see below).
   - Send no messages and post nothing outside the repo.

## Morning gallery: "Night Shift", https://claude.ai/artifact/3ienWr2DsDKZdynwXdyEq6
The page is already published and reads its database live, so the loop never republishes it. For each change:
1. **Upload the images:** use the Artifact tool with `url`, `asset: true` and `file_paths` set to the before and after captures (phone PNGs and the strip). Each upload returns a `/_blob/<id>` url.
2. **Write the record:** use the `ArtifactData` tool, `set` on collection `changes`, doc id `<YYYY-MM-DD>-<n>`, with:
   - `night`, `n`, `title` and `item`;
   - `why` (two or three plain sentences);
   - `commit`;
   - `kept` (`false` when the loop reverted it itself);
   - `before` and `after` as `[{name, url, asset}]`;
   - `scores` as `{ "<reading>": [before, after] }`.
3. **Read Mathew's calls** at the start of the next session: `ArtifactData list` on collection `decisions`, where each doc id is a change id and `decision` is `"keep"` or `"revert"`.
   - Revert each "revert" commit on `feat/bosses` with `git revert <commit>`, and note it in `docs/loop-log.md`.
   - Mark each "keep" item done in the backlog.

## When something goes wrong
- **The browser pane won't load:** skip the captures this iteration, pick a metric-driven item, and log that captures were skipped.
- **The gate fails after a revert:** stop the loop and log it. Never "fix" the gate by changing the bounds.
- **Gemini commits mid-iteration:** finish the iteration first, then sync at the next one.
