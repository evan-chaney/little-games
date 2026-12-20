import Phaser from 'phaser';
import { makeCanvas } from './canvas';

/** A procedural 3x5 pixel font, registered as the bitmap font "pixel". */
const GLYPHS: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111',
  '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
  '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010',
  '8': '111101111101111', '9': '111101111001110',
  ' ': '000000000000000', '.': '000000000000010', ',': '000000000010100', '!': '010010010000010',
  '?': '110001010000010', ':': '000010000010000', '-': '000000111000000', '+': '000010111010000',
  '/': '001001010100100', "'": '010010000000000', '(': '001010010010001', ')': '100010010010100',
  '%': '101001010100101', '<': '001010100010001', '>': '100010001010100', '=': '000111000111000',
  '*': '000101010101000',
};

export const FONT_KEY = 'pixel';
/** Native bitmap size (RetroFont uses the cell width); multiply for integer scaling. */
export const FONT_SIZE = 4;
const CHARS = Object.keys(GLYPHS).join('');
const CELL_W = 4;
const CELL_H = 6;
const PER_ROW = 16;

export function generateFont(scene: Phaser.Scene): void {
  const rows = Math.ceil(CHARS.length / PER_ROW);
  const { canvas, ctx } = makeCanvas(PER_ROW * CELL_W, rows * CELL_H);
  ctx.fillStyle = '#ffffff';
  [...CHARS].forEach((ch, i) => {
    const bits = GLYPHS[ch];
    const ox = (i % PER_ROW) * CELL_W;
    const oy = Math.floor(i / PER_ROW) * CELL_H;
    for (let b = 0; b < 15; b++) {
      if (bits[b] === '1') ctx.fillRect(ox + (b % 3), oy + Math.floor(b / 3), 1, 1);
    }
  });
  const imgKey = 'pixel_font_img';
  if (scene.textures.exists(imgKey)) scene.textures.remove(imgKey);
  scene.textures.addCanvas(imgKey, canvas);
  const data = Phaser.GameObjects.RetroFont.Parse(scene, {
    image: imgKey,
    width: CELL_W,
    height: CELL_H,
    chars: CHARS,
    charsPerRow: PER_ROW,
    'spacing.x': 0,
    'spacing.y': 0,
    'offset.x': 0,
    'offset.y': 0,
    lineSpacing: 1,
  });
  scene.cache.bitmapFont.add(FONT_KEY, data);
}
