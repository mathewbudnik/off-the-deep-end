// Combat: turns hits, kills and dashes into DamageEvents, applying augment hooks and hidden reactions.
//
// Works on a plain world object (T6 contract):
//   { t, rng, player:{x,y,hp,maxHp,xp,level}, owned:Map, stats,
//     enemies:[{id,x,y,hp,radius,xp,status:{burn?,slow?},dead?}], effects:[], helpers:[],
//     events:{firstReaction, seen:Set, damage:[], kills?:[]}, kills }  (onKill also pushes events.kills {x,y,type,elite,pts} when present; pts: the score it earned)
// Every DamageEvent {targetId, amount, crit, source, reactionId?, colour?, x, y} is pushed to
// world.events.damage and returned by the entry point that produced it.
//
// Timed things live in data and are advanced by tickEffects(world, dt) (it does not advance world.t):
//   enemy.status.burn {dps, life, acc}   enemy.status.slow {pct, life}
//   world.effects: {kind:"zone"|"blackHole"|"clone", x, y, radius?, dps?, life, acc?, source, reactionId?, colour?}
//   world.helpers: {x, y, life}
//
// Pierce, bounce and split are physical projectile behaviors in world.js/shots.js. Reaction burst = n nearest
// enemies, one shard each. Only full-proc source:"hit" events run onHit hooks, so secondary/augment/reaction
// damage never re-triggers them. Hook damage numbers (dmgMult, dps, amount, heal, pct) scale by levelFactor
// of the owning augment (reaction: max of its two levels). Counts stay fixed; helpers and clones remember f.
import { getAugment, levelFactor, baseStats, hookAt, factorFor } from "./augments.js";
import { scoreKill } from "./score.js";
import { lanceShape } from "./shots.js";
import { WORDS } from "./specimens.js";
import { activeReactions } from "./reactions.js";
import { xpForKill, levelFromXp } from "./progression.js";
import { AUGMENT_ELEMENT_MAP, ELEMENTS, calculateDamage } from "./elements.js";
import { damageBoss } from "./bosses.js";
import { healPlayer, ARENA } from "./world.js";
import { RUPTURE_DMG_CAP, STATUS, buildUp, decayMeters, rupturePct } from "./status.js";
import * as M from "./dmath.js";
import { ruleOf } from "./rules.js";
import { ENEMY_TYPES } from "./waves.js";
import { firstHit } from "./walls.js";
const VOLATILE_COLOUR = "#FF8A3D"; // VOLATILE's shards (rules.js): hot orange, apart from every boss and puffer shot colour

export const CHAIN_RANGE = 120;
const LIGHTNING_RANGE = 250, BURST_RANGE = 200;
const BEAM_WIDTH = 8, PULL_SPEED = 60;
// A growing hole (Black Hole Burps) holds foes within HOLE_CORE x its radius: they can't move, bite or shoot while there.
export const HOLE_CORE = 0.35;
export const TRAIL_RADIUS = 24, SPREAD_RANGE = 120; // shown on cards (ui/augment-copy.js statLines)

// On-kill heals (lifeNova reaction, heal-on-kill augments) share one cooldown of fight time.
export const KILL_HEAL_GAP = 8;
// A heal-on-kill item's own cooldown shrinks with its level, or upgrades did nothing once kills came fast (playtest 2026-11-03).
// 8 / 5 / 3 s (playtest 2026-11-10: each level should clearly cut it; the square-root curve gave 8 / 6.3 / 5.4). L3 4 s (was 3; 2026-11-22
// board audit, docs/2026-11-22-endless-outlier-audit.md): a heart every 3 s was the main heal in three of the four depth-56+ runs.
export const HEAL_GAPS = [KILL_HEAL_GAP, 5, 4];
export const healGap = (lvl) => HEAL_GAPS[Math.min(3, Math.max(1, lvl | 0)) - 1];
// One reaction hit does at most this share of a normal enemy's max hp (bosses are exempt).
export const REACTION_HP_CAP = 0.5;
// At most this many black holes (augment or reaction) at once; a kill while the cap is full opens none. Mathew 2026-10-28: holes chained into screen wipes.
export const BLACK_HOLE_CAP = 4;
// Area control (Mathew 2026-10-28: novas, napalm and black holes wiped the screen). Reaction areas are drawn at AOE_REACTION x their
// listed radius, kill blasts and dash shockwaves at AOE_HOOK x. A kill by a direct dart always fuels on-kill effects and reactions;
// any other kill (a blast, reaction, burn, helper) fuels them only CHAIN_PROC of the time, so chains fizzle out instead of sweeping the
// screen (the item design's proc-coefficient rule).
export const AOE_REACTION = 0.6, AOE_HOOK = 0.75, CHAIN_PROC = 0.35;
const holeRoom = (world) => world.effects.filter((fx) => fx.kind === "blackHole").length < BLACK_HOLE_CAP;
function killHeal(world, gap = KILL_HEAL_GAP) {
  if (world.t - (world.lastKillHealT ?? -Infinity) < gap) return false;
  if (healPlayer(world, 1) <= 0) return false; // a no-op heal at full hearts does not burn the cooldown
  world.lastKillHealT = world.t;
  return true;
}

const alive = (e) => !e.dead && e.hp > 0;
// Midas Apocalypse's gold (item pass I1): live while world.t < until. A gilded foe that dies throws its shards at the nearest foes
// within GILD_SHARD_RANGE; the gold is cleared first, so a shard kill of another gilded foe shatters that one in turn (bounded by n per kill).
export const GILD_SHARD_RANGE = 150;
export const gilded = (world, e) => !!e.status?.gild && world.t < e.status.gild.until;
function shatterGold(world, e) {
  const g = e.status.gild;
  delete e.status.gild;
  mythicFx(world, "fx/midas_burst", e.x, e.y, { r: 30 });
  for (const t of nearby(world, e.x, e.y, GILD_SHARD_RANGE, [e]).slice(0, g.shards)) {
    mythicFx(world, "fx/gild_shard", e.x, e.y, { tx: t.x, ty: t.y });
    applyDamage(world, t, g.dmg, { source: "augment", element: ELEMENTS.KINETIC });
  }
}
// Pocket Boom's shove: a non-boss foe pushed `by` units straight away from (x, y), kept inside the arena.
function shove(t, x, y, by) {
  if (!alive(t) || t.boss || t.type === "boss") return;
  const d = dist(t, x, y);
  if (d < 1) return;
  t.x = Math.min(ARENA.w, Math.max(0, t.x + (t.x - x) / d * by));
  t.y = Math.min(ARENA.h, Math.max(0, t.y + (t.y - y) / d * by));
}
// Visual cues for area hits (render/fx.js draws them; the sim never reads them): world.events.blasts gets
// { kind: "blast" | "shock" | "reaction", x, y, r, colour } rings and { kind: "arc", x, y, x2, y2, colour } lightning/shard lines.
const HERO_FX = "#7CF5D0";
const blastFx = (world, kind, x, y, r, colour = HERO_FX) => world.events.blasts?.push({ kind, x, y, r, colour });
// Mythic art hooks (render/mythic-fx.js): a one-shot sheet played at a spot; drawing only, the sim never reads it.
export const mythicFx = (world, sheet, x, y, extra) => world.events.mythic?.push({ sheet, x, y, ...extra });
const arcFx = (world, x, y, t, colour = HERO_FX) => world.events.blasts?.push({ kind: "arc", x, y, x2: t.x, y2: t.y, colour });
const dist = (e, x, y) => M.hypot(e.x - x, e.y - y);
const roll = (rng, chance) => chance === undefined || rng() < chance;
// Burns, streaks and black holes are written at base damage and scale with the build's damage (design 2026-11-02 V2b):
// flat damage per second fell to nothing against later floors' health.
const BASE_DAMAGE = baseStats().damage;
const perDamage = (world, dps) => dps * (world.stats?.damage ?? BASE_DAMAGE) / BASE_DAMAGE;

