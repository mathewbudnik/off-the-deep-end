# Polish audit: Daily Lab against published roguelites

**Status:** provisional. Mathew decides by playtesting. Written 2026-11-11.
**Ask (Mathew):** the game feels like it's lacking everywhere next to Hades, Dead Cells, Balatro and Vampire Survivors. Settings are missing, the menus feel flat, and the board is hard to find. He wants a heavy pass that amplifies everything, then a cleanup of the whole game.

**What this builds on:**
- `docs/2026-11-02-quality-plan.md` §3 graded each pillar A–D. It never covered menus, settings or transitions.
- `docs/ROADMAP.md` §3 and Phase 6 list what's missing: the settings screen, install and offline, accessibility.

This audit doesn't redo either. It plays every screen as a phone player, compares each one with the screen a published game puts in the same place, and ranks what to add first.

**Out of scope:**
- Skins are designed in `docs/2026-11-10-diver-skins-design.md`.
- Items, bosses and balance have their own docs.
- Endless pods have no FLUSH yet. Playtesters noticed, and it's tracked with the dose work.

**How it was played:** a fresh `localStorage` at 375×812 in the built-in browser on 2026-11-11. I signed the intake, skipped orientation, opened home, the briefing and the dispensary, fought, died on floor 1, and opened the autopsy, the after-dive home, stats, the archive and the personnel file. The board was off locally, so I read it in `review.html?view=board`. The code was read alongside.

**Citations** are from memory of the shipped games, not re-checked for this doc. Treat them as pointers to look at, not as quotes.

---

## 1. Ranked gaps (phone playtester impact)

Ranked by how many playtesters hit it, times how much it hurts. The fixes are the slices in §4.

| # | Gap | Who hits it | Why it ranks here | Slice |
|---|---|---|---|---|
| 1 | **No pause.** There's no pause button, no pause menu, and no "tap to resume" after the phone sleeps. Hiding the tab freezes the loop (rAF stops, `dt` is clamped to 0.05), but on return the fight resumes at once, mid-swarm. | Every phone player who gets a notification, a call or a sleep timer during a one-attempt daily | One attempt a day plus no pause means a lost daily feels like the game's fault | P1 |
| 2 | **No settings.** Two floating buttons, `FX` and `♪`, are all there is: one mute, no volumes, no haptics switch, no shake switch, no numbers switch. They float over every screen, and in a fight they cover the boss-layer slots and the timer. | Everyone; anyone playing in public or in bed | Every published game has these; their absence reads as "prototype" | P2 |
| 3 | **The board is hard to find.** On home it's an underlined "board" at top-left, beside the BUILD line. The autopsy has no board button, only a rank line when the board is on. Worse, after the dive the home monitor is labelled "TODAY'S SUBJECTS ▲YOU", which promises the board, but it opens personal stats. | Every playtester after their dive, which is exactly when they want the board | The board is the daily's reason to compare and come back | P3 |
| 4 | **Hard cuts and silent menus.** Every screen change is `scene.destroy()` then `createScene()`, with no transition. Home, intake, career, archive and board buttons make no sound and give no haptic. | Every screen change, about 15 per session | The cheapest "feels like a real game" win, and it touches everything | P4 |
| 5 | **The autopsy is static.** Stamp, stickers and the Clearance bar animate once. Nothing counts up. It doesn't say what killed you, it has no damage-by-item table and no board placing, and it leaves a dead gap above Dr. V's note. | Every run ends here | It's the screen people screenshot and share | P5 |
| 6 | **Home is flat.** The diver is a still image. Bubbles and the cursor blink are the only motion. Nothing reacts to touch, and there's no sign of other players. | Every session starts here | First impression, and the home of the board and settings doors | P6 |
| 7 | **The intake is a still sheet.** The check boxes never get ticked. ADMITTED fades in by opacity, with no thump. The SIGN HERE flag stays after signing, the pen sprite never moves, and ENTER pops in. | Every new player, once | It's the first 30 seconds; Mathew likes it and wants it alive | P7 |
| 8 | **The briefing is off-style.** It's drawn in the game-canvas kit, not the lab's paper-and-CRT art, with the bottom half of the phone empty. | Every dive | It breaks the one-art-direction rule (quality plan P9) | P8 |
| 9 | **Small bugs and drift** that a playtester notices (list in §3.4). | Scattered | Cheap; they make the game look unfinished | P9 |
| 10 | **No credits, no about, no version shown to players.** Accessibility is partial: no colour-blind cue yet (ROADMAP 0.5), no text size, no flashing switch. | Few at once, but release-blocking | Needed before calling it published | P10 |

