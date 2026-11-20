import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENTS, LAYERS, calculateDamage } from '../src/elements.js';
import * as elements from '../src/elements.js';

test('ELEMENTS exports the six frozen elemental identifiers', () => {
  assert.deepEqual(ELEMENTS, {
    PLASMA: 'plasma',
    RADIATION: 'radiation',
    NANITES: 'nanites',
    GRAVITY: 'gravity',
    CRYO: 'cryo',
    KINETIC: 'kinetic',
  });
  assert.ok(Object.isFrozen(ELEMENTS));
});

test('LAYERS exports the four frozen defense identifiers', () => {
  assert.deepEqual(LAYERS, {
    FLESH: 'flesh',
    PLATING: 'plating',
    BARRIER: 'barrier',
    SWARM: 'swarm',
  });
  assert.ok(Object.isFrozen(LAYERS));
});

const matchups = [
  ...['flesh', 'plating', 'barrier', 'swarm'].map(layer => ['kinetic', layer, 1, false, false, 100, 2.5]),
  ['plasma', 'flesh', 1.5, true, false, 150, 3.75],
  ['plasma', 'plating', 1, false, false, 100, 2.5],
  ['plasma', 'barrier', 0.75, false, true, 75, 1.875],
  ['plasma', 'swarm', 1, false, false, 100, 2.5],
  ['radiation', 'flesh', 1, false, false, 100, 2.5],
  ['radiation', 'plating', 1.5, true, false, 150, 3.75],
  ['radiation', 'barrier', 1, false, false, 100, 2.5],
  ['radiation', 'swarm', 0.75, false, true, 75, 1.875],
  ['nanites', 'flesh', 0.75, false, true, 75, 1.875],
  ['nanites', 'plating', 1, false, false, 100, 2.5],
  ['nanites', 'barrier', 1.5, true, false, 150, 3.75],
  ['nanites', 'swarm', 1, false, false, 100, 2.5],
  ['gravity', 'flesh', 1, false, false, 100, 2.5],
  ['gravity', 'plating', 0.75, false, true, 75, 1.875],
  ['gravity', 'barrier', 1, false, false, 100, 2.5],
  ['gravity', 'swarm', 1.5, true, false, 150, 3.75],
  ['cryo', 'flesh', 1, false, false, 100, 2.5],
  ['cryo', 'plating', 1, false, false, 100, 2.5],
  ['cryo', 'barrier', 1, false, false, 100, 2.5],
  ['cryo', 'swarm', 1, false, false, 100, 2.5],
];

for (const [element, layer, multiplier, isStrong, isWeak, damage, fractionalDamage] of matchups) {
  for (const [baseDamage, finalDamage] of [[100, damage], [2.5, fractionalDamage], [0, 0]]) {
    test(`${element} against ${layer} with base damage ${baseDamage}`, () => {
      assert.deepEqual(calculateDamage(element, layer, baseDamage), {
        finalDamage, multiplier, isStrong, isWeak,
      });
    });
  }
}


const expectedPayloads = {
  plasma: { dps: 6, duration: 3, tickInterval: 0.5, vfx: 'burn_orange' },
  radiation: { decayPctPerSec: 0.25, duration: 4, tickInterval: 0.5, vfx: 'decay_lime' },
  nanites: { leechPerSec: 15, chainTargetCount: 2, chainDamagePct: 0.5, duration: 3, tickInterval: 0.5, vfx: 'arc_violet' },
  gravity: { vortexRadius: 90, pullForce: 120, staggerDuration: 0.35, duration: 2, vfx: 'vortex_navy' },
  cryo: { speedMultiplier: 0.65, duration: 2, stackThreshold: 3, shatterFreezeDuration: 2, shatterBurstDamage: 30, vfx: 'frost_cyan' },
};
const augmentGroups = {
  plasma: 'smoldering-spit pilot-light volcano-burp skid-marks scald-aura',
  radiation: 'overcharged-spleen fountain-fangs bloodlust-meter desperado-dose wrecking-skull toxic-drool plague-pustule meltdown-core',
  nanites: 'daisy-zapper chain-gang-grin needle-nose skewer-storm mini-me-maker echo-of-violence barnacle-orbit',
  gravity: 'pocket-boom quake-boots phase-stomp black-hole-burps boing-bullets',
  cryo: 'frostbite-fang glass-cannon-heart prism-splitter fizzy-legs bubble-bladder slip-wake',
  kinetic: 'rage-juice battle-scars healer-drone rusty-hook barnacle-boots popped-rivets beefcake-gland cheetah-glands lucky-tooth revenge-pinata veterans-itch bullet-hose-gland crit-cathedral ricochet-rapture level-up-lunacy kill-spree-fever last-gasp-glory midas-apocalypse shadow-legion immortal-meat-pact rewind-rift bloodrush deadeye-stance callus-patch thick-hide slick-mucus heavy-heart retaliation-gland plant-and-charge sentry-spawn possession-spores drone-dock body-slam colossus-gland',
};

