// World: the deterministic run simulation shared by the browser and the headless balance harness.
// Uses only the rng passed to createWorld (never Math.random or Date). Fixed-step friendly.
//
// update(world, dt, input) with input {mx, my, dash}, mx/my in [-1,1]. state: "fight" | "cue" | "tierClear" |
// "pick" | "dead" | "finalClear" | "bossClear"; update does nothing unless state is "fight" (or "cue", which only counts its own timer down), so every clock freezes during a pick.
// "cue" is a presentation pause, world.cue = { kind: "floor" | "event" | "clear", left, total }: the floor card (FLOOR_CARD_SECONDS, from startTier), the 0.5 s event card (as an event starts)
// and the floor-clear breather (CLEAR_SECONDS; at TIER_SECONDS enemies are removed into world.events.cleared [{x,y,type}], then tierClear). A cue starts only from "fight", picks open only in "fight", and dead wins over a cue.
// "pick" is a pod pause: world.pendingPick = { source, offers }; the caller resolves it with takePick and sets state back to "fight".
// Arena is 450x800 logical units (portrait). Enemy count is capped (world.cap, from the tier plan).
// world.owned is the caller's Map (takePick and pod buys mutate it; stats are rebuilt every frame).
//
// Events (challenges.js): world.challenges[tier - 1] is the tier's seeded Spec[]; update starts the next one (world.eventNext) at its time, postponed until
// EVENT_GAP s after the active one ended and dropped if it no longer fits before the surge, and ticks it. A won "pick" reward sets world.eventPickDue;
// like a pod it opens the pick (source "event") after the frame's tier-end check. A vent event slows and pushes the player in movePlayer.
// world.challenge, the hunt's marked enemy and world.vip (keepAway drone, null | {x,y,r,wp}) are cleared by clearField; dashCount and lastHurtT are its signals.
//
// Pods (pods.js): world.podSpecs are the tier's seeded pods (world.pods[tier - 1] for tiers 1-5, [endlessPod] in endless); update lands the next one (world.podNext) at its time
// as world.pod (the single live slot, null | pod) and ticks it. A landed pod with the player inside is removed and opens a pick. clearField removes it.
//
// Endless (startEndless after the tier-6 boss): no reel, no reset. Tiers roll every TIER_SECONDS keeping enemies, a boss tier every ENDLESS_BOSS_EVERY;
// endlessPressure(endlessT) scales spawn hp/damage and the cap. A boss tier holds until its boss dies (bossClear); resumeEndless continues after the pick.
//
// Events: this file only PUSHES to world.events.damage (and world.events.challenge, the latest challenge change). The renderer/game drains it each frame
// (e.g. numberPool.spawn per event, then length = 0). With no drain (Node tests) update trims it
// to the last EVENT_CAP entries.
//
// Hit feedback: a direct shot hit (resolveHit, source "hit") sets e.stunT = FLINCH_SECONDS and pushes the enemy KNOCKBACK units along the shot; bosses get half the stun and no push.
// A stunned enemy neither moves nor lunges (the lunge timer pauses) but still hurts on touch. Kills push world.events.kills {x,y,type,elite}, dashes world.events.dash {x,y,dx,dy}.
//
// Helpers (orbit the player) and clones (stand where dashed) shoot the nearest enemy at half fire
// rate as instant "augment" hits via applyDamage, so they never trigger onHit hooks.
// facing is the unit vector to the nearest living enemy (kept when none is alive); darts fly straight along it at fire time, no homing. moveFacing is the last swim direction (dash, camera).
// shotN counts valid player shots across tiers; lastShotT is their latest world.t (-Infinity before firing).
// world.bonusMaxHp (default 0) is added to stats.maxHp each frame: a test/harness hook for god builds.
import { applyRule, ruleOf, ruleStats } from "./rules.js";
import { ELEMENTS } from "./elements.js";
import { rngFor } from "./rng.js";
import { buildStats, getAugment, dashCharges, factorFor, BRACE, DASH_CD_FLOOR, activeCtx } from "./augments.js";
import { onDash, onDashThrough, onDashTrailStep, onRecallArrival, onDashEnd, RUSH_REACH, dashesThrough, resolveHit, applyDamage, tickEffects, tickPassives, steadyShot, mythicFx, fireLance, tickBeam, onHurt } from "./combat.js";
import { BASE_SHOT, WEAPONS, composeShotSpec, splitShotSpec, rangeMult } from "./shots.js";
import { PROP_DEFS, propSchedule } from "./props.js";
import { SIGHT_PAD, buildNav, clearLine, firstHit, inWall, moveClamped, pushOut, steer, wallLayout } from "./walls.js";
import { podOffers, rewardOffers } from "./offers.js";
import { endlessPod, endlessPodDue, landPod, podSchedule, tickPod } from "./pods.js";
import { GRATE, gratesRng, tickGrates } from "./grates.js";
import { DOORS } from "./doors.js";
import { createScore, scoreBossDown, scoreFloorEnd, scoreFloorStart, scoreHurt, tickChain } from "./score.js";
import { CHALLENGE_DEFS, EVENT_END_LIMIT, EVENT_GAP, EVENT_MAX, applyHeal, challengeSchedule, endTierChallenge, endlessChallenges, startChallenge, tickChallenge } from "./challenges.js";
import { cancelTentacles, tickTentacles } from "./tentacles.js";
import { cancelWarden, tickWarden } from "./warden.js";
import { cancelLens, tickLens } from "./lens.js";
import { cancelEndlessBosses, tickEndlessBosses } from "./endless_boss_attacks.js";
import { bossForDay, createBoss, mutationForDay, tickBoss } from "./bosses.js";
import { SPECIMEN_HP, specimenLayer, specimenOrdinals } from "./specimens.js";
import { ENDLESS_HARD_AFTER, ENDLESS_GRACE_SECONDS, FINAL_GRACE_SECONDS, ENEMY_TYPES, FINAL_TIER, OPENING_PACK, SPECIALS, HEAVIES, endlessPressure, finalEscalation, isBossTier, TIER_SECONDS, bossWave, pickType, tierPlan } from "./waves.js";
import * as M from "./dmath.js";

export const ARENA = { w: 450, h: 800 };
export const VIEW = { w: 225, h: 400 }; // nominal phone view in world units (was 180x320; playtesters 2026-11-03: too zoomed in to read)
export const VIEW_MAX = { w: 800, h: 500 }; // the most the camera ever shows (render/camera.js re-exports it); wide so a landscape PC window still shows ~400 units of height (2026-11-03: "way too zoomed in" on PC)
export const LOOK_AHEAD = 0.06; // camera lead, as a fraction of VIEW.w (small: a big lead glides back when you stop, which reads as sliding)
// Half-size of the box spawns stay outside: the widest phone view plus the camera lead, so spawns land off-screen on real phones (the sim stays camera-agnostic).
const SPAWN_MARGIN = 0.2 * VIEW.w; // spawn distance beyond the view; fixed, so camera tuning never changes difficulty
export const SPAWN_HALF = { w: VIEW.w / 2 + SPAWN_MARGIN, h: VIEW_MAX.h / 2 + SPAWN_MARGIN };
const EVENT_CAP = 300, EVENT_CAP_SMALL = 64, KILL_LOG_CAP = 64;
const PLAYER_HURT = 9, PLAYER_PUSH = 8, ENEMY_SHOT_SPEED = 180;
const SHOT_MARGIN = 32, MAX_COLLISIONS_PER_STEP = 32, MAX_PLAYER_SHOTS = 512;
const DASH_TIME = 0.18, DASH_SPEED = 3.2;
// A dash is invulnerable for DASH_IFRAMES. A build with a dash-through item (combat.js dashesThrough) gets DASH_THROUGH_IFRAMES, so it can
// ram a crowd and swim clear (Mathew 2026-11-05: the items asked for it, the short window punished it). Keep it under the dash cooldown
// (augments.js DASH_CD_FLOOR), or chained dashes never end and endless has no floor.
export const DASH_IFRAMES = 0.3, DASH_THROUGH_IFRAMES = 0.5;
export const BITE_SPEED = 5, BITE_REST = 0.15; // swarmer snap bite (Gemini 2026-11-03): x walking speed for its 0.16 s strike; rest before the next windup (was 0.65, then 0.25; see SLASH_REACH)
export const SLASH_REACH = 6, SLASH_SPEED = 3; // runner slash (Gemini 2026-11-04): starts and lands this far past touch, so the claws hit where they flash, and lunges at SLASH_SPEED x walking speed for its 0.16 s strike. With BITE_REST 0.15 these hold the synergy bound after the slash merge (32% without, 28% with)
export const MELEE_WINDUP = 0.20; // swarmer bite tell, in seconds (the draw reads it for the windup ring)
export const FLOOR_CARD_SECONDS = 2.0, EVENT_CARD_SECONDS = 0.5, CLEAR_SECONDS = 1.5; // cue lengths (not fight time)
export const KILL_SECONDS = 2.5, KILL_STAMP_AT = 0.7; // the boss-kill beat before the final choice (boss-to-ending design §3 beat 4); cue time, not fight time
export const BREAK_SECONDS = 0.8; // a layer break's beat (design §3 beat 3): cue time; the break's grunts arrive as it ends
export const ENTRANCE_SECONDS = 1.5, FIRST_MEET_HOLD = 0.5, SHOCK_RADIUS = 120; // the boss's entrance (design §3 beat 2): a cue as it spawns (FIRST_MEET_HOLD longer on day.firstMeet), and grunts this close are pushed out to this distance
export const HURT_IFRAMES = 1.0, HURT_PUSH = 14;
const BUBBLE_COLOUR = "#9FE8FF", BRACE_COLOUR = "#C9D3DE";
// A stand-still item's brace (augments.js BRACE): still long enough, and the last block was BRACE.cd s ago or more.
export const braced = (world) => BRACE.ids.some((id) => world.owned.has(id)) && (world.stillT ?? 0) >= BRACE.still && world.t >= (world.braceReadyT ?? 0);
export const FRENZY_COLOUR = "#FF3D6E"; // Fight For Your Life (Immortal Meat Pact): warm red, the Blood Opera family
// Damage tiers (design 2026-11-01 §12.1): heavy hits only for heavy tells. Grunt touches and enemy shots cost 1.
// A boss's own hits (its moves and its shots, not its adds or its body) cost this many more hearts on layers 1, 2, 3
// (Mathew 2026-11-15: a casual player should not beat the boss; one mistake late in the fight should hurt). Provisional.
export const BOSS_HIT_EXTRA = Object.freeze([0, 1, 1]);
export const bossHitExtra = (world) => { const b = world.enemies.find((e) => e.type === "boss" && e.hp > 0 && e.boss); return b ? BOSS_HIT_EXTRA[Math.min(2, b.boss.phaseIndex ?? 0)] : 0; };
export const BOSS_TOUCH_HEARTS = 2, ELITE_TOUCH_HEARTS = 2, LUNGE_HEARTS = 2, BEAM_HEARTS = 2;
// Beefcake Gland's bubble (design 2026-11-01 §12.4): absorbs one hit of any size, regrows this many seconds after it pops (by level).
// 7 / 5.5 / 4.5 (was 7 / 5 / 3.5; 2026-11-22 board audit, docs/2026-11-22-endless-outlier-audit.md): in all four depth-56+ runs a
// 3.5 s full-hit block was worth 11 depths, and deep hits only cost extra hearts when nothing blocks them. L1 is unchanged.
export const SHIELD_REGROW = [7, 5.5, 4.5], SHIELD_ID = "beefcake-gland";
// Healer Drone's rotation (augments.js): shield (world.droneShield blocks one hit), rally (fire rate), heart (+1), fury (damage).
export const DRONE_ID = "healer-drone", DRONE_BOONS = ["shield", "rally", "heart", "fury"];
const DRONE_STAT = { rally: "fireRatePct", fury: "damagePct" };
// The Healer Drone's live boosts as { stat: amount }, or null (world.droneBoosts: { stat: { v, until } }, each stat on its own clock).
export function droneBoostNow(world) {
  const out = {};
  for (const [k, b] of Object.entries(world.droneBoosts ?? {})) if (world.t < b.until) out[k] = b.v;
  return Object.keys(out).length ? out : null;
}
export const bubbleUp = (world) => (world.owned.get(SHIELD_ID) || 0) > 0 && !(world.bubbleT > 0);
export const BOSS_ENRAGE_MAX = 4; // a stalled boss speeds up by finalEscalation, at most 4x
// At full enrage the boss shrugs off slows and flinches and chases at least this x the diver's speed, so no build kites it forever
// (2026-11-05: Frostbite slows, dart flinches and heals let a kiting bot hold a stalled endless boss floor past 1800 s).
export const ENRAGE_OUTRUN = 1.5;
// Deep endless hits harder (Mathew 2026-11-20 removed the hunt: "find a better way to balance the end game"). Endless enemy damage already
// doubled every 45 s, but a grunt's touch always cost 1 heart, so the doubling never reached the hearts. From DEEP_HITS.from s of endless
// every hit that lands costs 1 more heart, and 1 more each DEEP_HITS.every s after: 2 at 8:00, 3 at 11:00, 4 at 14:00. Blocks, bubbles,
// dodges and i-frames still stop the whole hit, so it's a steady climb you can play around, with no timer or cliff. After the Binding of
// Isaac's later floors (full-heart hits) and Risk of Rain 2's difficulty clock. Provisional: with it every god-build day ends by about
// 1300 s of endless (the gate is 1800); without it day 6 ran to 2345 s. 8:00 / 4:00 (was 12:00 / 6:00; 2026-11-22 board audit,
// docs/2026-11-22-endless-outlier-audit.md): the top board runs kited unkillable grunts from about depth 44 to 61, and the bot's normal
// endless runs mostly end before 8:00, so the earlier clock only reaches the outliers.
export const DEEP_HITS = Object.freeze({ from: 480, every: 180 }); // every 3:00 (was 4:00, Mathew 2026-11-22: depth 30+ should be extremely hard)
export const deepHitExtra = (world) => (world.endless ? Math.max(0, Math.floor((world.endlessT - DEEP_HITS.from) / DEEP_HITS.every) + 1) : 0);
export const FLINCH_SECONDS = 0.08, KNOCKBACK = 10;
const HELPER_ORBIT = 40, FLEE_MARGIN = 12;

