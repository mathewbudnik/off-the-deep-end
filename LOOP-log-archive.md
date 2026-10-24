# Off the Deep End: loop log archive (iterations 1 to 62)

Moved out of LOOP.md on 2026-10-23 to keep the loop document short. The lessons from these iterations already live in LOOP.md's tuning, art and performance rules.

### Iteration 1, 2026-10-22: v3 octopus + research tactics
- Changed: deadpan octopus main character (Gemini, 3 frames + full octopus form) and 4 Gemini enemy sprites incl. the Supervisor elite; 23 serums rebuilt as verbs in 4 sets (Cephalopod, Volatile, Rubber, Static) with 3-of-a-kind transformations; Abyssal rule-breaker slot on floor 3; one side-effect serum per batch; 12 named pair reactions; slot-machine draft reveal (rarest locks last, set progress shown); hitstop; enemy squash/bob; damage numbers; Web Audio synth with mute; floor surge scaled by floor; Supervisor elite with intro card on floor 3; per-floor lab art and abyss light radius; daily batch name, Double Dose jackpot days; tease share card (silhouette until tapped, skipped count) and deadpan subject lines; player ground ring for clarity.
- Tuning: base fire rate .42 -> .32, blob HP 3 -> 2.5, early spawn rates lowered, surge [1.4,1.8,2.2] by floor, post-hit invulnerability 1.3s.
- Verified: syntax, full 3-floor flow with autopilot, Static transformation (LIGHTNING ROD) and STORM DANCE reaction fired, result screen reveal and share text. Not verified: sound by ear, other transformations and reactions, Double Dose day, phone layout.
- Audit (1 to 5): looks fun/unique 3, pick feels like an event 4, energy 3, clarity 3 (fixed the lost-player problem with a ground ring), performance 4 (untested worst case), daily hook 4.
- Next: verify every transformation and reaction with `__pick`; difficulty curve per floor; mutation art still code-drawn and simpler than the sprites.

### Iteration 2, 2026-10-22: every transformation and reaction verified
- Audit: forced every set and pair with `__build` + `__sim(25,true)`. All 4 transformations fired. 3 of 12 reactions never fired: ROT GARDEN, LIVE WIRE, CLONE ARMY.
- Root causes: spores orbited too close, so a player who keeps enemies at range never got spore hits (Spore Pod was dead weight for good players); Spare Arm reach of 70px had the same problem; CLONE ARMY needed 3 live clones, which cannot happen.
- Changed: spores now hunt any enemy within 150px of you and swim back; Spare Arm reach 70 -> 95px; CLONE ARMY fires with Hollow Echo once 2 clones exist; `__build` test hook added.
- Verified: 12/12 reactions and 4/4 transformations fire; full 3-floor flow with autopilot (no god mode) reached floor 3 and the result screen.
- Audit (1 to 5): looks fun/unique 3, pick feels like an event 4, energy 3, clarity 3, performance 4, daily hook 4.
- Next: looks-fun score is the lowest: code-drawn mutations look flat next to the Gemini sprites, and darts and explosions are still plain shapes.

### Iteration 3, 2026-10-22: pixel effects
- Audit: lowest score was "looks fun" (3): darts were vector lines and explosions soft vector circles next to pixel sprites.
- Changed: all effects snap to a 3px grid. Darts are outlined square heads with a fading trail (forked darts get side prongs, rubber darts are pink pixel balls); explosions run white flash, yellow core, orange body, red rim, then drifting warm smoke; static novas are double pixel rings; sonar shockwaves are pixel rings; enemy shots are outlined cyan pixel orbs. Added `__fxSheet()` test hook.
- Fixed: a crash path when a floor ended with an empty draft queue (only reachable through the test harness, now falls back to the next floor).
- Verified: syntax; effects contact sheet on light and abyss floors (fixed row banding in translucent discs); full 3-floor UI flow with autopilot reached the result screen with no new console errors.
- Audit (1 to 5): looks fun/unique 4, pick feels like an event 4, energy 3, clarity 3, performance 4, daily hook 4.
- Next: energy is now the lowest with clarity. Floor 1 is sparse with a strong build.

### Iteration 4, 2026-10-22: spawn director and serum balance
- Audit: measured average enemies on screen across floor 1: strong build (Plasma+Fission+Rubber) 5.8, no serum 10.8. The better you build, the emptier the floor; energy score 3.
- Changed: spawn director keeps a minimum crowd that ramps through each floor (floor 1: 4 to 10, floor 2: 7 to 16, floor 3: 10 to 22); its top-up spawns are lighter fodder (60% HP, 85% speed). First attempt (5 to 13 on floor 1, full-strength spawns) made weak builds die, so it was lowered.
- Single-serum sweep exposed trap cards that do nothing alone. Rebuilt their verbs: Twitch Reflex dashes ram enemies; Butterfingers backward darts pierce everything; Chromatophores decoys explode; Sonar Ping also sends a small shockwave on every hit; Ink Sacs puddles sting. Labels updated.
- Verified: all 23 serums clear floor 1 alone with the autopilot (Glass Bones survives on 1 HP); strong build now holds 8.9 on screen and kills 82 to 87 (was 53); 12/12 reactions still fire; full UI flow reached the result screen.
- Audit (1 to 5): looks fun/unique 4, pick feels like an event 4, energy 4, clarity 3, performance 4, daily hook 4.
- Next: clarity is now the lowest. Check the abyss readability and the mutation art (still code-drawn and flatter than the sprites).

### Iteration 5, 2026-10-23: abyss clarity and a last-hit warning
- Audit: on floor 3, enemies outside your light faded into the dark (the crowd shape read, individual flasks and rats did not). Nothing warned you at 1 HP.
- Changed: teal 1px rim light baked once per enemy sprite and used on the abyss floor (matches the original art direction); abyss vignette eased (starts at 100px, max 72% dark); at your last hit point the screen edges pulse red with a low heartbeat thump. Butterfingers rebalanced after the new day's seed exposed it as borderline: fires 40% faster ("Fumble fast, backward darts pierce"). `__build` takes a floor argument.
- Verified: abyss screenshot (rims read at distance), heartbeat screenshot at 1 HP; all 23 serums clear floor 1 on today's seed; 12/12 reactions; full UI flow reached the result screen.
- Audit (1 to 5): looks fun/unique 4, pick feels like an event 4, energy 4, clarity 4, performance 4, daily hook 4.
- Next: everything is at 4. Biggest remaining gaps: code-drawn mutations look flatter than the sprites; only 4 enemy types; performance worst case untested.