test('payloads and all 65 augment mappings match the contract and are deeply frozen', () => {
  assert.deepEqual(elements.STATUS_PAYLOADS, expectedPayloads);
  assert.ok(Object.isFrozen(elements.STATUS_PAYLOADS));
  for (const payload of Object.values(elements.STATUS_PAYLOADS)) assert.ok(Object.isFrozen(payload));
  const expected = Object.fromEntries(Object.entries(augmentGroups).flatMap(([element, ids]) => ids.split(' ').map(id => [id, element])));
  assert.equal(Object.keys(expected).length, 65);
  assert.deepEqual(elements.AUGMENT_ELEMENT_MAP, expected);
  assert.ok(Object.isFrozen(elements.AUGMENT_ELEMENT_MAP));
});

const entity = () => ({ hp: 100, plating: 100, statusEffects: {} });
const apply = (target, element, context) => elements.applyStatusEffect(target, element, context);
const tick = (target, dt) => elements.tickStatusEffects(target, dt);

for (const chunks of [[3], [10], Array(6).fill(0.5), Array(30).fill(0.1), Array(180).fill(1 / 60), [0.13, 0.78, 0.09, 1.99, 0.01]]) {
  test(`plasma deals exactly 18 and expires with chunks ${chunks.length}/${chunks[0]}`, () => {
    const target = entity();
    apply(target, 'plasma');
    const damage = chunks.reduce((sum, dt) => sum + tick(target, dt).tickDamage, 0);
    assert.equal(damage, 18);
    assert.equal(target.hp, 82);
    assert.equal(target.statusEffects.plasma, undefined);
    assert.equal(tick(target, 10).tickDamage, 0);
  });
}
for (const chunks of [[4], [20], Array(8).fill(0.5), Array(40).fill(0.1), Array(240).fill(1 / 60), [0.13, 0.78, 0.09, 2.99, 0.01]]) {
  test(`radiation compounds eight 12.5% ticks with chunks ${chunks.length}/${chunks[0]}`, () => {
    const target = entity();
    apply(target, 'radiation');
    for (const dt of chunks) assert.equal(tick(target, dt).tickDamage, 0);
    assert.equal(target.hp, 100);
    assert.ok(Math.abs(target.plating - 34.360891580581665) < 1e-10);
    assert.equal(target.statusEffects.radiation, undefined);
  });
}

test('periodic effects wait half a second and zero dt does not advance them', () => {
  const target = entity();
  apply(target, 'plasma');
  apply(target, 'radiation');
  const before = structuredClone(target);
  assert.deepEqual(tick(target, 0), { tickDamage: 0, speedMultiplier: 1, shattered: false });
  assert.deepEqual(target, before);
  assert.equal(tick(target, 0.25).tickDamage, 0);
  assert.equal(tick(target, 0.25).tickDamage, 3);
  assert.equal(target.plating, 87.5);
});

test('reapplication refreshes duration without resetting periodic progress', () => {
  const target = entity();
  apply(target, 'plasma');
  tick(target, 0.25);
  apply(target, 'plasma');
  assert.equal(tick(target, 0.25).tickDamage, 3);
  assert.equal(tick(target, 10).tickDamage, 15);
});

test('cryo slow expires exactly at two seconds', () => {
  const target = entity();
  apply(target, 'cryo');
  assert.equal(tick(target, 0).speedMultiplier, 0.65);
  assert.equal(tick(target, 1.9).speedMultiplier, 0.65);
  assert.equal(tick(target, 0.1).speedMultiplier, 1);
  assert.equal(target.hp, 100);
});

