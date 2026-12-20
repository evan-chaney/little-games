import { describe, expect, it } from 'vitest';
import '../src/content/data';
import { makeAttack } from '../src/core/registries';
import type { AttackProps, PlayerState } from '../src/core/types';
import { resolveAttack, type AttackContext } from '../src/logic/damage';
import { addEnchantment } from '../src/logic/enchantments';
import { createInitialPlayerState } from '../src/logic/player';
import { INVULNERABLE, addEffect, hasEffect } from '../src/logic/statusEffects';

const facingRight: AttackContext = { position: { x: 100, y: 100 }, facing: 'right', shieldUp: false };
const shieldRight: AttackContext = { ...facingRight, shieldUp: true };
const front = { x: 120, y: 100 };
const behind = { x: 80, y: 100 };

function noArmor(s: PlayerState): PlayerState {
  return { ...s, armorCharges: 0 };
}

describe('resolveAttack: normal hits', () => {
  it('a zombie hit removes one armor charge and no life', () => {
    const { newState, events } = resolveAttack(createInitialPlayerState(), makeAttack('zombieHit', front), facingRight);
    expect(newState.armorCharges).toBe(2);
    expect(newState.lives).toBe(10);
    expect(events).toContainEqual({ type: 'armorDamaged', amount: 1, remaining: 2 });
    expect(events.some((e) => e.type === 'lifeLost')).toBe(false);
  });

  it('a hit without armor costs one life', () => {
    const { newState, events } = resolveAttack(noArmor(createInitialPlayerState()), makeAttack('spiderBite', front), facingRight);
    expect(newState.lives).toBe(9);
    expect(events).toContainEqual({ type: 'lifeLost', amount: 1, remaining: 9 });
  });

  it('the third hit breaks the armor', () => {
    let s = createInitialPlayerState();
    let events = [] as ReturnType<typeof resolveAttack>['events'];
    for (let i = 0; i < 3; i++) {
      s = { ...s, statusEffects: [] };
      ({ newState: s, events } = resolveAttack(s, makeAttack('zombieHit', front), facingRight));
    }
    expect(s.armorCharges).toBe(0);
    expect(s.lives).toBe(10);
    expect(events).toContainEqual({ type: 'armorBroken' });
  });

  it('starts invulnerability frames after a damaging hit', () => {
    const { newState } = resolveAttack(createInitialPlayerState(), makeAttack('zombieHit', front), facingRight);
    expect(hasEffect(newState.statusEffects, INVULNERABLE)).toBe(true);
  });

  it('does nothing while invulnerable', () => {
    const s = { ...createInitialPlayerState(), statusEffects: addEffect([], { id: INVULNERABLE, remainingMs: 500 }) };
    const { newState, events } = resolveAttack(s, makeAttack('zombieHit', front), facingRight);
    expect(newState).toBe(s);
    expect(events).toEqual([{ type: 'ignored', reason: 'invulnerable' }]);
  });

  it('reports death when lives reach zero', () => {
    const s = { ...noArmor(createInitialPlayerState()), lives: 1 };
    const { newState, events } = resolveAttack(s, makeAttack('zombieHit', front), facingRight);
    expect(newState.lives).toBe(0);
    expect(events).toContainEqual({ type: 'playerDied' });
  });
});

describe('resolveAttack: bombs', () => {
  it('destroys all armor and costs no life when armored', () => {
    const { newState, events } = resolveAttack(createInitialPlayerState(), makeAttack('bombExplosion', front), facingRight);
    expect(newState.armorCharges).toBe(0);
    expect(newState.lives).toBe(10);
    expect(events).toContainEqual({ type: 'armorBroken' });
  });

  it('costs two lives when unarmored', () => {
    const { newState } = resolveAttack(noArmor(createInitialPlayerState()), makeAttack('bombExplosion', front), facingRight);
    expect(newState.lives).toBe(8);
  });

  it('Blast Protection I removes only one armor charge', () => {
    const s = addEnchantment(createInitialPlayerState(), 'armor', 'blastProtection');
    const { newState } = resolveAttack(s, makeAttack('bombExplosion', front), facingRight);
    expect(newState.armorCharges).toBe(2);
    expect(newState.lives).toBe(10);
  });

  it('Blast Protection I still costs two lives unarmored; level II costs one', () => {
    const one = noArmor(addEnchantment(createInitialPlayerState(), 'armor', 'blastProtection'));
    expect(resolveAttack(one, makeAttack('bombExplosion', front), facingRight).newState.lives).toBe(8);
    const two = noArmor(addEnchantment(addEnchantment(createInitialPlayerState(), 'armor', 'blastProtection'), 'armor', 'blastProtection'));
    expect(resolveAttack(two, makeAttack('bombExplosion', front), facingRight).newState.lives).toBe(9);
  });

  it('Blast Protection does not affect melee hits', () => {
    const s = noArmor(addEnchantment(createInitialPlayerState(), 'armor', 'blastProtection'));
    expect(resolveAttack(s, makeAttack('zombieHit', front), facingRight).newState.lives).toBe(9);
  });
});

