# World premise: the Hadal virus and the contract

**Status:** draft for Mathew's approval. Written 2026-11-07 by Claude (second account, branch `b/onboarding`) with Mathew.
Marking: **[M]** = Mathew decided this. **[C]** = Claude's proposal, open to change.

This doc is the story the rest of the game hangs on. It builds on `docs/2026-11-04-world-art-plan.md` (the sinking station) and the DOSE bible (`docs/2026-11-07-dose-bible.md` on the dispensary branch). Where they disagree, this doc wins on the premise. The DOSE bible still governs how DOSE looks, sounds and behaves.

## 1. The surface story (what the player is told)

- **The Hadal virus** is slowly wiping out humanity topside. [M] "Hadal" is the deepest trench zone of the ocean, the zone the station is sinking into.
- **A distress beacon** comes from a sunken deep-sea research station. **Dr. Vey**, a survivor, says she has **the cure** and needs extraction. [M]
- **A contractor topside** pays a fortune to any diver who brings her and the cure back up. [M]
- **The diver** is an elite paid mercenary in the mint containment suit. [M] They are a hired professional, **not a test subject**. [M]

A new player only needs this layer: *rescue Vey, bring back the cure.*

## 2. The truth (revealed slowly, over many days)

- **The lab made the Hadal virus.** It released the disease and now promises the cure to lure the best divers in the world down into the station. [M]
- **The contract is the lab's.** The contractor topside is a front. [M]
- **The station is a clinical trial.** [M] The mutations DOSE hands out are the trial's experimental drugs. Every diver who takes one is testing them without knowing it. The autopsy is the trial logging its results.
- **The divers are meant to die.** Every one of them was always going to. [M]
- **Dr. Vey is the lab.** [M] Her body is dead (as the DOSE bible has it), but she put herself into the station: its systems run on her. [M, from the option Mathew picked] The beacon and her dry, honest-sounding notes are the lure, leading each diver one deck deeper "to her". She is the voice players trust most, which is why the reveal lands.
- **DOSE is the only innocent one.** [M] He believes he is a helpful pharmacist keeping his "valued patients" alive long enough to reach the cure. He has no idea what he is dispensing, or why.

## 3. How the game's rules read in the story

| Game fact | In the story |
|---|---|
| Seven bosses on a weekday rotation (`bosses.js WEEKDAY_BOSSES`), each with a seeded daily twist (`mutationForDay`) | The lab keeps **seven strains of the Hadal virus**. It releases one each day, and overnight it mutates that strain a little (the daily twist). The same for everyone because there is one station and one release. [C] |
| "Specimen" grunts on depths 1-5 wear today's boss layers (`specimens.js`) | Crew and creatures already infected with today's strain, so they carry its defences. [C] |
| Gun of the Day | Today's kit, issued with the contract. [C] |
| BSL-1 to BSL-4 containers (DOSE bible) | Biosafety levels of the trial drugs; Vey's keycard opens BSL-4 because she rations the strongest doses. [C] |
| One dive a day | The beacon goes out again and the contract is posted again each day. [C] |
| Six decks, then endless | The diver goes down the sinking station deck by deck towards Vey (world art plan depths). |
| Mutations between floors | Trial drugs from DOSE. |
| The autopsy | The trial's own report on the diver. [C] |
| The daily leaderboard | Every merc who took today's contract. [C] |

## 4. Loose extras Mathew liked (not yet placed)

- **DOSE's loyalty program:** points, stamps and "valued patient" tiers. Late in the reveal, the player learns what the points really track. [C]
- **The strain wants out:** the cure, or the sample, may be the strain itself, using divers as its way to the surface. This could explain why endless never lets you leave. [C]
- **A corporate-chipper front company:** recruitment-ad copy that DOSE quotes. **No mascot**: DOSE already fills that role. [M]

## 5. Names and pronouns

- DOSE is **he**. [M] (The DOSE bible says "it"; this doc overrides.)
- Dr. Vey is **she**. [M]
- The disease is **the Hadal virus**. [M]

## 6. What is now out of date

These still call the player a subject or patient of the lab and need rewording to the mercenary framing:
- The intake form (`src/ui/intake.js`): "NEW SUBJECT INTAKE", "ASSIGNED NUMBER", signature consent.
- Home (`src/ui/home.js`): "SUBJECT 6153", "RELEASE SUBJECT".
- Briefing (`src/ui/briefing.js`): "SUBJECT vs SPECIMEN".
- Result (`src/ui/result.js`): "Subject 6153" on the autopsy.
- `docs/2026-10-28-rarity-and-recognition-design.md`: "the diver is a test subject".

**Open question:** the lab's own documents (the autopsy) can still call the diver a "subject", because to the lab that is what they are. That would be a deliberate in-story choice, not the player's identity. Mathew decides. [C]

## 7. Alignment with the game (checked 2026-11-07)

Read: every player-facing string in `src/`, `bosses.js`, `specimens.js`, the world art plan, and the DOSE bible and dispensary design on the other agent's branch.

**Already fits, no change:**
- The sinking station and its six depths (world art plan).
- DOSE: the empty station, his denial, "valued patient", BSL containers. A clinical trial explains all of it.
- "Mutations" as the word for items: trial doses that mutate you.
- "Specimen", "strain", "lab depth", "Station 4 · deep containment", the boss epithets.
- The Anomaly class on the result: the trial classifying how you reacted.

**Conflicts and the fix for each:**

| # | Conflict | Fix [C] |
|---|---|---|
| 1 | The DOSE bible says Vey is dead; the beacon says she's a survivor. | Both true: her body is dead, her mind runs the station, and the beacon is the station speaking as her. Her portrait and keycard stay. |
| 2 | The DOSE bible says Vey "is the only one who tells you the truth". | Keep it as the surface reading. Her notes must also carry a second meaning that reads differently once the player knows. The other agent needs this before writing more Vey lines. |
| 3 | "A new strain bred every night" vs seven bosses on a weekly rotation. | Seven known strains, one released per day, mutated overnight (the existing daily twist). Table in §3. |
| 4 | The intake form makes you sign up as a lab subject. | Keep the signature: you're signing **the contract**. Cut it to the beacon, the job and the signature line. |
| 5 | Home says "SUBJECT 6153" and "RELEASE SUBJECT"; the briefing says "SUBJECT vs SPECIMEN". | Player-facing labels use the diver framing (diver or contract number instead of subject number). Exact wording in the onboarding design. |
| 6 | The autopsy's Dr. V notes talk about you as an experiment: "Rest the subject." "Re-release tomorrow." "Double the dose." "EXPERIMENT TERMINATED." Signed by Vey on day 1, they give the twist away. | **[M] The autopsy is the lab's own report**, so its clinical wording ("subject") is the lab's voice, on purpose. Vey's handwritten lines are rewritten as the rescue target's voice with a double meaning. **[M] It must read far lighter than today:** today's screen is too many words. The trimmed layout goes in the onboarding design. |
| 7 | The tutorial tank ends "today's specimen is waiting". | Replaced by the intro dive (onboarding design). |
| 8 | `docs/2026-10-28-rarity-and-recognition-design.md` says "the diver is a test subject". | That doc is history; this one overrides it on the premise. |

## 8. For the onboarding intro

The intro dive tells the surface story only: the beacon, the contract, one or two lines. The diver dives in as the hero, learns the controls on the way down and dies at a scripted moment. The player then wakes at the home screen with today's contract waiting. They know the mission, not the truth. Designed in the onboarding doc that follows this one.
