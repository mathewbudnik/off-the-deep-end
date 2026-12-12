// Patch notes (Mathew 2026-11-19: "for existing players ... a brief what's new"). Newest first. Each release adds an entry with the
// next id and a few short lines in player words: what changed, never which item to take (no hints, CLAUDE.md). An entry ships with
// the code it describes, so write it in the same commit; set its date to the day it goes live.
// Borrowed from Hearthstone and Vampire Survivors: a short "what's new" once after an update, and a link to read it again.
//   PATCH_NOTES: [{ id, date, title, lines: string[] }]
//   notesToShow(notes, seenId, { returning }) -> the entries to show unasked (newer than seenId), or [] (none new, or a new player)
//   seenOnBoot(notes, seenId, { newPlayer }) -> the id to store at boot (a new player starts with every update seen), or null
export const PATCH_NOTES = Object.freeze([
  {
    id: 11, date: "12 DEC", title: "A first dive, and a second one",
    lines: [
      "New divers start in a short guided floor before the day's dive.",
      "DIVE AGAIN on the death card: today's dive again, unranked. Your first dive stays on the board.",
      "The death card shows your rank, your name and the full file without scrolling.",
      "TRANSMIT is now SHARE.",
      "The rarity line on your specimen file is back.",
      "A new app icon: the mint diver.",
    ],
  },
  {
    id: 10, date: "22 NOV", title: "Fewer, clearer items",
    lines: [
      "Nine items rarely taken or covered by another item are gone from the offers.",
      "Fizzy Legs is folded into Bubble Bladder: held dashes and -15/30/45% dash cooldown.",
      "Gone: Barnacle Orbit, Drone Dock, Quake Boots, Barnacle Boots, Slip Wake, Plant and Charge, Retaliation Gland and Rewind Rift.",
      "Their reactions moved to the items that do the same job (Body Slam, Bubble Bladder, Skid Marks).",
      "Bloodrush and Rewind Rift are no longer an either-or pick.",
    ],
  },
  {
    id: 9, date: "22 NOV", title: "Faster, harder deep runs",
    lines: [
      "Deep endless hits cost an extra heart from 8:00 of endless (was 12:00), and one more every 3 minutes.",
      "From depth 16, an endless pod lands every other depth.",
      "A rupture burst deals at most 15x your damage, so the red numbers stop running into the millions.",
      "Bosses soak damage past a tenth of a layer each second, so no build melts them in seconds.",
      "The dash cooldown bottoms out at 0.88 s (was 0.6 s). More dash cards give held dashes, not faster ones.",
      "Meltdown Core flashes and turns a foe amber when it exposes it.",
    ],
  },
  {
    id: 8, date: "22 NOV", title: "Item tuning",
    lines: [
      "Meltdown Core: +60/75/90% damage by level (was 60/120/156%).",
      "Beefcake Gland's bubble regrows in 7/5.5/4.5 seconds (was 7/5/3.5).",
      "Fountain Fangs at level 3 heals at most once every 4 seconds (was 3).",
    ],
  },
  {
    id: 7, date: "22 NOV", title: "New daily rules and item tuning",
    lines: [
      "OVERCLOCK: faster fire, twice the foe health.",
      "THIN AIR: the dash recharges twice as fast, but you have one less heart.",
      "FRAGILE CHAIN: a hit drops the chain to x1.",
      "Your board's MINE tab shows your best score under each rule once you've dived it twice.",
      "Glass Cannon Heart: +50% damage at full hearts (was +40%).",
      "Rage Juice lasts 5 seconds after a hit (was 3) and hits about twice as hard.",
    ],
  },
  {
    id: 6, date: "21 NOV", title: "Immortal Meat Pact",
    lines: [
      "Immortal Meat Pact no longer recharges. Each level is one save for the run, and levelling it up gives a fresh one.",
      "When it saves you it blasts every foe near you and wipes their shots, then 5 seconds of +900% damage and triple fire rate.",
    ],
  },
  {
    id: 5, date: "20 NOV", title: "Element shots and gore",
    lines: [
      "Your shots trail their element: plasma smoke, cryo frost, nanite lightning, a gravity ring, radiation drip or a brass streak.",
      "Hits burst in their element's colours.",
      "Kills leave dark splatter on the deck for a while and throw chunks. Reduce effects turns both off.",
      "Endless has no hunt. Instead, from 12:00 each hit costs an extra heart, and more the deeper you go.",
      "The plasma rifle's glow is brighter, and the archive shows each gun in full detail.",
      "Hearts are solid vials: a hit shatters one, a heal pops it back in. The bar is as long as your hearts, with no 5/5.",
    ],
  },
  {
    id: 4, date: "20 NOV", title: "Hearts and the HUD",
    lines: [
      "Full hearts show red again, and slosh when you move or get hit.",
      "What's new is a tag on the lab wall now, stamped NEW after an update. It no longer pops up, and it scrolls.",
      "Tidier HUD: no blank labels under elements you don't carry, and banked pods sit on their own tag.",
      "The plasma rifle is drawn bigger in the fight.",
    ],
  },
  {
    id: 3, date: "20 NOV", title: "Daily rules and 11 new items",
    lines: [
      "Most days now have a rule for everyone's run: SWARM, LONG CHAIN or NO REROLLS. Every 7th day is quiet. The dossier says which before you dive.",
      "The board and your autopsy name the day's rule.",
      "11 new items, from Thick Hide and Sentry Spawn to the mythic Colossus Gland. Some wear placeholder icons until their art is drawn.",
      "Item tuning: weak items are stronger, Bloodrush builds rupture, Immortal Meat Pact recharges after it saves you.",
      "Pods and the reel at a floor's end are now one visit to the dispenser, with a ROLL 2 OF 4 counter.",
      "Cards show real damage and your stats before and after. Endless now ends: at 25:00 the hunt begins.",
    ],
  },
  {
    id: 2, date: "19 NOV", title: "Fixes and a new HUD",
    lines: [
      "Fixed: the game froze at the end of a floor when two or more pods were banked.",
      "New corner HUD: heart vials and an XP tube that slosh, element gauges that light up as you collect them.",
      "Pick the name the board shows when you sign the intake form.",
      "Picking up a pod now chimes and buzzes.",
      "The board was wiped: we are still balancing.",
    ],
  },
]);

export function notesToShow(notes, seenId, { returning = true } = {}) {
  if (!returning || !notes.length) return [];
  const seen = Number.isFinite(seenId) ? seenId : 0;
  return notes.filter((n) => n.id > seen);
}

export function seenOnBoot(notes, seenId, { newPlayer = false } = {}) {
  if (!newPlayer || !notes.length || Number.isFinite(seenId)) return null;
  return notes[0].id;
}