// Living enemies within range of (x,y), nearest first, excluding `skip`.
function nearby(world, x, y, range, skip = []) {
  return world.enemies
    .filter((e) => alive(e) && !skip.includes(e) && dist(e, x, y) <= range + (e.radius || 0))
    .sort((a, b) => dist(a, x, y) - dist(b, x, y));
}

export const LAYER_RESIST = 0.5, LAYER_STRONG = 1.5, LAYER_BREAK_SPEEDUP = 1.25;
// The commitment curve (element families design §1, daily quality design S6): a boss layer's multiplier grows with n, the number of
// owned items in its counter element. One token pick only reaches neutral; a committed family nearly doubles. After Monster Hunter
// (element damage scales with how much element you bring) and Slay the Spire (any deck can win; the matchup sets how hard).
export const LAYER_CURVE = [LAYER_RESIST, 1.0, 1.4, 1.8, 2.0];
export const layerCurve = (n) => LAYER_CURVE[Math.min(LAYER_CURVE.length - 1, Math.max(0, n | 0))];

// Owned items per non-kinetic element: { plasma: 2, ... }.
export function familyCounts(owned) {
  const out = {};
  for (const id of owned.keys()) {
    const el = AUGMENT_ELEMENT_MAP[id];
    if (el && el !== ELEMENTS.KINETIC) out[el] = (out[el] ?? 0) + 1;
  }
  return out;
}

// The non-kinetic elements of the owned augment ids.
export function buildElements(owned) {
  const out = new Set();
  for (const id of owned.keys()) {
    const el = AUGMENT_ELEMENT_MAP[id];
    if (el && el !== ELEMENTS.KINETIC) out.add(el);
  }
  return out;
}

// The damage element of an augment's own hooks (kinetic when it has none).
const elementOf = (id) => AUGMENT_ELEMENT_MAP[id] || ELEMENTS.KINETIC;

// The layer multiplier from the owned items (a Map id -> level) or, in older callers, a Set of elements (each counted once):
// layerCurve(n) for n owned items of the layer's counter element, tone "strong" (with that element) once n >= 1, else "resist".
export function bossLayerMultiplier(source, layer) {
  const counts = source instanceof Map ? familyCounts(source) : Object.fromEntries([...source].map((el) => [el, 1]));
  for (const element of Object.keys(counts).sort()) {
    if (calculateDamage(element, layer, 1).isStrong) return { mult: layerCurve(counts[element]), tone: "strong", element, n: counts[element] };
  }
  return { mult: LAYER_RESIST, tone: "resist" };
}

// The first hit on a layer (a specimen or the boss) reads the build against it in one word; a pick that changes the answer
// reads it again. world.layerReads: layer -> last tone. The word is an event for render (fx.js); the sim only remembers the tone.
export function readLayer(world, layer, tone, at) {
  const reads = (world.layerReads ??= {});
  if (reads[layer] === tone) return;
  reads[layer] = tone;
  if (tone === "strong") (world.crackedAt ??= {})[layer] ??= world.tier; // the depth this layer first read VULNERABLE: the share strip (D3)
  world.events.words?.push({ x: at.x, y: at.y - (at.radius || 10) - 6, word: WORDS[tone], tone, layer });
}

// Boss damage soak (Mathew 2026-11-22: "a lot of the bosses were getting shredded extremely fast"): a layer takes full damage up to
// BOSS_SOAK.perSec x its max hp per second (a budget that refills, holding at most one second's worth); damage past the budget lands at
// BOSS_SOAK.over. After Hush's damage-per-second cap in the Binding of Isaac. Top board builds broke the day's boss in 27 s and endless bosses
// in 8 s; a normal build (median 46 s) mostly stays under the budget.
export const BOSS_SOAK = Object.freeze({ perSec: 0.1, over: 0.25 });
function bossSoak(world, boss, amount) {
  const cap = BOSS_SOAK.perSec * boss.maxHp;
  if (boss.soakLayer !== boss.phaseIndex) { boss.soakLayer = boss.phaseIndex; boss.soak = cap; boss.soakT = world.t; } // a fresh layer starts full
  boss.soak = Math.min(cap, boss.soak + cap * Math.max(0, world.t - boss.soakT));
  boss.soakT = world.t;
  const full = Math.min(amount, boss.soak);
  boss.soak -= full;
  return full + (amount - full) * BOSS_SOAK.over;
}

// Boss damage: scaled by the layer matchup, then routed through damageBoss (kinetic = neutral there, the multiplier is already applied).
// e.hp / e.maxHp mirror the current layer. A layer break pushes events.layerBreak (world.js then spawns the swarmers) and speeds the boss up.
function applyBossDamage(world, enemy, amount, meta) {
  const boss = enemy.boss, layer = boss.layer;
  if (boss.transitionRemaining > 0) return null;
  const { mult, tone, element } = bossLayerMultiplier(world.owned, layer);
  readLayer(world, layer, tone, enemy);
  const dashBonus = meta.bossDashMult ?? 1;
  const dealt = bossSoak(world, boss, amount * mult * dashBonus);
  const res = damageBoss(boss, dealt, ELEMENTS.KINETIC);
  const ev = { targetId: enemy.id, amount: dealt, crit: !!meta.crit, source: meta.source || "augment", x: enemy.x, y: enemy.y, tone }; // the real layer matchup, so a dash never reads as the counter element
  if (element || meta.element) ev.element = element || meta.element;
  if (meta.tick) ev.tick = true;
  if (meta.gun) ev.gun = true;
  if (meta.ally) ev.ally = true;
  if (meta.reactionId) { ev.reactionId = meta.reactionId; ev.colour = meta.colour; }
  enemy.hp = boss.hp; enemy.maxHp = boss.maxHp;
  if (!meta.tick) enemy.hitT = world.t;
  world.events.damage.push(ev);
  if (res.layerBroken) world.layersBroken = (world.layersBroken ?? 0) + 1; // the final kill counts too: a clear is 3
  if (res.isDead) { enemy.hp = 0; onKill(world, enemy, meta.source); }
  else if (res.layerBroken) {
    world.events.layerBreak?.push({ x: enemy.x, y: enemy.y, layer, next: boss.layer, dmgMult: enemy.dmgMult ?? 1 });
    enemy.speedMult = (enemy.speedMult ?? 1) * LAYER_BREAK_SPEEDUP;
  }
  return ev;
}

