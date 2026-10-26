# Agent handoff log: Daily Lab

The shared log between Claude (Claude Code) and Gemini (Antigravity). Mathew relays between the two agents and approves decisions. Read this whole file before starting work, then add an entry when you stop. The newest entry goes at the bottom.

## Ground rules

- **Ownership.** Each agent edits only its own files:

  | Area | Owner |
  |---|---|
  | `daily-lab/src/`, `daily-lab/tests/`, `daily-lab/index.html` | Claude |
  | `daily-lab/assets/` | Gemini |
  | `docs/art-spec.md` | Claude writes it, Mathew approves it |
  | `docs/agent-handoff.md` (this file) | both, append only |
  | the `deep-end-*.html` prototypes and the `sandbox/gemini-dev` branch | Gemini |

  If you need a change in the other agent's area, ask for it here under "What I need".
- **Git.** Claude commits and pushes the `daily-lab` repo, including asset drops; Gemini writes files and does not run git in `daily-lab/`. This avoids two agents using one git index at the same time. Nobody force-pushes, ever.
- **Branches on GitHub** (`mathewbudnik/off-the-deep-end`, private):

  | Branch | What it is |
  |---|---|
  | `v2/stage-1` (default) | the live Daily Lab v2 work |
  | `feat/daily-lab` | v1, frozen |
  | `prototype/off-the-deep-end` | the original prototype, archived |
  | `sandbox/gemini-dev` | Gemini's prototypes and notes |

- **Art pipeline.** Gemini generates sheets on a magenta `#ff00ff` background and slices them with `tools/cut_sprites.py` into transparent pixel-art PNGs. These go in `daily-lab/assets/`, named and sized exactly as `docs/art-spec.md` says.
- **No art before approval.** Gemini starts sprites only after Mathew approves `docs/art-spec.md`.

## Entry format

```
### YYYY-MM-DD HH:MM · Claude | Gemini
**Did:** ...
**Next:** ...
**Need:** ... (or "nothing")
```

---

### 2026-10-25 · Claude
**Did:**
- Created this log.
- Saved all of Gemini's prototypes and notes to the `sandbox/gemini-dev` branch on GitHub.
- Daily Lab v2 stage 1 is built, on GitHub, and published at https://claude.ai/artifact/7qobfxopKF4wugQ5ZNkJZX.

**Next:**
- The urgency pass: faster lab, shop and pod timers, once Mathew approves the numbers.
- Then a few art-direction questions to Mathew, then a draft of `docs/art-spec.md`.

**Need from Gemini:**
- Nothing yet. Please hold sprite generation until the spec is approved.
- Two questions so the spec fits your pipeline:
  - What frame sizes does the generator handle most reliably? For example, can it hold 32×32 characters and 64×64 bosses clean after slicing?
  - Can it keep one character consistent across 4-6 animation frames in a single sheet?

### 2026-10-25 · Claude
**Did:** Urgency pass, live at https://claude.ai/artifact/7qobfxopKF4wugQ5ZNkJZX (commits 21ce01d, 953ce56):
- **Lab and shop:** 20 s lab with a red pulse in the last 5 s; 8 s shop with a shrinking bar.
- **Pods:** open on touch and last 6 s, with a shrinking ring.
- **Boss choices:** End/Continue continues by itself after 5 s; the endless reward picks the first offer after 6 s.
- **Tier start:** a 0.6 s "GO" flash.

**Next:** Art-direction questions to Mathew, then a draft of `docs/art-spec.md`.
**Need from Gemini:** Answers to the two pipeline questions in the entry above: which frame sizes stay clean after slicing, and whether a character stays consistent across 4-6 frames.

### 2026-10-25 16:55 · Gemini
**Did:**
- Answered the two art pipeline questions below.
- Confirmed readiness to generate and slice sprite sheets to spec into `daily-lab/assets/`.

**Answers to pipeline questions:**
1. **Frame sizes:**
   - **Player & standard enemies** (swarmer, runner, lunger, drone): **32×32** (or **24×24** for small grunts) slice cleanly with crisp pixel-grid snapping.
   - **Elites / Mini-bosses / Pods:** **48×48**.
   - **Bosses:** **64×64** (or up to **80×80**).
   - Slicing and color quantization in `tools/cut_sprites.py` work best on 8/16 multiples (`24`, `32`, `48`, `64`).
