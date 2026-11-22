// One dispenser visit per floor end (playtest 2026-11-19: too many choice screens between floors). The pods banked during a floor and
// the reel after it open as rolls of one visit: the machine stays up between them and a plate counts them, "ROLL 2 OF 4".
// Borrowed from Brotato, whose level-ups queue during a wave and open together in one shop. Provisional, for the next phone playtest.
// UI only: the game state machine (game.js floorEnd, takePick, takeReel) is unchanged, so the sim fingerprint is too.

// The rolls still to open in this floor-end visit, counting the open one, and whether the visit ends in a reel. A pod opened mid-fight
// (endless) or any other screen is not part of a visit: { left: 0 }.
export function visitRolls(game) {
  const w = game.world;
  if (game.state === "reel") return { left: 1, reel: true };
  if (game.state === "pick" && game.resumeState === "floorEnd") {
    const reel = game.ending === "tierClear";
    // A banked pod whose every item is already at level 3 is skipped by world.js nextBanked, so it is no roll ("ROLL 1 OF 3" then the reel)
    const opens = (b) => !b.offers?.length || b.offers.some((id) => (w.owned?.get(id) || 0) < 3);
    return { left: 1 + (w?.banked?.filter(opens).length ?? 0) + (reel ? 1 : 0), reel };
  }
  return { left: 0, reel: false };
}

// The visit's running count. of is fixed by the first roll; at counts up. Returns the plate's numbers, or null outside a visit.
export function createVisit() {
  let of = 0, reel = false;
  return {
    step(game) {
      const v = visitRolls(game);
      if (!v.left) { of = 0; reel = false; return null; }
      if (v.left > of) { of = v.left; reel = v.reel; } // a new visit (or one roll more than the first count saw)
      return { at: of - v.left + 1, of, reel, first: v.left === of, last: v.left === 1 };
    },
  };
}
