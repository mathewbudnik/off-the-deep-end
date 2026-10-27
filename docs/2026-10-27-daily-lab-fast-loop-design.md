# Daily Lab: the fast loop (design, draft for Mathew's approval)

Follows Mathew's feedback of 2026-10-27 on the v2 build with Codex's overnight changes. Builds on `2026-10-25-daily-lab-v2-design.md` and `CLAUDE-GAMEPLAY-REWORK-HANDOFF.md` (the "Into the Deep" GDD). Where they differ, this document wins.

Marking: **[M]** = Mathew decided this. **[C]** = Claude's call, open to change.

---

## 1. Why

Mathew's verdict on the current build [M]:
- **The opening is too slow and wordy.** "For a quick paced Wordle type of game, you jump into it and you're just… a bunch of reading options. It's too slow. You don't really know what's going on."
- **The fight is too zoomed out.** The hero and enemies are too small, and there's no fast, fun feel.
- **The target feel:** "fast fast fast, like short form content, addicting". Apply the principles from our research playbook (https://claude.ai/artifact/9g66BhSZiwaFzVwjfbsMm6).

**Goal:** one tap from opening the link to choosing a mutation, about 3 minutes from DIVE to the boss, and something happening every few seconds without it ever reading as overwhelming.

**Anti-goals** (a failure even if it technically works):
- reading before playing;
- arithmetic before playing;
- several events shouting at once;
- tiny sprites in a big empty room;
- an autopsy that names a counter the fight doesn't actually use.

## 2. The run at a glance

| Time | What happens |
|---|---|
| 0:00 | **Briefing card**: today's boss portrait and layer icons, plus a DIVE button. Tap. [M] |
| ~0:02 | **Opening reel**: 3 cards spin, lock left to right, tap one. [M] |
| ~0:05 | **Floor 1**, 25 s: an instant swarmer rush and one bonus pod. Ends on a surge. [M: 3 min run; C: the split] |
| | **Reel** between every two floors: a breather, one tap. [M] |
| ~0:35–2:15 | **Floors 2–5**, 25 s each: events start, and density climbs every floor. [M: chaos; C: counts] |
| ~2:15 | **Boss**, about 45 s, 3 layers. [M] |
| ~3:00 | Win: the spoiler-free "DIVE SOLVED" share card. Lose: the autopsy. [M] |

The total is about 3 minutes [M]. That gives 5 floors of 25 s (was 30) plus a boss floor, so FINAL_TIER is 6 (was 8) with tier 6 being the boss floor [C]. Endless after the boss stays as in v2 §8, with tiers now 25 s [C].

## 3. Camera and scale [M: camera follows]

- **The camera follows the hero**, who sits in the middle of the screen. This replaces the fixed whole-arena view and the 360×640 "cabinet" frame in the uncommitted `index.html`. [M]
- **Zoom:** the visible area is about 180 world units wide on a phone in portrait, about 2× today. The hero then reads as thumb-sized. On wider screens, scale to show about the same area, capped so a desktop doesn't see the whole arena. [C]
- **The arena grows** to about 2.5 screens each way (roughly 450×800 world units, final numbers left to the builder) with solid walls, not endless. The station floor scrolls underneath. [C]
- **Look-ahead:** the camera leads about 20% of the view in the swim direction, smoothed so it never jerks. [C]
- **Edge arrows:** off-screen pods, hunt targets, elites and the boss each get a small arrow at the screen edge, coloured by meaning (warm means grab it, yellow means danger). Ordinary grunts get none. [C]
- **Spawns** happen just off-screen around the camera, from bulkheads, never on top of the player. Floor 1 opens with the 5-swarmer rush (already built in the uncommitted `waves.js` `OPENING_PACK`) moved to just off-screen. [C]
- Shake, hitstop and fx stay in screen space as they work now, and draw on top of the camera. [C]

## 4. Controls and shooting

- Keep **directional skill-shot firing** (committed `cd716b1`). Darts fly along the swim heading and snap onto enemies within ±25° in front. Nothing fires backwards automatically. [M via GDD]
- This replaces the earlier approved "aim lead" fix, which only made sense for auto-aim. [C]
- The touch controls stay as they are now. Changing to the GDD's drag-anywhere stick and swipe-to-dash is a separate decision and **not** part of this design. [C]

## 5. Briefing card [M]

- No words for the hint. It shows a **small image of today's boss** and **subtle icons**, Nightreign-style. [M]
- Content [C, within Mathew's rule]:
  - the dive number;
  - the boss portrait (its idle frame, dimmed and in silhouette, with eye glow);
  - **three small layer icons** in phase order (plating, a barrier bubble, flesh, swarm). They show *what the boss is made of*, not which element beats it. The player learns the matchups by playing, and the autopsy teaches them.
  - one DIVE button.
- The boss name appears as a title only (for example "THE SENTINEL"), since it's a name and not a hint. If Mathew wants no text at all, drop it. [C]
- About 2 s of animation, then waiting on the tap. Nothing to read. [C]

## 6. The reel (opening and between floors) [M]

- **Three big cards.** Each has one icon, a name of up to 5 words, a coloured element pip and a rarity rim. No price, credits, timer or description paragraph. [M: no reading; C: layout]
- **Spin:** cards cycle icons with rising ticks, then lock left to right with a thud each, done in about 1.1 s (already built in the uncommitted `lab.js` and `audio.playReelLock`). [M]
- **Tap a card:** the suit flashes, then a GO banner, and the fight starts. [M]
- **No countdown pressure.** After about 5 s untouched, the middle card pulses, and at about 8 s it is picked automatically. [C]
- Holding a card (long-press, or hover on desktop) shows its full description and the `augment-copy.js` inspection text, for players who want it. [C]
- **The opening reel** draws from the three branches in `daily.js` `DRAFT_BRANCHES` (element / kinetic / defence), seeded per day. **Each between-floor reel** offers 3 seeded augments from the full library with v2 rarity weights that rise per floor. Duplicates level up (max 3) as in v2. [C]
- The **counter guarantee** (Codex's annual seed audit) must still hold: across the day's reels, the boss's counter elements are reachable for every player. [C]

## 7. Bonus pods [M]

- Pods **crash in mid-fight** at seeded times: 1 on floor 1, then 2 per floor [C]. An edge arrow points to each one.
- **Grab window:** about 6 s, then it's gone. [C, matching the current 6 s pod life]
- Standing in it opens the same 3-card reel, **paused**. Tap one and you're back in. [C]
- **Pod picks are free.** There's no wallet. See §9, which is the main open question for Mathew. [C]

## 8. Chaos events [M: all of them, as long as it doesn't read as overwhelming]

**Event list** [M]:
- swarmer surge (last 8 s of every floor);
- hunt target (flees, drops a reward);
- hold zone;
- collector canisters;
- elite ambush;
- no-dash curse;
- untouched;
- frenzy;
- close call;
- keep-away VIP;
- a flooding or venting hazard (new; a visual floor hazard that slows or pushes, never instant damage).

**Anti-overwhelm rules** [C, within Mathew's rule]:
1. **One event at a time**, with at least 5 s of nothing between events.
2. **Floor 1 has no events**, only the rush and a pod. From floor 2 there's 1 event per floor, rising to 2–3 by floor 5.
3. **Each event gets one banner**: icon plus 2–3 words ("HUNT IT", "HOLD ZONE", "NO DASH"), for about 1 s. It then shrinks into a corner tag with a countdown ring.
4. **Colour carries meaning:** yellow means danger, warm means grab it, and nothing else competes. This follows the art-spec palette rules.
5. Pods and events never land on the player or overlap each other's zones.
6. All schedules are **seeded and fixed per day** (v2 §14 determinism).

**Event rewards** (no gold, see §9): an extra pick, a heal, a reroll of the next reel, or a level-up of a random owned augment. The reward icon shows on the banner. [C]

## 9. Economy: no gold, free picks [M]

Mathew: "Rip the gold. I want the randomness of the augments and synergy to be the part that players try to build off of. Make the game off free picks and the synergy." [M]

So the game has no wallet arithmetic at all:
- reel picks are free;
- pods are free;
- events give items, never gold;
- the 12-card lab, credits, shop prices and coins are all gone.

This **overrides v2 §4**. [M]

**The build is the game** [M]:
- The fun is reading the random offers and building synergies from them: duplicates level up, there are hidden pair reactions, sets transform you, and elements counter the boss.
- Every pick should feel like it could start or finish a combo.

**Offer seeding: the middle path** [M]:
- Same day, same choices, same offers.
- The opening reel is identical for everyone.
- Every later reel and pod offer is seeded by **the day plus the picks made so far**. Two players who pick the same get exactly the same offers, and they branch once they choose differently.

Luck never favours one player over another; only choices differ.

**Synergy lean** [M: increased likelihood for pairs]:
- Because the offers know your build, the generator leans toward cards that pair with what you own. For example, about 1 card in 3 is linked to an owned augment's set, element or reaction. [C: the ratio]
- Synergies show up often but are never guaranteed.

**Counter guarantee on every path** [C]:
- The §13b counter guarantee must hold on every pick path, not just one. That's about 3^5 reel paths a day (pod picks add a bounded number more).
- The annual seed audit checks all of them.

Scarcity now comes from limited picks instead:
- about 5 reel picks;
- 2–4 pods you actually reach;
- event rewards.

That fits v2's "about 7–9 augments, never everything" target. Mythics come only from the floor 4/5 reels or a lucky pod.

## 9b. The synergy web (end of run) [M]

After every run, win or lose, show a **web of the run's build and paths**. [M]

What it shows [C]:
- **Your path:** one node per pick, in order (reel 1 → reel 2 → … plus pod picks).
- **The road not taken:** the two cards you passed at each reel, as dim side nodes.
- **Synergy links between your augments:** found pair reactions and set progress are lit lines. Links you were one pick away from show as faint dotted lines marked "?". Hidden reactions stay hidden until discovered (v2 rule), so an undiscovered link never shows its name.
- **The boss counter:** element nodes ring the web, and today's counters glow on the autopsy.

How it looks and behaves [C]:
- It's icons and lines only, no paragraphs. Tap a node for its name and short line.
- It's built from data the run already has (picks, offers seen, reactions fired). No new sim state is needed beyond logging the offers seen at each pick.
- **Sharing:** the share card stays spoiler-free text. The web is an in-game screen, and an optional image of it can come later.

## 10. The boss puzzle ("Connections") [M]

- Wire Codex's engine into the real fight. That means `elements.js` (5 elements, statuses, the 49-augment map) and `bosses.js` (3 strains, 3 layers each, daily rotation), from branch `codex/engine-claude-loops`. Tabled in its integration doc. [M]
- **The matchup table is v2 §9**, unchanged. [M]
- **The boss shows its layer visually:**
  - metal plating;
  - a glowing barrier bubble;
  - raw flesh;
  - a swarm cloud.
- Right-element hits show big element-coloured numbers with a crunch. Wrong ones show small grey numbers. [C]
- **A layer break** gets a screen-shatter, a hitstop of about 150 ms and a new attack pattern. Boss attack sets follow the GDD §6.3 concepts. [M]
- Your damage gets its element from your augments (v2 §9). Kinetic is neutral. [M]
- **The autopsy** (committed `ab3b91e`) becomes true once this lands. It shows the boss, its layers, the counter and what you drafted, using the same layer icons as the briefing card. [M]

## 11. Feel rules carried over

These are from the research playbook and earlier approvals:
- hitstop on kills only, shorter in crowds;
- squash on hit;
- shake only on chaos the player causes;
- no red border;
- no damage rumble.

The approved fix batch is folded in here:
- soften the boss-hit pause;
- drop the border and rumble;
- move the mute button to a top corner, clear of the HUD in the new layout.

The aim-lead fix is dropped (see §4).

## 12. What's already built and what happens to it

| Piece | Status | Fate |
|---|---|---|
| Directional firing (`cd716b1`) | committed | keep |
| Floating dots removed (`41e2c44`) | committed | keep; needs Gemini's suit-stage art |
| Autopsy + share card (`ab3b91e`) | committed | keep; becomes true with §10 |
| 3-card reel `lab.js` + `playReelLock` | uncommitted | keep, adjust to §6 |
| Opening swarmer pack, hurtboxes, pushboxes | uncommitted | keep, spawn off-screen |
| Shot sprites, ground shadows | uncommitted | keep |
| 360×640 cabinet `index.html` | uncommitted | replace with the follow camera |
| Balance tests | 4 failing on the dirty tree | retune for the new loop |

## 13. Left to the builder [C]

- Exact zoom, arena size, floor length split, spawn curve, event timing and pod count within the targets above.
- Camera smoothing, and edge-arrow look and size.
- **Autopilot harness:** it must work with the camera-agnostic sim. The camera is render-only, and the sim stays deterministic, with no `Math.random` or `Date`.
- **Balance targets carry over from v2:**
  - a good build sometimes clears;
  - a random build almost never does;
  - about a 5% first-try boss clear for a human, decided by Mathew's playtest.

## 13b. Builder-check rulings [C]

- **Base.** Step 0 stabilises the tree:
  - commit the reviewed, kept pieces from §12 (reel, opening pack, hurtboxes and pushboxes, shot sprites, shadows), in their own commits;
  - leave the cabinet `index.html` out;
  - mark the 4 balance tests as expected to change in step 2.

  For the engine, `codex/engine-claude-loops` is authoritative. The tree's `elements.js` and `bosses.js` are unchanged copies of it. Step 4 ports what's still missing (targeting, the status engine wiring, the `daily.js` counter repair) by cherry-picking, never a blind merge.
- **Timing beats counts.** The 3-minute run wins. Per floor:
  - floor 1: the rush and 1 pod;
  - floors 2–3: 1 pod and 1 event;
  - floors 4–5: 1–2 pods and up to 2 events.

  The surge is the last 6 s of each floor and doesn't count as an event. The scheduler drops anything that doesn't fit the 5 s gap rule.
- **Counter guarantee.** For each of the boss's first two layers, at least one card carrying its strong element appears on the day's reels, opening and between-floor alike. This is deterministic per day, checked by the annual seed audit.
- **Pauses.** A pod reel and a between-floor reel stop the whole sim: the floor timer, event timers and spawns all freeze. The auto-pick timer runs in UI time only. The harness picks instantly by strategy.
- **Input.** The stick stays relative to where the thumb lands, so the follow camera is a render transform plus a screen-to-world conversion for any pointer use. Movement input doesn't change.
- **Art.** Placeholders are fine for the boss portrait, layer icons and edge arrows (simple palette-correct shapes). Gemini gets a request in `docs/agent-handoff.md`, and the build never waits on art.
- **Economy fallout (§9 approved).** Delete the lab credits, the shop screen, coin drops and prices, along with their tests. Challenges become §8 events with item rewards. `pod.js` and `reward.js` are reused for the free 3-card pick.

## 14. Build order [C]

0. Stabilise the tree (§13b).
1. Camera, scale and arena: follow camera, zoom, bigger arena, edge arrows, off-screen spawns.
2. The loop:
   - briefing card;
   - reels between floors (the shop goes);
   - 5 floors of 25 s;
   - free pods;
   - economy removal;
   - balance retune.
3. Chaos events: the scheduler, banner and anti-overwhelm rules, plus the new hazard.
4. Boss puzzle: wire the elements and bosses engine, the layer visuals and break moments, and the briefing layer icons.

Mathew playtests after each step.

## 15. Parked for a later stage

- **The hero should physically interact with items and weapons** [M, 2026-10-27]. Mathew: "our character doesn't look like they interact with the items in game, holding weapons looks odd, they should interact with the character… not now, but note it for when we implement more."
  - Today the dart gun, muzzle spark and mutation pieces are separate overlays pasted onto the suit sprite. They don't move with the hands or body.
  - Later work: hand-anchored weapon poses per animation frame (aim, recoil and reload in the arms), mutation pieces that deform or attach to body slots, and pickup or equip moments (the hero grabs the pod item, the suit visibly absorbs the mutation).
  - This needs Gemini art (per-frame hand/slot anchors, weapon-holding frames) plus code to read those anchors.
