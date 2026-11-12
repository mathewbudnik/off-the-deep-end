# Chibi divers: a design guide and prompts for new characters

**From:** Mathew, via Claude, 2026-11-11. **Status:** provisional. Supersedes the prompts in `docs/2026-11-11-diver-prompts-v2.md`.

**The goal:** new human super-soldier divers that are built like our mint diver (chibi) but look nothing like it: a different helmet, pack, armour cut and colour for each. Not recolours, and no animals or gimmicks.

## 0. Lessons from the first two tests (read first)

- **Never write "diver", "dive pack", "tank" or "hoses" in a prompt.** The first test (VANGUARD v1) came out as a scuba diver in a round glass dome with twin cylinders, because those words pull the model toward scuba gear. Describe a *soldier* and a *power module*, and say "not a scuba diver, not an astronaut".
- **Say "slim, lean, not bulky"** and name the helmet shape directly (for example "a smooth rounded-rectangle military helmet with one wide curved visor, an angular chin guard and cheek vents; no round glass dome"). Don't name other games' helmets in the prompt; describe their shape language instead.
- **VANGUARD v2** (sleek soldier wording below) is the first result that reads as a super-soldier: a slim chibi build, a visored helmet, a glowing chest light, a flat back module. Watch for: the east-facing view has an odd round eye, and the back view can grow a face-like pattern on the pack.

## 1. What makes the mint diver the mint diver (measured from `assets/hero/diver_side_idle.png`)

- **Proportions:** 54 px tall, about 28 px wide. The head (helmet plus rebreather) is about 40% of the height, so it's roughly 2.5 heads tall.
- **Silhouette:** a big rounded helmet, wide shoulders, a short torso, and chunky legs at least 3 px wide with big boots. The legs are short, so the character feels stubby and strong.
- **Detail lives on the helmet:** a visor with a bright glint, a rebreather with ridges, and a stepped crown. Everything else is simple big plates.
- **Shading:** a 1 px dark outline, light from the top left, shading in clusters of 2 or more pixels, never checkerboards.
- **Palette:** about 12 colours, with a single loud accent (the orange-red visor) on a calm main colour.

## 2. Rules every new diver follows

1. **Chibi:** about 2.5 heads tall, a helmet that takes up about 40% of the height, a small torso, short chunky limbs, and big gloves and boots.
2. **Human:** two arms, two legs, a normal person inside armour. No face visible, no animal shapes.
3. **A different helmet silhouette** for each diver (see section 4). This is the main thing that sets them apart.
4. **A different pack** for each diver, always compact. Never cylinders, tubes or loops sticking out: that's what went wrong last time.
5. **Colours:** 60% main, 30% second colour, 10% glowing accent, with the accent opposite the main colour on the colour wheel. Shadows shift cooler and highlights warmer.
6. **Detail the way the mint diver does it:** a few big, clear plates and one detailed helmet, not lots of tiny parts.

## 3. The tactical pack (what we mean)

This is the design that should replace the loopy tubes. Each diver gets their own variation, but all are:

- one **flat rectangular box** on the back, no bigger than the shoulders;
- **two shoulder straps**, clearly visible from the front;
- **a small round pressure gauge** or a small light as the one detail;
- **two short hoses** that go straight to the sides of the helmet, not loops;
- **a raised top plate and darker bottom edge**, so it reads as a box with depth.

## 4. The six divers

| Diver | Role | Helmet silhouette | Pack variation | Colours (60 / 30 / 10) |
| --- | --- | --- | --- | --- |
| **VANGUARD** | assault | sloped angular full-face helmet, one wide visor bar | flat box with a status light | crimson / gunmetal / cyan |
| **SENTINEL** | heavy defender | wide squared "bucket" helmet, a narrow vertical visor slit | thick box with a spare filter on top | sand tan / charcoal / electric blue |
| **SPECTER** | stealth recon | smooth round hooded helmet, a thin visor line | a small slim satchel with an antenna | black-violet / slate / magenta |
| **MARSHAL** | commander | tall helmet with a small crest and a T-shaped visor | box with a rank stripe | white / steel blue / red |
| **RANGER** | marksman | rounded helmet with a flip-down scope over one eye | box with a rolled mat strapped on top | forest green / khaki / orange |
| **RAIDER** | demolitions | helmet with a respirator jaw and twin round lenses | box with charges strapped on the sides | hazard yellow / black / red |

