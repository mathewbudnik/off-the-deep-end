# The lab career: Clearance, titles, suits

**Status:** provisional design for Mathew to judge by playtest (2026-11-09).
**Roadmap:** Phase 1 of `docs/ROADMAP.md`. Read its principles first; the ones that bind this design are 1 (unlocks are never power), 2 (every dive pays out), 5 (no hints) and 6 (the board shows only what the server computed).

## 1. What the player gets

1. **Every dive ends with a receipt.** The result screen lists what the dive earned, line by line, and a bar fills toward the next Clearance level. A death on floor 2 still moves the bar.
2. **A title under their name,** on the home screen, the daily board and the share card. Rank titles come with levels; feat titles come from doing something hard once.
3. **A suit colour they chose,** seen in the run, on the board and on the share card.
4. **A Career screen** that shows all of it: level, titles, suits, feats, lifetime numbers.

Why this shape: Hades and Vampire Survivors show a tally after every run, so a loss still feels like progress. Rocket League and Destiny titles cost almost nothing to make and are the thing players show each other. Suits are looks only, so the shared daily stays fair.

## 2. Clearance

**Naming:** the run already has in-run XP (`src/progression.js`). The career currency is **Clearance**. Code uses `clearance`; the screen says "CLEARANCE". Never plain "XP".

### 2.1 What a dive pays

| Receipt line | Points | Reads from the result |
| --- | --- | --- |
| DEPTH REACHED | 10 per floor, floors 1–6 | `tierReached` (capped at 6) |
| LAYERS BROKEN | 15 each | `layersBroken` |
| SPECIMEN FILED | 50 | `cleared` |
| FLOOR EVENTS WON | 10 each | `eventsWon` (new, §6) |
| ENDLESS | 5 per endless floor, capped at 50 | `endless.tier − 6` |
| NEW TO THE ARCHIVE | 25 each | entries this dive added to `discoveries` |
| STREAK | +2% per streak day, capped at +20%, on the sum above | `journey.js` streak |

- Typical totals: a floor-2 death pays 20, a floor-4 death about 50, a clear with two events about 175, a deep endless clear about 225.
- Only the ranked daily pays. Practice and the orientation run pay nothing: they don't write the journey today (`main.js`), and paying them would let levels be ground. Revisit when the Bestiary lands.
- One award per day key. Reopening a result never pays twice.

### 2.2 Levels

Level `n + 1` costs `100 + 25 × (n − 1)` points more than level `n`. So the total to reach level `n` is `100(n − 1) + 12.5(n − 1)(n − 2)`.

| Level | Total points | About (at 150 a day) |
| --- | --- | --- |
| 2 | 100 | day 1 |
| 5 | 550 | day 4 |
| 10 | 1,800 | 2 weeks |
| 20 | 6,175 | 6 weeks |
| 35 | 17,425 | 4 months |
| 50 | 34,300 | 7–8 months |

The cap is 50. Past it the bar keeps counting ("CLEARANCE 50 · 36,120") so a number still moves.

### 2.3 Veterans start with their history

