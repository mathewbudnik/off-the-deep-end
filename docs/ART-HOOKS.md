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
| `boss/fx_warden_ground_pound` | The Warden's slam as the shockwave leaves | 160×160 | centre [80, 80] | 6 frames at 10 fps, played once | the boss's position | pound, ring phase | none. The ring that hurts (190 units, with its gap), the brace lane (as wide as the boss, 260 long) and the charge streak stay code-drawn in danger yellow. |
| `boss/fx_warden_shield_bash` | The Warden's 120° kinetic shield bash swipe arc | 160×96 | [80, 88] (base) | 6 frames at 12 fps, played once | the boss's position rotated to aim | bash strike | none. The bash cone on the floor stays code-drawn in danger yellow. |
| `mutants/boss_warden_bash` (+ `_toss`) | The Warden's new moves (movesets design §4, M3): Shield Bash, a shield swipe at a diver who hugs it (0.6 s windup, then the swipe); Plate Toss, ripping plates off its armour and throwing them (0.6 s windup, then the throw) | 64×64 (or 160×160 to match the Amalgam and Lens) | body centre | played once, 8–10 fps | the boss's position | bash, toss | the pound sheet (bash) and the brace sheet (toss). The bash cone and the toss landing rings stay code-drawn in danger yellow. |
| `boss/warden_plate` (+ `_break`) | An armour plate the Warden throws: lands, stays 8 s as cover (solid, blocks enemy shots, 4 dart hits to break); a Warden charge into it shatters it | 32×32 | centre, feet at bottom | 1 frame (break: 6 frames at 12 fps, once) | where it lands | prop, until it expires or breaks | a grey square with an ink outline (and a grey square in flight) |
| `mutants/boss_lens_idle` (+ `_sweep`, `_fan`) | The Lens, the boss on Prism Core days (design §12.3): floating crystalline core that sweeps a 90° prismatic beam (2 hearts) and fires crystal shard fans (1 heart each) | 64×64 | body centre | looping, 8 fps | the boss's position | idle, sweep (aim beam), fan (shard launch) | floating diamond placeholder |
| `boss/fx_prismatic_beam` | Prismatic beam emitter laser | 128×32 | 0, 16 (emitter base) | 4 frames at 12 fps | boss core along aim vector | sweeping beam (2 hearts) | cyan line |
| `boss/lens_crystal_shard` | High-velocity crystal shard projectile | 64×16 | 32, 8 (centre) | 4 frames at 10 fps | projectile position | live flight | yellow enemy shot |
| `mutants/boss_lens_spiral` (+ `_dizzy`) | The Lens's new moves (movesets design §4, M5): Spiral (spinning in place for 2 s while firing a 4-arm shard spiral), then dizzy for 1 s, wobbling and harmless | 160×160 | 80, 80 | spiral looping at 12 fps; dizzy looping at 8 fps | the boss's position | spiral, dizzy | the idle sheet. The tell (a glow, plus the 4 arm directions dashed) and the dizzy circles stay code-drawn. |
| `boss/lens_prism_crystal` (+ `_break`) | A prism crystal the Lens sets (Refraction, Prism Cage, Overload): a beam that enters it leaves along its facet; it casts the shadow that is the only safe place during the Overload; 6 hits to break | 32×32 | centre, feet at bottom | 4 frames at 6 fps, shimmering (break: 6 frames, once) | where it is set | prop, until the layer ends or it breaks | a cyan square. The facet arrow, the bent beam path, the cage beams and the overload shadows stay code-drawn. |
| `boss/fx_lens_overload` | The Lens charging its desperation flash for 1.5 s, then the flash flooding the arena | 128×128 | centre | charge: 8 frames at 6 fps; flash: 4 frames at 12 fps, once | the boss's position | overload | a white wash over the arena with dark shadow wedges behind the crystals |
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
| `mutants/boss_dread_maw_gnash` (+ `_beached`) | The Dread Maw's new moves (movesets design §3, M7): Gnash (three bites in a row, each a step forward and a 100° snap) and Beached (lying still and open for 1 s after a prowl) | 64×64 | body centre | gnash: 3 frames per bite at 12 fps; beached: looping 4 frames | the boss's position | gnash bite, beached flop | the idle sheet; a code-drawn cone per bite |
| `boss/pyroclast_magma_glob` (+ `boss/pyroclast_lava_pool`) | The Pyroclast's Magma Lob (M7): a glob arcing onto a marked spot, then a lava pool that lasts 3 s and costs 1 heart to step in | glob 24×24, pool 48×48 | centre | glob 4 frames at 10 fps; pool looping 6 frames | the landing spot | flight, pool bubbling | dashed rings, then red-orange discs |
| `mutants/boss_pyroclast_overheated` | The Pyroclast after a steam vent (M7): plates open, glowing, harmless for 1 s | 64×64 | body centre | looping 4 frames at 8 fps | the boss's position | the opening | the idle sheet and three circles over its head |
| `boss/vector_nova` (+ `mutants/boss_vector_reboot`) | The Vector's Nanite Nova (M7): a 0.9 s charge, then a burst 80 units round it; and Reboot, its 1 s opening after the wire grid | nova 192×192; reboot 64×64 | centre | nova 6 frames at 12 fps, once; reboot looping 4 frames | the boss's position | charge, burst; sparking still | a dashed yellow disc, then a flash; three circles |
| `boss/rime_blink_mark` (+ `mutants/boss_rime_stalker_frozen`) | The Rime Stalker's Blink (M7): the frost mark where it will reappear, past the diver, then its 120° cleave back; and Frozen, its 1 s opening after | mark 64×64; frozen 64×64 | centre | mark looping 6 frames; frozen looping 4 frames | the mark's spot; the boss's position | mark pulsing, ice crust | a dashed ring and a frost cone; three circles |
| `vfx/bubble` | Beefcake Gland's bubble around the diver, while it is up (design §12.4) | 104×104 | 52, 52 (centre) | looping, about 4–8 at ~6 fps | 4 world units above the diver's centre | up only. The pop is a ring burst from the effects code, and the regrow meter stays a code-drawn arc. | the art agent's code-drawn bubble (radius 25 world units): sheen, glow, glint and two orbiting pearls |
| `vfx/fury` | The low-heart fury aura: shown while Desperado Dose (≤2 hearts) or Last Gasp Glory (1 heart) is active, so the big damage boost is visible | 104×104 | 52, 52 (centre) | looping, 8 frames at 8 fps | 4 world units above the diver's centre | active only | two heart-red rings pulsing at 2 Hz (radius ~20 and ~28). Heart red, not danger yellow: it's the player's own buff. |
| `boss/tell_cracked_ring` | Where an Amalgam tentacle will rise (Hive Mother) | 64×64 | centre [32, 32] | looping, 6 frames at 8 fps | the tentacle's base | warn phase (0.9 s) | a dashed yellow ring |
| `boss/amalgam_tentacle_erupt` | The tentacle bursting up | 64×128 | 32, 118 (base) | 6 frames at 10 fps, played once | the tentacle's base | start of the aim phase | (then `boss/tentacle`) |
| `boss/tentacle` | Amalgam rising tentacle (Hive Mother), swaying while it aims | 64×128 | 32, 118 (base) | looping, 4 frames at 8 fps | tentacle base | rest of the aim phase | a purple stalk with a round knob |
| `mutants/boss_amalgam_gulp` (+ `_burrow`, `_surface`) | The Amalgam's new moves (movesets design §4, M4): Maw Gulp (0.7 s inhale with the maw wide, then the bite); Burrow (sinking into the floor, then bursting up and stuck for 1 s) | 160×160 | 80, 150 (feet) | played once, 8–10 fps | the boss's position | gulp, burrow sink, surface | the idle sheet (the body fades to 22% while under). The bite reach, inhale streaks, ripple and eruption ring stay code-drawn. |
| `boss/amalgam_sweep_arm` | The giant tentacle that sweeps half the arena (full 240 units long) | 64×512 | 32, 496 (root) | 4 frames at 10 fps, looping | from the boss, rotated to the arm angle | sweep (0.6 s) | a thick purple line. The half-disc tell stays code-drawn with distance guide rings. |
| `boss/amalgam_sac` (+ `_burst`) | An egg sac the Amalgam lobs: lands, pulses for 1.5 s, hatches 2 swarmers unless dashed through or shot | 24×24 | centre, feet at bottom | 4 frames at 6 fps, pulsing (burst: 6 frames, once) | where it lands | prop, until it hatches or breaks | a purple square (a purple dot in flight) |
| `boss/amalgam_bloom_wall` | The wall of tentacles that rises along every wall when the Amalgam blooms (once, near death) and stays | 48×48 tile | tiles along the 50-unit band | 4 frames at 6 fps, swaying | the bloom band | bloom, after its 1.5 s warning | purple band with swaying stalks |
| `vfx/tentacle_slam` | Amalgam overhead tentacle slam (full 120-unit strike impact) | 80×260 | 40, 248 (base) | 6 frames at 10 fps, played once then held | tentacle base, drawn upward and rotated onto the aim line | slam, retract | the full 120-unit strike corridor is covered by the sprite with lateral bone scythes and cavitation plumes |
| `vfx/fx_dash_burst` | Cavitation hydro-jet dash thrust plume | 48×48 | 24, 24 (centre) | 6 frames at 12 fps | diver heels pointing opposite dash | active dash | none |
| `vfx/fx_skid_marks` | Skid Marks thermite scorched floor tread | 32×32 | 16, 16 (centre) | 6 frames at 8 fps | ground zone | active trail | undulating code puddle |
| `icons/icon_rusty-hook` (+ `toxic-drool`, `plague-pustule`, `popped-rivets`, `meltdown-core`, `barnacle-boots`) | The status items (design 2026-11-02 V2, V2b): rupture starter, toxin starter, spreader, rivet splash, exposure payoff, dash rupture | 32×32 (item revamp: docs/2026-11-02-item-art-revamp.md) | centre | 1 | the card tile | static | two-letter initials on the rarity tile (RH, TD, PP, PR, MC, BB) |
| (none: stays code-drawn) | Status meters, only under the auto-aim target and the boss (Elden Ring lock-on): blood red for rupture, Radiation green for toxin, filling as hits build up. Other poisoned enemies pulse green on their own sprite instead | n/a | n/a | n/a | under the enemy | per status with buildup | thin bars with an ink back. A trigger draws a jagged ring in the same colour. Code-drawn on purpose: the bar must match the real meter. |

