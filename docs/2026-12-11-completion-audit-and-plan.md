# Completion audit and plan (2026-12-11)

**Status:** provisional. Written by Claude at Mathew's request: a brutal critique of the whole project and a plan to finish and release it. Mathew said he is open to changing the game in any way. That reopens the 11-22 feature freeze and the 11-28 "ship what we have" call, so section 5 names the fork instead of quietly choosing.

**How it was done**
- Read the launch plan, ROADMAP, the daily cut, the Trial and Descent redesign, the 11-15 audit and punch list, and the last three weeks of commits and handoff notes.
- `node tools/verify_build.mjs`: 1,876 tests pass, 4 skipped, benchmark 10/10.
- `node tools/playtest_report.mjs --quick` (406 bot runs) to see which 11-15 outliers remain.
- 120 fresh bot runs over 30 November days: 60 "casual" (random picks, 0.5 s reactions) and 60 "gamer" (synergy picks, 0.3 s).
- Played at 375 × 812 in the built-in browser, sound off: a first visit on an empty profile, the starter roll, floors 1 and 2, a floor-end visit, a boss fight and its death card (dev kit). Home and the share card were seen as `review.html` fixtures, not in play.
- Not opened: practice, endless, the board, settings, the Archive.
- Read the public board for nine sample days between 11-16 and 12-10.
- **Limits:** my runs were steered by a script that swims in circles, so nothing here judges hand feel. Bot rates are relative, never absolute. Sound was not judged.

---

## 1. The verdict in five lines

1. **The craft is far ahead of the proof.** The art, the DOSE machine, the lab voice, the deterministic sim and the replay-verified board are better than most released web games. But no stranger has ever played it, so nobody knows if it is fun.
2. **The project's real problem is that it keeps getting audited instead of tested.** Six earlier documents asked "what's wrong and how do we ship" (quality plan 11-02, polish audit 11-11, game audit and punch list 11-15, launch plan 11-22, daily cut 11-25, redesign 11-28). Each one was right about something, and none ended with the game in front of ten strangers. This is the seventh.
3. **The design sits between two kinds of game and has the hook of neither.** The 11-28 redesign doc already said so, and I agree with it. A daily habit game is tiny and nearly always ends in a win. A survivors-style roguelite is a power fantasy you replay for unlocks. This is a 3.5-minute skill run you may play once, that most people lose at the boss, with nothing to unlock.
4. **The first five minutes are the weakest part of the game,** and they are the only part a new player sees.
5. **It is close.** Nothing below needs a new system. It needs three or four changes to rules and flow, then real players.

---

## 2. What is good (keep it, and stop polishing it)

- **The look.** The home tank, the briefing clipboard, the dispenser and the share card each look like a finished game. DOSE has a personality in one glance.
- **The engineering.** Same day and same picks give the same run; the server replays every ranked run. 1,876 tests pass. Balance has its own bot tools. Few solo web games have this.
- **The 11-15 punch list looks mostly closed, on a thin check.** In the quick report the dead reactions and endless boss stalls are gone and only the elite event is still lopsided. But the quick report is 3 runs per item, and it flags trouble in the other direction: six items clear 100% as a first pick, and the synergy baseline reads 50% where the full 11-15 report read 18%. Run the full report before trusting either number.
- **Floor 2 onward reads well.** Detailed floor, clear telegraphs, readable damage numbers.
- **The death card** is one screen with the killer, a one-line lesson and the build. That was the right cut.

---

## 3. What is wrong, most costly first

### 3.1 Nobody has played it, including us

