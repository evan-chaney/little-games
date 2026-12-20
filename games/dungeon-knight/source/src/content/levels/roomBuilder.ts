import { TUNING } from '../../config/tuning';

/**
 * Builds one room map from its interior so doors always line up between
 * neighbouring rooms and torches always hang on the top wall.
 *
 * - `doors`: any of N, E, S, W. N/S doors are the 2 middle columns,
 *   E/W doors are the 2 middle rows (the same spots in every room).
 * - `torches`: room columns on the top wall that get a torch.
 * - `interior`: (rows - 2) strings of (cols - 2) glyphs.
 */
export function room(doors: string, torches: number[], interior: string[]): string[] {
  const cols = TUNING.room.cols;
  const rows = TUNING.room.rows;
  if (interior.length !== rows - 2) {
    throw new Error(`room interior needs ${rows - 2} rows, got ${interior.length}`);
  }
  interior.forEach((line, i) => {
    if (line.length !== cols - 2) throw new Error(`room interior row ${i} needs ${cols - 2} glyphs: "${line}"`);
  });
  const midCols = [cols / 2 - 1, cols / 2];
  const midRows = [rows / 2 - 1, rows / 2];
  const edge = (door: boolean, torchCols: number[]) =>
    Array.from({ length: cols }, (_, c) => (door && midCols.includes(c) ? 'D' : torchCols.includes(c) ? 'T' : '#')).join('');
  const out = [edge(doors.includes('N'), torches)];
  interior.forEach((line, i) => {
    const r = i + 1;
    const w = doors.includes('W') && midRows.includes(r) ? 'D' : '#';
    const e = doors.includes('E') && midRows.includes(r) ? 'D' : '#';
    out.push(w + line + e);
  });
  out.push(edge(doors.includes('S'), []));
  return out;
}
