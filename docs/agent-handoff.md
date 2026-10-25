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
