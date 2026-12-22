import { TUNING } from '../config/tuning';

/**
 * Velocity on a slippery floor: eases from `current` toward `wanted` with
 * time constant `glideMs`, so bodies drift and overshoot. On normal floor
 * (`slippery` false) the wanted velocity applies at once.
 */
export function glide(
  current: { x: number; y: number },
  wanted: { x: number; y: number },
  dtMs: number,
  slippery: boolean,
  glideMs: number = TUNING.ice.glideMs,
): { x: number; y: number } {
  if (!slippery) return { x: wanted.x, y: wanted.y };
  const k = 1 - Math.exp(-dtMs / glideMs);
  let x = current.x + (wanted.x - current.x) * k;
  let y = current.y + (wanted.y - current.y) * k;
  if (wanted.x === 0 && wanted.y === 0 && Math.hypot(x, y) < TUNING.ice.stopSpeed) {
    x = 0;
    y = 0;
  }
  return { x, y };
}
