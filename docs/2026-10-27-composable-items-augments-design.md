# Daily Lab: Composable Items, Augments, and Build Presentation

Status: **approved by Mathew; Chunk 1 implemented** · 2026-10-27 · branch `v2/stage-1`

This design follows the interview with Mathew and supersedes the item-system parts of `docs/CODEX-HANDOFF-2026-10-27.md` where they conflict. Each implementation chunk gets its own short plan, tests, playtest target, and handoff. Chunk 1's plan is `docs/plans/2026-10-27-composition-foundation-chunk-1.md`; later chunks still require separate approval.

## 1. The experience

Daily Lab is a fast daily game about making a unique build and beating the boss with it.

The player should think:

- between floors: **"Look what I became."**
- when a pod opens: **"Look what my gun does now."**
- when a combination first fires: **"I found something."**

The design combines:

- **League Arena:** character-altering augments, semi-random choices that favor the current build, and levels that can unlock new behavior.
- **Binding of Isaac:** items modify a shared projectile pipeline, so combinations emerge instead of requiring a script for every pair.
- **Enter the Gungeon:** strong weapon identity, physical handling, recoil, muzzle effects, and readable projectiles.
- **Borderlands:** consistent elemental language and a clear hierarchy for damage numbers and combat effects.
- **Short-form presentation:** immediate motion, one idea per beat, synchronized sound, and transformation before explanation.

## 2. Non-negotiables

1. **Fast over verbose.** A choice shows an icon, name, rarity, and one concise effect line. Volatile choices include their drawback in that line. No required paragraphs or arithmetic.
2. **Character and equipment are different.** Augments change the character; items change the equipment.
3. **Everything composes.** Any item or augment must work with the rest of the build through shared rules. Named pair scripts are exceptional breakthroughs, not the foundation.
4. **Automatic combat.** No manual aiming and no manually activated augment abilities. Movement and kiting remain the skill.
5. **Visible growth.** The diver, weapon, and projectiles transform as the run progresses. A late-run shot must not look or behave like the opening shot with only larger damage numbers.
6. **Controlled chaos.** Effects may become spectacular, but never at the cost of seeing the diver, hearts, enemy shots, or boss telegraphs.
7. **Discovery without prescription.** No synergy labels, counter marks, or "best choice" guidance on augment cards.
8. **Fair daily seeds.** The same day and the same choices produce the same offers and outcomes.
9. **No emojis in game.** Use sprites or code-drawn shapes.
10. **Build in playable chunks.** No all-at-once rewrite. Every chunk must leave the game runnable, tested, and documented for the next agent.

### Anti-goals

- Too much reading or time spent pondering in menus.
- Visual noise that makes combat look bad or hides danger.
- Unbounded proc chains that clear the game for the player.
- Generic stat sticks dominating the item library.
- A separate incompatible ruleset for every item or every pair.
- Long pickup ceremonies, repeated full-screen interruptions, or manual weapon inventories.
- Reworking all existing augments merely for consistency. Preserve them unless the new composition model exposes a real problem.

## 3. Scope for this stage

### In scope

- The daily **Gun of the Day** supplies the base weapon.
- Items and augments, with distinct acquisition and presentation.
- A shared character/projectile composition model.
- Physical projectile behaviors and controlled effect chaining.
- Levels, Volatile augments, and named reactions.
- Weapon/body transformation presentation, damage-number hierarchy, and reaction callouts.
- Build mapping, deterministic tests, balance simulations, and playtest slices.

### Out of scope for now

- Rare weapon drops and weapon inventories.
- Manual aiming, manual weapon switching, and active augment buttons.
- Spears as a projectile family.
- The broader ranged-enemy and boss-behavior reworks, except the boss clue and damage readability needed here.
- Converting all 49 existing augments in the first playable slice.

## 4. Augments versus items

| | Augment | Item |
|---|---|---|
| Acquired | Between floors | During combat, primarily from pods |
| Attached to | The diver | The weapon or loadout |
| Changes | Body, movement, defense, character rules, global combat modifiers | Weapon stats, projectile behavior, equipment-triggered effects |
| Presentation | Body transformation | Weapon assembly or equipment update |
| Emotional read | "Look what I became." | "Look what my gun does now." |

The distinction is **what the pickup rewrites**, not whether it can grant damage. Both may affect damage, but they enter the shared pipeline at different stages.

### 4.1 Augments

Augments are Arena-like character alterations. Examples:

- **60% larger:** bigger body, more damage, slower movement.
- **Shrink Ray:** smaller body, faster movement and damage output, but increased damage vulnerability or another explicit drawback.
- Altered dash, heart, movement, defense, elemental, or global proc rules.

Augments may modify items indirectly through shared stats and shot rules. They are not isolated from equipment.

### 4.2 Items

Items are physical equipment and weapon upgrades. Examples:

- Multishot and spread.
- Piercing, bouncing, and splitting.
- Homing, orbiting, and boomerang paths.
- Lasers, beams, bubbles, explosives, mines, trails, and growing projectiles.
- Weapon damage, fire rate, projectile speed/size/range, and equipment-specific effects.

