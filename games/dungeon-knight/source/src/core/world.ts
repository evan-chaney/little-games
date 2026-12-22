import type { AttackProps, Vec2 } from './types';
import type { Enemy } from '../entities/Enemy';
import type { EventBus } from './events';

export interface ArrowSpec {
  x: number;
  y: number;
  angle: number;
  speed: number;
  attackId: string;
  shooter: Enemy;
  style: ArrowStyle;
}

export type ArrowStyle = 'plain' | 'fire' | 'frost';

/** What behaviours and entities may ask of the game (implemented by GameScene). */
export interface World {
  readonly bus: EventBus;
  readonly timeMs: number;
  readonly player: { x: number; y: number; roomIndex: number; alive: boolean; facingAngle: number };
  attackPlayer(attack: AttackProps, attacker: Enemy | null): void;
  spawnBomb(x: number, y: number, roomIndex: number): void;
  countBombs(roomIndex: number): number;
  /** Fires an arrow; `attackId` names the attack it delivers on hit. */
  spawnArrow(spec: ArrowSpec): void;
  /** True if the tile at this world position is slippery (ice). */
  isSlipperyAt(x: number, y: number): boolean;
  /** True if the tile under this world position is walkable floor. */
  isFloorAt(x: number, y: number): boolean;
  /** Pushes the player out of a solid circle (the serpent's body), staying inside `bounds`. */
  blockPlayer(center: Vec2, radius: number, bounds: { left: number; right: number; top: number; bottom: number }): void;
  /** Turns ice within `radius` px of a point into cracked ice (the golem's slam). */
  crackIceAround(x: number, y: number, radius: number): void;
  /** Breaks ring `ring` of a room's interior into water, sparing tiles under anyone. */
  shatterRing(roomIndex: number, ring: number): void;
  random(): number;
}

export type { Vec2 };
