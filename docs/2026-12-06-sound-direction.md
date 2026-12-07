# Daily Lab sound direction

Status: draft for Mathew's approval (2026-12-06). Nothing built yet.

## Why

Mathew: many of our effects (explosions, things going off, all sorts) sound like the same simple setup heard in lots of
other vibe-coded games. He wants a sound system of our own: the themes, the emotions to invoke, the right feel and
gumption, designed for a diver fighting underwater inside a flooded underground lab.

Why it sounds generic today: almost every effect is one oscillator sweeping down in pitch (`blip()` in `src/audio.js`),
played straight to the speakers. No filter, no room, no texture, no ambience, and enemies make no sound of their own.
Full inventory of the ~40 current sounds and their triggers: section 6.

## 1. The core idea: heard through your helmet

You are one diver sealed in a suit, deep in a flooded lab that has its own life. Every sound lives at one of three
distances, and the distance decides how it is treated.

| Layer | Where | Treatment | What lives here |
|---|---|---|---|
| **Suit** | inside the helmet | dry, close, clear, the only bright layer | breathing, heartbeat, dart trigger click, suit computer (UI, alerts, sonar pings) |
| **Water** | around you | low-passed, heavy, felt more than heard; a thump, bubbles, a fizz | enemies, hits, kills, blasts, props, bosses |
| **Lab** | far, metal | resonant, slow, ringing | ambience bed (hull groans, creaks, clanks, drips), the metal tail on big impacts |

## 2. Emotions by moment

| Moment | Feeling | How it sounds |
|---|---|---|
| Between fights, menus | isolation, pressure: you are not supposed to be here | lab bed audible, occasional breath, sonar pings |
| Fighting | power and urgency, punchy but heavy and wet | water layer dominant, crisp suit click on every hit |
| Rewards | relief, the lab's machinery working for you | clanks, seals, pressure releases; never a jingle (Mathew 2026-11-09) |
| Boss | something enormous is in the water with you | sub-bass presence, hull groans swell, the room rings louder |
| Last heart | the suit straining | heartbeat in the suit layer, water more muffled, breathing quickens |
| Death | the suit failing, then silence | crack, a bubble rush, everything filters down to nothing, the stamp lands dry |

## 3. House rules

1. **No sound is a single tone.** Every sound has a body plus a water layer (bubbles, fizz or filtered noise). This alone
   ends the "blip" sound.
2. **Size means low and slow.** Bigger things are deeper, softer at the top and longer. Only the suit layer is bright.
3. **Big hits ring the hull.** Blasts, pods, boss layers and deaths leave a short metallic tail from the lab layer.
4. **Bubbles replace sparkle.** Crits, kills and pickups burst bubbles where other games use chimes and twinkles.
5. **Silence is a weapon.** Before a boss and at death the world drops away to the suit layer: breath, heartbeat.
6. **Fights stay readable.** Every hit keeps a sharp click inside the thump, and enemies and UI stay easy to pick out,
   the same rule as the visuals (bright enemies and UI, eerie place).
7. **Never the same twice.** Every play gets small random pitch, timing and texture variation.
8. **Breathing is rationed.** Only in quiet moments (between fights, last heart, pre-boss), never under every second of
   combat, so it never grates.

Precedents: Subnautica (muffled water, distance), Iron Lung and Barotrauma (hull pressure dread, sonar UI),
SOMA and Dead Space (breathing, a suit you can hear, diegetic UI).

## 4. Technique: hybrid (Mathew picked C, 2026-12-06)

Approaches weighed:
- **A. All synthesis through a shared world chain.** Tiny, varied, reactive; but synthetic bubbles and breath are weak,
  and fake bubbles would undercut the whole idea.
- **B. Mostly samples** (library or generated). Realistic; heavier downloads, repetition, hard to make cohesive,
  licence checks, little reaction to game state.
- **C. Hybrid (chosen).** A's chain and synthesized bodies, plus a small kit of short recorded textures where synthesis
  is weak, randomly re-pitched and layered so they never repeat the same way.

### The chain

- **Suit bus:** light band-limit and a touch of saturation, like a helmet speaker. The Dispensary's DOSE speaker
  (`src/dispense-audio.js`: high-pass 300 Hz, low-pass 4 kHz, crusher) is the seed of this sound.
- **Water bus:** a low-pass whose cutoff is a live "muffle" value (normal fights open, last heart and boss warning more
  closed, death closing to nothing), plus a short dark room send.
- **Lab bus:** a metal-room reverb (a generated impulse, no download) for the ambience and the ring tails.
- **Master:** a compressor/limiter so stacked blasts stay punchy and never clip.
- **Music** keeps its own bus. It ducks under big moments as now, and also gets the water muffle at the last heart and death.

### Building blocks (shared recipes every sound is assembled from)

`thump` (low pressure pulse), `click` (short bright transient for readability), `bubbles` (texture kit + synthesized
burst), `fizz` (cavitation: filtered noise crackle), `ring` (metal resonance tail), `groan` (slow detuned low drone),
`ping` (sonar sine with a dark echo).

### Texture kit (about 10 to 15 short clips, a few hundred KB total)

Bubble bursts (small, medium, big rush), breath in and out (calm and strained), hull creaks and groans, a metal ring or
strike, drips, a seal or hiss. Source: recorded library clips with clean licences, or generated (PixelLab sound
effects), chosen by ear. Loaded after the first screen so start-up stays fast.

## 5. New sounds the system adds

| Sound | Layer | Trigger |
|---|---|---|
| Lab ambience bed | Lab | always under the music; sparser in menus, louder before bosses |
| Breathing | Suit | quiet moments only (rule 8) |
| Enemy voices | Water | one short signature per enemy type, on spawn or attack (swarmer chitter, spitter wet gulp, puffer inflating creak, eel electric hum) |
| Boss presence | Water + Lab | sub-bass swell and hull groans while a boss is up |

