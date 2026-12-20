import { describe, expect, it } from 'vitest';
import { bombFuse } from '../src/logic/bombFuse';

const cfg = { fuseMs: 6000, revolutions: 2, ticksPerRevolution: 12 };

describe('bombFuse', () => {
  it('starts at 12 o clock, not exploded', () => {
    expect(bombFuse(0, cfg)).toMatchObject({ handAngle: 0, tick: 0, revolutionsCompleted: 0, exploded: false });
  });

  it('advances in discrete ticks (250 ms each)', () => {
    expect(bombFuse(249, cfg).tick).toBe(0);
    expect(bombFuse(250, cfg).tick).toBe(1);
    expect(bombFuse(250, cfg).handAngle).toBeCloseTo(Math.PI / 6);
    expect(bombFuse(1500, cfg).handAngle).toBeCloseTo(Math.PI); // 6 o'clock
  });

  it('does not explode at the first pass over 12 o clock', () => {
    const s = bombFuse(3000, cfg);
    expect(s.handAngle).toBe(0);
    expect(s.revolutionsCompleted).toBe(1);
    expect(s.exploded).toBe(false);
  });

  it('explodes exactly when the second revolution completes', () => {
    expect(bombFuse(5999, cfg).exploded).toBe(false);
    const s = bombFuse(6000, cfg);
    expect(s.revolutionsCompleted).toBe(2);
    expect(s.exploded).toBe(true);
    expect(s.handAngle).toBe(0);
  });

  it('stays exploded and clamps afterwards', () => {
    const s = bombFuse(60000, cfg);
    expect(s.exploded).toBe(true);
    expect(s.revolutionsCompleted).toBe(2);
  });

  it('respects other configs', () => {
    const c = { fuseMs: 4000, revolutions: 1, ticksPerRevolution: 8 };
    expect(bombFuse(3999, c).exploded).toBe(false);
    expect(bombFuse(4000, c).exploded).toBe(true);
  });
});
