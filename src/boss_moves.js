// How a boss picks its next move (boss movesets design §3.2; Hollow Knight's Hornet and Mantis Lords).
//   1. Range rules first: a diver within `close` gets the close move, one beyond `far` the far move, unless it was the last move.
//   2. Otherwise a shuffle bag of the layer's other moves: each comes up once per bag, and never the same move twice in a row.
// st is the boss's own state ({ last, bag }); rng is its seeded rngFor stream, so a day plays the same for everyone,
// while the range rules make the fight answer where the diver stands.
// bagClose: the close move also comes up from the bag (a boss that circles outside `close` would otherwise never use it).
export function pickMove(st, moves, dist, rng, { close = 0, far = Infinity, closeMove = null, farMove = null, bagClose = false } = {}) {
  const ok = (m) => m && moves.includes(m) && m !== st.last;
  let next = dist <= close && ok(closeMove) ? closeMove : dist >= far && ok(farMove) ? farMove : null;
  if (!next) {
    const pool = bagClose ? moves : moves.filter((m) => m !== closeMove);
    st.bag = (st.bag ?? []).filter((m) => pool.includes(m));
    if (!st.bag.length) st.bag = shuffle(pool, rng);
    let i = st.bag.findIndex((m) => m !== st.last);
    if (i < 0) i = 0;
    next = st.bag.splice(i, 1)[0];
  }
  st.last = next;
  return next;
}

function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
