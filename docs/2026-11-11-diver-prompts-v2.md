# New divers, round 2: six super-soldier builds with PixelLab prompts

> **Superseded** by `docs/2026-11-11-chibi-divers-guide.md` (chibi proportions, tactical pack design).

**From:** Mathew, via Claude, 2026-11-11. **Status:** provisional prompts. Nothing here is in the game.

## What went wrong in round 1

- **Every result was the same character:** a bulky blue armoured soldier with orange trim. The prompts all said "armoured diver soldier", so the model drew its default soldier each time.
- **The colour was one hue plus trim.** Small orange accents vanish at 64 px.
- **The backpacks were huge.** "Tank" and "life-support pack" got drawn as large as the torso.

## What makes a good pixel sprite (the research)

1. **Silhouette first.** Fill the sprite black: you should still know who it is. Each build below gets one shape no other build has, such as a crest, an oversized limb, a stalk or a shell.
2. **One focal point.** The eye goes to the brightest, highest-contrast spot. Put it on the helmet.
3. **Every pixel earns its place.** At 64 px, a few big readable features beat lots of tiny ones. "More detail" means clearer plates, seams and highlights, not more parts.
4. **A small palette with three roles,** about 12–16 colours per sprite:
   - **60% primary** (the armour);
   - **30% secondary** (panels and contrast);
   - **10% accent** (the glow, the focal point).

   Pick the accent opposite the primary on the colour wheel.
5. **Hue-shifted ramps.** Shadows shift cooler (toward blue or purple), not just darker. Highlights shift warmer (toward yellow). This is what makes colour feel rich instead of muddy, as in the Endesga 32 palette.
6. **Uniqueness comes from role and design language,** not gimmicks: each soldier has a distinct helmet shape, armour cut and gear that says what they do. All of them are normal human builds.

