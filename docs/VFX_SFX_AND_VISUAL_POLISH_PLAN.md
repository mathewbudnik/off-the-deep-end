# Daily Lab — VFX, Sound Design & Visual Polish Master Blueprint

> **Objective:** Transition *Daily Lab* from procedural canvas geometry (flat colored circles, lines, and gray boxes) to handcrafted retro pixel art VFX, layered audio game feel, and punchy indie-game juice inspired by *Nuclear Throne*, *Enter the Gungeon*, *Hades*, and *Risk of Rain*.

---

## 1. Audit of Current Visual Placeholders & Unfinished Primitives

A line-by-line audit of [`src/render/draw.js`](../src/render/draw.js) and [`src/render/fx.js`](../src/render/fx.js) reveals the exact places where raw canvas primitives are currently used:

| Element | Location in Code | Current Implementation | Target Design |
| :--- | :--- | :--- | :--- |
| **Boss Shields (Layers)** | `draw.js:183-207` | • Plating: 6 gray `lineTo` hexagons<br>• Barrier: 1 translucent blue circle<br>• Flesh: 1 purple stroked circle<br>• Swarm: 10 orbiting 3px dots | Animated pixel art hexagonal hard-light lattice, refracting bubble with impact ripples, pulsing organic carapace, and buzzing micro-mutants. |
| **Boss Health Bar** | `draw.js:488-497` | 3 flat gray/purple `fillRect` rectangles at $y=58$ with no border, frame, or phase indicators. | Riveted industrial steel frame with segmented health bars, dynamic layer element icon, boss title plaque, and white **"ghost damage"** lag drain. |
| **Enemy Charge Attacks** | `draw.js:212-240` | • Eel beam: dashed canvas line + red circle at mouth<br>• Spitter: growing 3px red dot<br>• Puffer: growing stroked circle | Hard-edged warning telegraph cones/lines on floor, energy gathering particles, and animated beam sprites. |
| **Ability AoE & Novas** | `draw.js:72-84` & `fx.js:335-340` | Expanding stroked canvas circles: `circle(ctx, b.x, b.y, r); ctx.stroke();` | Multi-frame animated explosion sprites, pixel shockwave ripples, flying directional sparks, and residual floor scorch decals. |
| **Mini-Me Maker Drone** | `draw.js:560` | Plain 4px white circles: `circle(ctx, h.x, h.y, 4); ctx.fill();` | Animated 16x16 pixel art robotic security drone with glowing visor and thruster particle puffs. |
| **Decoy Hologram Clone** | `draw.js:75` | Plain cyan 10px circle: `circle(ctx, fx.x, fx.y, 10); ctx.fill();` | Holographic scanline Chibi Spartan silhouette with glitching digital chromatic aberration. |
| **Black Holes (Singularities)** | `draw.js:79` | Semi-transparent black circle with 1.5px white stroke | Swirling accretion disk with sucked-in debris particles and a dark purple gravitational core. |

---

## 2. Research: What Creates Quality "Game Feel" in Compact Indie Roguelites

Research into best-in-class compact indie games (*Nuclear Throne*, *Enter the Gungeon*, *Brotato*, *Vampire Survivors*, *Hades*) reveals five core principles of "Juice":

1. **The Anatomy of a High-Impact Explosion (VFX):**
   * **The Pop (Frame 0–2 / ~30ms):** A sudden, blinding white flash circle expands outward at near-infinite speed.
   * **The Fireball & Shards (Frame 2–5 / ~100ms):** Clustered pixel clouds bloom outward, tinted to the element. High-speed particle sparks spray outward.
   * **The Shockwave Ring (Frame 4–8 / ~150ms):** A crisp, 2px pixelated ring expands outward and dissolves into the water/floor.
   * **The Scar (Lingering / 2–4s):** A semi-transparent scorch decal remains on the station floor (`world/decal_scorch.png`).

2. **The 3-Layer Audio Design Formula:**
   * **Transient (Top / 1–10ms):** High-frequency click/snap (metallic hammer strike, plasma zap) that instantly alerts the brain.
   * **Body (Middle / 20–80ms):** The recognizable core pitch (shotgun punch, mechanical whir, monster screech).
   * **Weight (Bottom / 40–150ms):** Sub-bass low-end thump (sine pitch drop from 120Hz to 35Hz) that gives the action physical gravity.
   * **Micro-Pitch Variation:** Detuning every sound randomly by $\pm 6\text{ to }10\%$ prevents auditory fatigue.

3. **The "Ghost Damage" HP Bar:**
   * When a boss takes heavy chunk damage, the primary HP bar drops instantly to the new value.
   * A bright white/yellow **ghost bar** remains at the previous value for 0.35s, then smoothly slides down over 0.5s.
   * Lets the player visually register *exactly how much chunk damage their shotgun blast or reaction crit just dealt*.

---

## 3. Handcrafted Sprite & Asset Specifications

Seven target sprite sheets matching the 32-color palette in `src/render/palette.js`:
* `assets/world/fx_shockwave_ring.png`: 6 frames (48x48) hexagonal expanding water/plasma ripple ring.
* `assets/world/fx_explosion_plasma.png` & `fx_explosion_fire.png`: 7 frames (64x64) volumetric pixel art explosion cloud.
* `assets/world/fx_boss_barrier.png`: 8 frames (80x80) iridescent energy sphere.
* `assets/world/fx_boss_plating.png`: 4 frames (80x80) segmented titanium-grey armor plates.
* `assets/hero/hero_drone_companion.png`: 4 frames (16x16) Mini-Me Maker robotic security drone with glowing eye.
* `assets/hero/hero_decoy_hologram.png`: 4 frames (32x32) scanline holographic Chibi Spartan clone.
* `assets/ui/hud_boss_frame.png`: 300x18 px riveted submarine bulkhead meter casing with 3 segmented phase vials.

---

## 4. Audio Engine Overhaul: Procedural Web Audio Synthesizer

Natively inside `src/audio.js`:
1. **Weapon Firing Sounds (Currently Missing!):**
   * Trench Shotgun: Noise transient + 140Hz->30Hz sub-bass punch + mechanical rack click.
   * Plasma Rifle: 880Hz->220Hz resonant sawtooth zap.
   * Plasma Pistol: 540Hz->180Hz triangle pop.
2. **Dash Whoosh:** Bandpass white noise filter sweep (400Hz -> 1800Hz -> 400Hz).
3. **Enemy Telegraph SFX:** Eel deathray rising pitch sine hum (150Hz -> 880Hz) + lock chime.
4. **Boss Layer Shatter:** Metallic crunch + sub-boom + glass shatter ping.
5. **Pitch Randomization:** $\pm 8\%$ random detune on all hits and shots to eliminate fatigue.