---

## 2. Per screen

Each entry has three parts:
- **Has:** what Daily Lab shows today.
- **Published:** what a published game shows in the same place.
- **Gap:** what's missing between the two.

### 2.1 Intake (`src/ui/intake.js`, first run)
- **Has:**
  - A canary carbon form in an in-tray, with the subject number and date.
  - Five arrangement lines with empty tick boxes, and an operating note.
  - A finger signature, where length of ink signs it.
  - A faded ADMITTED stamp, an ENTER THE TANK button, and Dr. V's sticky note.
- **Published:**
  - **Papers, Please:** every document is physical. You drag it and stamp it, and the stamp thumps with sound and ink.
  - **Inscryption:** the opening has you handle objects on the desk.
  - **Hades:** the first minute is a short, voiced scene that drops you straight into motion.
- **Gap:** the paper never answers your hand.
  - The tick boxes should tick, one per tap or as you sign.
  - The stamp should slam with sound, haptic and ink spread.
  - The pen should lift off the desk and follow your finger.
  - The form should slide out of the tray on entry, then tear off and get filed (or posted into the tank) on ENTER, carrying you into the next screen.
  - The SIGN HERE flag should peel off once signed.

### 2.2 Home (`src/ui/home.js`)
- **Has:**
  - Lab art with the title and subtitle.
  - A tank with the diver as a still sprite, rising bubbles, tally marks and the plate (opens the personnel file).
  - The notebook, the stats monitor, the practice tank (locked before the dive), and the CRT console with a blinking cursor.
  - The DIVE button, a "how to?" sticky note, and the floating FX and ♪ buttons.
  - After the dive: a nixie countdown, VACANT, the filed specimen paper and TRANSMIT FILE.
- **Published:**
  - **Hades:** the House of Hades is the menu. Characters idle and talk, you walk to things, and every station animates and has a sound.
  - **Dead Cells:** the title screen is the Prisoner in a cell, with idle motion, torch flicker and ambient sound.
  - **Balatro:** the main menu has a living swirl background, cards that tilt toward the cursor or finger, and a click and wobble on every button.
  - **Spelunky 2:** the daily challenge entry shows the daily's leaderboard right there.
- **Gap:** life and doors.
  - The diver doesn't idle: no breathing, no glance at your finger, no tap-the-glass reaction.
  - Lights don't flicker, the monitor doesn't scroll, and nothing makes a sound.
  - The board door is a link-sized word. The home doesn't show today's top subjects.
  - The FX and ♪ buttons sit on the art instead of in it.

### 2.3 Briefing (`src/ui/briefing.js`)
- **Has:**
  - "DIVE #16", the subject versus a "?" specimen box, and the strain name.
  - A SPECIMEN FILE toggle with three "?" layer slots and the reel colours.
  - The Gun of the Day card and a DIVE button.
  - It's drawn in the canvas-UI kit, and the lower 40% of the screen is empty.
- **Published:**
  - **Hades:** the boss intro card, a full-bleed name with a sting.
  - **Slay the Spire:** the daily climb screen lists the day's modifiers on one panel, beside its leaderboard.
  - **Balatro:** the blind select puts the boss blind's card in front of you with its rule.
