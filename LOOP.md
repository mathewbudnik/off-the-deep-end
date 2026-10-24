# Off the Deep End: build loop

The working document for the self-improving build loop. Every iteration reads this file top to bottom, does exactly one iteration (below), and appends to the log at the end. This file is the memory between iterations: if it is not written here, the next iteration does not know it.

- Prototype source: `deep-end-daily.html` (single file, no build step)
- Published at: https://claude.ai/artifact/XG5Q8oyYBJUScpEykPRVhg (always republish the same file path so the link stays the same)
- Sprites: `sprites/` (cut from Gemini captures with `tools/cut_sprites.py`)
- Research playbook: https://claude.ai/artifact/9g66BhSZiwaFzVwjfbsMm6
- Full long-term spec (parked, for reference only): https://claude.ai/artifact/DjcuKfFsnEUvrW7LSUrVTT

## The game, in one paragraph

A 2-minute daily roguelite. You are a deadpan escaped octopus test subject in a sinking lab. Three floors of 40 seconds: move and dash, darts fire automatically. Before each floor you inject 1 of 3 serums from a daily batch that everyone shares. Every serum visibly mutates you and changes what your darts or dash DO. One attempt per day; the result is a share card of your mutant and how deep you got. Fast, loud, chaotic, funny. Built for phone and desktop.

## Design rules (non-negotiable; an iteration that breaks one is reverted)

1. The synergy IS the reward. Never award points or score for finding combos. A crazier run is the payoff.
2. Chaos the player causes is fun; chaos aimed at the player is not. No serum makes enemies stronger, hunts you, copies you, or yanks your body around. Cursed or side-effect serums may only inconvenience you in silly ways.
3. No ranked ladder, no global scores, no score competition. Sharing = your mutant + depth.
4. Player and player effects are warm (orange, red, pink, yellow, cream). Enemies and enemy attacks are cool (green, teal, cyan). Purple only for prismatic or abyssal magic.
5. Tone: silly dark comedy. The octopus is deadpan: unbothered, dry, mildly inconvenienced. Not happy, not smug, not Isaac-style heavy.
6. Minimal reading. Labels of 3 to 5 words; show effects on screen instead of describing them.
7. Uniqueness over familiar formats. If something reads as generic fantasy or a reskin, redo it.
8. A run stays about 2 minutes, 3 floors, 3 picks (Double Dose days: 4).

## Research tactics (the audit checklist)

Status: `todo`, `partial`, `done`. An iteration may only mark `done` after checking it in the running game.

| # | Tactic | What it means here | Status |
|---|---|---|---|
| 1 | Spin the vials before they land | Serum cards spin like a slot reel with rising pitch, lock in one at a time, rarest last | done |
| 2 | Rule-breaking tier | Before floor 3, one slot is always an Abyssal serum that breaks a rule | done |
| 3 | Change a verb, not a number | No "+X%" serums. Each changes what darts or dash do, visible within 1 second | done |
| 4 | Grow it on the body | Camera holds on the subject while the mutation grows in, wet pop sound | done |
| 5 | Three of a kind transforms | 3 serums from one set transform you (3 cephalopod serums = full octopus) | done |
| 6 | Hand-made pair reactions | ~10 serum pairs that react; first time one fires, its name fills the screen once | done |
| 7 | Hitstop on kills only | 2-frame freeze on kills, 6 on elite kills and reactions, shorter in crowds | partial |
| 8 | Juice the enemies | Squash on hit, eyes track you, shake only on chaos you cause | partial |
| 9 | End every floor on a peak | Spawn surge in the last 10 seconds of each floor | done |
| 10 | Side-effect serum | One per batch: huge buff plus a silly drawback that only affects you | done |
| 11 | Jackpot day | About 1 day in 8 is a Double Dose day: an extra pick | done |
| 12 | Name the day | Each batch has a name; share card shows the 2 serums you skipped | done |
| 13 | Share card teases | Silhouette of your mutant + depth bar; serum names hidden until tapped | done |
| 14 | Subject with an odd goal who reacts | Octopus wants its tank lid back; one deadpan line per serum and on death | done |

## Quality bar (audit these every iteration, score 1 to 5)

