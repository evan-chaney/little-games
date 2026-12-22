import type { PlayerState, Vec2 } from './types';

/**
 * Cross-system events. HUD, audio, particles, screen shake and the win
 * condition subscribe to these; gameplay code never calls them directly.
 */
export interface GameEvents {
  playerStateChanged: { state: PlayerState };
  playerDamaged: { lifeLost: number; armorLost: number; source: Vec2 };
  playerDied: Record<string, never>;
  blocked: { at: Vec2 };
  reflected: { at: Vec2 };
  swordSwing: Record<string, never>;
  enemyHit: { enemyId: string; at: Vec2; damage: number };
  enemyKilled: { enemyId: string; at: Vec2; remaining: number };
  keyPicked: { keyType: string; at: Vec2 };
  chestOpened: { itemId: string; itemName: string; at: Vec2 };
  chestLocked: { at: Vec2 };
  doorOpened: { at: Vec2 };
  roomEntered: { roomIndex: number };
  bombDropped: { at: Vec2 };
  bombTick: { at: Vec2 };
  bombExploded: { at: Vec2; radius: number };
  bombDefused: { at: Vec2 };
  arrowFired: { at: Vec2 };
  iceCracked: { at: Vec2 };
  iceBroken: { at: Vec2 };
  enemySplit: { enemyId: string; at: Vec2 };
  chilled: { at: Vec2 };
  warmed: { at: Vec2 };
  wraithFaded: { at: Vec2 };
  wraithAppeared: { at: Vec2 };
  golemWindup: { at: Vec2 };
  golemSlam: { at: Vec2; radius: number };
  witherTick: { at: Vec2 };
  levelCleared: { levelId: string; timeMs: number };
}

type Handler<T> = (payload: T) => void;

export class EventBus<E extends object = GameEvents> {
  private handlers = new Map<keyof E, Set<Handler<never>>>();

  on<K extends keyof E>(type: K, handler: Handler<E[K]>): () => void {
    let set = this.handlers.get(type);
    if (!set) {
      set = new Set();
      this.handlers.set(type, set);
    }
    set.add(handler as Handler<never>);
    return () => this.off(type, handler);
  }

  off<K extends keyof E>(type: K, handler: Handler<E[K]>): void {
    this.handlers.get(type)?.delete(handler as Handler<never>);
  }

  emit<K extends keyof E>(type: K, payload: E[K]): void {
    const set = this.handlers.get(type);
    if (!set) return;
    for (const h of [...set]) (h as Handler<E[K]>)(payload);
  }

  clear(): void {
    this.handlers.clear();
  }
}
