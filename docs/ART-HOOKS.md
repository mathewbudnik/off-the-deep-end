# Art hooks

Every visual the code draws as a **placeholder** (simple circles, rings and lines) has a sheet name here. Add a sprite with that name to `assets/manifest.json`, and the game draws it instead. No code change is needed.

- **Review them live:** run the dev server and open `/preview.html` (the visual review board). It shows every hook in every state, with the placeholder until a sprite exists, and the sprite after.
- **Who owns what:**
  - Mathew and the art agent own `assets/` and the art.
  - Claude owns the code and this list, and only ever draws placeholders.

## How a sprite plugs in

- **Manifest entry:** add `{ "file": "<sheet>.png", "frameW", "frameH", "frames", "anchor": [x, y], "fps" }` to `assets/manifest.json`. The sheet name is the file path without `.png`.
- **Scale:** 2 art px = 1 world unit (`SPRITE_K`).
- **Anchor:** the anchor pixel is placed on the point given below.
- **Frames:** looping sheets animate at `fps`.

## Hooks

| Sheet | What it is | Frame size | Anchor | Frames | Drawn at | States | Placeholder today |
|---|---|---|---|---|---|---|---|
| `mutants/spitter_idle` (+ `_move`, `_flinch`) | Spitter: hangs back at range and glows before each shot (cycle 3: its own look so it never reads as a runner) | 48×48 | body centre | looping, 8 fps | the enemy's position | idle, move, flinch; the pre-shot glow stays code-drawn | the runner sheet tinted bone `#CDBFAE` |
| `mutants/eel_idle` (+ `_move`, `_windup`, `_lunge`, `_flinch`) | Eel: locks on, then fires a beam down the line. `_windup` plays while it aims, `_lunge` while the beam fires | 48×48 | body centre | looping, 8 fps | the enemy's position | idle, move, windup (aim), lunge (beam), flinch | the lunger sheet tinted slate blue `#5E6B8A` |
| `mutants/puffer_idle` (+ `_move`, `_flinch`) | Puffer: swells, then bursts a ring of shots. The code scales it 1.3× and swells it before a burst | 48×48 | body centre | looping, 8 fps | the enemy's position | idle, move, flinch; the swell is a code scale | the swarmer sheet tinted deep violet `#4D3F63` |
| `mutants/boss_warden_idle` (+ `_move`, `_brace`, `_charge`, `_stunned`, `_pound`) | The Warden, the boss on Sentinel days (design §12.3): braces, charges a locked lane (3 hearts), stands stunned, and from layer 2 ground-pounds a shockwave ring with a safe gap (2 hearts) | 64×64 | body centre | looping, 8 fps | the boss's position | each phase uses its own sheet; `_idle`, `_move`, `_brace`, `_charge`, `_stunned`, and `_pound` are all in assets/mutants. | (in art) |
| `boss/fx_warden_ground_pound` | The Warden's slam as the shockwave leaves | 96×96 | centre | 6 frames at 10 fps, played once | the boss's position | pound, ring phase | none. The ring that hurts (190 units, with its gap), the brace lane (as wide as the boss, 260 long) and the charge streak stay code-drawn in danger yellow, so they always match the hit. `boss/tell_charge_lane` is unused: 32×64 is far smaller than the lane. |
| `mutants/boss_warden_bash` (+ `_toss`) | The Warden's new moves (movesets design §4, M3): Shield Bash, a shield swipe at a diver who hugs it (0.6 s windup, then the swipe); Plate Toss, ripping plates off its armour and throwing them (0.6 s windup, then the throw) | 64×64 (or 160×160 to match the Amalgam and Lens) | body centre | played once, 8–10 fps | the boss's position | bash, toss | the pound sheet (bash) and the brace sheet (toss). The bash cone and the toss landing rings stay code-drawn in danger yellow. |
| `boss/warden_plate` (+ `_break`) | An armour plate the Warden throws: lands, stays 8 s as cover (solid, blocks enemy shots, 4 dart hits to break); a Warden charge into it shatters it | 32×32 | centre, feet at bottom | 1 frame (break: 6 frames at 12 fps, once) | where it lands | prop, until it expires or breaks | a grey square with an ink outline (and a grey square in flight) |
| `mutants/boss_lens_idle` (+ `_sweep`, `_fan`) | The Lens, the boss on Prism Core days (design §12.3): floating crystalline core that sweeps a 90° prismatic beam (2 hearts) and fires crystal shard fans (1 heart each) | 64×64 | body centre | looping, 8 fps | the boss's position | idle, sweep (aim beam), fan (shard launch) | floating diamond placeholder |
| `boss/fx_prismatic_beam` | Prismatic beam emitter laser | 128×32 | 0, 16 (emitter base) | 4 frames at 12 fps | boss core along aim vector | sweeping beam (2 hearts) | cyan line |
| `boss/lens_crystal_shard` | High-velocity crystal shard projectile | 64×16 | 32, 8 (centre) | 4 frames at 10 fps | projectile position | live flight | yellow enemy shot |
| `mutants/boss_dread_maw_idle` (+ `_snap`) | The Dread Maw, deep trench apex angler (Thursday strain): lurks with swaying bioluminescent lure, opens wide to snap a 140° conical jaw chomp (3 hearts) | 64×64 | body centre | looping, 6–10 fps | the boss's position | idle lure sway, chomp snap | purple shark/blob |
| `boss/fx_lure_vortex` | Bioluminescent lure gravitational vortex: pulls diver inward toward maw (120 units/s) | 64×64 | centre | 6 frames at 8 fps | lure tip | suction phase | blue spiral lines |
| `boss/fx_abyssal_snap` | Massive cavitation shock jaw snap (140° forward cone, 110-unit reach) | 96×96 | 48, 48 (jaw hinge) | 6 frames at 12 fps | boss jaws rotated to aim | snap impact (3 hearts) | red danger cone |
| `mutants/boss_pyroclast_idle` (+ `_vent`) | The Pyroclast, geothermal vent furnace (Friday strain): basalt armored reactor with erupting steam stacks | 64×64 | body centre | looping, 6–10 fps | the boss's position | idle heat shimmer, boiler vent | orange rock |
| `boss/fx_geyser_eruption` | Subsea hydrothermal geyser plume: erupts from floor vents dealing 2 hearts and leaving boiling hazard | 48×64 | 24, 56 (vent base) | 6 frames at 10 fps | vent epicenter | eruption | dashed yellow ring |
| `boss/fx_steam_blast` | Concussive superheated steam blast: expanding 270° wave with a safe 90° cold shadow corridor behind stacks | 96×96 | centre | 6 frames at 10 fps | boss position | pressure wave (2 hearts) | white smoke arc |
| `mutants/boss_vector_idle` (+ `_cast`) | The Vector, nanite hive matriarch (Saturday strain): jointed cyber-arachnid launching mortar pods and spinning tripwires | 64×64 | body centre | looping, 6–10 fps | the boss's position | idle crawl, artillery cast | violet spider |
| `boss/fx_nanite_mortar` | Corrosive nanite cluster splash pool: dissolves shields and leaves corrosive ground pool | 48×48 | centre | 6 frames at 10 fps | impact target | mortar impact | green splatter |
| `boss/fx_filament_grid` | High-frequency nanite tripwire beam with clear safe crossing corridor | 64×64 | centre | 6 frames at 10 fps | tether axis | active beam (2 hearts) | purple laser line |
| `mutants/boss_rime_stalker_idle` (+ `_slash`) | The Rime Stalker, cryo trench phantom (Sunday strain): floating glacial wraith that casts glacier cross and phase slashes | 64×64 | body centre | looping, 6–10 fps | the boss's position | idle frost aura, scythe slash | light cyan ghost |
| `boss/fx_glacier_spike` | Permafrost glacier spikes: jagged crystal spires erupting in cardinal/diagonal lanes (2 hearts) | 48×64 | 24, 56 (base) | 6 frames at 10 fps | lane segments | spike eruption | blue hazard line |
| `boss/fx_phase_mist` | Sub-zero liquid nitrogen dispersion cloud for phase-shift stealth and decoys | 48×48 | centre | 6 frames at 10 fps | vanishing spot | phase escape | cyan mist puff |
| `vfx/bubble` | Beefcake Gland's bubble around the diver, while it is up (design §12.4) | 104×104 | 52, 52 (centre) | looping, about 4–8 at ~6 fps | 4 world units above the diver's centre | up only. The pop is a ring burst from the effects code, and the regrow meter stays a code-drawn arc. | the art agent's code-drawn bubble (radius 25 world units): sheen, glow, glint and two orbiting pearls |
| `vfx/fury` | The low-heart fury aura: shown while Desperado Dose (≤2 hearts) or Last Gasp Glory (1 heart) is active, so the big damage boost is visible | 104×104 | 52, 52 (centre) | looping, 8 frames at 8 fps | 4 world units above the diver's centre | active only | two heart-red rings pulsing at 2 Hz (radius ~20 and ~28). Heart red, not danger yellow: it's the player's own buff. |
| `boss/tell_cracked_ring` | Where an Amalgam tentacle will rise (Hive Mother) | 48×48 | centre | looping, 6 frames at 8 fps | the tentacle's base | warn phase (0.9 s) | a dashed yellow ring |
| `boss/amalgam_tentacle_erupt` | The tentacle bursting up | 48×64 | 24, 56 (base) | 6 frames at 10 fps, played once | the tentacle's base | start of the aim phase | (then `boss/tentacle`) |
| `boss/tentacle` | Amalgam rising tentacle (Hive Mother), swaying while it aims | 48×64 | 24, 56 (base) | looping, 4 frames at 8 fps | tentacle base | rest of the aim phase | a purple stalk with a round knob |
| `vfx/tentacle_slam` | Amalgam overhead tentacle slam (Hive Mother) | 48×80 | 24, 70 (base) | 6 frames at 10 fps, played once then held | tentacle base, drawn upward and rotated onto the aim line | slam, retract | (always under it) the code-drawn line: the hit is 120 units long, far longer than the sprite, so the line shows it exactly |
| `vfx/fx_dash_burst` | Cavitation hydro-jet dash thrust plume | 48×48 | 24, 24 (centre) | 6 frames at 12 fps | diver heels pointing opposite dash | active dash | none |
| `vfx/fx_skid_marks` | Skid Marks thermite scorched floor tread | 32×32 | 16, 16 (centre) | 6 frames at 8 fps | ground zone | active trail | undulating code puddle |
| `icons/icon_rusty-hook` (+ `toxic-drool`, `plague-pustule`, `popped-rivets`, `meltdown-core`, `barnacle-boots`) | The status items (design 2026-11-02 V2, V2b): rupture starter, toxin starter, spreader, rivet splash, exposure payoff, dash rupture | 32×32 (item revamp: docs/2026-11-02-item-art-revamp.md) | centre | 1 | the card tile | static | two-letter initials on the rarity tile (RH, TD, PP, PR, MC, BB) |
| (none: stays code-drawn) | Status meters, only under the auto-aim target and the boss (Elden Ring lock-on): blood red for rupture, Radiation green for toxin, filling as hits build up. Other poisoned enemies pulse green on their own sprite instead | n/a | n/a | n/a | under the enemy | per status with buildup | thin bars with an ink back. A trigger draws a jagged ring in the same colour. Code-drawn on purpose: the bar must match the real meter. |