const dist = (a, b) => M.hypot(a.x - b.x, a.y - b.y);
const alive = (e) => !e.dead && e.hp > 0;

// Distance from point e to the segment (x1,y1)-(x2,y2).
function segDist(e, x1, y1, x2, y2) {
  const vx = x2 - x1, vy = y2 - y1, l2 = vx * vx + vy * vy;
  const k = l2 > 0 ? Math.max(0, Math.min(1, ((e.x - x1) * vx + (e.y - y1) * vy) / l2)) : 0;
  return M.hypot(e.x - (x1 + k * vx), e.y - (y1 + k * vy));
}

// With walls up (fight plan stage 4) only a mutant in sight counts: a dart can reach it. None in sight: no target, and the shooter holds fire.
function nearestEnemy(world, from) {
  let best = null, bd = Infinity;
  const walls = world.walls;
  for (const e of world.enemies) {
    if (!alive(e)) continue;
    const d = dist(e, from);
    if (walls.length && d < bd && !clearLine(walls, from, e, SIGHT_PAD)) continue;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

// What buildStats reads off the run right now (also the dispenser's before → after preview, ui/readable.js).
export function statsCtx(world) {
  const { player } = world;
  return { kills: world.kills, tiersSurvived: world.tiersSurvived, hpFrac: player.hp / player.maxHp, hearts: player.hp, maxHearts: player.maxHp, frenzy: world.frenzyT > 0,
    hurtAgo: world.t - world.lastHurtT, heartsLost: world.heartsLost, droneBoost: droneBoostNow(world), plant: world.plant ?? 0 };
}

// A card's before → after at the run's current state: the stats now, and with `id` at level `to` (before the contaminated-heart and bonus-heart adjustments).
// active: read a conditional item as if its condition held (activeCtx), so a card shows what it does when it is on (readable numbers).
export function statsWith(world, id, to, { active = false } = {}) {
  const owned = new Map(world.owned); owned.set(id, to);
  const ctx = { ...statsCtx(world), ...(active ? activeCtx(getAugment(id), world.player.maxHp) : {}) };
  const rule = ruleOf(world.day);
  return { before: ruleStats(buildStats(world.owned, world.player.level, ctx), rule, DASH_CD_FLOOR), after: ruleStats(buildStats(owned, world.player.level, ctx), rule, DASH_CD_FLOOR) };
}

export function refreshStats(world) {
  const { player } = world;
  world.stats = ruleStats(buildStats(world.owned, player.level, statsCtx(world)), ruleOf(world.day), DASH_CD_FLOOR);
  world.stats.maxHp = Math.max(1, world.stats.maxHp - (world.taintHp ?? 0) + (ruleOf(world.day)?.maxHp ?? 0)) + world.bonusMaxHp; // THIN AIR's heart (rules.js) // a contaminated dose's heart (doses.js), never below 1
  player.maxHp = world.stats.maxHp;
  player.hp = Math.min(player.hp, player.maxHp);
  const shotKey = (world.weapon ?? "dart") + "#" + [...world.owned].map(([id, level]) => `${id}:${level}`).sort().join("|");
  if (world.shotKey !== shotKey) {
    world.shotKey = shotKey;
    world.shotSpec = composeShotSpec(world.owned, WEAPONS[world.weapon] ?? BASE_SHOT);
    world.pelletSpec = world.shotSpec.count > 1 || world.shotSpec.procEvery > 1 ? Object.freeze({ ...world.shotSpec, proc: Object.freeze({ ...world.shotSpec.proc, coefficient: 0 }) }) : world.shotSpec; // extra pellets never proc
  }
}

// The one place a pick lands (opening draft, reel, pod, event, reward): validates the offer and level cap, raises owned, logs it.
// A null id logs a skip. An id that was not offered or is already level 3 returns false, picks nothing and logs a skip, so every visit has exactly one pickLog entry.
// gain: levels added (a card from a higher-rarity reel gains more, offers.js offerGain); levels cap at 3.
export function takePick(world, source, offers, id, gain = 1) {
  if (id != null) {
    if (!offers.includes(id) || (world.owned.get(id) || 0) >= 3) {
      world.pickLog.push({ source, offers: [...offers], pick: null });
      return false;
    }
    world.owned.set(id, Math.min(3, (world.owned.get(id) || 0) + gain));
    world.picks.push(id);
  }
  world.pickLog.push({ source, offers: [...offers], pick: id ?? null });
  refreshStats(world);
  return true;
}

export function createWorld(day, owned, rng) {
  const world = {
    day, rng, spawnRng: rngFor(day.seedKey, "spawns"), grateRng: gratesRng(day.seedKey), grate: null, grateNext: 0, holes: [], owned, weapon: day.weapon ?? "dart", props: [], propsOn: !!day.props, t: 0, runTime: 0, tier: 1, tierT: 0, endless: false, endlessT: 0, bossesBeaten: 0, layersBroken: 0, state: "fight",
    cue: null, bossFall: null, breakFx: null, breakAdds: 0, tiersSurvived: 0, picks: [], pickLog: [], kills: 0, clearTime: null, bonusMaxHp: 0, taintHp: 0, dashLockTier: null, doses: [], score: createScore(),
    player: { x: ARENA.w / 2, y: ARENA.h / 2, hp: 1, maxHp: 1, xp: 0, level: 1, moving: false, backpedaling: false, hurtT: Infinity },
    enemies: [], killLog: [], shots: [], enemyShots: [], effects: [], helpers: [], fuses: [], heavyAcc: 0, walls: [], nav: null,
    events: { firstReaction: null, seen: new Set(), damage: [], challenge: null, kills: [], dash: [], layerBreak: [], heal: [], hurt: [], cleared: [], hint: [], blasts: [], props: [], status: [], words: [], pod: [], grate: [], mythic: [] },
    vip: null, eventNext: 0, eventPickDue: null, dashCount: 0, eventsWon: 0, heartsLost: 0, lastHurtT: -Infinity, lastKillHealT: -Infinity, frenzyT: 0, frenzyRegen: 0, pactUsed: 0, droneT: 0, droneStep: 0, broodKills: 0, droneShield: false, droneBoosts: {}, droneLastBoon: null, challenge: null, challenges: challengeSchedule(day.seedKey),
    pods: podSchedule(day.seedKey), podSpecs: [], podNext: 0, pod: null, pendingPick: null, banked: [],
    nextId: 1, spawnAcc: 0, lungerAcc: 0, specialAcc: 0, fireT: 0, burstN: 0, shotN: 0, lastShotT: -Infinity, dashT: 0, dashLeft: 0, iframes: 0, prevDash: false, facing: [0, -1], moveFacing: [0, -1], bossSpawned: false,
  };
  refreshStats(world);
  world.player.hp = world.player.maxHp;
  startTier(world, 1);
  return world;
}

function clearField(world) {
  world.enemies = []; world.shots = []; world.enemyShots = []; world.effects = []; world.helpers = [];
  world.spawnAcc = 0; world.lungerAcc = 0; world.specialAcc = 0; world.heavyAcc = 0; world.fuses = [];
  world.challenge = null; world.vip = null; world.pod = null; world.eventPickDue = null; world.grate = null; world.breaches = [];
}

// door: the section door taken into this floor (doors.js), or null.
export function startTier(world, tier, door = null) {
  world.tier = tier;
  world.door = door;
  scoreFloorStart(world);
  world.tierStartT = world.t;
  world.tierT = 0;
  world.endless = false;
  world.bossSpawned = false;
  world.podNext = 0;
  world.eventNext = 0;
  world.podSpecs = ruleOf(world.day)?.noPods ? [] : world.pods[tier - 1] ?? []; // DRY (rules.js)
  world.grateNext = GRATE.first; world.holes = [];
  world.gruntN = 0; world.specimenAt = specimenOrdinals(world.day.seedKey, tier); world.specimenLayer = specimenLayer(world.day.key, tier);
  world.plan = isBossTier(tier) ? bossWave(world.day.seedKey, tier) : applyRule(tierPlan(world.day.seedKey, tier), ruleOf(world.day)); // the daily rule (rules.js) never touches a boss wave
  clearField(world);
  world.cap = world.plan.cap;
  world.spawnAcc = world.plan.burst;
  // A fresh seeded set of props each regular floor (game runs only: day.props); the boss floor is an open arena; endless keeps whatever is standing.
  setWalls(world, world.propsOn ? wallLayout(world.day.seedKey, tier, ARENA) : []); // rooms with shape (walls.js): game runs only, like the props
  world.props = world.propsOn && !isBossTier(tier) ? propSchedule(world.day.seedKey, tier, ARENA).map((q, i) => ({ ...q, id: i, hp: PROP_DEFS[q.type].hp, r: PROP_DEFS[q.type].r, hitT: -Infinity })).filter((q) => !inWall(world.walls, q.x, q.y, q.r + 6)) : [];
  Object.assign(world.player, pushOut(world.walls, world.player.x, world.player.y, PLAYER_PUSH)); // the diver starts a floor where the last one ended
  const opening = world.plan.opening; // the floor's new type opens it as a pair, taken out of the opening burst (waves.js ARRIVALS)
  if (opening) { world.spawnAcc -= opening.n; for (let i = 0; i < opening.n; i++) spawnEnemy(world, opening.type, world.plan.hpMult, world.plan.dmgMult); }
  if (tier === 1) { // Floor 1 opens on frame 0 with the swarmer pack rushing from the bulkheads, in place of the random burst
    world.spawnAcc = 0;
    for (const s of OPENING_PACK) spawnEnemy(world, s.type, world.plan.hpMult, world.plan.dmgMult, s.edge, s.along);
  }
  world.player.hp = world.player.maxHp;
  for (let i = 0; i < (DOORS[door]?.pods ?? 0); i++) { // FLOODED's pod: banked from the start, it opens at the floor's end with the others (V6)
    const offers = podOffers(world.day, world.picks, tier, "door" + i, world.owned);
    if (offers.length) world.banked.push({ source: "pod", offers });
  }
  startCue(world, "floor", FLOOR_CARD_SECONDS); // the floor card, last: the opening pack is already placed, nothing moves or spawns until it ends
}

// The floor's walls and the waypoints round them (walls.js). Also called when a bulkhead closes or lifts.
export function setWalls(world, walls) {
  world.walls = walls;
  world.nav = walls.length ? buildNav(walls, ARENA) : null;
}
// A point for something placed on the floor (a zone, a canister, a pod): the nearest spot whose circle of radius r is clear of every wall.
export const clearOfWalls = (world, q, r) => (world.walls.length ? pushOut(world.walls, q.x, q.y, r) : { x: q.x, y: q.y });

// Enters an endless tier without touching the field: enemies, shots and any landed pod stay.
function rollEndlessTier(world, tier) {
  const key = world.day.seedKey;
  world.tier = tier;
  world.tierStartT = world.t;
  world.tierT = 0;
  world.bossSpawned = false;
  world.door = null;
  world.podNext = 0;
  world.podSpecs = ruleOf(world.day)?.noPods || !endlessPodDue(tier) ? [] : [endlessPod(key, tier)];
  world.grateNext = GRATE.first;
  endTierChallenge(world); // a challenge still running when the tier rolls over fails, as on a regular floor
  world.challenges[tier - 1] = endlessChallenges(key, tier);
  world.eventNext = 0;
  world.plan = isBossTier(tier) ? bossWave(key, tier) : applyRule(tierPlan(key, tier), ruleOf(world.day));
  world.state = "fight";
}

// After finalClear (the field is already clear): no heal, the build is kept.
export function startEndless(world) {
  world.endless = true;
  world.endlessT = 0;
  rollEndlessTier(world, FINAL_TIER + 1);
  world.cap = world.plan.cap;
  world.spawnAcc = world.plan.burst;
}

// After an endless boss (bossClear) and the reward pick.
export function resumeEndless(world, hearts) {
  healPlayer(world, hearts);
  rollEndlessTier(world, world.tier + 1);
  world.cap = world.plan.cap;
  world.spawnAcc = world.plan.burst;
}

// A point just outside the SPAWN_HALF box around the player (edge 0 left, 1 right, 2 top, 3 bottom; along runs across that side), clamped to the arena plus margin.
// The box centre is the player clamped to the arena like the camera's wall clamp, so a player at a wall still spawns beyond what the camera shows.
// If clamping pulls the point into the box it is mirrored to the opposite side.
export function spawnPoint(world, edge, along, margin) {
  const lim = (v, half, size) => Math.min(size - half, Math.max(half, v));
  const cx = lim(world.player.x, SPAWN_HALF.w, ARENA.w), cy = lim(world.player.y, SPAWN_HALF.h, ARENA.h);
  const hw = SPAWN_HALF.w + margin, hh = SPAWN_HALF.h + margin;
  const clamp = (v, max) => Math.min(max + margin, Math.max(-margin, v));
  const horiz = edge < 2;
  let x = horiz ? cx + (edge === 0 ? -hw : hw) : cx - hw + along * 2 * hw;
  let y = horiz ? cy - hh + along * 2 * hh : cy + (edge === 2 ? -hh : hh);
  x = clamp(x, ARENA.w); y = clamp(y, ARENA.h);
  if (Math.abs(x - cx) <= SPAWN_HALF.w && Math.abs(y - cy) <= SPAWN_HALF.h) {
    if (horiz) x = clamp(cx + (edge === 0 ? hw : -hw), ARENA.w); else y = clamp(cy + (edge === 2 ? hh : -hh), ARENA.h);
  }
  return { x, y };
}

// balance (waves.js ledger): the boss must outlast the floor clock so a clear lasts 170-220 s. The day's boss only: endless bosses stay at
// 4.9 so the endless clock (and a god build's death before 600 s) is unchanged by daily-boss tuning.
const BOSS_HP_MULT = 7, ENDLESS_BOSS_HP_MULT = 3;
// Endless pressure doubles spawn health every 45 s, which turned bosses on floors 16 and 21 into 4-minute walls: for the first ENDLESS_BOSS_FAIR_SECONDS a boss's
// health takes only a root of it. After that a boss's health doubles every ENDLESS_BOSS_WALL_SECONDS: the wall that ends a run nothing can hurt (hits cost hearts, not pressure).
const ENDLESS_BOSS_PRESSURE_POWER = 0.33, ENDLESS_BOSS_FAIR_SECONDS = 900, ENDLESS_BOSS_WALL_SECONDS = 30;
const endlessBossHp = (t) => M.pow(endlessPressure(Math.min(t, ENDLESS_BOSS_FAIR_SECONDS)).mult, ENDLESS_BOSS_PRESSURE_POWER) * M.pow(2, Math.max(0, t - ENDLESS_BOSS_FAIR_SECONDS) / ENDLESS_BOSS_WALL_SECONDS);
// The daily boss's health by strain, to even the weekdays (harder pass 2026-11-15, tools/boss_skill.mjs: the Prism Core and the Pyroclast
// died before their later layers could punish (a 0.3 s gamer won 63% and 83%); the Dread Maw and the Hive Mother went too far the
// other way once later hits cost an extra heart (8% and 10%). Provisional; 1 when not listed.
export const STRAIN_HP = Object.freeze({ prism_core: 1.35, pyroclast: 1.35, dread_maw: 0.85, hive_mother: 0.85 });

// The strain of the next boss: the day's (bossForDay) on a daily run, the endless cycle of all seven after it.
const ENDLESS_STRAINS = ["sentinel", "hive_mother", "prism_core", "dread_maw", "pyroclast", "vector", "rime_stalker"];
export const bossStrain = (world) => (world.endless ? ENDLESS_STRAINS[world.bossesBeaten % ENDLESS_STRAINS.length] : bossForDay(world.day.key));

export const BROOD_OVER = 12; // the most hatchlings alive at once (they ignore the floor's enemy cap, so this bounds a brood nobody kills)
// Where a brood settles: the spot of BROOD_SPOTS farthest from the diver (no rng draw). The arena's corners and the middle of its short walls.
const BROOD_INSET = 50;
const BROOD_SPOTS = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0], [0.5, 1]].map(([u, v]) => ({ x: BROOD_INSET + u * (ARENA.w - 2 * BROOD_INSET), y: BROOD_INSET + v * (ARENA.h - 2 * BROOD_INSET) }));
function broodSpot(world) {
  const open = BROOD_SPOTS.filter((q) => !inWall(world.walls, q.x, q.y, 24)); // never inside a wall
  let best = open[0] ?? BROOD_SPOTS[0];
  for (const q of open) if (dist(q, world.player) > dist(best, world.player)) best = q;
  return { x: best.x, y: best.y };
}