Pod items normally last for the rest of the run. They do not use the between-floor augment reel.

### 4.3 Event rewards

Reward presentation follows the source:

- A between-floor augment reward uses the augment reel and transformation.
- An in-combat equipment reward uses the item reveal.
- The reward icon and short label identify which kind is being awarded before collection.

## 5. Acquisition and run rhythm

### 5.1 Opening

- The briefing shows the boss with a **subtle thematic elemental clue**: boss image plus the relevant damage-type icon treatment, in the spirit of Elden Ring Nightreign.
- Remove the explicit `WEAK TO` wording. Do not show counter marks or synergy hints on cards.
- The opening augment reel remains a three-card choice.
- The daily base weapon is visible and establishes the initial firing verb.

### 5.2 Augments between floors

- Keep the three-card slot reel and its urgency.
- Cards show only their own concise effect and required drawback, not partners or hidden reactions.
- After a tap, the selected card locks and its icon lifts out.
- The icon/energy enters the diver; the relevant body region or silhouette pulses and changes.
- Total transformation beat: approximately **0.6–0.8 seconds**, with no reading added.

### 5.3 Items from pods

- The pod crashes in as today.
- Entering it grants the item directly; **no second three-card reel**.
- An equipment icon or physical component pops out and snaps onto the weapon/loadout.
- The updated weapon or projectile is emphasized so the player can see what changed.
- The reveal lasts approximately **0.3–0.5 seconds**. Combat may slow slightly, but does not stop for a ceremony.

### 5.4 Major transformations and named reactions

- The gameplay effect itself carries the moment: a distinct projectile, burst, sound, or transformation.
- A short non-blocking callout such as **REACTION FOUND — AFTERBURNER** appears for roughly one second.
- Do not explain the ingredients in the callout.
- The discovered reaction is recorded for the result screen and synergy web.

## 6. Shared composition model

The implementation must produce both character state and projectile state from data. A useful conceptual order is:

```text
Gun of the Day base
→ item equipment modifiers
→ augment character modifiers
→ count and spread
→ body/form and path
→ size, speed, range, and fire rate
→ pierce, bounce, split, and other collision behavior
→ element and on-hit payloads
→ proc generation rules
→ visual and audio representation
```

The exact code architecture belongs to the implementation plan, but these rules are binding:

1. A weapon supplies a base record, not a special-case combat loop.
2. Items and augments contribute modifiers to shared records.
3. Every modifier family has documented stacking behavior: additive, multiplicative, capped, or explicitly compositional.
4. Avoid overrides. When a true override is unavoidable, preserve compatible modifiers and document exactly what changes.
5. A fired shot carries its own immutable snapshot of count, body, path, size, speed, range, collision behavior, element, proc coefficient, and visual settings.
6. Rendering derives from that record: sprite/form, color, size, trail, count, path, and impact effect.
7. Pierce, bounce, split, orbit, boomerang, and similar behaviors become real projectile behaviors, not immediate approximated hits on nearby enemies.
8. Every item/augment pair must produce a valid result without exceptions, NaN, infinite loops, or missing visuals.

### 6.1 Example compositions

These illustrate the model, not final balance:

- **Split item + larger-character augment:** the weapon fires larger split projectiles while the diver accepts the augment's movement and hitbox tradeoffs.
- **Boomerang item + homing effect:** shots travel out and return, with bounded steering toward valid targets during the allowed path.
- **Laser item + multishot + bounce:** multiple laser projectiles form with the defined spread and use the laser-compatible bounce rule.
- **Explosive item + elemental payload + kill effect:** direct hits carry the element; explosions have a reduced proc coefficient and cannot create unlimited kill/proc recursion.

## 7. Levels and Volatile augments

### 7.1 Duplicate levels

Depending on the augment or item, levels 2 and 3 may do all three of the following:

- improve numbers;
- evolve behavior, such as additional projectiles or bounces;
- intensify or change the visual treatment.

Behavioral level-ups must be data-driven and included in combination tests. Not every duplicate needs a new mechanic, but important build pieces should visibly evolve.

### 7.2 Volatile

**Volatile** is a distinct augment category for unusually strong effects with explicit drawbacks.

- Volatile is initially an **augment** category, not a separate item rarity.
- The card communicates both sides in one short line.
- The drawback is real and mechanical, not flavor text.
- Volatile effects use the same composition pipeline; they do not bypass caps or proc rules.
- Their audiovisual treatment may feel unstable, but must preserve combat readability.

## 8. Chaining and balance control

Chaining is allowed. Uncontrolled chaining is not.

- Every damage source carries a **proc coefficient** and generation/source metadata.
- Direct weapon hits have full proc strength.
- Secondary hits, explosions, chains, and reaction damage have reduced proc strength.
- Each generation has explicit limits on what it may trigger again.
- Infinite recursion is impossible by construction.
- Off-screen effects remain simulated deterministically, but their presentation is culled or aggregated.
- Healing keeps the existing shared cooldown and heart caps unless a later approved balance change replaces them.
- The current blunt reaction-damage cap may be replaced only after proc coefficients and generation limits are tested against the balance targets.

