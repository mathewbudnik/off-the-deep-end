# DOSE bible: the character, the machine and how it's made (provisional)

Status: proposal, written 2026-11-07 by Claude from research. Mathew decides by playtest. Marking: **[M]** = Mathew decided this. **[C]** = Claude's proposal, open to change.

This doc **replaces §3 (the screen), §8 (voices) and §12 (art briefs)** of `docs/2026-11-06-dose-dispensary-design.md`. The timing, rarity, fake-out, skip-gating and haptics rules in that doc still stand. Research: `docs/research/2026-11-07-dose-machine-research.md` (the report). Short source tags in brackets point into it.

## Why
Mathew on the S0 prototype (2026-11-07):
- DOSE doesn't have enough personality. It's a screen smiling above the action.
- The pick should feel like operating a machine, like a vending machine, that is part of the world. Today it feels like a separate mini-game.
- The sprites are basic and boring. Gemini needs a real definition of what DOSE, the tube, the containers and the controls look like.
- The lever should become something more interactive and satisfying.
- "This is the personality of the game." The screen should feel like its own world, with high-quality art, sound and effects.

**What the research says fixes this:**
1. **The menu must be an object, not a panel.** The Room zooms in so close that the box fills the screen and the room becomes background. Inscryption and Dead Space put every readout on something in the world. Ignacio's rule: if the character couldn't see it, don't draw it [tactile §1].
2. **Personality comes from a point of view and contrast, not from line count** [machines §1]. The closest match in tone is BioShock's Circus of Values: cheerful retail in a dead underwater city. GLaDOS and the Portal turrets give the sweet voice over something wrong.
3. **Machines emote with angle and movement, not mouths.** WALL-E and BB-8 have no mouth: "just drop the head" for sad. Pixar warns that too much motion makes a robot read as a human in a costume [machines §2].
4. **The machine has to notice you.** In Hades the reactive dialogue makes players "feel the game is paying attention" [machines §4].
5. **The personality must not vanish.** Atomic Heart's NORA vending machines are criticised for dropping their personality after the first visits. DOSE's voice should decay with the station, never just stop [machines §4].

## 1. Who DOSE is [C]

**Name:** D.O.S.E., the *Dispensary On-Station Emergency* unit. Everyone, including DOSE, says "Dose".

**What it is:** the station's automated pharmacist. It is built into the bulkhead of every deck: a pharmacy counter with a head, a neck and one arm. Its whole job was to keep a few hundred researchers medicated. Now it keeps the one diver alive with whatever the experiments left in its stock.

**Who it thinks it is:** the friendliest pharmacist in the ocean. It has customer-service training and a loyalty scheme, and it cannot stop making puns.

**What it won't admit:** that anything is wrong. The station is flooding, the staff are gone and the stock is mutated tissue. DOSE treats all of it as a supply-chain hiccup. **Denial is the joke and the horror at once**, the way the Circus of Values clown laughs in a dead city.

**What it knows and you don't:** it has been dispensing to an empty station for months. Only Vey's notes tell you that. DOSE never says it outright.

**Its relationship to you:** you're the "valued patient". DOSE is genuinely, slightly desperately glad you're here. It's the only one left who is.

**Its relationship to Vey:** Vey reprogrammed it to serve the diver and holds the override for anything BSL-4. DOSE is a little scared of her and misses her. It calls her "Dr. Vey" every time.

**One-line test for every DOSE decision:** *a cheerful pharmacist who refuses to notice the building is sinking.*

### Dr. Vey, the counterpoint
- She is the scientist who sealed the BSL-4 stock, and she's dead.
- Her notes are dry, lowercase and honest, sometimes sad. **She is the only one who tells you the truth.**
- She leaves her notes as sticky notes on the machine, scrawls on container labels, and a keycard she left in the override slot.
- Neither DOSE nor Vey ever comments on the joke. The horror lives in the gap between them [machines §3].
  - DOSE: "Fresh stock, straight from the fridge!"
  - Vey: *the fridge is the morgue.*

## 2. What DOSE looks like [C]

**The design in one line:** a mid-century pharmacy mascot head on an industrial cassette-futurist counter, fed by brass Lamson tubes. It mixes three sources [art §1]:
- Ron Cobb's Nostromo pictograms, for the "used future";
- Mr. Yuk's flat round pharmacy face;
- Lamson brass tube stations.

### The parts
1. **The head is a capsule pill**, lying on its side: a rounded pill about 64 × 36 art px.
   - The **top half is a curved CRT screen** with the face, glowing warm peach (`#FFB59A` phosphor), because warmth means help in this world (art spec §2).
   - The **bottom half is a cream enamel shell** with a speaker grille, which lights when DOSE talks.
   - It's the iconic shape: a pill that dispenses pills. Round reads as friendly [art §2].
2. **The face is two eyes and no mouth** (WALL-E, BB-8). The eyes are 6 × 6 px glyphs on the screen, with a 1 px brow line each. Speech is shown by the grille glowing in time with the voice blips, never by lips.
3. **The head mirror.** A doctor's round head mirror (the reflector old GPs wore) is mounted on the capsule like an antenna. It's DOSE's **status lamp**:
   - it breathes slowly while idle;
   - it flares on a rare item;
   - it flicks red-orange when the vault is armed.

   This is DOSE's signature silhouette detail.
