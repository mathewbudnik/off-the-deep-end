// Test helper: ends a floor/event/clear cue at once, so a test can step the fight from a fresh startTier or createWorld.
export function skipCue(world) {
  if (world.state === "cue") { world.cue = null; world.state = "fight"; }
  return world;
}
