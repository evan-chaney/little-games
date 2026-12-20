import type { LegendEntry } from '../../level/types';

/** Shared glyph legend. Glyphs map to tile ids and registry ids. */
export const STANDARD_LEGEND: Record<string, LegendEntry> = {
  '#': { tile: 'wall' },
  ' ': { tile: 'void' },
  '.': { tile: 'floor' },
  T: { tile: 'wall', spawn: { kind: 'torch' } },
  D: { tile: 'floor', spawn: { kind: 'door', params: { requires: null } } },
  P: { tile: 'floor', spawn: { kind: 'player' } },
  K: { tile: 'floor', spawn: { kind: 'key', params: { keyType: 'gold' } } },
  Z: { tile: 'floor', spawn: { kind: 'enemy', params: { enemy: 'zombie' } } },
  S: { tile: 'floor', spawn: { kind: 'enemy', params: { enemy: 'spider' } } },
  M: {
    tile: 'floor',
    spawn: {
      kind: 'enemy',
      // Patrol waypoints are tile offsets from the spawn tile.
      params: { enemy: 'mecha', waypoints: [[0, 0], [8, 0], [8, 4], [0, 4]] },
    },
  },
  // A second mecha glyph with a side-to-side patrol (for levels with two).
  N: {
    tile: 'floor',
    spawn: { kind: 'enemy', params: { enemy: 'mecha', waypoints: [[0, 0], [8, 0]] } },
  },
  A: { tile: 'floor', spawn: { kind: 'enemy', params: { enemy: 'skeleton' } } },
  B: { tile: 'floor', spawn: { kind: 'enemy', params: { enemy: 'blackSkeleton' } } },
  // The serpent boss: its room should be open floor so it can slither around.
  X: { tile: 'floor', spawn: { kind: 'enemy', params: { enemy: 'serpent' } } },
  // Chests: fixed contents per glyph; `requires` is the key type consumed.
  '1': { tile: 'floor', spawn: { kind: 'chest', params: { contains: 'heart', requires: 'gold' } } },
  '2': { tile: 'floor', spawn: { kind: 'chest', params: { contains: 'armorRepair', requires: 'gold' } } },
  '3': { tile: 'floor', spawn: { kind: 'chest', params: { contains: 'sharpnessBook', requires: 'gold' } } },
  '4': { tile: 'floor', spawn: { kind: 'chest', params: { contains: 'blastProtectionBook', requires: 'gold' } } },
  '5': { tile: 'floor', spawn: { kind: 'chest', params: { contains: 'reflectBook', requires: 'gold' } } },
};
