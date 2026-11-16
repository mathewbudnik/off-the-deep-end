# Game audit: what stands between Daily Lab and a mainstream daily

**Status:** provisional. Written 2026-11-15 by Claude at Mathew's request ("be brutal, then fix"). Mathew decides by playtesting.

**How it was done**
- `node tools/verify_build.mjs`: 1522 tests pass, benchmark 10/10.
- `node tools/playtest_report.mjs`: 2246 bot runs (`docs/playtests/2026-11-15-playtest-report.md`).
- A per-strain run: 28 days, two strategies, three seeds (table in §2).
- The game played at 375×812 in the built-in browser: intake, orientation start, home, briefing, dispensary, a floor-1 and floor-2 fight, death, autopsy, debrief, archive.
- **Limit:** the browser pane ran hidden, so the fight was steered by the harness autopilot and seen in screenshots. Nothing here judges game feel, sound or the boss fights by hand. Those still need a phone.

## 1. Fixed in this pass

| Fix | Why it mattered | Where |
| --- | --- | --- |
| The debrief has a practice door: "practice tank is open ›" | A first dive can end on floor 2 in 45 s, and the only button was "back to lab" with a 22-hour countdown. Spelunky 2 and Slay the Spire both leave a run open beside the daily. | `src/ui/result.js` `onPractice`, `src/main.js` `toPractice` |
| Art is cached per build | `loadAssets` stamped every URL with `Date.now()`, so each visit downloaded all 569 sheets (5.2 MB) again. The key is now the deploy's `/__build` hash. | `src/render/assets.js` `bustFor` |
| A shared result ends with the game's link | The share text had no link, so nobody who saw one could play. The link is the page's own address, on a deployed https host only. | `src/ui/result.js` `withLink`, `src/ui/sharecard.js` |
| The item file's element chip reads NANO, not NAN | "NAN" on a card reads as a broken number. | `src/ui/dispensary.js` `ELEMENT_TAG` |
| A favicon, a description and link-preview tags | The tab had no icon (a 404 on every load) and a pasted link showed nothing. | `index.html` |

Tests: `tests/board-doors.test.js`, `tests/render.test.js`, `tests/ui-text.test.js`, `tests/copy.test.js`. No sim file changed, so `SIM_VERSION` stands.

## 2. Not fixed: needs Mathew's call or a phone

Ranked by how much each one costs a new player.

1. **The daily's difficulty depends on the weekday.** Bot kill rate of the boss, for runs that reached it:

   | strain | weekday | boss killed |
   | --- | --- | --- |
   | prism_core | Wed | 84% |
   | sentinel | Mon | 78% |
   | dread_maw | Thu | 43% |
   | vector | Sat | 42% |
   | pyroclast | Fri | 41% |
   | hive_mother | Tue | 24% |
   | rime_stalker | Sun | 5% |

   Part of this is the bot: `src/harness.js` `dodge` reads the tells of the Warden, the Lens and the tentacles only, so it walks into the four newer bosses.

   **Update (same day): the bot now reads every boss.** `bossTells` in `src/harness.js` reads what a player sees:
   - the four newer bosses: marked spots, self-centred blasts, the prowl line, the wires and the blink mark;
   - the Hive Mother's sacs, gulp, burrow ring and bloom, and its sweep, which it dashes through as the arm arrives;
   - every boss: it keeps off the body.

   It is opt-in: `autopilot(world, podWant, { tells: true })`, `simulateRun(..., { tells: true })`, and the default in `tools/playtest_report.mjs`. Tests: `tests/bot-tells.test.js`. With it, the same 28 days, two strategies and three seeds give:

   | strain | weekday | blind bot | reading bot |
   | --- | --- | --- | --- |
   | rime_stalker | Sun | 5% | 100% |
   | prism_core | Wed | 84% | 84% |
   | sentinel | Mon | 78% | 83% |
   | pyroclast | Fri | 41% | 59% |
   | dread_maw | Thu | 43% | 57% |
   | vector | Sat | 42% | 53% |
   | hive_mother | Tue | 24% | 38% |

   What it says:
   - **Sunday was never hard.** Rime Stalker's 5% was the bot. Read properly, it is the easiest boss, and probably too easy: its punishes are short and its spikes and blink are easy to leave.
   - **Tuesday is the hard day.** The sweep cost 71 of the bot's ~137 Hive Mother hearts before it learned to dash through. From the strafe range, a 240-long half-disc can be neither outrun nor got behind in its 0.9 s tell, so the dash is the only answer and the game never teaches it. After that, most hearts are lost touching its body right after a move ends (about 2 a fight). That may be the bot, or the punish window closing on a diver who stepped in to shoot. Check it on a phone.
   - **The spread is still 38% to 100%.** A daily game wants every weekday within reach of the others.

   **The balance gates still use the blind bot.** With the reading bot, `tests/balance.test.js` fails its upper bounds (synergy clears 58% against a 45% cap, random 23% against 15%, median items 12 against 11). The bounds were set against a bot that walked into four bosses. Mathew decides whether to move the gates to the reading bot and re-set the bounds, or to retune the bosses.

2. **Item power is spread too wide.** As a forced first pick, Immortal Meat Pact clears 95% and Desperado Dose (a common) 80%, against an 18% baseline; thirteen items clear 0%. Desperado is Mathew's 2026-11-12 call, so it stays. The dash cards at the bottom are partly the bot's weak dashing. Glass Cannon Heart (median floor 3), Prism Splitter and Slip Wake look weak for real.

3. **No offline and no service worker.** The manifest makes the game installable, but an installed copy with no signal shows nothing. ROADMAP Phase 6 already lists it. A network-first worker for code and cache-first for the stamped art would do it without risking a stale sim.

4. **The game starts 1.5 s after boot whether or not the art has arrived** (`settleOrTimeout(..., 1500)` in `main.js`). On a cold phone on mobile data the first screens can draw placeholders.

5. **Events are lopsided for the bots:** GUARD THE DRONE is won 8% of the time; VENT 100%, FRENZY 96%, ELITE 96%. A reward that is always won is not a decision.

6. **Endless bosses turn into walls.** A god-mode mythic build needs over 90 s on the tier 16 and 21 bosses. The ledger in `src/waves.js` has fought this before; it is back.

7. **The HUD's event goal is 12 px text in the top-left corner**, in the one moment the run asks for a second decision. Worth a phone look.

8. **Smaller things seen**
   - Intake: BEGIN DIVE overlaps the CLEAR button and the footer line once it appears.
   - Debrief: the middle key is a blank grey button when the board is off.
   - Full file: "Layers cracked · depth 1 · – · –" beside "Lab depth 2/6" reads as a contradiction.
   - `index.html` loads Jersey 10 from Google Fonts; every other font is in `assets/fonts`. Offline, the loader and HUD fall back to a system font.
   - Only three of the seven bosses have their own music track (`BOSS_TRACKS`).
   - The share card prints `dailylab.app`; the live site is on Pages. `og:image` waits on the final address.
   - ECLIPSE never fired in 10 forced runs (it shares its pair with PHANTOM QUAKE).

## 3. What is already at the bar

Said so the next pass does not redo it: the dispensary, the intake form, the home lab, the briefing dossier, the archive and the autopsy are finished-looking screens. Pause, settings, the career, the share card and run verification exist. The test suite and the bot tools are better than most shipped indie games have.