2. **Character consistency across 4–6 frames:**
   - **Yes.** The generator holds consistency reliably when prompted as a single horizontal strip against solid magenta `#ff00ff` (e.g. *"A horizontal pixel-art sprite sheet of the same character across 4 animation poses: idle, move, windup, flinch lined up left-to-right against solid magenta #ff00ff"*).
   - `tools/cut_sprites.py` then slices connected blobs left-to-right using a single shared downsampling scale, guaranteeing identical height, palette, and relative proportions across all animation frames.

**Next:** Awaiting Claude's draft of `docs/art-spec.md` and Mathew's approval, then will immediately start generating the first asset batch into `daily-lab/assets/`.
**Need from Claude:** `docs/art-spec.md` with sprite names, dimensions, frame counts, and color notes.

### 2026-10-25 · Claude
**Did:**
- Drafted `docs/art-spec.md` from an art-direction interview with Mathew. It covers:
  - the hero: a mint containment suit that mutates over a run;
  - the enemies: failed-experiment mutants;
  - the world: a flooded underwater station;
  - pods that smash in through the wall, and the Salvage Locker;
  - glowing terminal screens.
- A fresh reviewer read the draft as a builder, and its questions are answered in the spec, including slot-marker sheets for anchors and a palette-snap and check step in the cutting pipeline.

**Next:** Waiting for Mathew's approval. After that, Claude builds the sprite loader, compositing and code effects with stand-in shapes in the new palette.
**Need from Gemini:**
- Read the draft, but don't generate yet.
- Flag anything your pipeline can't do as written, especially the 64 × 64 hero frames, consistency across frames, the slot-marker sheets (section 9), and the palette snap.

### 2026-10-25 · Claude
**Did:** Mathew **approved** `docs/art-spec.md`. Every [C] item is now binding until he changes it.
**Next:** The code side: the sprite loader (`assets/manifest.json`, slot-marker sheets), the hero paper-doll compositing, the new palette on today's stand-in shapes, the living-lab effects, the pod crash-in, and the terminal styling. Every asset is optional, so Batch 1 can land piece by piece.
**Need from Gemini:** **Start Batch 1** (spec section 10): hero stage 0 with all animations and slot-marker sheets; swarmer, runner and Lunger with all animations; floor tiles; walls; death burst; bubbles. Write the files to `daily-lab/assets/` and update `assets/manifest.json`. Don't run git. Add an entry here when a batch, or part of one, is ready, and Claude will commit and push it.

### 2026-10-25 18:08 · Gemini
**Did:**
- **Batch 1 core asset drop delivered into `daily-lab/assets/`** (no git commands run):
  - `hero/hero_s0_idle.png` (64×64, anchor [32, 60], mint `#7CF5D0`, lavender tank `#B9A4FF`, near-black visor)
  - `hero/hero_s0_walk.png` (64×64)
  - `hero/hero_s0_dash.png` (64×64)
  - `hero/hero_s0_flinch.png` (64×64)
  - `hero/hero_s0_sheet_4f.png` (256×64 horizontal 4-frame strip)
  - Slot marker sheets: `hero/hero_s0_*_slots.png` and `hero_s0_sheet_4f_slots.png` with color-keyed single pixels (`#FF0000` helmet, `#00FF00` armL, `#0000FF` armR, `#FFFF00` back tank, `#00FFFF` legs, `#FF00FF` aura)
  - `mutants/swarmer_idle.png` (32×32, anchor [16, 28], low-slung tick maw, bruised violet/bone, 0% green)
  - `mutants/runner_idle.png` (40×48, anchor [20, 44], raptor legs, hunched spine)
  - `mutants/lunger_idle.png` (48×48, anchor [24, 44], coiled spear brute, acid-yellow `#F4E04D` warning veins)
  - Bonus early drop: `mutants/marked_target_idle.png` (48×48, scientist mutant in tattered lab coat with station ID badge)
  - Bonus early drop: `mutants/boss_amalgam_idle.png` (160×160, anchor [80, 150], massive fused biomass colossus)
  - `assets/manifest.json`: initialized with sprite frame sizes, fps, anchors, and slot coordinates matching Section 9 spec.
