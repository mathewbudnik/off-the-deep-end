# Daily Lab: design (draft for Mathew's approval)

Working name only. This replaces the "Off the Deep End" prototype as the game we push for. Art, character and names are placeholders; the core loop is what this document defines.

Marking: **[M]** = Mathew decided this. **[C]** = Claude's call, open to change. Everything unmarked follows directly from an [M] decision.

---

## 1. Intent

A fast daily game that makes you think. Every day everyone gets the same seeded run. The thinking is in the build: you see the day's augments, put together something you believe in under a little time pressure, then fight to prove it, growing the build as you go. Power comes mostly from synergies you find yourself, never from being told what combos. [M]

Why: the prototype played fine but had no hook. Players didn't understand the augments, nothing felt connected, picks didn't feel like they mattered, and movement felt off. The fix is to put the build at the center and make it deep, readable and yours. [M]

Influences [M]: League of Legends Arena augments (randomness you build around) and its item shop (buy now or save for something big); Path of Exile and Borderlands skill trees (deep customization); Bloons TD (a final wave, then optional freeplay); League Swarm (a ramp that eventually overwhelms); Borderlands damage numbers.

## 2. Goals, non-goals, anti-goals

Goals
- The build is the puzzle: deep customization, many viable directions, real early-spike vs late-spike choices. [M]
- One seeded run per day, identical for everyone; the only differences are choices and skill. [M]
- One attempt per day, like Wordle or Connections. [M] Your single run is your result; the next chance is tomorrow's run. Because the augment library is shared across days, what you learn about synergies carries forward, so the long-term puzzle is mastering the library while each day is a one-shot test of your read.
- Short: a full clear takes about 6 to 8 minutes; overtime adds at most a few more. [C on the numbers]
- Synergies are discovered, not shown. [M]
- Each augment is instantly understandable on its own. (Fixes "players don't know what augments do.") [C]
- Over-the-top feel: huge Borderlands-style damage numbers, loud crits, excessive art. [M]

Non-goals (for this pass)
- Final art, character, setting and names. [M]
- Movement and control feel: known problems, fixed later (see 9). [M]
- Accounts, servers, monetization.