export function spawnEnemy(world, type, hpMult, dmgMult, forceEdge, forceAlong) {
  const def = ENEMY_TYPES[type], rng = world.spawnRng;
  const edge = forceEdge ?? Math.floor(rng() * 4), along = forceAlong ?? rng();
  let { x, y } = spawnPoint(world, edge, along, def.radius + 6);
  const door = world.challenge?.shut ? world.challenge.door : null; // a shut bulkhead: mutants keep coming on the diver's side of it
  if (door && (y < door.y) !== (world.player.y < door.y)) y = world.player.y < door.y ? -(def.radius + 6) : ARENA.h + def.radius + 6;
  const hp = def.hp * hpMult;
  const e = { id: world.nextId++, type, x, y, hp, maxHp: hp, radius: def.radius, xp: def.xp, status: {}, dmg: def.damage * dmgMult, dmgMult, speedMult: world.endless ? endlessPressure(world.endlessT).speedMult : DOORS[world.door]?.speed ?? 1, fireT: def.fireEvery || 0 };
  if (type === "boss") { // 3 layers of today's strain, each hpMult x its share; hp/maxHp mirror the current layer (see applyDamage)
    e.boss = createBoss(bossStrain(world), 1, hpMult * (world.endless ? ENDLESS_BOSS_HP_MULT : BOSS_HP_MULT * (STRAIN_HP[bossStrain(world)] ?? 1)));
    if (!world.endless) e.boss.mutation = mutationForDay(world.day.key); // the day's twist; endless bosses have none
    e.hp = e.boss.hp; e.maxHp = e.boss.maxHp;
  }
  if (def.lunge) Object.assign(e, { mode: "chase", modeT: 0, lx: 0, ly: 0, hitThisLunge: false });
  if (def.beam) Object.assign(e, { mode: "chase", modeT: 0, bx: 0, by: 0 });
  if (def.burst) e.burstT = def.burst.every;
  if (def.shield) { const d = M.hypot(world.player.x - x, world.player.y - y) || 1; e.fx = (world.player.x - x) / d; e.fy = (world.player.y - y) / d; } // it arrives facing the diver
  if (def.brood) { Object.assign(e, broodSpot(world), { broodT: def.brood.first }); e.ax = e.x; e.ay = e.y; } // ax, ay: where it is pinned
  if (type === "boss") world.events.hint.push("boss");
  world.enemies.push(e);
  return e;
}

function spawnWave(world, dt) {
  const plan = world.plan, mix = plan.mix;
  const press = world.endless ? endlessPressure(world.endlessT) : { mult: 1, capBonus: 0, speedMult: 1 };
  const esc = (isBossTier(world.tier) ? finalEscalation(world.tierT, world.endless ? ENDLESS_GRACE_SECONDS : FINAL_GRACE_SECONDS) : 1) * press.mult; // boss-tier time backstop
  world.cap = plan.cap + press.capBonus;
  // The stall backstop on a boss floor: the boss itself enrages and runs the diver down (the adds there are only a trickle).
  // Its own factor (e.enrage), so it stacks with the layer-break speed-up in speedMult instead of replacing it.
  if (isBossTier(world.tier)) for (const e of world.enemies) if (e.type === "boss") e.enrage = Math.min(BOSS_ENRAGE_MAX, finalEscalation(world.tierT, world.endless ? ENDLESS_GRACE_SECONDS : FINAL_GRACE_SECONDS));
  world.spawnAcc += plan.spawnRate(world.tierT) * dt;
  while (world.spawnAcc >= 1) {
    world.spawnAcc -= 1;
    if (esc > 1 && world.enemies.length + (world.vip ? 1 : 0) >= world.cap) { // backstop: escalated spawns replace the oldest non-boss
      const i = world.enemies.findIndex((e) => e.type !== "boss");
      if (i >= 0) world.enemies.splice(i, 1);
    }
    if (world.enemies.length + (world.vip ? 1 : 0) < world.cap) {
      const e = spawnEnemy(world, pickType(world.spawnRng, mix), plan.hpMult * esc, plan.dmgMult * esc);
      if (world.specimenLayer && world.specimenAt?.has(world.gruntN++)) { e.specimen = world.specimenLayer; e.hp *= SPECIMEN_HP; e.maxHp = e.hp; } // wears a boss layer (specimens.js)
    }
  }
  world.lungerAcc += plan.lungerRate(world.tierT) * dt; // after the grunts, always: fixed spawnRng order
  while (world.lungerAcc >= 1) {
    world.lungerAcc -= 1;
    if (world.enemies.length + (world.vip ? 1 : 0) < world.cap) spawnEnemy(world, "lunger", plan.hpMult * esc, plan.dmgMult * esc);
  }
  world.specialAcc += (plan.specialRate?.(world.tierT) ?? 0) * dt; // after the lungers: fixed spawnRng order
  while (world.specialAcc >= 1) {
    world.specialAcc -= 1;
    const specials = world.enemies.filter((e) => SPECIALS.some((s) => s.type === e.type)).length;
    const due = Object.fromEntries(Object.entries(plan.specialMix).filter(([type]) => world.tierT >= (plan.heldUntil?.[type] ?? 0))); // a floor's second arrival waits (waves.js LATE_AT)
    if (specials < plan.specialCap && world.enemies.length + (world.vip ? 1 : 0) < world.cap && Object.keys(due).length) spawnEnemy(world, pickType(world.spawnRng, due), plan.hpMult * esc, plan.dmgMult * esc);
  }
  world.heavyAcc += (plan.specialRate?.(world.tierT) ?? 0) * (plan.heavyShare ?? 0) * dt; // after the specials: fixed spawnRng order. A share of the special rate, so a plan with no specials has no heavies
  while (world.heavyAcc >= 1) {
    world.heavyAcc -= 1;
    const room = Object.fromEntries(Object.entries(plan.heavyMix).filter(([type]) => world.enemies.filter((e) => e.type === type).length < (plan.heavyMax?.[type] ?? 0))); // each heavy under its own cap
    if (Object.keys(room).length && world.enemies.length + (world.vip ? 1 : 0) < world.cap) spawnEnemy(world, pickType(world.spawnRng, room), plan.hpMult * esc, plan.dmgMult * esc);
  }
  tickGrates(world, dt, (type) => spawnEnemy(world, type, plan.hpMult * esc, plan.dmgMult * esc, 0, 0)); // forced edge: no spawnRng draw, the grate places it
  for (const s of plan.spawns || []) {
    if (!world.bossSpawned && world.tierT >= s.at) {
      world.bossSpawned = true;
      const boss = spawnEnemy(world, s.type, plan.hpMult * (world.endless ? endlessBossHp(world.endlessT) : 1), plan.dmgMult * press.mult);
      if (s.type === "boss") { shockwave(world, boss); startCue(world, "entrance", ENTRANCE_SECONDS + (world.day.firstMeet ? FIRST_MEET_HOLD : 0)); }
    }
  }
}

// The boss's arrival pushes every grunt within SHOCK_RADIUS of it out to that distance (straight up if one sits on it), inside the arena.
function shockwave(world, boss) {
  for (const e of world.enemies) {
    if (e === boss || !alive(e)) continue;
    const dx = e.x - boss.x, dy = e.y - boss.y, d = M.hypot(dx, dy);
    if (d >= SHOCK_RADIUS) continue;
    const ux = d > 0 ? dx / d : 0, uy = d > 0 ? dy / d : -1;
    e.x = Math.min(ARENA.w, Math.max(0, boss.x + ux * SHOCK_RADIUS)); e.y = Math.min(ARENA.h, Math.max(0, boss.y + uy * SHOCK_RADIUS));
  }
}

// Each new layerBreak event (pushed by combat) starts the break's beat (a BREAK_SECONDS cue; world.breakFx is for drawing only), heals
// LAYER_BREAK_HEAL hearts and sends in BREAK_ADDS grunts once the beat ends (the break reads first, the pressure second), so each new phase
// opens with pressure and kills to feed on (Hades' Megaera summons at each phase; design 2026-11-02 §2).
export const LAYER_BREAK_HEAL = 1, BREAK_ADDS = 4;
export function handleLayerBreaks(world) {
  for (const ev of world.events.layerBreak) {
    if (ev.handled) continue;
    ev.handled = true;
    world.breakAdds += BREAK_ADDS; // added to spawnAcc as the beat ends: spawned by the next fight tick's grunt loop, through the cap and the fixed spawnRng order
    world.breakFx = { x: ev.x, y: ev.y, layer: ev.layer, next: ev.next };
    if (world.state === "fight") startCue(world, "break", BREAK_SECONDS);
    else { world.spawnAcc += world.breakAdds; world.breakAdds = 0; } // another cue (an event card) started this frame: no beat, the grunts come at once
    healPlayer(world, LAYER_BREAK_HEAL); // breaking a layer is a win: hearts back
    cancelTentacles(world); // the break resets the boss's patterns (design §12.2)
    cancelWarden(world);
    cancelLens(world);
    cancelEndlessBosses(world);
  }
}

