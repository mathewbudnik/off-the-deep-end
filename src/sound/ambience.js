// The lab's own life under the music, the diver's breathing and the bosses' presence (docs/2026-12-06-sound-direction.md
// §1, §2, §5). Pure decisions only: tick(dt, state) says which recipes (src/sound/recipes.js) to play now; audio.js plays them.
// Breathing is rationed (rule 8): the quiet between fights, the last heart and the boss warning, never a healthy fight.

export const AMBIENT_GAPS = { menu: [8, 16], run: [8, 16], preBoss: [3, 6] }; // seconds between lab sounds
const WEIGHTS = { "amb.hum": 2, "amb.servo": 2, "amb.vent": 2, "amb.drip": 2, "amb.clank": 1, "amb.door": 1, "amb.arc": 1 }; // a working lab, not a hull (Mathew 2026-12-07)
export const CALM_BREATH = 4.5, STRAINED_BREATH = 1.7, WARNING_BREATHS = 2, PRESENCE_SECONDS = 2;
const RUN_STATES = new Set(["fight", "pick", "reel", "door", "reward"]);

export function nextAmbient(mode, rng = Math.random) {
  const [lo, hi] = AMBIENT_GAPS[mode] ?? AMBIENT_GAPS.run;
  const weights = { ...WEIGHTS, ...(mode === "preBoss" ? { "amb.hum": WEIGHTS["amb.hum"] * 3 } : {}) };
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let pick = rng() * total, recipe = "amb.drip";
  for (const [name, w] of Object.entries(weights)) { if ((pick -= w) < 0) { recipe = name; break; } }
  return { delay: lo + (hi - lo) * rng(), recipe };
}

export function breathDue({ quiet = false, lastHeart = false, warning = false, sinceLast = 0, warningBreaths = 0 } = {}) {
  if (lastHeart) return sinceLast >= STRAINED_BREATH ? "breath.strained" : null;
  if (warning) return warningBreaths < WARNING_BREATHS && sinceLast >= 0.8 ? "breath.strained" : null;
  if (quiet) return sinceLast >= CALM_BREATH ? "breath.calm" : null;
  return null;
}

// What the ambience should be doing for this screen: menus are sparse, a run is the lab around you, dying is silence.
export function ambienceState(gameState, world) {
  if (gameState === "dying" || !gameState) return { mode: null };
  if (!RUN_STATES.has(gameState) || !world) return { mode: "menu" };
  const fighting = gameState === "fight" && world.state === "fight", hp = world.player?.hp ?? 0;
  return {
    mode: "run",
    quiet: gameState !== "fight" || (world.state === "cue" && world.cue?.kind === "clear"),
    lastHeart: fighting && hp > 0 && hp <= 1,
    warning: fighting && !world.bossSpawned && !!world.plan?.spawns?.some((s) => s.type === "boss"),
    boss: fighting && !!world.enemies?.some((e) => e.type === "boss" && e.hp > 0),
  };
}

export function createAmbience(rng = Math.random) {
  let ambLeft = null, sinceBreath = 0, warningBreaths = 0, presenceLeft = 0;
  return {
    tick(dt, s = {}) {
      const out = [];
      if (!s.mode) { ambLeft = null; return out; }
      const mode = s.warning ? "preBoss" : s.mode;
      ambLeft ??= nextAmbient(mode, rng).delay; // the first lab sound waits its turn
      ambLeft -= dt;
      if (ambLeft <= 0) { const next = nextAmbient(mode, rng); out.push(next.recipe); ambLeft = next.delay; }
      sinceBreath += dt;
      if (!s.warning) warningBreaths = 0;
      const breath = breathDue({ ...s, sinceLast: sinceBreath, warningBreaths });
      if (breath) { out.push(breath); sinceBreath = 0; if (s.warning) warningBreaths++; }
      if (s.boss) {
        presenceLeft -= dt;
        if (presenceLeft <= 0) { out.push("boss.presence"); presenceLeft = PRESENCE_SECONDS; }
      } else presenceLeft = 0;
      return out;
    },
  };
}

// New enemies since the last call get a voice: at most one per type and two in all, never the boss (it has its entrance).
export function spawnVoices(prevIds, enemies = []) {
  const ids = new Set(), play = [];
  for (const e of enemies) {
    ids.add(e.id);
    if (prevIds?.has(e.id) || e.type === "boss" || play.length >= 2) continue;
    const name = `spawn.${e.type}`;
    if (!play.includes(name)) play.push(name);
  }
  return { ids, play };
}

// Enemies attacking since the last call: a new shot in the water is a spit, an enemy starting its wind-up is a lunge.
// One of each at most; prev holds the shots and wind-ups already heard.
export function attackVoices(prev = {}, enemies = [], shots = []) {
  const heardShots = new Set(shots), winding = new Set(), play = [];
  if (shots.some((s) => !prev.shots?.has(s))) play.push("enemy.spit");
  for (const e of enemies) if (e.mode === "windup") winding.add(e.id);
  if ([...winding].some((id) => !prev.winding?.has(id))) play.push("enemy.lunge");
  return { state: { shots: heardShots, winding }, play };
}