### Iteration 6, 2026-10-23: performance at the caps
- Audit: normal play never reaches the caps (floor 3 with no serums peaks near 45 enemies), so added `__stress` to fill the arena to 220 enemies and 420 darts. Explosion build: draw 72ms per frame average with a 6.2s worst spike; poison build 1.4s worst. A phone would freeze.
- Root causes: the white hit flash used `ctx.filter` per enemy (every enemy flashes at once in an explosion build); damage numbers drew web-font text twice each per frame.
- Changed: hit flash now uses a white silhouette baked once per sprite; damage numbers are pre-rendered per value and cached; the subject only resets its filter when a silhouette was drawn.
- Verified: at the caps, explosion build averages 2.3 to 3.2ms draw and 1.4 to 1.8ms update; poison build 1.2ms draw. Remaining 40 to 90ms spikes land on random frames (one run had none), consistent with GC in the throttled pane. All 23 serums pass the floor 1 benchmark, 12/12 reactions, full UI flow reached the result screen.
- Audit (1 to 5): looks fun/unique 4, pick feels like an event 4, energy 4, clarity 4, performance 5, daily hook 4.
- Next: mutation art (code-drawn, flatter than the sprites) and enemy variety are the biggest gaps for "looks fun/unique".

### Iteration 7, 2026-10-23: three new enemies
- Audit: only 4 enemy types, so floors 2 and 3 read as harder versions of floor 1.
- Gemini errored on both allowed image requests, so the art is code-drawn: `bake()` rasterizes outlined, 3-tone pixel sprites once at load (placeholders, logged in the backlog).
- Added: Drowned crewman (floors 2 and 3: slow, tanky, teal diving helmet), Weld drone (floors 2 and 3: keeps range, paints a dotted cyan aim line for 1s, then fires a laser down it; first telegraphed attack in the game), Page swarm (floor 3: flocks of 5 fluttering soggy pages that die in one hit, food for explosions and poison). Damage numbers below 1 (poison ticks) are hidden to cut clutter.
- Bot: now sidesteps drone aim lines, as a player reading the telegraph would. Crewman HP 7 -> 5, drone cooldown 3.2 -> 3.8s.
- Verified: rust and abyss screenshots (new enemies read; aim line visible); stress test at caps 2.6ms draw; all 23 serums pass floor 1; 12/12 reactions; full UI flow reached the result screen with no console errors. Hit tracking shows new enemies land at most 1 hit per run; rats and the Supervisor dominate.
- Audit (1 to 5): looks fun/unique 4, pick feels like an event 4, energy 4, clarity 4, performance 5, daily hook 4.
- Next: floors 2 and 3 difficulty target; mutation art; Gemini art for the new enemies.

### Iteration 8, 2026-10-23: difficulty pass 1 (default target)
- No answer yet on the difficulty question, so used the default target: most runs reach floor 3, about 1 in 4 clears it.
- Built `__run` (full 3-floor run with carried HP) and a 36-run eval (12 varied builds x 3 spawn seeds). Baseline: 5/12 reached floor 3 and 0/12 cleared on one seed; 3 builds died on floor 1.
- Found the autopilot's dash timing depended on how the test chunked time, so the floor-1 benchmark and full runs disagreed. It now dashes whenever an enemy is within 45px; both harnesses agree.
- Changed: +1 HP when you clear a floor (+2 was tested and changed nothing, so kept simple); floor 2 and 3 director crowds eased (6 to 13, 8 to 18); floor-3 surge 2.2 -> 1.9; fewer crewmen and rats on floor 2, crewman slightly smaller and slower; Rubber Membrane darts also ricochet off one enemy ("Darts bounce off everything"), floor-1 kills alone 38 -> 86.
- Result (36 runs): reached floor 3 20 -> 21, cleared 4 -> 5, no floor-1 deaths. Below target; logged as pass 2.
- Verified: 23/23 serums pass floor 1, 12/12 reactions, stress 2.9ms draw, full UI flow reached the result screen.
- Audit (1 to 5): looks fun/unique 4, pick feels like an event 4, energy 4, clarity 4, performance 5, daily hook 4.

### Iteration 9, 2026-10-23: forgiving hitbox (A/B tested)
- Tried two in-floor fixes for blob contact damage: a forgiving hitbox (player damage radius 8 -> 6, inside the sprite) and a shove that pushes nearby enemies away when you are hit.
- Single-seed checks contradicted each other, so built a bigger eval (184 single-serum floor-1 runs plus 72 full runs) and A/B tested three versions: before (93% / 57% / 11%), hitbox + shove (89% / 57% / 15%), hitbox only (96% / 64% / 17%) for floor-1 survival / reached floor 3 / cleared. Kept hitbox only; the shove hurt.
- Verified: 12/12 reactions, stress 3.2ms draw, full UI flow reached the result screen.
- Audit (1 to 5): looks fun/unique 4, pick feels like an event 4, energy 4, clarity 4, performance 5, daily hook 4.
- Next: difficulty is near target (64% / 17% vs about 70% / 25%); weakest builds still always die on floor 2 (Ricochet Neurons is the weakest single pick). Mutation art remains the top "looks unique" gap.

### Iteration 10, 2026-10-23: Double Dose day fixed
- Audit: tactic 11 (Double Dose jackpot day) had never been played end to end. Forced it with `&jackpot`.
- Bug: the bonus draft came after floor 2 and then floor 2 played a second time, making the run 4 floors. Fixed: a pick that is followed by the bonus draft now chains straight into it (`endInjection` with `inj.chain`), so the day is floor 1, two picks, floor 2, floor 3. The test harness follows the same path.
- Verified: forced Double Dose run played exactly 3 floors with 4 serums, title shows DOUBLE DOSE DAY and the batch name; normal day: 12/12 reactions, 4/4 transformations, stress 2.7ms draw, full UI flow reached the result screen.
- Tactic 11 -> done.
- Audit (1 to 5): looks fun/unique 4, pick feels like an event 4, energy 4, clarity 4, performance 5, daily hook 4.
- Next: remaining partials are tactic 7 (hitstop feel) and 8 (enemy juice), both need a human to judge; mutation art and Ricochet Neurons (weakest pick) remain.