// Rewind Rift (Tracer's Recall): the recall replays the path swum since the rift opened, backwards, over RECALL_TIME with an ease in and
// out (never a snap), cutting foes within RIFT_REACH of the diver's line. world.recall {path (latest first), lens, total, t}.
export const RECALL_TIME = 0.55, RIFT_REACH = 36, RIFT_PATH_STEP = 6, RIFT_PATH_MAX = 200;
// Dash synergy (Mathew 2026-11-12: dash cards must add to one dash, never cancel each other; Hades' dash boons all ride the same dash):
// only a dash aimed back toward the rift (within RIFT_AIM_COS) rewinds. Any other dash is a normal dash and the rift stays open, so a
// Bloodrush chain or a held Bubble Bladder dash is never turned into a rewind. Overwatch's Recall is its own button; on one button the aim
// is the choice. Within RIFT_HOME of the rift there is no direction to read, so any dash rewinds.
export const RIFT_AIM_COS = 0.5, RIFT_HOME = 12;
export function aimsAtRift(rift, p, facing) {
  const dx = rift.x - p.x, dy = rift.y - p.y, d = M.hypot(dx, dy);
  return d < RIFT_HOME || (dx * facing[0] + dy * facing[1]) / d >= RIFT_AIM_COS;
}
function startRecall(world, rift) {
  const path = [...rift.path, { x: world.player.x, y: world.player.y }].reverse(), lens = [0];
  for (let i = 1; i < path.length; i++) lens.push(lens[i - 1] + M.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
  world.recall = { path, lens, total: lens.at(-1), t: 0, from: { x: rift.x, y: rift.y }, links: rift.links ?? 0 }; // links: Bloodrush links cut while it was open
  world.rift = null;
}
function stepRecall(world, dt) {
  const r = world.recall, p = world.player;
  r.t = Math.min(RECALL_TIME, r.t + dt);
  const u = r.t / RECALL_TIME, eased = u * u * (3 - 2 * u), at = eased * r.total;
  let i = 1;
  while (i < r.path.length - 1 && r.lens[i] < at) i++;
  const seg = r.lens[i] - r.lens[i - 1], k = seg > 0 ? (at - r.lens[i - 1]) / seg : 1;
  p.x = r.path[i - 1].x + (r.path[i].x - r.path[i - 1].x) * k;
  p.y = r.path[i - 1].y + (r.path[i].y - r.path[i - 1].y) * k;
}
function recordRift(world) {
  const rift = world.rift, p = world.player;
  if (!rift) return;
  if (world.t >= rift.until) { world.rift = null; return; }
  const last = rift.path.at(-1);
  if (rift.path.length < RIFT_PATH_MAX && M.hypot(p.x - last.x, p.y - last.y) >= RIFT_PATH_STEP) rift.path.push({ x: p.x, y: p.y });
}

function movePlayer(world, dt, input) {
  const p = world.player, { stats } = world;
  const len = M.hypot(input.mx, input.my);
  const dir = len > 0 ? [input.mx / Math.max(1, len), input.my / Math.max(1, len)] : [0, 0];
  if (len > 0) world.moveFacing = [input.mx / len, input.my / len];
  p.moving = len > 0;
  p.hurtT += dt;
  world.dashT = Math.max(0, world.dashT - dt);
  world.iframes = Math.max(0, world.iframes - dt);
  // Bubble Bladder's banked dashes: up to dashCharges - 1 beyond the main one. They refill one at a time, a full cooldown each, and only
  // once the main dash is back (Mathew 2026-11-12), so charges add a burst, never more dashes per second (or chained i-frames never end).
  const bankMax = dashCharges(world.owned) - 1;
  if ((world.dashBank ?? 0) < bankMax) { // a refill in progress pauses while the main dash is down
    if (world.dashT <= 0) { world.bankT = (world.bankT ?? stats.dashCd) - dt; if (world.bankT <= 0) { world.dashBank = (world.dashBank ?? 0) + 1; world.bankT = stats.dashCd; } }
  } else { world.dashBank = Math.min(world.dashBank ?? 0, Math.max(0, bankMax)); world.bankT = stats.dashCd; }
  if (input.dash && !world.prevDash && world.dashLockTier !== world.tier && (world.dashT <= 0 || world.dashBank > 0)) { // dashLockTier: a contaminated dose's depth without a dash
    const rushed = world.rushReady && world.t <= world.rushUntil; // Bloodrush: a refreshed dash keeps the chain going, with only its own i-frames
    world.rushReady = false;
    if (!rushed) { world.rushChain = 0; world.rushBossUsed = false; }
    world.rushing = rushed; // drawing reads it: the blade line and afterimages of a rush
    const live = world.rift && world.t < world.rift.until && world.rift.path.length > 1 ? world.rift : null;
    const rift = live && aimsAtRift(live, p, world.moveFacing || [0, -1]) ? live : null; // Rewind Rift: this dash is the recall
    if (world.dashT <= 0) world.dashT = stats.dashCd; else world.dashBank--; // the main dash first, then a banked one
    world.dashLeft = rift ? RECALL_TIME : DASH_TIME;
    world.iframes = Math.max(world.iframes, rift ? RECALL_TIME + 0.1 : rushed ? DASH_TIME : dashesThrough(world.owned) ? DASH_THROUGH_IFRAMES : DASH_IFRAMES); // a rushed rewind keeps the whole rewind's i-frames (it was 0.18 s of a 0.55 s rewind)
    if (rift) startRecall(world, rift);
    world.dashCount++;
    world.events.dash.push({ x: p.x, y: p.y, dx: world.moveFacing[0], dy: world.moveFacing[1], ...(rift ? { recall: true } : {}) });
    world.dashHits = new Set();
    world.dashLastTrailX = p.x;
    world.dashLastTrailY = p.y;
    onDash(world);
  }
  world.prevDash = !!input.dash;
  const bursting = world.dashLeft > 0;
  const [dx, dy] = bursting ? world.moveFacing : dir;
  const c = world.challenge, vent = c && c.type === "vent" && c.status === "active" && dist(p, c.vent) <= c.vent.r ? c.vent : null; // water vent: slows and pushes, never hurts
  world.slickT = Math.max(0, (world.slickT ?? 0) - dt);
  const slick = world.slickT > 0 ? 1 + (ownedWith(world, "slick")[0]?.a.slick.speed ?? 0) : 1; // Slick Mucus: a burst after each dodge
  const speed = stats.speed * (bursting ? DASH_SPEED : 1) * (vent ? CHALLENGE_DEFS.vent.slow : 1) * slick;
  const ox = p.x, oy = p.y;
  if (world.recall) stepRecall(world, dt);
  else if (bursting || len > 0) {
    p.x = Math.min(ARENA.w, Math.max(0, p.x + dx * speed * dt));
    p.y = Math.min(ARENA.h, Math.max(0, p.y + dy * speed * dt));
    if (world.walls.length) Object.assign(p, moveClamped(world.walls, ox, oy, p.x, p.y, PLAYER_PUSH)); // a wall stops a swim and a dash alike
  }
  recordRift(world);
  if (bursting) {
    if (world.dashHits) { // each foe the dash passes through, once per dash (swept: a dash covers ~22 units per bot step)
      const reach = PLAYER_HURT + (world.recall ? RIFT_REACH : 0) + (world.owned.has("bloodrush") ? RUSH_REACH : 0);
      for (const e of world.enemies) {
        if (!alive(e) || world.dashHits.has(e.id) || segDist(e, ox, oy, p.x, p.y) > reach + (e.radius || 0)) continue;
        world.dashHits.add(e.id);
        onDashThrough(world, e);
      }
    }
    // Continuous fire trail deposition along dash trajectory
    const dTrail = M.hypot(p.x - (world.dashLastTrailX ?? ox), p.y - (world.dashLastTrailY ?? oy));
    const trailSpacing = world.recall ? 14 : 24;
    if (dTrail >= trailSpacing) {
      world.dashLastTrailX = p.x;
      world.dashLastTrailY = p.y;
      onDashTrailStep(world, p.x, p.y);
    }
  }
  if (vent) {
    p.x = Math.min(ARENA.w, Math.max(0, p.x + M.cos(vent.dir) * CHALLENGE_DEFS.vent.push * dt));
    p.y = Math.min(ARENA.h, Math.max(0, p.y + M.sin(vent.dir) * CHALLENGE_DEFS.vent.push * dt));
  }
  const plainDash = world.dashLeft > 0 && !world.recall;
  world.dashLeft = Math.max(0, world.dashLeft - dt);
  if (plainDash && world.dashLeft <= 0) onDashEnd(world); // Quake Boots' slam (item pass I2)
  if (world.recall && world.recall.t >= RECALL_TIME) {
    const rx = p.x, ry = p.y;
    world.recall = null;
    world.dashLeft = 0;
    mythicFx(world, "fx/recall_arrive", rx, ry);
    onRecallArrival(world, rx, ry);
  } // after the sweep above, so the last stretch still cuts; no stray dash frame
}

function moveEnemies(world, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    const def = ENEMY_TYPES[e.type];
    if (e.busy) continue; // a boss mid-attack moves itself (warden.js)
    if (def.brood) { // before the stun check: a flinch never pauses the hatch. It never moves (separate() pins it); every brood.every s it hatches brood.n swarmers beside itself
      e.broodT -= dt;
      if (e.broodT <= 0) {
        e.broodT = def.brood.every;
        for (let i = 0; i < def.brood.n && world.enemies.filter((q) => q.hatched && alive(q)).length < BROOD_OVER; i++) { // past the floor's cap: an ignored brood only makes the floor worse
          const h = spawnEnemy(world, "swarmer", world.plan.hpMult, world.plan.dmgMult, 0, 0), a = ((e.id * 0.618 + i / def.brood.n) % 1) * Math.PI * 2; // forced edge: no spawnRng draw
          h.x = Math.min(ARENA.w, Math.max(0, e.x + M.cos(a) * (e.radius + h.radius + 4))); h.y = Math.min(ARENA.h, Math.max(0, e.y + M.sin(a) * (e.radius + h.radius + 4)));
          h.hatched = true;
        }
      }
      continue;
    }
    const enraged = e.type === "boss" && e.enrage >= BOSS_ENRAGE_MAX;
    if (e.stunT > 0) { e.stunT = Math.max(0, e.stunT - dt); if (!enraged) continue; }
    const slow = e.status.slow && !enraged ? 1 - e.status.slow.pct : 1;
    const d = dist(e, p) || 1;
    if (def.shield) { // the shield turns toward the diver at shield.turn rad/s
      const want = M.atan2(p.y - e.y, p.x - e.x), have = M.atan2(e.fy, e.fx), gap = M.atan2(M.sin(want - have), M.cos(want - have));
      const a = have + Math.sign(gap) * Math.min(Math.abs(gap), def.shield.turn * slow * dt);
      e.fx = M.cos(a); e.fy = M.sin(a);
    }
    if (def.flees) {
      const step = def.speed * slow * dt;
      e.x = Math.min(ARENA.w - FLEE_MARGIN, Math.max(FLEE_MARGIN, e.x - ((p.x - e.x) / d) * step));
      e.y = Math.min(ARENA.h - FLEE_MARGIN, Math.max(FLEE_MARGIN, e.y - ((p.y - e.y) / d) * step));
      continue;
    }
    if (def.burst) tickBurst(world, e, def, dt);
    if (def.beam && stepEel(world, e, def.beam, d, dt)) continue;
    const L = def.lunge;
    if (L && e.mode !== "chase") {
      e.modeT -= dt;
      if (e.mode === "lunge") {
        e.x = Math.min(ARENA.w, Math.max(0, e.x + e.lx * L.speed * (e.speedMult ?? 1) * slow * dt));
        e.y = Math.min(ARENA.h, Math.max(0, e.y + e.ly * L.speed * (e.speedMult ?? 1) * slow * dt));
      }
      if (e.modeT <= 0) {
        if (e.mode === "windup") Object.assign(e, { mode: "lunge", modeT: L.time, hitThisLunge: false }); // along the aim locked when the windup began
        else if (e.mode === "lunge") Object.assign(e, { mode: "recover", modeT: L.recover });
        else e.mode = "chase";
      }
      continue;
    }
    if (L && d <= L.range) { Object.assign(e, { mode: "windup", modeT: L.windup, lx: (p.x - e.x) / d, ly: (p.y - e.y) / d }); continue; } // aim locks now: sidestep the wind-up to dodge
    if (def.ranged && d <= def.range * 0.8) {
      e.fireT -= dt;
      if (e.fireT <= 0) {
        e.fireT += def.fireEvery;
        world.enemyShots.push({ x: e.x, y: e.y, vx: ((p.x - e.x) / d) * ENEMY_SHOT_SPEED, vy: ((p.y - e.y) / d) * ENEMY_SHOT_SPEED, dmg: e.dmg, colour: def.colour, life: 4 });
      }
      if (def.keep && d < def.keep) { // too close: back off while still spitting
        const step = def.speed * slow * dt;
        e.x = Math.min(ARENA.w - FLEE_MARGIN, Math.max(FLEE_MARGIN, e.x - ((p.x - e.x) / d) * step));
        e.y = Math.min(ARENA.h - FLEE_MARGIN, Math.max(FLEE_MARGIN, e.y - ((p.y - e.y) / d) * step));
      }
      continue;
    }
    // Swarmer melee telegraph & snap bite: approaching enemies halt briefly to unhinge jaws, then strike
    if (e.type === "swarmer") {
      e.biteCd = Math.max(0, (e.biteCd || 0) - dt);
      const sMargin = e.radius + 2;
      if (e.mode === "windup" || e.mode === "attack") {
        e.modeT -= dt;
        if (e.mode === "attack") {
          const biteStep = def.speed * BITE_SPEED * (e.speedMult ?? 1) * slow * dt; // the snap is a real lunge: at walking speed the telegraph only slowed swarmers down (bounds broke 2026-11-03)
          e.x = Math.min(ARENA.w - sMargin, Math.max(sMargin, e.x + (e.bx || 0) * biteStep));
          e.y = Math.min(ARENA.h - sMargin, Math.max(sMargin, e.y + (e.by || 0) * biteStep));
        }
        if (e.modeT <= 0) {
          if (e.mode === "windup") Object.assign(e, { mode: "attack", modeT: 0.16 });
          else Object.assign(e, { mode: "chase", biteCd: BITE_REST });
        }
        continue;
      }
      if (d <= e.radius + hurtR(world) + 12 && d > e.radius + hurtR(world) && e.biteCd <= 0 && !(e.stunT > 0)) {
        Object.assign(e, { mode: "windup", modeT: MELEE_WINDUP, bx: (p.x - e.x) / d, by: (p.y - e.y) / d });
        continue;
      }
    }
    // Runner melee slash tell: flashes scythe claws when striking in melee range
    if (e.type === "runner") {
      if (e.mode === "attack") {
        e.modeT -= dt;
        const slashStep = def.speed * SLASH_SPEED * (e.speedMult ?? 1) * slow * dt;
        e.x = Math.min(ARENA.w, Math.max(0, e.x + (p.x - e.x) / (d || 1) * slashStep));
        e.y = Math.min(ARENA.h, Math.max(0, e.y + (p.y - e.y) / (d || 1) * slashStep));
        if (e.modeT <= 0) e.mode = "chase";
        continue;
      } else if (d <= e.radius + hurtR(world) + SLASH_REACH && !(e.stunT > 0)) {
        e.mode = "attack";
        e.modeT = 0.16;
      }
    }
    if (e.type === "boss" && !enraged) { strafeBoss(world, e, def, d, slow, dt); continue; }
    const step = Math.max(def.speed * (e.speedMult ?? 1) * (e.enrage ?? 1) * (e.chaseMult ?? 1) * slow, enraged ? world.stats.speed * ENRAGE_OUTRUN : 0) * dt; // chaseMult: a boss pressing between attacks
    const v = world.vip, toVip = v && dist(e, v) < d; // an enemy nearer the drone than the player goes for the drone
    // Hologram decoy distraction: basic enemies are drawn toward nearby shadow clones
    const activeClone = e.type !== "boss" && world.effects?.find((fx) => fx.kind === "clone" && dist(e, fx) < Math.min(d, 160));
    const tx = activeClone ? activeClone.x : (toVip ? v.x : p.x);
    const ty = activeClone ? activeClone.y : (toVip ? v.y : p.y);
    const td = activeClone ? dist(e, activeClone) || 1 : (toVip ? dist(e, v) || 1 : d);
    e.x += ((tx - e.x) / td) * step;
    e.y += ((ty - e.y) / td) * step;
  }
}

