import type { LevelDef, ParsedLevel, RoomInfo, Spawn } from './types';

/** Generic, pure level loader: stitches room maps into one tile grid. */
export function parseLevel(def: LevelDef, tileSize: number): ParsedLevel {
  const slotRows = def.rooms.length;
  const slotCols = Math.max(...def.rooms.map((r) => r.length));
  const cols = slotCols * def.roomCols;
  const rows = slotRows * def.roomRows;
  const tiles: string[] = new Array(cols * rows).fill(def.voidTile);
  const spawns: Spawn[] = [];
  const rooms: RoomInfo[] = [];
  const slotToRoom: number[] = new Array(slotCols * slotRows).fill(-1);

  def.rooms.forEach((slotRow, sr) => {
    slotRow.forEach((room, sc) => {
      if (!room) return;
      if (room.length !== def.roomRows) {
        throw new Error(`Level ${def.id}: room (${sc},${sr}) has ${room.length} rows, expected ${def.roomRows}`);
      }
      const index = rooms.length;
      slotToRoom[sr * slotCols + sc] = index;
      rooms.push({
        index,
        slotCol: sc,
        slotRow: sr,
        x: sc * def.roomCols * tileSize,
        y: sr * def.roomRows * tileSize,
        w: def.roomCols * tileSize,
        h: def.roomRows * tileSize,
      });
      room.forEach((line, r) => {
        if (line.length !== def.roomCols) {
          throw new Error(
            `Level ${def.id}: room (${sc},${sr}) row ${r} has ${line.length} glyphs, expected ${def.roomCols}: "${line}"`,
          );
        }
        for (let c = 0; c < line.length; c++) {
          const glyph = line[c];
          const entry = def.legend[glyph];
          if (!entry) throw new Error(`Level ${def.id}: unknown glyph "${glyph}" in room (${sc},${sr})`);
          const col = sc * def.roomCols + c;
          const row = sr * def.roomRows + r;
          tiles[row * cols + col] = entry.tile;
          if (entry.spawn) {
            spawns.push({
              kind: entry.spawn.kind,
              col,
              row,
              x: col * tileSize + tileSize / 2,
              y: row * tileSize + tileSize / 2,
              roomIndex: index,
              params: { ...(entry.spawn.params ?? {}) },
              uid: `${entry.spawn.kind}@${col},${row}`,
            });
          }
        }
      });
    });
  });

  return {
    id: def.id,
    name: def.name,
    theme: def.theme ?? 'crypt',
    cols,
    rows,
    tileSize,
    slotCols,
    slotRows,
    roomCols: def.roomCols,
    roomRows: def.roomRows,
    tiles,
    spawns,
    rooms,
    slotToRoom,
  };
}

export function roomAt(level: ParsedLevel, x: number, y: number): number {
  const sc = Math.floor(x / (level.roomCols * level.tileSize));
  const sr = Math.floor(y / (level.roomRows * level.tileSize));
  if (sc < 0 || sr < 0 || sc >= level.slotCols || sr >= level.slotRows) return -1;
  return level.slotToRoom[sr * level.slotCols + sc];
}

export function tileAt(level: ParsedLevel, col: number, row: number): string | undefined {
  if (col < 0 || row < 0 || col >= level.cols || row >= level.rows) return undefined;
  return level.tiles[row * level.cols + col];
}

/** Changes a tile during play (cracked ice breaking). */
export function setTileAt(level: ParsedLevel, col: number, row: number, id: string): void {
  if (col < 0 || row < 0 || col >= level.cols || row >= level.rows) return;
  level.tiles[row * level.cols + col] = id;
}

/** Groups orthogonally adjacent spawns of one kind (e.g. door tiles into doors). */
export function groupAdjacent(spawns: Spawn[]): Spawn[][] {
  const key = (c: number, r: number) => `${c},${r}`;
  const byPos = new Map(spawns.map((s) => [key(s.col, s.row), s]));
  const seen = new Set<string>();
  const groups: Spawn[][] = [];
  for (const s of spawns) {
    const k = key(s.col, s.row);
    if (seen.has(k)) continue;
    const group: Spawn[] = [];
    const stack = [s];
    seen.add(k);
    while (stack.length) {
      const cur = stack.pop()!;
      group.push(cur);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nk = key(cur.col + dc, cur.row + dr);
        const n = byPos.get(nk);
        if (n && !seen.has(nk)) {
          seen.add(nk);
          stack.push(n);
        }
      }
    }
    groups.push(group);
  }
  return groups;
}