// Element statuses (daily quality design S6): a dart or item hit of a non-kinetic element leaves its element's mark, light enough
// to stack with the items that specialise in it. Ticks, rupture bursts, reactions and the nanite arc itself never mark again.
//   plasma: a burn of ELEMENT_STATUS.plasma.share x the hit per second    nanites: an arc of `share` x the hit to the nearest other foe
//   gravity: foes within `radius` drawn `pull` units toward the target  cryo: a slow                radiation: toxin buildup
export const ELEMENT_STATUS = {
  plasma: { share: 0.25, dur: 2 },
  nanites: { share: 0.15, range: 70 },
  gravity: { radius: 55, pull: 4 },
  cryo: { pct: 0.15, dur: 1 },
  radiation: { amount: 4 },
};
function markElement(world, target, amount, element) {
  const k = ELEMENT_STATUS[element];
  if (!k) return;
  if (element === ELEMENTS.PLASMA) { if (alive(target)) applyBurn(target, amount * k.share, k.dur, { source: "augment", element }); }
  else if (element === ELEMENTS.CRYO) { if (alive(target)) applySlow(target, k.pct, k.dur); }
  else if (element === ELEMENTS.RADIATION) buildStatus(world, target, "toxin", k.amount);
  else if (element === ELEMENTS.NANITES) {
    const t = nearby(world, target.x, target.y, k.range, [target])[0];
    if (t) { arcFx(world, target.x, target.y, t, ELEMENT_ARC); const ev = applyDamage(world, t, amount * k.share, { source: "augment", element, mark: true }); if (ev) ev.mark = true; }
  } else if (element === ELEMENTS.GRAVITY) {
    for (const e of nearby(world, target.x, target.y, k.radius, [target])) {
      if (e.boss || e.busy) continue;
      const d = dist(e, target.x, target.y), step = Math.min(k.pull, Math.max(0, d - (e.radius || 0) - (target.radius || 0)));
      if (d > 0 && step > 0) { e.x += ((target.x - e.x) / d) * step; e.y += ((target.y - e.y) / d) * step; }
    }
  }
}
const ELEMENT_ARC = "#C06BFF";

export function applyDamage(world, enemy, amount, meta = {}) {
  const ev = dealDamage(world, enemy, amount, meta);
  if (ev && amount > 0 && meta.element && meta.element !== ELEMENTS.KINETIC && !meta.tick && !meta.mark && (meta.source === "hit" || meta.source === "augment")) {
    markElement(world, enemy, ev.amount, meta.element);
  }
  return ev;
}

function dealDamage(world, enemy, amount, meta = {}) {
  if (!alive(enemy)) return null;
  const ex = enemy.status?.exposed;
  if (ex && world.t < ex.until) amount *= 1 + ex.mult; // Meltdown Core: a status trigger leaves the foe exposed
  const chill = enemy.status?.chill;
  if (chill && world.t < chill.until && enemy.status.slow) amount *= 1 + chill.mult; // Frostbite Fang: slowed foes take more
  if (gilded(world, enemy)) amount *= enemy.status.gild.mult; // Midas Apocalypse: gold takes x mult (bosses are never gilded)
  if (meta.source === "rupture") amount = Math.min(amount, RUPTURE_DMG_CAP * world.stats.damage); // after every multiplier (status.js)
  if (enemy.boss) return applyBossDamage(world, enemy, amount, meta);
  if (meta.source === "reaction") amount = Math.min(amount, (enemy.maxHp ?? enemy.hp) * REACTION_HP_CAP);
  let tone = null;
  if (enemy.specimen) { // a specimen wears a boss layer and takes its multiplier (specimens.js)
    const read = bossLayerMultiplier(world.owned, enemy.specimen);
    amount *= read.mult; tone = read.tone;
    readLayer(world, enemy.specimen, tone, enemy);
  }
  const ev = { targetId: enemy.id, amount, crit: !!meta.crit, source: meta.source || "augment", x: enemy.x, y: enemy.y };
  if (tone) ev.tone = tone;
  if (meta.element) ev.element = meta.element;
  if (meta.tick) ev.tick = true;
  if (meta.gun) ev.gun = true; // the gun's own projectile (every pellet, every stream shot), whether or not it procs: report only
  if (meta.ally) ev.ally = true; // a gunbot's shot: its own number, never merged into the diver's darts (render/numbers.js)
  if (meta.reactionId) { ev.reactionId = meta.reactionId; ev.colour = meta.colour; }
  enemy.hp -= amount;
  if (!meta.tick) enemy.hitT = world.t; // render: white flash and squash
  world.events.damage.push(ev);
  if (enemy.hp <= 0) onKill(world, enemy, meta.source);
  return ev;
}

function applyBurn(enemy, dps, dur, tag) {
  enemy.status ??= {};
  const b = enemy.status.burn;
  if (!b || dps >= b.dps) enemy.status.burn = { dps, life: Math.max(dur, b ? b.life : 0), acc: b ? b.acc : 0, ...tag };
  else b.life = Math.max(b.life, dur);
}

// Status buildup (status.js, design 2026-11-02 V2). sprayed: this buildup came from a splash (Popped Rivets or a toxin puff),
// so its trigger never splashes again (one splash per real trigger, never a chain across the room).
function buildStatus(world, target, kind, amount, sprayed = false) {
  if (alive(target) && buildUp(target, kind, amount)) triggerStatus(world, target, kind, sprayed);
}

function triggerStatus(world, t, kind, sprayed) {
  if (kind === "rupture") { // a share of max health at once; a boss's maxHp mirrors its current layer
    applyDamage(world, t, rupturePct(!!t.boss, world.endless ? world.endlessT : 0) * (t.maxHp ?? t.hp), { source: "rupture", element: ELEMENTS.KINETIC }); // capped in dealDamage
  } else if (kind === "toxin" && alive(t)) {
    t.status ??= {};
    t.status.toxin = { dps: STATUS.toxin.dmgMult * world.stats.damage, life: STATUS.toxin.dur, acc: 0 };
    if (!sprayed) for (const o of nearby(world, t.x, t.y, STATUS.toxin.puff.radius, [t])) buildStatus(world, o, "toxin", STATUS.toxin.puff.amount, true);
  }
  world.events.status?.push({ x: t.x, y: t.y, kind });
  for (const { h, f } of hooksOf(world.owned, "onStatus")) {
    if (h.effect === "spray" && kind === "rupture" && !sprayed) {
      mythicFx(world, "fx/fx_popped_rivets", t.x, t.y);
      for (const o of nearby(world, t.x, t.y, h.radius, [t])) { arcFx(world, t.x, t.y, o, STATUS_ARC.rupture); buildStatus(world, o, "rupture", h.amount * f, true); } // a rivet line to each foe it hits
    } else if (h.effect === "expose" && alive(t)) {
      t.status ??= {};
      t.status.exposed = { until: world.t + h.dur, mult: h.mult * f };
      world.events.blasts?.push({ kind: "expose", x: t.x, y: t.y, r: 30, colour: EXPOSE_COLOUR }); // Mathew 2026-11-22: spread items must read; render draws the meltdown burst
    }
  }
}

function applySlow(enemy, pct, dur) {
  enemy.status ??= {};
  const s = enemy.status.slow;
  if (!s || pct >= s.pct) enemy.status.slow = { pct, life: Math.max(dur, s ? s.life : 0) };
  else s.life = Math.max(s.life, dur);
}

const hooksOf = (owned, hook) => {
  const out = [];
  for (const [id, lvl] of owned) {
    const a = getAugment(id);
    for (const h of (a && a.hooks) || []) if (h.hook === hook) out.push({ h: hookAt(h, lvl), f: factorFor(a, lvl), id });
  }
  return out;
};