// Between attacks a boss circles the diver instead of walking straight at it (Mathew 2026-11-08: boss movement read as simple; Enter the
// Gungeon and Hollow Knight bosses strafe and reposition). It orbits at about BOSS_STRAFE.range, closing or opening the gap within `band`,
// and every flip it hops the other way at hopMult speed for `hop` s. Flips alternate on a varied beat taken from the flip count (no rng
// draw, so every day's spawn order is unchanged). An enraged boss skips this and runs the diver down.
export const BOSS_STRAFE = Object.freeze({ range: 125, band: 45, flipMin: 1.2, flipSpan: 1.2, hop: 0.28, hopMult: 2.6 });
export function strafeBoss(world, e, def, d, slow, dt) {
  const p = world.player, K = BOSS_STRAFE;
  e.strafeT = (e.strafeT ?? 0) - dt;
  if (e.strafeT <= 0) {
    e.strafeN = (e.strafeN ?? 0) + 1;
    e.strafeDir = -(e.strafeDir ?? -1); // each flip reverses the circle
    e.strafeT = K.flipMin + ((e.strafeN * 0.618034) % 1) * K.flipSpan;
    e.hopT = K.hop;
  }
  e.hopT = Math.max(0, (e.hopT ?? 0) - dt);
  const ux = (p.x - e.x) / d, uy = (p.y - e.y) / d, inward = Math.min(1, Math.max(-1, (d - K.range) / K.band));
  let vx = -uy * e.strafeDir + ux * inward * 1.2, vy = ux * e.strafeDir + uy * inward * 1.2;
  const n = M.hypot(vx, vy) || 1;
  const speed = def.speed * (e.speedMult ?? 1) * (e.enrage ?? 1) * (e.chaseMult ?? 1) * slow * (e.hopT > 0 ? K.hopMult : 1);
  e.x = Math.min(ARENA.w - e.radius, Math.max(e.radius, e.x + (vx / n) * speed * dt));
  e.y = Math.min(ARENA.h - e.radius, Math.max(e.radius, e.y + (vy / n) * speed * dt));
}

// The lunge's hit strip: from just behind the lunger's centre to cone units ahead, and LUNGE_SIDE x its radius (plus the player's hurt radius) to each side.
export const LUNGE_SIDE = 0.7;
export function onLungePath(e, L, p) {
  const px = p.x - e.x, py = p.y - e.y, along = px * e.lx + py * e.ly, side = Math.abs(px * e.ly - py * e.lx);
  return along >= -e.radius * 0.5 && along <= L.cone + PLAYER_HURT && side <= e.radius * LUNGE_SIDE + PLAYER_HURT;
}

// True while the player stands on an eel's beam line (it starts at the eel and runs beam.length along its locked aim).
export function onBeam(e, B, p) {
  const px = p.x - e.x, py = p.y - e.y, along = px * e.bx + py * e.by, side = Math.abs(px * e.by - py * e.bx);
  return along >= 0 && along <= (e.beamLen ?? B.length) && side <= B.width / 2 + PLAYER_HURT * 0.5;
}

// Laser eel: chases until the player is within beam.range, then aims: the line follows the player until beam.lock s before it fires,
// then locks (moving off it now dodges). Then it fires and recovers.
// Holds still and does no touch damage outside "chase"; returns true while it holds still. A dash's i-frames pass through the beam.
function stepEel(world, e, B, d, dt) {
  const p = world.player;
  if (e.mode === "chase") {
    if (d > B.range) return false;
    Object.assign(e, { mode: "aim", modeT: B.windup, bx: (p.x - e.x) / (d || 1), by: (p.y - e.y) / (d || 1) });
    return true;
  }
  e.modeT -= dt;
  const cut = world.walls.length ? firstHit(world.walls, e.x, e.y, e.x + e.bx * B.length, e.y + e.by * B.length, 0) : null;
  e.beamLen = B.length * (cut ?? 1); // a wall stops the beam (onBeam, the drawing and the bot read it)
  if (e.mode === "aim" && e.modeT > B.lock) { const dd = M.hypot(p.x - e.x, p.y - e.y) || 1; e.bx = (p.x - e.x) / dd; e.by = (p.y - e.y) / dd; }
  if (e.mode === "beam" && onBeam(e, B, p)) hurtPlayer(world, BEAM_HEARTS, e);
  if (e.modeT <= 0) {
    if (e.mode === "aim") Object.assign(e, { mode: "beam", modeT: B.fire });
    else if (e.mode === "beam") Object.assign(e, { mode: "recover", modeT: B.recover });
    else e.mode = "chase";
  }
  return true;
}

// Burst puffer: every burst.every s (the last burst.windup s of it drawn as a swell) it rings out burst.n slow shots; the ring's turn is fixed by its id.
function tickBurst(world, e, def, dt) {
  const B = def.burst;
  e.burstT -= dt;
  if (e.burstT > 0) return;
  e.burstT += B.every;
  const a0 = ((e.id * 0.618) % 1) * (Math.PI * 2 / B.n);
  for (let i = 0; i < B.n; i++) {
    const a = a0 + (i / B.n) * Math.PI * 2;
    world.enemyShots.push({ x: e.x, y: e.y, vx: M.cos(a) * B.speed, vy: M.sin(a) * B.speed, dmg: e.dmg, colour: def.colour, life: 4 });
  }
}

// Heals whole hearts up to max; returns the hearts actually restored.
export function healPlayer(world, hearts) {
  const p = world.player, n = Math.max(0, Math.min(p.maxHp - p.hp, hearts));
  p.hp += n;
  if (n > 0) world.events.heal?.push({ n });
  return n;
}

// Immortal Meat Pact: a killing blow leaves 1 heart and starts Fight For Your Life (frenzy.dur s unhurt, the frenzy mods in buildStats,
// +1 heart every regenEvery s). One charge per level for the whole run, never recharged (Mathew 2026-11-21): levelling it up adds a charge,
// so a save already spent at L1 is back at L2. world.pactUsed counts the charges spent.
// The save goes off as a blast (augments.js burst): foes in burst.radius take burst.dmgMult x damage and are thrown, enemy shots in it vanish.
export const PACT_ID = "immortal-meat-pact";
export const pactLeft = (world) => Math.max(0, Math.min(3, world.owned.get(PACT_ID) ?? 0) - (world.pactUsed ?? 0));
function startFrenzy(world) {
  const fr = getAugment(PACT_ID).frenzy;
  world.pactUsed = (world.pactUsed ?? 0) + 1;
  world.player.hp = 1;
  pactBurst(world);
  world.frenzyT = fr.dur; world.frenzyRegen = 0;
  world.iframes = Math.max(world.iframes, fr.dur);
  mythicFx(world, "fx/frenzy_trigger", world.player.x, world.player.y);
  world.events.hint.push("frenzy");
}
function pactBurst(world) {
  const b = getAugment(PACT_ID).burst, p = world.player;
  for (const e of [...world.enemies]) {
    const d = M.hypot(e.x - p.x, e.y - p.y);
    if (d > b.radius || !(e.hp > 0)) continue;
    applyDamage(world, e, world.stats.damage * b.dmgMult, { source: "pact" });
    if (e.hp > 0 && !e.boss && e.type !== "boss" && d >= 1) {
      e.x = Math.min(ARENA.w, Math.max(0, e.x + (e.x - p.x) / d * b.push));
      e.y = Math.min(ARENA.h, Math.max(0, e.y + (e.y - p.y) / d * b.push));
    }
  }
  world.enemyShots = world.enemyShots.filter((s) => M.hypot(s.x - p.x, s.y - p.y) > b.radius);
  world.events.blasts.push({ kind: "blast", x: p.x, y: p.y, r: b.radius, colour: FRENZY_COLOUR });
}
function tickFrenzy(world, dt) {
  if (!(world.frenzyT > 0)) return;
  const fr = getAugment(PACT_ID).frenzy;
  const p = world.player;
  world.frenzyT = Math.max(0, world.frenzyT - dt);
  world.frenzyRegen += dt;
  if (world.frenzyRegen >= fr.regenEvery - 1e-9) { world.frenzyRegen -= fr.regenEvery; if (healPlayer(world, 1) > 0) mythicFx(world, "fx/frenzy_heal", p.x, p.y); }
  if (world.frenzyT === 0) mythicFx(world, "fx/frenzy_end", p.x, p.y);
}

// Healer Drone: the next boon in the rotation every `every` s (by level). Each boon pushes fx/drone_<boon> for drawing.
// One bubble (playtest 2026-11-15: the drone's shield and Beefcake Gland's bubble "fight each other"; after Risk of Rain 2, where every shield
// item fills one shared shield bar): with the gland owned the drone never gives its own shield. Its shield slot regrows the gland's bubble
// at once if it is down ("regrow"), and if the bubble is already up it hands over the next boon instead, so no slot is wasted.
// world.droneLastBoon is the boon actually given (drawing reads it for the label on the diver).
// droneNextBoon: the boon the drone would hand over now and how many rotation steps it uses (pure; drawing calls it too).
export function droneNextBoon(world) {
  const n = DRONE_BOONS.length, first = DRONE_BOONS[(world.droneStep ?? 0) % n];
  if (first !== "shield" || !((world.owned.get(SHIELD_ID) || 0) > 0)) return { boon: first, steps: 1 };
  return bubbleUp(world) ? { boon: DRONE_BOONS[((world.droneStep ?? 0) + 1) % n], steps: 2 } : { boon: "regrow", steps: 1 };
}
function tickDrone(world, dt) {
  const lvl = world.owned.get(DRONE_ID);
  if (!lvl) return;
  const a = getAugment(DRONE_ID), L = Math.min(3, lvl) - 1, gap = a.every[L], p = world.player;
  world.droneT += dt;
  if (world.droneT < gap - 1e-9) return;
  world.droneT -= gap;
  const { boon, steps } = droneNextBoon(world);
  world.droneStep += steps;
  if ((world.owned.get(SHIELD_ID) || 0) > 0) world.droneShield = false;
  if (boon === "regrow") world.bubbleT = 0;
  const boost = (stat, v) => {
    const b = (world.droneBoosts ??= {}), cur = b[stat], live = cur && world.t < cur.until;
    b[stat] = { v: Math.max(v, live ? cur.v : 0), until: Math.max(world.t + a.boostDur[L], live ? cur.until : 0) };
  };
  if (boon === "shield") world.droneShield = true;
  else if (boon === "heart") healPlayer(world, a.heart[L]);
  else if (boon === "rally" || boon === "fury") {
    const main = DRONE_STAT[boon], other = DRONE_STAT[boon === "rally" ? "fury" : "rally"];
    boost(main, a.boost[L]);
    if (a.cross[L] > 0) boost(other, a.cross[L]);
  }
  world.droneLastBoon = boon;
  if (boon === "heart" || boon === "rally" || boon === "fury") mythicFx(world, `fx/drone_${boon}`, p.x, p.y); // shield and regrow show as the bubble sprite (draw.js)
}

// Defence and helper items (docs/2026-11-07-defense-utility-items-design.md, ported 2026-11-19). Limits that keep endless finite (the design's
// rules): dodge never passes DODGE_CAP, and a fully enraged boss turns the dodge and Colossus Gland's 1-heart cap off.
export const DODGE_CAP = 0.4, DRONE_ORBIT = 30, DRONE_R = 6;
export const COLOSSUS_ID = "colossus-gland", DOCK_ID = "drone-dock", PLANT_ID = "plant-and-charge", SENTRY_ID = "sentry-spawn", GHOST_SPEED = 70;
const ownedWith = (world, key) => [...world.owned].map(([id, lvl]) => ({ a: getAugment(id), f: factorFor(getAugment(id), lvl), lvl })).filter((o) => o.a?.[key]);
export const enragedBossUp = (world) => world.enemies.some((e) => e.type === "boss" && alive(e) && e.enrage >= BOSS_ENRAGE_MAX);
export function dodgeChance(world) {
  world.callus = (world.callus ?? []).filter((t) => t > world.t);
  let d = 0;
  for (const { a, f } of ownedWith(world, "dodge")) d += a.dodge * f + (a.callus ? a.callus.per * f * world.callus.length : 0);
  return Math.min(DODGE_CAP, d);
}
// The diver's hurt radius: Colossus Gland's size is its cost (contact, bites and shots; beams and lunges keep their own lanes).
export const hurtR = (world) => PLAYER_HURT * (world.owned.has(COLOSSUS_ID) ? getAugment(COLOSSUS_ID).colossus.scale : 1);

