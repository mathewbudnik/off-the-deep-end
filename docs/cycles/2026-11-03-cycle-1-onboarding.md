# Cycle 1: onboarding and the complexity budget

**Plan:** `docs/2026-11-02-quality-plan.md` §4. **Status:** in progress; everything here is provisional until Mathew's phone playtest.

## 1. Measure (2026-11-03)

**How:**
- I played the first dive as a new player in the browser (`?sim&fresh`), writing down every word, button and number on screen.
- I ran a quick bot playtest (346 runs).
- I counted the systems a day-1 player meets, from the code.

### What a day-1 player meets

Before the first enemy:
- **Home:** day streak, subject number, notebook, stats, practice ("after today's dive"), dive card (dive, specimen, attempts left), release subject, dive, how to, and the music, FX and DEV buttons.
- **Briefing:** dive number, subject vs specimen, strain name, three layers, WEAK TO with three elements, five reel-rarity pips, Gun of the Day. T2 trims this on the first dive.
- **Starter pick:** three cards headed ELEMENT / KINETIC / DEFENSE, each with an element tag, level squares, a rule line, and a stat block with reach, triggers and the layer line.

In the first tier:
- hearts;
- an "Lv" number;
- tier count;
- timer and progress bar;
- auto-fire;
- swim and dash.

Later in the first dive:
- supply pods;
- 10 event types;
- reels with rarity and rerolls;
- level pips;
- status meters;
- reactions;
- boss layers and their weak elements;
- the autopsy: layers, Anomaly class, specimen file.

**Count:** about 18 distinct systems in a first five-minute dive. For comparison, Brotato's first run uses about three (move, auto-fire, shop) and Vampire Survivors' about two (move, level-up pick).

### Wrong or contradictory information (bugs, not design)

| # | Seen | Status |
|---|---|---|
| 1 | Dying on tier 1 showed "Barrier · resisted" and "needed nanites for the barrier", with a nanites item in the build. | **Fixed** `c7e84ad`. Unmet layers read "not reached". The margin teaches what the first layer falls to, and never asks for an element already drafted. |
| 2 | The HUD said "TIER 1/5"; the result and share said "Tier 1 of 6". | **Fixed** `c7e84ad`: the HUD now counts out of 6. |
| 3 | The starter card headed KINETIC is Boing Bullets, whose element tag says Gravity. "Kinetic" is both a draft slot and an element. | Open: rename the slot (slice C1b). |
| 4 | The starter card's stat block is clipped at the card's bottom edge (Daisy Zapper loses its layer line). | Open (C1b). |
| 5 | "Lv 3" changes in the HUD, but nothing says what a level does: +4% damage each, silently. | Open (C1c). |

### Other evidence

- Standing still kills the diver in about 18 s on tier 1 (5 swarmers rush in). Nobody in the bot runs dies on tier 1. A human who hasn't learned to swim yet will, which is why the tank tutorial teaches swimming first.
- In the quick bot run, darts now do 18–20% of damage, up from 7% on 2026-10-27. Reactions and hooks still dominate (cycle 2).

### A constraint found while measuring

Hiding systems **mechanically** for new players would break the daily rule that everyone gets the same run: a day-1 player would face a different run than a veteran. So staging can only change what is **shown and explained**, never what happens. Events, pods and reactions still occur on the first dive; the new player just gets them explained one at a time (T2's queue) instead of all labelled up front.

## 2. Research

- **Hades:** a system can exist before it's explained. Boons have rarity from run 1, but the game says nothing about rarity until the player asks. The Codex holds depth for those who look.
- **Slay the Spire:** a keyword gets a tooltip the first time you meet it, and a card never names a keyword it doesn't use.
- **Brotato:** the shop shows item stats, but the character select and the first wave screen show almost nothing.
- **Into the Breach:** the game never shows a wrong number. Every preview is exact, so trust in the UI is total. This is why bugs 1–4 rank first: one wrong line makes a player doubt every other line.

## 3. Top three

1. **Truth first:** remove every wrong or self-contradicting line a new player can see (bugs 1–5).
2. **Day-1 surface:** cut what the screens show on dive 1 to what matters on dive 1 (T2, plus the starter screen and the HUD).
3. **One idea at a time:** the first time each system appears it gets one line, queued (T2).

## 4. Slices

| Slice | What | Files | Status |
|---|---|---|---|
| C1a | Autopsy truth, tier count | `ui/result.js`, `render/draw.js` | done `c7e84ad` |
| T2 | Lighter first briefing, layer line hidden until a boss is met, first-time lines queued and held during boss attacks | `ui/briefing.js`, `ui/hints.js`, `ui/lab.js`, `main.js` | in progress (own session) |
| C1b | Starter slot labels that don't collide with element names (Element / Control / Defense); stat block fits the card | `ui/lab.js` | after T2 lands |
| C1c | A level-up says what it did: a short "+4% DMG" pop by the hearts (Vampire Survivors and Brotato both make a level-up loud) | `render/draw.js` | next |
| C1d | Re-walk the first minute and update this table | — | after C1b |

## 5. Phone playtest targets (for Mathew)

- Die early on purpose: does the autopsy say something true and useful?
- Watch the "Lv" number: do you notice a level-up now, and does it say what it gave?
- First dive on fresh storage: is there any word you don't understand before your first kill?
