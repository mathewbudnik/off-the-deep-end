# Daily Lab: art spec

Status: **approved by Mathew on 2026-10-25.** Every [C] item is binding until Mathew changes it. Written by Claude from an interview with Mathew on 2026-10-25. Gemini (Antigravity) produces the art in `daily-lab/assets/`, and Claude builds the code that plays it in `daily-lab/src/`. See `docs/agent-handoff.md` for how the two agents work together.

Marking: **[M]** = Mathew decided this. **[C]** = Claude's call, open to change.

---

## 1. Identity in one paragraph

A failed research station on the sea floor, in the spirit of SOMA: futuristic, flooded, sirens going and dread in the water [M]. Everything in it is dark, cool and quiet, except you: one bright **mint figure in a containment suit**, the only thing on screen your eye finds instantly [M]. The station's experiments failed and became **strange, slightly grotesque pixel mutants** [M]. Every augment you buy changes your suit, so over a run **you slowly turn into a mutant yourself**, still clearly the mint suit underneath [M]. The only warm colours in the place are the things that help you: pods, the Salvage Locker and loot [M].

**One-line test for any asset:** at phone size, can you find the hero, tell each mutant apart by its shape, and spot anything helpful by its warmth? If not, redo it.

## 2. Colour

**One bright subject in a cool, quiet world** [M]. Colour works as a spotlight, not decoration.