Anti-goals (it fails if...)
- A tutorial or UI that tells you which augments combo. [M]
- A ranked leaderboard or global score ladder. (Carried over from the prototype's design rules; sharing your own result is fine.) [C, confirm]
- Runs that drag past roughly 10 to 12 minutes even for a broken build. [C]
- Builds that all converge on one obviously best answer every day.

## 3. The run, start to finish

1. **Daily lab (opening build).** [M] You see the day's pool and a starting credit bank. Spend it on a starting build: one prismatic, or several commons, or a mix of commons and rares, whatever fits. A short timer (about 30 to 45 s [C]) keeps it snappy. Unspent starting credits are lost. [C]
2. **Tiers.** [M] The run is a series of tiers that ramp up. Each tier is a short wave fight (about 35 to 50 s [C]). Most players fall around tier 2 or 3 [M]; strong builds go much further.
3. **Shop between tiers.** [M] You get 3 random augment offers (seeded: everyone sees the same offers at the same tier [C]). Buy with coins, or skip and save. Offers come in tiers: common, rare, prismatic, and a top tier above prismatic (working name "mythic"). [M]
4. **Final wave.** [M] Around tier 8 to 10 [C] there is a final wave, led by a boss-sized elite so it feels like a finale. [C] Clearing it completes the day's run. Your clear time is recorded. [M]
5. **Overtime (optional).** [M] After the final wave you can end the run or keep going. Overtime escalates steeply until any build is overwhelmed (Swarm-style wall), so it always ends within a few minutes. [M direction, C on the numbers]
6. **Result.** A shareable summary: your build, how far you got, clear time if you finished, overtime survived. No ranking. [C]

## 4. Economy

- **Starting credits:** a fixed daily bank spent only in the daily lab. [M]
- **Coins:** earned from kills during the run [M]; spent in shops; can be saved across shops. [M]
- **Saving is a strategy:** buy something cheap now, or save for a big purchase later. Builds can spike early or late. [M]
- **Mythic tier:** so expensive you have to survive several tiers without buying to afford one. [M] This is enforced by price alone, not a separate rule about skipped shops. [C] Shown in the shop early (greyed, with its price) so a save-up is a deliberate plan. [C]
- **No augment cap:** you can own as many augments as you can afford; buying one you already own upgrades it. [C]
- **Reroll:** pay a few coins to see 3 new offers. [C, optional]
- **XP and levels:** kills give XP; level-ups are automatic stat growth (more damage, more health), no choice involved, so all decisions stay in the lab and shops. [M on levels, C on "no choice"]
- **Prices:** placeholder costs to start from: common 2, rare 3 to 4, prismatic 6 to 7, mythic far above what one tier pays. To be tuned by play. [C]

## 5. Augments

The heart of the game. [M: "as much depth in the customization as we possibly can"]

Readability rules [C]
- Each augment has a name, an icon, a tier, a price, and one short line saying exactly what it does on its own (no hidden numbers in that line, no mention of other augments).
- Each augment visibly changes the character (carried over from the prototype's best idea: mutations you can see).

Depth rules [C, building on M]
- Several kinds so builds have axes to stack: on-hit, on-kill, on-dash or movement, stats (damage, attack speed, crit chance, crit damage, health), conditional ("while below half health"), and **scaling** augments that start weak and grow (per kill, per tier survived) to support late spikes. [M on scaling]
- Upgrades: buying an augment you already own levels it up (stronger effect). This creates the "tree" depth without a separate skill-tree screen. [C]
- Pool size: a large library (target 40+ to start) from which each day draws its pool and its shop offers. [C]

Synergies [M]
- Hidden. Nothing in the lab or shop says what combos.
- Real interactions exist by design (named reactions, as in the prototype), and many emerge naturally from mechanics stacking (for example, on-hit effects plus anything that multiplies hits).
- The reveal happens in play: the first time a named reaction triggers in a run, its name fills the screen and its damage numbers are the biggest in the game. That's the "I found one" moment.

## 6. Combat feel

- **Damage numbers like Borderlands** [M]: big, bouncy, stacking. Normal hits white; crits bigger and yellow with a "CRIT!" burst; reaction damage the largest and coloured. Numbers scale up as builds get absurd. [C on colours]
- **Excessive art** [M]: screen-filling effects when builds break the game, while enemies and enemy attacks stay readable. [C: keep the prototype rule that player effects are warm and enemy effects are cool, so you can always read what's hitting you]
- Crit chance and crit damage are real stats. [C]

## 7. The daily seed

- Everything that varies is seeded by the date: the day's lab pool, every shop's offers, enemy waves. [M]
- No day may be a dud: the pool must contain enough interaction to allow real synergy. The prototype's check (no day without a reachable named reaction) carries over. [C]

## 8. Session length targets [C]

- Death around tier 2 to 3: about 1.5 to 3 minutes.
- Full clear (final wave): about 6 to 8 minutes.
- Overtime: ends within about 3 minutes for even the best builds.

## 9. Controls (parked) [M]

Not redesigned in this pass, but the new build must not repeat these known problems from phone play:
- The character glides (too much drift).
- The floating joystick sits where your thumb hides the bottom of the screen.
For now the player still moves the character and attacks automatically, as in the prototype. [C]

## 10. What carries over from the prototype [M: only what directly helps]

Keep (engineering, not content) [C]
- Single-file web build that runs in a phone browser and publishes as an artifact.
- Date-seeded randomness, and the deterministic test harness (`?sim` mode, seeded evals, the year-of-days checker) so balance can be measured exactly.
- The no-dud-days check.

Drop: all art, sprites, the octopus character, floors and enemy designs, serum list, music, and UI. They can inspire but nothing is kept by default. [M]

## 11. Left to the builder

- Engine structure, file layout, and how the harness is rebuilt for the new loop.
- Exact tier lengths, wave compositions, prices and timer lengths, within the targets above, tuned with the harness.
- Placeholder art style (simple shapes are fine) until Mathew does the art pass.

## 12. Open questions for Mathew

None left. (Attempts per day: one, decided by Mathew on 2026-10-24.)
