# Daily Lab v2: design (draft for Mathew's approval)

Follows Mathew's first playthrough of v1 (2026-10-25). Builds on `2026-10-24-daily-lab-design.md`; where they differ, this document wins.

Marking: **[M]** = Mathew decided this. **[C]** = Claude's call, open to change.

---

## 1. Why v2

Mathew beat v1 on his first try. What he liked: lots of items, customization and synergy; the final boss push. What was wrong [M]:
- Tiers too long; the start feels stale and boring.
- Too easy; difficulty did not climb fast enough to match the items you collect.
- Too much money; you could buy and max almost everything, so wrong buys never hurt.
- Enemies only got more health; they need mechanics.
- Overtime reset the difficulty (enemies and health felt weaker at its start).

Goal: a fast, punishing run where you **can't get everything but can still become strong**, beating the boss is rare (about 5% of first tries) and earned by a strong build or very clean play. [M]

## 2. Things that stay

- One seeded run per day, the same for everyone; one attempt per day. [M]
- Opening lab with a credit bank; hidden synergies are discovered, never shown. [M]
- Augment tiers common / rare / prismatic / mythic; buying a duplicate levels it up (max 3). [M]
- Borderlands-style damage numbers. [M]
- Tuning: rough-tune with the autopilot, then by Mathew's playtests (the bot underestimates a human). [M]

## 3. Pace

- Tiers last **30 s** (was 40), 8 tiers then the boss. [M]
- Between tiers, a **15 s timed shop** (leave early allowed). [M]
- The lab stays 40 s, 10 credits, 12 augments, and will also show the daily seeded gun (stage 3) and the boss hints (stage 5). [M]
- About **20 enemies on screen** at the busiest moment (v1 allowed 220). Fewer enemies, each one mattering. [M]
- A tier-1 grunt dies in **2-3 basic shots**; difficulty comes from behaviour, not health. [M]

## 4. Economy

- A good run ends with about **7-9 augments**, some levelled, never everything maxed. [M]
- Gold is roughly **half from kills, half from challenges**. [M]
- **Prices rise as the run goes on, everywhere** (shop and pods), and gold income scales up too, balanced so the targets above hold. [M]
- **Mythics**: reachable by saving across several shops, or by luck from a pod. [M] (The arena box gives weapons only.)

## 5. Challenges (stage 1)

- **Pop up mid-fight**, seeded per day (same for everyone). Some tiers have none, some have one. [M]
- Reward **scales with difficulty**, and the reward is shown when the challenge appears. [M]
- **Failing costs nothing**: you just miss the reward. [M]
- Types in the first batch [M]:
  - **Hold the zone**: stay inside a highlighted circle for X s in total.
  - **No dash**: don't dash for the rest of the tier.
  - **Untouched**: take no damage for X s.
  - **Hunt the marked**: kill a marked enemy before it escapes or time runs out.
  - **Frenzy**: kill X enemies within Y s.
  - **Collector**: grab canisters around the arena before they fade.
  - **Close call**: kill X enemies at point-blank range.
  - **Keep away**: don't let the marked VIP drone get touched for X s.

## 6. Drop pods (stage 1)

- A pod lands mid-fight at a seeded moment: **0 or 1 per tier** in regular mode. [M]
- It sells **3 augments**; stand in it to choose one. **Prices rise as the game goes on.** [M]
- Pods are also the main augment source in endless. [M]

## 7. Enemies

- **Stage 1: a new Lunger type** with a clear wind-up glow, then a fast dash, and a short recovery after a miss. [M]
- **Seeded per day**: which behaviours appear, and in what order, change daily. [M] Stage 1 deliberately has only grunts and the Lunger; daily variety grows with later stages. [M]
- **Stage 2**: elites (bigger and tougher) that **dodge shots** and carry **element affixes** (Risk of Rain style). Shield and armour come in with the layers. [M]
- **Later**: ranged bullet patterns (spreads and rings). [M]

## 8. Endless (replaces overtime; stage 1)

- After the boss you choose **End** or **Continue**. [M]
- Continue = **no reset**: the same build, health and difficulty carry on, and it keeps getting harder. [M]
- **No shop interruptions**. The counter ticks up every 30 s with no pause. [M]
- Loot in endless: **drop pods** (augments) and a **boss reward** (pick 1 of 3 augments). The arena box joins in stage 3. [M]
- **An endless boss every 5 tiers**. After each one you choose End or Continue again. [M]
- **On Continue after an endless boss**, the game pauses for the pick-1-of-3 reward and you get a **partial heal**. [M]
- After about **3 minutes of endless it gets really hard**, through **both** tougher enemies (health, damage, speed) **and** a slowly rising enemy cap above 20. No hard time cap; the ramp ends almost every run within about 15 min in total. [M]
- Until the handmade bosses exist (stage 5), endless bosses reuse today's boss. [M]

## 9. Elements and defence layers (stage 2)

- **Five elements** [M]: Radiation, Plasma, Cryo, Nanites, Gravity.
- **Each applies a status** [M]:
  - **Radiation**: decays armour.
  - **Plasma**: burns.
  - **Cryo**: slows, then freezes.
  - **Nanites**: eat shields and spread to neighbours.
  - **Gravity**: pulls enemies together and staggers them.
- **Damage numbers use element colours** [M]. Enemies and their attacks keep their own palette, so threats stay readable.
- **Defence layers** [M]: Flesh, Plating, Barrier, Swarm.
- **Matchups** [M] (strong ×1.5, weak ×0.75):