// Standing still: Plant and Charge fills world.plant (0-1) over its time and drains it in `decay` s once you move or dash; Sentry Spawn grows
// a turret where you stand after `still` s (up to n, none within `gap` of another), each lasting `life` s. Ghosts (Possession Spores) drift
// toward the nearest foe and stop short; they and the sentries shoot in stepAllies.
function tickStill(world, dt) {
  const p = world.player, still = !p.moving && !(world.dashLeft > 0);
  world.stillT = still ? (world.stillT ?? 0) + dt : 0;
  const plant = world.owned.has(PLANT_ID) && getAugment(PLANT_ID);
  world.plant = !plant ? 0 : still ? Math.min(1, (world.plant ?? 0) + dt / plant.time) : Math.max(0, (world.plant ?? 0) - dt / plant.decay);
  const lvl = world.owned.get(SENTRY_ID);
  if (lvl) {
    const a = getAugment(SENTRY_ID), sp = a.sentry, sentries = world.effects.filter((q) => q.kind === "sentry");
    if (world.stillT >= sp.still && sentries.length < sp.n && !sentries.some((q) => dist(q, p) < sp.gap)) {
      world.effects.push({ kind: "sentry", x: p.x, y: p.y + 2, life: sp.life, f: sp.dmgMult * factorFor(a, lvl), range: sp.range, fireT: 0 });
      mythicFx(world, "fx/sentry_grow", p.x, p.y + 2);
    }
  }
  for (const g of world.effects) {
    if (g.kind !== "ghost") continue;
    const t = nearestEnemy(world, g), d = t ? dist(g, t) : 0;
    if (d > 30) { g.x += ((t.x - g.x) / d) * GHOST_SPEED * dt; g.y += ((t.y - g.y) / d) * GHOST_SPEED * dt; }
  }
}

// Drone Dock (Isaac's Sworn Protector, Risk of Rain 2's Gunner Drone): `level` drones circle the diver and shoot in stepAllies at
// drone.dmgMult x damage; an enemy shot that touches one is destroyed and knocks it out for drone.down s.
function tickDrones(world, dt) {
  const n = world.owned.get(DOCK_ID) ?? 0, p = world.player;
  if (!n && !world.drones?.length) return;
  const def = getAugment(DOCK_ID).drone;
  world.drones ??= [];
  while (world.drones.length < n) world.drones.push({ drone: true, x: p.x, y: p.y, downT: 0, fireT: 0, f: def.dmgMult });
  world.drones.length = n;
  world.droneA = (world.droneA ?? 0) + dt * 2.4;
  world.drones.forEach((d, i) => {
    d.downT = Math.max(0, d.downT - dt);
    const a = world.droneA + (i / Math.max(1, n)) * Math.PI * 2;
    d.x = p.x + M.cos(a) * DRONE_ORBIT; d.y = p.y - 6 + M.sin(a) * DRONE_ORBIT;
  });
}

// Colossus Gland: grunts touching the huge diver take colossus.dps x your damage a second and are shoved out; a boss only takes the damage.
// Once endless turns hard its defences lapse (the shove here, the 1-heart cap in hurtPlayer): only the touch damage stays.
export const colossusHolds = (world) => !(world.endless && world.endlessT > ENDLESS_HARD_AFTER);
function tickColossus(world, dt) {
  const lvl = world.owned.get(COLOSSUS_ID);
  if (!lvl) return;
  const a = getAugment(COLOSSUS_ID), c = a.colossus, p = world.player, r = hurtR(world), f = factorFor(a, lvl);
  for (const e of world.enemies) {
    const d = dist(e, p);
    if (!alive(e) || d > e.radius + r + 4) continue;
    e.colAcc = (e.colAcc ?? 0) + world.stats.damage * c.dps * f * dt;
    if (e.colAcc >= 1) { const n = Math.floor(e.colAcc); e.colAcc -= n; applyDamage(world, e, n, { source: "augment", element: ELEMENTS.KINETIC, tick: true }); }
    if (!alive(e) || e.type === "boss" || !(d > 0) || !colossusHolds(world)) continue;
    e.x = Math.min(ARENA.w, Math.max(0, e.x + ((e.x - p.x) / d) * c.push * dt)); e.y = Math.min(ARENA.h, Math.max(0, e.y + ((e.y - p.y) / d) * c.push * dt));
  }
}

// A hit costs whole hearts and starts HURT_IFRAMES, so at most one hit lands per window. `from` ({x,y} or null) is the attacker, for the push.
export function hurtPlayer(world, hearts, from) {
  if (world.iframes > 0) return;
  const p = world.player;
  const raging = enragedBossUp(world); // a fully enraged boss breaks the dodge and Colossus's cap (the defence design's limits)
  if (world.owned.has(COLOSSUS_ID) && !raging && colossusHolds(world)) hearts = Math.min(hearts, 1); // Colossus Gland: no hit costs more than 1 heart
  const dodge = raging ? 0 : dodgeChance(world);
  if (dodge > 0 && world.rng() < dodge) { // Callus Patch / Slick Mucus: shrugged off, with a hit's i-frames so one contact can't re-roll every frame
    world.iframes = HURT_IFRAMES;
    mythicFx(world, "fx/shrug", p.x, p.y);
    const slick = ownedWith(world, "slick")[0];
    if (slick) world.slickT = slick.a.slick.dur;
    return;
  }
  if (!raging && braced(world)) { // Plant and Charge, Sentry Spawn, Deadeye Stance: standing still braces you against one hit
    world.braceReadyT = world.t + BRACE.cd;
    world.iframes = HURT_IFRAMES;
    world.events.blasts.push({ kind: "bubble", x: p.x, y: p.y, r: 24, colour: BRACE_COLOUR });
    return;
  }
  if (world.droneShield) { // Healer Drone's shield goes first, so the gland's bubble keeps regrowing on its own clock
    world.droneShield = false;
    world.iframes = HURT_IFRAMES;
    world.events.blasts.push({ kind: "bubble", x: p.x, y: p.y, r: 26, colour: BUBBLE_COLOUR });
    return;
  }
  if (bubbleUp(world)) { // the bubble takes the whole hit, whatever its size, and starts regrowing
    world.bubbleT = SHIELD_REGROW[Math.min(3, world.owned.get(SHIELD_ID)) - 1];
    world.iframes = HURT_IFRAMES;
    world.events.blasts.push({ kind: "bubble", x: p.x, y: p.y, r: 26, colour: BUBBLE_COLOUR });
    return;
  }
  const deep = deepHitExtra(world);
  if (deep > 0 && world.deepShown !== deep) { world.deepShown = deep; world.events.hint.push("deep"); } // each step up, once
  hearts += deep;
  p.hp -= hearts; world.heartsLost += hearts; // career feats (career.js): a bubble-absorbed hit costs none
  scoreHurt(world); // the chain keeps half its stages
  world.iframes = HURT_IFRAMES;
  const callus = ownedWith(world, "callus")[0];
  if (callus) (world.callus ??= []).push(world.t + callus.a.callus.dur); // each landed hit hardens you for a while
  if (p.hp > 0) onHurt(world); // Retaliation Gland
  if (p.hp <= 0 && pactLeft(world) > 0) startFrenzy(world);
  world.lastHurtT = world.t; p.hurtT = 0; p.lastHitHearts = hearts;
  if (from) {
    const d = M.hypot(p.x - from.x, p.y - from.y);
    const [ux, uy] = d > 0 ? [(p.x - from.x) / d, (p.y - from.y) / d] : [0, 1];
    p.x = Math.min(ARENA.w, Math.max(0, p.x + ux * HURT_PUSH));
    p.y = Math.min(ARENA.h, Math.max(0, p.y + uy * HURT_PUSH));
  }
  world.events.hurt.push({ x: p.x, y: p.y, hearts, left: p.hp, deep: deep > 0, ...(from?.burst ? { by: from.type } : {}) }); // by: a bloater's burst names itself (its body is gone; postmortem.js)
}

function initializeShot(s) {
  s.spec ??= BASE_SHOT;
  // Legacy callers supply only a target: aim once, never steer or pick a replacement.
  if (s.vx === undefined && s.vy === undefined) {
    const d = s.target ? dist(s, s.target) : 0;
    if (!(d > 0) || !Number.isFinite(d)) { s.done = true; return; }
    s.vx = ((s.target.x - s.x) / d) * s.spec.speed;
    s.vy = ((s.target.y - s.y) / d) * s.spec.speed;
  }
  s.life ??= s.spec.range / s.spec.speed;
}

// Earliest prop intercept along the same sweep as sweepShot (dx, dy): { prop, entry } or null.
function sweepProp(world, s, dx, dy) {
  const lengthSq = dx * dx + dy * dy;
  let best = null;
  s.propIds ??= new Set();
  for (const q of world.props) {
    if (s.propIds.has(q.id)) continue; // one hit per prop per dart
    const px = q.x - s.x, py = q.y - s.y, r = q.r + s.spec.width / 2, outside = px * px + py * py - r * r;
    let at = 0;
    if (outside > 0) {
      if (lengthSq === 0) continue;
      const along = px * dx + py * dy, disc = along * along - lengthSq * outside;
      if (disc < 0) continue;
      at = (along - Math.sqrt(disc)) / lengthSq;
    }
    if (at >= 0 && at <= 1 && (!best || at < best.entry)) best = { prop: q, entry: at };
  }
  if (best) s.propIds.add(best.prop.id);
  return best;
}

// A dart or dash on a prop: hp drops by `hits`; at 0 it breaks (removed, pushed to world.events.props) and a hazard fires:
// the barrel bursts on every mutant in range (and sets off other barrels), the vat leaves a corrosive zone. Mutants only.
export function hitProp(world, prop, hits = 1) {
  if (!(prop.hp > 0)) return;
  prop.hp -= hits; prop.hitT = world.t;
  if (prop.hp > 0) return;
  const def = PROP_DEFS[prop.type];
  world.props = world.props.filter((q) => q !== prop);
  world.events.props.push({ type: prop.type, x: prop.x, y: prop.y });
  if (def.blast) {
    const B = def.blast;
    world.events.blasts.push({ kind: "blast", x: prop.x, y: prop.y, r: B.radius, colour: def.colour });
    for (const e of world.enemies) {
      const d = dist(e, prop);
      if (!alive(e) || d > B.radius + e.radius) continue;
      applyDamage(world, e, world.stats.damage * B.dmgMult, { source: "augment", element: "plasma" });
      if (alive(e) && !e.boss && d > 0) { e.x = Math.min(ARENA.w, Math.max(0, e.x + ((e.x - prop.x) / d) * B.push)); e.y = Math.min(ARENA.h, Math.max(0, e.y + ((e.y - prop.y) / d) * B.push)); }
    }
    for (const q of [...world.props]) if (q.type === "barrel" && dist(q, prop) <= B.radius) hitProp(world, q, 99); // chain
  }
  if (def.puddle) {
    const P = def.puddle;
    world.effects.push({ kind: "zone", x: prop.x, y: prop.y, radius: P.radius, dps: world.stats.damage * P.dpsMult, life: P.dur, acc: 0, source: "augment", element: "radiation", colour: def.colour });
  }
}

// Rooms with shape: one pass that keeps every mutant out of the walls, whatever moved it. `was` holds where each stood when the frame began.
// With `turn`, a mutant heading for a diver it cannot see is turned toward the waypoint that leads round the wall (walls.js steer), keeping its
// step length; a lunge is never turned (its line is locked). Then its step is clamped: it stops at a wall and slides along it.
function resolveWalls(world, was, turn) {
  const walls = world.walls, p = world.player, memo = {};
  for (const e of world.enemies) {
    if (!alive(e) || e.ax !== undefined) continue; // a brood is pinned
    const o = was.get(e.id);
    if (!o) { Object.assign(e, pushOut(walls, e.x, e.y, e.radius)); continue; } // spawned this frame
    let nx = e.x, ny = e.y;
    const dx = nx - o.x, dy = ny - o.y, step = M.hypot(dx, dy);
    if (turn && step > 0 && e.mode !== "lunge" && e.type !== "boss" && dx * (p.x - o.x) + dy * (p.y - o.y) > 0 && !clearLine(walls, o, p, e.radius * 0.5)) {
      const to = steer(world.nav, walls, o, p, memo), d = M.hypot(to.x - o.x, to.y - o.y);
      if (to !== p && d > 0) { nx = o.x + ((to.x - o.x) / d) * Math.min(step, d); ny = o.y + ((to.y - o.y) / d) * Math.min(step, d); }
    }
    Object.assign(e, moveClamped(walls, o.x, o.y, nx, ny, e.radius));
    was.set(e.id, { x: e.x, y: e.y }); // the second pass starts from here
  }
}

// A dead bloater's fuse (combat.js onKill pushes world.fuses {x, y, t, type}): when it runs out the burst hits every mutant in range for
// bloat.dmgMult x player damage and shoves it, sets off barrels in range, and costs the diver 1 heart inside the radius (i-frames hold, so
// a dash through it is safe). A bloater killed by a burst starts its own fuse: a chain takes a fuse each.
function tickFuses(world, dt) {
  if (!world.fuses.length) return;
  const B = ENEMY_TYPES.bloater.bloat, p = world.player;
  for (const f of world.fuses) {
    f.t -= dt;
    if (f.t > 0) continue;
    world.events.blasts.push({ kind: "blast", x: f.x, y: f.y, r: B.radius, colour: ENEMY_TYPES.bloater.colour });
    for (const e of world.enemies) {
      const d = dist(e, f);
      if (!alive(e) || d > B.radius + e.radius) continue;
      applyDamage(world, e, world.stats.damage * B.dmgMult, { source: "augment" });
      if (alive(e) && !e.boss && d > 0) { e.x = Math.min(ARENA.w, Math.max(0, e.x + ((e.x - f.x) / d) * B.push)); e.y = Math.min(ARENA.h, Math.max(0, e.y + ((e.y - f.y) / d) * B.push)); }
    }
    for (const q of [...world.props]) if (q.type === "barrel" && dist(q, f) <= B.radius) hitProp(world, q, 99);
    if (dist(p, f) <= B.radius) hurtPlayer(world, 1, f);
  }
  world.fuses = world.fuses.filter((f) => f.t > 0);
}

// Earliest living, not-yet-hit capsule intercept along this step's remaining travel.
function sweepShot(world, s, travelT, speed) {
  const tip = (s.spec.length - s.spec.width) / 2;
  const dx = s.vx * travelT + (s.vx / speed) * tip, dy = s.vy * travelT + (s.vy / speed) * tip;
  const lengthSq = dx * dx + dy * dy;
  let target = null, entry = Infinity;
  for (const e of world.enemies) {
    if (!alive(e) || s.hitIds.has(e.id)) continue;
    const px = e.x - s.x, py = e.y - s.y;
    const r = e.radius + s.spec.width / 2, outside = px * px + py * py - r * r;
    let at = 0;
    if (outside > 0) {
      if (lengthSq === 0) continue;
      const along = px * dx + py * dy, discriminant = along * along - lengthSq * outside;
      if (discriminant < 0) continue;
      at = (along - Math.sqrt(discriminant)) / lengthSq;
    }
    if (at >= 0 && at <= 1 && at < entry) { entry = at; target = e; }
  }
  return { target, entry, dx, dy };
}

