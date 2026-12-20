import { describe, expect, it } from 'vitest';
import '../src/content/data';
import { items } from '../src/core/registries';
import { armorVisual } from '../src/logic/armor';
import { enchantmentLevel, swordDamage } from '../src/logic/enchantments';
import { addKey, createInitialPlayerState, useKey } from '../src/logic/player';
import { addEffect, speedMultiplier, tickEffects } from '../src/logic/statusEffects';

describe('sword damage', () => {
  it('is 1 base, +1 per Sharpness level, capped at level II', () => {
    let s = createInitialPlayerState();
    expect(swordDamage(s)).toBe(1);
    s = items.get('sharpnessBook').onPickup(s);
    expect(swordDamage(s)).toBe(2);
    s = items.get('sharpnessBook').onPickup(s);
    expect(swordDamage(s)).toBe(3);
    s = items.get('sharpnessBook').onPickup(s);
    expect(enchantmentLevel(s, 'sharpness')).toBe(2);
    expect(swordDamage(s)).toBe(3);
  });
});

describe('chest items', () => {
  it('heart restores 3 lives capped at max', () => {
    const s = { ...createInitialPlayerState(), lives: 5 };
    expect(items.get('heart').onPickup(s).lives).toBe(8);
    expect(items.get('heart').onPickup({ ...s, lives: 9 }).lives).toBe(10);
  });

  it('armor repair restores 3 charges', () => {
    const s = { ...createInitialPlayerState(), armorCharges: 0 };
    expect(items.get('armorRepair').onPickup(s).armorCharges).toBe(3);
  });

  it('enchantment books enchant the right slot', () => {
    const s = items.get('reflectBook').onPickup(items.get('blastProtectionBook').onPickup(createInitialPlayerState()));
    expect(s.equipment.shield?.enchantments.reflect).toBe(1);
    expect(s.equipment.armor?.enchantments.blastProtection).toBe(1);
  });
});

describe('keys', () => {
  it('are added and consumed', () => {
    let s = createInitialPlayerState();
    expect(useKey(s)).toBeNull();
    s = addKey(s);
    const used = useKey(s);
    expect(used?.keys.gold).toBe(0);
  });
});

describe('armor visual', () => {
  it('is full, then damaged after 2 hits, then none', () => {
    const s = createInitialPlayerState();
    expect(armorVisual(s)).toBe('full');
    expect(armorVisual({ ...s, armorCharges: 2 })).toBe('full');
    expect(armorVisual({ ...s, armorCharges: 1 })).toBe('damaged');
    expect(armorVisual({ ...s, armorCharges: 0 })).toBe('none');
  });
});

describe('status effects', () => {
  it('tick down and expire; refresh keeps the longer duration', () => {
    let list = addEffect([], { id: 'slow', remainingMs: 100, modifiers: { speedMul: 0.5 } });
    expect(speedMultiplier(list)).toBe(0.5);
    list = addEffect(list, { id: 'slow', remainingMs: 50 });
    expect(list[0].remainingMs).toBe(100);
    list = tickEffects(list, 100);
    expect(list).toHaveLength(0);
    expect(speedMultiplier(list)).toBe(1);
  });
});

describe('save schema stub', () => {
  it('player state is plain serializable data with a version', () => {
    const s = createInitialPlayerState();
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
    expect(s.version).toBe(1);
  });
});