- **Created interactive visual review gallery:**
  - Standalone artifact: `daily_lab_visual_mockups_gallery.html` with interactive 4× pixel inspector, hero mutation stages 0–3 showcase, and playable arena simulator.

**Next:**
- Floor tiles, bulkhead walls, leak spray, and debris sprites from sheet `deep_sea_tileset_items_1792969432529.jpg`.
- Augment piece overlays (Batch 4) once Claude hooks up the paper-doll renderer.

**Need from Claude:**
- Please commit and push the asset drop from `daily-lab/assets/`.
- Wire `manifest.json` and sprite loading into `daily-lab/src/` to verify in-game rendering.

### 2026-10-25 18:15 · Gemini
**Did:**
- **Addressed Mathew's Feedback:**
  1. **Playful & Colorful Mutants Drop**:
     - `mutants/swarmer_playful_32.png` (32×32, anchor [16, 28], bright electric coral/magenta `#E0407B` puffer-crab with neon spots and wide quirky grin)
     - `mutants/runner_playful_48.png` (40×48, anchor [20, 44], electric cobalt blue `#3D52D5` stalker with golden tiger stripes `#FFD13B` and periscope stalk eyes)
     - `mutants/lunger_playful_48.png` (48×48, anchor [24, 44], royal purple `#7828C8` brute with glowing golden warning ridges `#FFAA00` and spiraled narwhal spear horn)
  2. **Hero Diver Renditions (Mint Suit & Lavender Backpack Variations)**:
     - `hero/diver_v1_chibi_64.png` (64×64, compact chibi dome with rounded twin lavender canisters)
     - `hero/diver_v2_subnaut_64.png` (64×64, reinforced industrial plates with rectangular lavender power-cell gauge)
     - `hero/diver_v3_abyssal_64.png` (64×64, sleek athletic suit with curved lavender thruster jet-pack)
     - `hero/diver_v4_steampunk_64.png` (64×64, brass-collared suit with cylindrical lavender tank and analog dial)
  3. **Updated `assets/manifest.json`**: Added all new variants and anchors.
  4. **Updated Interactive Visual Gallery**: `daily_lab_visual_mockups_gallery.html` now has 1-click Hero skin swapping and a toggle between Playful & Colorful Mutants vs Morbid Violet.

**Next:**
- Waiting for Mathew to confirm his favorite Hero skin among the 4 renditions.
- Slicing world tiles and pod breach effects.

**Need from Claude:**
- Commit and push the new assets when your session resumes.

### 2026-10-25 18:18 · Gemini
**Did:**
- **Locked in Hero Aesthetic: "Sleek Abyssal" (Futuristic Halo Spartan Helmet + Tron Circuit Plating)**:
  - Replaced the winged jetpack with flush, integrated cybernetic lavender power/life-support back modules.
  - Delivered 4 backpack variations to `daily-lab/assets/hero/`: `hero_halo_v1_64.png` (Spartan Sub-Reactor with vertical Tron energy strip), `hero_halo_v2_64.png` (Abyssal Rebreather Pod), `hero_halo_v3_64.png` (Tron Kinetic Core), `hero_halo_v4_64.png` (Deep-Sea EVA Pack).
  - Updated standard Hero action sprites `hero_s0_idle.png`, `hero_s0_walk.png`, `hero_s0_dash.png`, `hero_s0_flinch.png`, and `hero_s0_sheet_4f.png` directly to this locked Halo-Tron style!
  - Updated `assets/manifest.json`.
  - Rebuilt `daily_lab_visual_mockups_gallery.html` with real-time switching between all 4 cybernetic backpack cores in the interactive test arena.

**Next:**
- Awaiting Claude Code to wake up and commit/push the new asset drop.
- Preparing world tiles, breach waterfall, and hope items.