## Mythic hooks

Specs and concepts are in `docs/2026-11-07-art-brief-mythics.md`.

**How they work:**
- **One-shot sheets** are pushed by the sim as `world.events.mythic` and played by `render/fx.js` through `render/mythic-fx.js`. A one-shot plays once and holds its last frame until it ends.
  - Without a sprite, each lasts the time listed; with one, frames ÷ fps.
- **Looping sheets** are drawn by `render/draw.js`.
- **At 2×** means the sheet is authored at 1 art px per world unit and drawn at twice that size.

| Sheet | What it is | Frame size | Anchor | Frames | Drawn at | States | Placeholder today |
|---|---|---|---|---|---|---|---|
| `fx/gut_vortex_s` (+ `_m`, `_l`) | Black Hole Burps' hole, by its live radius: s up to 60, m up to 90, l beyond | 96×96, 160×160, 224×224, all at 2× | centre | 8 at 12, 10 and 8 fps, looping | the hole's centre | growing | `world/fx_black_hole` scaled to the real radius, or the code swirl. The dashed core ring stays code-drawn. |
| `fx/vortex_held` | A foe held in the core: streaks pulled toward the centre | 32×32 | centre | 4 at 12 fps, looping | the foe, turned toward the hole | while held | three violet streaks |
| `fx/gut_vortex_open` (+ `_close`) | The hole opening on a kill; the collapse and burp at the end | 80×80 and 224×224, at 2× | centre | 5 at 15 fps; 6 at 12 fps, once | the hole's centre | open, close | a growing violet ring; a shrinking void, then a ring |
| `vfx/meat_frenzy` | Meat Pact's Fight For Your Life aura: the heartbeat on frame 0 lands on each regen tick | 104×104 | 52, 52 | 12 at 12 fps, looping | 4 units above the diver's centre | the whole 5 s | a pulsing red disc. The countdown arc and the words stay code-drawn. |
| `fx/frenzy_trigger` (+ `_heal`, `_end`) | Death denied; a heart regrown; the tendrils pulling back in | 160×160; 32×32; 104×104 | centre | 8 at 16 fps; 5 at 15 fps; 6 at 12 fps, once | the diver | trigger, each heal, end | red rings; two red dots rising |
| `ui/pact_pip` | A Meat Pact save on the HUD, after the hearts | 12×12 | centre | 2 (0 a full seal, 1 a broken one) | the HUD | per save | red squares, grey once spent |
| `fx/echo_hit` | Echo of Violence's second strike | 32×32 | centre | 5 at 20 fps, once (at most once per foe per 0.15 s) | the foe | each echo hit | two violet rings, offset |
| `fx/echo_trail` | The ghost dart one length behind the real one | 16×8 | 12, 4 (the tip) | 3 at 20 fps, looping | along the dart | in flight | a faded copy of the dart |
| `fx/midas_burst` (+ `fx/midas_coin`) | Midas Apocalypse's kill: gold flash and shatter; coins scattered from it | 112×112 at 2×; 8×8 | centre | 7 at 14 fps, once; 4 at 16 fps for 0.6 s | the kill | each kill | a gold disc and ring; spinning gold bars. The blast ring stays code-drawn. |
| `hero/shadow_clone_idle` (+ `_fire`) | Shadow Legion's clone; the fire sheet plays after each shot | 64×64 | 32, 60 (feet) | 6 at 8 fps, looping; 3 at 18 fps, once | the clone | idle, firing | the cyan hologram diver. The laser tracer stays code-drawn. |
| `fx/clone_rise` (+ `fx/clone_fade`) | The clone rising out of a black puddle; unravelling into smoke at the end of its 6 s | 64×64 | 32, 60 | 6 at 15 fps; 6 at 12 fps, once | the clone | rise, fade | a growing black ellipse; rising smoke puffs |
| `vfx/rush_ready` | Bloodrush's refreshed dash waiting (up to 1 s) | 104×104 | 52, 52 | 6 at 12 fps, looping | 4 units above the diver's centre | ready | a pulsing red ring. The chain pips stay code-drawn. |
| `fx/rush_trail` | Red afterimage behind the dashing diver | 48×48 | 24, 24 | 4 at 20 fps, looping | behind the diver, turned to the dash | dashing | three red streaks |
| `fx/rush_slash` (+ `fx/rush_refresh`) | The cut on each foe passed; the dash coming back on a kill | 64×24; 64×64 | 32, 12; 32, 32 | 4 at 20 fps; 5 at 20 fps, once | the foe, turned to the dash; the diver | each cut, each refresh | a red crescent; a red ring with sparks |
| `fx/rift_portal` (+ `fx/rift_open`) | Rewind Rift's rift; it tearing open | 48×48 | 24, 24 | 8 at 10 fps, looping; 5 at 15 fps, once | where the dash began | open, live | an amber dashed ring. The countdown arc and the path preview stay code-drawn. |
| `fx/recall_ghost` | Ghosts of the diver along the rewound path | 64×64 | 32, 60 | 3 (fade steps, picked by age) | along the path behind the diver | mid recall | fading amber circles. The rewind line stays code-drawn. |
| `fx/recall_arrive` (+ `fx/recall_cut`) | Landing back in the rift as it snaps shut; a foe cut on the path | 64×64; 32×32 | 32, 32; centre | 6 at 17 fps; 4 at 20 fps, once | the diver; the foe | end of the recall, each cut | a collapsing amber ring; an amber X |
| `hero/piece_bloodrush`, `hero/piece_rewind-rift`, `icons/icon_bloodrush`, `icons/icon_rewind-rift` | The two new items' hero pieces (aura, legs) and icons | pieces per `art-spec.md` §4; icons 32×32 | per art-spec; centre | 1–2 | the hero slot; the card | static | no piece; the initials BR and RR on the card |
| `hero/hero_weapon_bolt_sniper` | The bolt sniper, the fourth Gun of the Day (`docs/2026-11-08-art-brief-bolt-sniper.md`): held gun, then the bolt cycle after each shot | 64×24 | the grip | 5: rest, then 4 bolt frames played across the bolt window | the diver's hand, turned to the aim, up to 36 units long | rest, bolt cycle | a dark bar with a scope block and a peach bolt handle that lifts and slides back. The scope line to the target stays code-drawn |
| `hero/shot_bolt_sniper` (+ `fx/sniper_impact`) | The sniper round; it landing on each foe it hits | 16×6; 32×32 | centre | 2 at 16 fps, looping; 5 at 20 fps, once | the round; the foe | flight; impact | a small white dot with the tracer streak (the streak stays code-drawn); a white flash disc and ring |
| `hero/hero_menu_pose_sniper` | The diver holding the sniper on the briefing and home screens | 160×160 | as the other menu poses | 1 | the briefing card, home | menu | the plain idle frame |

