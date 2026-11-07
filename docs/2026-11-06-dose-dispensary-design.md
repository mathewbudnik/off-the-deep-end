# The DOSE Dispensary: item picks as an unboxing (design, provisional)

Status: direction chosen by Mathew on 2026-11-06, revised the same day from the [loot-reveal research](research/2026-11-06-loot-reveal-research.md). It replaces the Splice Bench draft (2026-11-05).

> **2026-11-07:** §3 (the screen), §8 (voices) and §12 (art briefs) are replaced by the [DOSE bible](2026-11-07-dose-bible.md). The rest still stands.

- **Numbers are provisional.** Every timing and size here is a starting value until a phone playtest settles it. No source gave frame timings for a commercial reveal, so the millisecond figures are proposals.
- **Who builds what.** Claude builds the mechanics, placeholders, synth sounds and wiring. Gemini makes the sprites, one brief at a time (the D- briefs in §12).
- **Who decides.** Mathew decides by playtest.

## Why
Mathew on the current pick screen (2026-11-05): it looks cheesy, like Archero, and it's boring and repetitive. On 2026-11-06 he set the target: opening a pick should feel like a Rainbow Six Siege **Alpha Pack**. You don't know what you've got, a glow tells you just before the reveal ("oh, a purple"), and the open itself is satisfying.

**Lessons from the research:**
- **Wait for information, not for animation.** Pressure, cracks and silence are worth their milliseconds only while the outcome is still unknown.
- **The rarity tell comes late.** Overwatch's team first showed colored rarity lights early and "quickly learned that this was too early, and it killed your anticipation". They kept the glow from the cracks and moved the rarity tell later (Kotaku, 2017). Hearthstone also shows rarity only as a glow just before the flip.
- **A tell is a promise.** It may promise less than the result, never more. Apex treats a beam that shows a higher rarity than the pack holds as a bug.
- **Escalation adds beats instead of making the same beat louder.** The lowest tier is near-instant (FUT gives low tiers no animation), and only top tiers get extra beats (Genshin's Capturing Radiance, Apex's blast-off).
- **Fatigue comes from repeated low-value animations, not from cinematics.** Pokémon TCG Pocket narrowed its special animation to ◆◆◆◆ and up after complaints. Vampire Survivors scripts its first chests and unlocks skips by how many you've seen.
- **Sound carries the reveal.** Both developer sources found (Blizzard, Creatures) put sound at the centre.
- **No shipped game uses a hold gesture.** That makes it distinctive, but its comfortable length is unknown, so it needs a playtest.

## Mathew's decisions
| Date | Decision |
|---|---|
| 2026-11-05 | The first couple of picks are slow and cinematic, picks get faster the deeper you go, and pods are fast, quick decisions. |
| 2026-11-06 | **DOSE**, the station's dispensary AI, delivers the items. It's a cheerful drug-ad pharmacist voice that speaks in puns. **Dr. Vey's** handwritten notes are the counterpoint. |
| 2026-11-06 | Delivery is by **pneumatic tube**: *thunk, thunk, thunk*. |
| 2026-11-06 | **Rarity is the containment class, BSL-1 to BSL-4.** Mythic is a quarantine vault that DOSE can't open; Vey's override opens it. |
| 2026-11-06 | The **item icons stay as they are**; they sit inside the containers. |
| 2026-11-06 | **Hold to open on the early floors only**; tap after that. |
| 2026-11-06 | **Fake-out upgrades:** they only ever go up, and they're relatively rare. Mathew described them "like FIFA", but the research found no verified FIFA upgrade mechanic (FUT's clues only narrow things down), so this is **Daily Lab's own idea**. |
| 2026-11-06 | **No bad-luck consolation line.** DOSE's lines must be witty puns, never filler (§8). |

Rejected along the way: prescription bottles (too basic), syringes (there are already many syringe icons), core samples, symbiotes, grotesque ideas, gacha, claw machines, fortune-tellers, jello and snow globes.

## 1. What it replaces
`showReel` (`src/ui/lab.js`) draws every pick today. The Dispensary replaces all four of its uses, with the same inputs and the same `onPick(id)` callback:

| Today | Called from | Becomes |
|---|---|---|
| Starter draft (`showLab`) | `main.js:215` | Dispensary, `cinematic`, hold |
| Floor-clear reel (rerolls) | `main.js:218` | Dispensary, pace by depth (§4) |
| Supply pod and event pick | `main.js:220` | The pod drop (§6) |
| Endless reward | `main.js:222` | Dispensary, `fast` |

