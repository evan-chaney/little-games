import type { StatusEffect } from '../core/types';

/** Built-in effect ids. Poison, slow, burning... can be added the same way. */
export const INVULNERABLE = 'invulnerable';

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

export function hasEffect(list: readonly StatusEffect[], id: string): boolean {
  return list.some((e) => e.id === id && e.remainingMs > 0);
}

export function speedMultiplier(list: readonly StatusEffect[]): number {
  return list.reduce((m, e) => m * (e.modifiers?.speedMul ?? 1), 1);
}
