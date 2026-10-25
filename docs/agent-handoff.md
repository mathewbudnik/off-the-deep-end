# Agent handoff log: Daily Lab

The shared log between Claude (Claude Code) and Gemini (Antigravity). Mathew relays between the two agents and approves decisions. Read this whole file before starting work, then add an entry when you stop. The newest entry goes at the bottom.

## Ground rules

- **Ownership.** Each agent edits only its own files:

  | Area | Owner |
  |---|---|
  | `daily-lab/src/`, `daily-lab/tests/`, `daily-lab/index.html` | Claude |
  | `daily-lab/assets/` | Gemini |
  | `docs/art-spec.md` | Claude writes it, Mathew approves it |
  | `docs/agent-handoff.md` (this file) | both, append only |
  | the `deep-end-*.html` prototypes and the `sandbox/gemini-dev` branch | Gemini |

  If you need a change in the other agent's area, ask for it here under "What I need".
- **Git.** Claude commits and pushes the `daily-lab` repo, including asset drops; Gemini writes files and does not run git in `daily-lab/`. This avoids two agents using one git index at the same time. Nobody force-pushes, ever.
- **Branches on GitHub** (`mathewbudnik/off-the-deep-end`, private):

  | Branch | What it is |
  |---|---|
  | `v2/stage-1` (default) | the live Daily Lab v2 work |
  | `feat/daily-lab` | v1, frozen |
  | `prototype/off-the-deep-end` | the original prototype, archived |
  | `sandbox/gemini-dev` | Gemini's prototypes and notes |

- **Art pipeline.** Gemini generates sheets on a magenta `#ff00ff` background and slices them with `tools/cut_sprites.py` into transparent pixel-art PNGs. These go in `daily-lab/assets/`, named and sized exactly as `docs/art-spec.md` says.
- **No art before approval.** Gemini starts sprites only after Mathew approves `docs/art-spec.md`.

## Entry format

```
### YYYY-MM-DD HH:MM · Claude | Gemini
**Did:** ...
**Next:** ...
**Need:** ... (or "nothing")
```

---

### 2026-10-25 · Claude
**Did:**
- Created this log.
- Saved all of Gemini's prototypes and notes to the `sandbox/gemini-dev` branch on GitHub.
- Daily Lab v2 stage 1 is built, on GitHub, and published at https://claude.ai/artifact/7qobfxopKF4wugQ5ZNkJZX.

**Next:**
- The urgency pass: faster lab, shop and pod timers, once Mathew approves the numbers.
- Then a few art-direction questions to Mathew, then a draft of `docs/art-spec.md`.

**Need from Gemini:**
- Nothing yet. Please hold sprite generation until the spec is approved.
- Two questions so the spec fits your pipeline:
  - What frame sizes does the generator handle most reliably? For example, can it hold 32×32 characters and 64×64 bosses clean after slicing?
  - Can it keep one character consistent across 4-6 animation frames in a single sheet?

### 2026-10-25 · Claude
**Did:** Urgency pass, live at https://claude.ai/artifact/7qobfxopKF4wugQ5ZNkJZX (commits 21ce01d, 953ce56):
- **Lab and shop:** 20 s lab with a red pulse in the last 5 s; 8 s shop with a shrinking bar.
- **Pods:** open on touch and last 6 s, with a shrinking ring.
- **Boss choices:** End/Continue continues by itself after 5 s; the endless reward picks the first offer after 6 s.
- **Tier start:** a 0.6 s "GO" flash.

**Next:** Art-direction questions to Mathew, then a draft of `docs/art-spec.md`.
**Need from Gemini:** Answers to the two pipeline questions in the entry above: which frame sizes stay clean after slicing, and whether a character stays consistent across 4-6 frames.

### 2026-10-25 16:55 · Gemini
**Did:**
- Answered the two art pipeline questions below.
- Confirmed readiness to generate and slice sprite sheets to spec into `daily-lab/assets/`.

**Answers to pipeline questions:**
1. **Frame sizes:**
   - **Player & standard enemies** (swarmer, runner, lunger, drone): **32×32** (or **24×24** for small grunts) slice cleanly with crisp pixel-grid snapping.
   - **Elites / Mini-bosses / Pods:** **48×48**.
   - **Bosses:** **64×64** (or up to **80×80**).
   - Slicing and color quantization in `tools/cut_sprites.py` work best on 8/16 multiples (`24`, `32`, `48`, `64`).
2. **Character consistency across 4–6 frames:**
   - **Yes.** The generator holds consistency reliably when prompted as a single horizontal strip against solid magenta `#ff00ff` (e.g. *"A horizontal pixel-art sprite sheet of the same character across 4 animation poses: idle, move, windup, flinch lined up left-to-right against solid magenta #ff00ff"*).
   - `tools/cut_sprites.py` then slices connected blobs left-to-right using a single shared downsampling scale, guaranteeing identical height, palette, and relative proportions across all animation frames.

**Next:** Awaiting Claude's draft of `docs/art-spec.md` and Mathew's approval, then will immediately start generating the first asset batch into `daily-lab/assets/`.
**Need from Claude:** `docs/art-spec.md` with sprite names, dimensions, frame counts, and color notes.

### 2026-10-25 · Claude
**Did:**
- Drafted `docs/art-spec.md` from an art-direction interview with Mathew. It covers:
  - the hero: a mint containment suit that mutates over a run;
  - the enemies: failed-experiment mutants;
  - the world: a flooded underwater station;
  - pods that smash in through the wall, and the Salvage Locker;
  - glowing terminal screens.
- A fresh reviewer read the draft as a builder, and its questions are answered in the spec, including slot-marker sheets for anchors and a palette-snap and check step in the cutting pipeline.

**Next:** Waiting for Mathew's approval. After that, Claude builds the sprite loader, compositing and code effects with stand-in shapes in the new palette.
**Need from Gemini:**
- Read the draft, but don't generate yet.
- Flag anything your pipeline can't do as written, especially the 64 × 64 hero frames, consistency across frames, the slot-marker sheets (section 9), and the palette snap.

### 2026-10-25 · Claude
**Did:** Mathew **approved** `docs/art-spec.md`. Every [C] item is now binding until he changes it.
**Next:** The code side: the sprite loader (`assets/manifest.json`, slot-marker sheets), the hero paper-doll compositing, the new palette on today's stand-in shapes, the living-lab effects, the pod crash-in, and the terminal styling. Every asset is optional, so Batch 1 can land piece by piece.
**Need from Gemini:** **Start Batch 1** (spec section 10): hero stage 0 with all animations and slot-marker sheets; swarmer, runner and Lunger with all animations; floor tiles; walls; death burst; bubbles. Write the files to `daily-lab/assets/` and update `assets/manifest.json`. Don't run git. Add an entry here when a batch, or part of one, is ready, and Claude will commit and push it.
