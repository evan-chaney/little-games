import Phaser from 'phaser';
import { FONT_KEY, FONT_SIZE } from '../art/font';

export interface TextOpts {
  scale?: number;
  color?: number;
  originX?: number;
  originY?: number;
  align?: 0 | 1 | 2;
}

/** Pixel-font text (falls back to a Phaser Text if the font is missing). */
export function pixelText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  opts: TextOpts = {},
): Phaser.GameObjects.BitmapText | Phaser.GameObjects.Text {
  const { scale = 1, color = 0xffffff, originX = 0.5, originY = 0.5, align = 1 } = opts;
  if (scene.cache.bitmapFont.exists(FONT_KEY)) {
    const t = scene.add.bitmapText(Math.round(x), Math.round(y), FONT_KEY, text.toUpperCase(), FONT_SIZE * scale, align);
    t.setOrigin(originX, originY).setTint(color);
    return t;
  }
  return scene.add
    .text(x, y, text, { fontFamily: 'monospace', fontSize: `${6 * scale}px`, color: `#${color.toString(16).padStart(6, '0')}` })
    .setOrigin(originX, originY);
}

export interface Button {
  container: Phaser.GameObjects.Container;
  setLabel(label: string): void;
}

/** A simple pixel button that works with mouse and touch. */
export function pixelButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  width = 96,
): Button {
  const h = 13;
  const bg = scene.add.rectangle(0, 0, width, h, 0x262c3b).setStrokeStyle(1, 0x5a6680);
  const text = pixelText(scene, 0, 1, label, { color: 0xf2f0e6 });
  const container = scene.add.container(Math.round(x), Math.round(y), [bg, text]);
  container.setSize(width, h);
  container.setInteractive({ useHandCursor: true });
  container.on('pointerover', () => bg.setFillStyle(0x434d63));
  container.on('pointerout', () => bg.setFillStyle(0x262c3b));
  container.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
    ev?.stopPropagation?.();
    bg.setFillStyle(0x5a6680);
  });
  container.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
    ev?.stopPropagation?.();
    bg.setFillStyle(0x262c3b);
    onClick();
  });
  return {
    container,
    setLabel(l: string) {
      if ('setText' in text) text.setText(l.toUpperCase());
    },
  };
}