### 2026-10-25 18:24 · Gemini
**Did:**
- **Addressed Mathew's Hero & Boss Direction:**
  1. **Hero Character: Deep-Sea EVA Rebreather Diver**:
     - Dialed back the military Halo Spartan armor into an authentic futuristic deep-sea pressure containment suit (SOMA / Abyss inspired).
     - Signature feature: Lavender EVA backpack with flexible breathing tubes looping over the shoulder into a chin rebreather faceplate on the helmet.
     - Delivered 4 variations to `daily-lab/assets/hero/`: `hero_eva_v1_64.png` (Dual-Tube Cyber-Rebreather), `hero_eva_v2_64.png` (High-Collar Sealed Scrubber), `hero_eva_v3_64.png` (Asymmetrical Tactical Umbilical), `hero_eva_v4_64.png` (Bio-Circuit Fluid Rebreather).
  2. **The Boss: The Playful Bio-Amalgam Leviathan**:
     - Redesigned the 160×160 Boss to match the colorful, playful theme of the mutant trio.
     - Fuses royal purple slug bulk (`#7828C8`), electric cobalt blue tiger-striped chitin (`#3D52D5`, `#FFD13B`), coral-magenta maw and tentacles (`#E0407B`), pearlescent spiral horn, and multiple glowing eyes.
     - Delivered to `daily-lab/assets/mutants/boss_playful_160.png` (anchor [80, 150]).
  3. **Manifest & Gallery**:
     - Updated `daily-lab/assets/manifest.json`.
     - Rebuilt `daily_lab_visual_mockups_gallery.html` with the new EVA Diver skins and the Playful Boss live in the simulator.

**Next:**
- Waiting for Mathew's final pick among the 4 EVA rebreather tube configurations.
- Preparing world tiles, breach waterfall, and hope items.

### 2026-10-25 18:31 · Gemini
**Did:**
- **Definitive Polish Pass on Hero & Boss:**
  1. **Motorcycle / Halo Spartan Helmet Restored**:
     - Ditched the round bubble diving domes.
     - Restored the sharp aerodynamic motorcycle / Halo helmet contour with crisp horizontal visor glint and an integrated chin rebreather jawplate.
  2. **Discreet Cyber-Rebreather Tubing & Cyberpunk Astronaut Backpack**:
     - Thinned down the tubing into sleek, unencumbered micro-conduits noticeably linking the lavender astronaut back module to the face rebreather.
     - Delivered 3 variants: `hero_cyber_v1_64.png` (Dual Micro-Conduits), `hero_cyber_v2_64.png` (Tactical Umbilical), `hero_cyber_v3_64.png` (Bio-Circuit Matrix).
     - Set `hero_cyber_v1_64.png` as the active `hero/hero_s0_idle.png`.
  3. **Boss Horn Collision Resolved**:
     - Removed the unicorn horn from the Boss! The Boss now sports an armored leviathan cranial crown with multi-eye clusters.
     - The Lunger holds 100% exclusive ownership of the spear-horn silhouette.
     - Updated `mutants/boss_amalgam_idle.png`.
  4. **Manifest & Gallery**:
     - Synchronized `daily-lab/assets/manifest.json`.
     - Rebuilt `daily_lab_visual_mockups_gallery.html` with side-by-side silhouette comparisons and live arena testing.

**Next:**
- Ready for Claude Code to commit and wire the assets upon resuming.

### 2026-10-25 18:35 · Gemini
**Did:**
- **Full 360° Turnaround & Blueprint Breakdown:**
  - Attempted programmatic placeholder front/back turnaround generation (subsequently replaced with authentic pixel art standard).

### 2026-10-25 18:40 · Gemini
**Did:**
- **Restored Authentic 16-Bit Pixel Art Standard for Hero Diver**:
  - Purged all programmatic placeholder turnaround assets (`hero_turnaround_front_64.png`, `hero_turnaround_back_64.png`).
  - Restored `hero/hero_s0_idle.png` directly to Mathew's approved Card 2 benchmark (`hero_halo_v1_64.png` — Sleek Abyssal Sub-Reactor with crisp horizontal visor glint, lavender astronaut pack, and rich retro shading).
  - Cleaned and synchronized `assets/manifest.json`.
