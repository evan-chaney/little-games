import type { Enemy } from '../../entities/Enemy';
import type { World } from '../../core/world';

/** A small reusable AI module. Enemies list the behaviours they use. */
export interface Behavior {
  update(enemy: Enemy, world: World, dtMs: number): void;
  /** Clean up any extra game objects the behaviour made. */
  destroy?(): void;
}

export interface BehaviorDef {
  id: string;
  create(params: Record<string, unknown>, enemy: Enemy): Behavior;
}

/** Read a numeric param with a default. */
export function num(params: Record<string, unknown>, key: string, fallback: number): number {
  const v = params[key];
  return typeof v === 'number' ? v : fallback;
}
