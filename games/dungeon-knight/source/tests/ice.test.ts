import { describe, expect, it } from 'vitest';
import '../src/content/data';
import { enemies, tiles } from '../src/core/registries';
import { createCrackedIce, updateCrackedIce } from '../src/logic/crackedIce';
import { glide } from '../src/logic/ice';

describe('ice', () => {
  it('normal floor applies the wanted velocity at once', () => {
    expect(glide({ x: 50, y: 0 }, { x: 0, y: 80 }, 16, false)).toEqual({ x: 0, y: 80 });
  });

  it('ice eases toward the wanted velocity, keeping momentum', () => {
    const v = glide({ x: 80, y: 0 }, { x: 0, y: 0 }, 16, true, 420);
    expect(v.x).toBeGreaterThan(70);
    expect(v.x).toBeLessThan(80);
  });

  it('a slide on ice eventually stops, and is frame-rate independent', () => {
    const slide = (dt: number) => {
      let v = { x: 80, y: 0 };
      let x = 0;
      for (let t = 0; t < 3000; t += dt) {
        v = glide(v, { x: 0, y: 0 }, dt, true, 420);
        x += (v.x * dt) / 1000;
      }
      return { x, v };
    };
    const a = slide(16);
    const b = slide(8);
    expect(a.v.x).toBe(0);
    expect(Math.abs(a.x - b.x)).toBeLessThan(1.5);
    // Roughly speed * glide time: a long slide.
    expect(a.x).toBeGreaterThan(25);
  });

  it('registers ice, cracked ice and water tiles', () => {
    expect(tiles.get('ice')).toMatchObject({ solid: false, slippery: true });
    expect(tiles.get('crackedIce')).toMatchObject({ solid: false, breaksInto: 'water' });
    expect(tiles.get('water').solid).toBe(true);
  });
});

describe('cracked ice', () => {
  it('does not crack while stood on, cracks when left, breaks crackMs later', () => {
    const s = createCrackedIce();
    expect(updateCrackedIce(s, '3,3', 0, 450)).toEqual({ started: [], broken: [] });
    expect(updateCrackedIce(s, '3,3', 5000, 450)).toEqual({ started: [], broken: [] });
    expect(updateCrackedIce(s, '4,3', 5100, 450)).toEqual({ started: ['3,3'], broken: [] });
    expect(updateCrackedIce(s, '4,3', 5400, 450).broken).toEqual([]);
    expect(updateCrackedIce(s, '4,3', 5550, 450).broken).toEqual(['3,3']);
  });

  it('stepping off onto solid ground still cracks the tile', () => {
    const s = createCrackedIce();
    updateCrackedIce(s, '1,1', 0, 450);
    expect(updateCrackedIce(s, null, 100, 450).started).toEqual(['1,1']);
    expect(updateCrackedIce(s, null, 600, 450).broken).toEqual(['1,1']);
  });

  it('never breaks under the knight, even if they step back onto a cracking tile', () => {
    const s = createCrackedIce();
    updateCrackedIce(s, '1,1', 0, 450);
    updateCrackedIce(s, '2,1', 100, 450); // 1,1 starts cracking
    updateCrackedIce(s, '1,1', 200, 450); // back on it
    // 2,1 was left at 200 and breaks; 1,1 is overdue but waits for the knight to leave.
    expect(updateCrackedIce(s, '1,1', 1000, 450).broken).toEqual(['2,1']);
    expect(updateCrackedIce(s, '1,1', 2000, 450).broken).toEqual([]);
    expect(updateCrackedIce(s, null, 2100, 450).broken).toEqual(['1,1']);
  });
});

describe('frost slime', () => {
  it('splits into two small slimes, which do not split again', () => {
    const big = enemies.get('slime');
    expect(big.splitInto).toEqual({ enemy: 'slimeSmall', count: 2 });
    expect(enemies.get('slimeSmall').splitInto).toBeUndefined();
    expect(enemies.get('slimeSmall').hp).toBeLessThan(big.hp);
  });
});
