# Hook backlog

Everything still to do or iron out in Daily Lab, in one list, so nothing lives only in chat.

**Status:** seeded 2026-11-04 from the docs linked in each row. Scores and proposals are provisional; Mathew decides by playtest.

## Mathew's wishes

The overnight loop reads this section first, every cycle. Add a line any time. Newest at the top.

- 

---

## How to read a row

- **R×H:** reach (how many players hit it) × hurt (how much it hurts the feel). Each is 1–3, so the score runs 1–9. Rows are sorted by score inside each section.
- **Status:**
  - `open`: nobody has started it;
  - `in progress`: partly built;
  - `needs Mathew`: a decision or a phone playtest only Mathew can give;
  - `art for Gemini`: a sprite or sheet. Code keeps drawing the placeholder until it lands.
- **Autonomy:**
  - `feel`: feel and pacing (visuals, juice, UI, sound, text, pacing numbers within the balance gate). The overnight loop may do it.
  - `rules`: a new system or a rule change. It needs Mathew's yes first.
- **House rules for every row:** no emoji in the game, no hints on cards, Gemini owns sprites, determinism (`rngFor` only), never loosen a balance bound, and design proposals cite games and stay provisional.
- **Constraint to remember:** headroom is thin. Synergy clear sits near 28–30% (bound 7–30%) and deep-run items at a median of 10 (bound 6–10, kept by Mathew on 2026-11-03). Anything that keeps runs alive longer can trip the items bound.

## Top of the list (score 6 and up)

| ID | Title | R×H | Status | Autonomy |
|---|---|---|---|---|
| STA-1 | Starter pick screen feels boring | 3×3 = 9 | open | feel |
| ENE-1 | Sprites are hard to tell apart | 3×3 = 9 | art for Gemini | feel |
| BOSS-1 | The boss shuts most builds down; dash is the worst | 3×3 = 9 | needs Mathew | rules |
| STA-2 | "I always go the same path" | 3×3 = 9 | needs Mathew | rules |
| ONB-1 | About 18 systems in a first dive | 3×3 = 9 | needs Mathew | rules |
| PACE-1 | Tiers 3–4 now hold the early deaths | 3×2 = 6 | in progress | feel |
| FIGHT-1 | Fire rate doesn't show as a stream | 3×2 = 6 | in progress | feel |
| FIGHT-2 | The diver never changes; helpers are dots | 3×2 = 6 | open | feel |
| ITEM-1 | Card tiles fall back to emoji | 3×2 = 6 | open | feel |
| ITEM-2 | Many items are invisible stat bumps | 3×2 = 6 | in progress | feel |
| STA-3 | The reel repeats the same items | 3×2 = 6 | needs Mathew | rules |
| DED-1 | Do new players read VULNERABLE and RESISTED? | 3×2 = 6 | needs Mathew | feel |
| SND-1 | Layer reads and tile flips are silent | 3×2 = 6 | open | feel |
| SND-2 | Enemies make no sound | 3×2 = 6 | open | feel |
| HUD-1 | HUD top line may read small on phones | 3×2 = 6 | open | feel |
| HUD-2 | 20 type sizes instead of a 6-step scale | 3×2 = 6 | open | feel |
| REEL-1 | The reel has no anticipation, reveal, celebration | 3×2 = 6 | open | feel |
| RES-1 | Is the autopsy's lesson true and useful? | 3×2 = 6 | needs Mathew | feel |
| BOSS-2 | Floor 6 is the whole game | 3×2 = 6 | needs Mathew | rules |
| ITEM-3 | Five first picks always die early | 2×3 = 6 | needs Mathew | rules |
| ITEM-4 | Item icons lack detail | 3×2 = 6 | art for Gemini | feel |
| BOSS-3 | Five boss bodies are placeholders | 3×2 = 6 | art for Gemini | feel |
| ENE-2 | Spitter, eel and puffer sheets | 3×2 = 6 | art for Gemini | feel |
| PACE-2 | Tiers 1–5 feel like a waiting room | 3×2 = 6 | open | feel |
| ONB-2 | A word not understood before the first kill? | 3×2 = 6 | needs Mathew | feel |
| ONB-3 | Orientation tank unconfirmed | 3×2 = 6 | needs Mathew | feel |
| STA-4 | V5: one card per mechanic | 3×2 = 6 | needs Mathew | rules |
| BOSS-5 | F2: commitment curve | 3×2 = 6 | needs Mathew | rules |

