# Daily Lab: Item Pipeline (merged design)

Status: **draft for Mathew's playtest, 2026-11-01.** Rebuilt by Claude: the original 2026-11-01 doc was never saved. Mathew's five decisions from that session are the fixed points. Everything else is Claude's call, borrowed from games that solved the same problem, and stays provisional until a phone playtest confirms or kills it.

This doc **supersedes §4, §5.2–5.3 and §7 of `docs/2026-10-27-composable-items-augments-design.md`**. The rest of that doc stays in force: non-negotiables, composition model, chaining/proc rules, presentation, readability hierarchy and verification gates. `docs/2026-10-28-rarity-and-recognition-design.md` is unchanged and plugs in at the result screen.

Tags used below: **[Mathew]** = his decision. **[Claude]** = my call, with its source. **[Open]** = needs Mathew or a playtest.

## 1. Mathew's decisions (fixed)

1. **39 items:** 31 items plus 8 scaling items that evolve when they reach their cap.
2. **A hidden daily buff** that changes behaviour, revealed on the result screen.
3. **Same-rarity reels:** every card in a reel shares one rarity, and each day has its own rarity order.
4. **Pods are one rarity below the next reel.**
5. **Strong items with drawbacks.**

## 2. Resolving the conflicts with the 10-27 doc

| Conflict | 10-27 said | Resolution | Why |
|---|---|---|---|
| Augments vs items | Two systems: augments change the diver, items change the gun | **One pool, called items.** The body/gun split survives only as presentation: body items transform the diver, gun items attach to the weapon. [Claude] | Today's decisions describe one pool, with reels and pods drawing from the same rarity ladder. A two-pool split costs a second offer system, a second rarity ladder and more reading. Archero and Isaac run one pool on short runs. Hades only splits off the hammer because it has a small, separate weapon pool. |
| Cutting items | Keep all 49 augments | **Cut to 39** (§4). [Mathew] | The 10-27 anti-goals already name reading and dead picks. The 10-27 playtest shows several 0–5% picks and three near-identical heal items. |
| Volatile | An augment category | **Volatile is a tag on items** (§6). [Mathew + Claude] | Follows from one pool. |
| Pods | Direct grant, no reel | **Still a direct grant, but you see the item before entering** (§5.3). [Claude] | It keeps 10-27's "no second ceremony" rule and adds a real choice: grab it or leave it. |

## 3. Rarity and the daily order

**Rule [Mathew]:** a reel's three cards share one rarity. Each day publishes a rarity order for its five reels.

