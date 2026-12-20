import { describe, expect, it } from 'vitest';
import '../src/content/data';
import { LEVEL_ORDER, levels, nextLevelId } from '../src/content/levels';
import { enemies, items, tiles } from '../src/core/registries';
import { groupAdjacent, parseLevel, tileAt } from '../src/level/LevelLoader';
import type { ParsedLevel } from '../src/level/types';

describe('level order', () => {
  it('has four levels and links each to the next', () => {
    expect(LEVEL_ORDER).toEqual(['crypt', 'catacombs', 'vault', 'lair']);
    expect(nextLevelId('crypt')).toBe('catacombs');
    expect(nextLevelId('catacombs')).toBe('vault');
    expect(nextLevelId('vault')).toBe('lair');
    expect(nextLevelId('lair')).toBeNull();
  });

  it('each level is larger than the one before', () => {
    const sizes = LEVEL_ORDER.map((id) => parseLevel(levels.get(id), 16).rooms.length);
    for (let i = 1; i < sizes.length; i++) expect(sizes[i]).toBeGreaterThan(sizes[i - 1]);
  });
});

/** Floor tiles a player can walk on (chests are solid props). */
function walkable(level: ParsedLevel): Set<string> {
  const chests = new Set(level.spawns.filter((s) => s.kind === 'chest').map((s) => `${s.col},${s.row}`));
  const player = level.spawns.find((s) => s.kind === 'player')!;
  const seen = new Set<string>([`${player.col},${player.row}`]);
  const stack = [[player.col, player.row]];
  while (stack.length) {
    const [c, r] = stack.pop()!;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${c + dc},${r + dr}`;
      if (seen.has(k) || chests.has(k) || tileAt(level, c + dc, r + dr) !== 'floor') continue;
      seen.add(k);
      stack.push([c + dc, r + dr]);
    }
  }
  return seen;
}

for (const id of LEVEL_ORDER) {
  const def = levels.get(id);
  const level = parseLevel(def, 16);

  describe(`level: ${def.name}`, () => {
    it('has the expected roster and pickups', () => {
      const counts: Record<string, number> = {};
      for (const s of level.spawns) {
        const key = s.kind === 'enemy' ? `enemy:${String(s.params.enemy)}` : s.kind;
        counts[key] = (counts[key] ?? 0) + 1;
      }
      for (const [key, n] of Object.entries(def.expected ?? {})) expect(counts[key] ?? 0, key).toBe(n);
    });

    it('references only registered content', () => {
      for (const t of level.tiles) expect(tiles.has(t)).toBe(true);
      for (const s of level.spawns) {
        if (s.kind === 'enemy') expect(enemies.has(s.params.enemy as string)).toBe(true);
        if (s.kind === 'chest') expect(items.has(s.params.contains as string)).toBe(true);
      }
    });

    it('every door connects exactly two rooms (no doors into walls or void)', () => {
      const groups = groupAdjacent(level.spawns.filter((s) => s.kind === 'door'));
      expect(groups.length).toBeGreaterThanOrEqual(level.rooms.length - 1);
      for (const g of groups) {
        expect(new Set(g.map((s) => s.roomIndex)).size, `door at ${g[0].col},${g[0].row}`).toBe(2);
        expect(g.length).toBe(4);
      }
    });

    it('every torch hangs on a wall face (floor directly below it)', () => {
      for (const s of level.spawns.filter((sp) => sp.kind === 'torch')) {
        expect(tileAt(level, s.col, s.row), `torch at ${s.col},${s.row}`).toBe('wall');
        expect(tileAt(level, s.col, s.row + 1), `torch at ${s.col},${s.row}`).toBe('floor');
      }
    });

    it('every enemy, key and chest can be reached on foot from the start', () => {
      const reach = walkable(level);
      for (const s of level.spawns) {
        const at = `${s.kind} at ${s.col},${s.row}`;
        if (s.kind === 'enemy' || s.kind === 'key' || s.kind === 'door') {
          expect(reach.has(`${s.col},${s.row}`), at).toBe(true);
        }
        if (s.kind === 'chest') {
          const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => reach.has(`${s.col + dc},${s.row + dr}`));
          expect(n, at).toBe(true);
        }
      }
    });

    it('bosses fight in an open room (no walls for the serpent to get stuck on)', () => {
      for (const s of level.spawns.filter((sp) => sp.kind === 'enemy' && enemies.get(sp.params.enemy as string).boss)) {
        const r = level.rooms[s.roomIndex];
        for (let c = r.x / 16 + 1; c < (r.x + r.w) / 16 - 1; c++) {
          for (let row = r.y / 16 + 1; row < (r.y + r.h) / 16 - 1; row++) {
            expect(tileAt(level, c, row), `boss room tile ${c},${row}`).toBe('floor');
          }
        }
      }
    });

    it('big enemies have room to stand and patrol', () => {
      for (const s of level.spawns.filter((sp) => sp.kind === 'enemy')) {
        const size = enemies.get(s.params.enemy as string).size;
        const tw = size[0] / 16;
        const th = size[1] / 16;
        const path = (s.params.waypoints as [number, number][] | undefined) ?? [[0, 0]];
        for (const [oc, or] of path) {
          for (let dc = 0; dc < tw; dc++) {
            for (let dr = 0; dr < th; dr++) {
              const c = s.col + oc + dc;
              const r = s.row + or + dr;
              expect(tileAt(level, c, r), `${String(s.params.enemy)} footprint ${c},${r}`).toBe('floor');
            }
          }
        }
      }
    });
  });
}