function bounceTarget(world, s) {
  let best = null, bd = Infinity;
  for (const e of world.enemies) {
    if (!alive(e) || s.hitIds.has(e.id)) continue;
    const d = dist(s, e);
    if (d <= s.spec.bounceRange + e.radius && d < bd) { best = e; bd = d; }
  }
  return best;
}

// Children acquire targets at the impact but only fly and collide on the next simulation step.
function queueSplitChildren(world, s, pending) {
  if (!s.spec.split) return;
  mythicFx(world, "fx/fx_prism_split", s.x, s.y);
  const childSpec = splitShotSpec(s.spec);
  const targets = world.enemies
    .filter((e) => alive(e) && !s.hitIds.has(e.id) && dist(s, e) <= s.spec.splitRange + e.radius)
    .sort((a, b) => dist(s, a) - dist(s, b) || String(a.id).localeCompare(String(b.id)));
  const baseAngle = M.atan2(s.vy, s.vx);
  for (let i = 0; i < s.spec.split && world.shots.length + pending.length < MAX_PLAYER_SHOTS; i++) {
    const target = targets[i];
    const angle = target ? M.atan2(target.y - s.y, target.x - s.x) : baseAngle + (i - (s.spec.split - 1) / 2) * s.spec.splitSpread;
    pending.push({
      x: s.x, y: s.y, vx: M.cos(angle) * childSpec.speed, vy: M.sin(angle) * childSpec.speed,
      life: childSpec.range / childSpec.speed, n: s.n, spec: childSpec, bornAt: world.t,
      hitIds: new Set(s.hitIds), seekId: target?.id,
    });
  }
}

// Only secondary bounce/split shots seek their acquired target; opening darts never home.
function seekSecondary(world, s, speed) {
  if (s.seekId === undefined) return;
  const target = world.enemies.find((e) => e.id === s.seekId && alive(e) && !s.hitIds.has(e.id));
  if (!target) { s.seekId = undefined; return; }
  const d = dist(s, target) || 1;
  s.vx = ((target.x - s.x) / d) * speed; s.vy = ((target.y - s.y) / d) * speed;
}

const BLOCK_WORD_GAP = 0.8; // seconds between a shield-bearer's BLOCKED words
function stepShots(world, dt) {
  const attacker = { stats: world.stats, owned: world.owned, rng: world.rng }, pending = [];
  for (const s of world.shots) {
    initializeShot(s);
    let speed = M.hypot(s.vx, s.vy);
    if (s.done || !(speed > 0) || !Number.isFinite(speed) || !Number.isFinite(s.x) || !Number.isFinite(s.y) || !(s.life > 0) || !Number.isFinite(s.life)) {
      s.done = true; continue;
    }
    s.hitIds ??= new Set();
    seekSecondary(world, s, speed);
    s.hitCount ??= 0;
    s.pierceLeft ??= s.spec.pierce;
    s.bounceLeft ??= s.spec.bounce;
    let remaining = Math.min(dt, s.life), collisions = 0;
    while (!s.done && collisions++ < MAX_COLLISIONS_PER_STEP) {
      const hit = sweepShot(world, s, remaining, speed);
      const prop = sweepProp(world, s, hit.dx, hit.dy);
      if (prop && (!hit.target || prop.entry < hit.entry)) hitProp(world, prop.prop, 1); // darts chip props they cross and fly on: auto-aim can't steer round them
      const wallAt = world.walls.length ? firstHit(world.walls, s.x, s.y, s.x + hit.dx, s.y + hit.dy, s.spec.width / 2) : null;
      if (wallAt !== null && (!hit.target || wallAt < hit.entry)) { s.x += hit.dx * wallAt; s.y += hit.dy * wallAt; s.done = true; break; } // a wall stops a dart dead
      if (!hit.target) {
        s.x += s.vx * remaining; s.y += s.vy * remaining;
        remaining = 0;
        break;
      }
      s.x += hit.dx * hit.entry; s.y += hit.dy * hit.entry;
      remaining *= 1 - hit.entry;
      const shield = ENEMY_TYPES[hit.target.type].shield; // a dart into a shield-bearer's front is spent: no damage, flinch or procs
      if (shield && -(s.vx * hit.target.fx + s.vy * hit.target.fy) / speed >= M.cos((shield.arc / 2) * Math.PI / 180)) {
        if (world.t - (hit.target.blockT ?? -Infinity) > BLOCK_WORD_GAP) { hit.target.blockT = world.t; world.events.words?.push({ x: hit.target.x, y: hit.target.y - hit.target.radius - 6, word: "BLOCKED", tone: "block" }); }
        hit.target.blockHitT = world.t; s.done = true;
        break;
      }
      const direct = s.hitCount === 0 && s.spec.proc.coefficient > 0;
      const damageMult = s.hitCount === 0 ? s.spec.damageMult * rangeMult(s.spec, M.hypot(s.x - (s.ox ?? s.x), s.y - (s.oy ?? s.y))) : s.spec.secondaryDamageMult;
      resolveHit({ ...attacker, shotN: s.n, procCoefficient: direct ? s.spec.proc.coefficient : 0, generation: s.spec.proc.generation,
        gun: s.hitCount === 0 && s.spec.proc.generation === 0 }, hit.target, world.stats.damage * damageMult, world);
      s.hitIds.add(hit.target.id);
      s.hitCount++;
      if (direct && alive(hit.target)) {
        const boss = hit.target.type === "boss";
        hit.target.stunT = Math.max(hit.target.stunT || 0, boss ? FLINCH_SECONDS / 2 : FLINCH_SECONDS);
        if (!boss) {
          hit.target.x = Math.min(ARENA.w, Math.max(0, hit.target.x + (s.vx / speed) * KNOCKBACK));
          hit.target.y = Math.min(ARENA.h, Math.max(0, hit.target.y + (s.vy / speed) * KNOCKBACK));
        }
      }
      queueSplitChildren(world, s, pending);
      // Bounce first while a target is in range, then pierce (Nova Drift, Brotato: every modifier adds hits). Pierce first
      // used to carry the dart off screen before a bounce could fire (Mathew 2026-11-03: "going through takes priority").
      const next = s.bounceLeft > 0 ? bounceTarget(world, s) : null;
      if (next) {
        const d = dist(s, next) || 1;
        s.vx = ((next.x - s.x) / d) * speed; s.vy = ((next.y - s.y) / d) * speed;
        s.seekId = next.id;
        s.bounceLeft--;
        mythicFx(world, "fx/fx_boing_bounce", s.x, s.y);
      } else if (s.pierceLeft > 0) {
        s.pierceLeft--;
        s.seekId = undefined;
        mythicFx(world, "fx/fx_pierce_burst", s.x, s.y);
      }
      else s.done = true;
      if (remaining <= 0) break;
    }
    if (collisions > MAX_COLLISIONS_PER_STEP) s.done = true;
    s.life -= dt;
    if (s.life <= 0 || s.x < -SHOT_MARGIN || s.x > ARENA.w + SHOT_MARGIN || s.y < -SHOT_MARGIN || s.y > ARENA.h + SHOT_MARGIN) s.done = true;
  }
  world.shots = world.shots.filter((s) => !s.done).concat(pending);
  const p = world.player;
  for (const s of world.enemyShots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    const sr = s.r ?? 3; // a boss shot is bigger (boss_moves.js BOSS_SHOT)
    if (world.props.some((q) => M.hypot(s.x - q.x, s.y - q.y) <= q.r + sr)) { s.life = 0; continue; } // props are cover
    if (world.walls.length && inWall(world.walls, s.x, s.y, sr)) { s.life = 0; continue; } // and so are walls
    const blocker = world.drones?.find((d) => !(d.downT > 0) && M.hypot(s.x - d.x, s.y - d.y) <= DRONE_R + sr);
    if (blocker) { blocker.downT = getAugment(DOCK_ID).drone.down; s.life = 0; mythicFx(world, "fx/drone_block", blocker.x, blocker.y); continue; } // Drone Dock: the drone eats the shot
    if (M.hypot(s.x - p.x, s.y - p.y) <= hurtR(world) + sr) { hurtPlayer(world, 1 + (s.crystal || s.acid ? bossHitExtra(world) : 0), s); s.life = 0; } // a boss shot costs the layer's extra
  }
  world.enemyShots = world.enemyShots.filter((s) => s.life > 0);
}

function autoFire(world, dt) {
  // Nearest-enemy auto-aim: darts leave straight at the nearest living enemy; holds fire when none is alive.
  const p = world.player, target = nearestEnemy(world, p), d = target ? dist(target, p) : 0;
  world.aimId = target ? target.id : null; // render: the aim target alone shows its status meter (Elden Ring lock-on)
  if (d > 0) world.facing = [(target.x - p.x) / d, (target.y - p.y) / d];
  p.backpedaling = p.moving && world.moveFacing[0] * world.facing[0] + world.moveFacing[1] * world.facing[1] < 0;
  // A burst gun (spec.burst) fires its rounds `gap` apart; the round after the last one waits the reload too. burstN: rounds fired this burst.
  const spec = world.shotSpec, b = spec.burst, gap = 1 / (world.stats.fireRate * (b ? b.rate : spec.rateMult ?? 1));
  const wait = () => (b && world.burstN >= b.n ? gap * (1 + b.reload) : gap);
  world.fireT = Math.min(world.fireT + dt, wait() + dt);
  while (world.fireT >= wait()) {
    if (!world.enemies.some(alive) || world.shots.length >= MAX_PLAYER_SHOTS) break;
    world.fireT -= wait();
    if (b && world.burstN >= b.n) world.burstN = 0;
    // One trigger: count projectiles in an even fan around the aim (plus the rifle's deterministic sway), all sharing this dart index.
    const heavy = steadyShot(world); // Deadeye Stance: held still, every dart this trigger is a heavy round (its beam: combat.js tickBeam)
    const n = Math.max(1, spec.count | 0), aim = M.atan2(world.facing[1], world.facing[0]) + (spec.sway ? M.sin(world.shotN * 2.3) * spec.sway : 0);
    let fired = false;
    for (let i = 0; i < n && world.shots.length < MAX_PLAYER_SHOTS; i++) {
      const procs = i === 0 && world.shotN % (spec.procEvery || 1) === 0, a = aim + (n > 1 ? (i / (n - 1) - 0.5) * spec.spread : 0), plain = procs ? spec : world.pelletSpec;
      const s = heavy ? { ...plain, damageMult: plain.damageMult * heavy.dmgMult, width: plain.width * 1.6, length: plain.length * 1.4, heavy: true } : plain;
      const [ux, uy] = n === 1 && !spec.sway ? world.facing : [M.cos(a), M.sin(a)]; // a lone straight dart flies exactly along the aim
      const shot = { x: p.x, y: p.y, ox: p.x, oy: p.y, vx: ux * s.speed, vy: uy * s.speed, spec: s }; // ox, oy: where it left, for rangeMult
      shot.n = world.shotN; // dart index, so its element in resolveHit is exact
      initializeShot(shot);
      world.shots.push(shot);
      fired ||= !shot.done;
    }
    if (fired) { fireLance(world, spec); world.shotN++; world.lastShotT = world.t; if (b) world.burstN++; }
  }
  tickBeam(world, dt, spec);
}

// Gunbots (Gunbot Brood, world.helpers) orbit the player and fire at the player's fire rate at the nearest foe within GUNBOT_RANGE, for
// their dmg share of the player's damage. Shadow Legion's clones stand still and fire at the nearest foe anywhere.
export const GUNBOT_RANGE = 240;
function stepAllies(world, dt) {
  const p = world.player, botEvery = 1 / world.stats.fireRate;
  const shooters = [];
  world.helpers.forEach((h, i) => {
    h.a = (h.a ?? (i * 2.1)) + dt * 2;
    h.x = p.x + M.cos(h.a) * HELPER_ORBIT; h.y = p.y + M.sin(h.a) * HELPER_ORBIT;
    shooters.push(h);
  });
  for (const fx of world.effects) if (fx.kind === "clone") shooters.push(fx);
  for (const d of world.drones ?? []) if (!(d.downT > 0)) shooters.push(d); // Drone Dock
  for (const fx of world.effects) if (fx.kind === "ghost" || fx.kind === "sentry") shooters.push(fx); // Possession Spores, Sentry Spawn
  for (const a of shooters) {
    const isClone = a.kind === "clone", rateInterval = botEvery; // clones at full rate again (Mathew 2026-11-17: they felt underwhelming at half)
    a.fireT = Math.min((a.fireT || 0) + dt, rateInterval);
    if (a.fireT < rateInterval) continue;
    const target = nearestEnemy(world, a);
    if (!target || (!isClone && dist(a, target) > (a.range ?? GUNBOT_RANGE))) continue; // a sentry reaches its own range
    a.fireT -= rateInterval;
    a.firedT = world.t; a.tx = target.x; a.ty = target.y; // drawing only: the gunbot's muzzle flash, recoil and facing; Shadow Legion's fire sheet (hero/shadow_clone_fire)
    if (!isClone) { // a thick straight mint tracer and a hit flash on the foe (playtest 2026-11-15: the shots were "very, very subtle")
      world.events.blasts?.push({ kind: "arc", x: a.x, y: a.y, x2: target.x, y2: target.y, colour: "#7CF5D0", helper: true, straight: true, wide: true });
      mythicFx(world, "fx/gunbot_hit", target.x, target.y);
    }
    else { // Visceral holographic laser tracer beam + muzzle flash
      world.events.blasts?.push({ kind: "arc", x: a.x, y: a.y - 12, x2: target.x, y2: target.y, colour: "#7FE6FF" });
      world.events.blasts?.push({ kind: "shock", x: a.x, y: a.y - 12, r: 8, colour: "#7FE6FF" });
    }
    applyDamage(world, target, world.stats.damage * (isClone ? (a.f || 1) : (a.dmg ?? a.f ?? 1)), { source: "augment", element: ELEMENTS.KINETIC, colour: "#7FE6FF", ...(isClone ? {} : { ally: true }) });
  }
}

