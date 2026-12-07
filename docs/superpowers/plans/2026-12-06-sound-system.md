# Sound System ("heard through your helmet") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Daily Lab's single-oscillator blips with a layered underwater sound system: three buses (suit, water, lab), shared building blocks, a recipe for every sound, a live muffle, a lab ambience, rationed breathing and enemy voices.

**Architecture:** Sounds become data. Building blocks (`thump`, `click`, `bubbles`, ...) return plain *voice specs*; a recipe per sound combines blocks into a voice list; one renderer turns voice specs into WebAudio nodes on the right bus. Specs are pure and testable in Node with a seeded rng; only the renderer and chain touch WebAudio. `src/audio.js` keeps its public API (`playHit()`, `playCue(name)`, ...) so callers in `main.js` and `ui/` barely change.

**Tech Stack:** plain ES modules, WebAudio (BiquadFilter, ConvolverNode, DynamicsCompressor, OscillatorNode, AudioBufferSource), `node --test`.

**Spec:** `docs/2026-12-06-sound-direction.md` (approved by Mathew 2026-12-06).

## Global Constraints

- Work in the worktree `/Users/mathewbudnik/daily-lab-worktrees/sound`, branch `feat/sound`. Never stash, reset or switch branches in the main checkout. Stage explicit paths only. Don't push.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Node: `export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"`. Gates after every task: `node --test` and `node tools/sim-version.mjs --check`, both green.
- Audio stays out of the sim: no file under `src/sound/` is imported by `world.js`, `combat.js`, `waves.js` or anything they import. No new fields on `world.events`.
- No new npm dependencies. No downloads at start-up; the texture kit (Task 10) loads after the first screen.
- Reward cues are lab machinery, never jingles; the `audio/sting-*.m4a` files stay unplayed (existing test "reward cues play the dry lab phrases, never the jingle stings").
- Readability: every combat recipe (dart, rifle, shotgun, sniper, pistol, hit, crit, kill) contains a `click` voice on the suit bus with attack ≤ 0.003 s.
- Information carried by pitch stays: Bloodrush cut climbs `RUSH_PITCH_STEP` per link capped at `RUSH_PITCH_TOP`; chain-up climbs 3 semitones per stage; reel lock climbs a fourth per card; reel tick rises with progress; sniper bolt clacks land at `bolt.at` and `bolt.at + bolt.dur * 0.75`.
- Mute game audio before any browser test; leave the tab blank after.

## Review Focus

1. **Dense combat** (burst pistol plus fire-rate items, 20+ kills a second, chained blasts): node count must stay bounded; expect no crackle or runaway CPU. Test in Task 2: 500 rapid renders keep active voices ≤ `MAX_VOICES`.
2. **Muffle stuck after death or a new run:** the next run must start clear. Test in Task 6: `muffleTarget` of a fresh fight world is 0, and `setMuffle` after a restart reaches it.
3. **Mute and the volume sliders must silence every new bus**, ambience and breathing included. Test in Task 4 and Task 7.
4. **Pre-gesture, suspended or muted context creates no nodes** (existing tests keep passing, extended to recipes). Test in Task 4.
5. **A browser missing ConvolverNode or DynamicsCompressor** (or one that throws on creation) must still play sound, dry. Test in Task 1 with a fake context lacking `createConvolver`.

---

## File map

| File | Responsibility |
|---|---|
| Create `src/sound/chain.js` | buses: `suit`, `water`, `lab`, into the existing effects gain, then a compressor; the water low-pass and the live muffle; the music low-pass; the generated metal impulse |
| Create `src/sound/blocks.js` | building blocks returning voice specs (pure) |
| Create `src/sound/render.js` | voice spec → WebAudio nodes on a bus; voice cap; node cleanup |
| Create `src/sound/recipes.js` | `RECIPES`: one recipe per sound (pure) |
| Create `src/sound/ambience.js` | lab bed and breathing schedulers (pure decisions, renderer does the sound) |
| Create `src/sound/textures.js` | Task 10: texture kit loader and sample voices |
| Modify `src/audio.js` | build the chain in `initAudio`; `play*` bodies call `this.voice(name, opts)`; remove `blip`/`noiseHit` once unused; `setMuffle`, ambience hooks |
| Modify `src/main.js` | feed muffle, ambience mode, spawn diff and kill types to audio each frame |
| Modify `src/dispense-audio.js` | Task 11: route onto shared buses |
| Create `sound-test.html`, `src/sound/test-page.js`, `src/sound/measure.js` | a page with a button per recipe, a muffle slider and an offline measure table (peak, loudness, phone-band energy) |
| Tests: `tests/sound-chain.test.js`, `tests/sound-blocks.test.js`, `tests/sound-recipes.test.js`, `tests/sound-ambience.test.js`; update `tests/audio.test.js` |

