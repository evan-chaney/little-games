import { describe, expect, it } from 'vitest';
import '../src/content/data';
import { levels } from '../src/content/levels';
import { enemies, items, tiles } from '../src/core/registries';
import { groupAdjacent, parseLevel, roomAt, tileAt } from '../src/level/LevelLoader';

const level = parseLevel(levels.get('crypt'), 16);
const count = (kind: string, param?: [string, unknown]) =>
  level.spawns.filter((s) => s.kind === kind && (!param || s.params[param[0]] === param[1])).length;

describe('The Crypt', () => {
  it('has 5-7 rooms on a 5x3 grid', () => {
    expect(level.slotCols).toBe(5);
    expect(level.slotRows).toBe(3);
    expect(level.rooms.length).toBeGreaterThanOrEqual(5);
    expect(level.rooms.length).toBeLessThanOrEqual(7);
  });

  it('has the GDD roster and pickups', () => {
    expect(count('player')).toBe(1);
    expect(count('enemy', ['enemy', 'zombie'])).toBe(6);
    expect(count('enemy', ['enemy', 'spider'])).toBe(4);
    expect(count('enemy', ['enemy', 'mecha'])).toBe(1);
    expect(count('key')).toBe(5);
    expect(count('chest')).toBe(5);
  });

  it('references only registered content', () => {
    for (const t of level.tiles) expect(tiles.has(t)).toBe(true);
    for (const s of level.spawns) {
      if (s.kind === 'enemy') expect(enemies.has(s.params.enemy as string)).toBe(true);
      if (s.kind === 'chest') expect(items.has(s.params.contains as string)).toBe(true);
    }
  });

  it('every door tile connects two rooms (groups span a room boundary)', () => {
    const groups = groupAdjacent(level.spawns.filter((s) => s.kind === 'door'));
    expect(groups.length).toBe(6);
    for (const g of groups) {
      const roomsInGroup = new Set(g.map((s) => s.roomIndex));
      expect(roomsInGroup.size).toBe(2);
    }
  });

  it('door tiles are walkable floor, torches sit on walls', () => {
    for (const s of level.spawns) {
      const t = tileAt(level, s.col, s.row);
      if (s.kind === 'torch') expect(t).toBe('wall');
      else expect(t).toBe('floor');
    }
  });

  it('every torch hangs on a wall face (floor directly below it)', () => {
    for (const s of level.spawns.filter((sp) => sp.kind === 'torch')) {
      expect(tileAt(level, s.col, s.row + 1), `torch at ${s.col},${s.row}`).toBe('floor');
    }
  });

  it('the mecha is in the final (east-most) room', () => {
    const mecha = level.spawns.find((s) => s.params.enemy === 'mecha')!;
    const room = level.rooms[mecha.roomIndex];
    expect(room.slotCol).toBe(4);
    expect(roomAt(level, mecha.x, mecha.y)).toBe(mecha.roomIndex);
  });

  it('every room is reachable from the start through doors', () => {
    const groups = groupAdjacent(level.spawns.filter((s) => s.kind === 'door'));
    const edges = groups.map((g) => [...new Set(g.map((s) => s.roomIndex))]);
    const start = level.spawns.find((s) => s.kind === 'player')!.roomIndex;
    const seen = new Set([start]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const [a, b] of edges) {
        if (seen.has(a) !== seen.has(b)) {
          seen.add(a);
          seen.add(b);
          grew = true;
        }
      }
    }
    expect(seen.size).toBe(level.rooms.length);
  });
});
