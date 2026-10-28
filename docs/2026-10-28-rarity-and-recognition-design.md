# Daily Lab: Rarity and Recognition

Status: design note from Mathew, 2026-10-28, with his decisions recorded in §6. Not approved for build yet. It sits next to `docs/2026-10-27-composable-items-augments-design.md` and should shape that design's Chunk 2 (items and pods) and the result screen.

## 1. Why: what Krillion gets right

Mathew's read on Krillion, the daily word game where rarer answers sink deeper:

- **Everyone plays the same daily prompts**, so scores can be compared, and a puzzle becomes a status symbol.
- **The goal isn't to be right but to be rare.** It's the same urge as wanting a rare username, or having known an artist before they made it big.
- **What brings people back is being seen.** We know the odd corners of our own heads (the niche things we love, the things nobody asks about) and we fear nobody will ever notice them. Krillion tells you that you *do* know niche things, and that you're one in a krillion.

Daily Lab already has the hard part: everyone dives the same seed each day. What's missing is turning *how unusual your run was* into something the game reflects back and the player can show off. The goal is to capture that feeling in Daily Lab's own lab language, not to copy Krillion's form.

## 2. The principle

> A run is worth sharing when it says something about the player that few other players could say.

Clearing the boss is one way to feel good. Being rare is another, and it's available to every run, including the many that die on floor 6 (the 2026-10-27 playtest report has the boss floor causing most deaths).

## 3. What it adds

### 3.1 Rarity of the run

Compare the run against every subject who dived the same seed:

- **Build rarity:** "Your build: 1 in 3,400 subjects." Measured on the final build. A build counts as the set of owned items and augments, ignoring levels. If that is too fine-grained, use the 3 most-invested ids.
- **Pick rarity:** "Only 2% of subjects took Frostbite Fang today."
- **Path rarity:** a first pick, counter element or reaction that few subjects found.

### 3.2 Our own hook: the specimen file

Krillion sinks rarer answers deeper, and Daily Lab is already underwater, so a depth score would read as a copy (Mathew, 2026-10-28). Daily Lab's own identity is the **lab**: the diver is a test subject, every pick is a mutation, the boss is a strain and the run ends in an autopsy. Rarity should speak that language.

**Every run produces a specimen file**, with two numbers on two separate axes so rarity can be big without cheapening a clear:

- **Survival:** how far the subject got (floor, boss layer, endless tier). This is the existing result.
- **Anomaly:** how unlike every other subject today this one was, from build, pick and path rarity plus discoveries (§3.3). Shown as a class with a count: **ANOMALY CLASS IV · 1 in 3,400**.

Suggested classes (tune on simulated data):

| Class | Name | Rarer than |
| --- | --- | --- |
| I | Baseline | most subjects |
| II | Deviant | 75% |
| III | Aberrant | 95% |
| IV | Anomaly | 99% |
| V | Unclassified | 99.9%, or a discovery no simulated subject made |

Class V is the moment this note is really for: the lab literally has no category for you.

Rarity is meant to feel substantial. Because Anomaly is its own axis, a floor-4 death can still be a Class V specimen, and that is a run worth sharing. A cleared Class I run is a good run too, just a common one.

Name options for the overall idea: **Anomaly** (recommended), **Mutation Index**, **Specimen Class**, **Genome Rarity**. *Anomaly* is short, already in the game's register ("EXPERIMENT TERMINATED"), and reads as a compliment.

### 3.3 Discoveries: the in-run moment

Finding something rare has to feel special *when it happens*, not only on the result screen. A **discovery** is a named reaction, or another notable first (a boss layer broken without its counter element, a rare transformation), that few simulated subjects found on today's seed.

- **The first time a reaction fires**, the existing banner names it.
- **If it is also rare today** (found by under 5% of simulated subjects), add a **NEW TO SCIENCE** stamp and a 0.3 s slow-down. Play a distinct discovery sting (a rising chime over the boom) and briefly flash the reaction's colour at the screen edge.
  - It should feel like a jackpot without hiding danger: enemies keep their wind-up tells, and the stamp sits clear of the hearts.
- **Discoveries are logged** in a persistent **lab notebook** on the device: what, when, which day and how rare.
  - The notebook is the long-term collection that makes "I found that" last beyond one run.
  - Entries the player hasn't found stay as unlabelled silhouettes, never as hints.

### 3.4 Recognition on the result screen

