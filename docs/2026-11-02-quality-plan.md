# Quality plan: from working prototype to a game people keep opening

**Status:** provisional. Mathew decides by playtesting. **Ask (Mathew, 2026-11-02):** make Daily Lab feel professional and captivating from start to finish: enemies, weapons, sound, art, items, onboarding, players of every skill level. Overhaul anything that doesn't make sense. Then iterate in a loop, over and over, against what makes games succeed.

This doc has four parts:
1. what the game must feel like (the bar);
2. the principles we measure against, each borrowed from a game that proved it;
3. an honest audit of where each part of the game stands today;
4. the loop: how every iteration runs, and the order of the first cycles.

---

## 1. The bar

One sentence a player should be able to say after their first dive:

> "Every day there's a new monster in the lab, I got one shot at it, and I almost had it."

Three feelings carry that sentence:
- **I understood it without being taught.** The first 30 seconds explain themselves.
- **I got stronger in a way I chose.** Each pick visibly changed how the diver fights.
- **I want tomorrow's.** The run ends with a reason to come back, not a wall of numbers.

Anything that doesn't serve one of these three is cut, hidden until later, or folded into something that does.

---

## 2. Principles (borrowed, cited)

Each principle names the game that proved it and the check we run against it.

| # | Principle | Proven by | Our check |
|---|---|---|---|
| P1 | **One verb, mastered.** The core action is simple enough to learn in seconds and deep enough to improve at for months. | Vampire Survivors (move only), Downwell | A new player kills something within 5 s without reading anything. |
| P2 | **Every system arrives at the moment it matters, with one line.** | Hades (systems unlock over runs), Slay the Spire (keywords on first sight) | No screen in the first dive shows a term the player has not met. |
| P3 | **Juice is information.** Every hit, kill and pick has a sound, a flash and a number that tell you something. | Balatro (score counting), Nuclear Throne, Vlambeer's "Art of Screenshake" talk | Mute the game: can you still tell what's happening? Turn off the screen: can you hear it? |
| P4 | **Readable at a glance.** Enemies, threats and pickups are distinct by silhouette and colour before detail. | Brotato, Hades (telegraphs), Enter the Gungeon | Grayscale screenshot test: threats still read. |
| P5 | **Builds you can feel.** A pick changes how you play, not just a number. | Brotato, Risk of Rain 2, Balatro jokers | After 3 picks, two players' runs look different on screen. |
| P6 | **A daily ritual, shareable.** Same puzzle for everyone, one attempt, a spoiler-free result to share. | Wordle, Spelunky Daily Challenge, Balatro seeded runs | The share card makes a stranger curious without spoiling the boss. |
| P7 | **A loss that teaches.** Death shows what would have worked. | Spelunky, Hades (Mirror and Codex), Into the Breach | The autopsy screen names one concrete thing to try tomorrow. |
| P8 | **Respect the phone.** Short sessions, one thumb, no fiddly UI, runs on cheap devices. | Vampire Survivors mobile, Archero | One full dive under 5 minutes; 60 fps on a mid phone; every button ≥ 44 px. |
| P9 | **One art direction, held everywhere.** Every sprite, icon, font and screen looks like it came from the same lab. | Hollow Knight, Dead Cells, Darkest Dungeon | Lay any two screens side by side: same palette, outline weight and type. |
| P10 | **Depth lives behind a door, not in your face.** Experts get numbers and systems; newcomers never have to look. | Slay the Spire (tooltips), Celeste (Assist Mode), Hades (God Mode) | A first-timer never needs a tooltip to win a tier; an expert can find every number. |

---

## 3. Audit: where each part stands (2026-11-02)

Grades: **A** ship-ready, **B** good with known gaps, **C** works but doesn't captivate, **D** confusing or missing. Grades are my read of the code, the bot playtests and Mathew's notes, not a fresh human playtest. The first loop cycle replaces them with playtest evidence.

