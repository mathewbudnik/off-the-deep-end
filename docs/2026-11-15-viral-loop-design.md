# The loop: fast in, worth sharing, a reason for friends to dive

**Status:** building, 2026-11-15. Mathew's ask: "implement all of these, well, not shabby versions; make the calls; keep going until it's done." He decides fun by playtest, so every number here is provisional.
**Goal:** one sharer brings in about one new player who comes back. Each slice below tightens one step of that loop:

> see a share → tap → **diving in seconds** → a moment worth showing → **share a dare + a replay** → friends dive the same run → compare on **your lab's board** → come back tomorrow.

**Borrowed from:**
- **Wordle:** one shot a day, a spoiler-free share, group chats.
- **Spelunky's daily challenge:** a hard daily, one attempt, and friends compare runs.
- **Vampire Survivors and Balatro:** no tutorial, and builds that look broken.
- **Brotato:** level-ups banked during a wave and spent between waves.
- **Hades:** systems unlock as you earn them.
- **Celeste:** a quiet screen so every tell reads.

## Calls made (Mathew can overrule any)

1. **(Overruled 2026-12-12, completion plan item 1.1: a first visit now opens in the orientation tank, with a skip.)** **The daily dive is the tutorial.** A first visit goes straight to the first pick and the fight, with no form, no signature and no orientation tank first.
   - The first-sighting lines (`hints.js`) and the death lessons already teach in the fight.
   - The intake form moves to after the first dive: "sign to file your autopsy".
   - The orientation tank stays one tap away on home.
2. **No name needed to rank.** A guest is given an account named after their subject number (`Subject_6025`) the first time they dive, and can rename it once on the board. Naming yourself before the dive was the biggest wait in the path.
3. **A replay of today's dive opens after you've dived it.**
   - The link still drops a newcomer straight into today's dive; the friend's run waits behind "dive first, then watch". Seeing the reels first would spoil the daily.
   - Past days' replays are open to anyone.
   - Wordle hides its answers the same way.
4. **Pods are banked, not opened mid-fight.**
   - A pod clips onto the suit and the fight goes on.
   - Its three cards wait for the end of the floor, before the reel.
   - The number of picks, items and builds is unchanged; the fight just stops ~6 fewer times.
5. **The screen earns its layers.** The sim is the same for everyone. Only labels and explanations wait:
   - **Dive 1:** gun, hearts, and item cards with one line and numbers.
   - **Dive 3:** reaction names.
   - **Reaching the boss:** elements against layers. This one is already gated.
   - **First clear:** featured items, the variant name and rarity flourishes.
   - A veteran's saves already qualify for everything.
6. **One callout at a time in the fight.** Banners, toasts and DOSE lines share one channel with a queue. Damage numbers stay; they're feedback, not reading.
7. **No emoji in the share either.** The floor bar uses block glyphs (▰▱), which pass the no-emoji rule.
8. **Metrics are counts only:**
   - shares;
   - link opens;
   - first dives from a link;
   - next-day returns.

   They're kept per day with no personal data, and read through the admin route.

## Slices (in build order)