## Voice spec (the contract every task shares)

```js
// One sound source with its own envelope, routed to a bus. Every voice also carries
//   tag: the block that made it ("thump", "click", "bubbles", "fizz", "ring", "groan", "ping", "whoosh", "tone")
//   pri: 0 texture (drops first), 1 body, 2 must-play (hurt, heartbeat, cues, UI: never dropped)
{ kind: "osc", wave: "sine"|"triangle"|"square"|"sawtooth", from: Hz, to: Hz, at: s, dur: s,
  peak: 0..1, attack: s, bus: "suit"|"water"|"lab", detune?: cents, tag, pri }
{ kind: "noise", filter: "lowpass"|"bandpass"|"highpass", freq: Hz, to?: Hz, q: number,
  at: s, dur: s, peak: 0..1, attack: s, bus, tag, pri }
{ kind: "sample", name: string, rate: number, at: s, peak: 0..1, bus, tag, pri, fallback: Voice[] } // Task 10
```

Envelope for all: 0 at `at`, linear to `peak` by `at + attack`, exponential to 0.0001 by `at + dur`. A voice with `peak <= 0` or `dur <= 0` is dropped. Blocks set `pri` 0 on texture voices (bubbles, fizz) and 1 otherwise; a recipe may raise its voices to 2 with a helper `must(voices)`.

**Voice budgets:** each recipe stays within its budget, asserted in tests: `boom` ≤ 14 voices, `layerBreak`/`cue.entrance`/`cue.kill`/`death` ≤ 16, every shot and `hit`/`crit`/`kill`/`hurt` ≤ 5, everything else ≤ 8.

**Phone speakers:** small speakers play almost nothing below ~150 Hz, and Mathew tests through a phone link. Every block whose body is below 150 Hz (`thump`, `groan`, the heartbeat, boss presence) also emits a harmonic voice between 150 and 500 Hz carrying the same envelope, so the punch survives on a phone.

---

### Task 1: The chain

**Files:** Create `src/sound/chain.js`; Test `tests/sound-chain.test.js`.

**Interfaces:**
- Produces: `createChain(ctx, out, music) -> { suit, water, lab, musicIn, setMuffle(m, seconds), muffle }` where `out` is the existing effects gain (`sfxBus`) and `music` the existing `musicBus`. `suit`, `water`, `lab` are GainNodes to connect voices to. `musicIn` is a low-pass (cutoff `musicCutoff(muffle)`) feeding `music`; the music element connects to it.
- Produces: `muffleCutoff(m: 0..1) -> Hz`, exponential from `WATER_OPEN_HZ = 3200` at m=0 to `WATER_CLOSED_HZ = 160` at m=1. `musicCutoff(m)`: 20000 at m≤0.2, down to 400 at m=1.
- Produces: `metalImpulse(sampleRate, seconds = 1.6, rng) -> [Float32Array, Float32Array]`: decaying noise times a sum of inharmonic modes (ratios 1, 2.76, 5.40, 8.93 over a 180 Hz base), exponential decay to −60 dB at `seconds`.

Routing: `suit → out`; `water → lowpass(muffleCutoff) → out`, plus `water → 0.18 send → lab`; `lab → convolver(metalImpulse) → out`; `out → DynamicsCompressor(threshold −14, ratio 6, attack 0.003, release 0.25) → destination` (the compressor goes between the existing `sfxBus` and `destination`, so mute and the effects slider still act before it).