- **Looks fun and unique**: would a stranger screenshot it? Real sprites, readable at phone size, no plain circles left.
- **Every pick feels like an event**: you can see and hear the difference within 1 second of picking.
- **Energy**: floors escalate, end loud, and the screen gets wild by floor 3 with a good build.
- **Clarity**: you can always find yourself, enemy shots, and what is hurting you.
- **Performance**: no stutter on floor 3 with a strong build (check pooled counts and caps).
- **Daily hook**: the end screen makes you want to share and come back tomorrow.

## One iteration (do these in order)

1. Read this whole file. Read the last 3 log entries.
2. Audit: open the published game (or a local server with `?sim`), play or simulate a run, and score the quality bar. Note the single biggest gap.
3. Pick ONE item: the biggest gap from the audit, else the top `todo` tactic, else the top backlog item. Keep it to something finishable in one iteration.
4. Build it in `deep-end-daily.html`. Match the existing code style.
5. Verify: syntax check, then run the full flow with `?sim` (all 3 floors, result screen) and look at a screenshot. Check the design rules above.
6. If it works and breaks no rule: publish the same file path, update tactic statuses, add a log entry. If not: fix it or revert it, and log why.
7. Add anything new you noticed to the backlog.

## Testing harness

- Local server: the `daily` entry in `.claude/launch.json` serves this folder on port 8765. Open `http://localhost:8765/deep-end-daily.html?sim`.
- The browser pane runs throttled in the background, so never judge timing by watching it. Use the hooks (only exist with `?sim`):
  - `__sim(seconds, god, stopAtFloorTime)` fast-forwards with an autopilot that kites enemies and dashes when crowded. `god=true` keeps HP full. Returns floor, state, kills, hp, enemies, reactions seen, transformations.
  - `__pick(id)` pushes a serum onto the subject without its stat effects.
  - `__build([ids], floor=1)` applies serums exactly like real picks (stats, transformations) and starts a fresh floor 1. Use it to test any combo, then `__sim`.
  - `__drawSubject(ctx,x,y,scale,ids,time,fx,fy)` draws any mutation combo onto a canvas for a contact sheet.
  - Stress realistic builds (at most 4 serums: 3 picks plus a Double Dose pick). Bigger stacks are impossible in play.
  - `__stress([ids], frames)` fills floor 3 to the hard caps (220 enemies, 420 darts, unkillable) and returns average and worst update/draw ms per frame; `window.__worstAt` records what was on screen during the worst draw. Budget: average under 4ms each. Isolated 40 to 90ms spikes on random frames are background-pane GC noise; a spike that repeats on the same kind of frame is real.
  - `__sim` results include `cause` (last hit) and, if you set `window.__hits={}` first, a count of hits by source. A returned `state` of `intro` is the Supervisor card, not a death: step again before judging.
  - `__run([3 ids], seed)` plays a whole run like the real game (one pick before each floor, HP carries over, +1 HP per floor cleared) and returns how deep it got. Difficulty eval: run the 12 builds below on seeds 1, 2 and 3 (36 runs) and count reached floor 3 and cleared. Single seeds swing too much to tune from.
    Builds: plasma+fission+hiccups, rubber+ricochet+sonar, static+twitch+afterimage, ink+tentacle+suction, fork+necrotic+spore, plasma+rubber+inktent, twitch+fork+gravity, sonar+ink+split, hiccups+camo+echo, tentacle+spin+fork, necrotic+glass+plasma, afterimage+butter+gravity.
  - `__collapseAt(t)` freezes the floor-collapse transition at time t (0 to 1.4s) for a screenshot; `__sim` fast-forwards collapses.
  - Touch tests: dispatch `PointerEvent`s on `#cv` (pointerType 'touch', distinct pointerIds) and read `dashCd`/`joy` from one `__sim(0,true)` afterwards. `__sim` clears the joystick when it returns, so do not call it between touches.
  - `__ventDemo(floor)` freezes one enemy at a different stage of climbing out of each vent and returns the vent positions; crop around them to judge the spawn animation. Reload after; it leaves the game in a frozen state.
  - `__result(resultObject)` shows the result screen for any made-up result and returns its share text; use it to test result variants (near miss, escape, early death) without playing to them.
  - `__introAt(t)` freezes the Supervisor intro card at time t (0 to 1.6s) for a screenshot; reload after.
  - `__batch` is today's batch object (featured set, floors of offers, extra); `node tools/compare_days.js old.html new.html` checks a year of batches offline.
  - `__blameDemo()` makes the nearest enemy hit you (white blame ring, lost heart) without freezing the game; follow with `__sim`.
  - `__card(result)` returns the share card canvas for any result object.
  - `__music()` and `__sfx()` start audio and fire every music voice or sound effect once, returning counts; `__sim(0,true).music` reports the sequencer state.
  - `__fxSheet()` paints a contact sheet of explosion stages, shockwaves, enemy shots and a dart on the light and abyss floors. Hide `#ov` first; it stays up until reload. Use this to judge effects, since timed screenshots of the throttled pane miss them.
  - Console errors persist across reloads in the pane log; compare line numbers before blaming the current build.
