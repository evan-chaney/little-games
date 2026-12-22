/** Level data format (GDD 2.5 #6): room-grid ASCII maps + a legend. */

export interface SpawnSpec {
  /** Entity kind, e.g. 'player', 'enemy', 'key', 'chest', 'door', 'torch'. */
  kind: string;
  params?: Record<string, unknown>;
}

export interface LegendEntry {
  /** Tile id from the tiles registry placed under this glyph. */
  tile: string;
  spawn?: SpawnSpec;
}

export type LevelTheme = 'crypt' | 'frost';

export interface LevelDef {
  id: string;
  name: string;
  /** Tiles per room (one screen). */
  roomCols: number;
  roomRows: number;
  /** rooms[slotRow][slotCol]: each room is `roomRows` strings of `roomCols` glyphs, or null. */
  rooms: (string[] | null)[][];
  legend: Record<string, LegendEntry>;
  /** Tile used for empty room slots. */
  voidTile: string;
  /** Art set: tiles, vignette and ambience. Defaults to 'crypt'. */
  theme?: LevelTheme;
  /**
   * Expected spawn counts, checked by tests. Keys are a spawn kind, or
   * "enemy:<id>" for a specific enemy.
   */
  expected?: Record<string, number>;
  meta?: Record<string, unknown>;
}

export interface RoomInfo {
  index: number;
  slotCol: number;
  slotRow: number;
  /** World-space rectangle in pixels. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Spawn {
  kind: string;
  col: number;
  row: number;
  /** Tile centre, pixels. */
  x: number;
  y: number;
  roomIndex: number;
  params: Record<string, unknown>;
  /** Stable id, e.g. "chest@40,12". */
  uid: string;
}

export interface ParsedLevel {
  id: string;
  name: string;
  theme: LevelTheme;
  cols: number;
  rows: number;
  tileSize: number;
  slotCols: number;
  slotRows: number;
  roomCols: number;
  roomRows: number;
  /** Row-major tile ids. */
  tiles: string[];
  spawns: Spawn[];
  rooms: RoomInfo[];
  /** slotRow * slotCols + slotCol -> room index, or -1. */
  slotToRoom: number[];
}
