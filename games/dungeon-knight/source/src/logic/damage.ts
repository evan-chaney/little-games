import { TUNING } from '../config/tuning';
import type { DamageEvent } from '../core/registries';
import type { AttackProps, Direction, PlayerState, Vec2 } from '../core/types';
import { activeEnchantments } from './enchantments';
import { directionToAngle, inArc } from './geometry';
import { INVULNERABLE, addEffect, hasEffect } from './statusEffects';

export type { DamageEvent };

/** Transient (per-frame) facts about the player that affect blocking. */
export interface AttackContext {
  position: Vec2;
  facing: Direction;
  shieldUp: boolean;
}

export interface AttackResult {
  newState: PlayerState;
  events: DamageEvent[];
}

/**
 * The single damage pipeline (GDD section 6). Reads only the attack's
 * properties, never the attacker's type.
 */
export function resolveAttack(state: PlayerState, attack: AttackProps, ctx: AttackContext): AttackResult {
  // 1. Invulnerable: nothing happens.
  if (hasEffect(state.statusEffects, INVULNERABLE)) {
    return { newState: state, events: [{ type: 'ignored', reason: 'invulnerable' }] };
  }

  const enchants = activeEnchantments(state);

  // 2. Shield block.
  if (
    ctx.shieldUp &&
    attack.blockable &&
    inArc(ctx.position, directionToAngle(ctx.facing), attack.source, TUNING.shield.blockArcDeg)
  ) {
    const events: DamageEvent[] = [{ type: 'blocked' }];
    for (const e of enchants) {
      if (e.def.onBlock) events.push(...e.def.onBlock(attack, e.level));
    }
    return { newState: state, events };
  }

  // 3. Enchantment modifiers.
  let a: AttackProps = { ...attack, tags: [...attack.tags] };
  for (const e of enchants) {
    if (e.def.modifyIncomingAttack) a = e.def.modifyIncomingAttack(a, e.level, state);
  }

  let s: PlayerState = { ...state };
  const events: DamageEvent[] = [];
  let absorbed = false;

  // 4. Armor.
  if (s.armorCharges > 0 && a.armorDamage > 0) {
    const removed = Math.min(a.armorDamage, s.armorCharges);
    s.armorCharges -= removed;
    events.push({ type: 'armorDamaged', amount: removed, remaining: s.armorCharges });
    if (s.armorCharges === 0) events.push({ type: 'armorBroken' });
    if (a.armorAbsorbsLife) absorbed = true;
  }

  // 5. Lives.
  if (!absorbed && a.lifeDamage > 0) {
    const lost = Math.min(a.lifeDamage, s.lives);
    s.lives -= lost;
    events.push({ type: 'lifeLost', amount: lost, remaining: s.lives });
    if (s.lives <= 0) events.push({ type: 'playerDied' });
  }

  // 6. On-hit status effects (e.g. wither from flaming arrows).
  if (a.applies) s = { ...s, statusEffects: addEffect(s.statusEffects, a.applies) };

  // 7. Invulnerability frames after any damaging hit.
  if (events.length > 0) {
    s = {
      ...s,
      statusEffects: addEffect(s.statusEffects, { id: INVULNERABLE, remainingMs: TUNING.player.invulnMs }),
    };
  }

  return { newState: s, events };
}

/**
 * Lives lost straight from the heart count (damage over time such as
 * wither). Ignores armor, the shield and invulnerability, and does not
 * grant invulnerability frames.
 */
export function applyDirectLifeLoss(state: PlayerState, amount: number): AttackResult {
  if (amount <= 0 || state.lives <= 0) return { newState: state, events: [] };
  const lost = Math.min(amount, state.lives);
  const lives = state.lives - lost;
  const events: DamageEvent[] = [{ type: 'lifeLost', amount: lost, remaining: lives }];
  if (lives <= 0) events.push({ type: 'playerDied' });
  return { newState: { ...state, lives }, events };
}