The autopsy screen already names the boss strain, the intended counter and the drafted elements. Add the specimen file and one to three lines that describe *this subject*:

- "You found SHISH KEBAB. 4% of subjects ever have."
- "You dodged 11 eel beams. Most subjects dodge 3."
- "You're the only subject today who broke Prism Core's barrier without plasma."
- On a death: "Terminated on floor 4 with a build only 1 in 900 subjects tried."

Rules for these lines:

- Pick the rarest true facts about the run, never generic praise.
- One idea per line, short, in the game's deadpan lab voice.
- Never invent a fact. If there isn't enough data, show fewer lines.

### 3.5 Share card: status without spoilers

The share card already avoids spoilers. Extend it with the specimen file, still without revealing the build, the boss counter or discovery names:

```
DAILY LAB #<day> · SUBJECT 0427
ANOMALY CLASS IV · 1 in 3,400 subjects
Survived: floor 6, boss layer 2
Discoveries: 2 (1 new to science)
```

The interesting detail (which build, which reaction) stays on the player's own result screen. That gives friends a reason to ask about it.

## 4. Where the numbers come from

Real rarity needs everyone's results, and the game has no server: each result lives on one phone.

### 4.1 At launch: simulated subjects

Use the agent playtesters (`tools/playtest_report.mjs`). They can play several thousand runs of each day's seed, across the three bot strategies, with seeded variation. The build pipeline writes a small per-day table: how often each id was picked, each build signature, each reaction found, death floors, dodge counts. The game ships it as static data alongside the day.

**Decided (Mathew, 2026-10-28): launch with simulated rarity.** The lab framing makes this honest by design. The counts are the lab's own "test subjects" for the day ("1 in 3,400 subjects"), which is literally true. The copy must never imply these are real players. When real data arrives, the wording can change to "divers".

The bots also play differently from people: they never pick for style and they ignore some event goals. So simulated rarity is a starting point for tuning the feeling, and it should move to real data once that exists.

### 4.2 Later: real divers

A tiny backend that accepts one anonymous result per device per day (build signature, picks, discoveries, survival, Anomaly) and returns the day's distribution. It needs:

- no accounts;
- rate limiting;
- a daily reset;
- simple cheat resistance (results are replayable from seed + picks, so the server can check them).

## 5. How it fits the item design

- **No signposting stays.** The item design forbids telling players what synergizes. Rarity is revealed *after* the run (or at the moment of discovery), never on a pick card, so it rewards exploration without guiding it.
- **Named reactions** (item design §5.4) are the main source of discoveries. Recording which reactions each run finds is enough to drive §3.3 and §3.4.
- **Weak or niche items** gain a purpose: a niche pick that rarely clears can still produce a proud Class V specimen.
- **Balance tooling:** the per-day rarity table is the same data the playtest report already makes, so it doubles as a balance check. If one build is the common answer every day, Anomaly flattens and the report shows it.

## 6. Decisions and open questions

Decided by Mathew, 2026-10-28:

1. **Simulated rarity at launch**, framed as the lab's own test subjects (§4.1).
2. **No depth score.** It reads as a copy of Krillion's underwater depth. Daily Lab uses its own lab framing: the specimen file, Anomaly class and discoveries (§3.2, §3.3).
3. **Rarity should feel substantial and cool.** It gets its own axis (Anomaly), not a small bonus on survival.
4. **Finding a rare reaction should feel unique and satisfying.** Hence the in-run NEW TO SCIENCE moment and the lab notebook (§3.3).

Still open:

- The name: *Anomaly* (recommended), *Mutation Index*, *Specimen Class* or *Genome Rarity*.
- Do discoveries count against today's seed only, or all-time? Suggested: rarity is always measured against today's seed; the notebook keeps all-time discoveries.
- What counts as a discovery beyond named reactions? The list will grow with Chunk 2's items.

## 7. Acceptance

- Every result screen shows the specimen file and at least one rarity line backed by data, or no lines if the data is missing. Never a made-up line.
- The share card shows the specimen file (Anomaly class, subject count, survival, discovery count) with no build, boss counter or discovery names.
- Survival and Anomaly stay separate. A rare early death never outranks a clear on survival, and a clear never gets Anomaly it didn't earn.
- A rare discovery triggers the NEW TO SCIENCE moment in the run, and it is logged in the notebook.
- The per-day rarity table is generated by a repeatable tool and passes the existing determinism checks.
- A phone playtest confirms that the lines and the discovery moment feel personal and satisfying, not generic.