4. **The neck** is a steel accordion boom, so the head can **tilt, lean in, drop and recoil**. Head angle carries the emotion [machines §2].
5. **One arm** comes out of the cabinet: a jointed pharmacy arm like a desk lamp, ending in **pill tongs**. The arm is DOSE's body language:
   - it taps the glass when you're slow;
   - it points at the FLUSH box;
   - it presents the item you inspect;
   - it waves you off at the end.
6. **The cabinet** is a square steel pharmacy counter, the stable infrastructure shape, set flush into the bulkhead. It has:
   - a row of rounded-rectangle **pictogram keys** (pill, drop, snowflake, trefoil), in the style of Cobb's Semiotic Standard. Each is 5–7 px, as a silhouette, not a drawing;
   - **Dr. Vey's staff portrait** [M]: a faded photo of Vey in her lab coat, in a brass frame plated DR. VEY, peeling at one corner. DOSE has stuck a gold star on it. It's the only picture of her you ever see, and it tells you DOSE misses her without a word;
   - an enamel sign: **ASK DOSE · YOUR PHARMACIST, PRESSURIZED**. This screen is never mirrored, so lettering is allowed here.
7. **The one weird detail:** a **band-aid taped across a crack in the top-right corner of the screen**. DOSE patched itself, as a pharmacist would.
   - Deeper down, the band-aid peels. At depth 5 it hangs by one corner, and the crack behind it leaks static.
   - It's small, it recurs, and it tells the whole story [art §2].

### The shape rule
DOSE follows the usual round, square and triangle shape rule [art §2]:
- **Round** is the main shape: the capsule head, the eyes and the head mirror. It reads as friendly.
- **Square** is the support: the cabinet. It reads as stable.
- **Triangles** are small accents that carry the unsettling note: the tong tips, the nozzle and one hazard chevron. Keep them small and few, because big triangles make DOSE a villain.

**Silhouette test:** fill DOSE with solid black at 1x. The pill head, the head-mirror disc and the arm with its tongs should still read.

### Colour (inside the art spec)
- **Housing:** the world indigos `#232055`, `#2F2B6B` and `#3A4C8F`. It must stay mid to dark, so the face wins.
- **Capsule shell:** cream `#F4F1E8`, shaded with the pale violets `#9C93B5` and `#6F5A86`.
- **Screen phosphor:** peach `#FFB59A`, with dim phosphor `#B5715F` and a scanline step `#7A4A48`.
  - DOSE's face is the brightest, warmest thing on the screen, so the eye goes there first [art §2].
  - Peach is a "help" colour, and DOSE helps.