- **Gap:**
  - The screen should be a lab document, a pinned dossier on the clipboard that matches intake and the autopsy.
  - It needs a reveal beat (the strain's silhouette under a sheet, a stamp, a sting).
  - The empty half of the screen should hold today's board top 3 and your streak.

### 2.4 Dispensary and reel (`src/ui/dispensary.js`)
- **Has:** the richest screen in the game.
  - An animated machine with a talking head, quips, a pull-and-hold handle, cracking vials and haptics.
  - FLUSH rerolls and cards with real numbers.
  - An inspect panel with level progression.
- **Published:**
  - **Balatro:** shop and booster packs. Cards wobble under the finger, juice on hover, a sound per card.
  - **Hades:** boon select with a god portrait and voice line.
- **Gap (small):**
  - The inspect panel says "DOUBLE-CLICK TO TAKE" on a phone; it should say "tap again".
  - The handle needs a visible "hold" affordance for first-timers. A quick drag did nothing in my test until a held pull.
  - Otherwise this is the bar the other screens should reach.

### 2.5 Fight HUD (`src/render/`, `src/main.js`)
- **Has:**
  - Hearts, LAB DEPTH n/6, Lv, the timer, three boss-layer slots and the dash cooldown bar.
  - Damage numbers, hitstop, shake, and a reduce-FX path that also switches on by itself when the machine struggles.
- **Published:**
  - **Vampire Survivors:** a pause button top-right. Pausing shows your weapons and passives with levels.
  - **Brotato (mobile):** pause shows stats and items, with a big RESUME.
  - **Hades:** pause shows Resume, Codex, Boon info and Settings.
- **Gap:**
  - There's no pause and no build view mid-run.
  - The FX and ♪ buttons overlap the layer slots and timer (seen at 375 px).
  - The HUD text is small (about 11 px) at the top-left, far from the thumb, which is fine for read-only info.

### 2.6 Pause (does not exist)
- **Published:**
  - **Vampire Survivors and Brotato:** auto-pause when the app goes to background, then resume on tap.
  - **Hades:** a pause menu with Resume, Codex, Settings and Give Up.
  - **Spelunky 2 daily:** pausing is allowed. The run is one attempt, but the clock that ranks you is game time.
- **Gap:** the whole screen is missing (P1).
- **Why the daily stays fair:** the ranked time is `world.runTime`, the sum of simulation steps. A pause that stops stepping changes nothing in the run or its replay.

### 2.7 Death beat and autopsy (`src/ui/result.js`)
- **Has:**
  - TERMINATED stamps in, with a strain polaroid, Lab depth, layer checkboxes and a handwritten counter line.
  - Item stickers slap on, then the Clearance receipt and a bar that fills.
  - Dr. V's note, the streak and countdown, and a "full file" toggle (layers cracked, time, kills, weapon).
  - TRANSMIT, back to lab, and Reset (playtest only).
- **Published:**
  - **Hades:** death drops you through the Styx into the House. Run stats show on the pause screen, and the Codex fills in.
  - **Dead Cells:** the death screen counts cells and gold lost, shows the killer, then the run time.
  - **Balatro:** the run-over panel lists best hand, most played hand, cards played, rounds and the seed, with a big New Run button. Score numbers count up with a ticking sound and screen jiggle.
  - **Vampire Survivors:** the results table lists every weapon's damage, time held and DPS. Players screenshot this table.
  - **Wordle:** the result modal has a stats histogram, a countdown and Share.
  - **Spelunky 2 daily:** the leaderboard is shown right after death, with your row highlighted.
- **Gap:**
  - **Nothing counts up.** The receipt should tick line by line with a sound per line, the total should roll, and the level bar should fill with a rising tone.
  - **No killer.** "Terminated by: lunger, floor 4, 0:47 in", with the enemy's sprite.
  - **No damage table.** Per item, its share of the damage. Combat events already carry `source`, so this needs no sim change.
  - **No board button.** The placing should be a stamped, tappable line (#412 · top 30%) that opens TODAY with your row highlighted.
  - **A dead gap** above Dr. V's note on a short report.

### 2.8 After-dive home and stats (`src/ui/stats.js`)
- **Has:**
  - A CRT records screen: dives, cleared %, streak, best, a depth histogram, the last 28 days and the specimen record.
  - [N] [S] [L] keys and two decorative knobs.
- **Published:**
  - **Wordle:** a stats histogram with your bar highlighted.
  - **Hades:** the Fated List and the Codex.
- **Gap:**
  - It opens from a monitor labelled TODAY'S SUBJECTS (misdirect, §1 #3).
  - The knobs do nothing, though they're the natural diegetic home for volume.
  - A floor-1 death is binned as FL2 (bug, §3.4).

### 2.9 Archive (`src/ui/archive.js`)
- **Has:** four tabs of jars, dark "?" until found, a count, pages, and tags on tap.
- **Published:**
  - **Hades Codex:** entries fill in with a chime and a "new" pip.
  - **Balatro collection:** cards wobble and show real numbers.
- **Gap:**
  - No "new" marker for a fresh find.
  - No sound or animation when a jar is opened.
  - The ROADMAP Phase 2 (depth, Bestiary) already covers content.

### 2.10 Personnel file (`src/ui/career.js`)
- **Has:** Clearance, the rank, a bar, the title, a suit grid, "?" feats and the service record.
- **Published:**
  - **Hades:** cosmetics are previewed on the character.
  - **Balatro:** unlocks pop with a card flip.
- **Gap:**
  - Picking a suit changes only a small portrait. The diver in the home tank should change, with a beat.
  - "1 days" (§3.4).

### 2.11 Board (`src/ui/board.js`)
- **Has:** TODAY, ALL TIME and MINE tabs, ranked rows with a suit chip and title, your row pinned at the bottom, search, and Back.
- **Published:**
  - **Spelunky 2 and Slay the Spire daily:** a plain list is normal, but it sits inside the game's frame.
  - **Balatro:** has no board.
- **Gap:**
  - It's the only screen in plain monospace on flat dark, with no lab art and no sound.
  - The pinned own-row should scroll to and flash your place in the list.

### 2.12 Final choice and endless (`src/ui/final.js`)
- **Has:** a NEUTRALISED stamp, the clear time, DIVE DEEPER and FILE THE REPORT.
- **Gap:**
  - The stamp needs a slam, a sting and a beat.
  - Endless pods have no FLUSH (known, tracked elsewhere).

---

## 3. Missing systems

### 3.1 Settings (none today)
The published floor, each item with where it's from:

| Setting | Seen in | Daily Lab today | Notes |
|---|---|---|---|
| Music volume, SFX volume (separate) | Hades, Dead Cells, Balatro, Vampire Survivors | one mute for everything | two sliders; `audio.js` already has a music bus and SFX calls |
| Haptics on/off | Vampire Survivors mobile, Archero | follows reduced motion only (`dispense-audio.js`) | |
| Screen shake slider (0–100%) | Balatro, Dead Cells, Hades | none (only reduce-FX) | |
| Reduced effects / flashing off | Hades "reduce flashes", Dead Cells | the FX- toggle | keep it, and move it into settings |
| Damage numbers on/off | Vampire Survivors | none | |
| Colour-blind symbols always on | Balatro high-contrast cards | none (ROADMAP 0.5) | |
| Left-handed controls | (mobile twin-stick convention) | swim is left, dash is right | mirror the halves |
| Text size | Dead Cells, Hades | none | lab scenes are fixed art, so scale only the paper text |
| Credits, version, reset data | all | BUILD line on home (playtest only) | |

**Placement (provisional):**
- A **maintenance panel** on home: a fuse box or the stats CRT's knobs. **Hades** puts every system into the House as an object, and **Papers, Please** keeps settings on a booth-side panel.
- In a fight, settings open from the pause sheet.
- The floating FX and ♪ buttons go away.

### 3.2 Pause
- Pause button top-right, in the corner the FX and ♪ buttons now take.
- Auto-pause on `visibilitychange` hidden, then "tap to resume" with a 3-2-1 lead-in. **Vampire Survivors** pauses with no lead-in; **Brotato** and **Enter the Gungeon** count you back in.
- The sheet shows:
  - RESUME, big;
  - BUILD: every item with its level and real numbers, reusing the dispensary inspect copy;
  - SETTINGS;
  - LEAVE: in the daily, a confirm says this files the run as is, like **Hades**' Give Up.

### 3.3 Juice and transitions
- **One transition** used everywhere. **Hades** uses an ink wipe; **Dead Cells** fades to black with an audio swell. Proposed: a lab shutter (a 250 ms metal blind down, swap, up) with a clunk.
- **Press feedback** on every lab button: a 2 px press, a click sound and a 10 ms haptic. **Balatro** does this on every button.
- **Count-ups** for any number that means progress (receipt, Clearance, kills), with a rising tick. These are Balatro's chips × mult.
- All of it respects reduced motion and the shake and haptics settings.

### 3.4 Cleanup list (bugs and drift seen in play)
- A floor-1 death files as FL2 on the stats screen (`journey.js` `depthCounts` floors the bucket at 2), while the autopsy says depth 1/6.
- "1 days" on the personnel file (`career.js` Longest streak).
- "DOUBLE-CLICK TO TAKE" in the dispensary on a phone.
- After the dive, the "tmrw: …" teaser on home is hidden under the specimen paper.
- On-screen naming drifts: the intake says "mutation" and "tiers", the autopsy "MUTATIONS LOGGED", the archive "mutations", and the docs and dispensary "item" and "floor". Pick one player-facing word per thing.
- The FX and ♪ buttons overlap the HUD's layer slots and timer.
- In playtest builds, the DEV button covers the archive's "back to lab".
- After the dive, the home monitor's "TODAY'S SUBJECTS" label opens personal stats.

### 3.5 First-run flow
- **Today:** intake, then the orientation tank with notes ("skip orientation"), then home, the briefing, the dispensary and the fight.
- **Published:**
  - **Hades:** the first run *is* the tutorial, with no skippable tank.
  - **Balatro:** the first run shows a few contextual pop-ups, then never again.
- ROADMAP 0.4 (S8) owns this. From the polish side, the orientation to home step needs the shared transition and the "admitted" beat (P4, P7).

### 3.6 Sound on UI
- Today the UI has the dispensary's full sound design, the reel tick and lock, and a stamp on the autopsy. Every other screen is silent.
- **Needed:**
  - a UI sound kit (press, open, close, page, tick, stamp, error);
  - ambience per room: a lab hum on home, CRT whine on stats, paper rustle on the intake.
- `audio.js` can synthesise these the way it does hits. No new assets are needed for a first pass.

---

## 4. Slices

Each slice must:
- land with tests;
- pass `verify_build.mjs`;
- add or update a view in `tools/review-views.mjs` with its renderer in `tools/review.js`;
- name a phone playtest target.

None of them touch the sim, offers or balance. Order is the rank in §1, but P4 is the toolkit the later "alive" slices use, so it can go first if two people work at once.

### P1 · Pause and auto-pause
- **What:**
  - A pause button in the top-right (replacing ♪ and FX in fights).
  - `visibilitychange` hidden pauses; returning shows "tap to resume" and a 3-2-1.
  - A pause sheet with RESUME, BUILD (owned items, levels, real numbers), SETTINGS (stub until P2) and LEAVE with a confirm. LEAVE files the run through `finish`; a new `game.forfeit()` is the only `game.js` change.
- **Borrowed from:** Vampire Survivors, Brotato, Hades.
- **Tests:**
  - Paused frames don't call `game.step`, and `world.runTime` doesn't advance.
  - A replay of a run paused mid-fight matches one that wasn't.
  - Forfeit produces the same result shape as a death.
  - Auto-pause fires on hidden.
- **Review views:** `pause-sheet` (a mid-run build) and `resume-countdown`.
- **Playtest:** lock the phone mid-floor-3, unlock, and you aren't hit before you're ready.

### P2 · Settings
- **What:**
  - A `src/settings.js` store: music, sfx, haptics, shake, reduce effects, damage numbers, left-handed, colour-blind symbols. It's local and later syncs with ROADMAP 1.5.
  - A settings sheet in the lab's paper style, opened from a home maintenance panel and from pause.
  - Remove the floating ♪ and FX buttons. Wire music and sfx gain, `createBuzz`'s enabled flag, the shake multiplier and `showNumber`.
- **Borrowed from:** Balatro, Hades, Vampire Survivors (see §3.1 table).
- **Tests:**
  - Defaults and migration from the old mute and FX keys.
  - Every setting reaches its consumer: shake 0 gives a zero offset, haptics off means no `vibrate`, numbers off spawns nothing.
  - Left-handed mirrors the input halves.
- **Review views:** `settings-home` and `settings-pause`.
- **Playtest:** turn music down and SFX up, turn shake off, play a floor, and it all stays off after a reload.

### P3 · Board doors
- **What:**
  - After the dive, the home monitor opens the **board** (TODAY, your row highlighted), and it shows today's top 3 scrolling on the CRT before you tap. Stats move to a door on the board page or the personnel file.
  - The autopsy gets a stamped, tappable placing line ("#412 · TOP 30% · SEE BOARD") between the receipt and the buttons.
  - Before the dive, a small BOARD plate replaces the underlined link.
  - When the board is off, every door hides, as now.
- **Borrowed from:** Spelunky 2 and the Slay the Spire daily (board right after the run), Wordle (stats right after the result).
- **Tests:**
  - `homeModel` and the result model expose the board door only with a client.
  - The board opens scrolled to your row.
  - Tapping the placing line calls `onBoard`.
- **Review views:** `home-after-board`, `result-with-rank`, and `board` scrolled to your row.
- **Playtest:** a tester finds the board from the autopsy in one tap without being told.

### P4 · Shutter, press and sound kit
- **What:**
  - `src/ui/fx.js` with three pieces:
    - `transition(next)`: a 250 ms shutter with a clunk, instant under reduced motion;
    - `press(el)`: a press offset, a click sound and a haptic;
    - `countUp(el, from, to, ms)`: a rolling number with a tick.
  - Synthesised UI sounds in `audio.js`: press, open, close, page, stamp and tick. They follow the sfx volume once P2 lands.
  - Wire the transition into `main.js` `sync()`, and `press` into every lab-screen button.
- **Borrowed from:** Hades transitions, Balatro button juice and count-ups.
- **Tests:**
  - `transition` resolves and destroys the old screen exactly once.
  - Reduced motion skips the animation.
  - `countUp` lands on the exact value.
  - Every `button` in `src/ui` goes through `press`, checked by a test that scans `src/ui` the way `type-scale.test.js` does.
- **Review view:** `shutter-midframe` (a frame grabbed halfway).
- **Playtest:** tap through home → stats → archive → home; every tap clicks and every screen change has a shutter.

### P5 · The living autopsy
- **What:**
  - The receipt lines tick in one by one with a sound, the total rolls (`countUp`), and the Clearance bar fills with a rising tone.
  - A **"terminated by"** line: the last hurt's enemy kind and floor, with its sprite. `world.js` records the kind on `hurt`; that's a presentation-only field.
  - A **damage table** in the full file: each item's share, tallied in `main.js` from `events.damage[].source`. No sim change.
  - The board placing from P3, and the dead gap closed.
- **Borrowed from:** Balatro count-up, Dead Cells killer, Vampire Survivors weapon table.
- **Tests:**
  - The tally sums to the total damage.
  - The killer is the last hurt source.
  - The reduced-motion path shows final values at once.
  - The result model fields are added without changing `result` stored for the server. Check that `SIM_VERSION` doesn't move.
- **Review views:** `result-death-killer`, `result-damage-table` and `result-clear`.
- **Playtest:** a tester can say what killed them and which item carried the run.

### P6 · The living home
- **What:**
  - The diver idles in the tank: breath bob, blink and the 8-direction look. It glances toward a tap, and tapping the glass makes it flinch with bubbles and a thunk.
  - A light flicker, the monitor glow, a lab hum loop under the music, and the title settling in on first load.
  - The tank plays a short "suit issued" beat when the suit changes.
- **Borrowed from:** Hades House (stations react), Dead Cells title cell.
- **Tests:** `homeModel` is unchanged, and the reduced-motion snapshot has no animation classes.
- **Review views:** `home-before` and `home-after`, plus a 2-frame strip.
- **Playtest:** does the lab feel inhabited? Mathew's call.
- **Note:** the art beats (an idle sheet) may need Gemini; the code beats can ship first.

### P7 · The living intake
- **What:**
  - The form slides out of the in-tray, and each arrangement line ticks itself as it's read (or on tap).
  - The pen lifts and follows the finger while signing.
  - ADMITTED slams down with a sound, haptic and ink spread, and the SIGN HERE flag peels off.
  - ENTER tears the carbon copy off and it drops away into the shutter (P4).
  - It stays readable when reopened read-only from "how to?".
- **Borrowed from:** Papers, Please stamping and Inscryption's handled objects.
- **Tests:** `isSigned` is unchanged, all ticks are set before ENTER shows, and the read-only path has no animation.
- **Review views:** `intake-signed` and `intake-ticking`.
- **Playtest:** a new player signs, and Mathew judges whether it feels like a real form.

### P8 · Briefing as a dossier
- **What:**
  - Redraw the briefing as a lab document on the clipboard: the strain's silhouette under a "?" sheet, the gun card pinned, a stamp, and a sting on open.
  - Fill the empty half with today's top 3 (board on) and your streak.
- **Borrowed from:** Hades boss title cards, Slay the Spire's daily panel.
- **Tests:** the briefing model is unchanged, there's no text under 11 px, and the layer slots stay "?" until found.
- **Review view:** `briefing`.

### P9 · Cleanup sweep
- **What:** the §3.4 list.
  - FL1 bucket, "1 days", the tap copy, the teaser position and the DEV overlap.
  - One player-facing name per thing. Proposed: **item** on cards, the archive and the autopsy. "Mutation" stays only as the strain's daily twist, if anywhere. A stage of the run stays **Tier** (Mathew's call, 2026-11-02, held by `tests/tier-words.test.js`); an earlier draft of this line said "floor", which was wrong.
- **Tests:** a copy test greps `src/ui` for the retired words, and stats has an FL1 row.
- **Review view:** `stats-fl1`.

### P10 · Credits and accessibility basics
- **What:**
  - A credits page (team, tools, fonts and licences, music) off the settings sheet.
  - Text size (paper text ×1.15).
  - Flashing off, which kills the screen flashes on hits and layer breaks.
  - Pairs with ROADMAP 0.5 for colour-blind symbols.
- **Tests:** the font licence list matches `lab-type.css.js` faces, and flashing off removes `fx` flash events.
- **Review views:** `credits` and `settings-large-text`.

---

## 5. What I'd build first (provisional)

1. **P1 pause.** It's the one gap that can cost a player their daily.
2. **P2 settings and P3 board doors.** These are the two things Mathew named, and both are mostly wiring.
3. **P4 shutter, press and sound kit,** then **P5 living autopsy.** P4 is the toolkit; P5 is the first screen to use all of it.
4. P6, P7 and P8, the "alive" passes, each judged by Mathew on the phone.
5. P9 cleanup can be done alongside anything; P10 before calling it published.