### 3.1 Core feel: movement, auto-aim, dash — **B**
- Good: nearest-enemy auto-aim (P1), dash with items, hitstop and shake, kill pops.
- ~~Gap: the gun barely matters (darts 7% of damage).~~ **Corrected 2026-11-03:** that was a counting error. The report filed shotgun pellets 2–6 and the rifle's non-proc shots under "hook". With every gun projectile tagged (`gun: true` on damage events), the gun does 68% of damage on shotgun days and 34–36% on pistol and rifle days (90 days, first-card bot).
- Gap: dash items were called weak (Mathew); V2 raised them, but nobody has tested it on a phone.

### 3.2 Enemies — **C → C+** (cycle 3: first-sighting lines, tinted placeholders; real sprites still needed)
- Good: 7 types with distinct behaviours (swarmer, runner, lunger, spitter, eel, puffer, marked).
- Gap: several share sprites (spitter draws as runner, eel as lunger, puffer as swarmer), so behaviours don't read (P4).
- Gap: there's no introduction beat. A new enemy type just appears among others.
- Borrow: Hades and Enter the Gungeon introduce a new enemy alone or in a small group first. We do this with the first tier each type appears in.

### 3.3 Bosses — **B**
- Good: three strains with layers, the Warden's charge and pound with clear openings, adds and enrage.
- Gap: "Floor 6 is the whole game": 49 of 72 bot deaths happen there. Tiers 1 to 5 risk feeling like a waiting room.
- Gap: Hive Mother and Prism Core don't yet have hand-made attack patterns like the Warden's.

### 3.4 Weapons — **C → B−** (cycle 2: shotgun and rifle range identity; pistol still flat)
- Four guns (dart, pistol, rifle, shotgun), one per day.
- Gap: guns differ in numbers, not in how you move. The best weapon designs (Enter the Gungeon, Nuclear Throne) change your positioning: shotgun pulls you in, rifle keeps you out.
- Gap: the gun's share swings by weapon (shotgun 68% vs pistol and rifle about 35%), because only the first pellet procs items. A shotgun day is a gun day; a rifle day is an item day. That may be good identity, or an imbalance; the playtest decides.

### 3.5 Items, reactions, status — **C+ → B−** (slice 2b started: items now show on the dart and the foe)
- Good: 45 items, 24 reactions (all fire), status builds (rupture, toxin), requires-gating, real numbers on cards.
- Gap: **complexity budget.** A first-time player meets elements, reactions, layers, statuses, meters, pips, rarities and rerolls in one dive. That's about eight systems in five minutes; Brotato teaches about three in its first run.
- Gap: many items are stat bumps you can't see on screen (P5).
- Gap: naming drifts. The code says augment, the intake says mutation, the docs say item.

### 3.6 Onboarding and difficulty for different players — **C → B−** (cycle 1 + T2; difficulty levels untouched)
- Good: intake, a coached first dive, the tank tutorial, first-time hints, T2 under way (lighter briefing, layer line hidden until the first boss, first-time lines).
- Gap: one difficulty for everyone. A daily game must work for a once-a-day casual and a min-maxer alike.
- Borrow:
  - **Spelunky Daily:** one shared run, but the leaderboard rewards depth, so a casual's tier 3 still counts.
  - **Celeste Assist / Hades God Mode:** an opt-in assist that's marked on the result, never hidden.
  - **Balatro stakes:** experts unlock harder modifiers after their first clear.
- Three player levels to design for:
  - **First-timer (day 1–3):** wants to understand and survive tier 3. Needs: one system at a time, a generous first tier, a clear "you got further" on death.
  - **Regular (day 4–30):** wants to beat the boss. Needs: readable boss patterns, builds that feel different, the autopsy telling them why.
  - **Expert (cleared once):** wants mastery and bragging rights. Needs: endless depth, clear time, a harder modifier, every number available.