**Source:** League Arena. Each augment round gives the whole lobby one rarity, and rerolls stay in that tier ([loltheory](https://blog.loltheory.gg/what-is-arena/)). TFT, by contrast, now rolls mixed-tier offers from a probability table ([seemeta 18.4](https://seemeta.com/en/tft/set-18/rewards)). Arena is the right model because it makes one reel one decision of one size.

**Design [Claude]:**

- Tiers stay `common / rare / prismatic / mythic`.
- The daily order is seeded from the day. Each day has five reels and at least one prismatic-or-better reel, and never two mythic reels.
  - Example: `C R C P M`.
- **The order is shown on the briefing** as five pips. Arena tells everyone the tier as the round opens, and knowing that reel 4 is prismatic gives the player a plan without telling them what to pick. This respects "fair daily seeds" and "no prescription".
- The synergy lean and counter guarantee from `src/offers.js` still apply, filtered to the reel's tier. If the tier has no counter id left, the guarantee is dropped for that reel, never the tier.
- A reel always keeps its tier: if the tier pool is short, it offers fewer cards.

## 4. The 39 items: every one you can see

**Rule [Mathew, 2026-11-01]:** every item must be enticing and must visibly change the game you're playing. "+1 heart", "+small % damage" and "hits happen twice" items fail this today, because nothing on screen changes when you take them.

### 4.1 Audit of today's 49 (code, 2026-11-01)
- **Visible:** pierce, bounce, split, chain, on-kill blasts, dash shockwave, burning trail, black hole. These are real projectiles, arcs, rings and zones.
- **Barely visible:** burn (damage numbers only, no fire on the enemy), heal (a heart pop), helpers (4 px dots), clones (faint circles).
- **Invisible:** slow (no tint), Echo of Violence (a second number), and all 18 stat, conditional and scaling items.
- **The diver never changes.** `heroLayers` asks for `piece_<id>` and `stage<n>_*` art, but none exists in `assets/`.

### 4.2 How other games make every pickup visible [Claude, provisional]

| Precedent | What we borrow |
|---|---|
| **Binding of Isaac.** Pickups change Isaac's look (e.g. [Glass Eye](https://bindingofisaacrebirth.wiki.gg/wiki/Glass Eye), [Death's Touch](https://bindingofisaacrebirth.wiki.gg/Death's_Touch)), and damage, size and rate show up in the tears themselves. Holy Mantle is a +1 hit shown as a visible shield that breaks. | Stats show **through the dart**: damage = bigger, brighter dart; fire rate = a visibly denser stream; crit = gold flare. A heart becomes a **shield you see break**. |
| **Terraria.** Accessories show on the player, and movement items leave trails: Rocket Boots throw flame particles, Spectre Boots a cloud trail ([Rocket Boots](https://terraria.wiki.gg/wiki/Rocket_Boots), [Spectre Boots](https://terraria.wiki.gg/wiki/Spectre_Boots)). Many change *how you move*, not just how fast. | Speed and dash items get **trails** and **new movement** (a second dash charge), never a bare %. |
| **Hades.** Every boon brands the attack with its god's effect (Zeus lightning, Poseidon splash), so even a damage boon looks different ([80.lv on Hades FX](https://80.lv/articles/a-behind-the-scenes-look-at-the-effects-in-hades/)). | Status effects get an **overlay on the enemy**: burning enemies burn, slowed enemies frost over. |
| **Enter the Gungeon / Risk of Rain 2.** Passives change bullets, and on-hit procs are their own visible objects (missiles, chain lightning). | "Hits twice" becomes a **ghost dart** that visibly follows each dart and strikes again. |
| **Vampire Survivors.** Bare stat passives are kept as evolution catalysts, not as standalone picks. | Bare stat items only survive inside **scaling items that evolve** (§7.2). |

### 4.3 Shared visual systems (build these, not 39 one-offs)
1. **Shot signature.** The dart's size, colour, trail, shape and count derive from the build:
   - damage → size;
   - fire rate → a stream;
   - crit → gold flare;
   - element → colour (this already exists);
   - pierce/bounce → trail length (this already exists);
   - echo → ghost dart.
2. **Enemy status overlays:** burning flames, frost and crystals, shock sparks, gold-statue (Midas).
3. **Diver signature:** a code-drawn aura, trail or attachment per item until Gemini's `piece_*` art lands. At most 2 per body slot (existing rule).
4. **Allies and objects as sprites:** helpers and clones are small divers that visibly shoot, not dots. Heal drops are heart orbs you swim through.
5. **Pickup beat:** the 10-27 §5.2 transformation shows *which* of the above just changed.

The pure-stat exception is my reading: "except for the pure stat percentage things" means those are the ones that don't qualify yet. So every pure stat item below either gains a signature through system 1 or 3, or is cut.

### 4.4 Item by item

Verdicts: **Keep** = already visible (make it stronger). **Convert** = keep, add the signature. **Scale** = one of the 8 scaling items. **Cut**.

| Item | Tier | Today | Signature | Verdict |
|---|---|---|---|---|
| Rage Juice | C | none | darts grow and glow red (damage = size) | Convert |
| Twitch Finger | C | none | covered by Bullet Hose's stream | **Cut** |
| Eagle Eyeballs | C | none | crit owned by Lucky Tooth / Crit Cathedral | **Cut** |
| Fang Multiplier | C | none | same | **Cut** |
| Beefcake Gland | C | HUD heart | **bubble shield**: absorbs one hit of any size, regrows 8 s after it pops (§12.4) | Convert |
| Jet Heels | C | none | covered by Cheetah's trail | **Cut** |
| Fizzy Legs | C | none | **two dash charges**, fizz bubbles on each dash (Terraria-style new movement) | Convert |
| Spare Guts | C | none | duplicate | **Cut** |
| Daisy Zapper | C | arcs | longer-lived, brighter arcs; chain grows | Scale |
| Needle Nose | C | path + trail | needle-shaped dart | Keep |
| Boing Bullets | C | path | rubber-ball dart, squash on bounce; bounces grow | Scale |
| Smoldering Spit | C | numbers | enemies visibly burn; burn grows | Scale |
| Pocket Boom | C | blast | keep | Keep |
| Loot Goblin | C | heart pop | covered by Fountain Fangs' heart orbs | **Cut** |
| Gut Snack | C | heart pop | same | **Cut** |
| Skid Marks | C | zone | flames, not a circle | Keep |
| Bloodlust Meter | C | none | the diver reddens per stack; evolves at cap into a kill aura | Scale |
| Desperado Dose | C | none | at ≤2 hearts the visor flashes red and darts turn red | Convert |
| Prism Splitter | R | shards | rainbow shards | Keep |
| Frostbite Fang | R | none | frost tint and ice crystals on slowed enemies | Convert |
| Chain Gang Grin | R | arcs | keep | Keep |
| Pilot Light | R | numbers | big flames on enemies | Convert |
| Overcharged Spleen | R | none | darts crackle; muzzle sparks | Convert |
| Cheetah Glands | R | none | speed wake trail behind the diver (Hermes/Rocket Boots) | Convert |
| Lucky Tooth | R | CRIT! tag | gold spark burst on every crit | Convert |
| Ironclad Liver | R | HUD hearts | covered by Beefcake's shield | **Cut** |
| Revenge Pinata | R | blast | confetti blast | Keep |
| Fountain Fangs | R | heart pop | kills drop **heart orbs** you swim through; threshold shrinks | Scale |
| Mini-Me Maker | R | 4 px dot | a mini diver that shoots | Convert |
| Quake Boots | R | ring | keep | Keep |
| Mirage Mojo | R | faint circle | clones owned by Shadow Legion | **Cut** |
| Hoarder's Hunger | R | none | unreadable +0.2%/kill | **Cut** |
| Veteran's Itch | R | none | a medal pinned on the suit per floor; evolves at cap | Scale |
| Glass Cannon Heart | R | none | at full hearts the suit turns glassy and darts become glass shards (Volatile) | Convert |
| Bullet Hose Gland | P | denser fire | water-jet stream from a hose barrel | Convert |
| Crit Cathedral | P | none | crits drop a golden light pillar | Convert |
| Wrecking Skull | P | none | darts become heavy skull slugs with knockback | Convert |
| Ricochet Rapture | P | path | keep | Keep |
| Skewer Storm | P | path | keep | Keep |
| Volcano Burp | P | blast | lava splash | Keep |
| Phase Stomp | P | ring | keep | Keep |
| Level-Up Lunacy | P | none | every level-up pulses a visible wave; evolves at cap | Scale |
| Kill Spree Fever | P | none | darts heat from white to orange per stack; evolves at cap | Scale |
| Last Gasp Glory | P | none | on the last heart: red berserk aura, bigger darts (Volatile) | Convert |
| Echo of Violence | M | 2nd number | a **ghost dart** follows each dart and strikes again | Convert |
| Black Hole Burps | M | zone | a swirling hole that pulls debris | Keep |
| Midas Apocalypse | M | blast | kills turn gold, then burst | Convert |
| Shadow Legion | M | faint circles | shadow divers that shoot | Convert |
| Immortal Meat Pact | M | none | meat armour on the suit; real drawback (Volatile) | Convert |

**Totals:**
- 10 cut, 39 left: 12 Keep, 19 Convert, 8 Scale (Smoldering Spit, Boing Bullets, Fountain Fangs and Daisy Zapper are the four converted to scaling).
- Crit Cathedral stays; Ironclad Liver goes instead, because "+2 hearts" is exactly the item Mathew named.
- 5 reactions re-pair and Cash Cow retires:
  - Afterburner = Cheetah Glands + Skid Marks
  - Blood Bloom = Fountain Fangs + Pocket Boom
  - Sugar Rush = Rage Juice + Overcharged Spleen
  - Dead Eye = Lucky Tooth + Needle Nose
  - Phantom Quake = Shadow Legion + Quake Boots
- Shadow Legion's clones must actually fire (they "barely shoot").

**Acceptance:** a phone playtester can say what changed on screen within 5 seconds of every pickup, for all 39 items, without reading the card.

**8 scaling items** (§7): Bloodlust Meter, Veteran's Itch, Level-Up Lunacy, Kill Spree Fever, plus four existing items converted to scaling.

- Proposed conversions: Smoldering Spit (burn grows per burning kill), Boing Bullets (bounces grow per bounce-kill), Fountain Fangs (heal threshold shrinks per heal), Daisy Zapper (chain length grows).
- [Open] Swap freely, as long as there are 8.

## 5. Acquisition rhythm

### 5.1 Reels between floors
Unchanged from 10-27 §5.2, except for the same-rarity rule. The 0.6–0.8 s transformation beat stays.

### 5.2 Resume after any pick [Mathew's playtest ask]
After a reel or event pick, combat resumes with a **1.5 s grace**:

- the diver can't take damage;
- enemies fade back in at 50% speed for the first 0.75 s.

This is a common pattern in mobile auto-shooters, which resume with a short invulnerability window instead of dropping the player straight back into contact. The number is tunable; the playtest asked for 1–2 s.

### 5.3 Pods [Mathew + Claude]
- **Tier:** one below the next reel. Before a prismatic reel, the pod is rare. The floor is common: a pod before a common reel is also common.
  - Endless pods use the tier of the last reel in the order.
- **Shown before entry:** the item icon floats over the landed pod, in the spirit of Isaac's pedestals and Hades' door reward icons. Swimming in grants it directly with the 0.3–0.5 s gun/body reveal from 10-27 §5.3. Combat never pauses, and no 3-card pick appears.
- Ignoring a pod is a valid choice. That matters once Volatile items appear in pods.

## 6. Strong items with drawbacks (Volatile)

**Sources:**

| Game | Pattern |
|---|---|
| Slay the Spire | Boss relics: big power with a permanent rule cost (e.g. no energy for card draw) |
| Risk of Rain 2 | Lunar items |
| Archero | Devil abilities cost 20% max HP ([Android Authority](https://androidauthority.com/archero-guide-heroes-abilities-1086651)) |
| Hades | Chaos boons: a temporary curse, then a permanent blessing ([GameSpot](https://www.GameSpot.com/articles/hades-2-chaos-boons-guide/1100-6523316/)) |

**Design [Claude]:**

- **Volatile is a tag**, at about 6 of the 39 items, spread over rare, prismatic and mythic. It never applies to commons.
- **The drawback is on the card**, in the same line: `+60% damage · −2 max hearts`. It is never hidden. The hidden layer is the daily buff (§8), and two hidden things would read as bugs.
- Each drawback must be **mechanical and felt within 10 seconds**: lost hearts, slower dash, a shot that hurts you, or no healing. Flavour costs don't count.
- **Two drawback shapes**, both proven:
  - permanent (StS / Archero);
  - Hades-style "curse for N floors, then a permanent blessing" for at most 2 items, since it gives a run a story.
- Volatile items still go through caps and proc rules (10-27 §7.2 rule unchanged).
- Candidates from today's list: Immortal Meat Pact gains a cost; Glass Cannon Heart and Last Gasp Glory become Volatile by naming their real drawback.

## 7. Levels and scaling items that evolve

### 7.1 Levels (all items)
- Level 1→3 via duplicates, as now (`LEVEL_FACTOR` ×1 / ×1.6 / ×2.2).
- **The card always shows current → next numbers.** Hades' Pom of Power does this for every boon, and our cards already do it for stat items only (`cardLine` in `src/ui/augment-copy.js`). Extend it to hooks: `Heal every 8 → 5 kills`, `Chains 1 → 2 foes`.
  - This fixes the "show next level's numbers" bug for every item.

### 7.2 Scaling items [Mathew: evolve at cap]
**Sources:**
- *Vampire Survivors*: a max-level weapon evolves into a new form when a condition is met ([VS wiki](https://vampire-survivors.fandom.com/wiki/Evolution)).
- *Balatro*: scaling jokers print their live total on the card, e.g. "(Currently +4 Mult)".

**Design [Claude]:**

- Each scaling item counts units (kills, floors, levels, procs) up to a **cap**.
- **Levels raise the per-unit rate**, so a higher level reaches the cap sooner. The cap itself never moves.
- **The live value shows** on the HUD build strip and on any card offering that item: `Bloodlust 42% → cap 150%`. This is Balatro's fix for "my item got worse": the player can always see the number.
- **At the cap the item evolves once**, Vampire Survivors-style. It gains a behaviour, not more numbers.
  - Example: Bloodlust at cap makes kills spray a short damage aura.
  - The evolution uses the 10-27 transformation beat and a non-blocking callout, `EVOLVED — BLOODLUST`.
  - It is logged as a discovery for the rarity/Anomaly system.
- The evolution can't be lost. Kills never decrease the count.
- Each evolution is data-driven (one behaviour record per item) and goes into the build matrix and pair tests.

## 8. The hidden daily buff [Mathew]

**Problem:** a hidden behaviour change can feel like a bug. That is exactly the playtest complaint ("Bloodlust dropped", "Fountain Fangs stopped healing").

**Sources:**
- *Isaac*'s unidentified pills: the effect is unknown until you feel it, then named.
- Slay the Spire's Daily Climb: visible daily modifiers. The difference shows why hiding a buff works: an invisible buff has to be **felt**, otherwise there is nothing to reveal.

**Design [Claude]:**

- **One buff per day**, seeded, the same for everyone.
- It changes **a behaviour the player sees within the first floor**: darts bounce once, kills leave a slick, the dash pulls nearby enemies, pods arrive in pairs.
  - It never changes a number on an item. That keeps item numbers trustworthy and keeps buff reports out of the bug pile.
- It is always a net **buff**, not a curse.
- It is **nameless in play**: the HUD shows nothing.
- **Revealed on the autopsy:** `TODAY'S CONTAMINANT: Ricochet Serum. Your darts bounced 214 times.` That gives one more "this is about me" line for the recognition system. The pool needs at least 14 buffs so a two-week player rarely sees a repeat.
- Balance: the 10-seed benchmark runs with every buff in the pool. No buff may move the clear rate by more than ±5 points.

## 9. Playtest bugs (2026-11-01), triaged

| Report | Finding | Fix |
|---|---|---|
| Boss bar should empty right to left | **Confirmed.** `src/render/draw.js` (boss HUD) draws layer 0 leftmost. Each segment drains right to left, but spent layers vanish from the left, so the whole bar empties left to right. | Draw layers from the right: `x = 40 + (2 - i) * (seg + gap)`. |
| Hover descriptions are nonsense | **Confirmed.** Tooltip = `headline + flavor` from `src/ui/augment-copy.js`. Headlines contradict the rules: Gut Snack says "Heal After Each Kill" but heals every 20 kills; Loot Goblin says "Heal A Little On Kills". Flavor lines are jokes that explain nothing, and the tooltip ignores the level. | The tooltip shows the true line from item data at the current and next level, plus the drawback. Flavor goes last, or is dropped. |
| Show next level's numbers on upgrade cards | **Confirmed.** `cardLine` only formats `stat` items; everything else prints `line (Lv1→Lv2)`. | §7.1. |
| Fountain Fangs stopped healing at L3 | **Likely cause, not reproduced.** L3 shrinks the threshold to 4 kills (`round(8/2.2)`), but every on-kill heal shares an 8 s cooldown (`KILL_HEAL_GAP`, `src/combat.js`). At L2 and L3 the cooldown, not the kill count, sets the heal rate, so levelling looks like it does nothing. A heal at full hearts is also skipped. The card still says "every 8 kills" at L3. | Show real numbers (§7.1). Give heal items their own cooldown, or let level shorten it. [Open: balance by sim] |
| Bloodlust dropped 89% → 60% at L2 | **Not reproduced.** The code only multiplies the bonus (`buildStats`: ×1.6 at L2), and kills never reset in a run. No screen in `src/ui` or `src/render` prints a Bloodlust %. | Ask where the 89% was seen. The live readout in §7.2 removes the ambiguity either way. |
| Challenges stop in endless | **Confirmed, by design in code:** `scheduleEvents` returns early when `world.endless`, and `challengeSchedule` only covers floors 1–5. | Add an endless schedule: one challenge per endless tier, from the same seeded table. |
| Add 1–2 s pause after picking | Not present. | §5.2. |
| Tutorial overlay is buggy | **Found (Mathew's screenshot, 2026-11-01).** All four notes show at once, at fixed screen spots. Floor 1's enemies are frozen off-screen until the first swim. The starter's pick flash froze as a white disc over the diver (fixed, `9f82cda`). | §9.1. |

### 9.1 First-dive tutorial: the orientation tank [Claude, provisional]

**Problem:** the coaching layer (`src/ui/coaching.js`) has three faults.
- It talks about things the player can't see: the "those things want to touch you" arrow points at a fixed spot while every enemy is frozen off-screen.
- It shows all four notes at once.
- It teaches only swim, aim, enemies and dash. Pods, hearts, picks, long-press, reels and rerolls are never taught.

**Sources:**
- **Super Mario Bros. World 1-1.** The first Goomba walks in at walking pace so you learn to jump. Each hazard appears only after its answer, and the level was tuned last so it taught what later levels need ([Miyamoto on 1-1](https://www.mcvuk.com/development-news/video-miyamoto-shares-his-level-design-secrets/), [Iwata Asks](https://iwataasks.nintendo.com/interviews/wii/nsmb/1/4/)).
- **Archero 2.** The first chapter *is* the tutorial: simple enemies that teach dodging, aiming and choosing skills ([LevelWinner](https://www.levelwinner.com/archero-2-beginners-guide/)).

**Design:**
- **A separate room before the first daily dive:** an unranked, seeded "orientation tank", like practice. It doesn't spend the attempt and never touches the daily seed, so it can't break fair daily seeds (10-27 non-negotiable 8). It's skippable, and replayable from "how to play".
- **One note at a time.** The next appears only once the current one is done.
- **Notes are pinned to world objects** (the diver, an enemy, a pod) and follow them. Nothing hostile arrives before the move that answers it.

**Beats:**

| # | What happens | Note | Done when |
|---|---|---|---|
| 1 | Only the diver, centred | "this is you. drag anywhere to swim." | swam 40 px |
| 2 | One slow swarmer walks into view (the Goomba) | "this wants to touch you." (pinned to it) | it's within range |
| 3 | The gun kills it | "your gun fires on its own at whatever's closest." | it dies |
| 4 | A pack of 3 rushes from one side | "tap to dash through them. you can't be hurt mid-dash." | dashed |
| 5 | One weak hit is allowed to land | "hearts. lose them all and the run ends." (arrow to HUD) | 3 s |
| 6 | A pod crashes in | "swim into pods for a free mutation." | entered |
| 7 | Pod pick screen | "hold a card to read it. tap to take it." | picked |
| 8 | Floor clear, then a reel | "after every floor: pick one. a reel is one rarity. you get 2 rerolls a run." | picked |
| 9 | Fade to the briefing | "that's everything. today's specimen is waiting." | — |

**Acceptance:** a first-time phone tester completes it without help, then can explain dash, pods, long-press and rerolls in their own words.

## 10. Build slices

Each slice leaves the game playable, passes `node --test` and `node tools/verify_build.mjs`, and ends with a phone-playtest target.

1. **Bug slice:** boss bar, endless challenges, resume grace, tooltip from real data, next-level numbers on every card. *Playtest:* does the friend's list feel fixed?
2. **Pool slice:** cut to 39 (§4.4), same-rarity reels with 2 in-tier rerolls, daily order pips on the briefing. Code keeps the `augment` name (the UI already says "mutations"). *Playtest:* do reels feel like one decision each?
1b. **Orientation tank:** the §9.1 first-dive tutorial, replacing `src/ui/coaching.js`. *Playtest:* a first-time tester finishes it unaided and can explain dash, pods, long-press and rerolls.
2b. **Visible-items slice:** the five shared systems in §4.3, then each Convert row in §4.4, highest-traffic items first. *Playtest:* can a tester name what changed within 5 s of each pickup?
   - **Progress (2026-11-03, quality loop):**
     - System 1 started: dart size follows damage (`shotPower`, 1× at base, capped at 1.8×), which covers Rage Juice and the other damage items.
     - System 2 started: burning foes flicker plasma orange; slowed foes are frosted cryo cyan (Pilot Light, Smoldering Spit, Frostbite Fang).
     - System 1, crit: every crit throws 4 gold sparks off the target (none in reduced-effects mode).
     - System 1, echo: a doubleHit build (Echo of Violence) draws a faint ghost dart behind each dart.
     - Still to do: fire rate → stream, and systems 3–5.
3. **Pod slice:** tier-below pods, item shown over the pod, direct grant, no pick screen. *Playtest:* do players swim for the pod, or ignore it?
4. **Scaling slice:** live values, caps and the 8 evolutions. *Playtest:* is the evolution moment exciting, and is the number readable?
5. **Volatile slice:** about 6 tagged items with on-card drawbacks. *Playtest:* do people take them, and regret them for the right reasons?
6. **Daily buff slice:** a 14-buff pool, autopsy reveal, buff-sweep in the benchmark. *Playtest:* did anyone notice the buff before the reveal?

## 11. Open for Mathew (only these)

1. Strike or swap the 10 cuts and 8 scaling picks in §4.
2. Where did the friend see "89%" for Bloodlust, and which tutorial step broke?
3. Anything from the lost session that contradicts this doc.

## 12. Bosses and damage [Mathew's asks + Claude, provisional]

**Mathew's asks (2026-11-01):**
- Some enemies hit for 2 hearts, and boss attacks hit harder.
- Three different bosses. Today's boss grows tentacles that spring up and slam (inspired by League's Illaoi).
- Fewer enemies on the boss floor; more unique attacks and boss animation.
- Beefcake Gland reworked into something worth picking (regen or similar).

**Today (code, 2026-11-01):**
- Every hit costs exactly 1 heart. The `damage` numbers in `ENEMY_TYPES` are left over from the old health bar.
- One boss body (the Amalgam) walks at you. Its contact costs 1 heart and it has no attacks.
- The three daily strains differ only in layer order.
- The boss floor keeps ordinary spawns, and every layer break adds 4 swarmers.

**Sources:**
- *Research notes, `research_notes/Into the Deep design audit/enemies-bosses.md`:*
  - Enter the Gungeon designs bosses around the dodge, and Hades bosses get personality through their attacks (developer interviews cited there).
  - The notes propose the warning, commitment and recovery contract adopted below.
- *Illaoi:* tentacles that rise where the floor warns, then slam a committed line.

### 12.1 Damage tiers: heavy hits only for heavy tells
Big damage is fair only when the attack is clearly announced and dodgeable. That's how Gungeon and Hades handle their heaviest hits.

| Hearts | Sources |
|---|---|
| 1 | swarmer/runner contact, spitter shot, puffer bullets, boss fan shots |
| 2 | lunger lunge, eel beam, elite contact, boss contact, tentacle slam, shockwave, prism beam |
| 3 | Sentinel's charge only: the signature hit, with the longest tell |

- I-frames after a hit stay at 1 s.
- A heavy hit gets its own hurt flash and a bigger crack on the heart icons.

### 12.2 Rules for every boss
These come from the research notes.

- **Arrival (2 s):** the boss takes a visible spot. No adds, no damage.
- **Every attack has a tell, a locked commitment, and a recovery:**
  - nothing deals damage before its active frame;
  - every warning shows the real hit area;
  - an escape lane of at least 32 units stays open.
- **At most 2 threats at once** and at most 10 live boss bullets.
- **No ordinary spawns on the boss floor.** The 4-swarmer layer-break burst is removed. Only Hive Mother's brood spawns adds, at most 3.
- **Layer break:** 1 s reset. Patterns cancel, bullets clear and the next layer's material shows. Each layer escalates that boss's attacks.
- **Stall backstop:** today, newly spawned adds get stronger over time. With no adds, the backstop becomes **enrage**: recovery times shrink 20% every 15 s past the floor's time, down to 50%. Nothing gets added.
- **Animation:** code-drawn tells, bodies and attack shapes first; Gemini sprites replace them later without changing the rules.

### 12.3 Three bosses (one per daily strain; layers and elements unchanged)

| Strain | Boss | Body | Signature | Layer 1 → 2 → 3 |
|---|---|---|---|---|
| Hive Mother | **the Amalgam** (today's body) | organic mass | **Tentacles**: a cracked ring warns 0.9 s where one will rise near the diver; it erupts, locks its aim at the diver 0.4 s, then slams a 120-unit line (2 hearts). It stays 3 s as an obstacle. | one tentacle → two, staggered 0.35 s apart → three in a ring around the diver, slamming clockwise with a gap. Plus one brood release (at most 3 swarmers) per layer. |
| Sentinel | **the Warden** | armoured hulk | **Charge**: 0.85 s brace with a full-width lane warning, locked for the final 0.5 s. It charges to a fixed endpoint (3 hearts), then is stunned and exposed for 1.3 s. | charge → charge then a ground-pound shockwave ring with a gap (2 hearts) → charge and pound alternating, shorter recovery |
| Prism Core | **the Lens** | crystal core | **Beam**: a telegraphed line that sweeps 90° over 2 s (2 hearts); between sweeps, a 3-shot crystal fan (1 heart each) | one sweep → sweep then a 5-shot fan → two beams 180° apart, sweeping together |

Contact with any boss costs 2 hearts.

### 12.4 Beefcake Gland rework [Claude]
- **Problem:** "+1 heart" does nothing you can see, and it gets weaker once hits cost 2–3 hearts.
- **Sources:**
  - *Binding of Isaac*: Holy Mantle, a visible shield that blocks one hit.
  - *Risk of Rain 2*: the Personal Shield Generator, a shield that recharges after a few seconds without taking damage.
- **New effect:** *A bubble absorbs one hit of any size, then regrows 8 s after it pops* (Lv2: 6 s, Lv3: 4 s).
  - The bubble is drawn around the diver and pops visibly.
  - It's worth most against 2–3 heart hits, so it gets better as the bosses do.
- **Alternative if you prefer plain regen:** +1 heart after 15 s without taking a hit.

### 12.5 Boss build slices
- **B1 — damage and the boss floor:**
  - the damage tiers;
  - no ordinary spawns on the boss floor and no layer-break burst;
  - the enrage backstop;
  - the Beefcake bubble;
  - a hurt flash scaled by hit size.
  - *Gate:* re-measure balance on 270 runs; the floor-6 death share is expected to move.
- **B2 — the Amalgam's tentacles** (Hive Mother), with code-drawn rise and slam.
- **B3 — the Warden** (Sentinel).
- **B4 — the Lens** (Prism Core).
- **Art:** a brief for Gemini (three boss bodies, tentacle, telegraph and impact sprites), written in B2.
