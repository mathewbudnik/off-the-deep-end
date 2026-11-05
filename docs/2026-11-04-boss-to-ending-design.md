# The boss, from arrival to the last screen

**Status:** built (E1 to E4 and the loss beat), every §7 question answered; waiting on a phone playtest.

**The ask (Mathew, 2026-11-04):**
- The game "doesn't have enough".
- Things, and the bosses in particular, "feel rushed".
- The menus "aren't fully there".
- The ending is "too much information, but also not enough at the same time".

**The diagnosis:** Daily Lab has many systems, and none of its big moments gets a ceremony. Each one shows up, does its job, and moves on.

**This slice:** take the run's climax, the boss, and finish it to ship quality from the first warning to the last screen. It then becomes the bar every other moment is measured against (the reel, pods, the first minute).

**Pillar it serves:** "I almost had it" and "I want tomorrow's" (quality plan §1).

## 1. Today (read from the code)

1. **Arrival.** The boss floor starts like any other floor. At `BOSS_AT` the boss spawns (`waves.js bossWave`), and a name card shows for 1.8 s while the fight runs (`draw.js BOSS_CARD_SECONDS`). Nothing warns you before the spawn, and the music doesn't change.
2. **Layer breaks.** Each break gets:
   - a crunch sound and a music duck;
   - a hit-freeze and a shake;
   - 2 hearts back and 4 grunts (`world.js handleLayerBreaks`).

   There's no stagger, no breather, and nothing that marks the boss as being in a new phase.
3. **The kill.** On the frame the boss dies, `world.state` becomes `finalClear` and `clearField` empties the arena. The last hit gets no moment: the boss vanishes along with everything else.
4. **"Boss down!"** A plain box with Continue (endless) and End run that continues on its own after 5 s (`final.js`). This is the run's biggest win, and it looks the same as any other menu.
5. **The autopsy.** One scrolling sheet that appears all at once with about 12 blocks:
   - the stamp and the polaroid;
   - 4 to 6 field rows;
   - the layers and the margin note;
   - the mutation stickers and the reactions;
   - the anomaly;
   - Dr. V's sign-off and the streak line;
   - TRANSMIT and back.

   Everything lands at the same moment and with the same weight. That's why it reads as "too much": the lesson for tomorrow is one handwritten line in the middle.

## 2. Borrowed from

- **Hades:** boss entrance title card, phase transitions with a pause and a voice line, a music layer for the boss, and a slow last hit followed by a quiet room and a reward.
- **Cuphead:** the "KNOCKOUT!" stamp, a frozen last frame and a beat of silence before the results card counts up.
- **Balatro:** the score counts up one line at a time, so the screen tells a story in order rather than as a table.
- **Hollow Knight:** the arena seals and the music cuts before the boss shows itself, so the tension starts before the danger does.
- **Wordle:** the result screen leads with a single fact (your row), and the stats sit one tap away.

## 3. Proposal: five beats

All times are cue time: the fight is paused or in slow motion, so fight-time balance doesn't move. Numbers are provisional and set at the phone playtest.

### Beat 1. The warning (about 2 s before the boss spawns)
- The music drops to a low drone and the arena lights dim towards the spawn edge.
- A klaxon pulses twice, and one line reads "CONTAINMENT BREACH".
- Grunts stop spawning for this window, so the player can see it coming. That's a pacing number inside the balance gate.

### Beat 2. The entrance (about 1.5 s, the fight paused)
- The camera eases towards the boss as it bursts in, then a shockwave pushes grunts back. This reuses the pod scatter idea from world art plan C-01.
- The title card becomes a full-width band: the strain name, plus "SPECIMEN" in small type. On a dive after the first one, the three layers sit underneath.
- The fight resumes as the band slides off, and a boss layer of music fades in. Until there's a second music stem (SND-3), we use a drum pulse built in code.

### Beat 3. Phase breaks (about 0.8 s each)
- On a layer break, the boss staggers and its broken layer flies off as shards in that layer's colour. A short slow-motion beat follows.
- The next layer's name flashes on the boss bar, and the music steps up in intensity.
- The 4 grunts arrive after the stagger rather than during it, so the break reads first and the pressure comes second.

### Beat 4. The kill (about 2.5 s)
- The last hit freezes for 0.4 s, then the game drops to slow motion with the boss still on screen. It cracks along its layer seams, then bursts in all three layer colours.
- Silence, then a "NEUTRALISED" stamp hits in the same ink as the autopsy's, so the two screens read as one story.
- Grunts pop in turn, the way they do on a tier clear (T1). The field empties after the moment, never as part of it.

### Beat 5. The choice
- The "Boss down!" box becomes part of the same moment. "NEUTRALISED" stays up, with the clear time underneath in big type.
- The two choices read as a dare: DIVE DEEPER (endless) and FILE THE REPORT (end run).
- **Mathew (2026-11-04):** no auto-continue. The choice waits for a tap.

## 4. The ending: one thing at a time

The autopsy keeps all its information but shows it in order, Balatro-style. Each step is a tap, or about 0.6 s if you don't tap:

1. **The verdict.** The stamp, the polaroid (crossed out on a clear) and Lab depth in large type. Nothing else.
2. **The layers.** One at a time, each box fills with an X or stays empty, with a small sound, then the handwritten margin note appears.
3. **The lesson.** The single line for tomorrow, as its own block in Dr. V's hand. On a loss, this is the answer to "why did I lose?".
4. **The build.** The mutation stickers slap down one at a time, then the reactions. "New to science!" gets its circle drawn in.
5. **The close.** The sign-off, the streak and the next-specimen countdown, then TRANSMIT.

