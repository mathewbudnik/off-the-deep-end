# Daily Lab: Rarity and Recognition

Status: design note from Mathew, 2026-10-28. Not approved for build yet. It sits next to `docs/2026-10-27-composable-items-augments-design.md` and should shape that design's Chunk 2 (items and pods) and the result screen.

## 1. Why: what Krillion gets right

Mathew's read on Krillion, the daily word game where rarer answers sink deeper:

- **Everyone plays the same daily prompts**, so scores can be compared, and a puzzle becomes a status symbol.
- **The goal isn't to be right but to be rare.** It's the same urge as wanting a rare username, or having known an artist before they made it big.
- **What brings people back is being seen.** We know the odd corners of our own heads (the niche things we love, the things nobody asks about) and we fear nobody will ever notice them. Krillion tells you that you *do* know niche things, and that you're one in a krillion.

Daily Lab already has the hard part: everyone dives the same seed each day. What's missing is turning *how unusual your run was* into something the game reflects back and the player can show off.

## 2. The principle

> A run is worth sharing when it says something about the player that few other players could say.

Clearing the boss is one way to feel good. Being rare is another, and it's available to every run, including the many that die on floor 6 (the 2026-10-27 playtest report has the boss floor causing most deaths).

## 3. What it adds

### 3.1 Rarity of the run

Compare the run against everyone else who dived the same seed:

- **Build rarity:** "Your build: 1 in 3,400 divers." Measured on the final build. A build counts as the set of owned items and augments, ignoring levels. If that is too fine-grained, use the 3 most-invested ids.
- **Pick rarity:** "Only 2% of divers took Frostbite Fang today."
- **Path rarity:** a first pick, counter element or reaction that few divers found.

### 3.2 Rarer finds sink deeper

The game's theme is depth, and Krillion's "rarer answers sink deeper" maps onto it directly. Add a **depth score** in metres:

- **Base depth** from how far the dive got: floors, then the boss's layers, then endless.
- **Rarity depth** added for unusual choices: an uncommon pick, an undiscovered or rarely found reaction, beating a boss layer without its counter element.

Depth is the number that gets shared. Clear time stays as a secondary stat for players who care about speed.

Guardrail: rarity must never beat surviving. A rarity bonus on a floor-2 death should not outrank a cleared run. Rarity depth is capped per floor reached, so going deeper is always the main path.

### 3.3 Recognition on the result screen

The autopsy screen already names the boss strain, the intended counter and the drafted elements. Add one to three lines that describe *this player*:

- "You found SHISH KEBAB. 4% of divers ever have."
- "You dodged 11 eel beams. Most divers dodge 3."
- "You're the only diver today who broke Prism Core's barrier without plasma."
- On a death: "You died on floor 4 with a build only 1 in 900 divers tried."

Rules for these lines:

- Pick the rarest true facts about the run, never generic praise.
- One idea per line, short, in the game's deadpan lab voice.
- Never invent a fact. If there isn't enough data, show fewer lines.

### 3.4 Share card: status without spoilers

The share card already avoids spoilers. Extend it with rarity and depth, still without revealing the build or the boss counter:

```
DAILY LAB #<day>
812 m deep · build 1 in 3,400
Floor 6 · boss layer 2
```

The interesting detail (which build, which reaction) stays on the player's own result screen. That gives friends a reason to ask about it.

## 4. Where the numbers come from

Real rarity needs everyone's results, and the game has no server: each result lives on one phone.

### 4.1 Now: simulated divers

Use the agent playtesters (`tools/playtest_report.mjs`). They can play several thousand runs of each day's seed, across the three bot strategies, with seeded variation. The build pipeline writes a small per-day table: how often each id was picked, each build signature, each reaction found, death floors, dodge counts. The game ships it as static data alongside the day.

Honesty rule: until real data exists, the copy must say *simulated* divers ("1 in 3,400 simulated divers"), or use a clearly fictional framing that the game owns ("1 in 3,400 test subjects"). It must never imply these are real players.

The bots also play differently from people: they never pick for style and they ignore some event goals. So simulated rarity is a placeholder for tuning the feeling, not a final answer.

### 4.2 Later: real divers

A tiny backend that accepts one anonymous result per device per day (build signature, picks, reactions, depth, death floor) and returns the day's distribution. With real data, the copy drops "simulated". It needs:

- no accounts;
- rate limiting;
- a daily reset;
- simple cheat resistance (results are replayable from seed + picks, so the server can check them).

## 5. How it fits the item design

- **No signposting stays.** The item design forbids telling players what synergizes. Rarity is revealed *after* the run, never on a pick card, so it rewards exploration without guiding it.
- **Named reactions** (item design §5.4) are the main source of "you found something rare". Recording which reactions each run discovers is enough to drive the lines in §3.3.
- **Weak or niche items** gain a purpose: a niche pick that rarely clears can still produce a proud, rare run.
- **Balance tooling:** the per-day rarity table is the same data the playtest report already makes, so it doubles as a balance check. If one build is the common answer every day, rarity flattens and the report shows it.

## 6. Open questions for Mathew

1. Should depth replace clear time as the headline number on the share card, or sit next to it?
2. Simulated rarity at launch, with honest copy, or wait for a backend before showing any rarity?
3. How strong should the rarity bonus be relative to floors reached? Suggested: at most one floor's worth of depth per run.
4. Should all-time discoveries ("4% of divers ever") count, or only today's dive?

## 7. Acceptance

- Every result screen shows at least one rarity line backed by data, or none if the data is missing. Never a made-up line.
- The share card shows depth and build rarity with no build, boss counter or reaction names.
- A cleared run always out-depths any run that died earlier on the same day.
- The per-day rarity table is generated by a repeatable tool and passes the existing determinism checks.
- A phone playtest confirms that the lines feel personal, not generic.