- Benchmark: floor-1 survival for every single serum across 8 seeds (`__build([id],1,seed)` then 40 one-second `__sim(1,false)` steps): 184 runs, target above 90%. One seed per serum is too noisy to judge a change; results flip with any edit. Glass Bones may die later; that is its curse. The daily seed changes at midnight, so a serum that passes one day can fail the next; borderline serums need margin, not exact tuning. Track average enemies on screen as the energy number: strong builds should hold about 9 on floor 1.
- The browser caches the page: add a changing query like `?sim&v=5a` after every edit.
- Add `&jackpot` to the URL to force a Double Dose day.
- `localStorage.clear()` resets the one-attempt lock. Draft cards take about 1.4s to lock; wait for every `.card` to have `data-locked`.
- Sprites: `python3 tools/cut_sprites.py <capture.png> sprites/<prefix>_ <h1,h2,...>` then re-embed. The embedded data lives in the `SPR_SRC` object near the top of the script.

## Tuning rules learned

- A/B every balance change against a copy without it, on the big eval (184 floor-1 runs and 72 full runs). Small single-seed differences are noise. Put comparison copies in `sprites/` (served by the local server) and delete them after.
- Per-serum audit: put the serum first in `__run([x,a,b],seed)` with rotating partners over 8 to 16 seeds and compare average depth. Skip abyss serums in the first slot; they are floor-3 only in real play.
- The autopilot never dashes into enemies, so effects that need aimed dashes (Twitch rams) read as zero in the sim. Give such serums a payoff that works for any player too, instead of tuning the bot.
- An on-hit shove of nearby enemies made runs worse (floor-1 survival 96% -> 89%), even though it sounds player-friendly. Measure before keeping feel changes that touch balance.

- Since iteration 75 the `?sim` evals are fully deterministic: in test mode `Math.random` is seeded and reseeds with each `__run`/`__build` seed (and `clock` resets), and all audio draws from its own `sndRand` so real-time sound rate limits can't shift the game's random stream. Identical builds now give identical numbers, so any difference in an A/B is real. Baseline at iteration 75: 144-run eval 80.6% reach floor 3, 25.7% clear, 51,724 kills. Keep new sound code on `sndRand`, and never add calls to the seeded `spawnR` for cosmetics (it would shift every daily spawn).

- Spawn-rate tweaks move the clear rate in steps, not smoothly (floor 3 base 2.47 -> 27.1%, 2.51 and 2.53 -> 27.8%, 2.55 -> 22.9%): tiny changes reshuffle which runs survive. Scan a few values and take the closest, rather than interpolating.

## Art rules learned

- Detailed Gemini sprites do not survive shrinking to 20 to 30px (faces and features turn to mud; LANCZOS also bleeds the magenta background into edges). Ask for chunky sprites with big features, or keep code-drawn `bake()` sprites, which stay crisp. The original octopus and first enemy sheet worked because they were drawn simple.

- Everything drawn for the subject goes through `drawSubject`, which renders `drawSubjectRaw` into a 112px buffer at true pixel size, hard-snaps alpha, adds a 1px ink outline, and scales up crisp (about 0.1ms per subject). New mutations can be drawn with ordinary canvas paths in `drawSubjectRaw` and will come out as pixel art.

