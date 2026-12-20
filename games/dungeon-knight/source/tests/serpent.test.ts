import { describe, expect, it } from 'vitest';
import {
  type Cell,
  advance,
  bodyBlocks,
  chooseDir,
  createSerpent,
  serpentStepMs,
  serpentTarget,
  stepSerpent,
} from '../src/logic/serpent';

// A 14 x 8 open arena (cols 1..14, rows 1..8), like a room interior.
const free = (c: Cell) => c.c >= 1 && c.c <= 14 && c.r >= 1 && c.r <= 8;
const opts = { chaseSteps: 6, coilSteps: 10, coilRadius: 2.5 };

describe('serpent movement', () => {
  it('starts coiled on one tile and uncoils as it moves', () => {
    let s = createSerpent({ c: 7, r: 4 }, 5);
    expect(s.cells).toHaveLength(6);
    for (let i = 0; i < 5; i++) s = stepSerpent(s, { c: 14, r: 4 }, free);
    const keys = new Set(s.cells.map((c) => `${c.c},${c.r}`));
    expect(keys.size).toBe(6);
  });

  it('moves one tile per step and the body follows the head', () => {
    let s = createSerpent({ c: 3, r: 3 }, 4);
    for (let i = 0; i < 20; i++) {
      const before = s.cells;
      s = stepSerpent(s, { c: 12, r: 7 }, free);
      const h = s.cells[0];
      expect(Math.abs(h.c - before[0].c) + Math.abs(h.r - before[0].r)).toBe(1);
      for (let j = 1; j < s.cells.length; j++) expect(s.cells[j]).toEqual(before[j - 1]);
    }
  });

  it('never enters walls or its own body', () => {
    let s = createSerpent({ c: 7, r: 4 }, 10);
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 500; i++) {
      const player = { c: 1 + (i % 14), r: 1 + ((i * 3) % 8) };
      const target = serpentTarget(s, player, opts);
      const next = stepSerpent(s, target, free, rnd);
      for (const c of next.cells) expect(free(c)).toBe(true);
      const head = next.cells[0];
      const moved = next.cells.length === s.cells.length && next.cells[1] && next.cells[1].c === s.cells[0].c && next.cells[1].r === s.cells[0].r;
      if (moved) expect(bodyBlocks(s, head)).toBe(false);
      s = next;
    }
  });

  it('never reverses straight back into its neck', () => {
    let s = createSerpent({ c: 7, r: 4 }, 3);
    s = advance(advance(s, 0), 0); // heading right
    expect(chooseDir(s, { c: 1, r: 4 }, free)).not.toBe(2);
  });

  it('turns around through its tail when boxed in', () => {
    // Head in a dead-end corridor one tile wide.
    const corridor = (c: Cell) => c.r === 1 && c.c >= 1 && c.c <= 6;
    let s = createSerpent({ c: 1, r: 1 }, 2);
    for (let i = 0; i < 5; i++) s = stepSerpent(s, { c: 6, r: 1 }, corridor);
    expect(s.cells[0]).toEqual({ c: 6, r: 1 });
    s = stepSerpent(s, { c: 6, r: 1 }, corridor);
    // Old tail end is now the head, moving left.
    expect(s.cells[0].c).toBeLessThan(6);
    for (const c of s.cells) expect(corridor(c)).toBe(true);
  });

  it('alternates chasing the player with circling them', () => {
    const s = createSerpent({ c: 2, r: 4 }, 3);
    const p = { c: 8, r: 4 };
    expect(serpentTarget({ ...s, steps: 0 }, p, opts)).toEqual(p);
    const coil = serpentTarget({ ...s, steps: 7 }, p, opts);
    expect(Math.hypot(coil.c - p.c, coil.r - p.r)).toBeCloseTo(2.5);
  });

  it('coils around a stationary player', () => {
    let s = createSerpent({ c: 2, r: 2 }, 10);
    const p = { c: 7, r: 4 };
    const sides = new Set<string>();
    for (let i = 0; i < 60; i++) {
      s = stepSerpent(s, serpentTarget(s, p, opts), free);
      const h = s.cells[0];
      sides.add(`${Math.sign(h.c - p.c)},${Math.sign(h.r - p.r)}`);
    }
    // It has been above, below, left and right of the player.
    const has = (dx: number, dy: number) => [...sides].some((k) => {
      const [x, y] = k.split(',').map(Number);
      return (dx === 0 || x === dx) && (dy === 0 || y === dy);
    });
    expect(has(1, 0) && has(-1, 0) && has(0, 1) && has(0, -1)).toBe(true);
  });

  it('speeds up as it loses health', () => {
    expect(serpentStepMs(16, 16, 300, 190)).toBe(300);
    expect(serpentStepMs(0, 16, 300, 190)).toBe(190);
    expect(serpentStepMs(8, 16, 300, 190)).toBe(245);
  });
});
