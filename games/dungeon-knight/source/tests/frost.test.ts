import { describe, expect, it } from 'vitest';
import '../src/content/data';
import { attacks, enemies, tiles } from '../src/core/registries';
import { LEVEL_ORDER, levels } from '../src/content/levels';
import { parseLevel, tileAt } from '../src/level/LevelLoader';
import { behindPoint, doorLanes, golemPhase, ringTiles } from '../src/logic/frostBoss';
import { isWarm } from '../src/logic/heat';
import { CHILL, addEffect, hasEffect, removeEffect, speedMultiplier } from '../src/logic/statusEffects';

describe('chill', () => {
  const chill = attacks.get('frostArrow').applies!;

  it('frost arrows and the golem slam chill; chill slows to 60% for 5 s', () => {
    expect(chill.id).toBe(CHILL);
    expect(attacks.get('golemSlam').applies?.id).toBe(CHILL);
    expect(chill.remainingMs).toBe(5000);
    expect(speedMultiplier([chill])).toBeCloseTo(0.6);
  });

  it('a second hit refreshes chill instead of stacking', () => {
    let list = addEffect([], { ...chill, remainingMs: 1200 });
    list = addEffect(list, chill);
    expect(list.filter((e) => e.id === CHILL)).toHaveLength(1);
    expect(list[0].remainingMs).toBe(5000);
    expect(speedMultiplier(list)).toBeCloseTo(0.6);
  });

  it('warmth cures it', () => {
    const list = removeEffect(addEffect([], chill), CHILL);
    expect(hasEffect(list, CHILL)).toBe(false);
  });

  it('isWarm checks every heat source radius', () => {
    const heat = [{ x: 100, y: 100, radius: 30 }, { x: 300, y: 50, radius: 26 }];
    expect(isWarm({ x: 120, y: 110 }, heat)).toBe(true);
    expect(isWarm({ x: 300, y: 75 }, heat)).toBe(true);
    expect(isWarm({ x: 200, y: 100 }, heat)).toBe(false);
  });
});

describe('ice wraith', () => {
  it('reappears behind the knight', () => {
    const p = behindPoint({ x: 100, y: 100 }, 0, 22, () => true)!;
    expect(p.x).toBeCloseTo(78);
    expect(p.y).toBeCloseTo(100);
  });

  it('falls back to the side, then the front, when behind is a wall', () => {
    const side = behindPoint({ x: 100, y: 100 }, 0, 22, (q) => q.x > 90)!;
    expect(side.x).toBeCloseTo(100);
    const front = behindPoint({ x: 100, y: 100 }, 0, 22, (q) => q.x > 110)!;
    expect(front.x).toBeCloseTo(122);
    expect(behindPoint({ x: 0, y: 0 }, 0, 22, () => false)).toBeNull();
  });

  it('floats (ignores ice) and is fragile', () => {
    expect(enemies.get('wraith').floats).toBe(true);
    expect(enemies.get('wraith').hp).toBe(2);
  });
});

describe('frost golem', () => {
  it('changes phase at 2/3 and 1/3 health', () => {
    expect(golemPhase(12, 12)).toBe(0);
    expect(golemPhase(9, 12)).toBe(0);
    expect(golemPhase(8, 12)).toBe(1);
    expect(golemPhase(5, 12)).toBe(1);
    expect(golemPhase(4, 12)).toBe(2);
  });

  it('ring tiles cover a rectangle border exactly once', () => {
    const ring0 = ringTiles(1, 1, 14, 8, 0);
    expect(ring0).toHaveLength(14 * 2 + 6 * 2);
    expect(new Set(ring0.map((t) => `${t.c},${t.r}`)).size).toBe(ring0.length);
    expect(ringTiles(1, 1, 14, 8, 1)).toHaveLength(12 * 2 + 4 * 2);
    expect(ringTiles(1, 1, 3, 3, 2)).toEqual([]);
  });

  it('is a boss whose slam cannot be blocked', () => {
    expect(enemies.get('golem').boss).toBe(true);
    expect(attacks.get('golemSlam').blockable).toBe(false);
  });

  // Simulate both shatters in every golem arena: every door must still reach
  // the middle of the room over solid ground.
  for (const id of LEVEL_ORDER) {
    const level = parseLevel(levels.get(id), 16);
    for (const g of level.spawns.filter((s) => s.kind === 'enemy' && s.params.enemy === 'golem')) {
      it(`${id}: the arena stays connected to its doors after both shatters`, () => {
        const room = level.rooms[g.roomIndex];
        const c0 = room.x / 16 + 1;
        const r0 = room.y / 16 + 1;
        const c1 = (room.x + room.w) / 16 - 2;
        const r1 = (room.y + room.h) / 16 - 2;
        const doors = level.spawns
          .filter((s) => s.kind === 'door' && s.roomIndex === g.roomIndex)
          .map((s) => ({ c: s.col, r: s.row }));
        expect(doors.length).toBeGreaterThan(0);
        const lanes = doorLanes(c0, r0, c1, r1, doors);
        const water = new Set([0, 1].flatMap((ring) => ringTiles(c0, r0, c1, r1, ring).map((t) => `${t.c},${t.r}`)));
        const props = new Set(level.spawns.filter((s) => s.kind === 'brazier').map((s) => `${s.col},${s.row}`));
        const walk = (c: number, r: number) => {
          const k = `${c},${r}`;
          if (props.has(k)) return false;
          if (water.has(k) && !lanes.has(k)) return false;
          const t = tileAt(level, c, r);
          return !!t && !tiles.get(t).solid;
        };
        for (const d of doors) {
          const seen = new Set([`${d.c},${d.r}`]);
          const stack = [[d.c, d.r]];
          while (stack.length) {
            const [c, r] = stack.pop()!;
            for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const k = `${c + dc},${r + dr}`;
              if (seen.has(k)) continue;
              if (!walk(c + dc, r + dr)) continue;
              seen.add(k);
              stack.push([c + dc, r + dr]);
            }
          }
          const mid = `${Math.floor((c0 + c1) / 2)},${Math.floor((r0 + r1) / 2)}`;
          expect(seen.has(mid), `door ${d.c},${d.r}`).toBe(true);
        }
        // No brazier stands on a ring that shatters.
        for (const p of props) {
          const [c, r] = p.split(',').map(Number);
          if (c >= c0 && c <= c1 && r >= r0 && r <= r1) expect(water.has(p), `brazier ${p}`).toBe(false);
        }
      });
    }
  }
});

describe('frost levels keep you warm', () => {
  for (const id of LEVEL_ORDER) {
    const level = parseLevel(levels.get(id), 16);
    const chillers = level.spawns.filter(
      (s) => s.kind === 'enemy' && ['frostArcher', 'golem'].includes(s.params.enemy as string),
    );
    if (!chillers.length) continue;
    it(`${id}: every room with a chilling enemy has a brazier`, () => {
      const warmRooms = new Set(level.spawns.filter((s) => s.kind === 'brazier').map((s) => s.roomIndex));
      for (const s of chillers) expect(warmRooms.has(s.roomIndex), `${String(s.params.enemy)} in room ${s.roomIndex}`).toBe(true);
    });
  }
});
