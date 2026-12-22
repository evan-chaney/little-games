import type { StatusEffect } from '../core/types';

/** Built-in effect ids. Poison, slow, burning... can be added the same way. */
export const INVULNERABLE = 'invulnerable';
export const WITHER = 'wither';
export const CHILL = 'chill';

export function removeEffect(list: readonly StatusEffect[], id: string): StatusEffect[] {
  return list.filter((e) => e.id !== id);
}

/** Adds an effect, refreshing (never shortening) one with the same id. */
export function addEffect(list: readonly StatusEffect[], effect: StatusEffect): StatusEffect[] {
  const existing = list.find((e) => e.id === effect.id);
  if (!existing) return [...list, { ...effect }];
  return list.map((e) =>
    e.id === effect.id ? { ...effect, remainingMs: Math.max(e.remainingMs, effect.remainingMs) } : e,
  );
}

export function tickEffects(list: readonly StatusEffect[], dtMs: number): StatusEffect[] {
  if (list.length === 0) return list as StatusEffect[];
  return list
    .map((e) => ({ ...e, remainingMs: e.remainingMs - dtMs }))
    .filter((e) => e.remainingMs > 0);
}

/**
 * Ticks effects like `tickEffects`, and totals the damage-over-time lives
 * lost this frame. A tick landing exactly as an effect expires still counts,
 * so a 6s effect with a 2s interval hits at 2s, 4s and 6s.
 */
export function tickEffectsWithDamage(
  list: readonly StatusEffect[],
  dtMs: number,
): { effects: StatusEffect[]; lifeDamage: number } {
  if (list.length === 0) return { effects: list as StatusEffect[], lifeDamage: 0 };
  let lifeDamage = 0;
  const effects = list
    .map((e) => {
      if (!e.damage) return { ...e, remainingMs: e.remainingMs - dtMs };
      const before = e.damage.elapsedMs;
      const after = before + Math.min(dtMs, e.remainingMs);
      const ticks = Math.floor(after / e.damage.intervalMs) - Math.floor(before / e.damage.intervalMs);
      lifeDamage += ticks * e.damage.lifeDamage;
      return { ...e, remainingMs: e.remainingMs - dtMs, damage: { ...e.damage, elapsedMs: after } };
    })
    .filter((e) => e.remainingMs > 0);
  return { effects, lifeDamage };
}

export function hasEffect(list: readonly StatusEffect[], id: string): boolean {
  return list.some((e) => e.id === id && e.remainingMs > 0);
}

export function speedMultiplier(list: readonly StatusEffect[]): number {
  return list.reduce((m, e) => m * (e.modifiers?.speedMul ?? 1), 1);
}
