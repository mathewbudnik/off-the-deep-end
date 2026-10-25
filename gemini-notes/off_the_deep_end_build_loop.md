# Off the Deep End — Project & Build Loop Hub

**Current State:** Completed Iteration 80 · Ready for Iteration 81  
**Source File:** [`deep-end-daily.html`](file:///Users/mathewbudnik/Library/Application%20Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/deep-end-daily.html)  
**Workspace:** `/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0`  
**Claude Published Artifact:** [claude.ai/artifact/XG5Q8oyYBJUScpEykPRVhg](https://claude.ai/artifact/XG5Q8oyYBJUScpEykPRVhg)

---

## 🎮 The Game in One Paragraph

> A 2-minute daily roguelite. You are a deadpan escaped octopus test subject in a sinking lab. Three floors of 40 seconds: move and dash, darts fire automatically. Before each floor you inject 1 of 3 serums from a daily batch that everyone shares. Every serum visibly mutates you and changes what your darts or dash DO. One attempt per day; the result is a share card of your mutant and how deep you got. Fast, loud, chaotic, funny. Built for phone and desktop.

---

## 🧭 Non-Negotiable Design Rules

1. **The synergy IS the reward:** Never award points or score for finding combos. A crazier run is the payoff.
2. **Player-caused chaos only:** No serum makes enemies stronger, hunts you, copies you, or yanks your body. Cursed/side-effect serums only inconvenience you in silly ways.
3. **No ranked ladders or score competition:** Sharing = mutant card + depth reached.
4. **Strict color palette:**
   - Player & player effects: Warm (orange, red, pink, yellow, cream)
   - Enemies & enemy attacks: Cool (green, teal, cyan)
   - Magic: Purple reserved only for prismatic or abyssal magic.
5. **Tone:** Silly dark comedy. Octopus is deadpan, unbothered, dry, mildly inconvenienced.
6. **Minimal reading:** Labels of 3–5 words. Show effects on screen instead of describing them.
7. **Uniqueness:** If something reads as generic fantasy or a reskin, redo it.
8. **Run length:** ~2 minutes, 3 floors, 3 picks (Double Dose days: 4).

---

## 📊 Current Status & Tactics Checklist

| # | Tactic | Meaning | Status |
|---|---|---|:---:|
| 1 | Spin the vials | Serum cards spin like slot reels, lock in one at a time | ✅ Done |
| 2 | Rule-breaking tier | Before floor 3, one slot is an Abyssal serum | ✅ Done |
| 3 | Change a verb, not a number | Every serum alters darts/dash behavior immediately | ✅ Done |
| 4 | Grow it on the body | Camera holds while mutation physically grows (wet pop) | ✅ Done |
| 5 | 3-of-a-kind transform | 3 from one set transform you (e.g. Full Octopus) | ✅ Done |
| 6 | Hand-made pair reactions | ~10 reacting pairs; first trigger fills screen once | ✅ Done |
| 7 | Hitstop on kills only | 2-frame freeze on kills, 6 on elites/reactions | 🟡 Partial |
| 8 | Juice the enemies | Squash on hit, tracking eyes, shake on player chaos | 🟡 Partial |
| 9 | Floor peak ending | Spawn surge in last 10 seconds of each floor | ✅ Done |
| 10 | Side-effect serum | Huge buff paired with a silly self-inconvenience | ✅ Done |
| 11 | Jackpot day | ~1 in 8 days is a Double Dose day (extra pick) | ✅ Done |
| 12 | Name the day | Daily batches named; shows skipped serums on share card | ✅ Done |
| 13 | Share card teases | Silhouette + depth bar; names hidden until tapped | ✅ Done |
| 14 | Deadpan subject | Wants its tank lid back; deadpan line on serum & death | ✅ Done |

---

## 🧪 Latest Audit & Balance Findings (Iterations 76–80)

- **Deterministic Evaluation:** Seeding fixed in Iteration 75 (`sndRand`, `clock` resets).
- **Floor 3 Base Pressure:** Tuned to `2.55` in Iteration 79 to stabilize clear rate at `22.9%` (targeting ~25%).
- **Suction Cups:** Stick-and-burst added in Iteration 78 (darts deal +50% damage to stuck enemies). Average depth: `2.63 -> 2.75`.
- **Fission:** Buffed in Iteration 76 (75% of kills explode). Average depth: `2.44 -> 2.81`.
- **Abyss Serums:** Split (12%), Pocket Void (10%), Hollow Echo (7%), Library Ink (5%). Synergistic builds clear floor 3 at ~23%, while random pairs clear at only ~9% (confirming Rule 1).

---

## 🚀 How to Play & Test Locally

You can run and play the exact file in your browser right now:
```bash
open "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/deep-end-daily.html"
```
Or start a local test server with test hooks enabled:
```bash
cd "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0"
python3 -m http.server 8765
# Open: http://localhost:8765/deep-end-daily.html?sim
```

---

## 🎯 Next Decisions for Mathew

The build loop notes that **balance targets** and the **day streak feature** are awaiting your direction:
1. **Difficulty Target:** Keep floor 3 clear rate locked at ~23-25%, or adjust?
2. **Day Streak Feature:** How should consecutive daily plays reward or track without violating Rule 3 (no score/ranking)?
3. **Tactics 7 & 8 Polish:** Complete hitstop frame freezes and enemy squash juice.