**What doesn't change:**
- the offers in `src/offers.js`: seeding, synergy lean, counter guarantee and reel rarity;
- rerolls (`REROLLS`, in the reel's rarity);
- auto-pick after `AUTO_MS` on everything except the starter;
- the item rules, the "no hints on cards" rule, and determinism.

The Dispensary is presentation only. The sim never sees it, and nothing it shows changes what is offered.

## 2. The rarity fact that shapes the reveal
In the code today, **every card in a floor reel has the same rarity**: `day.reelTiers[n-1]`, one rarity per reel, League Arena style. The briefing shows all five reel rarities up front as pips (`src/ui/briefing.js:105`). That decides two things:

- **On a reel, the three containers are always the same class.** The Dispensary opens a reel as **one delivery**: three thunks, one unseal, and the three carriers burst in a 60–80 ms cascade. That's one big reveal rather than three identical small ones.
- **The briefing pips spoil the reel reveal.** If the player already saw "reel 3: prismatic", the purple crack is no surprise. Decision 1 in §14 proposes showing the pips as sealed carriers that fill in once each reel is opened.

Pods and the endless reward draw each card's rarity separately, so their items can show different colors after the burst.

The starter draft (`DRAFT_BRANCHES` in `src/daily.js`) may be all commons, which makes the first-ever open three BSL-1 pouches. That's acceptable: the slow first open teaches the ritual, and the first colored crack on a later floor lands harder because of it.

## 3. The screen
Portrait, on the existing 225 × 400 art canvas, from top to bottom:

1. **DOSE** (top). A wall-mounted CRT face in a steel housing, with a few expressions (D-09). Its line appears in a speech strip under the screen, typed out at speaking speed.
2. **The tube** (top right, running down the wall). A brass pneumatic tube ending in a delivery port with a flap, above the counter.
3. **The pressure gauge** (beside the port). It fills while you hold, and only appears on hold paces.
4. **The counter** (lower half). A steel dispensary counter with three landing cradles.
5. **The tags.** After the reveal, a containment tag slides out under each container. Code draws the text over a blank tag sprite:
   - **name** and **class stamp** (`BSL-2`). The stamp is always shown, so rarity never relies on color alone;
   - **effect line**: the current `cardLine`;
   - **DOSE's sticker**: one pun, 8 words or fewer;
   - **Vey's note**: lowercase handwriting, 6 words or fewer.

   Tapping a tag expands it to the full level lines, and the long-press tooltip goes away.
6. **The return intake** (bottom right). A suction flap that takes back the two items you didn't choose.
7. **The returns lever** on the counter edge, for rerolls, with the count left stencilled beside it.

The fight is dark behind it all. The counter sits in DOSE's screen-glow and a single work light.

## 4. The opening, beat by beat
**The rule:** the build tells you *something is coming*. The color arrives only on the last crack, and the weight arrives only after the burst.

| Beat | What happens |
|---|---|
| **1. Dispatch** | DOSE says its line, and the tube rattles from the top down. |
| **2. Arrival** | *Thunk, thunk, thunk.* Three sealed carriers drop out of the port and land in the cradles with a small squash. **Every thunk is identical whatever the class**, with ±30 cents random detune so they don't sound mechanical. A pod drops one carrier. |
| **3. Build** | **Hold paces:** press and hold anywhere on the counter. The gauge needle climbs, the carriers rattle harder in sync, and the seams leak **neutral pressure light** in DOSE's pale cyan, which gets brighter and gains bands as pressure rises. The seams crack at 33% and 66%, each with a 2–3 frame freeze, a 1 px shake and a pitch step in the riser. Let go and the pressure decays slowly rather than resetting, so the hold never becomes a chore. **Tap paces:** one tap runs the build on its own at speed. |
| **4. The tell** | **The final crack shows the class color.** It happens at 100%, 100–250 ms before the burst: white, blue, purple or orange light breaks through the seams. This is the "oh, a purple" moment. |
| **5. Silence** | All audio ducks to near-silence for up to 200 ms. |
| **6. Burst** | A freeze frame, then the carriers split into shards while a light ring expands, the screen shakes and a big hit plays. Every value scales with class and is capped (timing table below). |
| **7. Container lands** | The BSL container drops into the cradle, and **this is where rarity has weight**, since the class is now public: the pouch flops, the canister clanks, the cylinder hisses and thuds, the vault slams. Sound, shake and haptics scale by class here. |
| **8. Container opens** | Each class plays its own flourish: the pouch tears, the canister twists and pops, the cryo cylinder vents frost and its glass slides up. The BSL-4 vault runs its own sequence (§5). |
| **9. Reveal** | Each item icon rises on a column of class light, the tags slide out, and the class sting plays (§9). |
| **10. Choose** | Tap a tag or item to select it, then tap again to take it. It flies to the diver (`flashHero`), and the other two are sucked into the return intake. |

**Paces:** one pure function, `dispensePace({ kind, depth })`, returns the pace, and every timing reads from it.

| Moment | Pace | Input |
|---|---|---|
| Starter, reel after depth 1 | `cinematic` | Hold |
| Reel after depth 2 | `brisk` | Hold (shorter) |
| Reels after depths 3–4 | `standard` | Tap |
| Reel after depth 5, endless reward | `fast` | Tap |
| Pods and events | `pod` | Tap |

**Timing per beat, in ms** (from the research, to be tuned in the prototype). `brisk` uses the `cinematic` column with the hold shortened to 800 ms and the build reduced to two cracks.

| Beat | `cinematic` | `standard` | `fast` | `pod` |
|---|---|---|---|---|
| Tube rattle | 400 | 250 | 120 | 120 |
| Thunks ×3 (×1 for a pod) | at 0 / 180 / 360, 120 squash each, about 500 | 0 / 120 / 240, about 360 | one merged thunk, 150 | one, 120 |
| Idle: DOSE line, prompt | prompt after 300, then waits for the hold | prompt after 150 | prompt at once | tap opens |
| Build | hold 1,200–1,500 to full; cracks at 33 / 66% (33–50 freeze, 1 px shake for 100) | auto 600, 1 crack | auto 250 | none |
| Final crack, class color | 250 | 150 | 100 | 0 (color on burst) |
| Silence | 200 | 120 | 0–60 | 0 |
| Burst | freeze 100 (BSL-3 160, the cap); shake 250 at 2–4 art px; ring 4→48 px over 400, quad-out; shards 400–800 | freeze 66, shake 200 | freeze 33, shake 120 | freeze 33, shake 100 |
| Container lands | 250 | 180 | 120 | 100 |
| Opens: BSL-1 / 2 / 3 | 300 / 550 / 900 | 150 / 300 / 600 | 100 / 200 / 400 | 100 / 150 / 300 |
| Item rise and sting | 600 | 400 | 250 | 200 |
| Settle to choose | 200 | 150 | 100 | 80 |
| **Total, BSL-1, not counting the hold wait** | **about 4,000** | **about 2,300** | **about 1,200** | **about 750** |
| Fake-out add-on (§7) | +250 stutter, +600 new container | +250, +400 | +200, +300 | never on pods |

**Juice rules:**
- **Shake** is in whole art pixels only: 1 px for rattles, 2–4 px at most for the burst. It scales with trauma² (Eiserloh), and the axis follows the event.
- **Freezes** happen only on state changes (cracks, burst), never on rattle ticks. Celeste removed freezes on frequent pickups because players read them as stutter.
- **Shards** are 1–3 px and land on whole pixels. They shrink in size steps rather than fading, with a 1–2 frame smear on the burst.
- **Light** uses 2–3 hard stepped bands, with checker dither on the outer band only and no gradients.
- **Flashes** stay on the carrier, never the whole screen, with at most 3 per second (cracks and burst share one budget).

**Auto-pick:** the middle item's tag pulses, and the item is taken at `AUTO_MS`, as it is now. The starter never auto-picks, and auto-pick never fires before the reveal finishes.

## 5. BSL-4: the quarantine vault
When the final crack shows orange, the vault sequence runs. It has fixed timing at every pace, about 4.5 s, added after the burst:

| Step | ms |
|---|---|
| The work light dims. Small red warning lamps pulse on the vault (no full-screen red: saturated red flashing breaks the photosensitivity guidelines). DOSE's face goes *alarmed*, it says its Class IV line, then falls silent. | 300 |
| Vey's keycard slides into the reader | 600 |
| Reader beep | 200 |
| Four bolts release at 120 ms intervals; the last one is lower and louder | about 500 |
| A pneumatic sigh | 300 |
| The door swings open | 800 |
| Silence | 250 |
| Light spills out in hard orange bands | 400 |
| The item rises with the A-major sting | 1,200 |

Her sealing note is taped to the vault door; there's one per day, from a fixed set that tells her story over many runs.

**When it can happen:**
- A reel can be mythic at most once a day (`reelTiers`), so it stays a peak moment. That's the peak-end rule: the run is remembered by its peak and its end.
- The vault **never speeds up and can't be hurried**.
- Reduced motion replaces it with a static version (§11).

## 6. Pods: the pod drop
Pods are quick decisions in the middle of a floor:
- A short section of **wall pipe bursts** at the screen edge (D-15), and one carrier shoots out and skids to a stop over the paused fight.
- **Tap it once** and it bursts. The color appears on the burst itself, and three items fan out, each lit in its own rarity.
- Tap an item to take it, in about 0.75 s total.
- DOSE says nothing on pods, and there are no fake-outs.

The optional rule change from the Splice Bench draft carries over: pods could slow the fight to about 10% speed instead of freezing it. That's slice P4, and only if `tests/balance.test.js` still holds.

## 7. Fake-out upgrades
Sometimes the final crack shows **one class too low**, the lower container lands, and then it **upgrades**:

1. The final crack shows the lower color, and the lower container lands.
2. It stutters: the light flickers, the container jolts and a glitch sound plays (about 250 ms).
3. The container cracks apart, and the true container lands in the true color, with a spark burst and the upgrade sting.

BSL-3 to BSL-4 is the big one: purple, a stutter, then the vault sequence.

**Rules:**
- **It only ever goes up.** A tell may understate the result, never overstate it, and a better item is never shown and then taken back.
- **Where:** reels and rewards whose true class is BSL-2 or higher. Never the starter, never pods, never a true common.
- **How often:** about 1 in 6 eligible openings.
- **Seeded:** decided **before the animation starts**, by `rngFor(day.seedKey, "fake|" + kind + "|" + context)`. That keeps it deterministic, and it never touches the offer streams.
- **Hurrying never removes it:** a hurried opening still plays a 300 ms upgrade stutter, so the information survives.
- **Disclosed:** Help says that openings can upgrade, never downgrade, and that hurrying never changes the result.

**Why it's ethical:** there's no money and no cash-out, so loot-box rules don't apply. The PEGI and ESRB random-item labels cover paid random items, and Belgium's 2018 ruling covered paid boxes. The rules above avoid near-miss manipulation, which is the real risk the research found (Clark 2009).

`revealPlan({ tier, kind, rng })` returns `{ startTier, upgrade }`. It's pure and tested:
- a fake-out never starts on or above the true class;
- it never applies to commons, pods or the starter;
- it lands at the expected rate over 10,000 seeds.

## 8. DOSE and Vey: the voices
**Rules:**
- The effect line on the tag is always the main text. Voice lines are flavor and never carry rules.
- **DOSE:** one line per moment, 8 words or fewer, in an upbeat drug-ad or pharmacy voice. **Every line needs a pun, a twist or a turn.** A line that only describes what's happening ("Ooh, the good stuff!") gets cut.
- **Vey:** lowercase, 6 words or fewer, dry and honest, sometimes sad. She's the only one who tells you the truth.
- **When DOSE speaks:** on at most two beats per screen (dispatch and the reveal). It says nothing on pods, and at `fast` pace it stays quiet except for Class IV.
- **Variety:** lines rotate from small seeded pools, never repeating twice in a row.

**Draft lines, for direction only** (a full copy pass will rewrite the 45 item lines and these pools together):

| Moment | DOSE |
|---|---|
| Dispatch | "Your order's in the tube. Literally." · "Fresh from the pipeline." · "Pressure-sealed, pressure-delivered, pressure-free." |
| BSL-1 | "Over the counter, under the radar." |
| BSL-2 | "Handle with care. Or gloves." |
| BSL-3 | "Cold storage. Hot property." |
| BSL-4 | "Clearance denied. Vey, you sly thing." · "Override accepted. Liability transferred." |
| Fake-out upgrade | "Hold on. That's not on the manifest." |
| Returns (reroll) | "Return to sender. Sender is me." |
| Auto-pick | "I'll choose for you. I always do." |
| Taken | "Take as directed. Directions unclear." |
| Endless | "Still here? Loyalty points doubled." |

Vey's vault notes: *sealed this one myself.* · *tom didn't make it.* · *don't. (i did.)* · *if you're reading this, run.*

**Item tag examples** (DOSE sticker / Vey note):
- **Glass Cannon Heart:** "Feel amazing! Briefly!" / *DO NOT get hit.*
- **Rage Juice:** "Contains 0% calm." / *drank the control sample. sorry tom.*

The house catchphrase "Side effects: probable." runs as small print on every sticker.

## 9. Sound
**How it's built:**
- Everything starts as **WebAudio synthesis in `src/audio.js`**, so the prototype has sound on day one.
- Any sound can later be replaced with a sample (`audio/sfx-<name>.m4a`, loaded like `STINGS`), with everything decoded up front, never during a reveal.
- **Phone speakers barely reproduce anything below 100 Hz**, so every low sound needs an upper harmonic or its weight disappears.

The recipes are starting points to tune by ear:

| Name | Moment | Recipe |
|---|---|---|
| `tube_rattle` | Dispatch | Noise → bandpass 1.8–3 kHz, Q 4. Gain gated by an 18–30 Hz random LFO for 300–600 ms, plus a few 20 ms triangle ticks at 1.2–2.4 kHz. Panned left to right as it travels. |
| `carrier_thunk` | Each carrier lands, **the same for every class** | Sine 120→45 Hz on an exponential ramp over 0.1 s (2 ms attack, 0.2 s decay), a 12 ms noise transient through a 1.5 kHz lowpass, an octave-up harmonic, and ±30 cents detune. |
| `pressure_hiss` | Hold | Looping noise through a bandpass (Q about 1) sweeping 600 Hz→5 kHz across the build, gain 0.05→0.4, with a 6–9 Hz tremolo for strain. |
| `riser` | Hold | A Shepard riser: 4–6 sines an octave apart with bell-curve gains, one octave every 2–4 s, so a hold of any length never peaks. It cuts to the silence beat with `cancelAndHoldAtTime`. |
| `seam_crack` | 33 / 66% cracks | 3–6 noise bursts through a 2.5–4 kHz highpass, 6–20 ms each, plus a 5 ms 3 kHz click. The highpass rises with each crack. |
| `final_crack` | The tell | `seam_crack`, plus a short tone on the class's sting root. |
| `burst` | Burst | 15 ms full-band noise; sine 90→30 Hz over 0.3 s through a soft-clip WaveShaper; a noise tail with a lowpass sweeping 8 kHz→250 Hz over 0.6 s; 5–10 debris ticks; a light bitcrush. |
| `land_bsl1` … `land_bsl4` | Container lands, scaled by class | Pouch flop · canister clank · cylinder hiss and thud · vault slam with sub hit and harmonic. |
| `open_bsl1` | Pouch tears | Grainy noise → bandpass 2.5–5 kHz, retriggering 5–15 ms envelopes every 8–25 ms for 300 ms. |
| `open_bsl2` | Canister pops | Two ratchet clicks 60 ms apart, then a sine 350→900 Hz up-blip over 40 ms and a noise puff. |
| `open_bsl3` | Cryo vents | Noise with the highpass falling 3 kHz→1.2 kHz and a lowpass at 9 kHz, 0.4 s sustain and 0.8 s decay, with a 60 Hz swell at −12 dB. |
| `vault_bolt` ×4, `vault_sigh` | Vault | Bolts of inharmonic partials (1 : 2.76 : 5.4 on 220–330 Hz) with small thunks, the last one lower; then a pneumatic sigh. |
| `keycard` | Vey's override | A swipe, two beeps and a latch. |
| `sting_bsl1` … `sting_bsl4` | Reveal | All in A minor, with 50–70 ms between notes. BSL-1: an A4 pluck, "close, not assertive". BSL-2: a rising A–E fifth. BSL-3: an A–C–E–A arpeggio with a pad tail. BSL-4: the same arpeggio **resolving to A major (C#)**, with a sub boom and a long tail. The existing `pick` sting can be the BSL-1 or BSL-2 sting. |
| `upgrade` | Fake-out | The lower sting, about 250 ms of near-silence with a glitch stutter, then a pitch jump of the same figure into the higher sting. |
| `select_tick`, `take_whoosh`, `return_suck`, `lever` | Choosing and rerolls | A soft tick; a whoosh toward the diver; a suction *thwup* twice; a lever clank, then `tube_rattle`. |
| `dose_blip` | DOSE talks | Short CRT chirps, one per word (no voice acting). |

**Mix and sync:**
- The music ducks 6–10 dB under the hold, to about −30 dB for the silence beat, and comes back over 1–2 s (`setTargetAtTime`).
- The SFX bus runs through a compressor (−18 dB, 4:1).
- **The whole timeline is scheduled up front on the audio clock**, from `t0 = ctx.currentTime + 0.05`. Animation reads `ctx.currentTime − t0 − (outputLatency || baseLatency)`, so dropped frames never pull sound and picture apart. The hold is the exception: its sounds start live on touch and stop live on release.
- **iOS:**
  - the AudioContext has to be resumed inside the first tap, and resumed again after the tab is hidden;
  - the mute switch silences Web Audio unless `navigator.audioSession.type = 'playback'` is set, which needs feature detection.

## 10. Haptics
Haptics are strictly an **extra**. Most iPhone players will get none, so sound and visuals must carry everything on their own.

- **Android and Chromium:** `navigator.vibrate`, with every pulse 30 ms or less and under about 200 ms per event. The API can't vary strength, so intensity comes from the number and spacing of pulses.

  | Event | Pattern (ms) |
  |---|---|
  | Thunk (every class) | `[12]` |
  | Hold ticks | 8–10 ms pulses, with gaps shrinking from 300 to 80 |
  | Crack, final crack | `[10]` |
  | Silence beat | nothing |
  | Burst | `[35, 30, 20]` |
  | Container lands | BSL-1 none · BSL-2 `[15]` · BSL-3 `[15, 60, 15]` · BSL-4 bolts `[20, 50, 20, 50, 40]` |
  | Fake-out | `[10, 80, 10, 80, 30]` |

- **Firing:** each pattern fires from the animation loop as the audio clock passes its timestamp, 10–20 ms early.
- **iOS:** Safari has never supported `navigator.vibrate`. A hidden `<input type="checkbox" switch>` fires the system haptic tick in Safari 17.4+, but it's a hack that could break. **It's unverified whether it fires outside a tap**, so it needs a test on a device first. If it only works inside a gesture, use it only on the hold's touchstart and the opening tap.
- **Controls:** one `buzz(pattern)` helper, which does nothing when unsupported, under reduced motion, or when the player turns haptics off.

## 11. Reduced motion and accessibility
**Reduced motion** follows `prefers-reduced-motion` by default, plus an in-game toggle:
- No camera shake.
- Freeze frames stay, because nothing moves during them.
- Each flash becomes a single color step.
- Shards are replaced by light bands stepping in.
- Thunks lose their squash but keep their sound.
- Hold and tap stay the same, so input feels unchanged.
- The **BSL-4 vault becomes a static vault card**. The keycard and bolts are carried by sound and two or three band steps, under 2 s, with the label and sting intact.

**In every mode:**
- No more than 3 flashes per second (cracks and burst share one budget).
- Red pulses stay small.
- Every container shows its `BSL-n` stamp, and the four silhouettes differ, so color is never the only signal.

## 12. Gemini art briefs (D-)
**Rules for every brief:** the world art plan's "How to build every art brief" applies:
- one asset per brief;
- the image model works on flat magenta `#FF00FF`, never shapes drawn in Python;
- hard pixel edges, a limited palette, and a 1 px `#0B0A1F` outline;
- a showcase PNG in `assets/ui_review/` at 1x and 4x;
- `tools/verify_art_guardrails.py` and `tools/verify_build.mjs` pass;
- one commit per asset, naming the brief ID.

**Color and size rules:**
- Sizes are art pixels on the **225 × 400 canvas**, scaled up by whole numbers.
- **Light and glow are drawn white or neutral, then tinted in code**. That way one sprite serves the neutral pressure light and all four classes, and a fake-out can recolor live.
- Loot colors appear in art only on the matching container's own lights. The class colors follow the WoW/Hearthstone scale players already read: BSL-1 white or grey `#F4F1E8`, BSL-2 blue `#3EC1FF`, BSL-3 purple `#B05CFF`, BSL-4 orange `#FF9F1A`.
- The world palette is `#0B0A1F`, `#15133A`, `#232055`, `#2F2B6B` and `#3A4C8F`, plus brass `#B8863B` / `#7A5524` for the tube and fittings.

Order: carrier and containers first, then DOSE, the tube and the counter, then the vault, then the pod drop and decay.

### D-01: Transit carrier
- **What:** the sealed pneumatic carrier. A steel capsule with brass end caps, a latch band and **visible seam lines**. Every carrier looks the same whatever the class.
- **Frames:**
  - idle (1);
  - landing squash (2);
  - rattle (3, small offsets, looped by code);
  - cracking (3: seams wider each frame, with cracks drawn **as transparent gaps** so code can paint light through them);
  - burst (6: the shell splits into 4–5 shards flying outward, then shards only).
- **File:** `assets/dispensary/carrier.png`, **40 × 56 px** per frame, anchor bottom centre.
- **Emotion:** it's sealed for a reason, and you want it open.

### D-02: Light leak
- **What:** hard-edged rays bursting from seams, in white only, with 3 stepped brightness bands and no gradients. It grows over 4 frames; frame 4 is a full sunburst behind the container.
- **File:** `assets/dispensary/leak.png`, **80 × 96 px**, 4 frames, centred on the carrier.
- **Emotion:** "oh, what is THAT."

### D-03: BSL-1 pouch (common)
- **What:** a clear zip pouch with a printed hazard tag and a crumpled corner. An empty icon window (28 × 28 in the middle) where code draws the item.
- **Frames:** landing flop (2), closed (1), tearing (4, a rip across the top), open (1).
- **File:** `assets/dispensary/bsl1.png`, **40 × 56 px**.
- **Emotion:** routine. Somebody's lunch bag of science.

### D-04: BSL-2 canister (rare)
- **What:** a riveted steel canister with a round porthole (the icon window), a twist-lock lid and one blue status light.
- **Frames:** landing (2), closed (1), twist (3), lid pop (2), open (1). Same size as D-03.
- **Emotion:** this was worth locking up.

### D-05: BSL-3 cryo cylinder (prismatic)
- **What:** a thick glass cylinder in steel rings, frosted, with a pressure dial and a violet strobe light.
- **Frames:** landing (2), closed with frost curling (4, looped), vent (4, frost blasting out), glass slides up (2), open (1). Same size.
- **Emotion:** they froze it because it moved.

### D-06: BSL-4 quarantine vault (mythic)
- **What:** a heavy vault box, larger than the others. Hazard tape, four bolt locks, a keycard reader, two small red warning lamps and a door with a small reinforced window.
- **Frames:**
  - landing slam (2);
  - closed, lamps pulsing (4);
  - each bolt releasing (4 × 2);
  - door swinging open (3);
  - open, with a light gush (1).
- **File:** `assets/dispensary/bsl4.png`, **56 × 64 px**.
- **Emotion:** this should not be in a vending system.

### D-07: The pneumatic tube and port
- **What:** a brass tube running down the wall from off-screen with clamps, ending in a delivery port above the counter. The port has a spring flap.
- **Frames:**
  - tube idle (1);
  - tube rattle (3);
  - flap closed, opening and open (3);
  - suction intake for returns, with the flap pulled inward (3).
- **Files:** `assets/dispensary/tube.png` **32 × 200 px**; `assets/dispensary/port.png` **48 × 40 px**, 6 frames.
- **Emotion:** the station still runs on pressure and pipes.

### D-08: The counter
- **What:** a steel dispensary counter seen slightly from above. Three landing cradles (centres at x = 45, 112, 180), a stencilled "DISPENSARY" plate (art text, legible at 2x) and a lever slot on the right edge.
- **Frames:** three decay states: clean (depths 1–2), worn and stained (3–4), and flooded, with water around the cradles (5 and endless).
- **File:** `assets/dispensary/counter.png`, **225 × 100 px**.

### D-09: DOSE
- **What:** a wall-mounted CRT monitor in a chunky steel housing. The screen shows a simple, friendly line-art face in pale green phosphor, with wires out the back and a small "DOSE" plate.
- **Frames:**
  - idle (2, blink);
  - talking (2);
  - delighted (1);
  - suspicious, for rerolls (1);
  - alarmed, for Class IV (2);
  - glitch (3, scanline tears, more often deeper down).
- **File:** `assets/dispensary/dose.png`, **64 × 56 px**.
- **Emotion:** relentlessly helpful, and nobody told it the station died.

### D-10: Pressure gauge
- **What:** a round brass gauge with a red zone at the top. The needle is a **separate sprite**, rotated in code.
- **Files:** `assets/dispensary/gauge.png` **32 × 32 px**; `assets/dispensary/needle.png` **4 × 14 px**.

### D-11: Vey's override
- **What:**
  - Vey's keycard: a worn ID card with a photo silhouette, cracked laminate and a coffee ring;
  - the card reader slot, with a red and green light (2 frames);
  - a strip of masking tape with a blank area where code writes her note in a handwriting font.
- **Files:** `assets/dispensary/keycard.png` **24 × 16 px**; `assets/dispensary/reader.png` **16 × 20 px**, 2 frames; `assets/dispensary/tape.png` **60 × 14 px**.
- **Emotion:** she's been gone a long time, and her card still works.

### D-12: The tag set
- **What:** blank pieces for code to write on:
  - the containment tag: a paper tag with a punched hole, a string and a box for the class stamp;
  - DOSE's yellow warning sticker, with a hazard-stripe edge;
  - the class stamp (4 frames, `BSL-1` to `BSL-4` as stamped art text).
- **Files:** `assets/dispensary/tag.png` **70 × 44 px**; `assets/dispensary/sticker.png` **60 × 16 px**; `assets/dispensary/stamp.png` **28 × 12 px**, 4 frames.

### D-13: Warning lamp
- **What:** a small red rotating lamp for the vault and the wall beside it, with a separate short sweep beam (tinted in code). It stays small; the vault never floods the screen red.
- **Frames:** 4, rotating.
- **Files:** `assets/dispensary/lamp.png` **12 × 12 px**; `assets/dispensary/beam.png` **48 × 20 px**.

### D-14: Returns lever
- **What:** a counter-mounted lever with a red and white handle and a stencilled "RETURNS" plate. Code draws the reroll count.
- **Frames:** up (1), pulling (3), down (1).
- **File:** `assets/dispensary/lever.png`, **20 × 36 px**.

### D-15: Pod pipe burst
- **What:** a wall pipe section at the screen edge that bursts. Rivets pop, a jet of steam fires, and the carrier shoots out.
- **Frames:** 5, played once.
- **File:** `assets/dispensary/pipe_burst.png`, **48 × 48 px**.

### D-16: Decay overlays
One brief each:
- drips from the tube (6 frames, looped);
- a crack decal for the CRT (1 frame);
- algae and rust on the counter edge (1 frame per worn and flooded state).

## 13. Skip gating
The pace speeds openings up by depth. Hurrying is the extra speed-up for players who want it, and it's gated on how much the player has seen, the way Vampire Survivors gates its chest skips:

- **The first six openings ever can't be hurried.** New players learn the language: carriers, pressure, the last crack, the burst.
- **After that, a tap hurries**: it jumps to the start of the next beat, not straight to the result. This unlocks per class: BSL-1 and BSL-2 after 6 views, BSL-3 after 10.
- **Never hurried:** the upgrade stutter (it always plays for at least 300 ms) and the BSL-4 vault.
- **Hurrying never changes the result**, and Help says so.
- **Storage:** the view counts live in `localStorage`, with try/catch around every access. If storage fails, the player counts as having seen nothing.
- **Outcomes are never scripted.** Every player gets the same daily seed, so scripting a new player's first rarities (as Vampire Survivors does) would break the shared day. Only presentation is gated.

## 14. Open for Mathew
1. **Briefing pips (§2).** All five reel rarities show on the briefing today, which spoils the reel reveal. Proposed: the pips show as sealed carriers and fill in once you've opened each reel. The alternative is to keep them, so reels have no suspense but pods and fake-outs still do.
2. **The hold's length.** No shipped game uses a hold, so the 1.2–1.5 s figure is a guess. The S0 playtest measures how often people let go early.
3. **Fake-out rate:** about 1 in 6 eligible openings proposed; playtest decides.
4. **iOS haptics:** an hour on an iPhone settles whether the switch hack works outside a tap. If it doesn't, iPhones get haptics only on the hold and the opening tap.
5. **P4, slowing pods instead of freezing them:** yes, no, or decide after the pod drop is played.
6. **Vey's vault notes:** one fixed story told in order across days, or a random pick from a set.

## 15. Code plan (Claude)
- **`src/ui/dispensary.js`:** `showDispensary(root, opts, onPick)`, with `showReel`'s options plus `kind`, `depth` and a tier per offer. It returns the same `{ remove }` handle and builds no DOM at import time, matching `lab.js`.
- **Pure and tested, in their own module:**
  - `dispensePace` (every row of §4);
  - `revealPlan` (§7);
  - `hurryAllowed(tier, views)` (§13);
  - the voice-line picker: seeded, never the same line twice in a row, never over the word limits.
- **One timeline:** the opening is built as a list of timed beats from the pace and plan, and scheduled on the audio clock (§9). Animation, sound and haptics all read from the same timeline, so hurrying means jumping the timeline to the next beat.
- **Placeholders only:** rounded rectangles, rings, lines and canvas light in the terminal palette. Every piece checks `getSheet("dispensary/<name>")` and draws the sprite once it exists, so each Gemini asset drops in with a manifest entry and no code change ([ART-HOOKS](ART-HOOKS.md)). Each placeholder gets its ART-HOOKS row and a card on `/preview.html` in the slice that draws it.
- **The light leak** is a canvas layer painted through the carrier's seam gaps. It's tinted neutral during the build and switches to the class color on the final crack, so a fake-out recolors it live.

## 16. Slices
Every slice keeps the gates green (`node --test`, `node tools/verify_build.mjs`). S0–S3 are presentation only, so the balance bounds are untouched.

| Slice | What | Playtest question |
|---|---|---|
| **S0** | **The prototype:** a dev page, `/dispensary.html`, with placeholders and synth sounds. Controls for class, fake-out on or off, pace, pod mode, reduced motion and haptics, plus a "replay" button. No game wiring. | Does opening feel like an Alpha Pack? Is the hold fun or slow, and how often do people let go early? Does the late color land? |
| **S1** | Wire the floor reels to the Dispensary with `dispensePace`. The starter and endless reward move onto it. Skip gating. | Is the first open cinematic, and is the depth-5 open fast enough? |
| **S2** | The BSL-4 vault and Vey's override; fake-outs in the game; DOSE lines. | Does a mythic feel like an event? Does a fake-out land? |
| **S3** | The pod drop; decay by depth; the briefing pips change, if decision 1 says so. | Is a pod under a second from tap to fight? |
| **P4** | Optional: pods slow the fight instead of freezing it, with a balance pass. | Tense without being unfair? |

Gemini can start D-01 to D-06 alongside S0, because every hook falls back to its placeholder.
