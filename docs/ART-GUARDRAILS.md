# Daily Lab / Off the Deep End: Art Guardrails & Visual Standards

A production guide and benchmark audit system for authentic, high-impact indie roguelite pixel art.

Cross-references the visual mechanics and design principles of genre classics: **The Binding of Isaac**, **Risk of Rain**, **Nuclear Throne**, and **Enter the Gungeon**.

---

## 1. Cross-Benchmark: How Genre Giants Win & How We Compare

| Game | Core Visual Superpower | How They Do It | Application to Daily Lab / Off the Deep End |
|---|---|---|---|
| **The Binding of Isaac** | **Visual Mutation Stacking** | Every item picked up alters the character's body (horns, crying tears, third eye, severed head, wings). The visual transformation **is** the payoff. | **The Paper-Doll Mutation System**: Every augment must visibly attach to body slots (`helmet`, `armL`, `armR`, `back`, `legs`, `aura`). Stages 1–3 progressively tear the suit to reveal purple abyssal flesh. |
| **Nuclear Throne** | **Visceral Impact & Combat Juice** | 2–6 frame hitstops on kills, dramatic white flash shaders, massive muzzle flashes, screen shake budgeted to player chaos, and knockback impulses. | **Crunchy Hits**: Darts emit warm impact sparks; enemies switch to `_flinch` sprite for 0.15s with white mask (`PALETTE.flash`); 2f freeze on grunts, 6f on elites. |
| **Risk of Rain (1 / Returns)** | **Micro-Scale Silhouette Clarity** | 16–32px characters remain instantly recognizable against dense backgrounds through high-contrast outlines and exaggerated kinematic poses. | **Archetype Silhouettes**: Low-slung Isopod (Swarmer), Tall Digitigrade Heron (Runner), Heavy Armored Gorilla (Lunger), Colossal Multi-Limb Mound (Boss). |
| **Enter the Gungeon** | **Weapon Tangibility & Recoil** | Characters visibly hold their firearm; firing features a 1-frame explosive muzzle flash, shell ejection, and weapon kickback. | **Held Weapons**: Diver visibly holds the pneumatic dart launcher with an aiming angle and a 1-frame muzzle spark upon discharge. |

---

## 2. The 7 Core Art Principles

### 1. The Silhouette & Scale Hierarchy (The 50ms Rule)
- On a mobile viewport (360×640) or busy desktop window, the player must identify an enemy's archetype in under 50ms from its outer contour alone.
- Scale progression must be absolute:
  - **Hero**: ~28–32 world units tall (medium, grounded humanoid/cephalopod).
  - **Swarmer Grunt**: ~16–20 world units (compact, low-slung, flat).
  - **Runner Stalker**: ~28–32 world units (spindly, vertical, backward-bent knees).
  - **Lunger Brute**: ~38–44 world units (wide, coiled, bulky shoulders, massive horn).
  - **Leviathan Boss**: ~100–120 world units (towers over the arena, filling 25% of screen width).

### 2. The Value & Color Hierarchy (Warm vs. Cool)
- **Player & Player Projectiles**: Warm tones strictly reserved (Mint `#7CF5D0`, Coral `#FF6B6B`, Peach `#FFB59A`, Golden Yellow `#FFD13B`, Cream).
- **Mutants & Hazards**: Cool tones strictly reserved (Royal Violet `#7828C8`, Deep Plum `#4D1885`, Electric Cobalt `#2E4FD8`, Slate Navy `#1E1C2E`, Bone Ivory `#CDBFAE`).
- **Danger Warning Tells**: Bright Acid Yellow (`#F4E04D`) reserved **exclusively** for wind-up telegraph circles, lunger warning spine ridges, and the fleeing scientist's ID card.
- **Zero Color Bleed**: Mutants must never have green or mint; player effects must never be drab violet.

### 3. Pixel Cluster Integrity & Binary Alpha (No Procedural Noise)
- **Zero Anti-Aliased Fringe**: Alpha channels must be strictly binary: `alpha === 0` (100% transparent) or `alpha === 255` (100% solid). Zero semi-transparent blurry halos against backgrounds.
- **Cluster Purity**: Colors must be grouped in solid 2×2 to 4×4 pixel clusters. No single isolated "stray" pixels (confetti noise).
- **Contour Outlines**: Crisp 1px dark navy/black outline (`#0B0A1F`) enclosing the entire sprite silhouette, guaranteeing separation from floor tiles.