### 3.7 Sound — **C → B−** (cycle 4: clear sting, boss wind-up, level-up, heartbeat; one music track)
- Good: a music track with ducking, synthesized hit/kill/crit/hurt/boom/dash/layer-break/shoot sounds, reel ticks and lock chimes.
- Gap: one theme for every state. No boss music, no tier-clear sting, no low-health tension.
- Gap: enemies make no sound; there are no audio telegraphs for boss attacks (P3, P4).
- Borrow: Hades layers its music by intensity; Vampire Survivors' pickup chime carries its whole reward loop.

### 3.8 Art and presentation — **C** (Gemini owns the sprites)
- Good: a palette, briefs (sprite quality, item icon revamp), the art guardrail audit.
- Gap: quality varies between assets (Mathew: "pretty mediocre" animations); several enemies share sprites; item icons lack detail.
- Gap: screens use different layouts and type sizes (P9). There is no single UI kit.

### 3.9 Daily loop, result and sharing — **B → B+** (cycle 1: a truthful autopsy; cycle 8: streak and countdown)
- Good: one attempt a day, dive number, specimen file and Anomaly rarity, share card, autopsy, archive.
- Gap: the reason to return tomorrow is weak in the result screen itself. Wordle shows a streak and a countdown; Spelunky Daily shows your rank.

### 3.10 Performance and phone fit — **B**
- Good: canvas ratio, perf mode, reduced FX, clutter work.
- Gap: no measured frame budget on a real low-end phone.

### 3.11 Code health — **B**
- Good: 893 tests, a determinism rule, a balance gate.
- Gap: about 10,400 lines with large files (world.js, main.js), legacy names (floor/tier, augment/item/mutation), docs that are history, not instructions. This slows every later change.

---

## 4. The loop

### 4.1 One cycle

Each cycle takes one **focus** (a pillar from §3) and runs these steps. A cycle is small: one to three days of work, ending in something Mathew can play on his phone.

1. **Measure.** Run the checks for the focus's principles (§2) and the bot playtest (`tools/playtest_report.mjs`). Add Mathew's latest phone notes. Write the evidence down, not impressions.
2. **Research.** Find two or three games that solved this exact problem. Cite how they did it.
3. **Pick the top three problems** by "how many players hit it" × "how much it hurts the three feelings in §1".
4. **Design the smallest change** that fixes each, as a slice in a short design doc (provisional, cited).
5. **Build** the slice with tests; `verify_build.mjs` must pass; never loosen a balance bound to hide a regression.
6. **Playtest.** Mathew plays on the phone, plus a fresh player when the focus is onboarding. Each slice names what to look for.
7. **Score.** Re-grade the pillar in §3 with the new evidence. Keep, revert or redo.
8. **Pick the next focus**: the lowest grade that the evidence says hurts the three feelings most.

Overhauls are allowed. When a system fails its check twice in a row, the next cycle asks "cut, merge or rebuild?" before "tune".

### 4.2 Every cycle also runs these standing checks

- **First-minute script:** play the first 60 seconds as a new player (fresh storage) and list every term, button and number seen. Anything not yet explained is a bug.
- **Grayscale and mute tests** (P3, P4).
- **Phone check:** 60 fps target, thumb reach, a 5-minute dive.
- **Clean-up budget:** each cycle removes at least one piece of legacy code or naming drift it touched.

### 4.3 Proposed first cycles (in order)