// Fire every active reaction bound to `on`. dir is the shot direction for beams.
function fireReactions(world, owned, stats, rng, on, ox, oy, dir) {
  for (const r of activeReactions(owned)) {
    const e = r.effect.radius ? { ...r.effect, radius: r.effect.radius * AOE_REACTION } : r.effect; // every reaction area at AOE_REACTION scale
    if (e.on !== on || !roll(rng, e.chance)) continue;
    const f = Math.max(...r.needs.map((id) => levelFactor(owned.get(id))));
    const seen = world.events.seen;
    if (!seen.has(r.id)) {
      seen.add(r.id);
      if (world.events.firstReaction === null) world.events.firstReaction = r.id;
    }
    const meta = { source: "reaction", reactionId: r.id, colour: e.colour };
    const dmg = stats.damage * (e.dmgMult || 0) * f;
    if (e.radius && e.effect !== "singularity") blastFx(world, "reaction", ox, oy, e.radius, e.colour);
    const blast = (fn) => { for (const t of nearby(world, ox, oy, e.radius)) { const slowed = t.status && t.status.slow; const ev = applyDamage(world, t, dmg * (e.effect === "shatter" && slowed ? 2 : 1), meta); if (ev && fn) fn(t); } };
    switch (e.effect) {
      case "nova": case "shatter": blast(); break;
      case "firestorm":
        blast((t) => applyBurn(t, e.dps * f, e.dur, meta));
        world.effects.push({ kind: "zone", x: ox, y: oy, radius: e.radius, dps: e.dps * f, life: e.dur, acc: 0, ...meta });
        break;
      case "lifeNova": blast(); killHeal(world); break;
      case "lightning": for (const t of nearby(world, ox, oy, LIGHTNING_RANGE).slice(0, e.n)) { arcFx(world, ox, oy, t, e.colour); applyDamage(world, t, dmg, meta); } break;
      case "burst": for (const t of nearby(world, ox, oy, BURST_RANGE).slice(0, e.n)) { arcFx(world, ox, oy, t, e.colour); applyDamage(world, t, dmg, meta); } break;
      case "beam": {
        const [dx, dy] = dir || [1, 0];
        const hits = world.enemies.filter((t) => {
          if (!alive(t)) return false;
          const px = t.x - world.player.x, py = t.y - world.player.y;
          const along = px * dx + py * dy, side = Math.abs(px * dy - py * dx);
          return along >= 0 && along <= e.length && side <= (t.radius || 0) + BEAM_WIDTH;
        });
        world.events.blasts?.push({ kind: "arc", x: world.player.x, y: world.player.y, x2: world.player.x + dx * e.length, y2: world.player.y + dy * e.length, colour: e.colour, wide: true });
        for (const t of hits) applyDamage(world, t, dmg, meta);
        break;
      }
      case "singularity":
        if (holeRoom(world)) world.effects.push({ kind: "blackHole", x: ox, y: oy, radius: e.radius, dps: e.dps * f, life: e.dur, acc: 0, ...meta });
        break;
    }
  }
}

function onHitHook(world, atk, target, base, { h, f, id }) {
  const dmg = base * (h.dmgMult || 1) * f;
  const hitExtra = (t, amount) => applyDamage(world, t, amount, { source: "augment", element: elementOf(id) });
  switch (h.effect) {
    case "chain": {
      const targets = nearby(world, target.x, target.y, CHAIN_RANGE, [target]).slice(0, h.n);
      if (targets.length) mythicFx(world, "fx/fx_chain_gang_surge", target.x, target.y);
      for (const t of targets) { arcFx(world, target.x, target.y, t); hitExtra(t, dmg); }
      break;
    }
    case "doubleHit": mythicFx(world, "fx/echo_hit", target.x, target.y, { id: target.id }); hitExtra(target, base * (h.dmgMult || 1) * f); break;
    case "burn":
      mythicFx(world, "fx/fx_spit_impact", target.x, target.y);
      if (alive(target)) applyBurn(target, perDamage(world, (h.dps ?? (STATUS.burn?.dmgMult ?? 2) * BASE_DAMAGE) * f), h.dur ?? STATUS.burn?.dur ?? 3, { source: "augment", element: ELEMENTS.PLASMA });
      break;
    case "slow":
      mythicFx(world, "fx/fx_frost_impact", target.x, target.y);
      if (alive(target)) applySlow(target, Math.min(0.9, h.pct * f), h.dur);
      if (alive(target) && h.chill) target.status.chill = { until: world.t + h.dur, mult: h.chill * f };
      break;
    case "build":
      if (h.status === "rupture") mythicFx(world, "fx/fx_hook_impact", target.x, target.y);
      else if (h.status === "toxin") mythicFx(world, "fx/fx_toxic_drool", target.x, target.y);
      buildStatus(world, target, h.status, h.amount * f);
      break;
  }
}

export function resolveHit(attacker, target, base, world) {
  const start = world.events.damage.length;
  const { stats, owned, rng } = attacker;
  const direct = (attacker.procCoefficient ?? 1) > 0;
  const crit = direct && rng() < stats.crit;
  const els = [...buildElements(owned)].sort(); // a mixed build throws a rainbow: one element per shot, cycling
  const element = els.length ? els[(attacker.shotN ?? world.shotN ?? 0) % els.length] : ELEMENTS.KINETIC;
  applyDamage(world, target, crit ? base * stats.critMult : base, { source: direct ? "hit" : "augment", crit, element, gun: !!attacker.gun });
  if (!direct) return world.events.damage.slice(start);
  for (const hook of hooksOf(owned, "onHit")) onHitHook(world, attacker, target, base, hook);
  const px = world.player.x, py = world.player.y;
  const len = M.hypot(target.x - px, target.y - py);
  fireReactions(world, owned, stats, rng, "onHit", target.x, target.y, len ? [(target.x - px) / len, (target.y - py) / len] : [1, 0]);
  return world.events.damage.slice(start);
}