### 4. Isaac-Style "Paper Doll" Mutation Stacking
- The character must visibly transform as power builds:
  - Starting diver / octopus begins sealed and pristine.
  - Picking *Jet Heels* replaces feet with burning thruster boots.
  - Picking *Fountain Fangs* adds jagged ivory bone pincers to the jaw.
  - Picking *Spare Guts* or *Volatile Plasma* adds glowing fluid conduits along the spine.
  - Picking 3 of a kind transforms the base body into a biological monstrosity.

### 5. Tangible Item Semiotics (Augment Icons)
- Every augment icon must depict a **tangible physical object**, never an abstract diagram:
  - *Rage Juice*: A cracked glass ampoule dripping neon orange serum.
  - *Twitch Finger*: A twitching robotic index finger gauntlet with exposed wiring.
  - *Needle Nose*: An elongated armor-piercing depleted uranium dart tip.
  - *Boing Bullets*: A tightly compressed heavy kinetic steel spring coil.
  - *Gut Snack*: A sealed vacuum-packed biological ration container.
- Sized at 24×24 or 32×32 with a 1px dark border, popping against dark UI backgrounds.

### 6. Kinematic Weight & Secondary Motion
- Characters must never look like flat cardboard cutouts sliding across the floor:
  - **Swarmer**: Alternating crab-tripod leg scuttle pattering on the floor.
  - **Runner**: Raptor scissor run with forward torso lean and pumping knees.
  - **Lunger**: Gorilla knuckle-walk on all fours with heavy diagonal knuckle strikes.
  - **Scientist**: Panic sprint with flapping white lab coat and swinging ID lanyard.
  - **Boss**: Peristaltic undulating tentacle crawl pulling body bulk along the deck.
  - **Frame Rates**: Locomotion sheets must run at **10–12 FPS**; Idle at **4 FPS**; Windups at **8 FPS**; Flinch at **10 FPS**.

### 7. Floor Plate & Arena Contrast
- Floor tiles must remain muted and calm (slate blue, dark plate, welded seams).
- Floor gratings and seam lines must have low value contrast so they never distract from bullet paths or enemy tells.
- Combat debris (blood decals, scorched marks) must feature a gentle 15-second alpha decay so the center arena doesn't become visual mud.

---

## 3. Automated Guardrail Test Tool (`tools/verify_art_guardrails.py`)

Run this script to automatically audit every asset against these non-negotiable rules:

```bash
python3 tools/verify_art_guardrails.py
```

### Audited Rules:
1. **Binary Alpha Check**: Asserts all pixel alpha values are either `0` or `255`. Rejects any semi-transparent interpolation.
2. **Dimension-to-Frame Ratio**: Asserts `image.width == frameW * frames` and `image.height == frameH`.
3. **Manifest Synchronization**: Asserts every production asset in `manifest.json` exists on disk with identical dimensions.
4. **FPS Registration**: Asserts all multi-frame sheets have an explicit `fps >= 6` in `manifest.json`.
5. **Slot Marker Sheet Integrity**: Asserts `*_slots.png` marker files use exact pure RGB marker keys (`#FF0000`, `#00FF00`, `#0000FF`, etc.).
6. **No Placeholder Check**: Asserts icons do not fall back to flat mono squares.

---

## 4. Phased Production Backlog

```
┌─────────────────────────────────────────────────────────────────────────┐
│ Phase A: Weapons & Firing Feedback                                      │
│  - Hero Dart Launcher (`hero_weapon_dartgun.png`)                       │
│  - 2-frame Muzzle Spark & Kickback (`hero_muzzle_spark.png`)            │
├─────────────────────────────────────────────────────────────────────────┤
│ Phase B: Hero & The Charismatic Octopus Diver Suite                     │
│  - Full 6f Articulated Octopus Diver (`idle`, `walk`, `dash`, `hit`)   │
│  - Slot-marker sheets (`*_slots.png`) for all 4 hero cycles             │
├─────────────────────────────────────────────────────────────────────────┤
│ Phase C: The Complete 49-Augment Tangible Icon Suite                    │
│  - 41 missing icons sliced and deployed to `assets/icons/`              │
│  - Zero emoji fallbacks remaining in shops, pods, and lab cards         │
├─────────────────────────────────────────────────────────────────────────┤
│ Phase D: Body Mutation Stage Overlays & Top 10 Pieces                   │
│  - `stage1_*.png`, `stage2_*.png`, `stage3_*.png`                       │
│  - Top augment piece overlays (`piece_jet-heels`, `piece_fangs`, etc.)  │
├─────────────────────────────────────────────────────────────────────────┤
│ Phase E: Boss Telegraphs & Pod Breach Splatter VFX                      │
│  - Wall breach debris & waterfall frames                                │
│  - Leviathan Boss acid spit / tentacle whip telegraph animation         │
└─────────────────────────────────────────────────────────────────────────┘
```
