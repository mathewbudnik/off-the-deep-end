# Run flow and onboarding

**Status:** provisional; Mathew decides by playtest. **Ask (Mathew, 2026-11-02):**
- The jump from a cleared tier to the item reel is abrupt: "all the enemies just disappear", then you are "thrown into" the pick.
- He wants the run to feel seamless from start to finish.
- A new player should not face a flood of unexplained information.

## 1. Today's flow (read from the code)

1. **The tier ends.** Every remaining enemy is deleted in one frame (`world.events.cleared`). The goo pops then play over about a second, but the bodies are already gone.
2. **The clear pause.** A 1.5 s slow-motion pause (`CLEAR_SECONDS`) with a "TIER CLEAR" stamp.
3. **The reel.** The pick screen appears at once over the arena, with no fade.
4. **The next tier.** After the pick, the new tier starts with a 2 s countdown card.

There are three hard cuts: the vanish, the reel appearing, and the new tier appearing.

## 2. Slice T1: one continuous handover (done)

**Borrowed from:**
- **Brotato.** At the end of a wave the enemies die on screen, one after another, and the pick screen follows a beat later. You never see the arena blink empty.
- **The classic iris wipe** of Mario, Cuphead and many others. A shrinking circle closes on the hero, the next screen happens in the dark, and the circle opens on the hero again. The eye stays on the character, so the cut never feels like one.
- **Hades.** The camera stays on Zagreus through every room transition, and the new room's title card comes in as you arrive.

**What changes:**
1. **The enemies pop in turn.** Each cleared enemy stays drawn where it stood, flashing faster and faster, until its own goo pop. The arena empties over about a second instead of in one frame. The pops now splash in each enemy's own colour.
2. **An iris closes on the diver.** In the last third of the clear pause, a black circle shrinks onto the diver. The reel then opens over the dark, not over a frozen arena.
3. **An iris opens on the next tier.** It opens from the diver as the "TIER n" card arrives. Tier 1 opens the same way, so the very first dive starts smoothly too.

**Not changed:** game logic, timings and balance. It is drawing only.

## 3. Slice T2: onboarding without the flood (built; waiting on a fresh-player playtest)

**Borrowed from:**
- **Hades.** It switches its systems on over the first runs. Many things are hidden until the run where they first matter, and each arrives with one line from a character.
- **Slay the Spire.** It explains a keyword only when you meet it.
- **Brotato.** Its first screen shows almost nothing, and depth comes from the cards themselves.

**The rule:** nothing appears before the moment it matters. When something new does appear, one short line says what it is, once.

**Proposed:**
1. **The briefing on the first dive** shows the boss name and the gun of the day. The boss's layers, its weaknesses and the reel rarities open from the second dive (Hades-style), or by tapping "specimen file".
2. **The element-against-layer line** (x1.5 against a layer) is hidden on cards until the player has reached a boss once. The rest of the stat block stays: those numbers matter from the first pick (Mathew asked for them).
3. **First-time lines** through the existing hint toast, each shown once:
   - the first status meter;
   - the first status trigger;
   - the first level pip;
   - the first reroll;
   - the first boss layer break.
4. **One idea at a time.** First-time lines queue instead of stacking, and they are held back during attacks and while a card is open.

**As built:**
- **First dive** = no history for any other day. The briefing shows DIVE #n, subject vs specimen, the strain name, the Gun of the Day and DIVE. A SPECIMEN FILE button opens the layers, WEAK TO and the reel pips (`showBriefing(..., { firstDive })`).
- **The layer line** is off every card (starter draft, reels, pods, rewards, tooltip) until a past dive cleared or reached the boss tier, or this run reaches it (`statLines(id, level, { layers })`).
- **Fight lines**, once each, through the hint toast: a filling meter, the first rupture, the first toxin, the first layer break (`fightHints(world)`). They wait while the boss is mid-attack (`e.busy`); a line that waits past the stale limit shows on a later dive instead.
- **Reel lines**, once each, as a caption under the reel title, never on a card: the level squares (when an owned item is offered), then the reroll (`reelNote`).
- Not in the tutorial tank, which has its own notes.

**Gate:** a playtest by someone who has never seen the game. Before T2 ships, note every moment they ask "what is that?" and every time a tip appears when they did not need it.