| Role | Colours | Hex (starting values) [C] |
|---|---|---|
| **Hero** (suit) | bright mint or seafoam, the brightest thing on screen [M] | main `#7CF5D0`, shade `#3FC9A4`, highlight `#D9FFF3` |
| Hero visor | near-black with one glint | `#120E2A`, glint `#E8FFFA` |
| Hero air tank | lavender [M] | `#B9A4FF`, shade `#8B76D9` |
| **World** | deep indigo and dark purple, the deep sea [M] | abyss `#0B0A1F`, deep `#15133A`, floor plate `#232055`, plate edge `#2F2B6B`, water sheen `#3A4C8F` |
| **Mutants** | **vivid cool colours** (changed 2026-10-25 after Gemini's first drop [M]): saturated blues, indigos, violets and purples, with bone and pale grey-violet for teeth, horns and bony parts. **deep crimson chitin is allowed** (changed 2026-11-04 [M]: the crimson swarmer reads well). **No warm pastels or bright warm colours** (no orange, yellow, peach or pink) and **no mint or bright green** [M] | anchors `#2E4FD8` blue, `#5B3FD1` indigo, `#8A3FD0` violet, `#B04FC9` purple, `#CDBFAE` bone, `#9C93B5` pale violet; muted stand-ins `#6F5A86` `#4D3F63` `#5E6B8A` remain for shapes without art |
| **Hope** (pods, Salvage Locker, coins, loot, shop) | soft warm pastels [M] | peach `#FFB59A`, pink `#FF9EC7`, soft orange `#FFB36B` |
| **Danger tells** (wind-ups, enemy shots) | one sharp, unpleasant colour, used sparingly [M] | acid yellow `#F4E04D` |
| Siren light | red, only as moving light, never on objects | `#FF4058` at low alpha |
| Terminals (UI) | glowing screen text on a dark panel [M] | text `#C9B8FF`, panel `#0E0C26`, prices in peach |

Rules:
- Mint is the hero's alone. Nothing else in the world may be mint or bright green.
- Warmth means help. A mutant is never orange, yellow, peach or pink: not its body, eyes, mouth or teeth. Deep crimson chitin is allowed (2026-11-04 [M]); keep it dark and saturated, a step away from heart pink `#ff4d6d` and siren `#FF4058`. Danger yellow on a wind-up frame is the one exception.
- Mutants may be vivid, but the hero must still be the brightest, easiest thing to find. Keep mutant highlights a step darker than the mint, and keep big mutant shapes mid-to-dark in value.
- Danger yellow appears only on a threat that is about to hit you.
- This replaces the old "player warm, enemies cool" rule. Code colours (enemies are teal and green today) will be changed to match.

## 3. Style and scale

- **Pixel art with finer detail** [M]. That means hard pixel edges, a limited palette per sprite, no blur, no gradients inside sprites, and no anti-aliased edges. Gemini's magenta-key and `cut_sprites.py` pipeline must output alpha that is exactly 0 or 255.
- **Scale** [C]:
  - Art is drawn at **2 art pixels per world unit**. The arena is 450 × 800 world units; a phone shows about 225 × 400 of it and a PC up to 800 × 500 (updated 2026-11-04, was 360 × 640).
  - The hero's hit circle is 10 units across the radius. Its sprite is about **56 px tall** (≈ 28 units).
  - Sprites are meant to be bigger than hit circles. The 160 px boss is 80 units, close to its 68-unit hit circle.
  - **Rendering.** The canvas scales the arena to fit the screen, which on a phone is about 1 art pixel per device pixel at a non-integer scale, with smoothing off. Expect slight unevenness in pixel width; that's accepted. Art is never rotated except where the code squashes it for flinch and dash.
- **View** [C]: top-down arena, with sprites drawn in a **¾ side view facing right**. The code mirrors them to face left, so draw nothing that would look wrong flipped, such as text or a one-sided logo.
- **Silhouette first** [M]: every mutant type is recognisable from its outline alone, Left 4 Dead 2 style. Detail never replaces shape.
- Outline: a 1 px dark outline (`#0B0A1F`) on characters and objects, so they separate from the dark floor [C].

## 4. The hero: mint containment suit [M]

- A humanoid in a sleek, rounded mint containment or pressure suit: round helmet, dark visor with one glint, lavender air tank on the back.
- Grounded and human, with nothing weird about the base body.
- The suit is why you survive the deep, which fits the underwater setting.

### 4.1 Animations (frame size 64 × 64, anchor at the feet, bottom-centre) [C]

| Animation | Frames | fps | Notes |
|---|---|---|---|
| `idle` | 4 | 6 | slow breath; small bubbles from the tank (bubbles may also be done in code) |
| `walk` | 6 | 12 | slight helmet bob |
| `dash` | 3 | 18 | squash and stretch along the dash; code adds the bubble burst |
| `hit` | 2 | 12 | red flash across the visor, small recoil |
| `death` | 6 | 10 | visor cracks, suit slumps |

- **Shooting.** The hero fires automatically from a launcher on the right wrist, with no separate shooting animation. Code adds a small muzzle flash at the `armR` slot.
- **Projectiles:**
  - `shot_player`: 8 × 8, 2 frames, mint-white dart.
  - `shot_enemy`: 8 × 8, 2 frames, danger-yellow glob, for ranged mutants in later stages.

### 4.2 Mutation over a run [M]

You start clean and end visibly mutated, but the mint suit, visor and tank always remain recognisable [M].

**(a) Suit stage.** The suit degrades in 4 stages, chosen by how many augments you hold [C]. To keep AI-drawn frames consistent, **the base suit is drawn once** (stage 0, the full animation set from 4.1). Stages 1-3 are **damage layers** (cracks, vents, tears, swellings, leaking glow) drawn as pieces that attach to the same slots as augment pieces. Each stage has one layer per slot, named `stage<N>_<slot>.png`. A stage includes the layers of the stages before it.

| Stage | Augments held | Look |
|---|---|---|
| 0 | 0-2 | clean, sealed, shiny |
| 1 | 3-4 | scuffs, a hairline visor crack, one vent hissing |
| 2 | 5-7 | torn fabric at the joints, swellings pushing at the suit, glow leaking out |
| 3 | 8+ | heavily altered: bulges, splits and growths, but still unmistakably the mint suit |

**(b) Augment pieces.** Every augment adds an accessory or mutation to one **body slot**, layered on top like a paper doll [M].
- **Slots** [C]: `helmet`, `armL`, `armR`, `back`, `legs`, `aura`.
- **Anchors.** For every hero frame, the sheet's manifest gives the pixel position of each slot (section 9), so pieces follow the animation.
- **Pieces.** Each piece is a small separate image of 1 frame, or 2 frames for a little motion such as a sway or pulse.
- **Levels.** Buying the same augment again (levels 2 and 3) amplifies its piece instead of adding a new one. One drawing is enough, and the code scales and brightens it. A separate L3 drawing is optional for mythics.
- **Hidden synergies.** A piece shows what that augment *is*. It never hints at what it combines with.
- **Draw order** [C]:
  1. `back` pieces and stage layers on `back`.
  2. The base suit frame.
  3. `legs`.
  4. `armL`.
  5. `aura`, drawn on the body.
  6. `armR`.
  7. `helmet`.
  8. Code effects (glow, flashes).
- **Facing.** Facing left mirrors the whole composite, so slot positions mirror with it.
- **Up to 2 pieces per slot are visible** [C]. When more than 2 augments claim one slot, the 2 shown are picked by rarity, then level, then most recent. Within a slot, the second piece is drawn offset so the two don't cover each other; Gemini draws each piece so it reads alone. A typical run of 7-9 augments shows nearly everything, and a huge endless build stays readable.
- **Ids.** The game's augment ids are the display names in lowercase kebab-case, e.g. Hoarder's Hunger → `hoarders-hunger` (full list in `src/augments.js`). The table below has all 49.

### 4.3 Augment pieces (49)

Slot and idea are [C] starting points for Gemini to interpret. The augment's icon (section 8) should match its piece.

| Augment | Slot | Visual idea |
|---|---|---|
| Rage Juice | back | a small vial of red-orange fluid plugged into the tank |
| Twitch Finger | armR | a twitching spare finger growing from the glove |
| Eagle Eyeballs | helmet | a second small eye blinking on the helmet's side |
| Fang Multiplier | armR | teeth along the glove's knuckles |
| Beefcake Gland | back | a swollen gland bulging beside the tank |
| Jet Heels | legs | little vent jets on the heels |
| Fizzy Legs | legs | bubbling seams on the shins |
| Spare Guts | aura | a coil of tubing looped around the waist |
| Daisy Zapper | armR | a tiny tesla coil on the wrist |
| Needle Nose | helmet | a thin needle spike from the top of the helmet |
| Boing Bullets | armR | a springy coil barrel on the wrist launcher |
| Smoldering Spit | helmet | a smoking vent at the visor's chin |
| Pocket Boom | back | a pouch of small round charges strapped on |
| Loot Goblin | back | a little sack of coins clipped to the tank |
| Gut Snack | aura | a hungry mouth seam across the belly |
| Skid Marks | legs | scorched, glowing boot soles |
| Bloodlust Meter | aura | a gauge on the chest whose needle creeps up |
| Desperado Dose | armL | a syringe jabbed into the forearm |
| Prism Splitter | armR | a crystal shard grown out of the launcher |
| Frostbite Fang | armR | a frosted claw over the glove |
| Chain Gang Grin | helmet | a jagged grin lit up on the visor |
| Pilot Light | armR | a small pilot flame on the wrist |
| Overcharged Spleen | aura | a glowing organ visible through a torn panel |
| Cheetah Glands | legs | spotted swellings on the thighs |
| Lucky Tooth | helmet | a single big tooth on a cord hanging from the helmet |
| Ironclad Liver | aura | a riveted armour plate grafted onto the torso |
| Revenge Pinata | back | a lumpy paper-like sac on the back |
| Fountain Fangs | helmet | a fanged mouth opening in the helmet |
| Mini-Me Maker | back | a little pod with a tiny suited figure inside |
| Quake Boots | legs | heavy stomping boots |
| Mirage Mojo | aura | a faint flickering afterimage outline |
| Hoarder's Hunger | back | an overstuffed sack straining the straps |
| Veteran's Itch | armL | tally scratches and medals on the arm |
| Glass Cannon Heart | aura | a glass heart glowing in the chest |
| Bullet Hose Gland | armR | a ribbed tube feeding the launcher |
| Crit Cathedral | helmet | a small stained-glass halo over the helmet |
| Wrecking Skull | helmet | a bony skull plate fused to the helmet |
| Ricochet Rapture | armR | angled deflector fins on the launcher |
| Skewer Storm | back | a bundle of long spikes jutting from the shoulders |
| Volcano Burp | back | a cracked, glowing vent cone on the tank |
| Phase Stomp | legs | glowing seismic rings around the boots |
| Level-Up Lunacy | helmet | a crown of small antennae |
| Kill Spree Fever | aura | a heat shimmer and steam rising off the suit |
| Last Gasp Glory | aura | cracks across the suit leaking light |
| Echo of Violence (mythic) | armL | a second, ghostly launcher arm |
| Black Hole Burps (mythic) | back | a tiny swirling void sealed in a jar on the tank |
| Midas Apocalypse (mythic) | aura | the suit's trim gilded in soft orange |
| Shadow Legion (mythic) | aura | dark tendrils of shadow trailing from the feet |
| Immortal Meat Pact (mythic) | armL | a massive, overgrown mutant arm |

Mythic pieces should be the most dramatic: they read as "you're becoming the boss" [C].

## 5. The mutants: the station's failed experiments [M]

Grotesque enough to unsettle you, never gory, and drawn as funky little pixel creatures [M]. Their colours are vivid and cool, from section 2, or deep crimson; never warm pastels [M]. They read first by shape and movement, then by colour [M]. Each type has one exaggerated feature that tells you what it does [C]:

| Type | Frame size | Silhouette idea | Animations (frames) |
|---|---|---|---|
| Swarmer | 40 × 40 | small and hunched, oversized head, shuffling | idle 4, move 6, flinch 2, death 6 |
| Runner | 40 × 48 | long, spindly legs, bent forward | idle 4, move 6, flinch 2, death 6 |
| Lunger | 48 × 48 | coiled crouch, spring-loaded spine, long front claws | idle 4, move 6, **windup 4** (flashes danger yellow), lunge 2, recover 3, flinch 2, death 6 |
| Marked (hunt target) | 48 × 48 | a mutant still wearing a tattered **lab coat** and a station ID tag, the one worth chasing | idle 4, move 6 (fleeing), flinch 2, death 6 |
| Boss (stage 1 reuse) | 160 × 160 | a hulking amalgam of several mutants fused together | idle 4, move 6, flinch 2, death 8 |

Shared rules:
- **Getting shot:** the `flinch` pose, plus a white flash, knockback and a split-second stop, all done in code [M].
- **Death:** they burst into murky liquid and bubbles, and leave a floor stain that slowly fades [M]. The burst is a sprite; the stain is a decal (section 6).
- **Wind-ups:** only wind-up frames may use danger yellow.

**Later stages** (style only for now, no assets yet): elites (bigger, armoured, with element affixes), and 3 handmade bosses (Sentinel, Hive Mother, Prism Core) with phase breaks. All of them follow these same rules.

## 6. The world: a flooded station room [M]

The arena is one room of the station seen from above. Everything here is **visual only**; nothing changes how you play [M]. Gameplay hazards are pinned for later (section 11).

| Asset | Size / frames | Notes |
|---|---|---|
| Floor tiles | 32 × 32, 6 variants | metal deck plates with seams, bolts, grates and drains; a few with pooled water |
| Room edge / walls | 32 × 32 tiles: edge, corner, window, hull-crack | thick reinforced walls; windows show dark water and the odd distant light |
| Debris sprites | 16-24 px, 8 kinds | test tubes, clipboards, glass shards, a hazard barrel, cables, a chair, a helmet, a tablet. Single frames; code drifts and scatters them |
| Leak spray | 24 × 32, 4 frames loop | water jetting from a wall pipe |
| Sparks | 16 × 16, 4 frames | falling from broken panels |
| Bubbles | 6-10 px, 3 sizes | rising bubbles, used everywhere by code |
| Death burst | 48 × 48, 6 frames | murky splash with bubbles |
| Floor stains | 32 × 32, 4 variants | murky violet and grey stains, drawn faint (code fades them) |
| Siren | 24 × 24, 4 frames | a ceiling or wall siren housing; code draws the sweeping red light |

Done in code [C]: siren light sweep, light ripples on the floor from the water above, ripples on steps and hits, debris drift and scatter, kill freeze, white hit flash, screen shake (only for big moments you cause), and damage numbers (unchanged).

## 7. Hope objects [M]

### Pods: they smash in through the wall [M]
- **Sequence:**
  1. A window or hull plate at the arena edge cracks and bursts.
  2. The pod skids across the floor to its landing spot. This takes about 0.5 s, and the pod's 6 s timer starts on landing.
  3. Water pours in through the hole as a looping animation only, with no flooding.
  4. The breach stays until the pod is gone.
- **Look:** a rugged supply capsule in hope colours (peach and soft orange panels), with a warm glow when you stand in it.
- **Assets:**
  - `pod_fly`: 48 × 48, 2 frames, flying or skidding.
  - `pod_idle`: 48 × 48, 4 frames, a gentle pulse.
  - `pod_open`: 48 × 48, 3 frames, the lid opening while you're inside.
  - `breach`: 48 × 48, 5 frames, the wall cracking then bursting, in edge-facing variants for top, left and right.
  - `waterfall`: 32 × 48, 4 frames, a pouring loop.

### Salvage Locker: the mystery box, stage 3 [M]
- **Look:** a heavy station armory locker half-sunk into the floor, with a small terminal screen on the front showing the price in peach.
- **Animation:** you pay, it hisses and vents bubbles, the screen flickers through weapon silhouettes like a slot machine, locks onto one, and the door pops open.
- **Assets** (needed in stage 3, look agreed now):
  - `locker_idle`: 48 × 64, 4 frames, a faint warm glow.
  - `locker_roll`: 6 frames.
  - `locker_open`: 4 frames.

### Small hope items
- **Coin:** 12 × 12, 4-frame spin, peach and orange.
- **Collector canister:** 16 × 24, 2-frame glow.
- **VIP drone** (keep-away challenge): 24 × 24, 4-frame hover, cream with a peach light. It's a station maintenance drone worth protecting.
- **Challenge zone ring:** done in code, in peach.

## 8. Screens: glowing station terminals [M]

The lab, shop, pod bar, reward pick, end-or-continue choice and result screens all look like **glowing computer terminals in the flooded station**. They have scanlines, a soft glow, a slightly retro feel, and flicker on when opened [M]. Everything shares one look [M].

| Asset | Size | Notes |
|---|---|---|
| Terminal frame | 9-slice PNG, 48 × 48 source | a chunky bezel with bolts and a little rust, a dark panel inside |
| Buttons | 9-slice, 3 states (normal, pressed, disabled) | a station keypad feel |
| Augment icons | **24 × 24 × 49** | replace today's emoji; each matches its suit piece (section 4.3), with a rarity-coloured backing tile (4 tiles) |
| Rarity tiles | 28 × 28 × 4 | common, rare, prismatic and mythic, each with a distinct pastel rim |

Code does the scanlines, flicker and glow [C]. The font stays a pixel or mono font [C].

## 9. Delivery format for Gemini

- **Folders:** everything goes under `daily-lab/assets/`, in `hero/`, `mutants/`, `world/`, `hope/`, `ui/` and `icons/`.
- **Sprite sheets:** one PNG per animation, frames left to right, fixed frame size, transparent background, alpha exactly 0 or 255.
- **Names:**
  - `<thing>_<anim>.png`, e.g. `lunger_windup.png`.
  - Hero stages: `hero_s0_walk.png` … `hero_s3_walk.png`.
  - Augment pieces: `piece_<augment-id>.png`, using the ids from the game (e.g. `piece_rage-juice.png`).
  - Icons: `icon_<augment-id>.png`.
- **`daily-lab/assets/manifest.json`** (Gemini keeps it updated) has one entry per sheet:
  ```json
  { "file": "hero/hero_s0_walk.png", "frameW": 64, "frameH": 64, "frames": 6, "fps": 12, "loop": true,
    "anchor": [32, 60],
    "slots": [ { "helmet": [32, 14], "armL": [22, 34], "armR": [42, 34], "back": [28, 30], "legs": [32, 52], "aura": [32, 36] }, "... one per frame" ] }
  ```
  - `anchor` is the pixel that sits on the entity's world position (the feet for characters, the centre for objects).
  - `slots` is needed on hero sheets only, with one object per frame.
  - Pieces get `"anchor"`: the pixel that attaches to the slot point.
  - **How to get slot positions without hand-measuring:** for each hero animation, also deliver `hero_<anim>_slots.png`. It's the same size as the sheet, transparent, with one single pixel per slot per frame in a fixed key colour:

    | Slot | Key colour |
    |---|---|
    | helmet | `#FF0000` |
    | armL | `#00FF00` |
    | armR | `#0000FF` |
    | back | `#FFFF00` |
    | legs | `#00FFFF` |
    | aura | `#FF00FF` |

    A script reads them into `manifest.json`, and Claude's code also reads the marker file directly if the manifest is missing.
- **Cutting and checking:**
  - `tools/cut_sprites.py` already keys out magenta, downsamples with one shared scale, quantizes colours and snaps alpha to 0 or 255.
  - Gemini adds two steps:
    1. Snap every pixel to the nearest colour of section 2's palette (plus a few in-between shades per sprite if needed).
    2. Pad each cut frame into the fixed frame size, aligned on the anchor.
  - Gemini also runs a small checker before each drop: frame sizes match the manifest, alpha is only 0 or 255, and there's no leftover magenta.
- **Missing art never breaks the game.** The code loads `manifest.json` at runtime. A missing file or entry is skipped, and that thing is drawn with today's simple shapes, recoloured to section 2's palette from the first code change. So Batch 1 can land piece by piece.
- **Screens.** Icons and 9-slice UI are drawn in the page (not the canvas) at whole-number scales (2× or 3×) with pixelated scaling.
- **Reference:** `sprites/en_4.png` in the old prototype is a suited figure close to this hero, so use it as a style and shape reference, recoloured to mint. The old sprites set the quality bar; the new ones go finer (section 3).
- **Logging:** after each batch, add an entry to `docs/agent-handoff.md` listing the files, and anything you couldn't do. Claude commits and pushes asset drops.

## 10. Production order

Each batch is playable as soon as it lands, because code fills any missing asset with today's shapes [C].

1. **Batch 1, the core look:**
   - hero stage 0, all animations;
   - swarmer, runner and Lunger, all animations;
   - floor tiles, walls, death burst, bubbles.
2. **Batch 2, alive:**
   - debris, leak, sparks, siren, floor stains;
   - the pod with breach and waterfall;
   - coin, canister, VIP drone, the marked mutant.
3. **Batch 3, terminals:** terminal frame, buttons, rarity tiles, all 49 augment icons.
4. **Batch 4, mutation:** the stage 1-3 damage layers and the 49 augment pieces. Sub-batches are fine, starting with commons.
5. **Batch 5:** boss (stage 1 reuse).
6. **Stage 3 and later:** Salvage Locker, then elites and the handmade bosses.

## 11. Pinned for later (not now) [M]

- Interactive hazards that change how you play: flooding pools that slow you, live wires, slamming bulkheads, sirens that warn of surges.
- Element visuals (stage 2), weapons (stage 3), ranged patterns (stage 4), handmade bosses (stage 5).