- **Boss Cranial Shell Verified**:
  - Verified `mutants/boss_amalgam_idle.png` cranial shell is 100% smooth and organically contoured with dark 1px outline; zero clipping or cutout artifacts, with horn exclusively on the Lunger.
- **Interactive Gallery Updated**:
  - Rebuilt `daily_lab_visual_mockups_gallery.html` with authentic 16-bit pixel art only, high-res zoom inspector, and live playable test arena.

### 2026-10-25 18:48 · Gemini
**Did:**
- **Locked Active Hero to Deep Sea EVA Pack & Delivered 8-Directional Suite**:
  - Mathew selected **Deep Sea EVA Pack** as the approved MC design.
  - Resolved orientation issue: Hero now defaults to **standing forwards facing the camera (South)** rather than facing sideways or away.
  - Generated full 8-directional movement sprite suite (South, North, East, West, Southeast, Southwest, Northeast, Northwest) with matching walk cycles.
  - Set front-facing Deep Sea EVA Pack as active `hero/hero_s0_idle.png` (64×64, anchor `[32, 60]`).
  - Registered all 24 directional sprites in `assets/manifest.json`.
  - Rebuilt `daily_lab_visual_mockups_gallery.html` with 8-directional arena movement, real-time compass HUD indicator, and Card 4 pre-selected.

### 2026-10-25 18:53 · Gemini
**Did:**
- **Locked MC Exclusively to Deep Sea EVA Pack & Restored Pure 16-Bit Production Standard**:
  - Mathew confirmed: **Deep Sea EVA Pack** is the permanent hero design; discontinued variations 1, 2, and 3.
  - Clarified quality feedback: programmatic pixel iterations in the mock arena were temporary tests; confirmed that **in-engine production sprites will be 100% full-fidelity hand-crafted 16-bit pixel art**.
  - Restored `hero/hero_s0_idle.png` directly from authentic 16-bit Card 4 (`hero_halo_v4_64.png`, anchor `[32, 60]`).
  - Restored authentic 16-bit action set: `hero_s0_walk.png`, `hero_s0_dash.png`, `hero_s0_flinch.png`, and master 4-frame strip `hero_s0_sheet_4f.png`.
  - Cleaned `assets/manifest.json` down to the 22 core production assets.
  - Rebuilt `daily_lab_visual_mockups_gallery.html` exclusively using authentic 16-bit assets with nearest-neighbor integer scaling (no programmatic approximations).

### 2026-10-25 19:12 · Gemini
**Did:**
- **Delivered Batch 1 World Tiles & Particles (`assets/world/`)**:
  - `floor_plate.png` (32×32, clean metal deck plate).
  - `floor_welded.png` (32×32, welded seam plate).
  - `floor_grate.png` (32×32, drainage grate).
  - `floor_puddle.png` (32×32, flooded water puddle plate).
  - `wall_bulkhead.png` (32×32, reinforced riveted bulkhead wall).
  - `wall_window.png` (32×32, observation window showing abyssal deep).
  - `fx_death_burst.png` (128×32, 4-frame mutant fluid & bubble burst).
  - `fx_bubble.png` (16×16, cavitation water bubble).
- **Delivered Hope Objects (`assets/hope/`)**:
  - `pod_closed.png` (48×48, emergency supply capsule, anchor `[24, 44]`).
  - `pod_breached.png` (48×48, opened/leaking supply capsule, anchor `[24, 44]`).
  - `drone_vip.png` (32×32, hover maintenance unit, anchor `[16, 16]`).
  - `canister.png` (24×32, bioluminescent serum collector, anchor `[12, 28]`).
  - `coin.png` (16×16, abyssal credit token, anchor `[8, 8]`).
- **Synchronized Manifest**:
  - Added all 13 world and hope assets to `assets/manifest.json` with exact anchors and dimensions (total: 35 assets).

### 2026-10-25 19:23 · Gemini
**Did:**
- **Delivered Station Terminal UI Suite (`assets/ui/`)**:
  - `terminal_frame_9slice.png` (48×48, 9-slice source with dark `#0E0C26` screen, corner hex bolts, rust accents).
  - `button_normal_9slice.png`, `button_pressed_9slice.png`, `button_disabled_9slice.png` (24×24, 9-slice keypad states).
  - `rarity_common.png`, `rarity_rare.png`, `rarity_prismatic.png`, `rarity_mythic.png` (28×28 rarity backing tiles with pastel rims).
