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
| `mutants/boss_warden_idle` (+ `_move`, `_brace`, `_charge`, `_stunned`, `_pound`) | The Warden, the boss on Sentinel days (design §12.3): braces, charges a locked lane (3 hearts), stands stunned, and from layer 2 ground-pounds a shockwave ring with a safe gap (2 hearts) | 64×64 | body centre | looping, 8 fps | the boss's position | each phase uses its own sheet; the charge falls back to `_brace`, anything else to `_idle`. `_idle`, `_move` and `_brace` exist; `_charge`, `_stunned` and `_pound` are open. | (in art) |
| `mutants/boss_lens_idle` (+ any phase: `_tell`, `_sweep`, `_recover`, `_fan`) | The Lens, the boss on Prism Core days (design §12.3): shows the 90° it will sweep, sweeps a beam through it (2 hearts), then fires a crystal fan (3 shards, 5 from layer 2; 1 heart each); on layer 3 two beams sweep 180° apart | 64×64 | body centre | looping, 8 fps | the boss's position | `_idle` exists; it is used for every phase | (in art) |
| `boss/fx_prismatic_beam` | The Lens's beam | 32×32 | centre | looping, 12 fps | tiled end to end along the beam, rotated onto it (220 units long, so ~14 tiles) | sweep | layered violet, cyan and white code lines. The tell (a faint yellow wedge over the whole sweep plus a dashed start line) and the fan's glow stay code-drawn. |
| `boss/lens_crystal_shard` | A crystal-fan shard | 16×16 | centre | looping, 12 fps | the shard, rotated to its flight | in flight | the ordinary enemy shot |
| `boss/fx_warden_ground_pound` | The Warden's slam as the shockwave leaves | 96×96 | centre | 6 frames at 10 fps, played once | the boss's position | pound, ring phase | none. The ring that hurts (190 units, with its gap), the brace lane (as wide as the boss, 260 long) and the charge streak stay code-drawn in danger yellow, so they always match the hit. `boss/tell_charge_lane` is unused: 32×64 is far smaller than the lane. |
| `vfx/bubble` | Beefcake Gland's bubble around the diver, while it is up (design §12.4) | 104×104 | 52, 52 (centre) | looping, about 4–8 at ~6 fps | 4 world units above the diver's centre | up only. The pop is a ring burst from the effects code, and the regrow meter stays a code-drawn arc. | the art agent's code-drawn bubble (radius 25 world units): sheen, glow, glint and two orbiting pearls |
| `vfx/fury` | The low-heart fury aura: shown while Desperado Dose (≤2 hearts) or Last Gasp Glory (1 heart) is active, so the big damage boost is visible | 104×104 | 52, 52 (centre) | looping, 8 frames at 8 fps | 4 world units above the diver's centre | active only | two heart-red rings pulsing at 2 Hz (radius ~20 and ~28). Heart red, not danger yellow: it's the player's own buff. |
| `boss/tell_cracked_ring` | Where an Amalgam tentacle will rise (Hive Mother) | 48×48 | centre | looping, 6 frames at 8 fps | the tentacle's base | warn phase (0.9 s) | a dashed yellow ring |
| `boss/amalgam_tentacle_erupt` | The tentacle bursting up | 48×64 | 24, 56 (base) | 6 frames at 10 fps, played once | the tentacle's base | start of the aim phase | (then `boss/tentacle`) |
| `boss/tentacle` | Amalgam rising tentacle (Hive Mother), swaying while it aims | 48×64 | 24, 56 (base) | looping, 4 frames at 8 fps | tentacle base | rest of the aim phase | a purple stalk with a round knob |
| `vfx/tentacle_slam` | Amalgam overhead tentacle slam (Hive Mother) | 48×80 | 24, 70 (base) | 6 frames at 10 fps, played once then held | tentacle base, drawn upward and rotated onto the aim line | slam, retract | (always under it) the code-drawn line: the hit is 120 units long, far longer than the sprite, so the line shows it exactly |
| `vfx/fx_dash_burst` | Cavitation hydro-jet dash thrust plume | 48×48 | 24, 24 (centre) | 6 frames at 12 fps | diver heels pointing opposite dash | active dash | none |
| `vfx/fx_skid_marks` | Skid Marks thermite scorched floor tread | 32×32 | 16, 16 (centre) | 6 frames at 8 fps | ground zone | active trail | undulating code puddle |