// source: what dealt the killing blow. A "hit" (direct dart) or a status kill ("status" poison tick, "rupture" burst) always fires on-kill hooks and reactions, anything else CHAIN_PROC of the time; every kill still counts, levels and heals.
export function onKill(world, enemy, source = "hit") {
  if (enemy.dead) return;
  enemy.dead = true;
  const bloat = ENEMY_TYPES[enemy.type]?.bloat; // a bloater bursts bloat.fuse s after it dies (world.js tickFuses)
  if (bloat) world.fuses?.push({ x: enemy.x, y: enemy.y, t: bloat.fuse, type: enemy.type, burst: true });
  const { owned, stats, rng, player } = world;
  if (gilded(world, enemy)) shatterGold(world, enemy);
  const hooks = hooksOf(owned, "onKill");
  if (!enemy.hatched) player.xp += xpForKill(enemy); // a brood's hatchling pays no experience, chain or score: leaving a brood alive is never a farm
  player.level = levelFromXp(player.xp);
  world.kills++;
  const pts = scoreKill(world, enemy); // the chain and the run's score (score.js); 0 for a brood's hatchling
  world.events.kills?.push({ x: enemy.x, y: enemy.y, type: enemy.type, elite: !!enemy.elite || enemy.type === "boss", pts });
  world.killLog?.push({ t: world.t, id: enemy.id, near: M.hypot(enemy.x - player.x, enemy.y - player.y) });
  const vol = ruleOf(world.day)?.volatile; // VOLATILE (rules.js): a grunt bursts into slow, short shards; the ring's turn is fixed by its id
  if (vol && enemy.type !== "boss" && !enemy.boss) {
    const a0 = ((enemy.id * 0.618) % 1) * (Math.PI * 2 / vol.n);
    for (let i = 0; i < vol.n; i++) {
      const a = a0 + (i / vol.n) * Math.PI * 2;
      world.enemyShots.push({ x: enemy.x, y: enemy.y, vx: M.cos(a) * vol.speed, vy: M.sin(a) * vol.speed, dmg: 1, colour: VOLATILE_COLOUR, life: vol.life });
    }
  }

  const fuel = source === "hit" || source === "status" || source === "rupture" || rng() < CHAIN_PROC; // a status kill is the status build's dart kill
  for (const { h, f, id } of hooks) {
    if (!fuel && h.effect !== "heal" && h.effect !== "spread") continue; // heal counts every kill; spread only moves meters, never chains damage
    switch (h.effect) {
      case "explode": {
        blastFx(world, "blast", enemy.x, enemy.y, h.radius * AOE_HOOK);
        const hit = nearby(world, enemy.x, enemy.y, h.radius * AOE_HOOK);
        for (const t of hit) applyDamage(world, t, stats.damage * h.dmgMult * f, { source: "augment", element: elementOf(id) });
        if (h.shove) for (const t of hit) shove(t, enemy.x, enemy.y, h.shove); // Pocket Boom: the survivors are thrown clear
        break;
      }
      case "gild": // Midas Apocalypse: the nearest foes turn to gold (held, x mult damage) and shatter into shards when they die
        for (const t of nearby(world, enemy.x, enemy.y, h.radius, [enemy]).filter((t) => !t.boss && t.type !== "boss" && !gilded(world, t)).slice(0, h.n)) {
          (t.status ??= {}).gild = { until: world.t + h.dur, mult: h.mult, shards: h.shards, dmg: stats.damage * h.shardMult * f };
          t.stunT = Math.max(t.stunT || 0, h.dur);
          mythicFx(world, "fx/gild_on", t.x, t.y, { id: t.id });
        }
        break;
      case "heal": { // +1 heart every N kills, counted per augment (higher level, smaller N)
        const hk = (world.healKills ??= new Map()), n = (hk.get(id) ?? 0) + 1;
        if (n >= Math.max(1, Math.round(h.every / f)) && killHeal(world, healGap(owned.get(id)))) hk.set(id, 0); else hk.set(id, n); // the cooldown shrinks with level too, or upgrades did nothing (playtest 2026-11-03)
        break;
      }
      case "spread": { // Plague Pustule: the dying foe's status meters pass to the nearest foe
        const to = enemy.meters && nearby(world, enemy.x, enemy.y, SPREAD_RANGE, [enemy])[0];
        if (to) {
          mythicFx(world, "fx/fx_spore_contagion", enemy.x, enemy.y);
          mythicFx(world, "fx/fx_plague_burst", enemy.x, enemy.y);
          const m = enemy.meters; // a visible thread to the foe that catches it (Mathew 2026-11-19: hard to tell it happened), in the bigger meter's colour
          arcFx(world, enemy.x, enemy.y, to, (m.toxin?.v ?? 0) >= (m.rupture?.v ?? 0) ? STATUS_ARC.toxin : STATUS_ARC.rupture);
          for (const [kind, m] of Object.entries(enemy.meters)) if (m.v > 0) buildStatus(world, to, kind, m.v * Math.min(1, h.share * f));
        }
        break;
      }
      case "helper": { // Gunbot Brood: every h.every fuelled kills hatch a gunbot; at h.max the oldest is refreshed instead
        world.broodKills = (world.broodKills ?? 0) + 1;
        if (world.broodKills < h.every) break;
        world.broodKills = 0;
        if (world.helpers.length < h.max) world.helpers.push({ x: player.x, y: player.y, life: h.dur, dmg: h.dmgMult, bornT: world.t });
        else world.helpers.reduce((o, b) => (b.life < o.life ? b : o)).life = h.dur;
        mythicFx(world, "fx/gunbot_hatch", player.x, player.y);
        break;
      }
      case "spores": // Possession Spores (Risk of Rain 2's Happiest Mask): the dead foe rises as a ghost ally, up to cap at once, never a boss
        if (enemy.type !== "boss" && roll(rng, h.chance) && world.effects.filter((q) => q.kind === "ghost").length < h.cap) {
          world.effects.push({ kind: "ghost", x: enemy.x, y: enemy.y, type: enemy.type, life: h.dur, f: h.dmgMult * f, fireT: 0 });
          mythicFx(world, "fx/spore_rise", enemy.x, enemy.y);
        }
        break;
      case "blackHole":
        if (!roll(rng, h.chance) || !holeRoom(world)) break;
        if (h.r0) mythicFx(world, "fx/gut_vortex_open", enemy.x, enemy.y);
        world.effects.push({ kind: "blackHole", x: enemy.x, y: enemy.y, radius: h.r0 ?? h.radius, dps: perDamage(world, h.dps * f), life: h.dur, acc: 0, source: "augment", element: elementOf(id),
          ...(h.r0 ? { grow: { r0: h.r0, r1: h.radius, dur: h.dur } } : {}), ...(h.coreMult ? { coreMult: h.coreMult } : {}), ...(h.pull ? { pull: h.pull } : {}) });
        break;
    }
  }
  if (fuel) fireReactions(world, owned, stats, rng, "onKill", enemy.x, enemy.y);
}

export function onDash(world) {
  const { owned, stats, rng, player } = world;
  for (const { h, f, id } of hooksOf(owned, "onDash")) {
    switch (h.effect) {
      case "clones": {
        const [dx, dy] = world.moveFacing || [0, -1];
        const spread = 24;
        const offsets = [
          [0, 0],
          [-dy * spread, dx * spread],
          [dy * spread, -dx * spread],
          [-dx * spread, -dy * spread],
          [dx * spread, dy * spread]
        ];
        // At most h.n clones at once (dash synergy 2026-11-12: a Bloodrush chain stacked 3 a dash, 27 at L3): a dash's clones replace the last ones.
        for (const c of world.effects) if (c.kind === "clone") mythicFx(world, "fx/clone_fade", c.x, c.y);
        world.effects = world.effects.filter((c) => c.kind !== "clone");
        for (let i = 0; i < h.n; i++) {
          const off = offsets[i % offsets.length] || [0, 0];
          world.effects.push({ kind: "clone", x: player.x + off[0], y: player.y + off[1], life: h.dur, f: f * (h.dmgMult ?? 1), cloneId: i });
          mythicFx(world, "fx/clone_rise", player.x + off[0], player.y + off[1]);
        }
        break;
      }
      case "rift": // world.js starts the recall before onDash when a rift is live; a plain dash opens a new one
        if (!world.recall && !(world.rift && world.t < world.rift.until)) { // a dash away from a live rift keeps it open (dash synergy 2026-11-12)
          world.rift = { x: player.x, y: player.y, until: world.t + h.window, path: [{ x: player.x, y: player.y }], links: 0 };
          mythicFx(world, "fx/rift_open", player.x, player.y);
        }
        break;
      case "bloodrush": { // bend the dash toward the nearest foe within snap that it is already aimed near
        const [fx, fy] = world.moveFacing || [0, -1];
        let best = null, bd = Infinity;
        for (const e of world.enemies) {
          const d = dist(e, player.x, player.y);
          if (!alive(e) || e.boss || d > h.snap || d < 1 || d >= bd) continue;
          if (((e.x - player.x) * fx + (e.y - player.y) * fy) / d >= RUSH_SNAP_COS) { best = e; bd = d; }
        }
        if (best) world.moveFacing = [(best.x - player.x) / bd, (best.y - player.y) / bd];
        break;
      }
      case "trail":
        world.effects.push({ kind: "zone", x: player.x, y: player.y, radius: TRAIL_RADIUS, dps: perDamage(world, h.dps * f), life: h.dur, acc: 0, source: "augment", element: elementOf(id), isTrail: true, colour: "#FF6B35" });
        break;
    }
  }
  fireReactions(world, owned, stats, rng, "onDash", player.x, player.y);
}