| Cycle | Focus | Why first | Candidate changes (to confirm in the cycle's Measure step) |
|---|---|---|---|
| 1 | **Onboarding and complexity budget** | It's the first thing every player meets. T2 is already half built. | Finish T2. Decide which of the eight systems a day-1 player sees; stagger the rest over the first dives (Hades). One name for items in UI and code. |
| 2 | **Core feel: guns with identity** | The 7% gun share was a counting error (real: 34–68%); what's left is that guns differ in numbers more than in how you move. | Give each gun a movement identity (shotgun close, rifle far) and check the shotgun's 68% against the others. |
| 3 | **Enemies readable and introduced** | Shared sprites and no intro beat break P4. | One sprite family per type (brief to Gemini); a "new enemy" beat the first tier a type appears; audio cue per type. |
| 4 | **Sound pass** | Cheap, big impact on feel. | Boss music layer, tier-clear sting, low-health tension, boss-attack audio telegraphs. |
| 5 | **Tiers 1–5 matter** | Most deaths are at the boss; the climb risks feeling empty. | A mid-run elite or mini-boss at tier 3; event pacing review. |
| 6 | **Player levels** | Casuals and experts both stay. | An opt-in assist that's marked on the result; an expert modifier after a first clear; endless curve fix. |
| 7 | **Art direction and UI kit** | Needs the earlier cycles' decisions first. | One UI kit (type scale, panels, buttons); a Gemini brief per pillar; side-by-side screen review. |
| 8 | **Come back tomorrow** | The ritual is the retention. | Streak and countdown on the result; tomorrow's teaser (strain silhouette); share card review. |

After cycle 8, the loop restarts from the lowest grade.

### 4.4 How the loop runs in practice

- Each cycle starts with a one-page cycle note in `docs/cycles/` (focus, evidence, top three, slices) and ends by updating the grades in §3 of this doc.
- I run Measure, Research, Design and Build. Mathew's phone playtest is the gate between Build and Score; nothing is merged to `main` without his yes.
- Gemini gets an art brief whenever a cycle needs sprites; code uses placeholders until they land.

---

## 5. Open questions (marked provisional, decided by playtest)

- Is eight systems too many even when staggered? Cycle 1 may propose cutting or merging some (for example folding status meters into reactions).
- Should the gun of the day stay one-per-day, or become the first pick (Brotato's character choice)?
- Does an assist mode belong in a one-attempt daily? Spelunky says no; Celeste says yes. Cycle 6 tests both.
- ~~**New (cycle 2):** the "median items 6–10" balance bound sits at exactly 10, so every survival-side change tips it to 11. Keep it, or re-baseline it?~~ **Decided 2026-11-03 (Mathew): keep 6–10.** Cycles 5 and 6 must make early tiers fairer without adding late survival; a change that tips deep runs to 11 items is paid for elsewhere or dropped.

## 6. Loop log

| Date | Cycle | Note | Commits | Grades |
|---|---|---|---|---|
| 2026-11-03 | 1: onboarding | `docs/cycles/2026-11-03-cycle-1-onboarding.md` | `c7e84ad` `41fc488` `f7460ed` (T2) `349952d` | onboarding C → B− |
| 2026-11-03 | 2: guns | `docs/cycles/2026-11-03-cycle-2-guns.md` | `bb52e79` `545afde` `9f98218` | weapons C → B− |
| 2026-11-03 | 3: enemies | `docs/cycles/2026-11-03-cycle-3-enemies.md` | `deaee5b` | enemies C → C+ |
| 2026-11-03 | 4: sound | `docs/cycles/2026-11-03-cycle-4-sound.md` | `0613a37` | sound C → B− |
| 2026-11-03 | 8: tomorrow | `docs/cycles/2026-11-03-cycle-8-tomorrow.md` | `b9acbbc` | daily loop B → B+ |

| 2026-11-03 | 7: UI (first pass) | `docs/cycles/2026-11-03-cycle-7-ui.md` | `45afeaf` | art and presentation: C (the 6-step type scale needs an art pass) |
| 2026-11-03 | items: visible items (slice 2b) | item design §10 2b progress | `b988a5d` `bafa487` + this | items C+ → B− (damage size, burn and slow tints, crit sparks, ghost dart) |

| 2026-11-03 | 5: early tiers (slice 1) | `docs/cycles/2026-11-03-cycle-5-early-tiers.md` | this | — (tier-2 synergy deaths 14 → 6, bound held) |

The items bound was kept (2026-11-03), so cycles 5 and 6 work inside it. The loop restarts at the lowest grade: items (C+), with slice 2b (visible items) of `docs/2026-11-01-item-pipeline-design.md`.