- Gemini sprites for 20 to 30px: ask for "chunky tiny pixel sprites shown at 24 pixels tall, big bold shapes, thick black outline, max 5 flat colors, no texture, huge eyes". That worked first try. Strip leftover magenta fringe after cutting (pixels with red and blue well above green -> ink).
- Judge enemy art in game on the real floors, not on the sheet: an enemy must not share a color family with the blobs, or crowds become unreadable.

- Persistent decals need a fade. Without one, 30 seconds of a strong build on floor 3 turns the center into a grey-green smear that competes with live enemies.

- Judge mutations at real game size (scale 1, about 28px tall), not on the big draft portrait. Anything drawn behind the body or under 3px vanishes in play.

- Audit daily variety offline, not just today's batch: `node tools/compare_days.js <old.html> <new.html>` rebuilds a year of batches from both files and reports dull days (no reachable pair reaction) and how many days changed. A seed change that alters good days resets what players already saw; avoid it.

- Ambient background particles must not use warm colors (they read as player darts); keep them dusty, cool or abyssal purple.

## Performance rules learned

- Never use `ctx.filter` per sprite during play. Bake variants once into canvases (see `rimOf`, `whiteOf`).
- Never draw text with `fillText` per frame for many items. Pre-render to cached canvases (see `numImg`).

- Run `__stress` twice and read the second result: the first run after a page load includes floor-3 art baking and JIT warm-up and reads 2 to 3 times slower.

- The game canvas caps its pixel ratio at 2: pixel art looks the same and 3x phones draw 55% fewer pixels. Don't remove the cap to "sharpen" things.

## Guardrails

