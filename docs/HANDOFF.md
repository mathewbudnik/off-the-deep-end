# Daily Lab handoff (2026-11-07)

Mathew wrote this with Claude on 2026-11-07, when the weekly credits ran out. It is the one place to resume from. Older handoff files in `docs/` are history. `RESUME-PROMPT.txt` and `CODEX-PROMPT.txt` at the repo root are untracked leftovers from an earlier loop; ignore them.

## 1. Start here

Paste this into a new agent session opened in the repo folder:

```text
Read CLAUDE.md, AGENTS.md and docs/HANDOFF.md, in that order. Then run:
git worktree list
git branch -vv
Tell me which branches have moved since the handoff (2026-11-07). List the open decisions in section 4 of the handoff, and wait for me to pick one. Don't merge, push or start building until I say.
```

## 2. How the setup works

- **Repo:** `daily-lab` (this folder). It's plain ES modules with no build step. The rules and commands are in `CLAUDE.md`, and the rules for working alongside other agents are in `AGENTS.md`.
- **Node:** `export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"`.
- **Gates.** These must pass before any merge:
  - `node --test`;
  - `node tools/verify_build.mjs`, which must print ALL GATES PASSED;
  - `python3 tools/verify_art_guardrails.py`, if anything in `assets/` changed.
- **Holdout seeds.** The build gate only runs seeds 1–6. Before merging anything that touches balance, also measure seeds 7–12 and 13–18.
- **Balance bounds.** Never loosen these:
  - random picks: 2–15% win rate;
  - synergy picks: 7–30%;
  - median clear: 170–220 s (Mathew raised the top from 210 on 2026-11-06 for the seven-boss rotation; see `tests/balance.test.js`);
  - deep-run median items: 6–10.

  The clear time is tuned with `BOSS_HP_MULT` in `src/world.js`, which is at 5.0. Every past retune is recorded in the ledger in `src/waves.js` comments.
- **Who does what:**
  - **Gemini** is the art agent. It commits pixel art straight to `main` in this folder, often several times an hour. Never draw sprites in code. Wire art as named hooks in `docs/ART-HOOKS.md`.
  - **Claude sessions** each work in their own worktree under `.claude/worktrees/`, on their own branch.
- **Merging to main.** Only with Mathew's yes:
  1. Merge `main` into the branch.
  2. Run the gates on a clean `git archive` of that exact commit.
  3. In this folder, run `git merge --ff-only <sha>`, then check that `main` equals `<sha>`.

  If Gemini commits in the middle, repeat. Gate the exact SHA; otherwise you merge commits you didn't test.
- **Pushing.** A push to GitHub `main` deploys the live game (Cloudflare Pages), so never push unless Mathew asks. Local `main` is **16 commits ahead of `origin/main`**, all unpushed.
- **Mathew's standing rules:**
  - No emoji in the game.
  - No hints or synergy advice on cards.
  - Randomness only through `rngFor`; no `Math.random` or `Date` in the sim.
  - He decides what's fun by playtesting, so propose designs that borrow from games that solved the same problem, cite them, and mark them provisional. Don't interview him.

## 3. Branch and work status

Ahead and behind counts are against local `main` at `4a8c5a5`.

