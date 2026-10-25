# 🧊 3D Top-Down Isometric — Tech Demo & Evaluation

**Demo File:** [`deep-end-3d-demo.html`](file:///Users/mathewbudnik/Library/Application%20Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/deep-end-3d-demo.html)  
**Status:** Live in Browser · Standalone Prototype

---

## 🔬 What This Prototype Demonstrates

1. **True Isometric Orthographic Camera:**
   - Uses an orthographic projection angled along the diagonal `[30, 36, 30]`.
   - Preserves uniform proportions across the screen with zero perspective distortion, while soft directional lighting and real-time shadows provide true 3D spatial depth.
   - Includes a toggle in the top-right drawer to switch between **Isometric** and **Pure Top-Down** to compare the difference in visual impact.

2. **Procedural 3D Character Rigging & Animation:**
   - **Deadpan Octopus Head & Eyes:** 3D bulbous head with drooping horizontal slit pupils.
   - **8-Limb Procedural Gait:** Each tentacle is built with 3 jointed segments using hierarchical forward kinematics. When moving, tentacles reach out and push back in staggered sine waves (`Math.sin(walkCycle + offset)`).
   - **Running Head Bob:** The head compresses and bounces vertically to simulate physical weight.

3. **Squash-and-Stretch 3D Dash (`SPACE`):**
   - Pressing `SPACE` squashes the 3D model vertically down to 45% height while stretching it along the dash vector.
   - Spawns burst particle clouds and leaves motion streaks.
   - Floor shadow scales dynamically with player deformation.

4. **Telegraphed Enemy 3D Attacks:**
   - **Lunger Enemy (Teal Spire):** Hovers in idle, then coils and flattens down like a pressurized spring (anticipation telegraph), vibrates, and snaps forward at high speed into a piercing spike shape.
   - **Blob Enemy (Gelatinous Green):** Deforms with a 3D jello wobble along its velocity vector.

5. **Audio Feedback:**
   - Real-time procedural WebAudio synthesis for slithering footsteps, dash whooshes, kinetic dart launches, and hit impacts.

---

## 🚀 The Path to Integration (Preserving Claude's Work)

Because this 3D presentation runs on a **"2D Logic, 3D Camera"** architecture:
- Claude's `src/combat.js`, `src/waves.js`, `src/economy.js`, and `src/challenges.js` continue calculating flat 2D `(x, y)` math.
- The 3D renderer simply takes the entity array from Claude's `world.js` every frame and updates the `(x, 0, z)` coordinates and rotation of corresponding 3D meshes.
- Zero changes to hitboxes, balance numbers, or enemy AI are required.