- [ ] **Step 1: Write failing tests**: `muffleCutoff(0) === 3200`, `muffleCutoff(1) === 160`, monotonic decreasing at 0, .25, .5, .75, 1; `musicCutoff(0) === 20000`, `musicCutoff(1) === 400`; `metalImpulse(8000, 1, seededRng)` returns two arrays of length 8000 whose last 10% has peak abs < 0.002 and first 10% > 0.1; with a fake context (extend `withBrowser`'s FakeCtx with `createBiquadFilter`, `createConvolver`, `createDynamicsCompressor`, `createBuffer`), `createChain` connects `suit` to `out`, water through a filter whose frequency is 3200; `setMuffle(1, 0.5)` schedules the filter to 160 by `currentTime + 0.5`. **Review focus 5:** a FakeCtx without `createConvolver` and one whose `createDynamicsCompressor` throws: `createChain` still returns buses and `lab` connects straight to `out`, `out` to destination.
- [ ] **Step 2: Run** `node --test tests/sound-chain.test.js` → FAIL (module missing).
- [ ] **Step 3: Implement** `src/sound/chain.js` to the interfaces above. Use `setTargetAtTime`-free scheduling (`cancelScheduledValues` then `setValueAtTime` + `exponentialRampToValueAtTime`) so the fake can see it.
- [ ] **Step 4: Run** the test → PASS; run both gates.
- [ ] **Step 5: Commit** `git add src/sound/chain.js tests/sound-chain.test.js` — `feat(sound): three-bus chain with live water muffle and metal room`.

### Task 2: Renderer with voice cap

**Files:** Create `src/sound/render.js`; Test in `tests/sound-chain.test.js`.

**Interfaces:**
- Consumes: chain buses from Task 1.
- Produces: `createRenderer(ctx, buses, { noiseBuffer }) -> { play(voices, at = ctx.currentTime), active }`, `MAX_VOICES = 48`, `HARD_CAP = 64`. Never cut sounding voices. When `active` ≥ `MAX_VOICES`, incoming pri 0 and 1 voices are skipped; pri 2 voices still render up to `HARD_CAP`. When `active` ≥ 32, incoming pri 0 voices are already skipped (textures thin out first). `active` falls as each source's `onended` fires, which also disconnects its nodes. Noise voices use one shared 1 s noise buffer from a seeded LCG (as `noiseHit` does today) started at a varying offset.

- [ ] **Step 1: Failing tests:** an osc voice `{wave:"sine",from:200,to:50,at:0.1,dur:0.3,peak:0.2,attack:0.002,bus:"water",tag:"tone",pri:1}` played at `currentTime = 4` makes one oscillator starting at 4.1, stopping at 4.4, frequency set 200 then exp-ramp to 50, envelope events `set 0 @4.1`, `linear 0.2 @4.102`, `exp 0.0001 @4.4`, connected to `buses.water`; a noise voice makes a buffer source → biquad (type/freq/Q as given) → gain → bus; a voice with `peak: 0` makes no node; `onended` disconnects every node of that voice and lowers `active`. **Review focus 1:** 500 single pri-1 `play` calls without `onended` leave exactly `MAX_VOICES` sources; with the cap full of pri 0/1 voices, a pri 2 voice (as `hurt` and `cue.beat` use) still renders; at 32 active a pri 0 voice is skipped and a pri 1 voice is not.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS; gates.
- [ ] **Step 5: Commit** — `feat(sound): voice renderer with a 48-voice cap`.

### Task 3: Building blocks

**Files:** Create `src/sound/blocks.js`; Test `tests/sound-blocks.test.js`.

**Interfaces:** each block is `(opts, rng) -> Voice[]`, `rng` a `() => [0,1)`; every result is offset by `opts.at ?? 0`; `opts.gain ?? 1` scales every peak.
- `thump({ size: 0..1 })` — water bus; sine from `90 - 50*size`·1.6 down to `90 - 50*size` (so size 1 is lower), dur `0.12 + 0.35*size`, plus a lowpass noise puff (freq 400 − 250·size, dur 0.06 + 0.1·size). Bigger is lower and longer (rule 2).
- `click({ bright: 0..1 })` — suit bus; bandpass noise at `2200 + 2800*bright`, q 1.5, dur 0.012–0.02, attack 0.001.
- `bubbles({ count, size: 0..1, spread: s })` — water bus; `count` sine chirps, each a Minnaert bubble: start pitch `f = 300 + 1700*(1-size)*(0.6+0.8*rng())`, rising to `f * (1.6 + 0.8*rng())` over `dur = 0.02 + 0.05*size`, attack 0.001, random `at` within `spread`, peak scaled down for later bubbles.
- `fizz({ dur, freq = 3500 })` — water bus; highpass noise crackle: 2–3 noise voices with high Q bandpass at scattered `at` across `dur` (cheap stand-in for a crackle; the texture kit's real fizz replaces it in Task 10). Cavitation.
- `ring({ pitch = 180, dur = 1.2 })` — lab bus; 3 sine partials at ratios 1, 2.76, 5.4 with peaks 1, 0.5, 0.25 (× gain), slow decay; each detuned ±8 cents by rng. The metal tail.
- `groan({ pitch = 55, dur = 1.5 })` — lab bus; two sawtooth voices `pitch` and `pitch*1.01` sliding down 15%, lowpass via low peak; attack 30% of dur. Hull under load.
- `ping({ pitch = 1400, echo = true })` — suit bus; sine at `pitch`, dur 0.18, attack 0.002; `echo` adds a copy on the water bus at 0.22 s, peak 0.35×, an octave lower. Sonar.
- `whoosh({ dur = 0.25, from = 300, to = 1400 })` — water bus; bandpass noise sweeping `from → to`.

- [ ] **Step 1: Failing tests** (seeded rng): every voice carries the block's name as `tag`; bubbles and fizz voices have `pri` 0, the rest 1; `thump` and `groan` each include a voice whose pitch sits within 150–500 Hz (phone speakers); `bubbles({count: n})` returns at most `n` voices and `fizz` at most 3; `thump({size:1})` lowest `from` < `thump({size:0})` lowest `from` and its dur longer; `click` is one suit voice with attack ≤ 0.003; `bubbles({count:5,size:.5,spread:.2})` gives 5 water osc voices whose `to > from` and all `at` within [0, 0.2]; `ring` voices are all on `lab`; `ping({echo:true})` has a suit voice and a later water voice; every voice of every block passes `isVoice(v)` (export a validator from `blocks.js`: known kind, bus in the three, finite positive `dur`, `peak` in (0,1]); `opts.at` offsets every voice; same seed → identical output.
- [ ] **Step 2–4:** run FAIL, implement, run PASS, gates.
- [ ] **Step 5: Commit** — `feat(sound): building blocks (thump, click, bubbles, fizz, ring, groan, ping, whoosh)`.

### Task 4: Milestone 1 — the explosion and the core combat sounds, a test page, then stop for Mathew

**Files:** Create `src/sound/recipes.js`, `sound-test.html`, `src/sound/test-page.js`, `src/sound/measure.js`; Modify `src/audio.js`; Test `tests/sound-recipes.test.js`; update `tests/audio.test.js` only where the six sounds below are pinned.

**Interfaces:**
- Produces: `RECIPES: Record<string, (opts, rng) -> Voice[]>`; this task adds `boom {size=1}`, `shot.dart`, `hit`, `crit`, `kill {type}`, `hurt`. Task 5 adds the rest under the same contract.
- Signature sound `boom`: `thump({size})` + `bubbles({count: 5, size: .7, spread: .45})` + `fizz({dur: .3})` + `ring({pitch: 140, at: .05})` and a low-passed boiling rush, ≤ 14 voices; the audio layer keeps the music duck `0.5, 0.3` and adds a retrigger guard: at most one boom per 0.08 s.
- `kill {type}` per enemy type: swarmer = small dry pop + 3 tiny bubbles; spitter = wet gulp (low sine up-chirp) + bubbles; puffer = creak (short groan at 220) then a bubble rush; eel = falling buzz (sawtooth 900→200, water) + fizz; boss/elite/unknown = the generic kill. `type` comes from `w.events.kills[i].type` (already in the sim); `main.js` passes the first kill's type.
- `hurt`: helmet impact (thump on the suit bus) + a short gasp (bandpass noise swell, suit); all voices `pri` 2.
- In `audio.js`: in `initAudio` build `createChain(audioCtx, sfxBus, musicBus)` and `createRenderer`; connect the media element source to `chain.musicIn` instead of `musicBus`. Add `voice(name, opts)` on the instance: guard as `blip` does (ctx, muted, unlocked), pick `RECIPES[name]`, render with `Math.random`. `playBoom`, `playHit`, `playCrit`, `playKill(type)`, `playHurt` and the dart branch of `playShoot` call it; keep `soundThrottle` gating for hit/kill/crit (shared 50 ms) and the per-weapon shot gaps. Every other sound stays on `blip` for now.
- `measure.js` (browser only): `measureRecipe(name, opts, { rapid = 0 }) -> Promise<{ peak, rms, low, phone, high }>`: renders the recipe through a fresh chain in an `OfflineAudioContext` (2 s, 44.1 kHz) with the effects gain at `SFX_GAIN`; `rapid` repeats it at that rate per second; `low` = RMS below 150 Hz, `phone` = 150–2000 Hz, `high` above 2000 Hz (biquad split in the offline graph).
- Test page: one button per `RECIPES` key, opts controls (size, enemy type), a muffle slider, a "rapid fire" toggle at 14/s, and a "measure all" button printing the `measureRecipe` table. Starts silent until a click; not linked from the game.

- [ ] **Step 1: Failing tests** in `tests/sound-recipes.test.js` (seeded rng, `isVoice` on every voice), for the six recipes:
  - each returns ≥ 2 voices and stays within its voice budget;
  - **rule 1:** each has a water voice tagged `bubbles`, `fizz` or `thump` besides any tone (no single-tone sounds);
  - **readability:** `shot.dart`, `hit`, `crit`, `kill` each have a suit-bus voice with attack ≤ 0.003;
  - **rule 2:** lowest osc pitch of `boom` < that of `hit`; `boom` total length > `hit`'s;
  - **rule 3:** `boom` has a lab-bus voice;
  - **rule 4:** `crit` has ≥ 4 voices tagged `bubbles` and no suit osc with `to > 1500`;
  - `hurt` voices are all `pri` 2;
  - `kill {type}` differs between swarmer, spitter, puffer and eel for the same seed.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** the six recipes and the `audio.js` wiring; update the `audio.test.js` tests that pin these six (hit/kill/crit/hurt no-op without context stays). **Review focus 3 & 4:** muted (live and persisted), pre-gesture and suspended contexts create no sources for these recipes; `setMix({sfx:0})` writes 0 to the effects gain every bus feeds.
- [ ] **Step 4: Run** `node --test` and `node tools/sim-version.mjs --check` → PASS.
- [ ] **Step 5: Build the test page**; serve the worktree (`.claude/launch.json` in the worktree, `python3 -m http.server 8816`), open it in the browser pane, run "measure all", read the table. Pass: every peak < 1.0 including `boom` at rapid 14/s and `shot.dart` at rapid 14/s; `boom` has the highest RMS; every recipe's `phone` band holds ≥ 25% of its energy (phone speakers). Tune recipe numbers until it passes; check the console has no errors; leave the tab blank.
- [ ] **Step 6: Commit** — `feat(sound): the explosion and core combat in the helmet, with a sound test page`.
- [ ] **Step 7: Stop.** Give Mathew a way to hear it on the device he plays on (a tunnel link to port 8816 if he listens on his phone), and ask for his ear pass. Fold his notes into recipe numbers before Task 5. If he rejects the direction, stop the plan here.

### Task 5: Every other sound

**Files:** Modify `src/sound/recipes.js`, `src/audio.js`; Test `tests/sound-recipes.test.js`; update `tests/audio.test.js`.

**Interfaces:** adds, under Task 4's contract (values from spec §6, tuned with Task 4's measure table):
  - Shots: `shot.rifle`, `shot.shotgun`, `shot.sniper {bolt}`, `shot.pistol {burst}`.
  - Combat: `dash`, `rushCut {link}`, `chainUp {stage}`, `chainBreak`, `layerBreak`.
  - World: `podWarn`, `podLand`, `grateThud`, `grateBurst`, `prop {type}` (plate, crystal, sac, box, crate), `death`.
  - Cues (all `pri` 2): `cue.clear`, `cue.pick`, `cue.level`, `cue.tell`, `cue.beat`, `cue.warning`, `cue.entrance`, `cue.drum`, `cue.kill`.
  - Suit (all `pri` 2): `ui.press|open|close|page|tick|clunk|stamp`, `reelTick {progress, locked}`, `reelLock {index}`, `word {tone}`, `stamp`, `cryoOpen`, `cryoClose`.
- `death`: suit crack (click bright 1 + square 600→80 suit) + bubble rush + ring; the audio layer calls `setMuffle(1, 1.0)` once Task 6 lands.
- `playCue(name)` renders `cue.<name>` (keep the drum skip under boss tracks and the kill/warning ducks); `playUi(name)` renders `ui.<name>`. Then delete `blip`, `noiseHit`, `UI_SOUNDS`, `CUE_PHRASES` unless a caller still needs one.

- [ ] **Step 1: Failing tests:** every key exists, ≥ 2 voices, within budget; rule 1 for every recipe except `ui.*`, `reelTick`, `reelLock`, `stamp`, `word`; readability for every `shot.*`; rule 3 for `podLand`, `layerBreak`, `cue.entrance`, `death`; every `ui.*`, `reelTick`, `reelLock`, `stamp`, `word` voice on the suit bus; pitch information: highest pitch of `rushCut` rises with link 0..8 and is equal at 8 and 12; `chainUp` rises with stage; `reelLock` rises with index; `reelTick` rises with progress and `locked` is higher; `shot.sniper {bolt:{at:.3,dur:.4}}` has suit voices at 0.3 and 0.6.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement**; rewrite the remaining `audio.test.js` tests that pin the old node graph (`ctx.gains[1].connections` to destination, oscillator counts for reel/prop/word) to pin the new contract: right bus, bounded envelope releasing to silence, nodes disconnect on ended, pitch rules. Keep every behavioural test (mute, gestures, suspended context, music tracks, ducks, stings unfetched, drum skip) unchanged in meaning.
- [ ] **Step 4:** gates PASS; "measure all" on the test page passes Task 4's thresholds for every recipe.
- [ ] **Step 5: Commit** — `feat(sound): every sound rebuilt as layered underwater recipes`.

### Task 6: Live muffle from the game state

**Files:** Modify `src/sound/chain.js` (pure helper), `src/audio.js`, `src/main.js`; Test `tests/sound-chain.test.js`.

**Interfaces:** `muffleTarget({ state, hp, dying, warning }) -> 0..1`: fight with hp ≥ 2 → 0; hp ≤ 1 (last heart) → 0.45; boss warning window → 0.6; dying → 1. Exported `setMuffle(m, seconds)` on the audio module forwards to the chain. `main.js` calls it each frame from the world (`w.state`, `w.player.hp`, death sequence, the same `warning` test `soundCues` uses), only when the target changes, with 0.4 s ramps (1.0 s into death).

- [ ] **Step 1: Failing tests:** the four targets above; **review focus 2:** a fresh `createWorld` fight state gives 0, and after `setMuffle(1)` then a new run, the next frame's target is 0 and the filter is scheduled back to 3200.
- [ ] **Step 2–4:** FAIL, implement, PASS, gates.
- [ ] **Step 5: Commit** — `feat(sound): water and music muffle follow last heart, boss warning and death`.

### Task 7: Lab ambience bed

**Files:** Create `src/sound/ambience.js`; Modify `src/audio.js`, `src/main.js`; Test `tests/sound-ambience.test.js`.

**Interfaces:** `nextAmbient(mode, rng) -> { delay: s, recipe: string, opts }` with modes `menu` (sparse: one event per 8–16 s), `run` (one per 4–10 s), `preBoss` (one per 2–5 s, groans weighted ×3). Recipes added to `RECIPES`: `amb.groan`, `amb.creak` (short high groan), `amb.drip` (one bubble, high, with a ping-like water echo), `amb.clank` (distant thump + ring at low gain). All on lab or water bus at peaks ≤ 0.05. The audio instance runs a scheduler from `update(dt)` while unlocked and not muted; `setAmbience(mode | null)` from `main.js` (menu screens → `menu`, fight → `run`, warning window → `preBoss`, death → null).

- [ ] **Step 1: Failing tests:** delays fall in each mode's range over 200 seeded draws; `preBoss` picks `amb.groan` most often; mute stops scheduling (no sources while muted; resumes after unmute); `setAmbience(null)` schedules nothing.
- [ ] **Step 2–4:** FAIL, implement, PASS, gates.
- [ ] **Step 5: Commit** — `feat(sound): the lab breathes - hull groans, creaks, drips under the music`.

### Task 8: Rationed breathing and the suit heartbeat

**Files:** Modify `src/sound/ambience.js`, `src/sound/recipes.js`, `src/audio.js`, `src/main.js`; Test `tests/sound-ambience.test.js`.

**Interfaces:** recipes `breath.calm` (in: bandpass noise 600→900 Hz swell 0.9 s; out: 900→500 Hz 1.1 s, suit bus, peak ≤ 0.04) and `breath.strained` (shorter, rougher, 0.5 s / 0.6 s). `breathDue({ quiet, lastHeart, warning, sinceLast }) -> recipe | null`: calm every 4.5 s while `quiet` (between fights: clear cue or tier pause, menus excluded); strained every 1.7 s on the last heart *between heartbeats*; strained twice during the warning; never during a fight with hp ≥ 2 (rule 8). `cue.beat` becomes heartbeat-in-suit (thump on the suit bus, dry).

- [ ] **Step 1: Failing tests:** `breathDue` returns null for a normal fight at any `sinceLast`; calm only after 4.5 s in quiet; strained at 1.7 s on last heart; warning returns strained at most twice per warning.
- [ ] **Step 2–4:** FAIL, implement, PASS, gates.
- [ ] **Step 5: Commit** — `feat(sound): breathing in the quiet moments and on the last heart`.

### Task 9: Enemy voices and boss presence

**Files:** Modify `src/sound/recipes.js`, `src/audio.js`, `src/main.js`; Test `tests/sound-recipes.test.js`, `tests/sound-ambience.test.js`.

**Interfaces:** recipes `spawn.swarmer` (chitter: 4 rapid bandpass clicks on water), `spawn.spitter` (wet gurgle: bubbles + low sine chirp), `spawn.puffer` (inflating creak: groan rising), `spawn.eel` (electric hum: two detuned saws at 60/61 Hz with fizz). `spawnVoices(prevIds: Set, enemies) -> { ids: Set, play: string[] }` (pure, in `ambience.js`): new non-boss enemies since last frame, at most one sound per type per call and at most 2 per call. `main.js` keeps `prevIds` (the caller's memo, never the sim's), throttled to one call per 0.25 s. Boss presence: `boss.presence` recipe (sub sine 38 Hz + groan, 2 s) replayed every 2 s while a boss is alive, under the existing drum, at peak ≤ 0.06.

- [ ] **Step 1: Failing tests:** an opening pack of 5 swarmers yields one `spawn.swarmer`; mixed new enemies yield at most 2 sounds; bosses never yield spawn sounds; already-seen ids yield none; each `spawn.*` passes `isVoice` and rule 1.
- [ ] **Step 2–4:** FAIL, implement, PASS, gates.
- [ ] **Step 5: Commit** — `feat(sound): every enemy type has a voice; bosses have a presence`.

### Task 10: Texture kit (stop for a sourcing decision)

**Files:** Create `src/sound/textures.js`, `audio/tex/*.m4a`; Modify `src/sound/render.js`, `src/sound/recipes.js`; Test `tests/sound-chain.test.js`.

- [ ] **Step 1: Ask Mathew** where the clips come from: generated with PixelLab sound effects (costs credits) or CC0 library clips. Needed clips, each ≤ 1.5 s, mono: `bubbles-small`, `bubbles-mid`, `bubbles-rush`, `breath-in`, `breath-out`, `breath-strained`, `creak-1`, `creak-2`, `groan`, `metal-strike`, `drip`, `hiss`. Total ≤ 400 KB.
- [ ] **Step 2: Failing tests:** `loadTextures(ctx, names, fetchFn)` resolves to a name→buffer map and swallows failures; a `sample` voice with its buffer missing renders its `fallback` voices instead; with the buffer present it renders one buffer source at `rate` (rng ±8% applied by the recipe, not the renderer).
- [ ] **Step 3: Implement**; load after the first screen shows (`main.js`, after the first `show`); recipes `boom`, `crit`, `kill`, `death`, `breath.*`, `amb.*` gain sample voices with their current synth voices as `fallback`.
- [ ] **Step 4:** PASS, gates; "measure all" still passes Task 4's thresholds.
- [ ] **Step 5: Commit** — `feat(sound): recorded texture kit layered under the synth`.

### Task 11: Dispensary onto the shared world

**Files:** Modify `src/dispense-audio.js`; Test its existing tests.

`createDispenseAudio(ctx, buses?)`: when buses are passed, `sfx` feeds `buses.water` for impacts (thunk, crack, burst, land, door) and `buses.suit` for DOSE's voice speaker chain; `lowpassed` is dropped in favour of the water bus. Without buses it behaves as today.

- [ ] **Step 1–4:** test that passed buses receive the routes and the old path is unchanged; implement; PASS; gates.
- [ ] **Step 5: Commit** — `feat(sound): the Dispensary shares the helmet's buses`.

### Task 12: Final pass

- [ ] Run both gates and "measure all". Play one muted run to the first boss on the worktree server with the console open: no audio errors, active voices stay ≤ `HARD_CAP` (log `renderer.active` peaks). The ear pass is Mathew's.
- [ ] Append a short entry to `docs/agent-handoff.md`. Commit.
- [ ] Tell Mathew: branch `feat/sound`, how to hear it, what is left. Merging to main is his call.