| Branch (worktree) | What it is | State | Next step |
|---|---|---|---|
| `main` | The live line, with Gemini's art plus merged work. Mythics Track A (Black Hole, Meat Pact, Bloodrush, Rewind Rift) and M7 are in. | 16 commits ahead of origin, not pushed | Push only on Mathew's say |
| `feat/bosses` (`.claude/worktrees/feat-bosses`) | Integration branch for bosses M1–M7 and breach spawns | 6 ahead, 0 behind; only Gemini art merges | Can fast-forward any time |
| `feat/dispensary-s0` (`.claude/worktrees/splice-bench`) | DOSE Dispensary: the item-pick machine that replaces the reel. The bible is `docs/2026-11-07-dose-bible.md`, the design is `docs/2026-11-06-dose-dispensary-design.md`, and research is in `docs/research/`. `cc60454` added the prototype and the bible, and Gemini added art commits on top. | 14 ahead, 52 behind; **uncommitted edits** in `src/ui/dispensary.js`, `assets/dose/*`, `assets/manifest.json`, `tools/run_capture.py` | Commit or drop the edits, merge `main`, run the gates, then Mathew playtests |
| `docs/splice-bench` | The earlier copy of the Dispensary design doc | Superseded by `feat/dispensary-s0` | Can be deleted |
| `feat/boss-music` (`.claude/worktrees/boss-music`) | Per-boss, depth 4–5, endless, death and victory music, stings, and Deep Sonar on home | 7 ahead, 18 behind | Merge `main`, run the gates, then Mathew listens and approves |
| `feat/mythics` (`.claude/worktrees/mythics`) | Defense, utility, helper and cursed items (`docs/2026-11-07-defense-utility-items-design.md`); lasers replace pierce; Spare Fin dash charges; dash pips | 3 ahead, 12 behind; **uncommitted edits** in `src/augments.js`, `combat.js`, `elements.js`, `render/*`, `ART-HOOKS.md` | The session was mid-build; finish it, then run the gates and measure all 3 seed sets |
| `b/onboarding` (`~/daily-lab-worktrees/onboarding`) | New-player flow: O1 the waiver, O2 the intro dive with Vey's radio, O3 the lab report. Design is `docs/2026-11-07-onboarding-intro-design.md`, premise is `docs/2026-11-07-world-premise.md`, plans are in `docs/superpowers/plans/`. | 15 ahead, 16 behind; clean | Merge `main`, run the gates, then Mathew phone-tests |
| `docs/hook-backlog` | The boss moveset proposal (already built) | History | Can be deleted |
| `feat/sniper-rifle` (`~/daily-lab-worktrees/sniper`) | Bolt Sniper, the fourth Gun of the Day, tuned between the shotgun and the rifle, with 12 new tests | No commits yet; **all work is uncommitted** (`src/shots.js`, `audio.js`, `main.js`, `render/*`, docs). Its session says 26 tests fail, from two outdated audio stand-ins in tests already on `main`; that is unverified. | Check those 26 failures, commit, run the gates, then Mathew playtests |
| `docs/roadmap` (`.claude/worktrees/roadmap`) | The diver and gun animation brief for Gemini (`docs/2026-11-07-art-brief-diver.md`, `53caf49`) | 1 ahead; Gemini works from `main`, so it can't see the brief yet | Merge to `main` (docs only) once Mathew picks 4 or 8 directions |
| `feat/boss-m7`, `feat/breach-spawns`, `feat/hook-report` | Fully merged | Nothing left | Their worktrees can be removed |

## 4. Open decisions for Mathew (most important first)

1. **How far does "no hints" go for teaching new players?** The Archive on the home screen already lists every item, but undiscovered items show as dark "?" jars, and reactions (synergies) stay hidden until triggered. Mathew's goal is to help players new to roguelikes think about builds. One option, a guess with prior art from the Hades codex, the Balatro collection and the Slay the Spire compendium: keep cards hint-free, but let the Archive show every item, and reactions once seen.
2. **Diver art.** The planning session found the diver looks messy because every state is drawn separately and the gun is drawn three different ways. The brief that splits the body from the gun is written (`docs/roadmap`, `53caf49`). Its cost depends on how many directions the diver faces, 4 or 8, and Mathew picks the count before it goes to `main` for Gemini.
3. **Mythics.** `docs/2026-11-07-mythic-abilities-design.md` (`793261b`) has six proposals. Track A is built and on `main`; pick which of the rest to build.
4. **Approve or playtest:** the Dispensary, the boss music, the Bolt Sniper and onboarding (section 3).
5. **Push to live** once the above are settled. That includes the 16 local commits.

## 5. Known issues

- **A leaderboard test depends on the date** and can fail on some days. Mathew has parked the leaderboard until the game goes live. The board is off (`BOARD_URL` is empty). Before going live, the late-ticket wait should drop from 10 s to 4 s.
- **The day now rolls over at midnight US Eastern,** which may shift seeds. Re-measure all three seed sets before the next balance merge.
- **Balance margins are thin:** synergy reaches 29.1% (the limit is 30%), and deep-run items sit at 10, the top of the bound.
- **Not tested on a real phone yet.** The Safari replay check (design doc §6) is Mathew's to run.

## 6. Where the design lives

- `CLAUDE.md` lists the current design docs.
- Newer docs (2026-11-04 to 11-07):
  - boss movesets;
  - boss to ending;
  - the world art plan;
  - the daily board;
  - mythics (abilities, plus the art brief);
  - defense and utility items;
  - onboarding and the world premise;
  - the DOSE Dispensary and its bible.

  Some of these are on the branches above and not on `main` yet.
- `docs/HOOK-BACKLOG.md` is the to-do list. Its "Mathew's wishes" section is read first. `docs/HOOK-SPEC.md` defines the fun metrics.
