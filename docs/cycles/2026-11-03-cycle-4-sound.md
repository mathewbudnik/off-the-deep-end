# Cycle 4: sound for the moments that matter

**Plan:** `docs/2026-11-02-quality-plan.md` §4. **Status:** provisional; Mathew decides by ear on the phone.

## 1. Measure

All sound is synthesized in `src/audio.js`, plus one music track. Each of these already has a sound:
- each shot;
- hit, kill and crit (one per frame);
- getting hurt;
- blasts;
- the dash;
- a boss layer breaking;
- the reel ticks and locks;
- the result stamp.

**Missing:**
- **Tier clear:** it is silent; only the stamp and the slow-motion pause mark it.
- **Boss wind-up:** a boss starting a charge, pound or sweep makes no sound. Its warning is visual only.
- **Last heart:** there is no tension cue when one more hit ends the run.
- **Level-up:** the new "+4% DMG" pop (cycle 1) is silent.

## 2. Research

- **Hades:** every room clear gets a short musical sting. It closes the encounter the way a period closes a sentence.
- **Vampire Survivors:** its level-up chime carries the whole reward loop.
- **Dark Souls and Hollow Knight bosses:** a big attack is heard before it's seen, so the ear warns you while your eyes are busy.
- **Enter the Gungeon and many action games:** a heartbeat at low health, which raises tension without covering other sounds.

## 3. Slice C4a (built)

- `soundCues(memo, world, t)` is a pure function, tested in Node. It returns which moment cues start this frame:
  - `clear`: a tier-clear pause begins; plays a rising major arpeggio (C E G C).
  - `tell`: the boss begins an attack (`e.busy` turns on); plays a rising sawtooth swell.
  - `level`: the diver levels up; plays two bright notes a fifth apart.
  - `beat`: one heart left, in step with the red edge pulse (1.2 per second); plays a soft double thump.
- Each cue fires once on its edge; the heartbeat repeats only while at one heart.
- Phrases are short blips, scheduled ahead (`at` offsets). They never trip the combat-blip throttle, so hits stay audible.

**Not changed:** the music track. A boss layer of music needs a second track (Hades layers stems by intensity). That's an audio-asset task; the hook would be a second `createMusic` source faded in while a boss is alive.

## 4. Phone playtest targets

- Does the clear sting feel like a reward, or like noise on top of the stamp?
- Do you hear the boss's wind-up before you see it, and does it help you dodge?
- Is the last-heart heartbeat tense, or annoying?
