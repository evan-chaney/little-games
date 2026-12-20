import { describe, expect, it } from 'vitest';
import { edgeIndicator, showEnemyIndicators } from '../src/logic/indicator';

const view = { x: 100, y: 50, width: 256, height: 160 };

describe('edgeIndicator', () => {
  it('hides when the target is on screen', () => {
    expect(edgeIndicator(view, { x: 200, y: 100 }, 6)).toBeNull();
    expect(edgeIndicator(view, { x: 100, y: 50 }, 6)).toBeNull();
  });

  it('pins to the right edge for a target due east', () => {
    const r = edgeIndicator(view, { x: 1000, y: 130 }, 6)!;
    expect(r.x).toBeCloseTo(250);
    expect(r.y).toBeCloseTo(80);
    expect(r.angle).toBeCloseTo(0);
  });

  it('pins to the top edge for a target due north', () => {
    const r = edgeIndicator(view, { x: 228, y: -500 }, 6)!;
    expect(r.x).toBeCloseTo(128);
    expect(r.y).toBeCloseTo(6);
    expect(r.angle).toBeCloseTo(-Math.PI / 2);
  });

  it('stays inside the inset box for diagonal targets', () => {
    for (const t of [{ x: -900, y: -900 }, { x: 900, y: 700 }, { x: 0, y: 400 }, { x: 600, y: 0 }]) {
      const r = edgeIndicator(view, t, 6)!;
      expect(r.x).toBeGreaterThanOrEqual(6 - 1e-9);
      expect(r.x).toBeLessThanOrEqual(250 + 1e-9);
      expect(r.y).toBeGreaterThanOrEqual(6 - 1e-9);
      expect(r.y).toBeLessThanOrEqual(154 + 1e-9);
      // On the border: touching at least one inset edge.
      const onEdge = [r.x - 6, 250 - r.x, r.y - 6, 154 - r.y].some((d) => Math.abs(d) < 1e-6);
      expect(onEdge).toBe(true);
    }
  });
});

describe('showEnemyIndicators', () => {
  it('shows only for 1..max remaining', () => {
    expect(showEnemyIndicators(0, 3)).toBe(false);
    expect(showEnemyIndicators(1, 3)).toBe(true);
    expect(showEnemyIndicators(3, 3)).toBe(true);
    expect(showEnemyIndicators(4, 3)).toBe(false);
  });
});