### Iteration 11, 2026-10-23: mutations on the pixel grid
- Audit: code-drawn mutations were smooth vector shapes and looked soft next to the pixel sprites (top remaining "looks unique" gap).
- Changed: `drawSubject` is now a pixel pass over `drawSubjectRaw`: render at true pixel size into a buffer, snap alpha (drop under 60, solidify over 200), add a 1px ink outline, scale up crisp. Applies everywhere the subject appears (game, clones, decoys, twin, draft cards, title and result portraits).
- Fixed along the way: the result-screen tease silhouetted only the body, so colored mutations spoiled the reveal; the whole mutant is now one dark shape until tapped. The live octopus no longer shows through the result overlay.
- Verified: 23-mutation contact sheet; draft cards; tap-to-reveal; 0.1ms per subject, clone build draws under 1ms per frame; boom stress 2.1ms; 12/12 reactions; full UI flow reached the result screen.
- Audit (1 to 5): looks fun/unique 5, pick feels like an event 4, energy 4, clarity 4, performance 5, daily hook 4.
- Next: Ricochet Neurons (weakest pick); Gemini art for crewman/drone/pages; difficulty pass toward 70% / 25%; the "pick feels like an event" and "daily hook" scores need a human playtest to move further.

### Iteration 12, 2026-10-23: Ricochet Neurons rebuilt; difficulty on target
- Audit: Ricochet Neurons was the weakest single pick (1 of 4 floor-1 survivals): it only paid off when a dart missed, hit a wall and then landed.
- Changed: darts now hop to the next enemy on hit, doubling damage each hop ("Darts hop between enemies, doubling"). First version (2 hops) made it the strongest pick by far (144 average kills, Rubber set cleared 6/6); toned to 1 hop alone, with Rubber Membrane adding another.
- Result (A/B against the previous version): Ricochet alone 106 average kills (next best Spore Pod 94, Glass Bones 93); floor-1 survival 96.7%; reached floor 3 64% -> 69%; cleared 17% -> 25%. That meets the default difficulty target. The Rubber three-of-a-kind (Pinball) clears every seed, which fits a transformation.
- Verified: 12/12 reactions; full UI flow reached the result screen; stress: realistic 4-pick builds at the caps 0.9 to 3.2ms draw (a 7-serum stack hit 4.5ms, impossible in play).
- Audit (1 to 5): looks fun/unique 5, pick feels like an event 4, energy 4, clarity 4, performance 5, daily hook 4.
- Next: weakest single picks by kills are Hollow Echo (35, needs triggers by design), Afterimage (43), Twitch (46), Spare Arm (51). Gemini art for crewman/drone/pages. Human playtest is now the main missing input.

### Iteration 13, 2026-10-23: phone layout pass (partial, stopped at usage limit)
- Found: the local file had no viewport tag, so phone emulation rendered a 980px desktop layout (published pages get one automatically). Added `<meta name="viewport" ... viewport-fit=cover>`.
- Fixed at 375px: header wrapped onto two lines (title, date and sound button now stay on one line); the live octopus showed through the title and draft overlays; the Dash button showed on menus (now only during play).
- Verified: syntax; no horizontal overflow at 375px; title and draft screens screenshot clean; game enters play from a card tap.
- Not verified this iteration: the in-play Dash button position and result screen at phone width, regression suite, full UI flow. Run those first next iteration.
- Loop stopped here because the usage limit was reached.

### Iteration 14, 2026-10-23: phone checks finished (no code change)
- Checked at 375x812: in-play Dash button is 74px, inside the arena's bottom-right corner; result screen fits without scrolling or overflow; full UI flow title -> draft -> play -> result works at phone size.
- Regression: floor-1 survival 98% (92 runs), 12/12 reactions, stress 2.5ms draw.
- Nothing changed, nothing published. Next: polish track item 1 (floor tile art per layer).

### Iteration 15, 2026-10-23: pixel floors per layer
- Gemini could not render images (third failure today; it returned 8x8 number grids instead). Did not spend the second request. Built the floors procedurally instead.
- Changed: `bakeFloor(f)` paints each layer once into a full-arena image on the 1px world grid: floor 1 pale ceramic tiles with grout, per-tile shade, drains and scuffs, hazard stripes; floor 2 rusted deck with slats, plate seams, rivets, rust and water stains, cool pools; floor 3 dark wet stone slabs in offset rows, cracks and faint purple carved glyphs. Replaces the flat color plus grid lines (removed the unused `FLOORART` table).
- Verified: screenshots of all three floors with enemies (all enemy types still read; abyss glyphs brightened after the first look); floor-1 survival 98%; 12/12 reactions; stress 2.45ms draw, plain 0.69ms (cheaper than before); full UI flow reached the result screen.
- Next: polish item 2, props at the arena edges.

### Iteration 16, 2026-10-23: arena props
- Changed: 8 props per floor along the side walls, drawn with `bake()` as outlined pixel sprites and baked into the floor image (no per-frame cost, always under gameplay). Lab: specimen vats, crates, cable runs down both walls. Rust deck: barrels, valve wheels, wall pipes across the top and bottom. Abyss: leaning bookshelves, soggy page piles. Colors kept muted and neutral (never warm, never enemy green) so props never read as threats.
- Verified: screenshots of all three floors (props visible at the edges, enemies and effects read on top); floor-1 survival 98%; 12/12 reactions; stress 2.1ms draw; full UI flow reached the result screen.
- Next: polish item 3, lighting.

