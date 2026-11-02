# Art brief: sprite quality (bosses first)

**For:** the art agent (Gemini). **From:** Mathew, via Claude. **Status:** provisional; Mathew judges by playtest.

The hero diver (`hero/hero_s0_*`) and the swarmer are the quality bar. The newer bosses and boss effects fall well short of it. This brief says why, and what "done" means for every sprite from now on. Start with the Warden and the Lens, because they are in the daily rotation.

## 1. What is wrong now

Each point was checked against the files and the game code.

1. **The bosses are not drawn as pixel art. They are downscaled pictures.**
   - `tools/generate_detailed_boss_roster.py` takes a large illustration and shrinks it to 58 px with Lanczos resampling.
   - It then cuts the alpha at 120 and adds an automatic 1 px outline.
   - The results:
     - mushy, unreadable details;
     - jagged edges;
     - colours that come from resampling, not from a palette.
2. **The animations are one still image with shapes pasted on.**
   - Every Warden sheet (idle, brace, charge, pound) is the same body pose. Only these change:
     - small rectangles: flames, a stripe, an orange cone;
     - a 1–2 px bob.
   - Nothing about the body tells the player "it is about to charge" or "it is about to slam".
   - The Lens "sweep" is the same diamond with a white circle growing in the middle; the crystal never turns toward its beam.
3. **The bosses are drawn at half size.**
   - The boss hitbox is 34 units in radius, so it is 68 units across.
   - At 2 art px per world unit, the body should be about 136 art px across.
   - Today the frames are 64×64, so in game the Warden is about the hero's size, floating inside its own hitbox. See the image `scale_now.png` that came with this brief.
4. **The Warden disappears into the floor.**
   - Its body is near-black navy on a navy floor (`#15133A`).
   - Its body also carries acid-yellow hazard stripes. Yellow `#F4E04D` is reserved for danger tells, and your own `docs/ART-GUARDRAILS.md` says so too.
5. **The ground-pound effect does not match its hit.**
   - The hit is a clean circle 190 units out, with a 60° safe gap.
   - The sprite is a wobbly dotted ring, so the player cannot read where the gap is.
   - The code already draws the real ring and gap in yellow. The sprite should only add the slam's dust and debris at the boss's feet.

## 2. Rules for every new sprite

1. **Draw at the final pixel size.**
   - Draw every frame pixel by pixel at its final resolution, on a fixed palette.
   - You may use an illustration as a reference to trace from, and a script may assemble finished frames into a sheet.
   - Never use a script that resizes, resamples or thresholds a picture to produce the shipped pixels.
2. **Every attack frame is a new pose.** Pasting an effect on a still body is not animation. Each attack sheet follows three beats:
   - **anticipation:** the body winds up, the boss's own readable "tell";
   - **action:** a smear or stretch frame;
   - **recovery:** the body settles and is open to attack.
3. **The silhouette must change between phases.**
   - Shrink the frame to in-game size and fill the body solid black.
   - Idle, wind-up and attack must still be tellable apart.
4. **Size comes from the hitbox.** Body width ≈ hitbox diameter × 2 art px. See the table in §3.
5. **Contrast against the floor.**
   - The floor is `#0B0A1F` / `#15133A` / `#232055`.
   - A body's main mass must be clearly lighter than `#232055`, or carry a 1–2 px rim light on its top and outer edges.
   - Check it on the review board's floor colour, never on white or grey.
6. **Colour roles.** These come from `docs/ART-GUARDRAILS.md`; keep them.
   - Warm and mint belong to the player.
   - Cool violets and blues belong to mutants.
   - Danger yellow `#F4E04D` is only for tells, never part of a body.
7. **Effects whose shape the game already draws stay decoration.**
   - The yellow rings, lanes and wedges are code-drawn so they always match the real hit.
   - An effect sprite adds texture at the source (dust, sparks, a muzzle glow). It never redraws the hit shape at a different size.
8. **Timing comes from the game.**
   - Frame count × (1 / fps) must equal the phase length below.
   - One-shot sheets set `"loop": false` (or omit it); the game then holds the last frame. Looping sheets set `"loop": true`.

## 3. Specs for the Warden and the Lens

Both bosses have a hitbox radius of 34 units. Frames are **160×160**, with the anchor at the body centre `[80, 80]`. The body is about 136 px across, which leaves room for limbs and effects to reach out.

**Warden** (Sentinel days). The hero should read as a third of its height.

The Warden charges in any direction, but the game can only flip a sprite left or right. So every Warden pose faces the camera and is left-right symmetric. The yellow lane shows the direction; the pose shows that a charge is coming.

| Sheet | Plays | Length | Frames @ fps | Key poses |
|---|---|---|---|---|
| `_idle` | loop | — | 4 @ 6 | heavy breathing; shoulders rise and fall 2–3 px |
| `_move` | loop | — | 6 @ 10 | a lumbering stomp; weight shifts side to side |
| `_brace` | once | 0.85 s | 7 @ 8 | crouches low, head dropped below the shoulder line, back thrusters venting sparks. The pose alone should say "charge". |
| `_charge` | loop | 0.5 s | 4 @ 8 | a smear frame: body stretched about 15% taller, thrusters at full flame beyond the outline |
| `_stunned` | loop | 1.3 s | 4 @ 6 | slumped, armour plates open, the weak point lit |
| `_pound` | once | 1.3 s | 0.7 s rise + 0.6 s slam = 10 @ 8 | both arms rise overhead for frames 1–5; the slam lands on frame 6 (at 0.7 s); then recovery |
| `boss/fx_warden_ground_pound` | once | 0.6 s | 6 @ 10, 96×96 | dust and debris bursting at the feet only. No ring; the code draws it. |

