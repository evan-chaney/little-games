/**
 * Pure rules for Act II's enemies: the ice wraith's ambush point and the
 * Frost Golem's phases and arena rings.
 */
import type { Vec2 } from '../core/types';

/**
 * Where the wraith reappears: `distance` px behind the knight (opposite the
 * way they face). Falls back to their sides, then in front, when that spot
 * is not floor (`isFloor`). Returns null if nothing fits.
 */
export function behindPoint(
  knight: Vec2,
  facingAngle: number,
  distance: number,
  isFloor: (p: Vec2) => boolean,
): Vec2 | null {
  for (const turn of [Math.PI, Math.PI / 2, -Math.PI / 2, 0]) {
    const a = facingAngle + turn;
    const p = { x: knight.x + Math.cos(a) * distance, y: knight.y + Math.sin(a) * distance };
    if (isFloor(p)) return p;
  }
  return null;
}

/**
 * Tiles that must stay solid ground so every door stays reachable: the two
 * tiles leading inward from each door tile. `doors` are door tile coords on
 * the room's walls (cols c0-1 / c1+1, rows r0-1 / r1+1).
 */
export function doorLanes(
  c0: number,
  r0: number,
  c1: number,
  r1: number,
  doors: readonly { c: number; r: number }[],
): Set<string> {
  const out = new Set<string>();
  for (const d of doors) {
    const dir = d.r < r0 ? [0, 1] : d.r > r1 ? [0, -1] : d.c < c0 ? [1, 0] : d.c > c1 ? [-1, 0] : null;
    if (!dir) continue;
    for (let i = 1; i <= 2; i++) out.add(`${d.c + dir[0] * i},${d.r + dir[1] * i}`);
  }
  return out;
}

/** 0 at full health, 1 at or below 2/3, 2 at or below 1/3. */
export function golemPhase(hp: number, maxHp: number): 0 | 1 | 2 {
  if (hp <= maxHp / 3) return 2;
  if (hp <= (maxHp * 2) / 3) return 1;
  return 0;
}

/**
 * Tiles of ring `ring` of a room interior (0 = the tiles touching the
 * walls, 1 = the next ring in). Interior spans cols c0..c1, rows r0..r1
 * inclusive.
 */
export function ringTiles(c0: number, r0: number, c1: number, r1: number, ring: number): { c: number; r: number }[] {
  const a = c0 + ring;
  const b = c1 - ring;
  const top = r0 + ring;
  const bottom = r1 - ring;
  if (a > b || top > bottom) return [];
  const out: { c: number; r: number }[] = [];
  for (let c = a; c <= b; c++) {
    out.push({ c, r: top });
    if (bottom !== top) out.push({ c, r: bottom });
  }
  for (let r = top + 1; r < bottom; r++) {
    out.push({ c: a, r });
    if (b !== a) out.push({ c: b, r });
  }
  return out;
}
