import { describe, expect, it } from 'vitest';
import '../src/content/data';
import { ACTS, LEVEL_ORDER, actOf, levels, nextLevelId } from '../src/content/levels';
import { enemies, items, tiles } from '../src/core/registries';
import { groupAdjacent, parseLevel, tileAt } from '../src/level/LevelLoader';
import type { ParsedLevel } from '../src/level/types';

describe('level order', () => {
  it('groups levels into acts and links each level to the next, across acts', () => {
    expect(ACTS.map((a) => a.id)).toEqual(['crypt', 'frost']);
    expect(ACTS[0].levels).toEqual(['crypt', 'catacombs', 'vault', 'lair']);
    expect(ACTS[1].levels).toEqual(['frostGate', 'shatteredHalls', 'rimeVault', 'golemsHollow']);
    expect(LEVEL_ORDER).toEqual(ACTS.flatMap((a) => a.levels));
    expect(nextLevelId('crypt')).toBe('catacombs');
    expect(nextLevelId('lair')).toBe('frostGate');
    expect(nextLevelId('frostGate')).toBe('shatteredHalls');
    expect(nextLevelId(LEVEL_ORDER[LEVEL_ORDER.length - 1])).toBeNull();
    expect(actOf('shatteredHalls')?.id).toBe('frost');
  });

  it('each level is larger than the one before it in its act', () => {
    for (const act of ACTS) {
      const sizes = act.levels.map((id) => parseLevel(levels.get(id), 16).rooms.length);
      for (let i = 1; i < sizes.length; i++) expect(sizes[i], `${act.id} level ${i + 1}`).toBeGreaterThan(sizes[i - 1]);
    }
  });

  it('every act has one theme', () => {
    for (const act of ACTS) {
      const themes = new Set(act.levels.map((id) => levels.get(id).theme ?? 'crypt'));
      expect(themes.size, act.id).toBe(1);
    }
    expect(levels.get('frostGate').theme).toBe('frost');
  });
});

const open = (level: ParsedLevel, c: number, r: number) => {
  const id = tileAt(level, c, r);
  return id !== undefined && !tiles.get(id).solid;
};

/** Solid props that stand on floor tiles. */
const PROPS = ['chest', 'brazier'];

/**
 * Tiles a player can reach on foot from the start without ever stepping on
 * cracked ice (chests are solid props). Cracked ice must only be a shortcut.
 */
function walkable(level: ParsedLevel): Set<string> {
  const chests = new Set(level.spawns.filter((s) => PROPS.includes(s.kind)).map((s) => `${s.col},${s.row}`));
  const player = level.spawns.find((s) => s.kind === 'player')!;
  const seen = new Set<string>([`${player.col},${player.row}`]);
  const stack = [[player.col, player.row]];
  while (stack.length) {
    const [c, r] = stack.pop()!;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${c + dc},${r + dr}`;
      const id = tileAt(level, c + dc, r + dr);
      if (seen.has(k) || chests.has(k) || !id || tiles.get(id).solid || tiles.get(id).breaksInto) continue;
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
        expect(open(level, s.col, s.row + 1), `torch at ${s.col},${s.row}`).toBe(true);
      }
    });

    it('cracked ice never strands anyone: all solid ground is reachable without it', () => {
      const reach = walkable(level);
      const chests = new Set(level.spawns.filter((s) => PROPS.includes(s.kind)).map((s) => `${s.col},${s.row}`));
      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols; c++) {
          const id = tileAt(level, c, r)!;
          const t = tiles.get(id);
          if (t.solid || t.breaksInto || chests.has(`${c},${r}`)) continue;
          expect(reach.has(`${c},${r}`), `${id} at ${c},${r}`).toBe(true);
        }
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
            expect(open(level, c, row), `boss room tile ${c},${row}`).toBe(true);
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
              expect(open(level, c, r), `${String(s.params.enemy)} footprint ${c},${r}`).toBe(true);
            }
          }
        }
      }
    });
  });
}