- Never break the game: the full `?sim` flow must pass before every publish. If it fails twice, revert that change and log it.
- One published version per iteration at most. Always the same artifact URL.
- Never violate the design rules. Never revisit rejected directions: daily lake game, space theme, score modes or ladders, casino as the main hook.
- Gemini (in the user's existing Chrome tab only) may be used for new sprites, at most 2 image requests per iteration, always with the warm/cool rule and magenta background. Capture with screenshots only; never download files, never send messages anywhere else, never sign in or change settings.
- No money, no API keys, no new accounts, no installs beyond standard Python packages already present.
- Keep the single-file prototype under 1 MB. Sprites go in as data URIs.
- If an iteration would need a decision only the user can make (a new direction, cutting a design rule), stop, write the question in the "Questions for Mathew" section, and pick a different item.
- Stop the loop if: 3 iterations in a row fail verification, the published game is broken and cannot be fixed, or the user says stop.

## Direction change in progress (2026-10-24)

The polish loop is paused. Mathew wants a new core structure before more polish: a shared daily augment pool, a fast timed build at the start (pick a few augments from the pool for synergy), then endless tiers that ramp up (most players out by tier 2 or 3, strong builds go further). Goal: a quick, thought-provoking puzzle-roguelike with a real hook, where augments are easy to understand. Still being brainstormed; do not change the game until the design is written and approved.

Movement notes from Mathew's phone play (fix later, not now): the octopus glides (too much drift), and the floating joystick sits where your thumb hides the bottom of the screen.

## Questions for Mathew

- (Still open, more relevant now.) Strong builds clear floors 1 and 2 every time, while two weak builds reach floor 3 only 1 to 4 times in 12. More spawn pressure mostly punishes weak builds. Do you want a gentler game where most builds reach floor 3, or a harsher one where a weak draft ends early?
- How hard should a normal day be? Default the loop will assume until you answer: most players reach floor 3, about 1 in 4 clears it, and a great build clears it comfortably. Right now a mediocre build usually dies early on floor 2 or 3.

## Backlog

**Polish track (Mathew's order, 2026-10-23). Work top to bottom, one item per iteration, after finishing the iteration 13 leftovers.**

1. DONE (iteration 15, procedural): floor art per layer. Gemini art could still replace it later.
2. DONE (iteration 16): edge props per layer, baked into the floor.
3. DONE (iteration 17): lighting pass.
4. DONE (iteration 18): chaos decals.
5. DONE (iteration 31): chunky Gemini crewman and drone shipped; the page swarm keeps its code-drawn sprite on purpose (Gemini's blended into the blobs).
6. DONE (iteration 19): squash and stretch, idle breathing, death spin.
7. DONE (iteration 20): wall vents and per-type death pops.
8. DONE (iteration 21): floor collapse transition.
9. DONE (iteration 22): phone controls.
10. DONE Music loop per floor (iteration 23) and richer one-shot sound effects (iteration 26).
11. DONE Savable share image: mutant portrait, depth bar and batch name rendered to an image the player can long-press to save.

- DONE (iteration 25) Mutation art polish: Chromatophores and Spin Cycle
- DONE (iteration 31) Crewman and weld drone now use chunky Gemini art (`en_5`, `en_6`). The page swarm keeps its code-drawn pale-paper sprite: Gemini's green version blended into the blobs.
- Difficulty: at the default target as of iteration 12 (69% reach floor 3, 25% clear). Re-check after any balance change. Always on floor 2 deaths: rubber+ricochet+sonar, twitch+fork+gravity, afterimage+butter+gravity. Deaths happen within a single floor (extra floor-clear healing changed nothing), so look at in-floor damage: blob contact is the top source, then rats, drone lasers, crewmen, Supervisor spread
- Autopilot position, measured in iteration 49 (`__ppos`): 23% of the time within 40px of a wall, 3% in corners, 121px from center on average. Drifts but is not trapped. Left unchanged on purpose: every balance baseline was measured with this bot. Revisit only together with a difficulty retune (for example after Mathew answers the difficulty question), and re-measure all baselines in the same iteration.
- Sound pass by ear is impossible here; keep volumes low and note it for Mathew

## Log

(newest last; one entry per iteration: date, what changed, audit scores, what's next)


### Iterations 1 to 62 (archived in `LOOP-log-archive.md`)
Built the v3 game and its systems (serums as verbs, sets and transformations, 12 reactions, abyssal slot, jackpot days, spawn director, vents, decals, lighting, collapse transition, phone controls, music and sound, share card), tuned difficulty with the A/B eval, buffed the weakest serums, replaced the crewman and drone with Gemini art, added the countdown and escape finale, then (38 to 50) polished every screen, fixed small-screen and landscape layouts, guaranteed a reachable reaction every day, and added share, near-miss, floor names and the Supervisor intro, then (51 to 62) fixed small and landscape screens, added hit rings, firing voices, audio pause, ambient floor life, shadows, pixel hearts, impact sparks, a kill-counter pulse and step frames. Read the archive only when a past decision needs its details.

### Iteration 63, 2026-10-23: spitter waddle
- Changed: added a step frame for the spitter flask (`en_3b`, left leg lifted one pixel) and spitters alternate frames 7 times a second with their own phase, via the shared frame-key path.
- Verified: frames side by side at 10x; floor-3 play with spitters and the full UI flow with no errors.
- Next: balance and the day streak wait on Mathew. Still single-frame: blob (already squashes), Supervisor, page swarm (already flutters).

### Iteration 64, 2026-10-23: Supervisor stomp
- Changed: added a stomp frame for the Supervisor (`en_4b`, left leg lifted one pixel) alternating 4 times a second (slow and heavy), via the shared frame-key path, so its floor-3 rim and hit flash work.
- Verified: floor-3 play past the Supervisor's 16s entrance and the full UI flow with no errors.
- Every walking enemy now has a step frame; blob and page swarm already move through squash and flutter.
- Next: balance and the day streak wait on Mathew.

### Iteration 65, 2026-10-23: dash afterimages
- Audit: a dash left only one 3px orange dot per frame.
- Changed: the dash path is recorded, and two fading afterimages of the octopus (with its mutations) trail it for 0.2s; the body stretches about 18% along the dash direction while dashing. New freeze hook `__dashDemo()`.
- Verified: frozen mid-dash frame (two ghosts plus stretched body); stress 2.3ms update, 1.3ms draw (warm run); full UI flow with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 66, 2026-10-23: reveal fanfare
- Audit: tapping the silhouette on the result screen (the payoff of a run) only swapped the image and text.
- Changed: the first tap now plays the rarest card-lock sound plus a two-note rise, and the portrait and nickname pop (scale and a slight wobble, 0.45s; off under reduced motion). Later taps don't replay it.
- Verified: reveal through `__result` (classes and animation applied, nickname shown, share card built); full UI flow with no errors. Not verifiable here: how the chime sounds.
- Next: balance and the day streak wait on Mathew.

### Iteration 67, 2026-10-23: regression checkpoint (no publish)
- After iterations 52 to 66 (hit ring, firing voices, audio pause, ambient particles, shadows, hearts, sparks, kill pulse, step frames, dash afterimages, reveal fanfare): floor-1 benchmark 152/152 survived; 12/12 reactions; 4/4 transformations; 144-run eval 81% reach floor 3, 31% clear (within noise of 79%/29%); stress warm run 2.7ms update, 1.3ms draw, worst 6.8ms. No regressions, nothing to change.
- Next: balance and the day streak wait on Mathew.

### Iteration 68, 2026-10-23: deadpan blink
- Changed: the octopus blinks every 4.3s for 0.13s: body-colored lids with a dark line over the two eye patches (sprite pixels x 14-17 and 21-24, rows 14-15), drawn inside the sprite's own transform so it mirrors and scales with it. Idle frame only (the walk frame's eyes sit elsewhere); not on silhouettes. Shows everywhere the subject is drawn (title tank, draft cards, play).
- Verified: open vs blink side by side at 3x; full UI flow with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 69, 2026-10-23: Supervisor footsteps
- Changed: while the Supervisor is alive, each planted foot (every other step frame, 2 per second) plays a low sine thud, so its stomp is heard as well as seen. No screen shake (shake stays reserved for chaos you cause).
- Verified: floor 3 with audio on past the Supervisor's entrance, no errors; full UI flow with no errors. Not verifiable here: how the thud sounds under the music.
- Next: balance and the day streak wait on Mathew.

### Iteration 70, 2026-10-23: phone fill-rate
- Audit: the game canvas used the full device pixel ratio, so 3x phones drew about 1260x1890 pixels every frame for chunky pixel art.
- Changed: the game canvas caps its pixel ratio at 2 (previews unchanged). With a faked 3x screen the canvas stays 848x1268 instead of 1260x1890, 55% fewer pixels per frame, with no visible difference (the world-to-screen scale was already non-integer).
- Verified: faked 3x resize test; full UI flow with no errors. Not verifiable here: frame rate on a real 3x phone.
- Next: balance and the day streak wait on Mathew.

### Iteration 71, 2026-10-23: menus save battery
- Audit: on the title, draft and finished result screens the arena kept redrawing at 60fps behind a 90%-opaque menu.
- Changed: while a menu covers the arena (title, draft, result after the death spin or escape finale), the arena redraws at 10fps; gameplay, intro, collapse, death spin and escape stay full rate. Card and portrait previews are painted separately and stay smooth.
- Verified: title, draft and result screens render; full UI flow (this seed cleared floor 3, so the escape path ran) with no errors. Not verifiable here: real battery savings.
- Next: balance and the day streak wait on Mathew.

### Iteration 72, 2026-10-23: boss pulse in the music
- Changed: while the Supervisor is alive (and the game is in play), the floor-3 music adds a low sine pulse plus a soft octave on every beat; it drops out when the Supervisor is fired.
- Verified: notes scheduled per 2 real seconds on floor 3 went from 4 before the Supervisor to 9 with it alive; full UI flow with no errors. Not verifiable here: how it sounds in the mix.
- Next: balance and the day streak wait on Mathew.

### Iteration 73, 2026-10-23: loop document upkeep (no publish)
- Archived iterations 51 to 62 into `LOOP-log-archive.md` (now 1 to 62) and refreshed the summary paragraph. Documented the five test hooks that were missing from the harness section (`__batch`, `__blameDemo`, `__card`, `__music`, `__sfx`). No game change.
- Next: balance and the day streak wait on Mathew.

### Iteration 74, 2026-10-23: blob size variety
- Changed: blobs are drawn at 90 to 112% size (cosmetic; hitbox unchanged), derived from each blob's existing phase value so no seeded randomness is consumed and daily spawns are unchanged. Floor 1 crowds no longer look copy-pasted.
- Verified: floor-1 screenshot; 144-run eval 81% reach floor 3 (identical), 27% clear (31% last time; within the unseeded noise, now documented in the tuning rules); full UI flow with no errors.
- Next: balance and the day streak wait on Mathew.

### Iteration 75, 2026-10-23: deterministic test evals
- Problem: the eval wobbled about 4 points between identical builds, too noisy for precise balance work.
- Found three causes: unseeded `Math.random` in gameplay, the global `clock` carrying between runs, and sounds drawing random numbers only when their real-time rate limits allowed (so wall-clock timing shifted the random stream mid-run).
- Changed (test mode only for the first two): `Math.random` is seeded per `__run`/`__build` seed, `clock` resets with it, and all audio now uses its own `sndRand`. The real game plays exactly as before.
- Verified: the same build run 4 times gives identical results (was 5 different kill counts); the full 144-run eval twice in a row gives identical numbers (80.6% / 25.7% / 51,724 kills); full UI flow with no errors.
- Next: balance and the day streak wait on Mathew; any future balance A/B can now detect small differences.

### Iteration 76, 2026-10-23: exact serum audit, Fission buff
- Deterministic per-serum audit (16 runs each, serum first), average depth: glass 2.25 (curse, intended), fission 2.44, suction 2.63, tentacle 2.75, hiccups 2.75, afterimage 2.81, fork 2.88, camo 2.94, rubber 2.94, spore 2.94, butter 3.00, ink 3.06, twitch 3.13, necrotic 3.13, static 3.19, spin 3.25, plasma 3.38, sonar 3.44, ricochet 3.50. Mean 2.97.
- Changed: Fission (weakest non-curse) now makes 75% of kills explode (was 50%) before its usual splitting.
- Exact A/B: Fission 2.44 -> 2.81 (reached floor 3 6 -> 12 of 16); 144-run eval 80.6%/25.7% -> 79.9%/25.7% (no overall shift); stress plasma+fission+hiccups+fork 3.35ms update, 1.39ms draw. Full UI flow with no errors.
- Next: balance target and the day streak wait on Mathew. Remaining spread is 2.6 to 3.5 outside the curse.

### Iteration 77, 2026-10-23: Suction Cups trial, reverted (no publish)
- Tried raising Suction Cups' hold from 0.9s to 1.3s. Exact A/B: Suction average depth 2.63 -> 2.63 (floor 3 8 -> 9, clears 2 -> 1), eval clear rate 25.7% -> 27.8%. Holding longer isn't what Suction lacks, so reverted. If it needs help later, try damage on stuck enemies instead (Shrapnel Drill already rewards it with Fork).
- Next: balance target and the day streak wait on Mathew.

### Iteration 78, 2026-10-23: Suction Cups stick-and-burst
- Changed: an enemy already stuck by Suction Cups takes 50% more damage from darts.
- Exact A/B: Suction average depth 2.63 -> 2.75 (floor 3 8 -> 10 of 16); 144-run eval 79.9%/25.7% -> 79.9%/28.5% (clears up, mostly the ink+tentacle+suction build). Kept for the readable payoff. Full UI flow with no errors.
- Drift note: the eval clear rate is now 28.5% against the 25% default; once Mathew sets the difficulty target, one global spawn-pressure tweak (floor 3) can absorb it.
- Next: balance target and the day streak wait on Mathew.

### Iteration 79, 2026-10-23: floor-3 pressure back to the default target
- The serum buffs had pushed the eval clear rate to 28.5% against the 25% default. Floor 3 decides clears, so only floor 3's base spawn rate moved: 2.4 -> 2.55 (scanned 2.47, 2.51, 2.53, 2.55; response is stepped).
- Result (deterministic): 79.9% reach floor 3 (unchanged), 22.9% clear (closest to 25% of the values scanned). Stress 3.3ms update, 1.5ms draw. Full UI flow with no errors.
- Next: balance target and the day streak wait on Mathew.

### Iteration 80, 2026-10-23: abyss serum audit (no publish)
- Each abyss serum as the floor-3 pick after rotating non-abyss partners, 48 deterministic runs each; clears among runs that reached floor 3: Split 5/40 (12%), Pocket Void 4/40 (10%), Hollow Echo 3/40 (7%), Library Ink 2/40 (5%). Samples too small to separate; no outlier, no change. The weak eval builds that end in Pocket Void are weak because of their first two picks.
- Finding: random serum pairs clear floor 3 only about 9% of the time, while the eval's curated, synergistic builds clear about 23%. Synergy carries runs, as rule 1 intends.
- Next: balance target and the day streak wait on Mathew.