## 5. Prompts

Settings for each: **Create character, v3**, **Low Top-Down**, **64px**, **Highly detailed**, **Selective outline**. Each costs 2 generations.

Every prompt starts with this style line (the one that worked):

> Pixel art sci-fi super-soldier in sleek futuristic armour, chibi proportions: a big head with a cool military helmet, a slim narrow torso, slim arms and legs, about 3 heads tall, athletic and lean, not bulky. On the back a small flat armoured power module with a single status light, nothing sticking out. No visible face. Heroic military sci-fi look, not a scuba diver, not an astronaut. Clean 1px dark outline, strong clustered shading from the top left, bold readable shapes.

Then add the helmet, armour and colours, with no mention of diving. The VANGUARD prompt that worked:

> Helmet: a smooth rounded-rectangle military helmet with one wide curved glowing cyan visor, an angular chin guard, small cheek vents and a raised ridge along the top; no round glass dome. Crimson red armour plates over a gunmetal grey undersuit, layered angular shoulder plates, a small glowing cyan chest light, thin armoured gloves and boots. Colours: 60% crimson, 30% gunmetal, 10% glowing cyan.

The five prompts below still need the same treatment (remove diving words, name the helmet shape up front); they are untested.

Then add one of these:

**VANGUARD**
```
Assault soldier. A sloped angular full-face helmet with one wide glowing cyan visor bar and a stepped crown. Crimson red armour plates, gunmetal grey undersuit, layered shoulder plates, a small glowing cyan chest core, and a status light on the pack. Colours: 60% crimson, 30% gunmetal, 10% glowing cyan.
```

**SENTINEL**
```
Heavy defender. A wide squared bucket helmet with a narrow vertical glowing electric-blue visor slit. Sand tan armour plates, charcoal undersuit, large shoulder plates stencilled with a unit number, a shield plate on the left forearm, and a spare filter canister on top of the pack. Colours: 60% sand tan, 30% charcoal, 10% glowing electric blue.
```

**SPECTER**
```
Stealth recon. A smooth round hooded helmet with a thin glowing magenta visor line, a short scarf at the neck. Black-violet armour with slate grey panels and thin glowing magenta seams. The pack is a small slim satchel with a short antenna. Colours: 60% black-violet, 30% slate grey, 10% glowing magenta.
```

**MARSHAL**
```
Squad commander. A tall helmet with a small crest and a glowing red T-shaped visor, a short antenna on one side, a raised collar, a rank chevron on the shoulder, and a short armoured tabard. Arctic white armour with steel blue undersuit and trim. A rank stripe on the pack. Colours: 60% white, 30% steel blue, 10% glowing red.
```

**RANGER**
```
Marksman. A rounded helmet with a glowing orange visor and a flip-down targeting scope over one eye, a chest rig with ammo pouches, armoured knee pads. Forest green armour with khaki webbing. A rolled khaki mat strapped on top of the pack. Colours: 60% forest green, 30% khaki, 10% glowing orange.
```

**RAIDER**
```
Demolitions expert. A rugged helmet with a respirator jaw piece and twin round glowing red lenses, a bandolier of charges across the chest, heavy armoured gloves, black-and-yellow stripes on the forearms. Hazard yellow armour with black undersuit. Small charges strapped to the sides of the pack. Colours: 60% hazard yellow, 30% black, 10% glowing red.
```

## 6. Process

1. Generate **one** diver first and compare it with the mint diver at game size. If it isn't chibi enough, change the style line before making the rest.
2. Only generate the other five once the first one is right.
3. Animation (idle, run, dash, hit) comes after a design is picked, one at a time, and the free plan allows one job at a time.
