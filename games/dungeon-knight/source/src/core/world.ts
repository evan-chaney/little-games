import type { AttackProps, Vec2 } from './types';
import type { Enemy } from '../entities/Enemy';
import type { EventBus } from './events';

/** What behaviours and entities may ask of the game (implemented by GameScene). */
export interface World {
  readonly bus: EventBus;
  readonly timeMs: number;
  readonly player: { x: number; y: number; roomIndex: number; alive: boolean };
  attackPlayer(attack: AttackProps, attacker: Enemy | null): void;
  spawnBomb(x: number, y: number, roomIndex: number): void;
  countBombs(roomIndex: number): number;
  random(): number;
}

export type { Vec2 };
