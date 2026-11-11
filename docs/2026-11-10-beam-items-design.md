# Penetration items become beams (design, provisional)

**Built 2026-11-10** (see "As built" at the end; it supersedes the proposal where they differ).

Mathew, 2026-11-10: "the penetration [items] aren't very strong right now … Triple penetration should have a thicker constant beam,
the thinner penetration item a thinner or flickering beam … more rewarding for the player to use." Nothing here is built; every
number is provisional until he playtests it, and the balance gates apply unloosened.

## Today

- **Needle Nose** (common): shots pass through 1 / 2 / 3 foes (`augments.js` pierce hook).
- **Skewer Storm** (prismatic): shots pass through 3 foes. A prismatic that does what a level-3 common does.
- Pierce only pays when foes line up behind the target, and auto-aim picks the nearest foe, not the best line, so most shots
  still hit one foe. You can't see the item working, so it feels like nothing.

## Proposal

Borrowed from Nuclear Throne's laser pistol and laser rifle (each shot is an instant line through everything) and Enter the
Gungeon's beam guns (hold a beam, it ticks damage on everything it touches). Both games make piercing visible by drawing the line.

**Needle Nose: the flicker lance.** Each shot fires an instant thin line (2 px) toward the target as well as the bullet. It hits
every foe on the line up to its reach and flickers out after 0.08 s.
- Reach 120 / 170 / 220 by level; damage 0.5× shot damage per foe on the line.
- On-hit hooks proc on the first foe only (the composable-items proc limit).

**Skewer Storm: the constant beam.** Your gun becomes a beam: a 10 px wide line from the diver to the screen edge toward the
nearest foe that stays on while you shoot.
- It ticks every 0.1 s on every foe it touches.
- Damage per second is about 1.2× what the gun's shots would do per second against one target, so it beats the gun on any
  line of foes and roughly matches it on one.
- On-hit hooks proc at the gun's fire rate on the beam's first foe, not on every tick, so burn, chain and split stay bounded.
- A boss takes the beam at `DASH_THROUGH_SCALE`-style scaling only if the benchmark says it melts layers. Check before adding it.
- The aim turns toward the target at a capped rate (about 540°/s), not instantly, so moving to line foes up is the skill.
  That fits "the skill is movement".

Deadeye Stance (stand still for piercing shots) keeps its own pierce; with a beam owned, it widens the beam instead.

## Open, decide in the slice

- Shotgun and sniper with Skewer Storm: one beam replaces the spread (simplest), or a beam per pellet (too strong).
- Beam art: a code-drawn core plus glow in the gun's element colour; no new sprite sheet needed.

## Build slices

1. Needle Nose lance: sim plus draw plus tests (the line hits every foe within reach; procs once), the review view, the
   balance gate.
2. Skewer Storm beam: the sim tick, aim turn rate and draw; tests for the tick damage, proc rate and boss scaling; the 10-seed
   benchmark.

Card text shows the real numbers ("Shots also fire a lance: 120 reach, 50% damage to every foe on it").

## As built (2026-11-10)

Skewer Storm turned out to be retired (merged into Needle Nose by R1), so the two live pierce cards are Needle Nose and
Deadeye Stance ("stand still for heavy piercing shots", pierce 3). They became:

- **Needle Nose: flicker lance** (`combat.js fireLance`). Every trigger fires an instant lance along the aim: reach 160 / 200 / 240,
  width 4 / 6 / 8 by level. Every foe on it except the dart's target takes 100% of the shot's damage, with no procs. The dart
  itself no longer pierces. Drawn as `fx/needle_lance` (mint line, white core, 0.1 s flicker).
- **Deadeye Stance: constant beam** (`combat.js tickBeam`). After holding still 0.4 s, darts stay heavy (220% × level factor)
  but lose their pierce. A beam (reach 360, width 10) turns toward the aim at up to 540°/s and ticks every 0.1 s on every foe on
  it, for 80% × level factor of the gun's damage per second (`gunDps`). It never procs. Drawn like the eel's laser
  (aura, beam, core, end flare), but in the diver's mint, never the enemy's red (Mathew: "distinguishable from the enemy laser").
- **Bounce or lasers** (`offers.js EXCLUSIVE`, Mathew: both at once "would be pretty chaotic"). Owning Boing Bullets shuts
  Needle Nose and Deadeye Stance out of every offer, and the reverse. The two lasers go together.
- Retired Skewer Storm keeps its pierce 3, so old runs still replay.

Tests: `tests/lance-beam.test.js`. `verify_build.mjs`: all gates passed (10/10 seeds reach tier 3+).
Phone playtest target: a Needle Nose L3 run in a corridor of swarmers, and a Deadeye build parked at a choke point. Is the beam
worth standing still for? Can you tell its colour from the eel's?
