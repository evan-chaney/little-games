import type { Vec2 } from '../core/types';

export interface ViewRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface EdgeIndicator {
  /** Position relative to the view's top-left corner. */
  x: number;
  y: number;
  /** Radians, right = 0, down = PI/2. */
  angle: number;
}

/**
 * Where to draw an off-screen pointer for `target`: on the border of `view`
 * (inset by `inset` pixels), along the line from the view centre to the
 * target. Returns null when the target is inside the view.
 */
export function edgeIndicator(view: ViewRect, target: Vec2, inset: number): EdgeIndicator | null {
  if (
    target.x >= view.x && target.x <= view.x + view.width &&
    target.y >= view.y && target.y <= view.y + view.height
  ) {
    return null;
  }
  const hw = view.width / 2;
  const hh = view.height / 2;
  const dx = target.x - (view.x + hw);
  const dy = target.y - (view.y + hh);
  const tx = dx === 0 ? Infinity : (hw - inset) / Math.abs(dx);
  const ty = dy === 0 ? Infinity : (hh - inset) / Math.abs(dy);
  const t = Math.min(tx, ty);
  return { x: hw + dx * t, y: hh + dy * t, angle: Math.atan2(dy, dx) };
}

/** Whether the "remaining enemies" pointers should be showing. */
export function showEnemyIndicators(remaining: number, maxEnemies: number): boolean {
  return remaining > 0 && remaining <= maxEnemies;
}