for (const chunks of [[2], [10], Array(20).fill(0.1)]) {
  test(`three cryo hits burst once and freeze expires with chunks ${chunks.length}/${chunks[0]}`, () => {
    const target = entity();
    apply(target, 'cryo');
    apply(target, 'cryo');
    apply(target, 'cryo');
    assert.deepEqual(tick(target, 0), { tickDamage: 30, speedMultiplier: 0, shattered: true });
    assert.deepEqual(tick(target, 0), { tickDamage: 0, speedMultiplier: 0, shattered: false });
    for (const dt of chunks) assert.equal(tick(target, dt).shattered, false);
    assert.equal(target.hp, 70);
    assert.equal(tick(target, 0).speedMultiplier, 1);
  });
}

test('cryo uses a rolling window, includes its boundary, and discards stale hits', () => {
  const target = entity();
  apply(target, 'cryo');
  tick(target, 1.1);
  apply(target, 'cryo');
  tick(target, 1);
  apply(target, 'cryo');
  assert.equal(tick(target, 0).shattered, false);
  tick(target, 1);
  apply(target, 'cryo');
  assert.equal(tick(target, 0).shattered, true);
  assert.equal(target.hp, 70);
});

test('freeze ignores extra hits until it expires and a new trio can shatter again', () => {
  const target = entity();
  for (let i = 0; i < 3; i++) apply(target, 'cryo');
  tick(target, 0);
  for (let i = 0; i < 3; i++) apply(target, 'cryo');
  assert.equal(tick(target, 2).shattered, false);
  for (let i = 0; i < 3; i++) apply(target, 'cryo');
  assert.equal(tick(target, 0).shattered, true);
  assert.equal(target.hp, 40);
});

test('an overlarge cryo tick reports the burst once but returns expired movement state', () => {
  const target = entity();
  for (let i = 0; i < 3; i++) apply(target, 'cryo');
  assert.deepEqual(tick(target, 20), { tickDamage: 30, speedMultiplier: 1, shattered: true });
  assert.deepEqual(target.statusEffects, {});
});

test('dead entities are unchanged and lethal damage clamps hp and reported damage', () => {
  for (const dead of [{ hp: 0 }, { hp: 100, dead: true }]) {
    const target = { ...entity(), ...dead };
    const before = structuredClone(target);
    apply(target, 'plasma');
    apply(target, 'cryo');
    assert.deepEqual(tick(target, 10), { tickDamage: 0, speedMultiplier: 1, shattered: false });
    assert.deepEqual(target, before);
  }
  for (const chunks of [[10], Array(20).fill(0.5)]) {
    const target = { ...entity(), hp: 4 };
    apply(target, 'plasma');
    apply(target, 'radiation');
    assert.equal(chunks.reduce((sum, dt) => sum + tick(target, dt).tickDamage, 0), 4);
    assert.equal(target.hp, 0);
    assert.equal(target.plating, 87.5);
  }
});

test('kinetic has no status effect', () => {
  const target = entity();
  apply(target, 'kinetic');
  assert.deepEqual(target, entity());
});

for (const chunks of [[3], [10], Array(6).fill(0.5), Array(30).fill(0.1), Array(180).fill(1 / 60), [0.13, 0.78, 0.09, 1.99, 0.01]]) {
  test(`nanites drains 45 shield and restores health with chunks ${chunks.length}/${chunks[0]}`, () => {
    const target = { ...entity(), shield: 100 };
    const source = { hp: 10, maxHp: 100 };
    apply(target, 'nanites', { source });
    for (const dt of chunks) assert.equal(tick(target, dt).tickDamage, 0);
    assert.equal(target.shield, 55);
    assert.equal(source.hp, 55);
    assert.equal(target.hp, 100);
    assert.equal(target.plating, 100);
    assert.equal(target.statusEffects.nanites, undefined);
  });
}

test('nanite drain is limited by shield, healing by maxHp, and waits for the tick', () => {
  const target = { ...entity(), shield: 10 };
  const source = { hp: 98, maxHp: 100 };
  apply(target, 'nanites', { source });
  tick(target, 0);
  assert.equal(source.hp, 98);
  assert.equal(target.shield, 10);
  tick(target, 0.5);
  assert.equal(source.hp, 100);
  assert.equal(target.shield, 2.5);
  source.hp = 50;
  tick(target, 0.5);
  assert.equal(source.hp, 52.5);
  assert.equal(target.shield, 0);
  tick(target, 10);
  assert.equal(source.hp, 52.5);
});