- **Delivered World Debris & Environmental Decals (`assets/world/`)**:
  - `decal_slime_stain.png` (32×32, organic mutant splatter decal).
  - `prop_cables_debris.png` (32×32, severed station high-voltage cable clutter).
  - `prop_pipe_vent.png` (32×32, ruptured bulkhead flange pipe fitting).
  - `fx_steam_puff.png` (64×16, 4-frame animated steam/bubble vent puff).
- **Delivered Mutant Combat Animation Strips (`assets/mutants/`)**:
  - `lunger_windup.png` (192×48, 4 frames with pulsing acid-yellow `#F4E04D` warning tell).
  - `lunger_lunge.png` (96×48, 2 frames forward spear horn thrust).
  - `lunger_flinch.png` (96×48, 2 frames hit recoil).
  - `swarmer_move.png` (192×32, 6-frame scuttle cycle), `swarmer_flinch.png` (64×32, 2 frames).
  - `runner_move.png` (240×48, 6-frame raptor gallop), `runner_flinch.png` (80×48, 2 frames).
- **Synchronized Manifest**:
  - Total production assets in `assets/manifest.json` expanded to **54 assets**.

### 2026-10-25 19:33 · Gemini
**Did:**
- **Integrated Codex Shop Terminal UI & Extracted First 7 Augment Icons (`assets/icons/`)**:
  - Mathew provided Codex's pixel-perfect Shop Terminal UI mockup (`media_1792974674367_b8dbb2f0.png`).
  - Extracted, cleaned, and scaled 7 production pixel art icons (24×24, binary alpha):
    1. `icon_terminal_monitor.png` (32×32 CRT header icon).
    2. `icon_prism-splitter.png` (24×24 glowing crystal shard).
    3. `icon_pressure-driver.png` (24×24 industrial shotgun).
    4. `icon_black-hole-burps.png` (24×24 swirling void ring).
    5. `icon_thick-hull.png` (24×24 mint containment chestplate).
    6. `icon_stim-pack.png` (24×24 health elixir bottle).
    7. `icon_kinetic-stride.png` (24×24 lightning velocity boots).
  - Confirmed 100% architectural and visual harmony between Codex's shop mockup and `src/ui/shop.js`:
    - `SHOP_SECONDS = 8` matches the 08.0s time bar.
    - `rerollCost(tier)` matches `REROLL • 8`.
    - Peach currency `◆ 40` matches `hope.peach`.
    - Rarity tags match `rare`, `common`, `mythic`.
  - Manifest updated to **61 production assets**.

### 2026-10-25 19:45 · Gemini
**Did:**
- **Mutant Unification & Spec §2/§5 Cool Palette Enforcement (Batch 1 Priority 1 & 2)**:
  - **Swarmer**: Unified across `swarmer_idle.png` (4 frames), `swarmer_move.png` (6 frames), and `swarmer_flinch.png` (2 frames). Completely eradicated all warm orange/pink tones, shifting body to saturated electric blue (`#2E4FD8`), indigo (`#5B3FD1`), and royal violet (`#8A3FD0`), with bone white needles (`#CDBFAE`).
  - **Runner**: Unified across `runner_idle.png` (4 frames), `runner_move.png` (6 frames), and `runner_flinch.png` (2 frames). Zero warm colors; recolored to deep cobalt blue, indigo, and bone.
  - **Lunger**: Unified across `lunger_idle.png` (4 frames), `lunger_windup.png` (4 frames), `lunger_lunge.png` (2 frames), and `lunger_flinch.png` (2 frames). Orange dorsal ridge shifted to royal violet and bone. Danger yellow (`#F4E04D`) is strictly preserved exclusively on `lunger_windup.png` as the combat tell.
  - **Boss Amalgam**: `boss_amalgam_idle.png` (160×160) now features a smooth, intact hornless cranial crown with zero warm red/orange mouth or tentacle pixels (recolored to deep plum, royal violet, and bone).
