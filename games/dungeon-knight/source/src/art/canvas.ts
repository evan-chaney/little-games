import Phaser from 'phaser';

export type Ctx = CanvasRenderingContext2D;

export function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

/** Pixel painter with an origin offset and optional horizontal mirroring. */
export class Painter {
  constructor(
    public ctx: Ctx,
    public ox = 0,
    public oy = 0,
    public w = 16,
    public mirror = false,
  ) {}

  rect(x: number, y: number, w: number, h: number, color: string): void {
    if (w <= 0 || h <= 0) return;
    const rx = this.mirror ? this.w - x - w : x;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(this.ox + rx, this.oy + y, w, h);
  }

  px(x: number, y: number, color: string): void {
    this.rect(x, y, 1, 1, color);
  }

  /** Filled pixel circle. */
  circle(cx: number, cy: number, r: number, color: string): void {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r + r * 0.6) this.px(Math.round(cx + x), Math.round(cy + y), color);
      }
    }
  }

  /** Pixel line (Bresenham). */
  line(x0: number, y0: number, x1: number, y1: number, color: string): void {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.px(x0, y0, color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  /** Draw rows of palette-indexed glyphs: '.' or ' ' is transparent. */
  grid(x: number, y: number, rows: string[], map: Record<string, string>): void {
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const c = map[row[rx]];
        if (c) this.px(x + rx, y + ry, c);
      }
    });
  }
}

/** Registers a canvas as a texture whose frames are laid out in a grid. */
export function addFramedCanvas(
  scene: Phaser.Scene,
  key: string,
  canvas: HTMLCanvasElement,
  frameW: number,
  frameH: number,
): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, canvas);
  if (!tex) return;
  const cols = Math.floor(canvas.width / frameW);
  const rows = Math.floor(canvas.height / frameH);
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      tex.add(i++, 0, c * frameW, r * frameH, frameW, frameH);
    }
  }
}

/** Draws `count` frames side by side with a painter per frame. */
export function frames(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  count: number,
  draw: (p: Painter, frame: number) => void,
): void {
  const { canvas, ctx } = makeCanvas(w * count, h);
  for (let f = 0; f < count; f++) draw(new Painter(ctx, f * w, 0, w), f);
  addFramedCanvas(scene, key, canvas, w, h);
}

/** Deterministic RNG so the art is the same every run. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/**
 * Fallback: if a texture is missing, make a coloured rectangle so a missing
 * sprite never crashes the game.
 */
export function ensureTexture(scene: Phaser.Scene, key: string, w = 16, h = 16, color = '#ff00ff'): string {
  if (!scene.textures.exists(key)) {
    console.warn(`[art] missing texture "${key}", using fallback`);
    const { canvas, ctx } = makeCanvas(w, h);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    addFramedCanvas(scene, key, canvas, w, h);
  }
  return key;
}

/** Plays an animation if it exists; otherwise leaves the sprite as is. */
export function safePlay(sprite: Phaser.GameObjects.Sprite, anim: string | undefined, ignoreIfPlaying = true): void {
  if (anim && sprite.scene.anims.exists(anim)) sprite.play(anim, ignoreIfPlaying);
}