// A hit that cost the diver a heart (world.js hurtPlayer). Retaliation Gland (Hades' Heaven's Vengeance): a blast at AOE_HOOK scale
// that shoves grunts back; a boss takes the damage but is never shoved.
export function onHurt(world) {
  const { stats, player } = world;
  for (const { h, f, id } of hooksOf(world.owned, "onHurt")) {
    if (h.effect !== "retaliate") continue;
    const r = h.radius * AOE_HOOK;
    blastFx(world, "shock", player.x, player.y, r, "#FF8A5C");
    mythicFx(world, "fx/retaliate", player.x, player.y, { r });
    for (const t of nearby(world, player.x, player.y, r)) {
      applyDamage(world, t, stats.damage * h.dmgMult * f, { source: "augment", element: elementOf(id) });
      shove(t, player.x, player.y, h.push);
    }
  }
}

// The end of a plain dash (world.js; a rewind ends in onRecallArrival instead). Quake Boots slams here (item pass I2): you aim it by
// where you stop, not where you start.
export function onDashEnd(world) {
  const { stats, player } = world;
  for (const { h, f, id } of hooksOf(world.owned, "onDash")) {
    if (h.effect !== "shockwave") continue;
    blastFx(world, "quake", player.x, player.y, h.radius * AOE_HOOK);
    for (const t of nearby(world, player.x, player.y, h.radius * AOE_HOOK)) applyDamage(world, t, stats.damage * h.dmgMult * f, { source: "augment", element: elementOf(id) });
  }
}

// Continuous fire trail deposition along dash wake
export function onDashTrailStep(world, x, y) {
  const { owned, stats } = world;
  for (const { h, f, id } of hooksOf(owned, "onDash")) {
    if (h.effect === "trail") {
      world.effects.push({ kind: "zone", x, y, radius: TRAIL_RADIUS, dps: perDamage(world, h.dps * f), life: h.dur, acc: 0, source: "augment", element: elementOf(id), isTrail: true, colour: "#FF6B35" });
    }
  }
  for (const r of activeReactions(owned)) {
    if (r.id === "afterburner") {
      const f = Math.max(...r.needs.map((id) => levelFactor(owned.get(id))));
      world.effects.push({ kind: "zone", x, y, radius: 36, dps: perDamage(world, 25 * f), life: 3, acc: 0, source: "reaction", reactionId: "afterburner", colour: "#ff5a36", isTrail: true });
    }
  }
}

// Dash-through damage (Gemini 2026-11-03: dash builds were the worst against the boss) is scaled by DASH_THROUGH_SCALE so it
// fits the balance bounds (median items 6-10, synergy clear <= 30%); tune this one number, not the per-item multipliers.
export const DASH_THROUGH_SCALE = 0.25;
// Item pass I2: Quake Boots' pass-through hit on a grunt (x damage; the slam at the dash's end is the big hit), and the rewind's
// cut against a boss at half, not the quarter every other dash pays.
export const QUAKE_PASS = 1.5, RIFT_BOSS_SCALE = 0.5;
export const TRAIL_BURN = 0.15; // a fire-trail zone also burns what it touches, at this share of the zone dps
// True when the build owns an item that rewards dashing through foes (the effects onDashThrough handles): world.js lengthens its i-frames.
export const dashesThrough = (owned) => hooksOf(owned, "onDash").some(({ h }) => ["dashRupture", "shockwave", "trail", "rift", "bloodrush", "bodySlam"].includes(h.effect));
// Bloodrush: a dash aimed within this cosine of a foe bends toward it; a refreshed dash must be used within RUSH_WINDOW s.
// Item pass I3: the window 1.0 -> 1.6 s; the cut reaches RUSH_REACH wider; each link already in the chain cuts RUSH_RAMP harder. (A 35% longer
// rush dash was tried and dropped: it let the all-mythic god build outlast endless.)
export const RUSH_SNAP_COS = M.cos(0.6), RUSH_WINDOW = 1.6, RUSH_REACH = 10, RUSH_RAMP = 0.25;
export const RUSH_COLOUR = "#FF2D55", RIFT_COLOUR = "#FFB36B";
// The dash passed through `e` (world.js calls this once per foe per dash).
export function onDashThrough(world, e) {
  const { owned, stats } = world;
  const isRecall = !!world.recall;
  let killedByDash = false;
  for (const { h, f, id } of hooksOf(owned, "onDash")) {
    if (h.effect === "dashRupture") {
      mythicFx(world, "fx/fx_barnacle_scrape", e.x, e.y);
      buildStatus(world, e, "rupture", h.amount * f);
      if (e.boss) applyDamage(world, e, stats.damage * 3.5 * (h.cut ?? 1.5) / 1.5 * f * DASH_THROUGH_SCALE, { source: "augment", dash: true, element: ELEMENTS.KINETIC, bossDashMult: 2.5 });
      else if (h.cut) { const dmg = applyDamage(world, e, stats.damage * h.cut * f, { source: "augment", dash: true, element: ELEMENTS.KINETIC }); if (dmg && (e.hp <= 0 || e.dead)) killedByDash = true; } // item pass I2: the dash cuts
    } else if (h.effect === "shockwave") {
      const mult = id === "phase-stomp" ? 5 : 3;
      if (e.boss) applyDamage(world, e, stats.damage * mult * f * DASH_THROUGH_SCALE, { source: "augment", dash: true, element: ELEMENTS.GRAVITY, bossDashMult: id === "phase-stomp" ? 3.0 : 2.5 });
      else applyDamage(world, e, stats.damage * QUAKE_PASS * f, { source: "augment", dash: true, element: ELEMENTS.GRAVITY }); // item pass I2: no quarter-scale on grunts
    } else if (h.effect === "rift" && isRecall) { // the rewind cuts what it passes
      mythicFx(world, "fx/recall_cut", e.x, e.y);
      const ramp = 1 + RUSH_RAMP * (world.recall.links ?? 0); // the rewind replays a Bloodrush chain: each link cut while the rift was open adds RUSH_RAMP
      const dmg = applyDamage(world, e, stats.damage * h.dmgMult * ramp * f * (e.boss ? RIFT_BOSS_SCALE : 1), { source: "augment", dash: true, element: elementOf(id), bossDashMult: 3.5 });
      if (dmg && (e.hp <= 0 || e.dead)) killedByDash = true;
    } else if (h.effect === "bodySlam") { // Slay the Spire's Body Slam: the ram grows with your max hearts
      mythicFx(world, "fx/slam_hit", e.x, e.y);
      const dmg = applyDamage(world, e, stats.damage * h.perHeart * world.player.maxHp * f * (e.boss ? DASH_THROUGH_SCALE : 1), { source: "augment", dash: true, element: elementOf(id), bossDashMult: 2.5 });
      if (dmg && (e.hp <= 0 || e.dead)) killedByDash = true;
    } else if (h.effect === "bloodrush") {
      const [mx, my] = world.moveFacing || [0, -1];
      mythicFx(world, "fx/rush_slash", e.x, e.y, { angle: M.atan2(my, mx) });
      const link = world.rushing ? world.rushChain ?? 0 : 0; // links already cut in this chain (item pass I3)
      mythicFx(world, "fx/rush_cut", e.x, e.y, { angle: M.atan2(my, mx), link }); // a big code-drawn X over the small slash sprite; link pitches its sound
      const ramp = 1 + RUSH_RAMP * link; // each link already cut adds RUSH_RAMP
      if (h.rupture) buildStatus(world, e, "rupture", h.rupture * f); // builds before the cut, so a full meter can pop on it
      const dmg = applyDamage(world, e, stats.damage * h.dmgMult * ramp * f * (e.boss ? DASH_THROUGH_SCALE : 1), { source: "augment", dash: true, element: elementOf(id), bossDashMult: 2.5 });
      if (dmg && (e.hp <= 0 || e.dead)) killedByDash = true;
      if (e.boss && !world.rushBossUsed) { world.rushBossUsed = true; killedByDash = true; } // a boss cut refreshes once per chain (item pass I3; it used to end the chain)
    } else if (h.effect === "trail") {
      applyBurn(e, perDamage(world, 15 * f * (isRecall ? 1.5 : 1)), 2.5, { source: "augment", element: ELEMENTS.PLASMA, colour: "#FF6B35" });
      if (e.boss) applyDamage(world, e, stats.damage * 2.5 * f * DASH_THROUGH_SCALE, { source: "augment", dash: true, element: ELEMENTS.PLASMA, bossDashMult: 2.0 });
    }
  }
  if (isRecall && (owned.has("skid-marks") || owned.has("afterburner"))) {
    // Rewind Rift actively burns foes cut when player has fire trail augments
    const tf = levelFactor(owned.get("skid-marks") || 1);
    applyBurn(e, perDamage(world, 20 * tf), 3.0, { source: "augment", element: ELEMENTS.PLASMA, colour: "#FF6B35" });
  }
  // Any dash cut kill (rift, rush, rupture) refreshes Bloodrush:
  if (killedByDash && owned.has("bloodrush")) {
    const br = hookAt(getAugment("bloodrush").hooks[0], owned.get("bloodrush"));
    if (br && !world.rushReady && (world.rushChain ?? 0) < br.chain) {
      world.rushChain = (world.rushChain ?? 0) + 1;
      if (world.rift && !isRecall) world.rift.links = (world.rift.links ?? 0) + 1; // counted toward the rewind's cut
      world.rushReady = true; world.rushUntil = world.t + RUSH_WINDOW; world.dashT = 0;
      world.events.blasts?.push({ kind: "shock", x: e.x, y: e.y, r: 26, colour: RUSH_COLOUR });
      mythicFx(world, "fx/rush_refresh", world.player.x, world.player.y);
    }
  }
  for (const r of activeReactions(owned)) {
    if (r.id === "afterburner") {
      const f = Math.max(...r.needs.map((id) => levelFactor(owned.get(id))));
      applyBurn(e, perDamage(world, 25 * f * (isRecall ? 1.5 : 1)), 3, { source: "reaction", reactionId: "afterburner", colour: "#ff5a36" });
    }
  }
}

