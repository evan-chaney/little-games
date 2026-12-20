import { describe, expect, it } from 'vitest';
import '../src/content/data';
import { TUNING } from '../src/config/tuning';
import { makeAttack } from '../src/core/registries';
import { applyDirectLifeLoss, resolveAttack } from '../src/logic/damage';
import { createInitialPlayerState } from '../src/logic/player';
import { INVULNERABLE, WITHER, hasEffect, tickEffectsWithDamage } from '../src/logic/statusEffects';

const ctx = { position: { x: 0, y: 0 }, facing: 'right' as const, shieldUp: false };

/** Runs the effect clock for `ms` in `step` slices; returns total lives lost. */
function run(effects: ReturnType<typeof tickEffectsWithDamage>['effects'], ms: number, step = 16) {
  let lost = 0;
  let list = effects;
  for (let t = 0; t < ms; t += step) {
    const r = tickEffectsWithDamage(list, Math.min(step, ms - t));
    lost += r.lifeDamage;
    list = r.effects;
  }
  return { lost, list };
}

describe('wither', () => {
  it('a flaming arrow hit applies wither', () => {
    const s = createInitialPlayerState();
    const { newState } = resolveAttack(s, makeAttack('fireArrow', { x: 10, y: 0 }), ctx);
    expect(hasEffect(newState.statusEffects, WITHER)).toBe(true);
  });

  it('a plain arrow does not', () => {
    const s = createInitialPlayerState();
    const { newState } = resolveAttack(s, makeAttack('arrowShot', { x: 10, y: 0 }), ctx);
    expect(hasEffect(newState.statusEffects, WITHER)).toBe(false);
  });

  it('a blocked flaming arrow does not wither', () => {
    const s = createInitialPlayerState();
    const { newState } = resolveAttack(s, makeAttack('fireArrow', { x: 10, y: 0 }), { ...ctx, shieldUp: true });
    expect(hasEffect(newState.statusEffects, WITHER)).toBe(false);
  });

  it('deals 1 heart every 2 seconds for 6 seconds (3 hearts), then ends', () => {
    const s = createInitialPlayerState();
    const hit = resolveAttack(s, makeAttack('fireArrow', { x: 10, y: 0 }), ctx).newState;
    const wither = hit.statusEffects.filter((e) => e.id === WITHER);
    expect(run(wither, 1990).lost).toBe(0);
    expect(run(wither, 2000).lost).toBe(1);
    expect(run(wither, 4000).lost).toBe(2);
    const done = run(wither, 6000);
    expect(done.lost).toBe(3);
    expect(done.list).toHaveLength(0);
    expect(run(wither, 9000).lost).toBe(3);
    expect(TUNING.wither).toMatchObject({ durationMs: 6000, intervalMs: 2000, lifeDamage: 1 });
  });

  it('works with uneven frame times', () => {
    const s = createInitialPlayerState();
    const hit = resolveAttack(s, makeAttack('fireArrow', { x: 10, y: 0 }), ctx).newState;
    const wither = hit.statusEffects.filter((e) => e.id === WITHER);
    expect(run(wither, 6000, 47).lost).toBe(3);
    expect(run(wither, 6000, 1000).lost).toBe(3);
  });

  it('templates are not shared between hits', () => {
    const a = makeAttack('fireArrow', { x: 0, y: 0 });
    a.applies!.damage!.elapsedMs = 999;
    expect(makeAttack('fireArrow', { x: 0, y: 0 }).applies!.damage!.elapsedMs).toBe(0);
  });

  it('wither damage ignores armor and invulnerability, and can kill', () => {
    let s = createInitialPlayerState();
    s = { ...s, lives: 2, statusEffects: [{ id: INVULNERABLE, remainingMs: 1000 }] };
    const one = applyDirectLifeLoss(s, 1);
    expect(one.newState.lives).toBe(1);
    expect(one.newState.armorCharges).toBe(s.armorCharges);
    expect(one.events).toEqual([{ type: 'lifeLost', amount: 1, remaining: 1 }]);
    const two = applyDirectLifeLoss(one.newState, 1);
    expect(two.events.map((e) => e.type)).toEqual(['lifeLost', 'playerDied']);
  });
});