describe('resolveAttack: shield', () => {
  it('blocks a blockable attack from the front', () => {
    const s = createInitialPlayerState();
    const { newState, events } = resolveAttack(s, makeAttack('zombieHit', front), shieldRight);
    expect(newState).toBe(s);
    expect(events).toEqual([{ type: 'blocked' }]);
  });

  it('blocks within the 120 degree arc but not outside it', () => {
    const s = createInitialPlayerState();
    // 50 degrees off-centre: inside the 60 degree half-arc.
    const at50 = { x: 100 + Math.cos((50 * Math.PI) / 180) * 20, y: 100 + Math.sin((50 * Math.PI) / 180) * 20 };
    expect(resolveAttack(s, makeAttack('zombieHit', at50), shieldRight).events).toEqual([{ type: 'blocked' }]);
    // 70 degrees off-centre: outside.
    const at70 = { x: 100 + Math.cos((70 * Math.PI) / 180) * 20, y: 100 + Math.sin((70 * Math.PI) / 180) * 20 };
    expect(resolveAttack(s, makeAttack('zombieHit', at70), shieldRight).newState.armorCharges).toBe(2);
  });

  it('attacks from behind still hit', () => {
    const { newState } = resolveAttack(createInitialPlayerState(), makeAttack('zombieHit', behind), shieldRight);
    expect(newState.armorCharges).toBe(2);
  });

  it('blocks bomb explosions from the front', () => {
    const { events } = resolveAttack(createInitialPlayerState(), makeAttack('bombExplosion', front), shieldRight);
    expect(events).toEqual([{ type: 'blocked' }]);
  });

  it('a non-blockable attack ignores the shield', () => {
    const piercing: AttackProps = { ...makeAttack('zombieHit', front), blockable: false };
    const { newState, events } = resolveAttack(noArmor(createInitialPlayerState()), piercing, shieldRight);
    expect(newState.lives).toBe(9);
    expect(events.some((e) => e.type === 'blocked')).toBe(false);
  });

  it('Reflect emits reflected for reflectable attacks only', () => {
    const s = addEnchantment(createInitialPlayerState(), 'shield', 'reflect');
    const melee = resolveAttack(s, makeAttack('zombieHit', front), shieldRight).events;
    expect(melee[0]).toEqual({ type: 'blocked' });
    expect(melee.some((e) => e.type === 'reflected')).toBe(true);
    const bomb = resolveAttack(s, makeAttack('bombExplosion', front), shieldRight).events;
    expect(bomb).toEqual([{ type: 'blocked' }]);
  });

  it('Reflect II reflects twice the damage', () => {
    const one = addEnchantment(createInitialPlayerState(), 'shield', 'reflect');
    const two = addEnchantment(one, 'shield', 'reflect');
    const dmg = (s: PlayerState) =>
      resolveAttack(s, makeAttack('zombieHit', front), shieldRight).events.find((e) => e.type === 'reflected');
    expect(dmg(one)).toMatchObject({ damage: 1 });
    expect(dmg(two)).toMatchObject({ damage: 2 });
  });

  it('a lowered shield does not block', () => {
    const { newState } = resolveAttack(createInitialPlayerState(), makeAttack('zombieHit', front), facingRight);
    expect(newState.armorCharges).toBe(2);
  });
});