// When the rewind snaps shut at the rift origin, trigger compounding dash arrival effects
export function onRecallArrival(world, x, y) {
  const { owned, stats } = world;
  for (const { h, f, id } of hooksOf(owned, "onDash")) {
    if (h.effect === "shockwave") {
      const r = (h.radius || 32) * f * 1.35;
      world.events.blasts?.push({ kind: "shock", x, y, r, colour: id === "phase-stomp" ? "#4D7BFF" : "#FFB36B", ring: true });
      for (const e of world.enemies) {
        if (!alive(e) || dist(e, x, y) > r + (e.radius || 0)) continue;
        applyDamage(world, e, stats.damage * h.dmgMult * f * 1.5, { source: "augment", dash: true, element: elementOf(id) });
      }
    } else if (h.effect === "trail") {
      world.effects.push({ kind: "zone", x, y, radius: TRAIL_RADIUS * 1.6, dps: perDamage(world, h.dps * f * 1.5), life: h.dur, acc: 0, source: "augment", element: elementOf(id), isTrail: true, colour: "#FF6B35" });
    }
  }
}

// Whole-number damage from a dps accumulator; returns the integer amount to apply now.
function drain(o, dt) {
  o.acc = (o.acc || 0) + o.dps * dt;
  const whole = Math.floor(o.acc + 1e-9);
  o.acc -= whole;
  return whole;
}

// Movement items (augments.js `passive`), run every fight frame before tickEffects. Aura: one zone that rides on the diver. Wake: a short-lived
// zone every `step` units swum (never while dashing: dash trails are their own items). Orbit: barnacles at fixed angles round the diver, each
// foe hit at most every `gap` s; world.orbiters is their spots for drawing. Steady: p.stillT counts held-still time (world.js autoFire reads it).
export const AURA_COLOUR = "#FF8A1A", WAKE_COLOUR = "#FF2250", ORBIT_COLOUR = "#C06BFF";
const STATUS_ARC = { rupture: "#FF5A4A", toxin: "#7CFF4F" };
export const EXPOSE_COLOUR = "#FFB347"; // Meltdown Core: an exposed foe pulses amber (render/draw.js) // Popped Rivets' and Plague Pustule's lines: rupture red, toxin green (green is toxin's)
export function tickPassives(world, dt) {
  const p = world.player, swimming = p.moving && !(world.dashLeft > 0);
  p.stillT = p.moving || world.dashLeft > 0 ? 0 : (p.stillT ?? 0) + dt;
  world.orbiters = [];
  let aura = null;
  for (const { h, f, id } of hooksOf(world.owned, "passive")) {
    if (h.effect === "aura") {
      aura = world.effects.find((fx) => fx.kind === "aura");
      if (!aura) world.effects.push(aura = { kind: "aura", radius: h.radius, acc: 0, source: "augment", element: elementOf(id), colour: AURA_COLOUR });
      aura.x = p.x; aura.y = p.y; aura.life = 1; aura.dps = 0; // drawn only: the ring sets foes on fire instead (below)
      // Foes in the ring catch fire and keep burning for h.linger s after leaving it (Mathew 2026-11-09: you have to see the
      // scald working): they wear flames and float a rolling burn number, which a zone's plain damage never did.
      for (const e of nearby(world, p.x, p.y, h.radius)) applyBurn(e, perDamage(world, h.dps * f), h.linger, { source: "augment", element: elementOf(id) });
    } else if (h.effect === "wake" && swimming) {
      const last = world.wakeAt ?? { x: Infinity, y: Infinity };
      if (M.hypot(p.x - last.x, p.y - last.y) < h.step) continue;
      world.wakeAt = { x: p.x, y: p.y };
      world.effects.push({
        kind: "wake", x: p.x, y: p.y, radius: h.radius, dps: perDamage(world, h.dps * f),
        life: h.dur, maxLife: h.dur, acc: 0, source: "augment", element: elementOf(id),
        colour: WAKE_COLOUR, rupture: (h.rupture ?? 80) * f, toxin: (h.toxin ?? 80) * f,
      });
    } else if (h.effect === "orbit") {
      for (let i = 0; i < h.n; i++) {
        const a = world.t * h.spin + (i * Math.PI * 2) / h.n, o = { x: p.x + M.cos(a) * h.r, y: p.y + M.sin(a) * h.r };
        world.orbiters.push(o);
        for (const e of nearby(world, o.x, o.y, ORBITER_R)) {
          if (world.t - (e.orbitHitT ?? -Infinity) < h.gap) continue;
          e.orbitHitT = world.t;
          applyDamage(world, e, (world.stats?.damage ?? BASE_DAMAGE) * h.dmgMult * f, { source: "augment", element: elementOf(id) });
          if (h.rupture) buildStatus(world, e, "rupture", h.rupture * f); // barnacles hook in: a foe that keeps touching them bursts
        }
      }
    }
  }
  if (!aura) world.effects = world.effects.filter((fx) => fx.kind !== "aura"); // a pick can't drop an item, but a fresh world must not keep one
}
export const ORBITER_R = 12; // was 9: a kiting diver rarely grazed a foe (2026-11-09)
// The heavy round while the diver holds still (Deadeye Stance), or null: { dmgMult } at the item's level.
export function steadyShot(world) {
  for (const { h, f } of hooksOf(world.owned, "passive")) {
    if (h.effect === "steady" && (world.player.stillT ?? 0) >= h.still) return { dmgMult: h.dmgMult * f };
  }
  return null;
}