| Element | Strong against | Weak against |
|---|---|---|
| Plasma | Flesh | Barrier |
| Radiation | Plating | Swarm |
| Nanites | Barrier | Flesh |
| Gravity | Swarm | Plating |
| Cryo | none (neutral) | none (sets up freezes) |

- **Layers do the hard blocking** [M]: multipliers stay soft, but a thick layer (on the boss above all) is stripped quickly only by the right element. A player who never adapts gets stuck.
- Layers set the base rules; individual enemies and bosses can add their own quirks. [M]
- **Damage gets its element from both your weapon and your augments.** [M]

## 10. Weapons and the arena box (stage 3)

- Everyone starts with the same **daily seeded gun**, shown in the lab. [M]
- **Two weapon slots, both firing.** [M]
- **Variants with similar time-to-kill** [M]:
  - **Blaster**: all-round.
  - **Shotgun**: strong up close.
  - **Rifle**: less damage, faster fire, faster bullets.
- **Weapons have tiers and can be levelled with coins.** [M]
- **Where to get them** [M]: the shop slot, challenge prizes, elite drops, and the **arena mystery box**.
- **The box sits in the arena** (walk to it mid-fight). It gives **weapons only**, and its price rises each time you use it, like Risk of Rain's shrines. [M]

## 11. Bosses (stage 5)

- **Three handmade bosses** rotate, each with daily weakness variations. [M]
- **Three phases.** Each phase ends with an obvious layer or shield break, then new behaviour. [M]
- **Starting concepts** [M]:
  - **Sentinel**: an armoured walker. Plating, then Barrier, then Flesh.
  - **Hive Mother**: spawns swarms. Swarm, then Flesh, then Barrier.
  - **Prism Core**: a stationary turret that fires bullet rings. Barrier, then Plating, then Flesh.
- **Hints in the lab, never spelled out** [M]: visual cues (a frosted shell suggests Plasma) plus small element icons with no labels.

## 12. Hidden reactions

- They stay for now. **Rework when elements land** (stage 2) so the two systems don't overlap. [M]

## 13. Build order [M]

1. **Stage 1, pace and pressure**:
   - 30 s tiers and the 15 s shop.
   - About 20 enemies; grunts die in 2-3 shots.
   - The Lunger.
   - Challenges (all 8 types).
   - Drop pods.
   - Rising prices and scaling gold.
   - Endless replacing overtime.
2. **Stage 2, elements**:
   - The 5 elements and their statuses.
   - The 4 layers.
   - Elites (dodging, element affixes).
   - The reaction rework.
3. **Stage 3, weapons**: the daily gun, 2 slots, the 3 variants, tiers and levelling, and the arena box.
4. **Stage 4**: ranged patterns, plus any challenge additions from playtests.
5. **Stage 5, bosses**: the 3 handmade bosses with phases, and boss hints in the lab.

Mathew plays each stage before the next one starts.

## 14. Left to the builder (stage 1) [C]

- The exact numbers within the targets above: X/Y values per challenge, reward sizes, price curve, gold curve, Lunger stats, spawn curve, and the endless ramp.
- The challenge HUD: a short banner, a progress ring and a timer, kept readable at 375 px.
- Pod visuals and how long you must stand in a pod.
- **Shop and pods overlap.** Both use the same rising price curve, and the shop keeps 3 offers plus a reroll.
- **Determinism.** Each system gets its own seeded random stream: spawns, challenge schedule and parameters, pod schedule, pod offers, shop offers, endless rewards. Challenges and pods appear at **seeded fixed times within a tier**, never triggered by player actions, so every player sees the same schedule. The autopilot harness stays deterministic.
- **Baseline.** v1's wave table, enemy health curve, gold per kill and prices are **replaced**, not scaled, to meet the targets in sections 3 and 4.
- **When stage 1 is done.**
  1. The autopilot gives a rough tune: a random build almost never clears, and a good build sometimes does.
  2. Then **Mathew's playtest decides**, against two targets: a boss clear about 5% of the time on a first try, and about 7-9 augments in a good run.
- **Challenge timing.**
  - Only one challenge is active at a time. It runs until it succeeds or the tier ends, and never pauses the tier clock.
  - The seeded start time always leaves enough of the tier to finish it.
  - Rewards are gold only in stage 1.
  - Marked and VIP enemies count toward the 20-enemy cap.
- **Price curve.** Prices are a function of the tier number (in endless they keep rising, uncapped). The mythic price is set against the expected gold income so that saving across about 3 shops reaches one. Pods use the same prices as the shop.
- **Pods.**
  - The fight keeps going while you stand in a pod.
  - A pod despawns after about 10 s if you haven't picked.
  - It never lands on the player or inside a challenge zone.
  - Offers come from the full library, not repeating the current shop's offers, with the usual level-up rules.
  - Unaffordable offers are greyed out, and leaving costs nothing.
- **Lunger placement.** Lungers are added on top of grunts (they don't replace them), from a seeded tier between 2 and 4 onward.
- **The 15 s shop.**
  - Its clock starts when the tier ends, and it moves on automatically at 0.
  - "Next tier" leaves early.
  - The shop before the boss is timed too.
- **Result and saves.**
  - The result screen and share text show "Endless: tier N, bosses beaten B" in place of overtime time.
  - Saves are keyed per day, so a v1 save simply belongs to an earlier day. The attempt record gets a version field.

## 15. Open questions for later stages

Each is asked when its stage starts, not now:
- **Stage 2**: element and status numbers, how statuses stack, elite frequency, and the reaction rework.
- **Stage 3**: weapon stats, weapon tiers and levelling costs, box odds, and the box price curve.
- **Stage 5**: boss attack sets.
