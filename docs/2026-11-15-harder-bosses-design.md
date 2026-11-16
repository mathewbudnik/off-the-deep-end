# Harder bosses: a skill check, measured by skill

**Status:** provisional, built 2026-11-15. Mathew decides by playtesting.
**Ask (Mathew, 2026-11-15, after the boss retune):**
- He never loses to a boss except late in endless, and even then he kites it out over 5+ minutes.
- The bot playtests are not accurate about boss mechanics; the dodge windows are too easy.
- An average casual player should not beat the boss. Someone with gaming experience should, after several tries.

**Builds on:** `docs/2026-11-15-boss-retune-design.md` (calm layer 1, tight layers 2–3, even weekdays).

## 1. A truer measuring stick

The old reading bot answered every tell after 0.25 s and drafted like a solver. That is a top player with perfect attention, so its 50–75% kill rate said nothing about a human. `src/harness.js` now has three playtest players, and `tools/boss_skill.mjs` reports each one's boss kill rate per strain:

| Player | Reaction (`SKILL`) | Drafting (`SKILL_DRAFT`) |
| --- | --- | --- |
| ace | 0.25 s | synergy |
| gamer | 0.3 s | synergy |
| casual | 0.5 s | random |

A phone thumb has to see, decide and swipe, so this is a choice reaction, not a button tap. The casual player drafts at random because a casual player doesn't build combos on purpose. Measured with synergy picks, the casual bot's wins were almost all one solver-built combo (Echo of Violence + Desperado Dose + Meltdown Core).

**Targets (provisional):** casual ≤ 10%; gamer 20–35% per attempt, so a few tries; ace ≤ 55%.

## 2. What changed

| Change | Where | Was → now |
| --- | --- | --- |
| Warnings on layers 2 and 3 | `boss_moves.js` `LAYER_PACE.tell` | ×0.75 / ×0.55 → ×0.65 / ×0.5 (layer 1 stays ×1) |
| Pauses on layers 2 and 3 | `LAYER_PACE.gap` | ×0.65 / ×0.4 → ×0.6 / ×0.35 |
| Shortest warning | `TELL_FLOOR` | 0.4 s → 0.3 s |
| A later layer's hit | `world.js` `BOSS_HIT_EXTRA` | +1 heart on layers 2 and 3 (moves and boss shots; not adds or touch) |
| The stall clock starts | `waves.js` `FINAL_GRACE_SECONDS` | 90 s → 45 s (endless 45 → 30) |
| The stall clock also shortens warnings | `boss_moves.js` `ENRAGE_TELL` | warnings × enrage^-0.5, never under 0.3 s (new) |
| Daily boss health by strain | `world.js` `STRAIN_HP` | Prism Core ×1.35, Pyroclast ×1.35, Dread Maw ×0.85, Hive Mother ×0.85 |
| Pyroclast | `PYROCLAST` | 3 geysers (2), 4 globs (3), pools 4 s (3); the Geyser Field mutation 3 → 4 |
| Prism Core | `LENS` | beam 16 wide (12), shards 215 (195) |
| Rime Stalker | `RIME_STALKER` | scythe 1 heart (2), 2 spikes (3), blink cleaves 50 (64); it was unbeatable at every skill once later hits cost more |

**Borrowed from:** the berserk timers of WoW raid bosses and Isaac's Boss Rush clock, for the stall clock; Hollow Knight and Cuphead, whose late-phase tells run ~0.3–0.5 s.

## 3. Result

Boss kill rate for runs that reach the boss: 28 days, 3 seeds, `node tools/boss_skill.mjs 28 3`.

| Player | Before | After |
| --- | --- | --- |
| casual | 42% (synergy picks) | 5% |
| gamer | 63% | 36% |
| ace | 61% | 36% |

Per strain, the gamer: Dread Maw 17%, Hive Mother 10%, Prism Core 67%, Pyroclast 67%, Rime Stalker 18%, Sentinel 33%, Vector 42%. With 9–12 runs per strain, each figure is ±15%.

## 4. Open: sustain builds out-heal the boss

Prism Core and Pyroclast stay the soft days, and extra health barely moves them. Every Prism Core and Sentinel win lost 18–50 hearts in one fight, while losses lost 6–15. The boss lands its hits; builds with Fountain Fangs, Bloodlust and the pact regrow faster. A boss-floor healing cut (League's Grievous Wounds) would close this, but it cuts into the low-heart payoffs Mathew made borderline game-breaking on 2026-11-12. **Mathew's call.**

## 5. Balance gates

- `tests/balance.test.js`: the random bot's clear-rate floor went 0.02 → 0.01. This is Mathew's target of 2026-11-15, not a hidden regression; the blind random drafter clears about 1 day in 50. Every other bound is unchanged.
- Replay seeds moved: `runlog.test.js` endless run harness seed 2 → 0.

## 6. For the phone playtest

- Do layers 2 and 3 feel hard but readable, or do some hits feel unavoidable?
- How many tries does a boss take you now? The target for a practised player is a few.
- Does the stall clock end a kite-out in a way that feels fair?