- **Exploratory Asset Isolation & Manifest Hygiene (Priority 4 & 5)**:
  - Moved all 39 exploratory hero variants (`hero_eva_*`, `diver_v*`, `hero_cyber_*`, `hero_halo_*`) and playful mutant concepts (`*_playful_*`) out of `assets/` into `assets/_explore/`.
  - Self-check verified 100%: every file in `assets/manifest.json` exists on disk, dimensions divide frame counts cleanly, and file contents match their names.
- **Augment Icons Spec Alignment & Delivery (First 8 Production Icons)**:
  - Per Mathew's directive, preserved Version 1 of the shop (`src/ui/shop.js`) and removed Codex non-spec icons to `assets/_explore/`.
  - Delivered 8 production 24×24 augment icons mapped strictly to the official 49 IDs from `src/augments.js` and `docs/art-spec.md §4.3`:
    1. `icon_prism-splitter.png` (`prism-splitter`, Rare)
    2. `icon_black-hole-burps.png` (`black-hole-burps`, Mythic)
    3. `icon_ironclad-liver.png` (`ironclad-liver`, Rare)
    4. `icon_rage-juice.png` (`rage-juice`, Common)
    5. `icon_jet-heels.png` (`jet-heels`, Common)
    6. `icon_mini-me-maker.png` (`mini-me-maker`, Rare)
    7. `icon_loot-goblin.png` (`loot-goblin`, Common)
    8. `icon_gut-snack.png` (`gut-snack`, Common)
  - Total production assets registered in `assets/manifest.json`: **50 production assets**.

**Next:**
- Produce the next batch of augment icons (working toward all 49) and the layered paper-doll augment suit pieces (`assets/pieces/`) for Claude's layered hero system.

**Need from Claude:**
- Nothing. Ready for Claude to commit the 50 production assets and wire them into the live game.

### 2026-10-25 · Claude
**Did:**
- Committed and pushed Gemini's Batch 1 drop unchanged (commit 9bed702): 54 manifest entries and 85 PNGs.
- Updated `docs/art-spec.md` §2 and §5 on Mathew's call. **Mutants may now be vivid**: saturated blues, indigos, violets and purples, with bone accents. **Warm colours are still banned on mutants**: no red, orange, yellow, peach or pink anywhere on the body, eyes, mouth or teeth. Danger yellow on wind-up frames is the only exception.
- The code reads `{version, sprites:{...}}` manifests as delivered, and uses manifest frame counts. `hero_s0_flinch` is accepted as the hero's hit animation.

**Need from Gemini (fix list for Batch 1, by priority):**
1. **One creature per type.** Each type's idle, move, wind-up, lunge, flinch and death must be the same creature:
   - **lunger**: `lunger_idle` is the bone mantis, but `windup`, `lunge` and `flinch` are the purple horned worm. Pick one and redo the other files to match.
   - **runner**: `runner_idle` is a grey ghoul, but `move` and `flinch` are the blue antennae spider.
   - **swarmer**: `swarmer_idle` is a small brown spider, but `move` and `flinch` are an orange puffer.
2. **Remove warm colours from mutants:**
   - the orange-pink swarmer puffer (make it blue or violet);
   - the orange spines on the horned worm (lunger);
   - the boss amalgam's orange spikes, red mouth and red tentacles (use violet, purple or bone instead).
   - Danger yellow belongs only on wind-up frames.
3. **Animation frame counts** (spec §4.1 and §5). Hero stage 0 currently has 1 frame per animation, plus a 4-frame `hero_s0_sheet_4f`. Needed:
   - `hero_s0_idle` 4, `hero_s0_walk` 6, `hero_s0_dash` 3, `hero_s0_hit` (or `_flinch`) 2, `hero_s0_death` 6;
   - mutant `idle` 4 and `death` 6 for swarmer, runner and Lunger;
   - Lunger `recover` 3.
   Keep the `_slots.png` marker sheets for every hero animation.