// Lances and beams (docs/2026-11-10-beam-items-design.md; Nuclear Throne's laser guns, Enter the Gungeon's beams): the piercing
// items draw the line they hit along. foesOnLine: living foes whose body touches the segment from (x, y) along the unit (ux, uy).
export function foesOnLine(world, x, y, ux, uy, reach, width) {
  if (world.walls?.length) reach *= firstHit(world.walls, x, y, x + ux * reach, y + uy * reach, 0) ?? 1; // a lance or a beam stops at the first wall (fight plan stage 4)
  return world.enemies.filter((e) => {
    if (!alive(e)) return false;
    const px = e.x - x, py = e.y - y, along = px * ux + py * uy;
    return along >= -e.radius && along <= reach + e.radius && Math.abs(px * uy - py * ux) <= e.radius + width / 2;
  });
}
// The gun's damage per second on one foe with every pellet landing: the beam is measured against it.
export const gunDps = (world, spec) => world.stats.damage * spec.damageMult * Math.max(1, spec.count | 0) * world.stats.fireRate * (spec.rateMult ?? 1);

// Needle Nose: every trigger also fires the gun's own laser (shots.js lanceShape), along the aim or across the gun's fan. Each foe on a laser
// except the aim target (the dart's) takes dmgMult x the shot's damage, the aim target targetMult x. Lasers never proc: on-hit items stay on the dart.
export function fireLance(world, spec) {
  for (const { h, id } of hooksOf(world.owned, "onHit")) {
    if (h.effect !== "lance") continue;
    const p = world.player, [ux, uy] = world.facing, aim = M.atan2(uy, ux), l = lanceShape(h, spec);
    for (let ray = 0; ray < l.rays; ray++) {
      const angle = aim + (l.rays > 1 ? (ray / (l.rays - 1) - 0.5) * spec.spread : 0);
      const [rx, ry] = l.rays > 1 ? [M.cos(angle), M.sin(angle)] : [ux, uy];
      mythicFx(world, "fx/needle_lance", p.x, p.y, { angle, r: l.reach, w: l.width, form: l.form, life: l.life, ray });
      for (const e of foesOnLine(world, p.x, p.y, rx, ry, l.reach, l.width)) {
        const mult = (e.id === world.aimId ? h.targetMult ?? 0 : h.dmgMult) * l.dmg;
        if (mult > 0) applyDamage(world, e, world.stats.damage * spec.damageMult * mult, { source: "augment", element: elementOf(id) });
      }
    }
  }
}

// Deadeye Stance's beam: while the diver holds still, a beam turns toward the aim at BEAM_TURN and every BEAM_TICK burns each foe on
// it for beam x the gun's damage per second (times the level factor). world.beam is null when off, else { x, y, a, reach, width }.
export const BEAM_TICK = 0.1, BEAM_TURN = 3 * Math.PI;
export function tickBeam(world, dt, spec) {
  const steady = hooksOf(world.owned, "passive").find(({ h }) => h.effect === "steady" && h.beam);
  const p = world.player;
  if (!steady || (p.stillT ?? 0) < steady.h.still || world.aimId == null) { world.beam = null; return; }
  const { h, f, id } = steady, want = M.atan2(world.facing[1], world.facing[0]);
  const b = (world.beam ??= { a: want, acc: 0 });
  const d = M.atan2(M.sin(want - b.a), M.cos(want - b.a));
  b.a += Math.max(-BEAM_TURN * dt, Math.min(BEAM_TURN * dt, d));
  Object.assign(b, { x: p.x, y: p.y, reach: h.reach, width: h.width });
  b.acc += dt;
  while (b.acc >= BEAM_TICK) {
    b.acc -= BEAM_TICK;
    const dmg = gunDps(world, spec) * h.beam * f * BEAM_TICK;
    for (const e of foesOnLine(world, p.x, p.y, M.cos(b.a), M.sin(b.a), h.reach, h.width)) applyDamage(world, e, dmg, { source: "augment", element: elementOf(id), tick: true });
  }
}

export function tickEffects(world, dt) {
  for (const e of world.enemies) {
    if (!alive(e)) continue;
    decayMeters(e, dt);
    if (!e.status) continue;
    const { burn, slow, toxin, exposed } = e.status;
    if (toxin) {
      const n = drain(toxin, dt);
      if (n > 0) applyDamage(world, e, n, { source: "status", element: ELEMENTS.RADIATION, tick: true });
      if ((toxin.life -= dt) <= 1e-9) delete e.status.toxin;
    }
    if (exposed && world.t >= exposed.until) delete e.status.exposed;
    if (e.status.chill && world.t >= e.status.chill.until) delete e.status.chill;
    if (burn) {
      const n = drain(burn, dt);
      if (n > 0) applyDamage(world, e, n, { source: burn.source || "augment", reactionId: burn.reactionId, colour: burn.colour, element: ELEMENTS.PLASMA, tick: true });
      if ((burn.life -= dt) <= 1e-9) delete e.status.burn;
    }
    if (slow && (slow.life -= dt) <= 1e-9) delete e.status.slow;
  }
  for (const fx of world.effects) {
    if (fx.kind !== "clone" && fx.kind !== "ghost" && fx.kind !== "sentry") { // allies shoot in world.js stepAllies
      const n = drain(fx, dt);
      for (const t of nearby(world, fx.x, fx.y, fx.radius)) {
        const core = fx.coreMult && dist(t, fx.x, fx.y) <= fx.radius * HOLE_CORE;
        if (n > 0) applyDamage(world, t, core ? n * fx.coreMult : n, { source: fx.source, reactionId: fx.reactionId, colour: fx.colour, element: fx.element, tick: true });
        if (fx.isTrail && alive(t)) {
          applyBurn(t, (fx.dps || 10) * TRAIL_BURN, 1.8, { source: fx.source, reactionId: fx.reactionId, colour: fx.colour, element: fx.element });
        }
        if (fx.kind === "wake" && alive(t)) {
          if (fx.rupture) buildStatus(world, t, "rupture", fx.rupture * dt);
          if (fx.toxin) buildStatus(world, t, "toxin", fx.toxin * dt);
        }
        if (fx.kind === "blackHole" && alive(t) && !t.boss && t.type !== "boss") { // a boss is never pulled or held: an enraged boss can't be stopped
          const d = dist(t, fx.x, fx.y);
          if (d > 1) { const s = Math.min(d, (fx.pull ?? PULL_SPEED) * dt) / d; t.x += (fx.x - t.x) * s; t.y += (fx.y - t.y) * s; }
          if (core) t.stunT = Math.max(t.stunT || 0, 0.1);
        }
      }
    }
    fx.life -= dt;
    if (fx.life <= 1e-9) { // the end of a hole or a clone: its art hook plays where it was
      if (fx.kind === "clone") mythicFx(world, "fx/clone_fade", fx.x, fx.y);
      else if (fx.kind === "blackHole" && fx.coreMult) mythicFx(world, "fx/gut_vortex_close", fx.x, fx.y, { r: fx.radius });
    }
    if (fx.grow) fx.radius = fx.grow.r0 + (fx.grow.r1 - fx.grow.r0) * Math.min(1, 1 - fx.life / fx.grow.dur);
  }
  world.effects = world.effects.filter((fx) => fx.life > 1e-9);
  for (const h of world.helpers) h.life -= dt;
  world.helpers = world.helpers.filter((h) => h.life > 1e-9);
}