test('missing shield is not HP or plating and dead sources are not revived', () => {
  const target = entity();
  const source = { hp: 10, maxHp: 100 };
  apply(target, 'nanites', { source });
  tick(target, 3);
  assert.equal(target.hp, 100);
  assert.equal(target.plating, 100);
  assert.equal(source.hp, 10);
  target.shield = 20;
  source.hp = 0;
  apply(target, 'nanites', { source });
  tick(target, 3);
  assert.equal(source.hp, 0);
  assert.equal(target.shield, 0);
});

test('nanites chains once to nearest two distinct living other foes within 80', () => {
  const target = { ...entity(), x: 0, y: 0, shield: 100 };
  const nearest = { ...entity(), x: 10, y: 0 };
  const edge = { ...entity(), x: 0, y: 80 };
  const outside = { ...entity(), x: 80.01, y: 0 };
  const dead = { ...entity(), x: 1, y: 0, dead: true };
  const zeroHp = { ...entity(), x: 2, y: 0, hp: 0 };
  const source = { hp: 10, maxHp: 100 };
  apply(target, 'nanites', { source, enemies: [target, outside, edge, dead, zeroHp, nearest, nearest], baseDamage: 20 });
  assert.equal(nearest.hp, 90);
  assert.equal(edge.hp, 90);
  assert.equal(outside.hp, 100);
  assert.equal(dead.hp, 100);
  assert.equal(zeroHp.hp, 0);
  assert.deepEqual(nearest.statusEffects, {});
  tick(target, 3);
  assert.equal(nearest.hp, 90);
  assert.equal(edge.hp, 90);
});

test('nanites selects only two, breaks distance ties by input order and clamps chain hp', () => {
  const target = { ...entity(), x: 0, y: 0 };
  const enemies = [1, -1, 1].map(x => ({ ...entity(), x, y: 0, hp: 3 }));
  apply(target, 'nanites', { enemies, baseDamage: 20 });
  assert.deepEqual(enemies.map(enemy => enemy.hp), [0, 0, 3]);
});

for (const chunks of [[2], [20], Array(20).fill(0.1)]) {
  test(`gravity pulls without overshoot and expires with chunks ${chunks.length}/${chunks[0]}`, () => {
    const target = { ...entity(), x: 0, y: 0 };
    const edge = { ...entity(), x: 90, y: 0 };
    const diagonal = { ...entity(), x: 30, y: 40 };
    const outside = { ...entity(), x: 90.01, y: 0 };
    const dead = { ...entity(), x: 20, y: 0, dead: true };
    const center = { x: 0, y: 0 };
    apply(target, 'gravity', { center, enemies: [edge, diagonal, outside, dead, edge] });
    center.x = 1000;
    tick(target, 0);
    assert.equal(edge.x, 90);
    for (const dt of chunks) assert.equal(tick(target, dt).tickDamage, 0);
    assert.equal(edge.x, 0);
    assert.equal(diagonal.x, 0);
    assert.equal(diagonal.y, 0);
    assert.equal(outside.x, 90.01);
    assert.equal(dead.x, 20);
    assert.equal(edge.hp, 100);
    assert.equal(target.statusEffects.gravity, undefined);
    edge.x = 50;
    tick(target, 1);
    assert.equal(edge.x, 50);
  });
}

test('gravity pulls at 120 units per second, with radial direction', () => {
  const target = entity();
  const foe = { ...entity(), x: 30, y: 40 };
  apply(target, 'gravity', { center: { x: 0, y: 0 }, enemies: [foe] });
  tick(target, 0.1);
  assert.ok(Math.abs(foe.x - 22.8) < 1e-10);
  assert.ok(Math.abs(foe.y - 30.4) < 1e-10);
});

test('gravity staggers only living swarms within radius for 0.35 seconds', () => {
  const target = { ...entity(), x: 0, y: 0, layer: 'swarm' };
  const swarm = { ...entity(), x: 90, y: 0, layer: 'swarm' };
  const flesh = { ...entity(), x: 10, y: 0, layer: 'flesh' };
  const outside = { ...entity(), x: 91, y: 0, layer: 'swarm' };
  apply(target, 'gravity', { center: { x: 0, y: 0 }, enemies: [target, swarm, flesh, outside] });
  assert.equal(tick(target, 0).speedMultiplier, 0);
  assert.equal(tick(swarm, 0.34).speedMultiplier, 0);
  assert.equal(tick(swarm, 0.01).speedMultiplier, 1);
  assert.equal(tick(flesh, 0).speedMultiplier, 1);
  assert.equal(tick(outside, 0).speedMultiplier, 1);
  tick(target, 1);
  assert.equal(tick(swarm, 0).speedMultiplier, 1);
});

