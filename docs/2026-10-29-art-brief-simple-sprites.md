# Art brief for Gemini: simpler sprites (2026-10-29)

This replaces the hero model in `docs/2026-10-28-art-brief-stance-and-floor.md` §1. It does not change the floor tiles.

## Why

From Mathew's phone playtest on 2026-10-28:

- The current hero and enemies have more detail than a phone can show. At play size they blur together, and on a small screen you can't tell what you're fighting.
- The detailed hero is also hard to animate. The walk, dash and flinch sheets came out wobbly: the whole body is redrawn each frame, the walk repeats a pose, and soft shading turned into checkerboard patches under the binary-alpha rule.
- Mathew wants the look of **Archero, Survivor.io and Enter the Gungeon**. That means simple, chunky figures that read instantly, not a detailed character we keep trying to nail.

Keep the identity (a mint containment-suit diver with a gold visor and a lavender pack) but drop the detail.

## The reference

`docs/art-ref/2026-10-29-simple-style-sheet.png`, drawn in code by `docs/art-ref/2026-10-29-simple-style-sheet.py`. Match its proportions, palette and outline. Feel free to improve the drawing, but not the rules below.

## Rules for every sprite

1. **Size:** the diver and normal enemies are **24×24** inside a 32×32 frame (anchor: feet at the bottom centre). Large enemies (lunger, puffer) are 32×32 inside 40×40. The boss is 64×64.
2. **A 1px ink outline (`#07060F`) around everything.** This is what makes sprites readable on the navy floor.
3. **3–4 colours per sprite**, plus the outline and white eyes. No gradients, no soft shading, no glow. One flat shade colour is allowed.
4. **Binary alpha only:** every pixel fully solid or fully clear. Never fake translucency with a checker pattern.
5. **Chunky proportions:** the head is about a third to half of the height, with short limbs and a clear silhouette. It should be recognisable as a solid black shape.
6. **Hero colours:**
   - suit mint `#7CF5D0`, shade `#3FC9A4`;
   - visor gold `#FFC43D` (one bar, facing the direction of travel);
   - pack lavender `#B9A4FF`;
   - gun: a short ink bar held across the body.
7. **Enemy colours:** one bold colour each, chosen to never clash with the hero mint, the warning yellow `#F4E04D` or the pod orange `#FFB36B`. All enemies have white eyes.

   | Enemy | Colour | Silhouette |
   | --- | --- | --- |
   | swarmer | `#E04E9A` magenta | round blob |
   | runner | `#FF5252` red | small arrowhead |
   | lunger | `#9E5CFF` violet | long body, spiked back |
   | spitter | `#B6E34A` lime | round, big mouth |
   | eel | `#5C7CFF` blue | wavy band |
   | puffer | `#FF8C3C` burnt orange | spiky ball |

## Animation: keep it tiny

Simple sprites animate with **squash, bob and lean**, not drawn limbs. Keep the body identical between frames: only the parts named below move.

| Sheet | Frames | What moves |
| --- | --- | --- |
| `hero_s1_idle` | 4 @ 6 fps | whole body bobs 1px down on frames 3–4 |
| `hero_s1_walk` | 4 @ 10 fps | legs swing (stub left, both, stub right, both); 1px bob on frames 2 and 4 |
| `hero_s1_dash` | 3 @ 12 fps | squash 1px, lean 2px forward, then lean 1px |
| enemy `*_move` | 2 @ 6 fps | squash 1px on frame 2 |

- **Hurt and flinch need no sprite.** The game draws a white flash and knockback in code.
- **Death needs no sprite either.** The game tilts, sinks and fades the sprite in code.
- **Guns:** draw the gun as a separate 12×6 sprite per Gun of the Day (pistol, rifle, shotgun), so the game can place it in the hands. Don't bake it into the body.

## Deliverables and checks

- Put the files in `assets/hero/` and `assets/mutants/` with new names (`hero_s1_*`, `*_s1_*`), so nothing old is overwritten until Mathew picks.
- Register each one in `assets/manifest.json`, with `frameW`, `frameH`, `frames`, `fps` and `anchor`.
- `python3 tools/verify_art_guardrails.py` must pass.
- Build a gallery page that shows each sheet animating at 1× and 4×, the way the last drop did, so Mathew can judge them on his phone.
- Don't edit `src/`. Claude wires the new sheets in once Mathew picks.