- **Brass** (tubes, tongs, mirror rim): `#E8C77A`, `#B8863B`, `#7A5524` and `#4A3018`, hue-shifted from red-brown to a pale yellow specular [art §3]. Brass is the only warm metal, and it marks the route items travel.
- **Glass:** the colour behind it, plus one diagonal streak `#9FE8FF` and one edge pixel. It is never semi-transparent.
- **Never on DOSE:**
  - hero mint;
  - danger yellow (except the vault's own hazard lamp, which is code-tinted);
  - siren red, except as moving light.

## 3. Where DOSE lives: the screen as a place [C]

### In the arena
- **Every floor has a DOSE niche** in the bottom wall: a small lit alcove with the pill head asleep behind glass (brief D-11).
- During a fight it is dark, with only the head mirror breathing.
- The machine exists before the menu does [tactile §3].

### The transition: leaning in, not cutting away
1. **Tier clears.** DOSE's niche lights up and hisses, and DOSE's eyes open.
   - This beat is 0.5 s, during the existing clear beat.
2. **The push-in.**
   - The camera pans and zooms toward the niche: 0.8 s the first time, 0.4 s later, with ease-out and a small overshoot.
   - To avoid pixel shimmer, it zooms in whole steps (1x, then 2x), then crossfades to the close-up art [tactile §3].
3. **The close-up is the machine front, bleeding off every edge** of the 225 × 400 canvas. No border floats over the fight.
4. **The fight stays present.** The arena, frozen and dimmed to about 45%, shows **as a reflection in the glass**:
   - the arena buffer, flipped and tinted, at about 15%, inside the glass areas only;
   - the siren light sweeping over the housing on floors where it's on;
   - the level's own light colour as the housing's rim light.
5. **Your glove is in frame.** The mint glove of the suit reaches in from the bottom edge and follows your finger on drags. It is the only mint on the screen, so you are physically there (Inscryption hands).
6. **Exit.** The glove takes the item, which flies down to the suit slot it attaches to (art spec §4.2). The camera pulls back in 0.3 s, and the fight eases up to speed over 0.2 s.

### The machine front, top to bottom (225 × 400)

| Band | y (art px) | What's there |
|---|---|---|
| Ceiling and tube | 0–40 | The brass tube network enters from the ceiling. It has **glass inspection sections**, so you **see the carriers rattle past** before they arrive, which builds anticipation for free. It also has a pressure gauge and a vent that puffs. |
| DOSE | 40–150 | The pill head on its accordion neck, the head mirror above, and the arm folded at the right. The enamel sign sits behind DOSE. |
| Delivery bell | 150–175 | The brass receiver bell the tube ends in. Carriers drop out of it. |
| Counter window | 175–275 | Three cradles behind thick glass, where carriers land and containers open. Light from the containers spills onto DOSE's face. |
| Label rail | 275–320 | A printer slot. A **prescription label** prints out under the item you inspect: name, BSL stamp, effect line, DOSE's sticker, Vey's scrawl. |
| Thumb zone | 320–400 | **The release handle** (centre right), **the FLUSH box** with its **refill lamps** (left), and the glove resting at the bottom edge. |

The pictogram keys and Vey's portrait sit on the cabinet face around the window. Every readout is something DOSE physically has:
- the class appears as a stamp on the label;
- rerolls are lamps;
- pressure is a needle gauge.

## 4. The controls: operating the machine [C]

The research is clear on two points [tactile §2]:
- one-axis mechanisms (pull, slide) feel better on touch than free drags;
- holding a button feels passive, with no motion and little sense of operating something.

### 4.1 Open: the release handle (replaces "hold the screen")
A chunky brass **T-handle** on a vertical slot in the thumb zone.

- **Early floors (hold paces):** **pull it down and hold.**
  - The handle drags with rubber-band resistance: it moves 0.6 px per px of drag, getting stiffer near the bottom. Each 1/5 of travel is a **detent click**, with a tick sound and an 8 ms buzz.
  - At the bottom it **locks with a clack**.
  - While you hold it there, pressure builds: the gauge climbs, the carriers rattle and the seams glow. This is the existing hold beat, now with a handle in your hand.
  - Let go early and the handle springs back up with one overshoot frame. The pressure sighs out and you can pull again.
  - **This keeps Mathew's "hold on early floors" decision [M], and gives the hold a physical motion.** It needs a playtest against the plain hold in S0.
- **Later floors (tap paces):** **flick the handle.**
  - A downward flick faster than a threshold counts as a full pull. It snaps down, clacks and releases.
  - A plain tap on the handle also works.
- **Accessibility:** tap-and-hold on the handle auto-pulls it after 0.6 s.

### 4.2 Reroll: FLUSH (replaces the lever)
A small steel box on the left of the thumb zone, with a **flip-up safety cover** stencilled **FLUSH**. Under the cover is a **red T-handle on a pull cord**.

1. Tap the cover. It flips up on a spring with a clack. DOSE's arm turns to point at it, and its eyes go suspicious.
2. **Yank the cord down**, about 0.4 s. The three containers are **sucked back up the tube** with a whoosh, a pop and a rattle up the glass sections. DOSE's head recoils.
3. Fresh carriers come back down: thunk, thunk, thunk.

It reads unmistakably as "send these back", and the cover makes it deliberate [tactile §2].

**Rerolls are "REFILLS":**
- shown as **pill-shaped lamps** on the box face;
- a lamp goes out with a little glass *tink* when used;
- the box says REFILLS. It's the pharmacy word for the same thing, and the pun is free.

### 4.3 Take: inspect, then hand over
1. **Tap a container's item.**
   - DOSE's arm swings over and **lifts it in the tongs** up to the glass. The head leans in.
   - The **prescription label** prints out on the rail, about 250 ms for the paper to feed.
2. **Swipe it down into your glove** to take it. A plain second tap also takes it.
3. The glove closes on it. The other two get sucked back up the tube, and DOSE waves the tongs.

### 4.4 Toys: things to poke while you wait (Hearthstone boards) [tactile §1]
- **DOSE's eyes follow your finger** anywhere on screen.
- **Boop.** Tap DOSE's head and the head bobs back. Repeated boops climb a ladder of reactions, then a Vey sticky note appears: *stop poking it. it remembers.*
- **The band-aid** flaps when tapped.
- **A loose pill** in the counter tray rolls when you tap it.

Toys never delay a pick.

## 5. How DOSE moves [C]

**Rules:**
- **Only one idle action at a time** (Pixar's restraint).
- Every movement has a sound (Burtt) [voice §1].
- Starting timings are proposals to tune.

| Behaviour | When | How |
|---|---|---|
| Blink | every 3–6 s at random | 2 frames, 80 ms closed |
| Glance | every 8–12 s | eyes to your glove, then to the tube |
| Head-mirror breathe | always | 3 palette steps, 2 s cycle |
| Vent puff | every 15–20 s | a 3–4 frame puff from the ceiling vent |
| Lean in | when you inspect an item | head forward 2 px, eyes wide |
| Recoil | on a reroll | head back 2 px, a 1 px shudder for 150 ms |
| Slump | idle over 10 s, or you leave | head drops 2 px, screen dims a step, mirror stops breathing for 1 s |
| Delight | when a rare item lands | head up 1 px, sparkle eyes, mirror flares |
| Alarm | when BSL-4 is armed | head snaps back 3 px, eyes go narrow, mirror red, arm pulls in |
| Tap tap | idle over 6 s with items out | the tongs tap the glass twice, *tik tik* |

**The machine body only translates** (1 px wobble). Only the carrier squashes [voice §5].

### Expressions: 10 face swaps on one screen rectangle
The face is a screen, so expressions are pixel swaps inside a fixed 48 × 24 rectangle. The silhouette never changes, which is also what keeps AI generation consistent [art §3–4].

| Face | Used for |
|---|---|
| neutral | default |
| happy | `^ ^` |
| sparkle | rare item |
| wink | delivering a pun |
| suspicious | FLUSH |
| worried | low health on arrival, deep floors |
| alarmed | BSL-4 |
| sad | slump, leaving |
| glitch | 2 frames, decay |
| off | collapses to a dot |

## 6. How DOSE talks [C]

### Writing rules
These replace the old §8 rules.

1. **One idea per line, 3–9 words.**
2. **The shape is a cheery service phrase plus the wrong detail** [machines §3]. Example: "Prescription filled! Side effects: yes."
3. **Every line needs a twist; puns must carry information.** Dansky warns against bad puns [machines §3], and DOSE's brand *is* puns, so:
   - a pun must say something about the item or the danger;
   - no stacked puns;
   - no more than one exclamation mark per screen.
4. **The point-of-view test:** would only a pharmacist in a sinking station say this? If the line survives with "pharmacy" or "station" swapped out, cut it.
5. **Silence is a tool.** On fast paces DOSE often just chimes, which makes the next line land.
6. **Ban list (AI slop):**
   - generic hype ("Let's go!", "You've got this!");
   - meta winks at the player;
   - explaining the joke;
   - calling you the same title every line (the "Fisher!" problem [machines §3]);
   - lines that would fit any mascot.
7. **Barks never block play** and never sit over a combat sound cue (the Portal turret lesson).

### When DOSE speaks: state changes only (Hocking) [machines §3]

| Trigger | Chance | Cooldown | Example (draft) |
|---|---|---|---|
| Machine wakes, first pick today | always | — | "Pharmacy's open. Pharmacist's damp." |
| Carriers dispatched | 60% | — | "Your order's in the tube. Literally." |
| BSL-2 lands | 30% | 3 picks | "Handle with care. Or gloves." |
| BSL-3 lands | 70% | — | "Cold storage. Hot property." |
| BSL-4 armed | always | — | "That one's above my pay grade. I'm unpaid." |
| Fake-out upgrade | always | — | "Hold on. That's not on the manifest." |
| FLUSH, first | 80% | — | "Returns? Of course. No questions. One question." |
| FLUSH, third in a row | always | — | "Shopping around. In a pharmacy. Bold." |
| Idle over 10 s | 50% | once a pick | "Take your time. The ocean's patient." |
| Took the item | 40% | 2 picks | "Take as directed. Directions unclear." |
| Boop ladder | each boop | — | "Ow." / "That's my face." / "Ma'am. Sir. Diver." |
| Low health on arrival | 70% | 2 picks | "You look unwell. Professionally speaking." |
| Streak day 3 / 7 / 30 | always | per day | "Loyalty points doubled. Points mean nothing." |
| Died at this depth last run | 50% | per run | "Welcome back. Last time went badly." |

**The memory is small and specific:**
- a few counters in storage;
- at most one callback per visit;
- no line repeats within the last 10 lines [machines §4].

### The decay arc: GLaDOS in reverse [machines §4]
The voice never goes quiet. It rots.
- **Depths 1–2: crisp.** A clean screen, the full chime, full sentences.
- **Depths 3–4: hairline.** About one glitched line per visit (a "J-just" stutter). The band-aid lifts, one dead pixel row appears, the chime loses a note, and the carriers arrive a beat late.
- **Depths 5–6: failing.**
  - Words cut off, and static fills the gaps between lines.
  - Once per run, a line that isn't DOSE's comes through: Vey's voice-log phrasing in DOSE's font.
  - DOSE still tries to be cheerful.
- **Endless:** DOSE greets you like a regular. "Still here? Me too."

### Vey's notes
- Lowercase, 6 words or fewer, as now.
- They appear as **sticky notes on the housing** (one per visit, rotating), **scrawls on the label**, and the keycard.
- They are the sympathy lever: one note mid-run tells you DOSE has been serving an empty station: *it still sets out 300 cups.*

## 7. The containers, redesigned [C]
The rule stays: the biohazard trefoil and a class numeral are constant, and **the hardware gets heavier with each class** [art §1].

**Every container gets its own way of opening**, so the second half of the reveal has its own satisfying motion, Alpha Pack style.

| Class | What it is | Silhouette | Opening | Sound |
|---|---|---|---|---|
| **BSL-1** (common) | A **heat-sealed specimen pouch**: a thick translucent pouch with a zip seal, a printed pharmacy label, a tear notch and the trefoil "1". | soft, squat, rounded | **Rip**: torn along the notch in one jerk. The top flap flies off, and confetti-like foil bits drift. | Fast paper-foil rip, about 300 ms. |
| **BSL-2** (rare) | A **twist-lock canister**: a steel can with a blue enamel band, bayonet lugs and a knurled cap. | upright cylinder, flat top | **Twist**: the cap turns a quarter turn with 2 ratchet clicks, then **pops** up on a puff of air and spins off. | Click, click, pop. |
| **BSL-3** (prismatic) | A **cryo dewar**: a glass flask in a brass cage, frosted, with a vent valve and purple-lit vapour inside. | tall, caged, with a valve on top | **Vent**: the valve spins and hisses. The cage's four bars unfold like petals, and a frost cloud rolls out over the counter lip. | A long hiss, a crystalline tick, a brass ping. |
| **BSL-4** (mythic) | A **quarantine vault**: a squat vault door with a handwheel, a keycard slot, 4 dog-bolts and a hazard lamp, as now. | heavy block, round door | Vey's keycard swipes, the bolts pull one by one, the wheel spins, and the door swings open as orange light spills out (the existing vault sequence). | As in the existing doc §9. |

**The transit carrier** (same for every class):
- a brass Lamson-style capsule with **felt bumper rings** at each end;
- a latch band;
- a **viewing slit** that stays dark until the light leaks;
- a stencilled routing number.

It's what you see rattling through the glass tube sections.

## 8. Sound: DOSE's sonic identity [C]
These recipes add to the existing doc's §9. They come from [voice §1–4]. All values are starting points to tune by ear.

### One "DNA" for the whole machine
Every DOSE sound shares three ingredients, so it all sounds like one machine:
- **The brass ping:** a short ringing note at 880 + 1320 Hz, Q about 20, 120–250 ms decay. It's mixed quietly under every impact, latch and lamp.
- **The air:** band-passed noise, used for every hiss, puff and whoosh.
- **The speaker:** DOSE's voice and jingles go through a small-speaker band-limit (high-pass 300 Hz, low-pass 4 kHz).

### The voice: Celeste's method, synthesized [voice §1]
- **Source:** a sawtooth at about 400 Hz.
- **Vowels:** 2–3 parallel band-pass formant filters (for /a/: 700, 1220 and 2600 Hz), gliding between vowels within each syllable.
- **Syllables:** 60–90 ms each, about 12 per second, one syllable per 2 typed characters.
  - **Passing** syllables move ±2 semitones.
  - **Emphasised** syllables, on the pun payoff, go up 4–7 semitones and last 1.5x as long.
  - **Ending** syllables fall on `.`, rise on `?`, and give a high blip on `!`.
  - No identical syllable twice in a row.
- **Character:** a 30–80 Hz ring-mod for a servo edge, a faint 60 + 120 Hz hum while the screen is on, and a servo chirp on every face change and head tilt.
- **Pun rimshot:** a tiny two-note brass interval after a pun line (up a fourth, down a fifth). It's DOSE's verbal tic in sound.

### The sonic logo
- Four bright notes on the brass-ping timbre, at most 1.2 s. For example C6, E6, G6, C7, 120 ms apart.
- It is **never pitch-randomised**. It plays when the machine wakes, transposes up an octave with a shimmer on BSL-4, and plays degraded on failures.

### Decay: one `health` dial drives all of it
As depth goes from 1 to 6:
- bit depth drops from 8 to 4;
- the sample-and-hold rate drops from 16 kHz to 4 kHz;
- wow and flutter grow from 0 to ±30 cents;
- syllable dropouts grow from 0% to 15%;
- the hum rises;
- sentence ends sag 1–3 semitones.

The same chain runs on the logo, so **the brand rots with the station**.

### Machine foley

| Sound | Recipe |
|---|---|
| Tube send ("fwoomp") | Noise swept through a band-pass from 2 kHz down to 300 Hz over 300 ms, plus a 60–90 Hz suction drop. |
| Transit | Noise band-passed at 400–800 Hz, swelling and fading. Plus a rattle tick each time a carrier crosses a glass section. |
| Carrier thunk | Unchanged from S0 (identical for every class), with the brass ping layered in. |
| Handle detent | A 2–4 ms relay click (high-passed at 2 kHz), rising slightly in pitch per detent. |
| Handle lock | A heavy clack: a 140 Hz knock plus 2 relay clicks. |
| FLUSH cover / cord | The cover is a spring *boing-clack*. The cord is a ratchet zip, then the tube suck from S0. |
| Refill lamp out | A glass *tink* at 2.6 kHz, 150 ms decay. |
| Label printer | A dot-matrix chatter: 30 relay clicks over 250 ms. |
| Head tilt, arm move | Servo: a sawtooth at 80–200 Hz through a 1.2 kHz low-pass, pitch rising on start and falling on stop. |

**Anti-fatigue:**
- clicks and syllables get ±1 semitone and ±2 dB of random variation;
- the thunk and the logo get ±0.5 semitone or none;
- secondary sounds rotate through 3–5 variations, never repeating back to back.

**Samples to record or buy later:** a real bank drive-through tube, canister caps, a vending spiral motor, a CRT power-on and degauss, relay boards and small servos. Put them through the same band-limit so they match the synths.

## 9. Visual effects [C]
Sources: [voice §5–6].

### The screen
- Scanlines are every other row one palette step darker, on the face only.
- Phosphor glow is a 1 px ring of the next-darker hue, never a blur.
- A low-contrast rolling bar crosses the screen every few seconds.

**Glitch effects:**
- a vertical-hold slip of 1–3 rows;
- a 1 px red/cyan offset for 2–3 frames;
- slice offsets of 2–6 px.

All are rare, and more common the deeper you go.

**Power-off** squashes the screen to a line over 4 frames, then to a dot that fades over 300 ms.

### The counter
- **Container light spills onto DOSE's face and the housing** as a dithered pool one palette step lighter, tinted with the class colour after the tell.
- Slow caustic shimmer (palette shifts with a 2–4 s period) on the glass, for the underwater feel.

### Impacts, scaled by class
| Class | Camera nudge | Dust and puff |
|---|---|---|
| BSL-1 pouch | none | a tiny puff |
| BSL-2 canister | 1 px | a small puff |
| BSL-3 cryo | 2 px | a frost puff |
| BSL-4 vault | 3 px | a long dust fall from the ceiling, plus a low-contrast light flicker |

Every impact also gets 2–3 frames of hit-stop on contact.

### Photosensitivity (WCAG 2.3.1)
- No more than 3 flashes a second.
- No saturated red flashing.
- Glitch flashes stay small.
- A **"Reduce screen effects"** option turns off flicker, static and chromatic offset. It joins the reduced-motion rules in the existing doc's §11.

## 10. How Gemini makes it: the art bible [C]

### 10.0 The quality bar [M]
Mathew, 2026-11-07: DOSE is the personality of the game, so it has to be done well. **Real pixel art, real animation, nothing clunky or weird, and all of it unique.** Every DX brief starts by restating these rules.

**1. Pixel art from the image model, never shapes from code.**
- Every sprite is generated as pixel art by the image model.
- **No Python-drawn art of any kind:** no `ImageDraw`/PIL rectangles, ellipses or polygons, no "weird squares and round images", no procedural shapes, no programmatic fills.
- A script may only do mechanical jobs on a finished drawing: cut frames, key out the magenta, snap to the palette (and grid-snap, if decision A allows it).
- If the output is wrong, regenerate or edit it in the model. Never patch it with drawn shapes.
- **The prototype's placeholders are not the look.** They are flat code shapes that only show layout and timing. Don't copy their shapes, proportions or colour blocks; design from this bible.

**2. Uniqueness.**
- DOSE, the machine, the containers, the controls and Vey's portrait are **original designs**.
- The references in §10.3 are for principles only (what to take from them). Never reproduce a recognisable character or logo: no Mr. Yuk face, no BioShock clown, no Vault Boy, no Nostromo screens.
- Test: if a player could name the game it came from, redo it.
- DOSE must be recognisable from its silhouette alone: the pill head, the head-mirror disc and the tong arm.

**3. Animation that isn't clunky.**
- **Every frame is a new drawn pose**, never one still with pieces pasted on or slid around (the same rule as the boss brief, `docs/2026-11-02-art-brief-sprite-quality.md` §2).
- **Never rotate or scale pixel art in code** to fake motion (art spec §3). Head tilts, leans, the arm's reach and the tongs are drawn as frames. Code only plays them and moves whole sprites by whole pixels.
- **The principles, every time:**
  - anticipation before big moves (a 1-frame dip before the recoil, a wind-back before the wave);
  - spacing for easing: frames bunch near the start and end of a move, not evenly spread;
  - overshoot and settle: the head mirror stalk and the tongs swing past and settle back (secondary motion);
  - volume stays constant: the capsule doesn't grow or shrink between frames;
  - one light direction (top left) on every frame, with highlights in the same place.
- **No boiling:** pixels that shouldn't move stay identical frame to frame. Outlines stay 1 px and unbroken.
- **Loops are seamless:** the last frame flows into the first with no pop.
- **Readable at 1x on a phone.** Check each animation at final size against `#15133A`, not just at 4x.

**4. Review before moving on.**
- Each brief ships a showcase: every frame at 1x and 4x, and an **animated GIF of each animation at 1x and 2x**, in `assets/dose_review/`.
- Mathew approves the GIFs before the next brief starts. Anything stiff, jittery, sliding or off-model goes back.

### 10.1 Production method
**Agreed now:**
- Gemini works on flat magenta `#FF00FF`.
- No model draws a true pixel grid [art §4].
- The project already bans Lanczos downscaling and shape-drawn sprites, and that stands.

**Steps:**
1. **Model sheet first** (D-00). Nothing else is generated until Mathew approves a single front-view sheet of DOSE and the machine.
   - Every later brief attaches that sheet as a reference image. Nano Banana Pro takes up to 14; about 6 is the useful limit [art §4].
   - Edit the sheet over several turns ("same machine, change only…") rather than generating fresh.
2. **Generate the body once and swap only the face.** DOSE's expressions are face-rectangle swaps composited onto one fixed body, so the body can't drift [art §4].
3. **Containers are generated together** in one 1 × 4 sheet, so they share light, outline weight and pixel scale.
4. **Front view, always.** Say "front view, 2D game sprite" in every prompt, because the model drifts to a three-quarter view otherwise [art §4].
5. **Cleanup and acceptance tests**, which a script can check:
   - every colour is in the locked palette (§10.2);
   - alpha is only 0 or 255;
   - the outer outline is `#0B0A1F`;
   - the pixel scale is 1 at the target size;
   - the silhouette reads in solid black at 1x on `#15133A`;
   - across expression and animation frames, body pixels are identical except where the change is intended;
   - the showcase PNG at 1x and 4x is in `assets/dose_review/`.

**For Mathew to decide (open decision A):** the research says the reliable way to get clean pixels from Gemini is grid-snap: detect the fake pixel grid in the output and keep each cell's majority colour. That isn't Lanczos, because it never blends colours, but it is a script that changes the shipped pixels. The current rule ("a script may only cut frames, key out magenta and snap colours") arguably forbids it.
- **Option 1:** allow grid-snap with majority vote, followed by a palette lock and a hand check of the face.
- **Option 2:** keep the rule. Gemini must output at final size, and we regenerate until it's clean.

### 10.2 The locked palette for this screen (24 colours)
| Group | Colours |
|---|---|
| Outline and void | `#0B0A1F` `#07060F` |
| Indigo housing | `#15133A` `#232055` `#2F2B6B` `#3A4C8F` |
| Steel highlight | `#9A96BE` `#D6D3EA` |
| Cream shell | `#F4F1E8` `#9C93B5` `#6F5A86` |
| Phosphor (peach) | `#FFB59A` `#B5715F` `#7A4A48` |
| Brass | `#E8C77A` `#B8863B` `#7A5524` `#4A3018` |
| Glass and frost | `#9FE8FF` `#5C8FBF` |
| Accents | FLUSH red `#C2183A` (static, never flashing), enamel pink `#FF9EC7` (pill and sticker accents only), white tint base `#FFFFFF` (for code-tinted light) |
| Glove only | hero mint `#7CF5D0` `#3FC9A4` `#D9FFF3` |

Class colours stay code tints, as in the existing doc: neutral pressure `#9FE8FF`, BSL-1 `#F4F1E8`, BSL-2 `#3EC1FF`, BSL-3 `#B05CFF`, BSL-4 `#FF9F1A`.

### 10.3 What every brief must give Gemini
1. A purpose line.
2. Mood words.
3. Reference callouts, each saying what to *take* from it.
4. The shape spec.
5. Exact sizes.
6. The palette.
7. A frame list.
8. A do list and a don't list.
9. The acceptance tests from §10.1.
10. The emotion: one line on what the player should feel [art §5].

**Mood words for all of DOSE:**
- cassette-futurist, used-future, mid-century pharmacy mascot;
- brushed brass, enamel and cream;
- deep-sea pressure;
- cheerful but wrong;
- lovingly maintained, slowly failing.

**References:**

| Take this… | …from |
|---|---|
| rounded pictogram keys, industrial panel seams | Nostromo's Semiotic Standard (Ron Cobb) |
| a flat, round, one-colour friendly face | Mr. Yuk |
| brushed-brass flanges, felt carrier caps, the central tube post | Lamson tube stations |
| one object shown clean and then corroded | BioShock 2's vending machines |
| props that tell the history | Portal's Aperture |

**Never:**
- gradients, blur, soft shadows or semi-transparency;
- a three-quarter view;
- lettering beyond the brief's exact words;
- mixed pixel scales;
- anything drawn with Python shapes.

## 11. The briefs (DX-), one asset each, in order [C]
These replace D-01 to D-16. Order: the model sheet, then DOSE, then the machine front, then the handling parts, then decay.

### DX-00: Model sheet (the anchor)
- **What:** one front-view sheet: DOSE's head, neck and arm in neutral pose on its cabinet, the tube entering from above, the counter window, the thumb-zone controls and the glove, all at final pixel size on magenta. Callouts are drawn *outside* the art.
- **Size:** 225 × 400, the whole close-up at 1x.
- **Done when:** Mathew approves it. It becomes the reference image for every other DX brief.
- **Emotion:** "a pharmacy that's been waiting for you."

### DX-01: DOSE head and face screen
- **What:**
  - the capsule head (cream shell, grille, the head mirror on its stalk, the band-aid);
  - plus **10 face swaps** inside a fixed 48 × 24 screen rectangle (§5);
  - plus 2 talk frames for the grille glow.
- **Files:**
  - `assets/dose/head.png`, 72 × 56 px, anchored at the neck socket;
  - `assets/dose/faces.png`, 10 frames of 48 × 24;
  - `assets/dose/grille.png`, 2 frames.
- **Face rules:**
  - eyes are 6 × 6 px glyphs in peach phosphor;
  - brows are 1 px;
  - no mouth;
  - every face reads at 1x.
- **Head poses** (drawn frames, never rotated in code), each with 2–3 in-between frames:
  - tilt left and right (about 6°);
  - lean in (forward, slightly bigger in perspective, eyes wide);
  - recoil (1-frame squash back, then settle);
  - slump (drops and tips, the mirror stalk sags);
  - the head mirror stalk follows through on every move and settles over 2 frames.
- **Animations:** blink (2 frames, 80 ms closed), talk (grille glow, 2 frames), power-on (screen collapses from a dot to full over 4 frames) and power-off (the reverse).

### DX-02: Neck and arm
- **What:**
  - the accordion neck in 3 lengths: rest, lean-in and recoil, with 2 in-betweens each way;
  - the jointed arm with pill tongs, drawn as **animations, not poses for code to bend**:
    - `rest` idle (4 frames, a slow servo bob);
    - `reach` from rest to hold-item (6 frames, anticipation then a smooth reach, the tongs opening on the way);
    - `hold` (2 frames, a tiny hover while presenting a 24 px item);
    - `tap` on the glass (4 frames, looped twice: *tik tik*);
    - `point` at FLUSH (4 frames);
    - `wave` goodbye (6 frames, follow-through on the tongs);
    - `alarm` tuck (3 frames, fast in, a shudder).
- **Files:** `assets/dose/neck.png` and `assets/dose/arm_<anim>.png`, one sheet per animation, anchored at the shoulder joint.
- The prototype's arm is a two-bone placeholder that code bends. The real arm replaces it with these drawn frames, so it never looks like rotating sticks.

### DX-03: Machine front
- **What:**
  - the cabinet face, the bulkhead it's set into (bleeding off every edge), the counter window glass with 3 cradles, the enamel sign, the pictogram keys, Dr. Vey's framed portrait (with DOSE's gold star), the label rail and slot, and the delivery bell;
  - the glass areas are left as a flat key colour so code can draw the reflection and the containers there.
- **File:** `assets/dose/front.png`, 225 × 400.

### DX-04: Tube network
- **What:**
  - brass pipes from the ceiling to the bell, with flanged joints and **two glass inspection sections** (drawn so code can slide carrier sprites behind the glass);
  - a needle pressure gauge with a separate needle sprite;
  - a vent with a 4-frame puff.
- **Files:** `assets/dose/tubes.png`, `assets/dose/gauge.png`, `assets/dose/vent_puff.png`.

### DX-05: Transit carrier
- **What:** the Lamson carrier (§7).
- **Frames:**
  - idle;
  - squash (2);
  - rattle (3);
  - cracking (3), with seams as transparent gaps so code light shows through;
  - burst (6).
- **File:** `assets/dose/carrier.png`, 40 × 56. It's the old D-01, with the new look.

### DX-06: The four containers (one generation)
- **What:** the BSL-1 pouch, BSL-2 canister, BSL-3 cryo dewar and BSL-4 vault (§7), side by side in one sheet.
- **Then, one sheet per class**, each with:
  - closed (1);
  - landing squash (2);
  - opening (4–6, following the class's motion in §7);
  - open with the item slot (1).
- **Files:** `assets/dose/bsl1.png` to `bsl4.png`, each about 48 × 56 (the vault 64 × 64).
- **Rules:**
  - each container has a lit element drawn white, so code can tint it;
  - the trefoil and numeral are always readable at 1x.

### DX-07: Vault extras
- **What:** Vey's keycard (with a peeling photo and a coffee ring), 4 dog-bolts, the handwheel (4 rotation frames) and the hazard lamp.

### DX-08: Thumb-zone controls
- **What:**
  - the **release handle** in its slot, with 5 positions from up to locked;
  - the **FLUSH box**: cover closed, mid and open; T-handle at rest and yanked (the cord stretches); the box face reads FLUSH and REFILLS;
  - **refill lamps** on and off.
- **Emotion:** "I want to pull that."

### DX-09: The glove
- **What:** the suit's mint glove from the hero sheet (hero model sheet as reference), front view, in 3 poses: rest at the bottom edge, reach (pointing finger), and grip (closed around a 24 px item).
- **File:** `assets/dose/glove.png`, 48 × 64.

### DX-10: Prescription label
- **What:**
  - a blank label strip printed out of the rail, with perforated edges, a BSL stamp box and a curl;
  - plus a **Vey sticky note** and a **DOSE sticker** blank.
- **Text:** code draws all the text.

### DX-11: The arena niche
- **What:** DOSE's alcove in the bottom wall at fight scale, in the world art plan's wall style (A-06), lit and unlit, with the tiny pill head asleep behind glass. It follows the fight-floor value band rules.

### DX-12: FX sheet
- **What:**
  - the puff (4 frames);
  - the frost roll (6);
  - pouch foil bits;
  - canister cap spin (4);
  - the dust fall;
  - glass tink sparkle.
- **Colour:** everything is drawn white or neutral and tinted in code.

### DX-13: Decay overlays
- **What:** overlays for depths 3–4 and 5–6, on the head, the front and the tubes:
  - grime at the seams;
  - a water line;
  - rust bloom on the brass;
  - a missing pictogram key;
  - the band-aid peeling (2 states);
  - a cracked glass segment.

  This is the BioShock 2 rule: the same object, corroded.

## 12. Code plan (Claude, after approval)
**C1: S0 rebuilt as the machine**, still placeholders.
- The new layout (§3).
- The release handle, FLUSH with its cover and refills, inspect-and-swipe, the toys.
- DOSE with neck tilt, arm poses and face swaps.
- The glove.
- Carriers visible in the glass tube sections.
- Placeholders are simple shapes, each with a named art hook (`dose/head`, `dose/faces`, …) and a `drawSprite` fallback.
- Built 2026-11-07 (`dispensary.html`). When DX-01 and DX-02 land, the code swaps the placeholder neck bend, head rotation and two-bone arm for the drawn frames (§10.0 rule 3).

**C2: DOSE's brain.**
- The trigger table (§6), the cooldowns, line memory and the small storage counters.
- The decay arc's `health` dial driving the screen effects.

**C3: DOSE's voice.**
- The formant syllable synth, the sonic logo, the brass-ping DNA and the decay chain.
- Replaces the S0 blip.

**C4: The transition.**
- The arena niche, the push-in and pull-back.
- The arena reflection in the glass.
- Wiring the first pick in `main.js` behind `?dispensary`.

**C5: Art drop-in**, brief by brief, as Gemini delivers.

Tests: the existing `tests/dispense.test.js`, plus tests for the trigger table, cooldowns, no-repeat and decay bands.

## 13. Open for Mathew
1. **The handle.** Should the hold become a pull-down-and-hold on a handle (§4.1)? We'd compare both in the prototype.
2. **Decision A** (§10.1): allow grid-snap cleanup of Gemini's output, or keep the final-size-only rule?
3. **Name and backstory.** Keep "Dispensary On-Station Emergency", DOSE's denial, and the empty-station reveal?
4. **The head-mirror and band-aid details:** are they DOSE, or too much?
