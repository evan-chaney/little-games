/**
 * Grid movement for the serpent boss, Snake style: the head steps one tile
 * at a time and every body segment moves into the tile ahead of it.
 * Pure data, no Phaser.
 */

export interface Cell {
  c: number;
  r: number;
}

export type Dir = 0 | 1 | 2 | 3; // right, down, left, up

export const DIRS: Record<Dir, Cell> = {
  0: { c: 1, r: 0 },
  1: { c: 0, r: 1 },
  2: { c: -1, r: 0 },
  3: { c: 0, r: -1 },
};

export interface SerpentState {
  /** Head first. Segments may share a cell (the coiled start). */
  cells: Cell[];
  dir: Dir;
  /** Steps taken, drives the chase / coil rhythm. */
  steps: number;
}

export function createSerpent(head: Cell, length: number, dir: Dir = 0): SerpentState {
  return { cells: Array.from({ length: length + 1 }, () => ({ ...head })), dir, steps: 0 };
}

const same = (a: Cell, b: Cell) => a.c === b.c && a.r === b.r;
const opposite = (d: Dir): Dir => ((d + 2) % 4) as Dir;

/** True if `cell` is taken by the body (the tail tip moves away, so it does not count). */
export function bodyBlocks(s: SerpentState, cell: Cell): boolean {
  for (let i = 0; i < s.cells.length - 1; i++) if (same(s.cells[i], cell)) return true;
  return false;
}

/**
 * Where the head is heading this step. The serpent alternates between
 * charging at the player and circling them at `coilRadius` tiles, which
 * wraps its body around them.
 */
export function serpentTarget(
  s: SerpentState,
  player: Cell,
  opts: { chaseSteps: number; coilSteps: number; coilRadius: number },
): Cell {
  const cycle = opts.chaseSteps + opts.coilSteps;
  if (s.steps % cycle < opts.chaseSteps) return player;
  const head = s.cells[0];
  // Aim a quarter turn ahead of the head's current angle around the player.
  const a = Math.atan2(head.r - player.r, head.c - player.c) + Math.PI / 2;
  return {
    c: player.c + Math.cos(a) * opts.coilRadius,
    r: player.r + Math.sin(a) * opts.coilRadius,
  };
}

/**
 * Picks the next direction: never straight back, never into a wall or its
 * own body; among the rest, the one that gets closest to `target`
 * (`jitter` in 0..1 breaks ties). Returns null when boxed in.
 */
export function chooseDir(
  s: SerpentState,
  target: Cell,
  isFree: (cell: Cell) => boolean,
  jitter: () => number = () => 0,
): Dir | null {
  const head = s.cells[0];
  let best: Dir | null = null;
  let bestScore = Infinity;
  for (const d of [0, 1, 2, 3] as Dir[]) {
    if (d === opposite(s.dir) && s.cells.length > 1 && !same(s.cells[0], s.cells[1])) continue;
    const next = { c: head.c + DIRS[d].c, r: head.r + DIRS[d].r };
    if (!isFree(next) || bodyBlocks(s, next)) continue;
    const score = Math.hypot(next.c - target.c, next.r - target.r) + jitter() * 0.5 + (d === s.dir ? -0.05 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

/** Moves the head one tile in `dir`; each segment takes the place of the one ahead. */
export function advance(s: SerpentState, dir: Dir): SerpentState {
  const head = s.cells[0];
  const next = { c: head.c + DIRS[dir].c, r: head.r + DIRS[dir].r };
  return { cells: [next, ...s.cells.slice(0, -1)], dir, steps: s.steps + 1 };
}

/** Boxed in: the tail becomes the head and the serpent slithers back out. */
export function reverse(s: SerpentState): SerpentState {
  const cells = [...s.cells].reverse();
  let dir = opposite(s.dir);
  if (cells.length > 1 && !same(cells[0], cells[1])) {
    const dc = cells[0].c - cells[1].c;
    const dr = cells[0].r - cells[1].r;
    dir = (dc > 0 ? 0 : dc < 0 ? 2 : dr > 0 ? 1 : 3) as Dir;
  }
  return { cells, dir, steps: s.steps };
}

/** One full step: choose, then advance (or turn around when trapped). */
export function stepSerpent(
  s: SerpentState,
  target: Cell,
  isFree: (cell: Cell) => boolean,
  jitter?: () => number,
): SerpentState {
  const d = chooseDir(s, target, isFree, jitter);
  if (d !== null) return advance(s, d);
  const back = reverse(s);
  const d2 = chooseDir(back, target, isFree, jitter);
  return d2 !== null ? advance(back, d2) : back;
}

/** Step time shrinks as the boss loses health. */
export function serpentStepMs(hp: number, maxHp: number, slowMs: number, fastMs: number): number {
  const t = Math.max(0, Math.min(1, hp / maxHp));
  return Math.round(fastMs + (slowMs - fastMs) * t);
}