// Pushboxes: enemies shove each other apart and are pushed off the player (who is never moved). A dashing player passes through.
function separate(world) {
  const p = world.player, es = world.enemies.filter((e) => alive(e) && !e.busy); // a boss mid-attack is never pushed off its lane (warden.js)
  const push = (e) => ENEMY_TYPES[e.type].push ?? e.radius;
  for (let i = 0; i < es.length; i++) {
    const a = es[i];
    for (let j = i + 1; j < es.length; j++) {
      const b = es[j], dx = b.x - a.x, dy = b.y - a.y, d = M.hypot(dx, dy), overlap = push(a) + push(b) - d;
      if (overlap <= 0 || !(d > 0)) continue;
      const k = overlap / (2 * d);
      a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k;
    }
    for (const q of world.props) { // props are solid to mutants
      const dx = a.x - q.x, dy = a.y - q.y, d = M.hypot(dx, dy), overlap = push(a) + q.r - d;
      if (overlap > 0 && d > 0) { a.x += (dx / d) * overlap; a.y += (dy / d) * overlap; }
    }
    if (world.dashLeft > 0) continue;
    const dx = a.x - p.x, dy = a.y - p.y, d = M.hypot(dx, dy), overlap = push(a) + PLAYER_PUSH - d;
    if (overlap > 0 && d > 0) { a.x += (dx / d) * overlap; a.y += (dy / d) * overlap; }
  }
  for (const e of es) if (e.ax !== undefined) { e.x = e.ax; e.y = e.ay; } // a brood is pinned: no dart, burst, shove or crowd moves it
  for (const q of [...world.props]) { // the player: a dash smashes through, otherwise the prop pushes back
    const dx = p.x - q.x, dy = p.y - q.y, d = M.hypot(dx, dy), overlap = PLAYER_PUSH + q.r - 2 - d;
    if (overlap <= 0) continue;
    if (world.dashLeft > 0) { hitProp(world, q, 99); continue; }
    if (d > 0) { p.x = Math.min(ARENA.w, Math.max(0, p.x + (dx / d) * overlap)); p.y = Math.min(ARENA.h, Math.max(0, p.y + (dy / d) * overlap)); }
  }
}

function contactDamage(world, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    const def = ENEMY_TYPES[e.type], d = dist(e, p);
    if (!alive(e) || def.ranged || def.brood) continue;
    if (world.walls.length && !clearLine(world.walls, e, p, 0)) continue; // no touch, slash or lunge lands through a wall
    if (e.mode === "lunge") { // the lunge hits a narrow strip along its locked path, cone.length ahead of the lunger, once per lunge
      if (onLungePath(e, def.lunge, p) && !e.hitThisLunge && !(e.stunT > 0)) { e.hitThisLunge = true; hurtPlayer(world, LUNGE_HEARTS, e); }
    } else if (!e.mode || e.mode === "chase" || e.mode === "attack") {
      const hearts = e.type === "boss" ? (e.contactHearts ?? BOSS_TOUCH_HEARTS) : e.elite ? ELITE_TOUCH_HEARTS : 1; // the Warden: 3 charging, 0 stunned
      const reach = e.type === "runner" && e.mode === "attack" ? SLASH_REACH : 0;
      if (hearts > 0 && d <= e.radius + hurtR(world) + reach) hurtPlayer(world, hearts, e);
    }
  }
}

// A landed pod with the player inside is collected. On floors 1-5 it clips onto the suit and the fight goes on (banked, viral loop V6:
// Brotato banks a wave's level-ups for the shop between waves); its cards open at the floor's end, before the reel (game.js). On the boss floor, in endless
// (which rolls floors with no breather and lands one pod a floor) and in the orientation tank, it opens at once and freezes the world, as before. Runs after the
// tier-end check, so a pick never starts on a tier's last frame.
function openPod(world) {
  const pod = world.pod;
  if (world.state !== "fight" || !pod || pod.state !== "landed" || !pod.open) return;
  world.pod = null;
  if (banks(world)) { world.banked.push({ source: "pod", offers: pod.offers }); world.events.pod.push({ kind: "bank", x: pod.x, y: pod.y }); return; }
  world.pendingPick = { source: "pod", offers: pod.offers };
  world.state = "pick";
}
// Banking is for floors 1-5. The boss floor would open at once (a pick there is a lifeline against the boss; banked, it would open only
// once the boss is dead), though today no pod or event pick lands there (pods.js PODS_PER_TIER, challenges are tiers 1-5).
// Endless and the orientation tank (world.intro, whose script teaches the pod's cards there and then) open at once too.
const banks = (world) => !world.endless && !world.intro && world.tier < FINAL_TIER;
// The next banked pick at a floor's end: { source, offers } with any card a pick before it has maxed left out, or null when none is left.
// A pick whose every card is now maxed is logged as a skip.
export function nextBanked(world) {
  while (world.banked.length) {
    const b = world.banked.shift(), offers = b.offers.filter((id) => (world.owned.get(id) || 0) < 3);
    if (offers.length) return { source: b.source, offers };
    world.pickLog.push({ source: b.source, offers: [...b.offers], pick: null });
  }
  return null;
}

// A cue is a presentation pause: world.state "cue", no fight time. kind "floor" (floor card) and "event" (event card) end in "fight", "clear" (floor-clear breather) in "tierClear",
// "kill" (the final boss's death beat) in "finalClear"; "entrance" (the boss arriving, from spawnWave) and "break" (a layer break) in "fight".
function startCue(world, kind, seconds) {
  world.cue = { kind, left: seconds, total: seconds };
  world.state = "cue";
}

function tickCue(world, dt) {
  const cue = world.cue;
  cue.left -= dt;
  if (cue.left > 0) return;
  world.cue = null;
  world.state = cue.kind === "clear" ? "tierClear" : cue.kind === "kill" ? "finalClear" : "fight";
  if (cue.kind === "break") { world.spawnAcc += world.breakAdds; world.breakAdds = 0; }
}

export function update(world, dt, input) {
  if (world.state === "cue") { tickCue(world, dt); return; }
  if (world.state !== "fight") return;
  advance(world, dt, input);
  openPod(world);
  openEventPick(world);
  payLostEventPick(world);
}

// A pick won on the tier's last frame (state is already the clear cue, so no pick can open) is paid as a heal and the event's reward says so.
function payLostEventPick(world) {
  const c = world.eventPickDue;
  if (!c || world.cue?.kind !== "clear") return;
  world.eventPickDue = null;
  c.reward = "heal"; applyHeal(world);
}

// A won "pick" event opens a free pick and freezes the world, after the tier-end check like openPod. With nothing left to offer it heals instead.
function openEventPick(world) {
  const c = world.eventPickDue;
  if (world.state !== "fight" || !c) return;
  world.eventPickDue = null;
  const offers = rewardOffers(world.day, world.picks, "ev" + c.tier + c.type, world.owned);
  if (!offers.length) { c.reward = "heal"; applyHeal(world); return; }
  if (banks(world)) { world.banked.push({ source: "event", offers }); world.events.pod.push({ kind: "bank", x: world.player.x, y: world.player.y }); return; } // banked like a pod (V6)
  world.pendingPick = { source: "event", offers };
  world.state = "pick";
}

// Starts the tier's next event when it is due: not while one is active, 5 s after the last ended, dropped (with the rest) if it could no longer end before the surge.
function scheduleEvents(world) {
  const specs = world.challenges[world.tier - 1], spec = specs?.[world.eventNext], c = world.challenge;
  if (!spec || c?.status === "active") return;
  const at = Math.max(spec.at, c ? c.endT + EVENT_GAP : 0);
  if (world.tierT < at) return;
  world.eventNext++;
  if (at + EVENT_MAX[spec.type] <= EVENT_END_LIMIT) { startChallenge(world, spec); world.events.hint.push("event:" + spec.type); startCue(world, "event", EVENT_CARD_SECONDS); }
  else world.eventNext = specs.length;
}

function advance(world, dt, input) {
  if (world.hold) { refreshStats(world); movePlayer(world, dt, input); return; } // held (the orientation tank's last note): only the diver moves
  world.t += dt; world.runTime = world.t;
  tickChain(world);
  if (world.bubbleT > 0) world.bubbleT = Math.max(0, world.bubbleT - dt);
  tickFrenzy(world, dt);
  tickDrone(world, dt);
  world.tierT += dt;
  if (world.endless) world.endlessT += dt;
  refreshStats(world);
  const walled = world.walls.length > 0, was = walled ? new Map(world.enemies.map((e) => [e.id, { x: e.x, y: e.y }])) : null, pwas = { x: world.player.x, y: world.player.y };
  movePlayer(world, dt, input);
  tickDrones(world, dt);
  tickStill(world, dt);
  spawnWave(world, dt);
  moveEnemies(world, dt);
  separate(world);
  if (walled) resolveWalls(world, was, true); // before aim, shots and contact: every body is on its own side of every wall
  autoFire(world, dt);
  stepShots(world, dt);
  stepAllies(world, dt);
  tickPassives(world, dt);
  tickEffects(world, dt);
  tickFuses(world, dt);
  const bossHurt = (w, hearts, from) => hurtPlayer(w, hearts + bossHitExtra(w), from); // a boss move costs the layer's extra (BOSS_HIT_EXTRA)
  tickWarden(world, dt, { hurt: bossHurt }); // before contact damage, so a charge hits for its own 3 hearts
  tickLens(world, dt, { hurt: bossHurt });
  tickEndlessBosses(world, dt, { hurt: bossHurt, spawn: spawnEnemy });
  contactDamage(world, dt);
  tickColossus(world, dt);
  tickTentacles(world, dt, { hurt: bossHurt, spawn: spawnEnemy }); // the Amalgam's attacks (Hive Mother days)
  scheduleEvents(world);
  tickChallenge(world, dt);
  const pspec = world.podSpecs[world.podNext];
  if (pspec && world.tierT >= pspec.at) {
    world.podNext++;
    const offers = podOffers(world.day, world.picks, world.tier, pspec.index, world.owned);
    if (offers.length) { landPod(world, pspec, offers); world.events.hint.push("pod"); }
  }
  tickPod(world, dt);
  handleLayerBreaks(world);
  for (const e of world.enemies) if (e.boss) tickBoss(e.boss, dt);
  const fell = world.enemies.find((e) => e.type === "boss" && !alive(e));
  if (fell) { world.bossFall = { ...fell, at: world.t }; scoreBossDown(world); } // bossFall: drawing only, the kill beat draws the boss where it died
  for (const e of world.enemies) if (e.ax !== undefined) { e.x = e.ax; e.y = e.ay; } // a brood ends every frame where it settled (darts knock back after separate())
  if (walled) { // again at the frame's end: knockback, bursts and shoves since the first pass
    resolveWalls(world, was, false);
    Object.assign(world.player, moveClamped(world.walls, pwas.x, pwas.y, world.player.x, world.player.y, PLAYER_PUSH));
    if (world.vip) Object.assign(world.vip, pushOut(world.walls, world.vip.x, world.vip.y, world.vip.r)); // the guard drone follows the diver: it goes round too
  }
  world.enemies = world.enemies.filter(alive);

  const d = world.events.damage;
  if (d.length > EVENT_CAP) d.splice(0, d.length - EVENT_CAP);
  for (const l of [world.events.kills, world.events.dash, world.events.layerBreak, world.events.heal, world.events.hurt, world.events.hint, world.events.blasts, world.events.props, world.events.pod, world.events.grate, world.events.mythic]) if (l.length > EVENT_CAP_SMALL) l.splice(0, l.length - EVENT_CAP_SMALL);
  if (world.killLog.length > KILL_LOG_CAP) world.killLog.splice(0, world.killLog.length - KILL_LOG_CAP);
  if (world.player.hp <= 0) { world.player.hp = 0; world.cue = null; world.state = "dead"; return; } // dead always wins over a cue started this frame
  const bossDown = world.bossSpawned && !world.enemies.some((e) => e.type === "boss");
  if (world.endless) {
    if (isBossTier(world.tier)) {
      if (!bossDown) return;
      world.bossesBeaten++; world.state = "bossClear";
      clearField(world);
    } else if (world.tierT >= TIER_SECONDS) { scoreFloorEnd(world); rollEndlessTier(world, world.tier + 1); }
    return;
  }
  if (world.tierT < TIER_SECONDS) return;
  if (world.tier < FINAL_TIER) {
    endTierChallenge(world);
    world.tiersSurvived++;
    scoreFloorEnd(world);
    world.events.cleared = world.enemies.map((e) => ({ x: e.x, y: e.y, type: e.type })); // the breather pops them: no kills, xp or heals
    world.enemies = []; world.shots = []; world.enemyShots = []; world.pod = null; world.grate = null; world.fuses = [];
    startCue(world, "clear", CLEAR_SECONDS);
  } else if (bossDown) {
    world.clearTime = world.runTime; world.bossesBeaten = 1;
    world.events.cleared = world.enemies.map((e) => ({ x: e.x, y: e.y, type: e.type })); // the grunts pop in turn behind the kill (no kills, xp or heals)
    clearField(world); // nothing stays drawn behind the final-choice overlay
    startCue(world, "kill", KILL_SECONDS);
    // A boss killed before the floor's clock ran out died a while ago: skip its body to the stamp rather than kill it twice.
    if (world.bossFall && world.t - world.bossFall.at > 0.2) world.cue.left = KILL_SECONDS * (1 - KILL_STAMP_AT);
  }
}
