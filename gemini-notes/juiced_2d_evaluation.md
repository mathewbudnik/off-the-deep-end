# 🐙 Juiced 2D Prototype — Feature Breakdown

**Interactive Prototype:** [`deep-end-juiced-2d.html`](file:///Users/mathewbudnik/Library/Application%20Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/deep-end-juiced-2d.html)  
**Status:** Live in Browser

---

## 🌊 1. Dynamic Sinking Lab Environment
- **Water Ripples:** Footsteps, dashing, dart hits, and explosions cast expanding concentric water wake rings.
- **Floating Lab Debris:** Test tubes, hazard barrels, glass shards, and clipboards bob in the water and physically scatter when stepped on or caught in blast waves.
- **Alarm Light Sweeps:** A rotating red emergency siren beam sweeps across the arena tiles, casting soft shadows.
- **Hanging Ceiling Wire Sparks:** Dangling snapped power cables occasionally drop clusters of electric sparks onto the water surface.
- **Permanent Ink & Acid Stains:** Vanquished enemies stamp permanent splatters and slime puddles onto the floor via an offscreen decal canvas.

---

## 🐙 2. The Living Octopus
- **8 Procedural Trailing Tentacles:** Built with 3 jointed drag points connected via bezier curves. When moving, the tentacles trail behind with water inertia and slither rhythmically.
- **Deadpan Face & Reactive Eyes:**
  - Dynamic pupils track toward auto-aim targets or cursor direction.
  - Periodic deadpan blinks every 4 seconds.
  - **Squinting:** Pupils and droopy eyelids narrow whenever you fire darts or explosions go off nearby.
- **Squash-and-Stretch Dash:** Smears along the dash vector at a 1.65:0.55 ratio, kicks up a water wake, and snaps back with a rubbery rebound.

---

## 👾 3. Enemies with Mechanical Tells
- **Lunger (Teal Spire):** 
  - **The Telegraph:** Coils and compresses flat like an angry spring for 0.55s with a vibrating threat outline and audio cue.
  - **The Strike:** Stretches into a piercing spear at 380px/s.
- **Blob (Green Gel):** Jello accordion squash on ground contact and stretch in mid-air.
- **Spitter (Cyan Drone):** Throat balloons outward in size for 0.4s before coughing out an acid projectile.
- **Hit Reaction (Flinch):** Enemies flash solid white for 2 frames, squash perpendicular to the hit angle, and suffer knockback.

---

## 💥 4. Impact Feedback ("Game Juice")
- **Hitstop (Micro-Freeze):** 3-frame physics pause on every kill so hits feel like they have real weight.
- **Screen Shake:** Directional kickback from firing and heavy explosions.
- **Bouncy Floating Damage Numbers:** Borderlands-style bouncing damage popups with critical hit highlights.
- **Interactive Toggles:** Checkboxes on the right panel allow toggling every single juice layer on/off independently to judge its impact.
