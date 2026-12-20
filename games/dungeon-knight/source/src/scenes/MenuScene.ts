import Phaser from 'phaser';
import { ensureTexture, safePlay } from '../art';
import { knightFrame } from '../art/knight';
import { sfx } from '../audio/sfx';
import { TUNING } from '../config/tuning';
import { DEFAULT_LEVEL_ID } from '../content/levels';
import { loadSettings, saveSettings } from '../core/settings';
import { pixelButton, pixelText } from '../ui/text';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const { width, height } = TUNING.display;
    this.cameras.main.setBackgroundColor('#08080c');

    // Backdrop: a strip of wall with torches.
    for (let x = 0; x < width; x += 16) {
      this.add.image(x, 0, ensureTexture(this, 'tiles'), 5).setOrigin(0);
      this.add.image(x, 16, ensureTexture(this, 'tiles'), 4).setOrigin(0);
      for (let y = 32; y < height; y += 16) this.add.image(x, y, 'tiles', (x / 16 + y / 16) % 4).setOrigin(0).setAlpha(0.35);
    }
    for (const tx of [40, width - 40]) {
      const t = this.add.sprite(tx, 16 + 8, ensureTexture(this, 'torch'), 0);
      safePlay(t, 'torch_flame');
      this.add.image(tx, 30, ensureTexture(this, 'glow', 64, 64)).setBlendMode(Phaser.BlendModes.ADD).setTint(0xf59a2b).setAlpha(0.35).setScale(1.8);
    }
    this.add.image(0, 16, ensureTexture(this, 'vignette', 256, 160)).setOrigin(0);

    pixelText(this, width / 2 + 1, 47, 'Dungeon Knight', { scale: 3, color: 0x08080c });
    pixelText(this, width / 2, 46, 'Dungeon Knight', { scale: 3, color: 0xffd25e });
    pixelText(this, width / 2, 62, 'Defeat every enemy in the crypt', { color: 0x7b8494 });

    const knight = this.add.image(width / 2, 84, ensureTexture(this, 'knight'), knightFrame('full', false, false, 'down', 0)).setScale(2);
    let walk = 0;
    this.time.addEvent({
      delay: 300,
      loop: true,
      callback: () => knight.setFrame(knightFrame('full', false, false, 'down', (walk = (walk + 1) % 3))),
    });
    this.add.sprite(width / 2 - 40, 86, ensureTexture(this, 'zombie'), 0).setScale(1.5).setFlipX(false).play('zombie_walk');
    this.add.sprite(width / 2 + 40, 86, ensureTexture(this, 'spider'), 0).setScale(1.5).play('spider_walk');

    const cameraLabel = () => `Camera: ${loadSettings().cameraMode === 'rooms' ? 'Rooms' : 'Open map'}`;
    const soundLabel = () => `Sound: ${sfx.muted ? 'Off' : 'On'}`;

    const start = () => {
      sfx.unlock();
      sfx.play('click');
      this.scene.start('Game', { levelId: DEFAULT_LEVEL_ID });
    };
    pixelButton(this, width / 2, 108, 'Start', start);
    const cam = pixelButton(this, width / 2, 124, cameraLabel(), () => {
      saveSettings({ cameraMode: loadSettings().cameraMode === 'rooms' ? 'open' : 'rooms' });
      cam.setLabel(cameraLabel());
      sfx.play('click');
    });
    const snd = pixelButton(this, width / 2, 140, soundLabel(), () => {
      sfx.unlock();
      sfx.toggleMute();
      snd.setLabel(soundLabel());
      sfx.play('click');
    });
    pixelButton(this, width / 2, 156, '< All games', () => {
      window.location.href = '../../';
    });

    const kb = this.input.keyboard;
    kb?.once('keydown-ENTER', start);
    kb?.once('keydown-SPACE', start);
  }
}