---

## Home

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| HOME-1 | Busy first home screen | A day-1 player sees streak, subject number, notebook, stats, practice, dive card, release subject, how-to and the music, FX and DEV buttons before diving. | 3×1 = 3 | open | feel | [cycle 1 §1](cycles/2026-11-03-cycle-1-onboarding.md#what-a-day-1-player-meets) |
| HOME-2 | DEV button on the player's home | The first-minute walk lists a DEV button among the home buttons; check whether players see it outside dev mode. | 3×1 = 3 | open | feel | [cycle 1 §1](cycles/2026-11-03-cycle-1-onboarding.md#what-a-day-1-player-meets) |

## Briefing

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| BRF-1 | Tomorrow's teaser | The briefing and result give no glimpse of tomorrow's strain (a silhouette, Wordle-style anticipation). | 2×2 = 4 | open | feel | [quality plan §4.3, cycle 8](2026-11-02-quality-plan.md#43-proposed-first-cycles-in-order) |
| BRF-2 | Gun line understood before play? | The briefing states the gun's range numbers ("x1.1 up close, x0.6 far"); nobody has checked that a player understands them. | 3×1 = 3 | needs Mathew | feel | [cycle 2 §4](cycles/2026-11-03-cycle-2-guns.md#4-phone-playtest-targets) |
| BRF-3 | Five reel-rarity pips unexplained | The briefing shows five pips for the day's reel order with no word on what they mean. | 3×1 = 3 | open | feel | [cycle 1 §1](cycles/2026-11-03-cycle-1-onboarding.md#what-a-day-1-player-meets), [item pipeline §3](2026-11-01-item-pipeline-design.md#3-rarity-and-the-daily-order) |

## Starter and draft

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| STA-1 | Starter pick screen feels boring | Playtesters find the first pick flat; it's the first choice every player makes. | 3×3 = 9 | open | feel | [playtester notes](#playtester-notes-2026-11-03), [cycle 1 C1b](cycles/2026-11-03-cycle-1-onboarding.md#4-slices) |
| STA-2 | "I always go the same path" | Builds converge: Kinetic is 40% of the pool and helps everything, and one token counter pick solves the boss. Families F2–F4 are the proposed fix. | 3×3 = 9 | needs Mathew | rules | [playtester notes](#playtester-notes-2026-11-03), [element families: Why](2026-11-03-element-families-design.md#why) |
| STA-3 | The reel repeats the same items | About 15 mechanics under 39 names; the counter guarantee brings the same few counters back every third day; single-rarity reels draw from 10–13 items. | 3×2 = 6 | needs Mathew | rules | [build variety §1](2026-11-02-build-variety-design.md#1-why-the-reel-feels-repetitive-measured-in-the-code) |
| STA-4 | V5: one card per mechanic | Fold duplicate pairs into card levels, draw counters from every rarity, and a passed card sits out the next reel. Names change, so Mathew reviews the list. | 3×2 = 6 | needs Mathew | rules | [build variety §4](2026-11-02-build-variety-design.md#4-less-repetition-slice-v5) |
| STA-5 | Does one reel feel like one decision? | Same-rarity reels with in-tier rerolls shipped without a phone check. | 3×1 = 3 | needs Mathew | feel | [item pipeline §10, slice 2](2026-11-01-item-pipeline-design.md#10-build-slices) |
| STA-6 | Strike or swap the cuts and scaling picks | The 10 cuts and 8 scaling picks still wait on Mathew's review. | 2×1 = 2 | needs Mathew | rules | [item pipeline §11](2026-11-01-item-pipeline-design.md#11-open-for-mathew-only-these) |

## Fight feel (juice, hits, kills)

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| FIGHT-1 | Fire rate doesn't show as a stream | Shot signature is half built: damage → size, crit → sparks and echo → ghost dart are in; fire rate → a denser stream is not. | 3×2 = 6 | in progress | feel | [item pipeline §10, slice 2b](2026-11-01-item-pipeline-design.md#10-build-slices) |
| FIGHT-2 | The diver never changes; helpers are dots | Shared visual systems 3–5 are unbuilt: diver signature per item, helpers and clones as small divers that shoot, and a pickup beat that shows what changed. | 3×2 = 6 | open | feel | [item pipeline §4.3](2026-11-01-item-pipeline-design.md#43-shared-visual-systems-build-these-not-39-one-offs) |
| FIGHT-3 | Range has no visual tell | A shotgun pellet should shrink as it falls off, so range identity reads without numbers. Code uses size until Gemini draws it. | 2×2 = 4 | open | feel | [cycle 2 §6](cycles/2026-11-03-cycle-2-guns.md#6-next-in-this-cycle) |
| FIGHT-4 | Missing status overlays | Burn and frost tints are in; shock sparks and the Midas gold statue are not. | 2×2 = 4 | open | feel | [item pipeline §4.3, system 2](2026-11-01-item-pipeline-design.md#43-shared-visual-systems-build-these-not-39-one-offs) |
| FIGHT-5 | Range identity unconfirmed | Does diving in feel rewarded on shotgun days, and kiting on rifle days? | 2×2 = 4 | needs Mathew | feel | [cycle 2 §4](cycles/2026-11-03-cycle-2-guns.md#4-phone-playtest-targets) |
| FIGHT-6 | The pistol is flat | Shotgun and rifle got range identity; the pistol's stopping power was tried and reverted because it broke the items bound. | 2×2 = 4 | needs Mathew | rules | [cycle 2 §5](cycles/2026-11-03-cycle-2-guns.md#5-pistol-tried-reverted-needs-mathew), [quality plan §3.4](2026-11-02-quality-plan.md#34-weapons--c--b-cycle-2-shotgun-and-rifle-range-identity-pistol-still-flat) |
| FIGHT-7 | Diver big enough at the new zoom? | The camera zoomed out (225×400); check the diver and the fight still read on a phone. | 3×1 = 3 | needs Mathew | feel | [readability](cycles/2026-11-03-readability.md#phone-playtest-target) |

## Enemies

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| ENE-1 | Sprites are hard to tell apart | Playtesters can't tell types apart; spitter, eel and puffer still draw on borrowed sheets with a 50% tint. | 3×3 = 9 | art for Gemini | feel | [playtester notes](#playtester-notes-2026-11-03), [cycle 3 §5](cycles/2026-11-03-cycle-3-enemies.md#5-for-gemini) |
| ENE-2 | Spitter, eel and puffer sheets | Each needs its own silhouette: `mutants/spitter_*`, `mutants/eel_*`, `mutants/puffer_*`. | 3×2 = 6 | art for Gemini | feel | [ART-HOOKS](ART-HOOKS.md#hooks) |
| ENE-3 | First-sighting lines mid-fight? | The one-time enemy lines may land while the player is losing a fight. | 2×2 = 4 | needs Mathew | feel | [cycle 3 §4](cycles/2026-11-03-cycle-3-enemies.md#4-phone-playtest-targets) |
| ENE-4 | No introduction beat | A new type appears among others; spawning it alone first (Hades) changes everyone's run that day. | 2×2 = 4 | needs Mathew | rules | [cycle 3 §3](cycles/2026-11-03-cycle-3-enemies.md#3-slices-built), [quality plan §3.2](2026-11-02-quality-plan.md#32-enemies--c--c-cycle-3-first-sighting-lines-tinted-placeholders-real-sprites-still-needed) |
| ENE-5 | Mid-run elite | A tier-3 elite or mini-boss to make tiers 1–5 matter; it's a new spawn rule. | 2×2 = 4 | needs Mathew | rules | [cycle 5: next](cycles/2026-11-03-cycle-5-early-tiers.md#next-in-this-cycle), [quality plan §4.3, cycle 5](2026-11-02-quality-plan.md#43-proposed-first-cycles-in-order) |
| ENE-6 | Lopsided events | keepAway, elite and vent sit at ≤ 20% or ≥ 95% wins. | 2×2 = 4 | needs Mathew | rules | [findings §4](playtests/2026-11-03-findings.md#for-the-next-loop) |

## Items and cards

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| ITEM-1 | Card tiles fall back to emoji | With no icon sprite, `src/ui/lab.js` (`iconFor`, lines 38 and 70) prints the item's emoji, which breaks the no-emoji rule. The status items already use two-letter initials; every item could. Found while seeding this list. | 3×2 = 6 | open | feel | [ART-HOOKS, icons row](ART-HOOKS.md#hooks) |
| ITEM-2 | Many items are invisible stat bumps | The §4.4 Convert rows (Rage Juice, Fizzy Legs, Cheetah Glands, Overcharged Spleen, Wrecking Skull and more) still change nothing on screen. | 3×2 = 6 | in progress | feel | [item pipeline §4.4](2026-11-01-item-pipeline-design.md#44-item-by-item), [quality plan §3.5](2026-11-02-quality-plan.md#35-items-reactions-status--c--b-slice-2b-started-items-now-show-on-the-dart-and-the-foe) |
| ITEM-3 | Five first picks always die early | Fizzy Legs, Cheetah Glands, Frostbite Fang, Glass Cannon Heart and Revenge Pinata: 0% clear, median tier 3–4. Two are movement items; phone-check before any buff. | 2×3 = 6 | needs Mathew | rules | [findings §2](playtests/2026-11-03-findings.md#for-the-next-loop) |
| ITEM-4 | Item icons lack detail | 45 icon tiles need the revamp art. | 3×2 = 6 | art for Gemini | feel | [ART-HOOKS, icons row](ART-HOOKS.md#hooks), [quality plan §3.8](2026-11-02-quality-plan.md#38-art-and-presentation--c-gemini-owns-the-sprites) |
| ITEM-5 | "Per tier survived" on cards | Veteran's Itch reads "+10% damage per tier survived" (`src/augments.js:73`); it should use the Lab depth wording. | 2×2 = 4 | open | feel | [playtester notes](#playtester-notes-2026-11-03) |
| ITEM-6 | Two first picks are hot | Bloodlust Meter (50%) and Kill Spree Fever (45%) against a 12% baseline; both scale on kills. | 2×2 = 4 | needs Mathew | rules | [findings §3](playtests/2026-11-03-findings.md#for-the-next-loop) |
| ITEM-7 | Scaling items show no live value | Balatro-style "Bloodlust 42% → cap 150%" on the HUD strip and cards is unbuilt. | 2×2 = 4 | open | feel | [item pipeline §7.2](2026-11-01-item-pipeline-design.md#72-scaling-items-mathew-evolve-at-cap) |
| ITEM-8 | Evolutions at cap | The 8 scaling items should gain a behaviour at cap (Vampire Survivors). New behaviour, so Mathew's call. | 2×2 = 4 | needs Mathew | rules | [item pipeline §10, slice 4](2026-11-01-item-pipeline-design.md#10-build-slices) |
| ITEM-9 | Pods shown before entry | The item icon floats over the landed pod, one tier below the next reel. | 2×2 = 4 | needs Mathew | rules | [item pipeline §5.3 and slice 3](2026-11-01-item-pipeline-design.md#53-pods-mathew--claude) |
| ITEM-10 | V3 armour and the shredder | Armour on lungers, elites and Plating, plus shredder, percent-hit and opener items (Nanites). | 2×2 = 4 | needs Mathew | rules | [build variety V3](2026-11-02-build-variety-design.md#v3-armour-and-the-shredder-nanites) |
| ITEM-11 | Naming drift | Code says augment, the intake says mutation, the docs say item. | 2×1 = 2 | open | feel | [quality plan §3.5](2026-11-02-quality-plan.md#35-items-reactions-status--c--b-slice-2b-started-items-now-show-on-the-dart-and-the-foe) |
| ITEM-12 | V4 Bore | A share of each boss hit lands on the last layer (Gravity). | 2×1 = 2 | needs Mathew | rules | [build variety V4](2026-11-02-build-variety-design.md#v4-bore-hit-the-deepest-layer-gravity) |
| ITEM-13 | Volatile items | About 6 items with an on-card drawback. | 2×1 = 2 | needs Mathew | rules | [item pipeline §6 and slice 5](2026-11-01-item-pipeline-design.md#6-strong-items-with-drawbacks-volatile) |
| ITEM-14 | The hidden daily buff | A 14-buff pool revealed on the autopsy. | 2×1 = 2 | needs Mathew | rules | [item pipeline §8 and slice 6](2026-11-01-item-pipeline-design.md#8-the-hidden-daily-buff-mathew) |
| ITEM-15 | Old playtest questions | Where did the friend see Bloodlust at 89%, and which tutorial step broke? | 1×1 = 1 | needs Mathew | rules | [item pipeline §11](2026-11-01-item-pipeline-design.md#11-open-for-mathew-only-these) |

## Deduction words and tiles

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| DED-1 | Do new players read the words? | Nobody has checked that VULNERABLE and RESISTED explain themselves, or that a wrong build feels resisted on depths 1–5. | 3×2 = 6 | needs Mathew | feel | [deduction: phone playtest](2026-11-03-hit-word-deduction-design.md#phone-playtest-target) |
| DED-2 | Specimens are a ring on grunt art | Specimens wear a code-drawn ring in the layer's colour; Gemini can make specimen art. | 2×2 = 4 | art for Gemini | feel | [deduction: how it works, 2](2026-11-03-hit-word-deduction-design.md#how-it-works) |
| DED-3 | Weekly-curve twists | Decoy specimen, mutating layer, double weakness; waits on the weekly curve itself. | 2×1 = 2 | needs Mathew | rules | [deduction: slices, 4](2026-11-03-hit-word-deduction-design.md#slices) |

## Boss

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| BOSS-1 | The boss shuts most builds down | Most builds die at the boss and a few go endless; dash builds do worst against it. | 3×3 = 9 | needs Mathew | rules | [playtester notes](#playtester-notes-2026-11-03), [element families: Why](2026-11-03-element-families-design.md#why) |
| BOSS-2 | Floor 6 is the whole game | Most bot deaths happen at the boss, and the zoom-out shifted more there. | 3×2 = 6 | needs Mathew | rules | [quality plan §3.3](2026-11-02-quality-plan.md#33-bosses--b), [readability: balance](cycles/2026-11-03-readability.md#balance-270-runs-each-610-items-bound-kept) |
| BOSS-3 | Five boss bodies are placeholders | The Lens, Dread Maw, Pyroclast, Vector and Rime Stalker draw as shapes, along with their beam, shard, vortex, snap, geyser, steam, mortar, grid, spike and mist effects. | 3×2 = 6 | art for Gemini | feel | [ART-HOOKS](ART-HOOKS.md#hooks) |
| BOSS-5 | F2: commitment curve | Replace the 0.5×/1.5× switch with a curve by items owned, and show *n* per layer on the result. | 3×2 = 6 | needs Mathew | rules | [element families: proposal 1](2026-11-03-element-families-design.md#1-commitment-curve-on-boss-layers) |
| BOSS-4 | F1: archetype harness | Measure boss clears per archetype (mono-family, dash, bounce + arc, rupture + poison, Kinetic-heavy). A tool only, no game change. | 2×2 = 4 | open | feel | [element families: how we judge it](2026-11-03-element-families-design.md#how-we-judge-it) |
| BOSS-6 | F3: Cryo has no boss role | A Molten layer weak to Cryo, or Cryo as a second Swarm counter. | 2×2 = 4 | needs Mathew | rules | [element families: proposal 2](2026-11-03-element-families-design.md#2-every-family-has-a-boss-role) |
| BOSS-7 | F4: Kinetic amplifiers and family rebalance | Kinetic counts half toward your top family; move items so families hold 6–7 each. | 2×2 = 4 | needs Mathew | rules | [element families: proposals 3–4](2026-11-03-element-families-design.md#3-kinetic-items-amplify-your-family) |
| BOSS-8 | Boss card blocks a dodge? | The name card shows for 1.8 s as the boss arrives. | 2×1 = 2 | needs Mathew | feel | [readability](cycles/2026-11-03-readability.md#phone-playtest-target) |

## Reel

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| REEL-1 | No anticipation, reveal, celebration | The reel is a payoff screen and should build up, reveal and celebrate (Balatro, Peggle); after the pick, the pickup beat should show what changed. | 3×2 = 6 | open | feel | [item pipeline §4.3, system 5](2026-11-01-item-pipeline-design.md#43-shared-visual-systems-build-these-not-39-one-offs), [item pipeline §5.1](2026-11-01-item-pipeline-design.md#51-reels-between-floors) |

## Result and share

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| RES-1 | Is the autopsy's lesson useful? | The autopsy is now truthful; nobody has checked it names one concrete thing to try tomorrow. | 3×2 = 6 | needs Mathew | feel | [cycle 1 §5](cycles/2026-11-03-cycle-1-onboarding.md#5-phone-playtest-targets-for-mathew) |
| RES-2 | Share card review | The share card should make a stranger curious without spoiling the boss (Wordle). | 2×2 = 4 | open | feel | [quality plan §4.3, cycle 8](2026-11-02-quality-plan.md#43-proposed-first-cycles-in-order) |
| RES-3 | No rank | Spelunky Daily shows your rank; we have no leaderboard yet (backend later). | 2×2 = 4 | needs Mathew | rules | [quality plan §3.9](2026-11-02-quality-plan.md#39-daily-loop-result-and-sharing--b--b-cycle-1-a-truthful-autopsy-cycle-8-streak-and-countdown) |
| RES-4 | Does the closing line pull you back? | The streak and countdown line under Dr. V's sign-off. | 3×1 = 3 | needs Mathew | feel | [cycle 8 §6](cycles/2026-11-03-cycle-8-tomorrow.md#6-phone-playtest-target) |

## Sound

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| SND-1 | Layer reads and tile flips are silent | `soundCues` covers clear, tell, level and beat only; the VULNERABLE and RESISTED words and the tile flip make no sound. Found while seeding this list. | 3×2 = 6 | open | feel | [cycle 4 §3](cycles/2026-11-03-cycle-4-sound.md#3-slice-c4a-built), [deduction: how it works, 3](2026-11-03-hit-word-deduction-design.md#how-it-works) |
| SND-2 | Enemies make no sound | No per-type audio cue (spawn, wind-up). | 3×2 = 6 | open | feel | [quality plan §3.7](2026-11-02-quality-plan.md#37-sound--c--b-cycle-4-clear-sting-boss-wind-up-level-up-heartbeat-one-music-track) |
| SND-3 | One music track for every state | A boss layer of music needs a second stem (an audio asset), faded in while a boss is alive. | 3×1 = 3 | needs Mathew | feel | [cycle 4 §3](cycles/2026-11-03-cycle-4-sound.md#3-slice-c4a-built) |
| SND-4 | Cues unconfirmed by ear | Is the clear sting a reward or noise? Is the wind-up heard before it's seen? Is the heartbeat tense or annoying? | 3×1 = 3 | needs Mathew | feel | [cycle 4 §4](cycles/2026-11-03-cycle-4-sound.md#4-phone-playtest-targets) |

## HUD and type

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| HUD-1 | HUD top line may read small | The top line may still be too small on phones. | 3×2 = 6 | open | feel | [playtester notes](#playtester-notes-2026-11-03) |
| HUD-2 | 20 type sizes | Collapse them into a 6-step scale (for example 11 / 13 / 15 / 18 / 24 / 34), scene by scene with the art in front of you. | 3×2 = 6 | open | feel | [cycle 7 §4](cycles/2026-11-03-cycle-7-ui.md#4-not-done-needs-an-art-pass) |
| HUD-3 | No single UI kit | Panels, buttons and layouts differ between screens. | 3×1 = 3 | open | feel | [quality plan §3.8](2026-11-02-quality-plan.md#38-art-and-presentation--c-gemini-owns-the-sprites) |
| HUD-4 | Toxin vs rupture at a glance? | The bars got a skull and a hook; unchecked on a phone. | 2×1 = 2 | needs Mathew | feel | [readability](cycles/2026-11-03-readability.md#phone-playtest-target) |
| HUD-5 | Archive tab label | It needs a wider slot on the drawer sprite, then 11 px. | 1×1 = 1 | art for Gemini | feel | [cycle 7 §4](cycles/2026-11-03-cycle-7-ui.md#4-not-done-needs-an-art-pass) |

## PC layout

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| PC-1 | Dark sides beyond the arena walls | Since the zoom-out, the PC view shows dark bands outside the arena walls. | 2×2 = 4 | open | feel | [playtester notes](#playtester-notes-2026-11-03), [readability: zoom](cycles/2026-11-03-readability.md#change) |

## Onboarding and the first five minutes

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| ONB-1 | About 18 systems in a first dive | They're now explained one at a time, but the daily rule means they all still run. Is eight-plus too many even staggered? Cut or merge needs a real new player first. | 3×3 = 9 | needs Mathew | rules | [cycle 1 §6](cycles/2026-11-03-cycle-1-onboarding.md#6-score), [quality plan §5](2026-11-02-quality-plan.md#5-open-questions-marked-provisional-decided-by-playtest) |
| ONB-2 | A word not understood before the first kill? | Walk the first minute on fresh storage and list every unexplained term. | 3×2 = 6 | needs Mathew | feel | [cycle 1 §5](cycles/2026-11-03-cycle-1-onboarding.md#5-phone-playtest-targets-for-mathew) |
| ONB-3 | Orientation tank unconfirmed | A first-time tester should finish it unaided and explain dash, pods, long-press and rerolls. | 3×2 = 6 | needs Mathew | feel | [item pipeline §9.1](2026-11-01-item-pipeline-design.md#91-first-dive-tutorial-the-orientation-tank-claude-provisional) |
| ONB-4 | One difficulty for everyone | An opt-in assist marked on the result, and an expert modifier after a first clear (cycle 6). Spelunky says no to assist; Celeste says yes. | 2×2 = 4 | needs Mathew | rules | [quality plan §3.6](2026-11-02-quality-plan.md#36-onboarding-and-difficulty-for-different-players--c--b-cycle-1--t2-difficulty-levels-untouched), [cycle 8 §5](cycles/2026-11-03-cycle-8-tomorrow.md#5-order) |
| ONB-5 | Gun of the day or first pick? | Should the gun stay one per day, or become the first pick (Brotato's character choice)? | 2×2 = 4 | needs Mathew | rules | [quality plan §5](2026-11-02-quality-plan.md#5-open-questions-marked-provisional-decided-by-playtest) |
| ONB-6 | Level-up noticed? | Does the "+4% DMG" pop and chime register? | 3×1 = 3 | needs Mathew | feel | [cycle 1 §5](cycles/2026-11-03-cycle-1-onboarding.md#5-phone-playtest-targets-for-mathew) |

## Pacing

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| PACE-1 | Tiers 3–4 now hold the early deaths | Lungers at half rate on their first tier moved the tier-2 wall later; tier 3 is the harder step now. Next: event pacing review, within the same bound. | 3×2 = 6 | in progress | feel | [cycle 5](cycles/2026-11-03-cycle-5-early-tiers.md#next-in-this-cycle), [findings §1](playtests/2026-11-03-findings.md#for-the-next-loop) |
| PACE-2 | Tiers 1–5 feel like a waiting room | Most of the run's drama sits on the boss floor. Reward cadence in the climb is unmeasured until the hook report exists. | 3×2 = 6 | open | feel | [quality plan §3.3](2026-11-02-quality-plan.md#33-bosses--b) |
| PACE-3 | No frame budget on a real phone | 60 fps on a mid phone and a dive under 5 minutes are unmeasured. | 2×2 = 4 | needs Mathew | feel | [quality plan §3.10](2026-11-02-quality-plan.md#310-performance-and-phone-fit--b) |
| PACE-4 | Weekly difficulty curve | It comes after the families rework (Mathew's decision 5). | 2×2 = 4 | needs Mathew | rules | [element families: decisions](2026-11-03-element-families-design.md#why) |
| PACE-5 | Endless curve | A few builds go endless; the endless curve needs a fix (cycle 6 candidate). | 1×2 = 2 | needs Mathew | rules | [quality plan §4.3, cycle 6](2026-11-02-quality-plan.md#43-proposed-first-cycles-in-order) |

## Other

| ID | Title | Problem | R×H | Status | Autonomy | Source |
|---|---|---|---|---|---|---|
| OTH-1 | Code health | Large files (`world.js`, `main.js`) and legacy names (floor/tier, augment/item/mutation) slow every change. Each cycle removes one piece it touched. | 1×1 = 1 | open | feel | [quality plan §3.11](2026-11-02-quality-plan.md#311-code-health--b) |

---

## Playtester notes 2026-11-03

These came in through chat and are kept here so they aren't lost.

- The starter pick screen feels boring. → STA-1
- Sprites are hard to tell apart. → ENE-1
- Most builds get shut down by the boss, and dash is the worst against it. → BOSS-1
- "I always go the same path." → STA-2
- On PC, the sides beyond the arena walls are dark since the zoom-out. → PC-1
- Item card text still says "per tier survived"; it should match the Lab depth wording. → ITEM-5
- The HUD top line may still read small on phones. → HUD-1
