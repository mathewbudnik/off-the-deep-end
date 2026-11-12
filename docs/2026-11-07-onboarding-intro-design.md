# Onboarding: the waiver, the intro dive and a lighter first five minutes

**Status:** draft for Mathew's approval. Written 2026-11-07 by Claude (second account, branch `b/onboarding`) with Mathew.
Marking: **[M]** = Mathew decided this. **[C]** = Claude's proposal, open to change.
**Story:** `docs/2026-11-07-world-premise.md` governs every word here. **Mockups:** `.superpowers/brainstorm/` in this worktree (`08-three-renditions-c.html` B, `09-intro-storyboard.html`).

## 1. Why

Mathew (2026-11-07):
- A roguelike overwhelms new players. Today they are hit with "information overload".
- The game should teach how to play and how to win, guiding without pulling them out of the game.
- The first run for a brand-new player should not cost their one ranked attempt.
- The sign-up form and the autopsy have too many words. Show only what the player needs.
- Personality matters: this is the first thing a player sees. It must not feel generic.

What a new player meets today (walked on fresh storage at 390 × 844, 2026-11-07):
1. An intake form with five rules, the controls and a signature, all before playing.
2. The orientation tank (`src/tutorial.js`): good, one line at a time, but it ends on "today's specimen is waiting", then drops the player into their one ranked dive.
3. A test player died on floor 1 about 25 s into the ranked dive. The day was over, and the autopsy said "Swarm · not reached" and "the swarm falls to gravity".

## 2. Goals, non-goals, anti-goals

**Goals**
- A brand-new player understands the job, the controls and the loop before their ranked dive, without reading a manual. [M]
- Their first death is part of the story, not a failure screen. [M]
- Every screen in the first five minutes shows only what matters at that moment. [M]
- The tone is specific to this world: the Hadal virus, Vey, the station. [M]

**Non-goals**
- No change to how a daily run plays, its balance or its seed. The daily rule (everyone gets the same run) stays exactly as it is.
- No new item, enemy or boss systems.
- DOSE's dispensary screen is the other agent's work. The intro uses whatever pick screen is live.

**Anti-goals (a failure even if it works)**
- A tutorial that feels like a tutorial: menus, arrows, "press X to continue".
- Explaining the same thing twice: in the intro and again in the daily run.
- Trope stacking: slogans, stamps and cheesy lines that read as generic.
- Giving away the twist on day 1.

## 3. The first launch, start to finish

```
Waiver (sign)  ->  Intro dive (~90 s, unranked)  ->  Lab report  ->  Home  ->  Today's dive (ranked)
                       ^ skip at any time jumps to the lab report
```

A returning player never sees the waiver or the intro again unless they open them from home ("how to" replays the intro). [C]

**Who gets it:** only a player with no saved profile. Players who already signed the old intake keep their profile and go straight home; "how to" offers them the new intro. [C] The intro runs on `TUTORIAL_KEY` with its own storage, so its death never touches history, streak or the board.

## 4. Screen 1: the waiver [M: rendition B]

Replaces the intake form (`src/ui/intake.js`). Same desk, clipboard and paper art; new words.