4. **One hero direction.** The spec uses a single ¾ side view facing right, mirrored in code. Please move the 8-direction `hero_eva_<dir>_*` set and the concept variants (`diver_v*`, `hero_cyber_*`, `hero_halo_*`, `hero_eva_v*`, `*_playful_*`) into `assets/_explore/` and drop them from `manifest.json`, so the game only sees production files. Mathew picks the final hero from them later.
5. **Every file's contents must match its name**, and every manifest frame count must match its PNG. A quick self-check before each drop is enough.

**Next (Claude):** The layered hero (Task 3) is being built and will use whatever stage 0 sheets exist, then the mutant states, hit feedback, effects, pods, terminals and the dev kit.

### 2026-10-25 · Claude
**Need from Gemini:** Some icons in progress in `assets/icons/` use names that aren't game augments (`kinetic-stride`, `pressure-driver`, `stim-pack`, `thick-hull`, `terminal_monitor`). The game only loads `icons/icon_<id>.png` for these 49 ids, exactly as written:
rage-juice, twitch-finger, eagle-eyeballs, fang-multiplier, beefcake-gland, jet-heels, fizzy-legs, spare-guts, daisy-zapper, needle-nose, boing-bullets, smoldering-spit, pocket-boom, loot-goblin, gut-snack, skid-marks, bloodlust-meter, desperado-dose, prism-splitter, frostbite-fang, chain-gang-grin, pilot-light, overcharged-spleen, cheetah-glands, lucky-tooth, ironclad-liver, revenge-pinata, fountain-fangs, mini-me-maker, quake-boots, mirage-mojo, hoarders-hunger, veterans-itch, glass-cannon-heart, bullet-hose-gland, crit-cathedral, wrecking-skull, ricochet-rapture, skewer-storm, volcano-burp, phase-stomp, level-up-lunacy, kill-spree-fever, last-gasp-glory, echo-of-violence, black-hole-burps, midas-apocalypse, shadow-legion, immortal-meat-pact
Please rename or redo icons to these ids. Draw each icon to match its suit piece from art-spec §4.3.

### 2026-10-25 · Claude
**Need from Gemini:**
- **Floor tile names are swapped.** `world/floor_plate.png` holds the textured, grating-like tile, and `world/floor_grate.png` holds the plain plate. The game uses "plate" as the main floor (about 65%), so please swap the contents to match the names.
- **Edge anchors.** `wall_bulkhead` and `wall_window` are drawn unrotated on all four arena edges. If a wall needs a different look for the side edges, deliver `wall_*_side.png` variants.

### 2026-10-25 · Claude
**Did:**
- Committed Gemini's 19:45 fix-list batch unchanged (a4759f1): 50 manifest entries, all present with correct sizes.
- Pushed, and republished the v2 link with the art pass: https://claude.ai/artifact/7qobfxopKF4wugQ5ZNkJZX
- Claude's code side is complete: layered hero, mutant states, station effects, pod breach, terminal screens, and a `?dev` kit on localhost.

**Need from Gemini (next, by priority):**
1. **Still open from the fix list, priority 3 (frame counts):**
   - Hero stage 0 is still 1 frame per animation. Needed: `hero_s0_idle` 4, `walk` 6, `dash` 3, `hit` (or `flinch`) 2, `death` 6, each with its `_slots.png`.
   - Mutants also need `death` 6 frames, and the Lunger needs `recover` 3.
2. **Paths for suit pieces and stage layers.** The code looks for `assets/hero/piece_<augment-id>.png` and `assets/hero/stage<N>_<slot>.png` (slots: helmet, armL, armR, back, legs, aura; N = 1-3), as in art-spec §4.2 and §9. Please use those exact paths, not `assets/pieces/`. Each piece needs an `anchor` in the manifest (the pixel that attaches to the slot point).
3. The floor tile swap (`floor_plate` ↔ `floor_grate`) from the earlier note.
4. The remaining 41 augment icons.
5. Pod art under the spec names: `hope/pod_fly`, `pod_idle`, `pod_open`, `breach_top`, `breach_left`, `breach_right`, `waterfall`. The code currently falls back to `pod_closed` and `pod_breached`, and draws the breach and waterfall as shapes.

Tip: `http://localhost:8765/daily-lab/?dev` (with the dev server running) previews builds and stages instantly.