test('stagger and freeze take priority over cryo slow', () => {
  const target = { ...entity(), x: 0, y: 0, layer: 'swarm' };
  apply(target, 'cryo');
  apply(target, 'gravity', { center: { x: 0, y: 0 }, enemies: [target] });
  assert.equal(tick(target, 0).speedMultiplier, 0);
  assert.equal(tick(target, 0.35).speedMultiplier, 0.65);
});

test('simultaneous statuses preserve results with irregular and frame-sized steps', () => {
  const simulate = chunks => {
    const target = { ...entity(), shield: 100, x: 0, y: 0 };
    const source = { hp: 10, maxHp: 100 };
    const foe = { ...entity(), x: 90, y: 0 };
    apply(target, 'plasma');
    tick(target, 0.2);
    apply(target, 'radiation');
    apply(target, 'nanites', { source });
    apply(target, 'gravity', { center: { x: 0, y: 0 }, enemies: [foe] });
    for (let i = 0; i < 3; i++) apply(target, 'cryo');
    let damage = 0;
    let shatters = 0;
    for (const dt of chunks) {
      const result = tick(target, dt);
      damage += result.tickDamage;
      shatters += Number(result.shattered);
    }
    return { hp: target.hp, plating: target.plating, shield: target.shield, healedHp: source.hp, x: foe.x, effects: target.statusEffects, damage, shatters };
  };
  const expected = { hp: 52, plating: 34.360891580581665, shield: 55, healedHp: 55, x: 0, effects: {}, damage: 48, shatters: 1 };
  for (const chunks of [[10], Array(600).fill(1 / 60), [0.17, 0.39, 1.73, 7.71]]) {
    assert.deepEqual(simulate(chunks), expected);
  }
});

test('a lethal Cryo burst clamps damage and stops all later effects', () => {
  const target = { ...entity(), hp: 10, shield: 100 };
  const source = { hp: 50, maxHp: 100 };
  apply(target, 'plasma');
  apply(target, 'radiation');
  apply(target, 'nanites', { source });
  for (let i = 0; i < 3; i++) apply(target, 'cryo');
  assert.deepEqual(tick(target, 10), { tickDamage: 10, speedMultiplier: 1, shattered: true });
  assert.equal(target.hp, 0);
  assert.equal(target.plating, 100);
  assert.equal(target.shield, 100);
  assert.equal(source.hp, 50);
  const before = structuredClone(target);
  assert.deepEqual(tick(target, 10), { tickDamage: 0, speedMultiplier: 1, shattered: false });
  assert.deepEqual(target, before);
});

test('fully expired Cryo stacks cannot contribute to a later shatter', () => {
  const target = entity();
  apply(target, 'cryo');
  apply(target, 'cryo');
  tick(target, 2.01);
  assert.equal(target.statusEffects.cryo, undefined);
  apply(target, 'cryo');
  assert.deepEqual(tick(target, 0), { tickDamage: 0, speedMultiplier: 0.65, shattered: false });
});

test('color-blind elemental and layer glyphs enable greyscale puzzle solving (Phase 0.5)', () => {
  const { ELEMENT_GLYPHS, LAYER_GLYPHS, counterElement, ELEMENTS, LAYERS } = elements;
  assert.ok(ELEMENT_GLYPHS, 'ELEMENT_GLYPHS is exported');
  assert.ok(LAYER_GLYPHS, 'LAYER_GLYPHS is exported');
  
  // Every element has a distinct glyph
  for (const el of Object.values(ELEMENTS)) {
    assert.equal(typeof ELEMENT_GLYPHS[el], 'string', `glyph for element ${el}`);
    assert.ok(ELEMENT_GLYPHS[el].length > 0, `glyph non-empty for ${el}`);
  }

  // Every layer has a distinct glyph
  for (const l of Object.values(LAYERS)) {
    assert.equal(typeof LAYER_GLYPHS[l], 'string', `glyph for layer ${l}`);
    assert.ok(LAYER_GLYPHS[l].length > 0, `glyph non-empty for ${l}`);
    // The layer glyph exactly matches its counter element glyph so greyscale matching works 1:1
    const counter = counterElement(l);
    assert.equal(ELEMENT_GLYPHS[counter], LAYER_GLYPHS[l], `layer ${l} glyph matches counter ${counter}`);
  }
});