| Evidence | What it shows |
| --- | --- |
| Public board, 9 sample days: 0, 1, 3, 1, 0, 0, 0, 0, 0 distinct names | The most players ever ranked on a sampled day is 3 (11-22). No ranked run on any sampled day since 11-25. |
| Launch plan L5 (cold players) and L7 (soft launch) | Not started. L1 (Mathew's six phone playtests) is still open. |
| Commits since 11-25 | Sound system (about 20 commits) and the diver sprite (about 12). Both are real work, and the diver is L4 on the launch plan. Neither can tell us whether the game is fun. |
| Every balance number in the repo | From bots. There is no human data on where people die, quit or come back. |

- A daily game whose own makers do not play it daily is the strongest signal in this audit. It is not proof the game is bad. It is a reason to stop trusting our own taste and get outside data.
- **Polish is the comfortable work.** Sound and sprite cleanup always feel like progress and carry no risk of hearing "I didn't get it". My reading, not a fact: the order L4 before L5 let the risky step keep sliding.

### 3.2 The shape of the game fights its own format

- **One attempt, and most people lose it.** Casual bots clear 12% of days and die at the boss on 62% (37 of 60). Gamer bots clear 62%. So a typical new player's day is: about three minutes of play, a death at the boss, and "next specimen in 22 hours".
  - Wordle's one-a-day rule works because nearly everyone finishes the puzzle. Scarcity after a win makes you want more. Scarcity after a loss makes you leave.
  - This wall is deliberate. The 11-15 harder-bosses pass took the casual bot's boss kill rate from 42% to 5%, so that kiting could not win. It did its job on skilled players and it also decides most new players' day.
- **Everyone posts the same result.** With most deaths at depth 6, the daily's shared number barely differs between players. A daily needs a spread to talk about.
- **It is too short and too interrupted to be a power fantasy.** Floors last 25 seconds. A run takes 9 to 15 picks to reach the boss (the daily cut's measure; my casual bots' median was 10), so every 25-second floor ends in a machine visit of two or three rolls. The daily cut's step 2 (one roll per floor) was written for this and never built; I saw "ROLL 1 OF 2" in play.
- **Floor 1 undersells the game.** A flat teal grid, five dark-purple swarmers on a dark floor, and long empty seconds. The genre sells itself on a full screen. The first screenshot a stranger sees should look like floor 4.
- **Nothing persists that changes play.** Principle 1 (no power unlocks) keeps the daily fair, and it also removes the genre's main reason to play again today. Practice pays nothing, by a deliberate rule. The career is cosmetic, and a new player does not know it exists.
- **Playing again today is possible and hidden.** The code has a practice run on today's seed and a "practice tank is open" line under the debrief's countdown. On the death card the eye goes to TRANSMIT, an unlabelled blank key and "back to lab".

### 3.3 The first five minutes

- **A new player gets no orientation tank, only one-line hints during the fight** ("Swim into a pod...", "Lungers shake, then charge..."). An empty profile opens on the briefing. `main.js:150` says the tank opens only from home's "how to", a hand-written sticky note at the bottom of a screen new players never visit. The daily cut's step 5 said day 1 opens in the tank; what shipped is the briefing.
- **The first screen speaks a language nobody has learned yet.** "DIVE #46", "STRAIN", "THE PYROCLAST", "TODAY'S RULE: LONG CHAIN. The chain timer is twice as long." A stranger does not know what a chain is, and the first dive is number 46.
- **The first decision is a wall of small text.** The starter roll asks a new player to choose between three items by reading "TIER PROGRESSION: Lv1 / Lv2 / Lv3" in grey, plus RAD, BSL-1 and "Radiation hits add 4 toxin". They have not fired a shot yet.
- **A bug on that same card:** long level lines are clipped mid-sentence. Desperado Dose reads "...growing with every heart you're missing (none at" and stops (375 × 812, seen on two rolls).
- **Not confirmed:** "tap again to take" did not register for my synthetic taps; the TAKE button did. Check it on a phone before calling it a bug.
- **The pull-and-hold handle** is charming on day 3 and is one more thing to work out on day 1.

### 3.4 There is no sentence a stranger would repeat

- The name "Daily Lab" does not say what you do. The repository is "off-the-deep-end". The page description is "One specimen a day. Same dive for everyone."
- Lab words stand where plain ones would do: TRANSMIT for share, specimen, strain, dose, clearance, depth, tier and floor. The voice is an asset. On the buttons a new player must press, it is a cost.
- The share card is handsome and says "SPECIMEN DOWN". It does not invite a reply the way a Wordle grid or "deeper than 81% of today's divers" does.

### 3.5 Shipping gaps (all known, none hard)

- `RELEASE = false`: the public site still carries the playtest build's Reset run and dev kit.
- No domain, no link preview image, `[CONTACT]` blank in privacy and terms, the Worker's `GITHUB_TOKEN` not set (so rollovers still depend on someone watching).
- **The funnel cannot answer the questions that matter.** Counts exist for open, dive, depth 3, share and return. Nothing records which floor a run ended on, whether the player tried practice after dying, or the time from page load to first movement. `orient` only fires from a tank nobody enters.
- A first load makes about 250 requests (unbundled modules and sheets) and there is no service worker. Fine on wifi; untested on a weak phone connection.
- **Local `main` and `origin/main` have diverged:** 30 commits here that the remote lacks (sound, the diver drafts, phone basics) and 31 on the remote that are not here (12-05 and 12-06: wall art, the MORE tag, an L5 desk check). The live site is built from the remote: it serves sim `6881924029cb`, tagged on `origin/main` on 12-05, while this checkout says `5a2a166e5ec5`. So the game I audited is not exactly the game that is live, and the two lines need a careful merge before anything ships. I did not fetch, so the remote may have moved further.
- The working folder is 974 MB with two backup folders, a recovery folder, six `deep-end-*.html` prototypes, loop logs and 40 MB of `theme.wav`. None of this reaches players, and all of it slows every agent session.

### 3.6 Process

- About 775 commits and 75 design docs in 48 days. `docs/agent-handoff.md` is 2,264 lines. ROADMAP still describes phases the daily cut and the launch plan overrode.
- Decisions get made, written down, then reversed within days (doors, the intake form, the diver regeneration, the Trial and Descent). Each reversal was reasonable. Together they mean no version has stood still long enough to be judged by a player.
- **The rule this plan adds:** no new audit, redesign doc or art pass until ten strangers have played. After that, their numbers decide, not a document.

---

## 4. How it compares

> Sourced market findings are in section 8. This table is the short version.

| What the hits do | This game today |
| --- | --- |
| **Daily habit games** (Wordle, Connections): one to three minutes, no hand skill, you almost always finish, and the result is a spoiler-free shape that starts a conversation. | Three and a half minutes, hand skill required, most players fail, and the result is the same "depth 6" for most of them. |
| **Survivors-style roguelites** (Vampire Survivors, Brotato): a screen full of enemies, a build that visibly breaks the game, runs of 15 to 30 minutes, and something unlocked by nearly every run. | 23 enemies at most, 25-second floors each ending in two or three machine rolls, nothing unlocked that changes play. |
| **Roguelikes with a daily mode** (Spelunky, Slay the Spire): the daily is a side mode for players the main game already hooked. | The daily is the whole game, and the mode that could hook people (practice) is hidden and pays nothing. |
| **The one-line pitch:** poker hands (Balatro), a slot machine (CloverPit), Breakout (Ball x Pit). | "A daily seeded roguelite" is a format. The toy we own is DOSE, and it is used as a wrapper for pick-one-of-three. |

---

## 5. The fork, and why both branches start the same way

Three standing decisions now conflict:
- **11-22:** feature freeze, work L1 to L7.
- **11-28:** the Trial and Descent redesign, shelved the same day for "ship what we have".
- **12-11:** "I'm down to change the game in any way."

| | Branch A: ship the current game | Branch B: reshape it first |
| --- | --- | --- |
| The bet | The loop is good enough; polish and marketing will find its players. | The one-attempt, lose-at-the-boss shape will lose most players on day 1 however polished it is. |
| What supports it | The craft. The 11-28 call. | The bot numbers in 3.2, Mathew's own 11-25 words ("too much for a daily game; it can be brutal"), and the empty board. |
| What would prove it | Strangers replay the same day and return the next. | Strangers stop after their first death and do not return. |

**The fact that decides between them is how strangers behave, and we have none.** So both branches begin with the same two stages: make the first five minutes fair (Stage 1), then run a cold test (Stage 2). Stage 3 is decided by the numbers, with the thresholds written down now so nobody argues with them afterwards.

**My bet, stated so it can be checked:** Branch B is right, and the smallest version of it is two changes (prominent re-dives and one stop per floor), not the full Trial and Descent. I would build re-dives before the cold test, because they are cheap and the evidence against "one attempt, lose, leave" is already strong. Mathew decides.

---

## Progress (2026-12-12)

Mathew, 2026-12-12: happy with the game as it is; stop iterating on design; make the calls and finish it so it can be marketed. So the fork in section 5 is closed: **ship, do not reshape.** Stage 3B is off the table unless real players say otherwise after launch.

Done on `main` (all gates pass):

- **0.2** the two lines of `main` are merged (origin's fight stages 1 to 4, 160 px bosses, link card and store images; local's sound system and diver drafts).
- **1.1 and 1.2** a first visit opens in the orientation tank, already swimming with an item equipped; its report states the pitch, then today's dossier, DIVE and the pull follow (three taps from the report to the first pick). A first visit from a shared link keeps its link through the tank. The loader stays until the art is in. This overrules viral-loop call 1. A subject with any dive on file is never sent there.
- **1.3** the item file already leads with the Lv1 line highlighted (checked on three items at 375 px). The one line the audit saw clipped (Desperado Dose's "none at full health") is shortened; it was not re-viewed in the browser.
- **1.4** left alone: floor 1's clean plates are the first step of a deliberate depth progression, and the tank is now the first impression.
- **1.5** TRANSMIT reads SHARE on the death card and on home.
- **1.6** three new counts: the tank opened, the depth a ranked run ended on, and DIVE AGAIN presses (`tools/funnel.mjs` shows them). **Not live yet:** the Worker refuses them until its next deploy.
- **1.7** DIVE AGAIN is on the death card, one tap to the dispenser; the board still ranks the first dive.
- **Rarity tables** had stopped at 2026-11-10, so the Anomaly line was off. Rebuilt on the current sim for 2026-12-12 to 2027-01-29 (`node tools/build_rarity.mjs`, about 2.5 minutes a day). Nothing builds them automatically: rebuild after any sim change and before 2027-01-29.
- The push to `main` went live at once (same sim), with `RELEASE` still false.

- **Launch prep (later on 2026-12-12):** the mint-diver app icon is live (Gemini's draft from 2026-12-08); the Worker was redeployed with the new counts (`promote-live`, `worker_only`); `docs/2026-12-12-soft-launch-kit.md` holds the pre-flip checklist, the address decision (saves are per address, so pick it before anyone plays), the token steps, the ten-stranger test and draft post copy.
- **Checked on the live site (2026-12-12, 375 px):** a first visit loads in about 2 s and opens in the tank; skip, the report, the dossier, the dispenser and a ranked dive to the death card all work. The real card (rank line, name prompt, streak) ran 391 px in its 280 px window, so the name prompt and FULL FILE were below the fold. Fixed: the time sits on the depth line, FULL FILE sits beside DIVE AGAIN, the name prompt sits beside the rank. A board under 20 players now shows the place without a percent (it read "Top 100% today · #1 of 1"). The Worker's rollover token is stored; its first real use is the next nightly rollover.
- **Tidy and small ends (2026-12-12):** 0.2b done: the two backups, the recovery folder and patch, the six `deep-end-*.html` prototypes, `_mockpreview` and the loop and prompt files (all untouched since 11-22) moved to `~/daily-lab-archive/2026-12-12/`; nothing deleted. 0.3 done. What's new has update 11. With no board, the result bay's middle key is "dive again" (it sat dead and grey). **Parked by decision:** 3A.1 (one roll per floor, endless without the screen): sim changes, and Mathew wants no more design iteration before launch. **For the public post, not the ten-stranger test:** cache the season board for 60 s and keep fewer replays (`docs/2026-11-23-launch-costs.md`).
- **Later on 2026-12-12:** an unranked death names its killer and has no dead key (left dives again, middle opens the full file); all three keys pressed on the live site. The season board is held for 60 s per isolate (`SEASON_CACHE_MS`, `server/src/board.js`). `.lab-scene` clips so focus can't scroll a scene out of place. Still open from the costs doc: keeping fewer replays (it deletes data, so it waits for Mathew and real volume; about 4 months of room at 1,000 players a day).
- **Released (2026-12-12):** the contact address is `dailylab.help@gmail.com` in `privacy.html` and `terms.html`; `RELEASE = true`; the Worker's `ORIGIN` is the Pages site only. The public build has no dev kit and no Reset run.

Left, in order: the domain (decide before strangers play: saves are per address); Mathew reads the privacy and terms pages; the 15-second clip; then the ten-stranger test in `docs/2026-12-12-soft-launch-kit.md`.

## 6. The plan

Owners: **M** Mathew, **C** a code agent, **G** Gemini art from a brief. Sizes are rough guesses for agent-built work with Mathew's checks in between.

### Stage 0 · Stop and tidy (half a day, C + M)

| # | What | Done when |
| --- | --- | --- |
| 0.1 | Pause the diver cleanup and further sound work until after the cold test. Mathew chose the cleanup and said "do the rest", so this is a change of order for him to approve, not a cancellation. No stranger will judge the game by the specks. A queued Gemini batch restarts when the quota resets (about 23:25 on 12-11); Mathew decides whether it runs. | Mathew has said pause or continue. |
| 0.2 | Merge the two lines of `main` (section 3.5): fetch, merge `origin/main` into local `main`, run all three gates, push. Mathew approves before the push. | `git status` shows nothing ahead or behind; `verify_build` passes; live and `main` name the same sim. |
| 0.2b | Move backups, the recovery folder, the `deep-end-*.html` prototypes and loop logs out of the working tree (an `archive/` folder outside the repo; delete nothing). | The folder is under 400 MB. Mathew approves the move list first. |
| 0.3 | Mark ROADMAP, the launch plan and the daily cut with one line each pointing here. | An agent opening any of them is sent to this doc. |

### Stage 1 · A first five minutes worth testing (3 to 5 days, C)

Each item is a tune or a cut. None adds a system. **Sim** marks a change to the simulation: it needs a new `SIM_VERSION` and ships at a rollover. The rest are UI and ship any time.

| # | What | Borrowed from | Done when |
| --- | --- | --- | --- |
| 1.1 | **A new player's first tap starts play.** Empty profile: skip the dossier and open a 30-second guided floor (swim, the gun fires by itself, dash, grab a pod), then go straight into today's dive. The existing tank is the starting point; cut it to what fits in 30 seconds. | Vampire Survivors and Brotato teach by playing; daily cut step 5 | A test: empty storage reaches a moving diver with one tap and no reading. |
| 1.2 | **The guided floor comes with an item already equipped,** so a new player feels an item work before being asked to choose one. The ranked dive keeps its starter choice (a forced starter would make a first-timer's ranked run differ from everyone else's), now read from the one-line cards of 1.3. | Hades gives the first boon without a menu of unknowns | The guided floor opens no item file; the ranked starter roll is unchanged in the sim. |
| 1.3 | **Item files: one line first.** Lead with the level you are taking, in plain words and real numbers. Lv2 and Lv3 fold behind a tap. Fix the clipped line. RAD and BSL chips stay but shrink. | Brotato and Balatro cards read in two seconds | No item's lead line wraps past two lines at 360 px; a test holds it. |
| 1.4 | **(Sim)** **Floor 1 looks like the game.** Use floor 2's dressed floor from the start, brighten the swarmers against it, and open with a real pack. Art already exists; this is wiring and tuning. | The first screen is the advert | Floor 1's first 10 seconds show at least a dozen enemies and no bare grid. Balance gates still pass. |
| 1.5 | **Plain words on the buttons a new player must press:** SHARE (not TRANSMIT), "Dive 1" for a first dive, the rule line hidden until the player has met a chain. The lab voice stays everywhere else. | | A copy test for the changed words. |
| 1.6 | **The funnel answers the real questions.** Count: seconds from load to first movement (bucketed), the floor each run ended on, a practice or re-dive started after a death, and a second-day open. No personal data, as now. | | `tools/funnel.mjs` prints all four for a day. |
| 1.7 | **(Recommended, Mathew's call) Re-dives.** The practice run on today's seed already exists; it is a small line under the debrief's countdown. Make DIVE AGAIN the main button on the death card (the blank middle key is free) and on home after the dive. **The board still ranks only the first dive.** Re-dives keep a personal best for the day on this device, shown beside the ranked result. They pay no Clearance, as now. | Cruel Dungeon (first run ranked, then practice); Rogule keeps one attempt and has no second mode | The death card's main button starts a re-dive on today's seed; the day's best re-dive shows on home; no server or sim change. |

**Why 1.7 before the test:** every cold tester can only be cold once. If "three minutes, a death, come back tomorrow" is what kills day 1, testing with it tells us only that, at the price of ten testers.

**Why the board stays one attempt:** I first wrote this as "the board keeps your best run" and changed it. Our seed is fully learnable (same picks, same run), so a best-of board would reward memorising the day. Keeping the first dive ranked keeps the board honest, keeps "one dive a day" as the identity, and needs no server change. The research in section 8 reports Dead Cells' designer making the same point about unlimited attempts; I have not checked that quote myself.

**What 1.7 does not fix:** a player who loses the ranked dive still has nothing to show for the day but a personal best. If Stage 2 shows people re-dive but do not return, that is the next thing to look at.

### Stage 2 · Ten strangers (one week, M runs it, C reads the numbers)

- **Who:** people who have never seen the game and owe Mathew nothing. Not friends. Sources: one roguelike community post asking for playtesters, r/playtesters-style exchanges, friends of friends.
- **How:** send only the link. Watch three of them play (in person or a screen recording) without speaking. The rest are read from the funnel.
- **Flip first:** `RELEASE = true`, so testers see the public build. `tests/release.test.js` refuses that until `wrangler.toml`'s `ORIGIN` drops the tunnel and `privacy.html` and `terms.html` have a contact address in place of `[CONTACT]`. So Mathew supplies a contact address and the Worker's `GITHUB_TOKEN` first. The domain can wait.
- **Ask each one question afterwards:** "What is this game? Say it in one sentence."

**Thresholds, set now:**

| Measure | Pass | Fail means |
| --- | --- | --- |
| Reach a moving diver | 9 of 10, in under 30 s | Stage 1 is not done |
| Median floor reached on the first run | 4 or deeper | Early floors are too hard or unclear |
| Play again the same day (re-dive or practice) | 6 of 10 | The loop itself does not pull; go to Stage 3B |
| Open it the next day | 4 of 10 | The daily hook does not hold; go to Stage 3B |
| Can say what the game is | 7 of 10 | The pitch and the first screen need work before any marketing |

Ten people is a small sample, so read these as "clearly yes", "clearly no" or "run ten more".

### Stage 3 · Decided by Stage 2

**3A · They replay and return: finish and launch (2 to 3 weeks)**
1. One stop per floor (daily cut step 2) and endless without the "keep going?" screen (step 4). Both are already specified.
2. L6: the domain, the link preview, the contact address, privacy and terms.
3. L4, cut down: the app icon with the mint diver, the 1200 × 630 preview, four screenshots from floor 4 or later, one 15-second clip. Skip the HUD plate repaint.
4. L7: a one-week soft launch in one community, then the wider post.

**3B · They bounce: reshape, cheapest test first**
1. If 1.7 was not built, build it and test again with ten new people. If it was built and people still do not re-dive, the fight itself is the problem; go to 2.
2. **Longer breath, bigger fights:** one roll per floor, the enemy cap raised, floors 1 to 5 tuned so a casual bot reaches the boss on most days and clears about 40%. The boss becomes a gate that costs hearts, not a wall. This reverses the 11-15 harder-bosses pass on purpose, so it is Mathew's decision, with a ledger entry, and never a loosened bound to hide a regression.
3. **Something to earn that changes play, outside the ranked daily:** the Descent half of the 11-28 doc (unlimited runs, unlocks as wider options). Only if 1 and 2 are not enough.
4. **The Trial** (decide and watch) stays the last resort. It replaces the game people would have been testing, so try it only when the action daily has clearly failed.

### Stage 4 · After launch

Unpark one thing per update, as the launch plan already says. The order comes from what players ask for, not from ROADMAP's phase numbers.

---

## 7. What I would not do

- **Not another art pass.** The art is the strongest part of the game. PixelLab is connected to this session and Mathew has ruled paid art tools out; Gemini through `agy` is enough for the four share images.
- **Not the full Trial and Descent now.** It is a good document and a new game. Test the cheap changes first.
- **Not more items, enemies, bosses or biomes** until strangers ask for them.
- **Not monetisation yet.** There is nothing to monetise until day-2 return is known.
- **Not a native app or Steam page** before the web numbers exist.

---

## 8. Market research

Gathered 2026-12-11 by a research agent. Labels: **press** (reported by press), **company** (the company's own claim), **dev** (a developer's post-mortem), **unverified**. "Snippet" means the number was seen in a search result and the page could not be opened. I have not re-checked these sources myself.

### 8.1 What was found

| Finding | Label | What it means for us |
| --- | --- | --- |
| **Rogule**, a free web roguelike with one shared dungeon a day, one attempt and an emoji share: a 19,000-player day from the Hacker News front page, settling near 2,000 players a day. No monetisation. [Indie Hackers](https://www.indiehackers.com/post/2000-people-per-day-are-playing-rogule-cf104c6362) | dev, snippet | The only standalone daily roguelike with numbers. Its ceiling was the low thousands, and it is turn-based. |
| No action or dexterity-based daily web game was found to have gone viral. Every large daily mode (Slay the Spire, Dead Cells, Spelunky) lives inside a paid game that already had its players. | searched, nothing found | Hand skill in a daily web game is unproven ground. That is a risk and an opening. |
| **Dead Cells** daily: about 7,000 runs a day in 2017 with unlimited attempts; its designer called unlimited attempts "easily abusable" through memorising the level. [Game Developer](https://gamedeveloper.com/design/the-24-hour-ticket-examining-daily-runs-) | press | Keep the ranked board to one attempt (see 1.7). |
| **Krillion** (July 2026): a free browser daily trivia game with a pixel-art underwater theme, score shown as dive depth in metres, and a daily mode officially named "Daily Dive". Its creator claims 6 million daily users. [Euronews](https://www.euronews.com/2026/12/05/krillion-whos-playing-the-online-trivia-game-thats-blowing-up-the-internet), [krillion.me](https://krillion.me) | company, via press | **A real collision.** Our home screen says "TODAY'S DIVE", the big button is DIVE, and the descent card counts metres. A stranger may read us as a Krillion imitator. |
| Daily web hits share: a few minutes, knowledge or logic input, a one-tap result to share, no signup. | pattern across sources | We match on length, share and signup. We differ on input, and most of our players lose. |
| **Survivor.io**: D1 44%, D7 15%, D30 4%. Analysts credit an instant one-thumb start, a fast rise to power, then gear and talent unlocks over days. [mobilegamer.biz](https://mobilegamer.biz/two-months-in-survivor-io-passes-75m-from-37m-downloads/) | press (outside analysts) | The genre's retention leans on power meta. Ours is cosmetic only. |
| **Brotato** sold over 1 million with no permanent stat upgrades, only character, item and difficulty unlocks. | press, snippet | Stat upgrades are optional. Content unlocks did the work, and it is a paid game. |
| No retention data was found for a genre game with cosmetic-only meta. | searched, nothing found | Principle 1 is an untested bet in a free game. |
| **GameAnalytics 2025**, 16,262 mobile games: median D1 about 22%, top quartile just over 30%; median D7 under 4%, top quartile 6 to 7%. No public benchmark for web games. [GameDev Reports](https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game) | press | Stage 2's "4 of 10 return next day" is a top-quartile bar. It is the right bar for a game whose whole premise is tomorrow. |
| **Duolingo** streak experiments: +1.7% 7-day retention from a streak animation, +0.38% daily actives from a second freeze. [Duolingo](https://blog.duolingo.com/how-duolingo-streak-builds-habit) | company | Streaks help at the margin. They do not rescue a first session that fails. |
| **Poki**: the web-exclusive deal defaults to 5 years and covers the open web, Discord and YouTube Playables. **CrazyGames**: non-exclusive, accepts portrait, revenue share through its ad SDK. [Poki](https://developers.poki.com/guide/revenue-deal-types), [CrazyGames](https://docs.crazygames.com/faq/) | company | Launch on our own link first. If a portal, CrazyGames before Poki, and ask Poki about self-hosting before signing anything. |
| A solo web game with 130,000 monthly users earned $1,279.55 in three months from ads on its own site and was restricted by AdSense twice for accidental clicks during fast play. [dev.to](https://dev.to/yitao/post-mortem-how-my-web-game-hit-130k-mau-with-0-marketing-and-survived-an-adsense-ban-883) | dev | Banner ads on an action game are little money and real risk. |
| Krillion's model: free with ads, a one-time $4.99 that removes ads and adds unlimited play and an archive. | press | The cleanest model for us later: a one-time supporter pack (past days' dives, suits). Not before retention is known. |
| Vampire Survivors keeps its free web build on itch.io as a demo for the Steam version. | dev | A paid Steam version later has precedent, with the web daily as the front door. |
| Names: no game called "Daily Lab" or "Off the Deep End" was found. | searched | Both are free. "Daily Lab" is generic and hard to search for. |

### 8.2 What was not found or not searched

- Any developer figure for what share of players use a daily mode.
- Per-play earnings on portals, Patreon or Ko-fi numbers for a daily web game, wishlist conversion from a web build.
- Not searched: Downwell, Dicey Dungeons, Spelunky 2, Puzzmo's numbers, Newgrounds and itch.io traffic, TikTok, and several survivors-likes (20 Minutes Till Dawn, Halls of Torment, Deep Rock Galactic Survivor).

### 8.3 What this changes in the plan

1. **Re-dives stay off the board** (1.7 was rewritten for this).
2. **Move the words away from Krillion before any public post:** not "Daily Dive", and do not lead with depth in metres. The lab, the specimen and DOSE are ours; "dive" and metres now belong to someone with a far larger audience. This is copy, not a redesign, and it fits 1.5. Mathew's call, because "dive" is everywhere in the game.
3. **Set expectations by Rogule, not Wordle.** A good outcome for a standalone daily roguelike is a few thousand daily players. That is a real audience for a solo project and a poor basis for an ad business.
4. **First players:** a Show HN post and one roguelike community are the only channels with a measured result for this kind of game. Do them after Stage 2 passes, not before.

---

## 9. Decisions for Mathew

1. **Re-dives (1.7) before the cold test?** Recommended: yes.
2. **Pause the diver and sound work until after the cold test (0.1)?** Recommended: yes. This includes whether tonight's queued Gemini batch runs.
3. **Who are the ten strangers, and when?** Only Mathew can find them. Everything else can be built around the date.
4. **Is "Daily Lab" the name?** Recommended: decide after the cold test's one-sentence answers. If testers describe it as "the game with the vending machine robot", the name should follow them.
5. **How far to move from Krillion's words** ("Daily Dive", depth in metres; section 8.3). Recommended: change the home label and the share text now, keep DIVE on the button, and decide the rest after the cold test.
