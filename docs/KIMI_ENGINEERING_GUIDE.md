# Daily Lab — Engineering Guide & Architecture Blueprint for Kimi

> **Target Audience:** Kimi / New Agent entering the codebase.  
> **Project:** *Daily Lab* — A daily-seeded roguelite bullet-heaven / top-down action shooter built in pure JavaScript (ES modules) with HTML5 Canvas, deterministic seed simulation, paper-doll sprite compositing, and zero runtime dependencies.

---

## 1. Project Overview & Core Loop

* **Concept:** A fast-paced, daily-seeded roguelite action game. Players enter a 5-floor containment dive followed by a multi-phase boss fight (Floor 6), or push into endless mode.
* **Core Loop:**
  1. **Briefing / Menus:** Retro terminal & intake clipboard UI. Shows the daily weapon ("Gun of the Day"), daily boss specimen, and elemental weakness profiles.
  2. **Floor Survival (25s per floor):**
     * 0–5s: Opening pack spawn.
     * 5–19s (Build window): Mid-tier Challenge events spawn (`holdZone`, `hunt`, `noDash`, `collector`, `elite`, etc.) and supply pods drop.
     * 19–25s (Surge): Massive spawn rate increase, warning sirens, "HOLD ON!" alert.
  3. **Floor Clear & Augment Draft:** Floor ends -> 3-card draft reel. Players select an augment (stat buff, on-hit proc, on-kill explosion, or on-dash effect).
  4. **Boss Fight (Floor 6):** 3 distinct defensive layers (**Plating**, **Barrier**, **Flesh**) with specific elemental vulnerabilities (Kinetic, Plasma, Fire, Cryo, Nanites, Radiation, Acid).

---

## 2. Directory Structure & Key Code Locations

### Repository Roots
* **Primary Integration Workspace (Canonical):**
  `/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab-integrate` (Branch: `integrate/oct-28`)
* **Sibling Mirror Repo:**
  `../daily-lab` (Branch: `v2/stage-1`)

> [!IMPORTANT]
> Always verify that both repositories stay in sync after making commits.

```
daily-lab-integrate/
├── index.html              # Canvas mount (#cv), UI overlay mount (#ui), preload fonts & loader
├── assets/                 # Pixel art spritesheets (mutants, hero, decals, icons)
│   ├── hero/               # Modular Spartan Diver locomotion sheets (walk, stand, dash, flinch)
│   ├── mutants/            # Swarmer, runner, lunger, spitter, eel, puffer, boss spritesheets
│   ├── icons/              # 59 custom pixel art augment icons (32x32)
│   └── ui/                 # App icon, logo, form textures
├── src/
│   ├── main.js             # Main entry point: animation loop, resize/view computation, audio mute toggle
│   ├── game.js             # Game state manager (briefing -> fight -> cue -> tierClear -> reel -> dead/win)
│   ├── world.js            # Core 60fps physics simulation: player movement, projectile sweeps, enemy steering, collisions
│   ├── combat.js           # Hit resolution, proc coefficients, damage calc, onHit/onKill/onDash hooks
│   ├── augments.js         # Augment registry (40+ augments across common/rare/prismatic/mythic) & buildStats()
│   ├── reactions.js        # Hidden 2-augment synergies (Pinball Apocalypse, Perfect Storm, etc.)
│   ├── elements.js         # 7 Elements & damage calculation against boss layers
│   ├── bosses.js           # Boss strains (Sentinel, Hive Mother, Prism Core) and 3-phase HP layers
│   ├── challenges.js       # Mid-tier events/quests and reward payouts
│   ├── offers.js           # Deterministic seeded draft reels and pod offers
│   ├── shots.js            # Projectile composition, weapon specs (Pistol, Rifle, Trench Shotgun), pierce/bounce/split caps
│   ├── waves.js            # Tier timing (25s), enemy spawn curves, grunt mixes, specials
│   ├── rng.js              # Deterministic mulberry32 seeded PRNG (rngFor)
│   ├── render/
│   │   ├── draw.js         # Canvas rendering pipeline: world camera pass + 360x640 HUD pass
│   │   ├── hero.js         # Paper-doll sprite compositor (locks Blood Orange visor, Spartan armor, boots)
│   │   ├── numbers.js      # Borderlands-style floating physics damage numbers & crits
│   │   ├── palette.js      # 32-color strict production palette constants
│   │   └── type.js         # Typography, comic text outlines, font strings
│   └── ui/
│       ├── lab.js          # Draft reel 3-card picker, tooltip manager, pod UI
│       ├── home.js         # Daily menu hub & dive launcher
│       ├── briefing.js     # Pre-dive briefing screen (specimen weaknesses & gun of the day)
│       └── intake.js       # Retro clipboard paper intake form
└── tools/
    ├── serve.mjs           # Fast local Node HTTP server (gzip, memory caching, port 8790)
    └── verify_art_guardrails.py  # Art validation suite (158 assets, palette & dimensions check)
```

