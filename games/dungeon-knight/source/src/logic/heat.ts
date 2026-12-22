import type { Vec2 } from '../core/types';

export interface HeatSource extends Vec2 {
  radius: number;
}

/** True if `p` is warm: inside any heat source's radius (torches, braziers). */
export function isWarm(p: Vec2, sources: readonly HeatSource[]): boolean {
  return sources.some((s) => Math.hypot(p.x - s.x, p.y - s.y) <= s.radius);
}