The build-mapping work must include curated build paths as well as exhaustive pair checks. Automated balance is a guardrail; Mathew's phone playtests decide whether a build is fun.

## 9. Character and weapon presentation

### 9.1 Body transformations

- Use a hybrid model: readable full-body stages plus important attachments, auras, and equipment.
- Body-size augments change the real hurtbox within documented caps.
- The visible weapon scales with the diver.
- Projectile size may scale by a smaller, separately capped factor.
- Effect radii do **not** automatically scale with body size.
- Preserve a readable silhouette and avoid stacking every owned icon onto the body.

### 9.2 Weapon handling

The weapon should feel physically used, not pasted over the diver:

- per-frame grip/shoulder anchors;
- hands visibly gripping the weapon;
- aim rotation that respects the body;
- recoil and recovery;
- muzzle flash at the real muzzle point;
- weapon-specific reload, pump, or cycling motion where appropriate;
- small secondary motion such as ejected parts or swimming drag;
- a restrained lower/dip when not firing.

Code-drawn fallbacks are acceptable during implementation. Gemini's final art replaces them without changing gameplay rules.

## 10. Controlled visual and audio chaos

### 10.1 Readability hierarchy

From highest to lowest priority:

1. Player, hearts, and immediate danger.
2. Enemy shots and boss telegraphs.
3. The player's weapon and projectiles.
4. Reaction moments and important kills.
5. Damage numbers.
6. Decorative particles and stains.

Lower layers must be culled, merged, dimmed, or delayed before they obscure a higher layer.

### 10.2 Damage numbers

- Ordinary direct hits: small and short-lived.
- Rapid status ticks: merge into updating totals where possible.
- Critical hits: larger with a consistent critical treatment.
- Effective elements: use the established element color and stronger emphasis.
- Resisted hits: smaller and subdued.
- Named reactions and boss-layer breaks: distinctive, but rate-limited.
- Off-screen damage: no floating screen-space clutter.
- Caps and aggregation preserve the current performance safeguards.

### 10.3 Sound and motion

- Acquisition, transformation, and reaction sounds are short and synchronized with the visual impact.
- Repeated firing and proc sounds use throttles and priority rules.
- Major moments may use a tiny freeze or shake, but the acquisition and reaction callouts must not repeatedly stop play.
- Sound reinforces an event; it is never the only way to understand it.

## 11. Offer guidance and boss discovery

- Keep the hidden lean toward offers related to the current build.
- Keep the hidden guarantee that boss-counter elements are reachable.
- Do not expose either system as a recommendation on the choice screen.
- The briefing provides only the subtle boss/element clue.
- Combat feedback and the autopsy teach the actual matchup.
- Named reactions are revealed only when found, then recorded on the result screen/web.

## 12. Required build-mapping and verification

Before broad content migration, create a build matrix covering:

- every item/augment pair;
- every projectile body with every compatible path;
- count, pierce, bounce, split, and elemental combinations;
- level 1–3 variants;
- proc generations and recursion guards;
- representative curated archetypes intended for playtesting.

Each implementation chunk must include:

- deterministic unit and integration tests;
- no-NaN/no-throw pair coverage for its content;
- visual snapshots or a reproducible dev-kit preview for important combinations;
- the existing full test and 10-seed benchmark gates;
- a phone playtest target focused on feel and readability;
- a compact handoff containing decisions, changed files, measured results, known issues, and the next chunk.

Existing balance bounds may not be loosened to hide a regression.

## 13. Chunking strategy

This is a sequence of design slices, **not approval to implement them all now**:

1. **Composition foundation:** shared weapon/shot records, deterministic stacking, physical projectile behavior, and dev-kit inspection.
2. **Items and pods:** a small polished item set, direct pod grants, equipment reveals, and weapon visuals.
3. **Character augments:** body/size rules, real hurtboxes, global modifier integration, and augment transformations.
4. **Levels, Volatile, and reactions:** behavioral levels, drawback content, proc controls, and discovered-reaction presentation.
5. **Presentation and balance:** damage-number hierarchy, sound/motion polish, build-matrix migration, simulation, and phone playtests.

Each chunk gets a separate plan and approval before code. A later chunk cannot silently change an earlier approved rule.

## 14. Acceptance for the complete system

- The opening shot and a late-run shot are visibly and mechanically different.
- Augments and items are distinguishable by acquisition, visual treatment, and what they modify.
- Any two pieces of content compose through shared rules.
- No pick screen explains hidden synergies or prescribes the best choice.
- The player can understand an acquisition from a short animation and one line.
- Chaos escalates without hiding danger or destroying performance.
- Proc chains are exciting but bounded, and the game does not become automatically easy.
- Daily determinism, existing test gates, and balance targets hold.
- Every chunk is playable and has a clean handoff for the next agent.