### Iteration 17, 2026-10-23: lighting
- Changed: `lighting()` pass after the world draw: baked edge vignette per floor (none on floor 1's light tiles was too flat, so 20%, rust 38%, abyss keeps its light radius); additive pre-rendered glows: warm around the octopus (stronger the deeper you go), cyan on every enemy shot, warm flash on explosions.
- First look: chained Fission explosions stacked glows and blew out an area to white, hiding enemies. Fixed by shrinking the explosion glow and dividing its strength by the number of live explosions.
- Verified: rust and abyss screenshots; floor-1 survival 97%; 12/12 reactions; stress 1.2ms (explosions) and 2.4ms (darts) draw; full UI flow reached the result screen.
- Next: polish item 4, chaos decals (splats and scorch marks that persist for the floor).

### Iteration 18, 2026-10-23: chaos decals
- Changed: a per-floor decal layer (`DEC`) drawn right after the floor and cleared when a floor starts. Kills stamp a pixel splat in the enemy's color; first-generation explosions sometimes stamp a faint scorch. Stamps are drawn once onto the layer, with per-frame budgets (12 splats, 2 scorches) so chain reactions cannot spike the frame.
- First look was far too heavy: an explosion build turned floor 1 into a grey smear and a poison build painted the rust deck green. Cut splat opacity to 28% (22% in the abyss), scorch to 7%, skipped scorch on split explosions and half of the rest.
- Verified: floor 1 and rust screenshots late in a floor (history visible, tiles still read, enemies clear); floor-1 survival 98%; 12/12 reactions; stress 1.1 to 3.0ms draw; full UI flow reached the result screen.
- Next: polish item 5, Gemini art for crewman, drone and page swarm (if Gemini still cannot render images, skip to item 6, octopus animation).

### Iteration 19, 2026-10-23: octopus animation (Gemini art tried and rejected)
- Gemini rendered the crewman, drone and page swarm this time, with good personality. Cut to game size (28, 21, 18px) they turned muddy; a sharper re-cut (contrast boost, LANCZOS, 8 colors) added magenta edge bleed and stayed muddy. Kept the code-drawn sprites, which read better at that size; recorded the lesson under Art rules.
- Moved to polish item 6. Changed: `drawSubject` accepts squash/stretch (`sx`, `sy`) and rotation; the octopus squashes and stretches while moving, breathes slowly when idle, and on death spins and shrinks for 0.8s in a burst of ink and orange particles before the result screen (effects keep ticking during the death).
- Verified: pose contact strip (idle, squash, stretch, three death frames); result screen appears after the death; floor-1 survival 98%; 12/12 reactions; stress 3.3ms draw; full UI flow reached floor 3 and the result screen.
- Next: polish item 7, enemy spawn-ins and distinct death pops.

### Iteration 20, 2026-10-23: vents and death pops
- Changed: 6 wall vents per floor (seeded, baked into the floor art). Half of regular spawns climb out of a vent at least 110px from the player with a 0.45s emerge (cyan ring, grows in; cannot hurt or be hurt meanwhile). Each enemy type has its own death: blobs splash goo with gravity, rats leave fur tufts, flasks shatter into glass shards, crewmen release rising bubbles, drones throw sparks, pages flutter down as paper scraps. Particles now support size, gravity and their own lifetime.
- A/B (184 floor-1 runs, 72 full runs) against the previous version: floor-1 survival 96.2% -> 93.5%, reached floor 3 72% -> 69%, cleared 26% -> 26%. Slightly harder, still inside the target band, kept.
- Verified: rust floor screenshot (vents in the walls, emerge ring visible); 12/12 reactions; stress 1.2 to 2.7ms draw; full UI flow reached floor 3 and the result screen.
- Next: polish item 8, the floor transition (floor cracks, the octopus falls).

### Iteration 21, 2026-10-23: floor collapse transition
- Changed: when a floor ends (not the last), a 1.4s collapse plays instead of a hard cut: 11 cracks spread from under the octopus (0.6s, rumble and shake), then the floor, enemies and all, shrinks into the dark around the octopus as it falls (0.8s), then the draft. Enemies freeze during it. `__sim` fast-forwards it; `__collapseAt(t)` freezes it for screenshots.
- Fixed: the canvas was never fully cleared, so zooming out (and any area outside the floor image) showed a stale copy of the previous frame. Every frame now starts by clearing to near-black.
- Verified: screenshots at 0.45s (cracks) and 1.25s (floor falling away); floor-1 survival 92%; 12/12 reactions; full runs including a clear; stress 3.1ms; full UI flow through all three floors to the result screen.
- Polish track items 1 to 8 are done. Next: item 9, phone controls.

### Iteration 22, 2026-10-23: phone controls
- Changed: the first finger shows a floating thumbstick where it lands (base ring and orange knob, clamped to 22px), replacing the faint ring around the octopus; any other finger tapping while the stick is held dashes; short vibration on taking a hit, on elite kills, and lightly (throttled) on kills, wrapped so it does nothing where the frame blocks it. The Dash button stays.
- Verified at 375x812 with simulated touches: thumbstick renders at the touch point; two fingers start a dash (cooldown 1.6s), one finger does not. Floor-1 survival 91%; 12/12 reactions; stress 2.9ms; full UI flow reached the result screen. Not verifiable here: real vibration and how the stick feels under a thumb.
- Next: item 10, music per floor and richer sound.

### Iteration 23, 2026-10-23: music per floor
- Changed: a small Web Audio step sequencer (no files) with one loop per floor. Lab: 124bpm minor groove with kick, offbeat hats and a square arp. Rust deck: 100bpm, heavier sawtooth with busier hats. Abyss: 78bpm sparse sine drone with dissonant high notes and no kick. The last 10 seconds of a floor push the arp up an octave and double the hats. It keeps playing through the draft, switches song on the next floor, stops on the result and title screens, and respects mute. New hook `__music()` checks scheduling, mute and stop.
- Verified: all 3 songs schedule notes, mute schedules none, stop clears the timer; in the real UI flow floor 1 music ran, floor 2 switched songs, the result screen stopped it; no console errors. 72-run eval: reach floor 3 70%, clear 31%. Not verifiable here: how it sounds.
- Next: item 11, savable share image.

### Iteration 24, 2026-10-23: savable share image
- Changed: tapping your mutant on the result screen now also builds a 720x960 pixel card (title band, batch name, revealed mutant, nickname, three floor blocks with a red edge on the floor that killed you, serum tier squares, kills, cause, date) shown below the buttons as an image the player can hold or right-click to save. The title band is drawn over the portrait so tall mutations never cover it. New hook `__card(result)` returns the canvas.
- Verified: cards rendered for a death, an escape with FULL OCTOPUS, and a floor-3 death; the full UI flow reached the result screen and the card appeared after the reveal (55KB). At 375px there's no sideways scroll and Copy stays in place. No console errors. Gameplay code untouched, so balance was not re-run. Not verifiable here: long-press save on a real phone.
- Next: the backlog's art polish items (Chromatophores blob, Spin Cycle) or richer one-shot sound effects.

### Iteration 25, 2026-10-23: Chromatophores and Spin Cycle art
- Changed: Chromatophores is now six solid, ink-outlined skin spots across the head, each pulsing through red to yellow and light to dark on its own beat (was a see-through color wash). Spin Cycle now turns the body in clean quarter-turn steps around its center, with two pixel swirl arcs racing around it (was free rotation, which made jagged edges and swung the body off center).
- Verified: contact sheet of camo, spin and camo+spin+tentacle at 5 times; stress with camo+spin+tentacle+plasma averaged 1.3ms draw (one 43ms spike, background noise); camo+spin floor 1 survives; 72-run eval 76% reach floor 3, 31% clear (no gameplay change, seed noise).
- Next: richer one-shot sound effects, or a chunky-sprite Gemini retry for the crewman, drone and page swarm.

### Iteration 26, 2026-10-23: richer sound effects
- Audit found: every noise sound built a fresh audio buffer, nothing capped how often a sound fired so big chains could clip, and every enemy died with the same pop.
- Changed: all sound and music now go through one master bus with a limiter (compressor at -14dB, ratio 12) so chains stay loud without distorting; one shared 2s noise buffer; per-sound rate caps (pops 40ms, booms 55ms). Each enemy type has its own death sound: blob squelch, R-7 squeak, spitter glass clink, crewman thud, drone metal clank, page rustle. Booms get a low thump under the noise, hits get a crunch, and the floor collapse has a rumble. New hook `__sfx()`.
- Verified: every death sound and the rumble fire with no errors; the boom cap works; stress 0.9ms draw; 72-run eval 75% reach floor 3, 27% clear; full UI flow reached the result screen with the share card. Not verifiable here: how any of it sounds.
- Next: chunky-sprite Gemini retry for crewman, drone and page swarm (guardrail: at most 2 image requests), or a fresh audit of the weakest picks.

### Iteration 27, 2026-10-23: weakest picks audit (Twitch, Afterimage)
- Audit: every non-abyss serum first in 8 full runs with rotating partners. Twitch and Afterimage were last (0 of 8 reached floor 3); Twitch also survived floor 1 in only 4 of 8 seeds.
- Changed: Afterimage clones now stay 2s and fire 3 volleys of 5 darts (was one volley, 0.8s). Twitch rams deal 6 damage in a wider zone and push enemies sideways out of the dash path (was 3, pushed ahead), and every dash doubles your fire rate for 0.6s ("jittery"), so Twitch pays off even if you dash away. The sideways push alone changed nothing in the sim, since the bot never rams.
- A/B (16 runs each): Twitch reached floor 3 3 -> 12, floor 1 4/8 -> 8/8. Afterimage 3 -> 12, floor 1 6/8 -> 8/8. 72-run eval 76%/31% before, 76%/30% after. Storm and Clone Army still fire; stress with twitch+afterimage+echo+static 2.6ms update, 1.1ms draw. Full UI flow passes.
- Next: re-run the audit to find the new weakest (Suction, Tentacle, Butter were next lowest), or the Gemini chunky-sprite retry.

### Iteration 28, 2026-10-23: weakest pick audit (Butterfingers)
- Audit (16 runs per serum, serum first): Butterfingers last at 4 of 16 reaching floor 3; then Glass Bones (curse, intended), Tentacle 8, Hiccups 10, Fission 10. Top: Sonar, Spin Cycle, Necrotic. The afterimage+butter+gravity eval build reached floor 3 in 0 of 6.
- Changed: Butterfingers' fumbled backward darts (4x damage, pierce) now bounce off the wall once at half damage and can pierce the same crowd again, instead of dying on the wall. A homing rebound was tried first and was too strong (16 of 16, eval 87%).
- A/B: Butterfingers reached floor 3 5 -> 13 of 16, floor 1 8/8. 72-run eval 77%/33% before, 75%/26% after (on target). Stress butter+rubber+ricochet+fork 3.3ms update, 3.2ms draw. Full UI flow passes.
- Next: Tentacle (weakest common, 8 of 16), or the Gemini chunky-sprite retry.

### Iteration 29, 2026-10-23: Spare Arm (Tentacle)
- Changed: the slap now also hits every enemy within 34px of its target for 2 damage and knocks them back, fires every 0.6s (was 0.8s, single target), and knocks the main target 30px (was 22).
- A/B (16 runs, serum first): reached floor 3 8 -> 15, floor 1 8/8; average depth 2.56 -> 3.13 (mid-pack), clears 1 -> 3. 72-run eval 81%/30% before, 84%/30% after. Livewire still fires; stress tentacle+static+fork+plasma 3.3ms update. Full UI flow passes.
- Watch: four buffs in a row (Twitch, Afterimage, Butterfingers, Spare Arm) push the eval toward easy: reach floor 3 is now 81 to 84% against the 70% default target, clear rate 30% against 25%. Next balance iteration should look at a global nudge (for example floor-3 spawn pressure) rather than another buff, unless Mathew answers the difficulty question.
- Next: Hiccups and Fission (10 of 16) are the next lowest, but see the note above. The Gemini chunky-sprite retry is the other open item.

### Iteration 30, 2026-10-23: difficulty nudge after the buffs
- Measured with a bigger eval (12 builds x 12 seeds = 144 runs; 72 runs swing about 5 points): 86% reach floor 3, 29% clear, nobody dies on floor 1.
- Changed: floor 2 spawn rate base 1.6 -> 1.85 and ramp 2.1 -> 2.45; floor 3 base 2.3 -> 2.4. Floor 1 untouched.
- Result: 79% reach floor 3, 29% clear. Stopped short of the 70% default on purpose: the extra deaths land almost entirely on two weak builds (twitch+fork+gravity 4/12, afterimage+butter+gravity 1/12) while 7 builds stay 12/12. Added a sharper version of the difficulty question for Mathew. Full UI flow passes.
- Next: the Gemini chunky-sprite retry, or lift the two weak eval builds (both include Pocket Void in floor 3's abyss slot as their third pick, so their floor-2 problem is the first two picks).

### Iteration 31, 2026-10-23: Gemini chunky enemy sprites
- One Gemini image request (of 2 allowed) for chunky 24px versions of the crewman, weld drone and page swarm; captured by screenshot, cut with `tools/cut_sprites.py` at 27/18/16px, magenta fringe stripped.
- Kept: the new crewman (helmet, sleepy face) and drone (one big cyan eye, rotors), which read clearly on the rust deck and abyss floors when blown up 4x. Rejected: the new page swarm, a dark green clump that blended into the blobs; the pale-paper code version stays. Removed palette constants only the old crewman and drone used.
- Verified: in-game comparison on floors 2 and 3, full UI flow with no errors, stress 2.6ms update and 0.9ms draw. File is 110KB.
- Next: waiting on the difficulty answer for balance. Open polish ideas: a hit flash or spawn animation for the new sprites, or a second animation frame for the drone rotors.

### Iteration 32, 2026-10-23: spinning drone rotors
- Changed: added a second drone frame (`en_6b`, blades cut to edge-on stubs, made from the Gemini sprite with a small script) and drones flip between the frames 14 times a second with their own phase, so the rotors read as spinning. The white hit flash and floor-3 rim cache per frame key.
- Verified: frame drawn side by side at 10x, live drones on floor 3 with the rim, full UI flow with no errors, stress 2.6ms update and 0.9ms draw.
- Next: balance still waits on the difficulty answer. Open polish: a wobble or hop frame for the crewman, or a spawn-in animation from the vents for the new sprites.

### Iteration 33, 2026-10-23: crewman shuffle
- Changed: added a step frame for the crewman (`en_5b`, left leg lifted one pixel) and crewmen alternate frames 6 times a second with their own phase, so they shuffle instead of gliding. Shares the drone's frame-key path, so the hit flash and floor-3 rim work.
- Verified: frames side by side at 10x, floor-2 play with crewmen on screen, full UI flow with no errors, stress 2.6ms update and 0.9ms draw.
- Next: balance still waits on the difficulty answer. Open polish: a spawn-in animation from the vents, or a short idle wobble for blobs.

### Iteration 34, 2026-10-23: vent spawn animation
- Changed: enemies coming out of a vent no longer scale up inside a cyan ring like a teleport. The grate becomes a dark open hole with a pulsing cool edge, and the enemy starts squashed half inside the wall, then slides out facing the room, wobbling as it unsquashes. When it pops free it gets a squash bounce, a small grey dust puff and a soft clank (rate-capped). Timing is unchanged (0.45s), so balance is not affected.
- Verified: new hook `__ventDemo` froze six stages on floors 1 and 3, cropped at 5x; full UI flow with no errors; stress 2.6ms update and 1.0ms draw; 144-run eval 81%/25% (79%/29% before; noise).
- Next: balance still waits on the difficulty answer. Open polish: a short idle wobble for blobs, or edge spawns (the other half) sliding in with a shadow.

### Iteration 35, 2026-10-23: next-batch countdown
- Audit: tactics 7 (hitstop) and 8 (enemy juice) are built to spec (2-frame kill freeze, longer on elite kills and reactions, halved in crowds; squash on hit, enemies face you, shake only on your chaos); they stay `partial` only because feel needs a human. The biggest gap was the daily hook: nothing on the end screen said when to come back.
- Changed: the result screen (and the already-played screen) shows a live warm countdown, "Next batch in 13h 34m 19s", to the midnight after the page loaded; past midnight it says "New batch ready. Reload." Trimmed the now-redundant "New batch tomorrow" line.
- Verified: countdown matched the real time to midnight and ticked; already-played screen at 375px; full UI flow with no errors.
- Next: balance still waits on the difficulty answer. Idea for the daily hook: a personal day streak on the result screen (not a score, so rule 3 holds), but check with Mathew first since streaks can feel like pressure.

### Iteration 36, 2026-10-23: decal fade for clarity
- Audit (clarity): floor 3 after 30s with plasma+fission+hiccups+necrotic. You can find yourself (warm glow) and enemy shots read (cyan), but old splats and scorch had piled into a grey-green smear across the middle of the floor.
- Changed: the decal layer loses about 8% opacity every half second (one destination-out fill), so marks read clearly for a few seconds and are mostly gone after 15 to 20. Recent chaos still marks the floor near the fight.
- Verified: same build and seed before/after screenshots (center readable after); stress with that build 1.9ms update, 1.0ms draw; full UI flow with no errors.
- Next: balance and the day streak wait on Mathew. Open: a stronger player locator only if a real phone playtest says you lose yourself.

### Iteration 37, 2026-10-23: escape finale
- Audit (energy): floors 1 and 2 end loud with the collapse, but clearing floor 3, the best moment of a run, cut to the result screen after 0.3s with no sound or effect. Dying had more fanfare than winning.
- Changed: a 1.5s finale on a clear. Every enemy left (up to 80) pops with its own death effect, a big warm shockwave goes off, "ESCAPED" fills the screen, and the subject rockets up out of the tank on a warm ink trail. Sound: boom plus a rising five-note square fanfare. Then the result screen.
- Verified: forced a god-mode clear and caught the finale mid-flight (text, trail, cleared floor); the result screen follows at 1.5s; death path unchanged; full UI flow and 12 harness runs with no errors.
- Next: balance and the day streak wait on Mathew. Open: a matching short beat when a floor-3 run dies late (last 5 seconds), so near-misses feel dramatic too.

### Iteration 38, 2026-10-23: every pick visible at real size
- Audit: contact sheet of all 23 serums alone at scale 1. All have art, but two common picks barely showed: Volatile Plasma's orb was drawn behind the body (only a sliver showed), and Suction Cups' dots were about 2px. Split also looks faint alone, but its mirror clone shows within a second in play, so it passes.
- Changed: Plasma is now a glowing bulb in front of the body, poking out above the head with a pulsing warm halo. Suction Cups are four 3px pink rings with a darker center along the arm tips.
- Verified: before/after sheets at scale 1 on light and dark backgrounds, including full Volatile and Cephalopod sets; full UI flow and share card with no errors; stress 1.9ms update, 0.9ms draw.
- Next: balance and the day streak wait on Mathew. Open: a late-death near-miss beat on floor 3.

### Iteration 39, 2026-10-23: near-miss on floor 3
- Changed: dying in the last 8 seconds of floor 3 now counts as a near miss. The result screen adds a warm "4s from the lid." line and the deadpan quote becomes "The lid was right there."; the share text reads "floor 3, 4s short"; the share card shows "4s from the lid". Early floor-3 deaths and floor-2 deaths are unchanged. New hook `__result`.
- Verified: early and late floor-3 deaths and a late floor-2 death through `__result` (only the late floor-3 one shows the near miss); screenshot of the result screen and share card; full UI flow with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 40, 2026-10-23: title screen first impression
- Audit: the title screen still had a four-line rules paragraph (breaks rule 6, minimal reading) and a plain grid box as the subject's "tank".
- Changed: the paragraph became one deadpan line, "Wants its tank lid back.", plus a chip row "3 floors · 3 serums · 1 try" (4 serums on Double Dose days). The title portrait is now a tank: a faint water fill, a waterline with empty air above (no lid), and pixel bubbles rising.
- Verified: 375px screenshot; forced Double Dose day shows "4 serums" and the full flow with the extra pick reaches the result with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 41, 2026-10-23: reaction tease on draft cards
- Audit: the draft screen reads well at 375px (mutation preview, short label, set progress), but nothing hinted that a card would set off one of the 12 named pair reactions with a serum you already have, so the best surprises were found only by luck.
- Changed: a card that completes a pair reaction with something you own shows a small pulsing yellow "reacts!" chip next to its set progress. It never names the reaction, so the reveal stays a surprise (rule 1 holds: no points, just a tease). Respects reduced motion.
- Verified: with Necrotic forced onto the subject, the floor-1 draft showed the chip only on Ink Sacs (Toxic Ink), not on Plasma; screenshot at 375px; a normal full run with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 42, 2026-10-23: accessibility check and in-game control hint
- Audit: reduced motion is already respected (screen shake off, card spin cut; the red hit tint is a soft 25%, not a strobe), so no change there. The gap: controls were explained only in a paragraph under the game, which phone players scroll past.
- Changed: for the first 4 seconds of floor 1, a two-line hint fades out above the Dash button: "DRAG TO MOVE / 2ND FINGER TO DASH" on touch screens, "WASD TO MOVE / SPACE TO DASH" otherwise. It disappears early once you have moved and dashed. The pointer check is cached at load.
- Verified: 375px touch emulation screenshot at 1.2s into floor 1 (hint visible, moved clear of the Dash button); full UI flow with no errors; stress 2.6ms update, 0.9ms draw.
- Next: balance and the day streak wait on Mathew.

### Iteration 43, 2026-10-23: regression audit (no publish)
- Ran after the run of balance and feel changes (iterations 27 to 42): floor-1 benchmark over all 19 non-abyss serums x 8 seeds = 152 runs, 100% survived, 9.6 enemies on screen on average (energy target about 9). All 12 reactions and all 4 transformations still fire. No regressions, so nothing to change or publish.
- Note: floor 1 at 100% is fine as onboarding, but if Mathew picks "harsher", floor 1 has room for a little more pressure too.
- Next: balance and the day streak wait on Mathew.

### Iteration 44, 2026-10-23: Supervisor intro card
- Audit: the Supervisor's intro card was text only (title plus a line in Comic Sans, off-style), while the Supervisor itself was still off-screen above the arena, so you never saw who arrived.
- Changed: the card now shows the Supervisor sprite at 3x, dropping into frame with an ease-out above its name; the deadpan line uses the game's body font in italics; a low stamp thud plays when it appears. New hook `__introAt`.
- Verified: frozen intro at 0.9s on floor 3 (sprite, title, line all clear); full UI flow with no errors. Note: the local test server had stopped during the usage-limit pause and was restarted.
- Next: balance and the day streak wait on Mathew.

### Iteration 45, 2026-10-23: native share with the card image
- Audit: the result screen could only copy text; the pixel share card had to be saved by long-press, then attached by hand.
- Changed: where the browser has a share sheet (most phones), the button reads "Share" and sends the result text plus the share card as a PNG in one tap. Cancelling the sheet does nothing; if sharing is blocked (for example inside an embedding frame) it falls back to the old copy. Desktop browsers without a share sheet keep "Copy result".
- Verified with a stand-in share function (nothing real was shared): the payload had the text and a 39KB PNG; a blocked share fell back to copy; a cancelled share did nothing; the desktop pane showed "Copy result"; full UI flow with no errors. Not verifiable here: a real phone share sheet, and whether the claude.ai artifact frame allows Web Share.
- Next: balance and the day streak wait on Mathew.

### Iteration 46, 2026-10-23: surge countdown
- Audit (HUD): health, floor and kills read fine, but time pressure was only a 3px bar that turns red in the final surge, so the climax of each floor had no clear count.
- Changed: during the last 10 seconds of a floor, a big red seconds-left number sits under the HUD and pops slightly on each new second; the last 3 seconds each get a soft tick.
- Verified: screenshot at 5 seconds left on floor 1; full UI flow with no errors; stress 2.6ms update, 1.0ms draw.
- Next: balance and the day streak wait on Mathew.

### Iteration 47, 2026-10-23: floor names
- Audit: the three floors look very different but each opened with a generic "FLOOR 2" banner.
- Changed: the floor banner now has a cream subtitle with the floor's name: THE WET LAB, THE RUST DECK, THE ABYSS; the banner holds 1.6s (was 1.2s) so the name can be read. Three words each, so rule 6 holds.
- Verified: floor 2 banner screenshot; full UI flow with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 48, 2026-10-23: loop document maintenance (no publish)
- LOOP.md had grown to 60KB, mostly log, and every iteration reads it. Moved iterations 1 to 37 into `LOOP-log-archive.md` (all 37 entries intact) and left a one-paragraph summary; LOOP.md is now 24KB. Rules, backlog and questions untouched. When the log here passes about 15 entries, archive the oldest again.
- Next: balance and the day streak wait on Mathew.

### Iteration 49, 2026-10-23: autopilot audit (no publish)
- Measured where the test autopilot spends its time with a new read-only hook `__ppos()`: 364 one-second samples across floors 1 to 3 and 4 seeds; 23% near a wall, 3% in corners, 121px from center on average.
- Decision: keep the bot as is, since changing it would move every balance baseline while the difficulty question is open. Backlog note rewritten with the numbers and when to revisit. Also closed the stale backlog item 5 (done in iteration 31).
- Not published: the only file change is the test-only `__ppos` hook; it ships with the next publish.
- Next: balance and the day streak wait on Mathew.

### Iteration 50, 2026-10-23: daily variety (no dull days)
- Audit: rebuilt 120, then 365, future daily batches offline. Featured sets, side effects and abyss serums all rotate; Double Dose lands near 1 in 8. But 19 of 365 days (5%; 10 of the next 120, including today) offered no reachable pair reaction at all, so the core reward was impossible that day.
- Changed: `buildBatch` now rolls the day's batch and, only if it has no reachable reaction (two serums on different floors), rerolls with a derived seed (deterministic, so everyone still gets the same batch). Good days are untouched.
- Verified with the new `tools/compare_days.js` over 365 days: 346 identical, 19 changed (all were dull), 0 dull days left, 2.1 reachable reactions per day on average. Today changed from the Squid Batch to the Rubber Batch (two reachable reactions). Full UI flow with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 51, 2026-10-23: small and landscape screens
- Audit at 320x568 and 812x375 (landscape). Found three breaks: at 320px the header overflowed (page 342px wide, sound button cut off); in landscape the 2:3 arena was 630px tall in a 375px screen, so the HUD and the top half of the fight were scrolled off; and menus inside the game box were clipped with no way to scroll (third draft card unreachable).
- Changed: below 360px the header hides the date (it is also in the batch name) and shrinks the title; the arena's width is also capped by screen height so the whole 2:3 field fits under the header; the menu overlay scrolls when needed and centers safely; short landscape screens get compact menus (52px card previews, tighter spacing).
- Verified: 320px page exactly 320 wide with the sound button inside; landscape arena 207x311 fully on screen with HUD; landscape draft shows all three cards with no clipped labels; portrait 375px unchanged (game full width) and the long result screen scrolls inside the box; full UI flow with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 52, 2026-10-23: show what hit you
- Audit (clarity, "what is hurting you"): a hit gave a red screen tint and a buzz, but in a crowd you couldn't see which enemy did it; blob contact is the top cause of death.
- Changed: contact hits and drone lasers pass the enemy to `damagePlayer`, and that enemy blinks a white pixel ring for 0.6s (timestamp-based, starts visible). White keeps the warm/cool color rule intact. New hook `__blameDemo()`.
- Verified: forced a blob hit on floor 2 and captured the ring around the blob; full UI flow with no errors; stress 2.6ms update, 1.0ms draw.
- Next: balance and the day streak wait on Mathew.

### Iteration 53, 2026-10-23: firing sound per set
- Audit ("every pick feels like an event", hear it within 1 second): picks changed what you see, but every build fired the same "pew".
- Changed: the dart sound takes the voice of your most recent pick that has one: Rubber a rising boing, Static a crackly zap (with a little noise), Volatile a lower thump, Cephalopod a wet bloop, Butterfingers and Spin Cycle their own wobbles. Same volume and rate cap; no voice falls back to the old pew.
- Verified: every set fires with audio on and no errors; full UI flow with no errors. Not verifiable here: how the voices sound.
- Next: balance and the day streak wait on Mathew.

### Iteration 54, 2026-10-23: audio pauses with the game
- Bug: the game freezes while the page is hidden (switching apps, locking the phone), but the audio engine kept running, so the music sequencer kept playing in the background.
- Fixed: on hide the AudioContext is suspended, on return it resumes; the music clock freezes with it, so the song continues where it stopped.
- Verified with a simulated hide/show: running, then suspended while hidden, then running again; full UI flow with no errors. Not verifiable here: real phone app switching.
- Next: balance and the day streak wait on Mathew.

### Iteration 55, 2026-10-23: double-tap audit (no publish)
- Checked whether tapping two draft cards quickly could apply two serums. The card handler has no guard, but the menu hides in the same instant as the first click, so a second real tap or click cannot reach a card; only scripted clicks in the same tick can double-pick. No change (a guard would be dead code for players).
- Next: balance and the day streak wait on Mathew.

### Iteration 56, 2026-10-23: replay audit (no publish)
- Played a full god-mode clear (escape finale included), pressed Replay, and played again. Replay resets cleanly: floor 1, 0 kills, full HP, no reactions, forms or picks carried over, music off until the floor starts. The second run matched the first exactly (same floors, 450 kills), so a day's run is deterministic for the same picks. No change.
- Next: balance and the day streak wait on Mathew.

### Iteration 57, 2026-10-23: ambient floor life
- Changed: each floor gets a light ambient layer drawn just above the baked floor: the lab has faint dust drifting down, the rust deck dusty-brown flakes falling, the abyss bubbles rising (36 particles there) and purple plankton with a soft pulsing glow. All on the 3px pixel grid, behind everything else.
- Tuning: abyss started too faint under the lighting pass (more particles, halo added); rust flakes were invisible in rust colors, then too dart-like in bright orange, settled on dusty brown (rule 4: warm is for the player).
- Verified: screenshots of floors 2 and 3; full UI flow with no errors; stress 2.6ms update, 1.0ms draw (unchanged).
- Next: balance and the day streak wait on Mathew.

### Iteration 58, 2026-10-23: ground shadows
- Changed: every live enemy and the octopus get a small pixel-stepped oval shadow (stacked rects on the 3px grid) under the body, sized to its radius. All shadows go into one path and one fill, so overlaps don't double-darken and the cost stays flat; slightly darker on the abyss so they still read.
- Verified: 4x crop of floor 1 (blobs sit on the floor now); stress at the 220-enemy cap 2.5ms update, 1.4ms draw (was about 1.0); full UI flow with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 59, 2026-10-23: pixel hearts
- Audit: darts already have a two-step trail (no change). The HUD showed health as plain red squares.
- Changed: health is now drawn as 7x6 pixel hearts with an ink outline and a highlight (dark when lost); on 1 HP the last heart beats in time with the existing heartbeat. `__blameDemo` no longer freezes the game, so it can be followed by `__sim`.
- Verified: HUD crop after a forced hit (4 full, 1 empty); full UI flow with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 60, 2026-10-23: dart impact sparks
- Audit: a dart hit only flashed the enemy and showed a number; nothing at the impact point.
- Changed: each dart hit kicks 2 warm spark pixels back along the dart's path (0.16s, full opacity at birth), budgeted to 4 impacts per frame so dart-heavy builds stay cheap.
- Verified: stress with fork+plasma+fission+hiccups at the 220 cap, warm run: 1.7ms update, 1.5ms draw, 82 live particles. A first try at 10 impacts x 3 sparks read 4 to 5ms, though part of that was the cold first run (added a performance rule). Full UI flow with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 61, 2026-10-23: kill counter pulse + log archive
- Changed: the HUD kill counter pops slightly bigger and flashes cream for 0.18s whenever the count changes, so kills register in the corner of your eye. Housekeeping: archived iterations 38 to 50 into `LOOP-log-archive.md` (it now holds 1 to 50); summary paragraph updated.
- Verified: full UI flow with no errors. Not verifiable here: how the pulse feels at speed.
- Next: balance and the day streak wait on Mathew.

### Iteration 62, 2026-10-23: R-7 rat scurry
- Changed: added a stride frame for Specimen R-7 (`en_2b`, feet rows shifted one pixel forward) and rats flip frames 10 times a second with their own phase, through the same frame-key path as the drone and crewman (hit flash and floor-3 rim work).
- Verified: frames side by side at 10x; floor-2 play with rats on screen and the full UI flow with no errors.
- Next: balance and the day streak wait on Mathew. Remaining single-frame enemies: blob, spitter, Supervisor, page swarm.