**Content, top to bottom:**
- `ABYSSAL RECOVERY CO. · FORM 7 · REV. 31` (small print). The company name is a placeholder. [C]
- `DIVER RELEASE` (stencil title).
- "Recover Dr. Vey and compound HV-1 from Station 4." ("HV-1" is a placeholder for the cure's name.) [C]
- **Three boxes the player ticks**, one tap each. Each is a quiet clue:
  1. "I am not infected."
  2. "I will take what the station's dispensary gives me."
  3. "I understand Station 4 has been sealed since March."
- `PAYMENT`: "Fee, plus the first dose of HV-1."
- `DIVERS ON THIS FORM TODAY`: a live count. [M] It ticks up as players sign and dive that day. See §10 for the data.
- Signature line: the player signs with a finger, as today. Signing is enabled once all three boxes are ticked. [C]
- Footer, tiny: "Previous revisions of this form are void. Do not ask about revisions 1 to 30."

**Removed from today's form:** the five rules, the controls block, the subject number, "consent to release", Dr. V's sticky note (Vey is now the rescue target; her voice belongs on the radio).

## 5. Screen 2: the intro dive [M: flow approved]

A scripted, unranked dive on the tutorial's own key (`TUTORIAL_KEY`), built on the existing tank script (`src/tutorial.js`), which already drives a real game one beat at a time.

**The guide is Vey's radio.** [M] Her lines replace the tank's handwritten notes. They show in a radio strip (`VEY · CH 16`) in her voice: lowercase, short, dry. The tutorial guide and the lure are the same voice; once players learn the twist, they realise she talked them to their death.

| Beat | Trigger (as the tank does today) | Vey says [C] |
|---|---|---|
| swim | the dive starts | "drag on the left side of the screen to swim. try it now." |
| enemy | the player swims 40 px | "something's coming. your gun shoots the closest enemy on its own, so just keep moving." |
| dash | the first enemy dies; a pack spawns | "tap the right side of the screen to dash. you can't be hurt while dashing, so use it to get out of trouble." |
| hearts | the player dashes | "your hearts are in the top left. getting hit costs hearts. lose all five and the dive is over." |
| pod | 4 s later a pod lands | "that's a supply pod. swim into it to open it." |
| pick | the pod opens the pick screen | (silent: DOSE's own marquee and step hints teach the machine; the strip shows only its label row and skip, high up, clear of DOSE's marquee, the handle, FLUSH and the glove) |
| tryit | the pick is taken; three sturdy, slow enemies appear (ends when they die but never before 5 s, and at 12 s at the latest) | "your item is working now. try it out on these." |
| descent | the try-it ends | A short cut to black (`DESCENT_S`), then deck 1's lower area with the hatch. The intro stops on deck 1: it never shows deck 6, so the real dive keeps its reveal. [C] |
| door | deck 1 hatch, quiet | "that hatch leads down to the lower decks. i'm somewhere below it." |
| horde | the hatch opens (stage 1) | "they're coming up through the hatch. keep moving and fight back." |
| swarm | 8 s into the horde (stage 2) | "more are coming from the vents. hold on as long as you can." |
| ring | 23 s into the horde (stage 3) | (none) |
| end | the diver dies | (none; the death is silent) Cut to black. [C] |

The tank's current "reel" beat (the 3-card reel after a floor) is dropped from the intro. The reel gets its one-line first-time note in the real dive instead. [C]

**The horde: a scripted death you can't survive.** [M] Like the opening siege of Resident Evil Village:
- The pod lands on a quiet field (the pack from the dash beat is cleared), so the pick is not rushed.
- Three stages, so it reads as a siege and not an ambush:
  1. **Horde (0 to 8 s):** the door opens and one small, slow pack of four comes out. A fair fight.
  2. **Swarm (8 to 23 s):** the left and right vents breach. Every 3 s a wave arrives from the door and both vents, each larger and faster than the last.
  3. **Ring (23 s on):** the closing ring spawns and waves continue.
- The suit holds at 3 hearts through stages 1 and 2 (it is 2 before the horde), so a diver who freezes lives about 20 s or more. The floor is lifted at the ring.
- **It always ends in death.** The ring and escalation end it, and a backstop kills any diver still alive at 35 s. [C]
- Vey speaks once per stage (see the table), says nothing in the ring, and the death is silent.

**Skip** is on screen for the whole intro and jumps straight to the lab report. [M]

## 6. Screen 3: the lab report (after the intro) [C]

The first time the player sees the station's own paperwork. Same paper as the waiver, so the two read as one system.

- `STATION 4 · INTAKE LOG`
- `DIVER 6153 · ENTRY 012` (the player's own diver number, as on home, and the log entry, the day's dive number) [C]
- Three lines: "Reached: deck 1", "Signal: lost", "Items taken: 1".
- A stamp: `RECEIVED` (the lab files you, it doesn't mourn you).
- Under the stamp: "You didn't make it back. The job is still open." (after a skip: "Dive skipped. The job is still open.")
- A `TODAY'S DIVE` block, the bridge into the game: "Get down six decks, kill the strain and bring Dr. Vey back." / "You get one dive a day. Everyone gets the same one." / "How deep you get is your score."
- The small line `FORM 7 · REV. 32 ISSUED`.
- One button: `TAKE TODAY'S DIVE`, which goes to home.

## 7. Home and briefing wording [C]

Layout stays; labels change to the diver framing (world premise §6):

| Today | New |
|---|---|
| `SUBJECT 6153` (tank plate) | `DIVER 6153` |
| `RELEASE SUBJECT` | `TODAY'S DIVE` |
| `> SPECIMEN: CONTAINED` | `> STRAIN: ACTIVE` |
| `SUBJECT vs SPECIMEN` (briefing) | `DIVER vs STRAIN` |
| "Station 4 · deep containment · one dive a day" | unchanged |

## 8. The daily autopsy, lighter [M: the lab's own report, far fewer words]

It is the lab's report, so its clinical wording ("subject") is in the lab's voice. Vey's handwritten notes are rewritten as the rescue target's voice with a double meaning. The ordered reveal from the boss-to-ending design (E2, built) stays.

**On the sheet:**
1. The stamp, the polaroid and Lab depth (as E2's verdict step).
2. **One** lesson line, in plain words. For a new player who dies early it names the move that would have helped (for example "keep swimming. standing still gets you swarmed"), not jargon like "the swarm falls to gravity". [C]
3. The build stickers.
4. Streak, countdown and TRANSMIT.

**Moved into "full file":** the three specimen layers, until the player has reached a boss once (the same rule T2 uses for the layer line on cards); Vey's sign-off line; kills, time and weapon (already there). [C]

**Words to cut or rewrite:** "EXPERIMENT TERMINATED", "Rest the subject", "Re-release tomorrow", "Double the dose" are in Vey's handwriting today; they move to the lab's typed voice or go. Exact lines: in the build plan.

## 9. In the real dive: explain once, never twice [M]

- The daily run keeps the existing first-time hints (`src/ui/hints.js`): one line, once, never during an attack.
- Anything the intro taught marks its hint as seen, so a player who finished the intro is never told twice (pod, and anything else the intro covers). [C]
- A player who skipped the intro gets the hints as today.
- The reel's first-time caption (`reelNote`) stays as is.

## 10. Data: the live diver count [M wants it live]

- The board Worker (`server/`) already counts a day's runs (`SELECT COUNT(*) ... WHERE r.day = ?` in `server/src/board.js`), but has no public count route, and the board is not live yet (`BOARD_URL` is empty in `src/board-config.js`).
- **What it counts:** finished dives today (the Worker's counted runs), so the number only ever goes up. [C]
- **Needed:** a small cached `GET /count?day=` route on the Worker (a server change), and the waiver reads it.
- **Offline or board off:** the count line is hidden; the waiver never shows a made-up number. [C]
- The server is the other agent's code; this route should be agreed with it first.

## 11. Mobile layout fixes found in the walk-through [C]

- The FX and music buttons overlap the HUD's item slots and the "Pick your starter" title.
- The `ORIENTATION · UNRANKED` badge covers the reel's REROLL button.
- The tutorial note box covers the third reel card.
- The briefing and the starter pick leave the bottom 35 to 40% of the screen empty; the content should sit in the thumb zone.
(DEV and "Reset run" show because this is a playtest build; not an onboarding issue.)

## 12. Art needed (briefs, not code-drawn) [M: no Python-drawn art]

Everything above can be built from existing art except:
- the deck-6 door room for the intro (a landmark-sized door that opens);
- the horde's entrance (the door bursting);
- a radio strip frame for Vey's lines, if a plain bordered box is not enough;
- the RECEIVED stamp and checkbox ticks can stay code-drawn text, like today's stamps.
Briefs go to `docs/ART-HOOKS.md` for the art pipeline.

## 13. Build slices [C]

Each lands with tests, passes `verify_build.mjs`, and gets a phone playtest target.

| Slice | What | Main files |
|---|---|---|
| O1 | Waiver replaces intake (no live count yet) | `ui/intake.js` |
| O2 | Intro dive: Vey's radio lines, descent, deck 6, horde, skip | `tutorial.js`, `ui/tutorial-notes.js`, `main.js` |
| O3 | Lab report after the intro | new `ui/intro-report.js` or `ui/result.js` |
| O4 | Home and briefing wording | `ui/home.js`, `ui/briefing.js` |
| O5 | Lighter autopsy and the lab's voice | `ui/result.js` |
| O6 | Hints the intro taught are marked seen | `tutorial.js`, `ui/hints.js` |
| O7 | Mobile layout fixes | `render/draw.js`, `ui/lab.js`, `ui/briefing.js` |
| O8 | Live diver count | `server/`, `ui/intake.js` (after the other agent agrees) |

## 14. Coordination with the other agent

- `src/tutorial.js`, `src/ui/hints.js`, `src/ui/result.js` and the server were built by the other agent. Changes stay on `b/onboarding` until Mathew merges.
- The intro's pick beat uses whatever pick screen is on `main`; when DOSE's dispensary lands, the intro gets it for free.
- Vey's radio lines here and DOSE's Vey notes must sound like the same woman.

## 15. Phone playtest targets (for Mathew)

- Fresh storage: does the waiver make you want to dive? Is there any line you'd cut?
- In the intro, is there a moment you don't know what to do?
- Does the horde feel like a story beat, or like the game cheating?
- After the lab report, do you know what today's dive is and what to do?
