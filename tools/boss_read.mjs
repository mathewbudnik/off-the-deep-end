// Does every boss read the diver? (Mathew 2026-11-19: "even if the player is moving in a straight line, the boss could hit the player
// if they're not dodging"). Four divers fight each boss alone for `secs` s on a layer, the boss kept alive and the diver topped up:
//   still    stands where it spawned
//   straight swims one heading and bounces off the walls
//   circle   orbits the boss, the kiting that used to outrun every lock
//   juke     the reading bot (harness.js autopilot with tells, a gamer's 0.3 s reaction): answers each tell after it locks
// Prints hearts lost per minute. The first three should all be hit; the juke diver should lose far fewer.
//   node tools/boss_read.mjs [secs=60] [layers=0,2]
import { createWorld, startTier, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { bossForDay } from "../src/bosses.js";
import { rngFor } from "../src/rng.js";
import { FINAL_TIER } from "../src/waves.js";
import { autopilot, SKILL } from "../src/harness.js";

const [secs = 60, layersArg = "0,2"] = process.argv.slice(2);
const layers = layersArg.split(",").map(Number), DT = 1 / 20;

const days = {};
for (let i = 0; i < 7; i++) { const key = new Date(Date.UTC(2026, 10, 2) + i * 864e5).toISOString().slice(0, 10); days[bossForDay(key)] ??= key; }

const policies = {
  still: () => ({ mx: 0, my: 0, dash: false }),
  straight: (w, s) => {
    const p = w.player;
    s.h ??= [Math.cos(0.4), Math.sin(0.4)];
    if ((p.x < 30 && s.h[0] < 0) || (p.x > 420 && s.h[0] > 0)) s.h[0] *= -1;
    if ((p.y < 30 && s.h[1] < 0) || (p.y > 770 && s.h[1] > 0)) s.h[1] *= -1;
    return { mx: s.h[0], my: s.h[1], dash: false };
  },
  circle: (w) => {
    const b = w.enemies.find((e) => e.type === "boss"), p = w.player;
    if (!b) return { mx: 0, my: 0, dash: false };
    const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1, out = d < 150 ? 0.5 : d > 190 ? -0.5 : 0;
    const mx = out * dx / d - dy / d, my = out * dy / d + dx / d, m = Math.hypot(mx, my);
    return { mx: mx / m, my: my / m, dash: false };
  },
  juke: (w) => autopilot(w, null, { tells: true, react: SKILL.gamer }),
};

export function probe(strain, layer, policy, seconds = Number(secs)) {
  const day = buildDay(days[strain], { rule: null }); // the boss alone: no daily rule (rules.js) on the probe
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  startTier(w, FINAL_TIER);
  w.bonusMaxHp = 1e9;
  const s = {};
  let lost = 0, t = 0;
  while (t < seconds) {
    if (w.state === "cue") { w.cue = null; w.state = "fight"; } // floor cards and the entrance are not fight time
    w.enemies = w.enemies.filter((e) => e.type === "boss");
    const b = w.enemies[0];
    if (b?.boss) { b.boss.phaseIndex = layer; b.hp = b.maxHp; }
    w.player.hp = w.player.maxHp;
    const before = w.player.hp;
    update(w, DT, policies[policy](w, s));
    if (b) t += DT; // fight time only
    if (w.player.hp < before) lost += before - w.player.hp;
    if (w.state !== "fight" && w.state !== "cue") break;
  }
  return (lost * 60) / seconds;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const layer of layers) {
    console.log(`layer ${layer + 1}: hearts lost per minute (still / straight / circle / juke)`);
    for (const strain of Object.keys(days).sort()) console.log(`  ${strain.padEnd(13)} ` + Object.keys(policies).map((pol) => probe(strain, layer, pol).toFixed(1).padStart(5)).join(" "));
  }
}