---

## 3. Engineering Commandments & Guardrails

1. **Deterministic PRNG:**
   * **Never** use `Math.random()` in simulation or offer logic.
   * Always use `rngFor(seedKey, purpose)` from `src/rng.js`. Same calendar day + same picks must generate identical runs for competitive fairness.
2. **Strict Art Guardrails:**
   * Every sprite sheet must adhere to the 32-color palette in `src/render/palette.js`.
   * Frame dimensions must match `manifest.json`.
   * Run `python3 tools/verify_art_guardrails.py` whenever touching assets.
3. **No External Runtime Dependencies:**
   * Pure modern ES modules (`import`/`export`).
   * No Webpack, Vite, or Babel. Browser runs native modules directly.
4. **Test Suite Discipline:**
   * 773+ unit tests run via Node's native test runner.
   * Run tests with: `export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH" && npm test`.

---

## 4. Current Server & Live Environments

* **Local Dev Server:** `http://127.0.0.1:8790/` (served via `node tools/serve.mjs`)
* **Active Cloudflare Tunnel (Live Playable Web Build):**
  `https://essentially-ministries-boulder-fact.trycloudflare.com/`

---

## 5. Prioritized Feature Roadmap (Immediate Tasks)

### Task 1: Challenge Rewards & Draft Rerolls ("Gamble All 3" TFT-Style)
* **Problem:** Completing mid-tier challenges feels anticlimactic because `heal` does nothing if full HP, `levelUp` is silent, and `pick` only opens later.
* **Design:**
  * When a player wins a challenge in `src/challenges.js`, award **`+1 Reroll`** (`world.rerolls = (world.rerolls || 0) + 1`).
  * Display a prominent celebratory cue banner on win: `QUEST COMPLETE! +1 REROLL 🎲`.
  * In the Floor Clear draft screen (`src/ui/lab.js`), add a prominent button below the cards:
    `🎲 REROLL ALL (Gamble 3) [x remaining]`
  * Clicking the button consumes 1 reroll, plays a roll SFX, and calls `reelOffers(day, picks, tier, owned, rerollCount)` to generate 3 completely fresh cards.

### Task 2: Fix Decoy Clone Aggro / Taunt (`mirage-mojo` & `shadow-legion`)
* **Problem:** In `src/augments.js`, `mirage-mojo` says *"Dashing leaves a decoy clone"*. However, in `src/world.js:335`, enemies only steer toward `world.player` or `world.vip`. Enemies completely ignore the clone!
* **Fix:** In `src/world.js` (`moveEnemies`), check for active clones (`world.effects.filter(e => e.kind === "clone")`). If an enemy is within taunt radius (e.g. 100px), have it steer toward the clone instead of the player.

### Task 3: Font Ligature & Mobile HUD Spacing
* **Problem 1 (Font):** `Pixelify Sans` has an aggressive `fi` ligature that merges the letters, making "fire rate" look like "arc rate".
  * *Fix:* Add `font-variant-ligatures: none; letter-spacing: 0.04em;` in CSS or switch to a cleaner pixel font (like Silkscreen or IBM Plex Mono).
* **Problem 2 (HUD Overlap on Mobile):** In `src/render/draw.js`, `FLOOR 1/5` is at `y = 11` (height ~12px + outline), and `drawHearts` starts at `y = 23` (outline at `y = 21.5`). They physically overlap on small screens.
  * *Fix:* Separate the HUD into distinct vertical bands:
    * `y = 10`: Top bar (`FLOOR 1/5` left-aligned at x=8, Timer centered at x=180).
    * `y = 28`: Hearts row with clean padding before the challenge progress tracker (`y = 48`).

### Task 4: Boss Attack Mechanics & Giving Dash Purpose
* **Problem:** The Sentinel boss currently just walks at `speed: 45` and deals touch damage. Dashing has 0.3s of genuine invulnerability (`iframes: 0.3s`), but nothing forces the player to use it.
* **Design (Inspired by Terraria Calamity's Devourer of Gods & Moon Lord):**
  1. **Telegraphed Grid Attack:** Red floor laser grid charges for 1.2s then pulses with damage. The player cannot walk out in time and *must* dash through the beams using i-frames.
  2. **Sweeping Sentinel Deathray:** The Sentinel charges a thick laser beam and sweeps it 180° across the arena. Player dashes through the beam to dodge.
  3. **Expanding Ground Rings:** Boss stomps and sends out shockwave rings along the floor.

### Task 5: Defensive & Common Item Tuning
* **Problem:** Plain `+1 heart` augments (`beefcake-gland`, `spare-guts`) feel unexciting when you only get 5–8 total items per run.
* **Design:** Give defensive items reactive triggers:
  * *Adrenaline Core:* +1 heart, plus taking damage triggers a 2s speed burst or radial flinch pulse.
  * *Emergency Shield:* +1 rechargeable barrier hit per floor.
