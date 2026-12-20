import { createRegistry } from '../../core/registry';
import type { BehaviorRef } from '../../core/registries';
import type { Enemy } from '../../entities/Enemy';
import type { Behavior, BehaviorDef } from './types';

export const behaviors = createRegistry<BehaviorDef>('behavior');

export function createBehaviors(refs: Array<string | BehaviorRef>, enemy: Enemy): Behavior[] {
  return refs.map((ref) => {
    const r = typeof ref === 'string' ? { id: ref } : ref;
    const def = behaviors.tryGet(r.id);
    if (!def) {
      console.warn(`[behaviors] unknown behaviour "${r.id}" on ${enemy.def.id}`);
      return { update() {} };
    }
    return def.create(r.params ?? {}, enemy);
  });
}
