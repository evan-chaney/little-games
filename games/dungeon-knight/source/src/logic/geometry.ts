import type { Direction, Vec2 } from '../core/types';

/** Screen-space angle (radians): right = 0, down = PI/2. */
export function directionToAngle(dir: Direction): number {
  switch (dir) {
    case 'right':
      return 0;
    case 'down':
      return Math.PI / 2;
    case 'left':
      return Math.PI;
    case 'up':
      return -Math.PI / 2;
  }
}

export function angleDiff(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

/**
 * True when `target` lies within an arc of `arcDeg` degrees centred on
 * `facingAngle`, as seen from `origin`. A target on top of the origin
 * counts as inside.
 */
export function inArc(origin: Vec2, facingAngle: number, target: Vec2, arcDeg: number): boolean {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  if (dx * dx + dy * dy < 1e-6) return true;
  const angle = Math.atan2(dy, dx);
  return angleDiff(angle, facingAngle) <= (arcDeg * Math.PI) / 360 + 1e-9;
}

export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Dominant-axis direction of a vector (used for facing). */
export function vectorToDirection(x: number, y: number, fallback: Direction): Direction {
  if (Math.abs(x) < 1e-6 && Math.abs(y) < 1e-6) return fallback;
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'right' : 'left';
  return y > 0 ? 'down' : 'up';
}
