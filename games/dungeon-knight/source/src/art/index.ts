import Phaser from 'phaser';
import { generateEnemies } from './enemies';
import { generateFont } from './font';
import { generateFx } from './fx';
import { generateHud } from './hud';
import { generateKnight } from './knight';
import { generateProps } from './props';
import { generateTiles } from './tiles';

/** Generates every texture in code at boot (no image assets). */
export function generateAllTextures(scene: Phaser.Scene): void {
  const steps: [string, (s: Phaser.Scene) => void][] = [
    ['font', generateFont],
    ['tiles', generateTiles],
    ['knight', generateKnight],
    ['enemies', generateEnemies],
    ['props', generateProps],
    ['fx', generateFx],
    ['hud', generateHud],
  ];
  for (const [name, step] of steps) {
    try {
      step(scene);
    } catch (err) {
      // A broken generator must never stop the game: sprites fall back to rectangles.
      console.error(`[art] ${name} generator failed`, err);
    }
  }
}

/** Registers all animations; frames that do not exist are simply skipped. */
export function createAnimations(scene: Phaser.Scene): void {
  const make = (key: string, texture: string, frames: number[], frameRate: number, repeat = -1) => {
    if (!scene.textures.exists(texture) || scene.anims.exists(key)) return;
    scene.anims.create({
      key,
      frames: frames.map((frame) => ({ key: texture, frame })),
      frameRate,
      repeat,
    });
  };
  make('zombie_walk', 'zombie', [0, 1], 3);
  make('zombie_attack', 'zombie', [2], 1, 0);
  make('spider_walk', 'spider', [0, 1], 12);
  make('spider_lunge', 'spider', [2], 1, 0);
  make('mecha_walk', 'mecha', [0, 1], 3);
  make('mecha_drop', 'mecha', [2], 1, 0);
  make('skeleton_walk', 'skeleton', [0, 1], 4);
  make('skeleton_draw', 'skeleton', [2], 1, 0);
  make('black_skeleton_walk', 'black_skeleton', [0, 1], 4);
  make('black_skeleton_draw', 'black_skeleton', [2], 1, 0);
  make('arrow_fire_burn', 'arrow_fire', [0, 1], 10);
  make('arrow_frost_glint', 'arrow_frost', [0, 1], 6);
  make('frost_skeleton_walk', 'frost_skeleton', [0, 1], 4);
  make('frost_skeleton_draw', 'frost_skeleton', [2], 1, 0);
  make('wraith_float', 'wraith', [0, 1], 3);
  make('wraith_claw', 'wraith', [2], 1, 0);
  make('golem_walk', 'golem', [0, 1], 3);
  make('golem_windup', 'golem', [2], 1, 0);
  make('golem_stunned', 'golem', [3], 1, 0);
  make('brazier_burn', 'brazier', [0, 1, 2], 8);
  make('slime_idle', 'slime', [0], 1);
  make('slime_windup', 'slime', [1], 1, 0);
  make('slime_hop', 'slime', [2], 1, 0);
  make('slime_small_idle', 'slime_small', [0], 1);
  make('slime_small_windup', 'slime_small', [1], 1, 0);
  make('slime_small_hop', 'slime_small', [2], 1, 0);
  make('torch_flame', 'torch', [0, 1, 2], 8);
  make('door_open', 'door', [1, 2, 3, 4], 20, 0);
  make('key_spin', 'key', [0, 1, 2, 3, 2, 1], 8);
  make('explosion', 'explosion', [0, 1, 2, 3, 4, 5], 18, 0);
  make('poof', 'poof', [0, 1, 2, 3, 4], 16, 0);
  make('spark', 'spark', [0, 1, 2], 20, 0);
  make('fuse_burn', 'fuse', [0, 1], 12);
}

export { ensureTexture, safePlay } from './canvas';