| # | Slice | Done when |
| --- | --- | --- |
| V1 | **Instant start** | From a fresh first visit, the first pick shows in ≤ 2 taps, and a test walks that path. Intake runs after the first dive. The briefing is off the dive path (home's DIVE opens the first pick). Guests are auto-named. |
| V2 | **The dare share** | The share line names the killer or the clear, the layer, the depth and the time, plus a link to the run. "Practice this dive" and "watch" sit beside share on the autopsy. |
| V3 | **Watch a run** | `?watch=<runId>` plays any passed run in the real renderer, at 1× or 2×. Picks flash as cards, and it ends on "your turn" or "you vs them". A server route serves the log; a run on an old sim says so. Your own last dive is watchable offline from the saved log. |
| V4 | **The clip** | The replay finds the run's best moment (boss kill, closest call or biggest burst) and records ~10 s of it as a vertical video with a title band. On a phone it shares through the share sheet; elsewhere it downloads. |
| V5 | **Friend labs** | "Start a lab" makes a code and an invite link. Joining from a link works before the first dive. The board has a "my lab" tab. Server tables and routes have tests. |
| V6 | **Banked pods** | A pod mid-floor no longer stops the fight. Its pick runs at floor end before the reel. The world tests, determinism and balance gates pass, and the boss skill bots are re-measured. |
| V7 | **Earned screen layers** | `disclosure(history)` returns the stage, and every gated label reads it. A test proves a dive-1 screen shows none of the later labels and a veteran sees all of them. |
| V8 | **One callout at a time** | A callout queue in the fight, with a test that two banners never overlap. |
| V9 | **Counting the loop** | `POST /events` (share, open, link-dive) and next-day return, kept as day counters, plus an admin read route and tests. |

Each slice lands with tests and passes `verify_build`. Server slices also add a migration file. Nothing is deployed without Mathew's OK.

## Built

**V1 instant start (2026-11-15).**
- **First visit:** opens on the briefing, and its DIVE opens the first pick: 1 tap from the link to the dispensary. A returning player takes 2 taps (home's DIVE, the briefing's DIVE).
- **The orientation tank** is never forced now; home's "how to" sticky note still opens it.
- **The intake form** ("ENTER THE LAB") is the way into the lab after the first dive. Signing it marks the profile onboarded and coached.
- **Given names:** a guest is given `Subject_<subject>` at DIVE, or a tailed name if that one is taken, within 3 s, so the first run ranks. The autopsy offers "pick your name", which renames it once.
  - Server: `POST /accounts {given}` and `POST /me/name`.
  - Migration: `server/migrations/2026-11-15-named.sql`.
  - Until the Worker is redeployed with it, a given account simply can't rename.
- Tests: `main-board.test.js` (first visit, given names, intake after the dive), `board-client.test.js` and `server/accounts.test.js`.

**V2 the dare share (2026-11-15).**
- The share now ends on a dare:
  - "beat 3:20?" or "go deeper than +2?" after a clear;
  - "can you break it?" on the boss floor;
  - "can you get deeper?" anywhere else.
- A death says how it ended without naming the strain: "killed by a lunger on deck 3", or "the boss took me on layer 2 of 3". `result.endedBy` comes from the frame tally.
- A death still shows no time, because depth is its score.
- A ranked run's link carries `?r=<runId>` for V3.
- The autopsy's practice button is now "dive today again · unranked" (`?retry`): today's seed on in-memory storage, only once today's dive is filed.

**V3 watching a run (2026-11-15).**
- **`?watch=<runId>`** plays a counted run (passed, verified or abandoned) in the real renderer, from its log, at 1x, 2x or 4x.
  - Each pick (first pick, pod, reel, boss reward, the endless choice) stops play for a card with the three offers and the one taken.
  - "end ›" skips to the end. The end card says how far it got and, if you dived that day, "you … · them …". It offers "YOUR TURN" (today, not yet dived) or "back to the lab", plus "watch again" (replays in place, no reload).
  - The bar sits at the bottom, clear of the HUD.
- **`?watch=mine`** is your own last daily, from a gzipped log saved when the dive is filed (`dailylab:last-log`, ~30 KB). It works offline.
- **`?r=<runId>`** (the share link) saves the run and opens today's dive. Once your dive is filed, "watch the run you were sent" sits on the autopsy, and an `?r=` link after your dive goes straight to the replay.
- **Calls:**
  - Today's run opens only after your own dive; past days open to anyone (call 3).
  - A run dived on an older sim version says so instead of drifting.
  - The tapes keep a week: the day's close deletes chunks of rejected runs and of runs 7+ days old (`REPLAY_DAYS`).
- **Server:** `GET /runs/:id/replay` (`server/src/replays.js`). It needs the Worker redeployed; there is no schema change.
- **Tests:** `replay.test.js` (a recorded run replays to the same result, seek, watchable, pack/unpack, loadReplay, the watch cards), `server/admin.test.js` (the route, chunk pruning) and `board-doors.test.js` (the autopsy's watch buttons).

**V4 the clip (2026-11-15).**
- **"save clip"** on the watch end card (your own dive or a sent one) finds the run's best moment and replays it at 1x. The 10 s are recorded in real time behind a "CLIPPING · 0:07" badge, then a card offers "SHARE CLIP" (the share sheet, on a fresh tap, since it needs one) or "SAVE CLIP" (a download where files can't be shared).
- **The moment** (`src/clip.js bestMoment`, read from the replay alone, so it's the same every time). Ranked like a play of the game:
  1. the boss kill;
  2. the deepest boss layer breaking;
  3. the closest call: down to the last heart and still standing 3 s later;
  4. the biggest burst: the densest 2.5 s of kills, with elites counting triple;
  5. the run's end.

  The clip runs 7 s before the moment to 3 s after it, because the build-up matters more. The scores are provisional.
- **The frame** is a 720x1280 vertical video:
  - a title band ("DAILY LAB · DIVE 021", who, how far, the moment);
  - the fight cropped to fill the middle, with crisp pixels;
  - a foot line: "same dive, your turn · <host>".

  The share text carries the run link (`?r=`). Safari records mp4 and Chrome mp4 or webm, at ~1.6 MB a clip.
- **Calls:**
  - No sound in the clip for now. Canvas capture has no audio track; mixing the WebAudio graph in is a follow-up if playtests want it.
  - Picks during the clip are taken without a card, so the video stays on the fight.
  - A watched run never opens the fight's pause; leaving the tab used to pause it, which froze the recording.
- **Tests:** `clip.test.js` (the moment is deterministic and in range, a boss layer outranks a burst, a short run clamps, skipTo, the frame layout, the words) and `pause.test.js` (no pause while watching). The recorder (MediaRecorder) was checked in the browser: an mp4 of the composed frame.

**V5 friend labs (2026-11-15).**
- **A lab** is a private board for a group: a Wordle group chat or a Strava club, beside the public ranking. Its code is 6 characters with no 0/O/1/I, so it reads aloud and types from a screenshot.
- **Invites:** "INVITE" shares "Join my lab on Daily Lab… Code K7QX2M" with the link `?lab=K7QX2M` (share sheet, else copied).
  - The link works before a friend's first dive: the code waits in `dailylab:lab-pending` and is joined the moment the first DIVE gives them a name. With an account it's joined at once.
  - A code that can't be joined (gone, full, too many labs) is dropped; an outage keeps it.
- **The board's LAB tab** (TODAY · ALL TIME · LAB · MINE):
  - no lab: "START A LAB" and a join-by-code box;
  - in a lab: whose lab, how many dived today, the members' runs ranked like the board, and "still to dive: ana, Zed" (a Wordle group's nudge);
  - INVITE, "+ lab" (start or join another) and leave;
  - several labs show as code chips.

  Tapping a row watches that run (V3, which still holds today's runs until your own dive).
- **Calls:**
  - 50 members a lab, 5 labs an account.
  - Anyone with the code can join, and the lab stays when its owner leaves; the last one out closes it.
  - The board opens on TODAY as before.
- **Server** (`server/src/labs.js`): `POST /labs`, `POST /labs/:code/join`, `POST /labs/:code/leave`, `GET /me/labs`, `GET /labs/:code/days/:day/board`. Tables `labs` and `lab_members`; migration `server/migrations/2026-11-15-labs.sql`.
- **Tests:**
  - `server/labs.test.js`: make, join, leave, limits, the board's members only, waiting, run ids, schema and migration;
  - `board-client.test.js`: the client calls and errors;
  - `lab-board.test.js`: the words and the tab's flows;
  - `main-board.test.js`: an invite joins now, or after a guest's given name.

**V6 banked pods (2026-11-15).**
- **On floors 1–5** a pod you swim into clips onto the suit (a thump, and a pod marker with "x2" after the level in the HUD), and the fight goes on. A won event pick banks the same way.
  - At the floor's end, after the clear breather, each banked pick opens in the order collected, then the reel. This is Brotato's between-waves shop.
  - A card that an earlier banked pick maxed is left out; a pick with nothing left is logged as a skip.
  - Death loses what's banked.
- **These still open at once:** the boss floor (a lifeline; today no pod or event pick lands there), endless (it rolls floors with no breather and lands one pod a floor, so banking saves nothing) and the orientation tank (its script teaches the pod's cards on the spot).
- **Measured** (first-offer bot, 40 days, with/without banking):
  - mid-fight stops a run: 5.4–6.2 → 0;
  - average depth: 5.25 → 5.00 (tells bot 5.53 → 5.20);
  - reaching the boss: 28 → 24 of 40 (32 → 27);
  - clears: 2 → 4 (9 → 13).

  Floors 2–5 got slightly harder, because power lands at the floor's end and the 1.5 s grace after a mid-fight pick is gone. Boss kills rose for some bots, probably because each reel is now drawn after that floor's picks. The benchmark's kills fell 4917 → 4609.
- **`tools/boss_skill.mjs`** (28 days x 2 seeds, banked vs not):
  - ace 39% → 32%;
  - gamer 33% → 24%;
  - casual 5% → 11%.

  With ~50 runs each this is close to noise, but it leans harder for skilled players. If playtests say floors 2–5 bite too much, the first lever is a short grace when a pod clips on.
- **Fixtures re-picked** for the new balance (no bound loosened): runlog's endless run (harness seed 3), checks' fast endless run (2026-10-21 seed 1), verify-board's floor-6 cut (seed 9) and its boss kill (2026-10-07). The KILL scan now runs with the recorder on, because it snaps dt and the stick.
- **Copy:** the first-pod hint now reads "Swim into a pod: its pick opens when the floor ends".
- **Tests:**
  - `game.test.js`: banked then opened before the reel, order, maxed cards, all maxed, death loses them, endless grace;
  - `pods.test.js`: banked on floors 1–5, at once on the boss floor, in endless and in the tank;
  - `challenges.test.js` and `rhythm.test.js`.

  `SIM_VERSION` is restamped.

**V7 earned screen layers (2026-11-15).**
- **`src/disclosure.js`:** `disclosure(history, { deepNow })` reads the saved dives and returns the stage (`first`, `regular`, `boss`, `cleared`) and one flag per gated label. Every gated label reads it; the sim never does, so the run is the same for everyone.
- **What waits:**
  - **Dive 3 (two dives filed):** reaction names. The first-reaction banner in the fight and the reaction list on the autopsy wait; the reactions still fire and are still found. The share card only ever showed a count.
  - **Reaching the boss** (any saved dive, or this one): elements against layers on the autopsy and the reel. This was already gated by `metBoss`, which now reads `disclosure`.
  - **First clear:** the briefing's featured items, the boss variant's name on the entrance card (the strain and its layers always show) and the Anomaly class on the autopsy and the transmit text.
- **A veteran** with a clear on file sees everything, exactly as before. `ALL` is the everything-shown flag set for tools.
- **The variant flag** is set at boot and again at every DIVE, so a first clear shows it on the next dive without a reload.
- **Tests:** `disclosure.test.js` covers the stages, and a dive-1 vs veteran autopsy, briefing and boss card, plus checks that `main.js` wires each gate and `world.js` never reads it.

**V8 one callout at a time (2026-11-15).**
- **`src/ui/callouts.js`:** one channel for the fight's reading. The reaction banner and the first-time toasts both go through it: one shows, the rest wait in line, and a banner goes ahead of a waiting toast. This is Hades' queued boon and objective notices.
- **The canvas comes first:**
  - **Hold:** nothing new shows during a cue card (floor, event, clear, break, entrance, kill), the boss warning, a boss attack or the death.
  - **Cut:** a callout already up when a cue card, the kill or the death starts is taken down. It goes back to the front of the line and shows again whole once the beat ends.
  - The wait behind a beat doesn't count toward going stale, so an event's toast now follows its 0.5 s card instead of sitting under it.
- **The toast moved up** from 14 px to 36 px off the bottom, clear of the PRACTICE · UNRANKED tag it used to sit on.
- **Unchanged:** damage numbers (feedback, not reading) and the canvas's own beats, which the sim already runs one at a time through `world.cue`. DOSE only speaks in the dispensary, never in the fight.
- **Tests:** `callouts.test.js` covers two banners never overlapping, a banner ahead of a toast, hold and cut, `screenBeat` and `screenCut`, and the hint queue sharing the channel. A whole bot run (2026-11-14, six reactions, every hint fresh) checks every frame: never two callouts up, and none over a cue card, the kill or the death. `hints.test.js` still passes unchanged.

**V9 counting the loop (2026-11-16).**
- **What's counted, per board day** (`src/counts.js`):
  - shares: `dare` (the autopsy's TRANSMIT), `clip` (shared or saved) and `invite` (a lab invite sent);
  - link opens: `r`, `lab` and `watch` (your own `?watch=mine` isn't a link);
  - a device's first dive ever after arriving by a link, credited to the link that brought it, even days later;
  - daily dives, and next-day returns (a dive by a device that dived the board day before).

  Daily dives were added as the return rate's denominator.
- **Counts only.** A device sends each (day, kind, src) once, so a count reads as "devices that did it". This is Wordle's set of numbers: shares, opens from a share, and who came back. A practice, the tank, `?sim` and `?dev` count nothing; a watched replay counts its link and its clip.
- **Server** (`server/src/counts.js`):
  - `POST /counts {kind, src}`: no account; the server stamps the board day.
  - At most 20 of one (kind, src) a day from one network, keyed by the same salted hash as the ranked cap, never an address. Closing a day deletes that day's and older cap rows.
  - `GET /admin/counts?days=14` (admin token, cap 90) returns each day's counts and its return rate (returns ÷ the day before's dives).
  - Migration: `server/migrations/2026-11-16-counts.sql`.
- **Tests:** `counts.test.js` covers the kinds, `prevDay`, `linkSource`, once a day across reloads, returns, link dives (only a first dive ever, credited to the first link), throwing storage and send, and the `main.js` and clip wiring. `server/counts.test.js` covers counting by board day, bad bodies, the network cap, the admin read and its return rate, the token, the close cleanup, and schema and migration.

All nine slices are built. Going live needs the Worker redeployed with three migrations: named, labs and counts (server/README.md, "Viral loop").
