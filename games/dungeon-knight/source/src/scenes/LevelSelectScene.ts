import Phaser from 'phaser';
import { ensureTexture } from '../art';
import { sfx } from '../audio/sfx';
import { TUNING } from '../config/tuning';
import { LEVEL_ORDER, levels } from '../content/levels';
import { parseLevel } from '../level/LevelLoader';
import { pixelButton, pixelText } from '../ui/text';

/** Every level is playable from the start; picking one starts a fresh knight. */
export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelect');
  }

  create(): void {
    const { width, height } = TUNING.display;
    this.cameras.main.setBackgroundColor('#08080c');
    this.add.image(0, 16, ensureTexture(this, 'vignette', 256, 160)).setOrigin(0);
    pixelText(this, width / 2, 24, 'Choose a level', { scale: 2, color: 0xffd25e });

    const start = (levelId: string) => {
      sfx.unlock();
      sfx.play('click');
      this.scene.start('Game', { levelId });
    };

    LEVEL_ORDER.forEach((id, i) => {
      const def = levels.get(id);
      const parsed = parseLevel(def, TUNING.tileSize);
      const foes = parsed.spawns.filter((s) => s.kind === 'enemy').length;
      const y = 52 + i * 28;
      pixelButton(this, width / 2, y, `${i + 1}. ${def.name}`, () => start(id), 140);
      pixelText(this, width / 2, y + 11, `${parsed.rooms.length} rooms  ${foes} enemies`, { color: 0x7b8494 });
      this.input.keyboard?.once(`keydown-${['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'][i] ?? 'ZERO'}`, () => start(id));
    });

    pixelButton(this, width / 2, height - 14, '< Back', () => this.scene.start('Menu'), 80);
    this.input.keyboard?.once('keydown-ESC', () => this.scene.start('Menu'));
    this.input.keyboard?.once('keydown-ENTER', () => start(LEVEL_ORDER[0]));
  }
}