Kills, time in water, weapon, layers cracked and the anomaly details move into a folded "full file" section at the bottom. They're still there for experts, but newcomers never have to read them (quality plan P10).

A tap skips straight to the full sheet, so a returning player is never made to wait.

## 5. Not changed

- **Game rules.** The boss's health, layers, attacks, heals and adds are unchanged. One pacing number moves: the spawn lull in Beat 1, inside the balance gate.
- **Determinism.** Effects and timing are drawn from fight or cue time; randomness only through `rngFor`.
- **House rules.** No emoji, no best-pick advice, and the hero stays the mint diver.
- **Art.** Gemini owns the sprites. Code draws the shards, the cracks and the band; art briefs for the boss death sheets go to `docs/ART-HOOKS.md`.

## 6. Build order (each slice is shippable alone)

| Slice | What | Touches |
|---|---|---|
| E1 | The kill (Beat 4) and the choice (Beat 5) | `world.js` (a `bossDown` cue before `finalClear`), `render/fx.js`, `render/draw.js`, `ui/final.js`, `audio.js` |
| E2 | The ending in order (§4) | `ui/result.js` only |
| E3 | The warning and entrance (Beats 1–2) | `waves.js` (lull), `world.js` (entrance cue), `render/draw.js`, `audio.js` |
| E4 | Phase breaks (Beat 3) | `world.js handleLayerBreaks` (delay the adds), `render/fx.js`, `audio.js` |

E1 goes first because it's the moment testers remember. E2 is independent and could run at the same time.

**As built (2026-11-04, waiting on a phone playtest):**
- **E2** (`c759f7a`): the autopsy shows its steps 0.6 s apart and a tap shows them all. The detail rows fold into "full file", and the come-back-tomorrow view shows the file whole.
- **E1:** a `kill` cue of 2.5 s (`KILL_SECONDS`) between the boss's death and `finalClear`, cue time only. It runs freeze, crack, burst and then the NEUTRALISED stamp (`draw.js killBeat`), with its own sound and the music ducked out. The grunts pop in turn.
- **The choice** shows the stamp, the clear time, DIVE DEEPER and FILE THE REPORT. It waits for a tap (Mathew dropped the 5 s auto-continue); the same screen follows endless boss kills, so those wait too.
- **Edge case:** the boss floor only ends once its 25 s clock runs out. A boss killed earlier skips straight to the stamp, so it never dies twice. Bots never hit this in 90 runs.
- **Endless boss kills** keep their old flow for now.
- **E3:** the boss floor's first `BOSS_AT` (2 s) of fight are quiet: no adds, the screen dims, CONTAINMENT BREACH blinks twice over a klaxon and a drone, and the music drops out. The spawn starts an `entrance` cue (`ENTRANCE_SECONDS` 1.5, cue time): the camera eases to the boss (kept inside the arena) and back, two shockwave rings go out, grunts within `SHOCK_RADIUS` (120) are pushed out to it, and a full-width band shows SPECIMEN, the strain and its layers. A drum pulse (`DRUM_SECONDS` 1) plays while a boss is up. Endless boss tiers get the same warning and entrance.
- **E3 not done:** the band shows the layers on every dive, not only after the first (the world doesn't know which dive it is); the dim covers the whole screen rather than the spawn edge (the spawn side is drawn from the RNG only at the spawn).
- **E4:** a layer break starts a `break` cue (`BREAK_SECONDS` 0.8, cue time; FX run at 0.35x). The boss staggers, the broken layer flies off as 14 shards in its colour, and the next layer's name blinks under the boss bar. The heal is immediate; the `BREAK_ADDS` grunts arrive as the beat ends. The drum steps up from 1 s to 0.75 s to 0.5 s per layer broken. The existing 0.5 s invulnerability (`transitionRemaining`) still runs in fight time after the beat. Bot runs are unchanged (benchmark identical to E3).
- **E3 balance:** the quiet window shifts the spawn RNG, so the bot runs play out differently: the same 7 of 10 benchmark runs clear, kills 5280 to 6706 (most of it one seed going deeper into endless). All balance bounds hold.

## 7. Open for Mathew only

1. ~~Keep the 5 s auto-continue, or wait for a tap?~~ Answered: wait for a tap.
2. ~~On a loss, should the death get its own beat as well?~~ Answered yes. A 1.6 s death beat already existed (flash, sink, darkening, and a plain TERMINATED banner that popped up and faded). It now mirrors the kill: `DEATH_SECONDS` 2, the music ducks out, and after a beat of silence TERMINATED stamps down at `DEATH_STAMP_AT` (0.9 s), in red ink and boxed like NEUTRALISED, then holds into the report.
3. ~~Is the folded "full file" right for kills, time, weapon and anomaly?~~ Answered (Mathew, 2026-11-04): keep them folded.

## 8. Gate

**Every slice:**
- `node --test` passes;
- `node tools/verify_build.mjs` prints "ALL GATES PASSED", with every balance bound held.

**Phone playtest:** watch a tester's face at the boss's arrival and death. Then check whether, after the report, they can say in one sentence why they won or lost.