## 6. Per-sound plan (every current sound)

| Sound (trigger) | Today | Direction |
|---|---|---|
| **Dart** (each auto-shot) | triangle blip | suit click plus a short soft water "thup" and a thin bubble trail; very quiet, it fires constantly |
| **Rifle** | saw blip | tighter, faster version of the dart: click and a compressed water snap |
| **Shotgun** | low saw | a wide wet chunk: thump plus a spray of bubbles |
| **Sniper** (+ bolt) | crack + boom + clacks | a deep pressure crack with a cavitation fizz trail; the bolt clacks stay dry and close (suit layer) |
| **Burst pistol** (+ reload) | noise + square | keep the light/heavy round split; rounds become clicks with a small water pop; reload clicks stay suit-dry |
| **Hit** | square blip | the readable click plus a tiny muffled thud |
| **Crit** | rising sine | a sharper click and a bright bubble burst (rule 4) |
| **Kill** | triangle drop | a wet burst: soft thump, bubble rush; variation by enemy type later |
| **Hurt** (diver hit) | low sine | inside the suit: a dull impact on the helmet, a short gasp-like breath, the water muffles for a beat |
| **Boom** (area blasts, death) | saw drop + duck | the signature sound: chest-deep thump, bubble rush, cavitation fizz, music dips like ears popping, then the walls ring |
| **Dash** | sine sweep | a water surge: filtered noise whoosh with bubbles trailing off |
| **Rush cut** (Bloodrush chain) | climbing saw | keep the climbing pitch (it carries information) as a slicing cavitation fizz that rises |
| **Chain up / break** | ping / crack | up: a sonar ping that climbs; break: a pressure crack with a hiss of escaping air |
| **Layer break** (boss armour) | saw + duck | heavy: thump, plating tearing (metal stress), big bubble rush, a long hull ring |
| **Pod warn / land** | saw groan / sine | warn: the hull groaning under load; land: a deep metal impact with a ring tail and silt bubbles |
| **Grate thud / burst** | square / saw | thud: something knocking on metal below, muffled; burst: metal tearing and a bubble gush |
| **Prop break** (plate, crystal, sac, box, crate) | one blip each | plate: metal clang muffled; crystal: glassy crack with fizz; sac: wet organic pop and bubbles; box and crate: wood/plastic crunch under water |
| **Word callouts** | chime / buzz | the suit computer speaking: strong = clean two-tone sonar confirm; weak = a dull suit buzz |
| **Stamp** (death, new best) | square | stays dry and close, like a stamp on your clipboard: the one sound outside the water |
| **Cue: clear** (tier cleared) | blips | a hatch unlocking: clunk, pressure release hiss, a slow hull settle |
| **Cue: pick** (draft, door, pod bank) | blips | a canister seating into the suit: click, low thunk, a small bubble |
| **Cue: level** | two ticks | two quiet suit relay ticks and a soft rising ping |
| **Cue: tell** (boss wind-up) | rising saw | a rising groan from the boss through the water; distinct per boss later |
| **Cue: beat** (last heart) | double thump | your heartbeat inside the suit, with strained breathing between beats and the water muffled |
| **Cue: warning** (before boss) | drone + klaxon | the lab goes quiet, a distant hull groan, then the suit klaxon twice, muffled water around it |
| **Cue: entrance** (boss arrives) | impact | a huge displacement: sub thump, a long bubble rush, the room rings |
| **Cue: drum** (boss fight pulse) | low tom | a slow pressure pulse, like a giant heartbeat in the water; speeds up per layer as now |
| **Cue: kill** (final boss death) | 2.5 s phrase | impact, the body bursting in a great bubble storm, silence, the stamp |
| **Reel tick / lock** (draft, result, tally) | sine ticks / thud + chime | suit computer: dry mechanical ticks rising in pitch; lock = a click and a sonar ping climbing a fourth per card |
| **UI** (press, open, close, page, tick, clunk) | blips | suit computer, all dry: press = soft switch click; open/close = a short sonar sweep up/down; page = a soft tick pair; clunk = the shutter as a heavy bulkhead |
| **Cryo open / close** (archive) | blips + hiss | already close to the direction; add the water and lab layers |
| **Death** (sequence) | boom + hurt + stamp | the suit cracks, a bubble rush, the world filters down to nothing over about a second, then the dry stamp |
| **Dispensary** (`dispense-audio.js`) | own chain | already its own world; move it onto the shared buses and blocks so it matches |
| **Unused stings** (`audio/sting-*.m4a`) | never played | stay unplayed: Mathew rejected them as cheesy jingles on 2026-11-09 (pinned by a test) |

## 7. Goals, non-goals, anti-goals

- **Goal:** a player can tell from sound alone that this is a flooded lab, and fights feel heavier and punchier than now.
- **Non-goals:** changing the music tracks; adding a new mechanic; spatial/stereo positioning beyond simple panning.
- **Anti-goals (failure even if it works):** combat that is mushy or hard to read; breathing that annoys; sounds that
  are muddier than the visuals are bright; a big download or slow start.

## 8. Left to the builder

- Exact frequencies, gains, cutoff values and the muffle curve (tune by ear in a sound test page).
- Which clips fill the texture kit, and their licences.
- Order of work. Suggested: chain and building blocks first, then the Boom and the combat set (dart, hit, crit, kill,
  hurt), then cues, UI, ambience and breathing, then enemy voices.
- Keep the existing gates passing: `node --test`, `node tools/sim-version.mjs --check`. Audio must stay out of the sim.