Sources:
- [Pixel art design for game dev](https://alaingalvan.medium.com/pixel-art-design-for-game-dev-32d22c83a296)
- [Designing a great pixel art character (Kaze and the Wild Masks)](https://blog.unity.com/fr/games/kaze-and-the-wild-masks-designing-a-great-pixel-art-character)
- [Sprite silhouette test](https://freegamesprites.com/es/news/sprite-silhouette-test-character-readability)
- [Colour theory for pixel art](https://pixelpaletteswap.pages.dev/guides/color-theory-for-pixel-art.html)
- [Hue-shifted ramps](https://ziva.sh/tools/pixel-art-palette-generator)
- [Visual direction, constraint and contrast](https://playniax.itch.io/pixel-hero/devlog/1332410/visual-direction-constraint-and-contrast)

## Settings

- **Mode:** v3, which costs 2 generations per test. Once a design is picked, redo it in **Pro Flash** with the colour palette box filled in, so the colours are locked across all directions (6 generations).
- **View and size:** Low Top-Down, 64px.
- **Detail and outline:** Highly detailed, Selective outline.

## The six builds

Every one is a human futuristic super-soldier diver with a normal human build, no animal themes and an original design. They differ by role, helmet shape, armour cut and colour. Paste the whole block.

### 1. VANGUARD: assault

Crimson (60%), gunmetal (30%), cyan (10%).

```
High quality detailed sci-fi pixel art, an elite futuristic super-soldier diver, assault specialist, athletic human build in sleek powered armour. An angular streamlined helmet with a single wide glowing cyan visor bar, sharp layered shoulder plates, a slim armoured chest with a glowing cyan power core. Crimson red armour plates with gunmetal grey undersuit and joints, clean panel lines. A compact flat pack on the back no bigger than the shoulders. Colour split: 60% crimson, 30% gunmetal, 10% glowing cyan. Hue-shifted shading: shadows deep purple-red, highlights warm orange. No visible face. Clear silhouette, selective dark outline, crisp clean pixel art.
```

### 2. SENTINEL: heavy defender

Sand tan (60%), charcoal (30%), electric blue (10%).

```
High quality detailed sci-fi pixel art, an elite futuristic super-soldier diver, heavy defender, broad strong human build in thick powered armour. A squared heavy helmet with a narrow vertical glowing electric-blue visor slit, a large armoured shield plate built into the left forearm, thick layered chest and thigh plates. Sand tan armour plates with charcoal undersuit and joints, stencilled unit numbers on the shoulder. A compact flat pack on the back no bigger than the shoulders. Colour split: 60% sand tan, 30% charcoal, 10% glowing electric blue. Hue-shifted shading: shadows brown-purple, highlights pale yellow. No visible face. Clear silhouette, selective dark outline, crisp clean pixel art.
```

### 3. SPECTER: stealth recon

Matte black-violet (60%), slate (30%), magenta (10%).

```
High quality detailed sci-fi pixel art, an elite futuristic super-soldier diver, stealth recon specialist, slim agile human build in lightweight armour. A smooth faceless helmet with a thin glowing magenta visor line, a fitted hood over the helmet, a short scarf at the neck, slim segmented armour on the chest and shins. Matte black-violet armour with slate grey panels and thin glowing magenta seams. A very small flat pack on the back. Colour split: 60% black-violet, 30% slate grey, 10% glowing magenta. Hue-shifted shading: shadows deep indigo, highlights cool lilac. No visible face. Clear silhouette, selective dark outline, crisp clean pixel art.
```

### 4. MARSHAL: command

Arctic white (60%), steel blue (30%), red (10%).

```
High quality detailed sci-fi pixel art, an elite futuristic super-soldier diver, squad commander, tall upright human build in polished powered armour. A tall angular helmet with a glowing red T-shaped visor and a short antenna on one side, a raised armoured collar, a short armoured tabard hanging from the belt, a rank chevron on the shoulder. Arctic white armour plates with steel blue undersuit and trim. A compact flat pack on the back no bigger than the shoulders. Colour split: 60% white, 30% steel blue, 10% glowing red. Hue-shifted shading: shadows cool blue-grey, highlights warm cream. No visible face. Clear silhouette, selective dark outline, crisp clean pixel art.
```

### 5. RANGER: marksman

Forest green (60%), khaki (30%), orange (10%).

```
High quality detailed sci-fi pixel art, an elite futuristic super-soldier diver, long-range marksman, lean human build in medium armour. A rounded helmet with a glowing orange visor and a flip-down targeting scope over one eye, a chest rig with ammo pouches, armoured knee and elbow pads, fingerless armoured gloves. Forest green armour plates with khaki webbing and pouches. A compact flat pack on the back no bigger than the shoulders. Colour split: 60% forest green, 30% khaki, 10% glowing orange. Hue-shifted shading: shadows blue-green, highlights yellow-green. No visible face. Clear silhouette, selective dark outline, crisp clean pixel art.
```

### 6. RAIDER: demolitions

Hazard yellow (60%), black (30%), red (10%).

```
High quality detailed sci-fi pixel art, an elite futuristic super-soldier diver, demolitions expert, stocky strong human build in rugged powered armour. A rugged helmet with twin round glowing red lenses and a respirator jaw piece, a bandolier of explosive charges across the chest, heavy armoured gloves, black-and-yellow warning stripes on the forearms. Hazard yellow armour plates with black undersuit and joints. A compact flat pack on the back no bigger than the shoulders. Colour split: 60% hazard yellow, 30% black, 10% glowing red. Hue-shifted shading: shadows orange-brown, highlights pale cream. No visible face. Clear silhouette, selective dark outline, crisp clean pixel art.
```

## Budget

9 generations are left on the trial: enough for four v3 tests at 2 each. Suggested order: VANGUARD, SPECTER, RAIDER, MARSHAL, because those four are the furthest apart in colour and silhouette.

## Still open

- **The hero rule.** CLAUDE.md says the hero is the mint diver. New divers would be unlockable alternates; see `docs/2026-11-11-new-divers-brief.md`.
- **Mirroring.** The game draws the west-facing directions by flipping the east-facing ones. SENTINEL's shield and RANGER's scope swap sides when flipped. That's fine for looks, but say so if it bothers you.