## Items, pods, boss strafe and challenge hooks (2026-11-08)

Specs are in `docs/2026-11-08-art-brief-items-pods-challenges.md`. All are wired in `src/render/draw.js`. Each falls back to today's code shape when its sheet is missing.

| Sheet | What it is | Drawn at | Played | Placeholder |
|---|---|---|---|---|
| `hope/pod_fly`, `pod_idle`, `pod_open` | The supply pod: flying in, landed, the diver inside | the pod (green beacon, timer ring and sirens stay code-drawn) | looping | `pod_closed` / `pod_breached`, else a green disc |
| `fx/scald_aura` | Scald Aura's heat ring | the diver, scaled so the ring sits on the real radius (dashed edge stays) | looping | an orange disc |
| `fx/slip_wake` | One Slip Wake patch | each patch, sized to its radius | its frames run once over the patch's 1.6 s life | a fading cyan disc |
| `fx/barnacle_orbiter`, `fx/barnacle_hit` | Barnacle Orbit's barnacles; the chip burst on a struck foe | each orbiter; the foe while `orbitHitT` is fresh | looping; once | violet dots; none |
| `vfx/deadeye_ready`, `hero/shot_heavy` | Deadeye Stance armed; its heavy round | the diver while armed; each heavy shot (1.6×) | looping | a pulsing white ring; the normal dart at 1.6× |
| `mutants/boss_<strain>_move`, `_hop` | Every boss's strafe and hop | the boss; `_hop` while `hopT` > 0 and the boss is between attacks | looping; once | `_idle` |
| `fx/boss_call` | The boss calling its pack in at a layer break | the boss, 2.5×, over the break beat | once | none |
| `hope/drone_vip` (+ `_hit`, `_saved`, `_lost`) | The guard drone; hit; flying off when saved; breaking when lost | the drone (exit art at its last place, render-side) | looping; once | a pink circle |
| `hope/canister`, `hope/canister_grab` | Grab-all canisters; the grab pop | each canister; where it was taken | looping; once | pink rectangles; none |
| `hope/zone_emitter` | The hold-zone emitter, faster as the hold fills (1× to 3×) | the zone centre, 1.5× (the ring stays code-drawn) | looping | none |
| `fx/hunt_reticle` | The hunt target's lock-on bracket | the marked enemy (the rest of its mark stays) | looping | four code-drawn brackets |
| `fx/elite_crown` (+ `_windup`), `fx/elite_aura` | The elite's crest (yellow during its wind-up); the haze under it | over its head; under its body | looping | three triangles; none |
| `ui/event_<type>`, `ui/reward_<kind>` | Event and reward icons | the event card (48) and corner tag (12); wherever the reward glyph is drawn | static | no icon; the code-drawn reward glyph |
| `fx/trail_<element>`, `fx/impact_<element>` | Element trail behind the dart and element impact (V3; brief `docs/2026-11-20-art-brief-art-pass.md`). Wired 2026-11-20: `draw.js` shot loop (not on the burst pistol or sniper, which keep their tracers) and `fx.js` `fx.impacts` (direct hits only, not DoT ticks) | behind the dart, pointing along its flight; at the hit point | trail looping, impact once | the code-drawn element trail; no impact |
| `world/splat_0..5`, `world/gib_0..3` | Lasting floor splatter and tumbling gibs (V5). Wired 2026-11-20 in `fx.js`: a splat stays `SPLAT_LIFE` s, gibs tumble `GIB_LIFE` s; reduce effects skips both | where a mutant dies | static | code-drawn stain dots |
| `fx/suit_leak` | A deep endless hit costing extra hearts (the hunt was removed 2026-11-20). Wired in `fx.js` (a `deep` hurt event), following the diver | the diver | once | the normal hurt flash |