**Lens** (Prism Core days). It floats, so it has no walk; it drifts.

| Sheet | Plays | Length | Frames @ fps | Key poses |
|---|---|---|---|---|
| `_idle` | loop | — | 6 @ 8 | a slow facet rotation; the orbiting shards bob |
| `_tell` | once | 0.8 s | 6 @ 8 | the shards pull in tight and the core brightens: the beam is coming |
| `_sweep` | loop | 2.0 s | 4 @ 8 | the core blazing, the shards spread wide |
| `_fan` | once | 0.4 s | 4 @ 10 | the shards fling outward |
| `boss/fx_prismatic_beam` | loop | — | 4 @ 12 | the beam texture, tiled along the 220-unit beam. Keep it 32 px tall and no wider. |

The beam's real line and width are code-drawn. The body sprites must face no particular direction, because the beam is drawn separately.

Note that `_tell` is a new sheet name. The game already plays it if it exists.

The game times each boss attack sheet from the start of its phase, so a one-shot sheet always starts at frame 1.

## 4. How to deliver

Work on one boss at a time.

1. **Key poses first.**
   - For each sheet, deliver three still frames: anticipation, action, recovery.
   - Show them at true in-game size next to the hero, on the floor colour (`/preview.html`).
   - Mathew approves or redirects before any in-betweens are drawn.
2. **Then the full sheets**, with their manifest entries.
3. **Self-check before committing:**
   - `python3 tools/verify_art_guardrails.py` passes;
   - the review board shows every phase at 1× zoom;
   - the black-fill silhouette test passes;
   - the sprite fills its yellow hitbox ring.
4. **Scope:**
   - Commit only `assets/`, `tools/` art scripts, and docs.
   - Gameplay code in `src/` (attack patterns, boss rotation, spawns) is Claude's. Ask for it, don't write it.
   - Never commit files in another agent's worktree.

## 5. Why this approach (prior art, provisional)

- **Dead Cells.** The art team builds each animation from posed key frames and rejects any frame that is not a new pose. That is why its monsters read at speed.
- **Enter the Gungeon.** Every boss attack opens with an exaggerated body wind-up pose before the bullets. The pose is the tell, so players learn bosses by silhouette.
- **Hyper Light Drifter.** It keeps a strict palette with high value contrast between characters and the floor, so small sprites on dark floors stay readable.
- **Pedro Medeiros (Celeste, TowerFall).** His pixel-art tutorials teach anticipation, smear and recovery frames, and drawing at native resolution instead of downscaling.

## 6. Review of round 1 (2026-11-02)

This covers the key poses in `assets/boss_review/`. Mathew has the final say in playtesting.

### Lens: go ahead to full sheets

`lens_authentic/*_clean.png` is the quality this brief asks for:
- facets drawn with real light and shade;
- it fills its hitbox;
- each phase has its own silhouette.

Measured against idle, the silhouettes differ by 22% (tell), 34% (sweep) and 42% (fan). Build the full sheets from these poses, using the frame counts in §3.

### Warden: redraw before any sheets

Size, floor contrast and colour roles are now right. Two things still block it.

1. **It is drawn by code.**
   - `tools/build_warden_key_poses.py` builds it from 63 rectangle and polygon calls, which rule 1 bans.
   - That is why it reads as flat boxes, with no form, no material and no light.
   - Redraw it by hand to the Lens's standard:
     - light from the top left;
     - a 3–4 step value ramp per material (armour plate, joints, visor);
     - a rim light on the top edges.
   - It is an "armoured hulk" (design §12.3), so heavy plating is right.
2. **The attack poses look alike.**
   - Brace, charge, slam impact and stun are all symmetric squats of about the same height: 115, 116, 111 and 109 px.
   - At phone size the player can't tell a brace from a charge.
   - Two poses already read; keep them:
     - the pound wind-up, with its arms overhead (149 px tall);
     - the stun's opened chest core.
   - Give every other phase one feature that still shows in the black-fill silhouette:
     - **brace:** the head drops below the shoulder line, and the back thrusters vent sparks past the outline;
     - **charge:** a smear frame, about 15% taller, with full thruster flame beyond the outline;
     - **move:** one foot clearly off the floor in alternate frames. Today it differs from idle by only 16%.
   - The poses face the camera and stay symmetric (see §3). The direction comes from the yellow lane.

Resubmit the Warden key poses on the same review sheet. It works well. Before redrawing, read the brace, charge, slam-impact and stun cells of the silhouette column side by side.

## 7. After the Warden and Lens

The same rules apply to:
- the Amalgam boss sheets;
- the tentacle sheets;
- the endless-only bosses (Dread Maw, Pyroclast, Vector, Rime Stalker). These have no attack code yet, so give them only `_idle` and `_move` until Claude adds their attacks.