On first load after this ships, the existing dive history (`storage.history()`) is scored once with the same function, without the event and streak lines (history doesn't hold them). Nobody who has played for a month starts at level 1.

## 3. Titles

One title is worn at a time. The player picks it on the Career screen; the default is the highest rank title.

### 3.1 Rank titles (visible track, so there is always a next goal)

| Level | Title |
| --- | --- |
| 1 | INTERN |
| 5 | LAB TECH |
| 10 | FIELD DIVER |
| 20 | SENIOR DIVER |
| 35 | CONTAINMENT LEAD |
| 50 | CHIEF OF THE DEEP |

### 3.2 Feat titles (shown as "?" until earned)

These double as the achievement list. Each is a pure test on one dive's result, or on the history.

| id | Title | Earned by | Needs |
| --- | --- | --- | --- |
| `first-file` | ON FILE | first clear | `cleared` |
| `steady-hands` | STEADY HANDS | clear without dashing | `stats.dashes` (new) |
| `untouched` | UNTOUCHED | clear without losing a heart | `stats.heartsLost` (new) |
| `by-the-book` | BY THE BOOK | break all three layers while each read VULNERABLE | `cracked` |
| `purist` | PURIST | clear with 3 or more element items, all of one element (kinetic items are neutral) | `build` + `elements.js` |
| `minimalist` | MINIMALIST | clear with 5 items or fewer | `build` |
| `chain-reaction` | CATALYST | fire 9 different reactions in one dive | `reactionIds` |
| `deep-end` | DEEP END | reach endless floor 20 | `endless.tier` |
| `speed-file` | RUSH ORDER | clear in under 185 s | `clearTime` |
| `regular` | REGULAR | 7-day streak | history |
| `fixture` | FIXTURE | 30-day streak | history |
| `strain-<id>` (×7) | e.g. HIVE BREAKER | kill that boss strain 5 times | history + `bossForDay` |
| `archivist` | ARCHIVIST | every Archive tab complete | discoveries |

- The Career screen shows the count ("FEATS 3 of 19") and a "?" row for each unearned feat. No name, no condition (principle 5). Players learn them from each other's titles on the board.
- A feat earned shows once on the result screen as a stamped line: "FEAT RECORDED · STEADY HANDS".
- Thresholds were set from the bots on 2026-11-10 (`node tools/feat_rates.mjs`, synergy bot, 180 dives): RUSH ORDER 8%, CATALYST 6% (4 reactions was 69%), DEEP END 4% (floor 15 was 28%). BY THE BOOK is the easy one at 21%. STEADY HANDS, UNTOUCHED, PURIST and MINIMALIST are 0% for the bots, which always dash, get hit and take every pod; they need a human check.

## 4. Suits

**Rule:** the hero is always the containment-suit diver. A suit changes the suit's colour, never the character or its silhouette.

### 4.1 How (no new art)

The hero sheets use a fixed palette. The suit is exactly these colours (measured on `hero_s0_idle`, `hero_s0_run`): main `#7CF5D0`, shade `#3FC9A4`, deep `#1B3E45`, plus highlight `#D9FFF3` and glint `#E8FFFA` (`palette.js` `hero`). A suit is a five-colour ramp. At load, `recolourSheet(sheet, ramp)` copies a hero sheet to an offscreen canvas and swaps those five colours exactly; the result is cached per suit. The visor, tank and gun are untouched.
- It covers every hero sheet family: `hero/hero_s0_*`, `hero/diver_*`, the stage layers, the death beat.
- The code-drawn fallback and `PALETTE.hero` users read the worn ramp too.
- Mint stays the default, so nothing changes for a player who never opens the picker.
- As built (C4, `src/suits.js`, `assets.js` `applySuit`): a pixel within 40 RGB of a mint suit colour moves to the same place on the new ramp and keeps its offset, so soft edges on the menu art recolour too. Sheets recoloured: `hero/hero_s0_*`, `hero/diver_*`, `hero/hero_menu_pose*`. Guns, shots, clones and item pieces keep their colours. The code-drawn fallback shapes still use mint.

### 4.2 First set

| id | Name | Unlock | main / shade / deep |
| --- | --- | --- | --- |
| `mint` | STANDARD ISSUE | start | `#7CF5D0` / `#3FC9A4` / `#1B3E45` |
| `hazard` | HAZARD ORANGE | level 5 | `#FF9A3D` / `#D96A1F` / `#4A2410` |
| `navy` | DEEP NAVY | level 10 | `#5B8CFF` / `#3A5FCC` / `#16224A` |
| `quarantine` | QUARANTINE YELLOW | level 15 | `#F2F0A0` / `#C4C06A` / `#45431C` (a pale lemon: off the danger yellow, and not a lime like the Vector suit) |
| `bone` | BONE WHITE | level 20 | `#E8E4D8` / `#B8B2A2` / `#3A3832` |
| `rust` | DECOMMISSIONED | level 35 | `#B5654A` / `#8A4632` / `#33180F` |
| `gold` | GOLD LEAF | level 50 | `#E9C46A` / `#BF9A3E` / `#40300E` (a paler metal gold; pure gold sat on the danger yellow) |
| `strain-<id>` (×7) | the strain's colour | that strain's feat | from the strain's layer colours |

- Highlight and glint are the main colour lightened 70% and 85%.
- Every ramp must pass two checks: contrast against the floor at least as high as mint's, and no clash with the danger yellow tells (QUARANTINE YELLOW is the risk; if it fails, shift it toward lime).
- Every pair of suits is at least 45 RGB apart (a test). After the first review gallery, Hive became HIVE ROSE and Pyro a deeper vermilion, because amber, gold and orange read alike on a phone.
- Later sets need Gemini and a brief: dart trails, helmet decals, a death animation, a board name frame.

## 5. Screens

**Result screen (`src/ui/result.js`).** Below the autopsy, a receipt in the lab's voice:

```
CLEARANCE RECEIPT · DIVE 214
DEPTH REACHED ........ 4      40
LAYERS BROKEN ........ 0       0
FLOOR EVENTS WON ..... 1      10
NEW TO THE ARCHIVE ... 1      25
STREAK · DAY 6 ....... +12%    9
                             ----
                               84
CLEARANCE 7  [#########-----]  112 / 250
```

- Lines count up one at a time with the reel's tick sound (`audio.playReelTick`), then the bar fills.
- A level-up holds for a beat, stamps "CLEARANCE 8 GRANTED", and names what unlocked ("SUIT ISSUED · DEEP NAVY").
- The whole sequence is under 4 s and one tap skips it.

**Career screen (`src/ui/career.js`, new).** Reached from home. Top to bottom: the diver in the worn suit; level and bar; the title picker; the suit row (locked suits show a silhouette and the level that issues them: levels are the visible track); the feat list; lifetime numbers (dives, clears, best depth, kills, most-taken item, longest streak).

**Board and share card.** Each board row shows the title under the name and a suit-coloured chip. The share card draws the diver in the worn suit with the title.

## 6. Data and code

**`src/career.js` (new, pure, no DOM, not a sim file):**
- `clearanceFor(result, { streak, newEntries }) -> { lines: [{ id, label, count, points }], total }`
- `levelFor(total) -> { level, into, need }`
- `featsFor(result, history, discoveries) -> id[]` (feats this dive satisfies)
- `unlocksAt(level) -> { titles, suits }`
- `TITLES`, `FEATS`, `SUITS` tables.

**Result gains three fields** (`game.js` `finish`): `eventsWon`, `stats.dashes`, `stats.heartsLost`. The world already counts dashes (`world.dashCount`); it needs a counter for events won and hearts lost. These are sim-source edits, so `SIM_VERSION` is restamped. They don't touch `stateHash` (position, hp, time, kills), so replays still match.

**Storage (`src/storage.js`):** one record, `career`:
```
{ v: 1, total, awarded: { "<dayKey>": points }, feats: { "<id>": "<dayKey>" }, title: "<id>", suit: "<id>", backfilled: true }
```
`awardDive(result)` is idempotent on the day key and returns the receipt, the level before and after, and new feats and unlocks, which is everything the result screen draws.

**Server (principle 6).** The finish route already receives the whole result (`server/src/runs.js`).
- `accounts` gains `clearance INT`, `title TEXT`, `suit TEXT`, `feats TEXT`.
- On finish, the server runs the same `clearanceFor` and `featsFor` on the posted result (streak from the account's own run rows; new Archive entries from its own discoveries list) and adds to the account. A rejected run pays nothing and takes its points back.
- `POST /me/wear { title, suit }` is accepted only if the account's level and feats unlock them.
- Board rows return `title` and `suit`. `GET /me` returns the career so a new device picks it up; on a mismatch the server's total wins and the local record is replaced.
- How honest this is: the same as the board itself. Every run passes the cheap checks; top runs are replayed. A forged feat on a low-ranked run is possible and harmless; anything near the top of the board is verified.
- Players without an account keep a local career. It uploads once when they claim a name: the server rescoring their stored runs is the source, not the local number.

## 7. Build order

| Slice | What | Done when |
| --- | --- | --- |
| C1 | `career.js`, the three result fields, storage record, backfill | unit tests for every receipt line, the level curve table in §2.2, idempotent awards, backfill of a 30-day history |
| C2 | Receipt and level-up on the result screen | a bot's result renders the receipt; skip works; a reopened result shows the receipt with no second award |
| C3 | Titles and feats | each feat has a passing and a failing fixture; the 90-day bot report gives each feat's rate; unearned feats leak no name (test scans the Career model) |
| C4 | Suits: `recolourSheet`, picker, in-run and share card | recoloured sheets contain none of the five mint colours and no new colour outside the ramp; contrast check per ramp; mint output is byte-identical to today |
| C5 | Career screen | phone layout at 360 px; every number matches the storage record |
| C6 | Server: columns, award on finish, `/me`, board rows | server total equals local total for an honest 30-day bot; a forged local total doesn't reach the board; locked title or suit is refused |

C1–C5 work fully offline and ship first. C6 can follow a few days later.

## 8. Calls made here for Mathew to playtest or overrule

- Practice pays nothing for now (the roadmap said "discoveries only"; practice doesn't record discoveries today).
- Feat names and conditions are hidden until earned; suits and rank titles are visible.
- The level cap is 50, about seven to eight months of daily play.
- Veterans are scored from their history on day one.
- The first suits are code-made colour swaps; no Gemini work is needed for Phase 1.
- The receipt adds up to 4 s to the result screen, skippable.
