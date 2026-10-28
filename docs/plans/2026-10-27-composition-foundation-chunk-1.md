# Chunk 1: composition foundation

Approved by Mathew on 2026-10-27. Scope is the foundation only: no new items, Volatile content, pod-flow changes, character-size augments, or acquisition presentation.

## Build

1. Add a dependency-free base weapon record and pure shot-spec composer. Each projectile receives a frozen behavior snapshot with body/path, speed, dimensions/range, collision behavior, proc metadata, and visual settings.
2. Define deterministic, commutative stacking and explicit caps for existing shot augments. Preserve the current per-level damage factors and legacy target-only test-shot initialization.
3. Replace immediate-hit pierce/bounce/split approximations with physical projectile movement and collision. Track distinct hit enemies; bounce toward a valid nearby target; spawn bounded, non-recursing split children on a later simulation step.
4. Derive basic projectile rendering from the fired record using existing art and shapes.
5. Add dev-kit inspection for the composed shot spec and reproducible behavior presets.

## Verify

- Unit tests for stacking, caps, level variants, every existing augment pair at levels 1–3, finite values, and deterministic output.
- Integration tests for physical pierce/bounce/split, combinations, distinct-hit rules, deferred children, and recursion guards.
- Run `node --test` and `node tools/verify_build.mjs`; preserve all balance bounds.
- Phone playtest target: piercing remains legible in crowds, bounces visibly redirect, split children do not create a sudden same-frame burst, and player/enemy danger remains readable.

## Handoff

Record changed files, measured test/benchmark results, known issues, and the Chunk 2 boundary in `docs/agent-handoff.md`.
