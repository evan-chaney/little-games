import Phaser from 'phaser';
import { ensureTexture } from '../art';
import { TUNING } from '../config/tuning';
import { pixelButton, pixelText } from '../ui/text';

function endScreen(
  scene: Phaser.Scene,
  title: string,
  color: number,
  subtitle: string,
  again: string,
  levelId: string,
): void {
  const { width, height } = TUNING.display;
  scene.cameras.main.setBackgroundColor('#08080c');
  scene.add.image(0, 16, ensureTexture(scene, 'vignette', 256, 160)).setOrigin(0);
  pixelText(scene, width / 2, 50, title, { scale: 3, color });
  pixelText(scene, width / 2, 72, subtitle, { color: 0xb6bfcc });
  const retry = () => scene.scene.start('Game', { levelId });
  pixelButton(scene, width / 2, 104, again, retry);
  pixelButton(scene, width / 2, 120, 'Main menu', () => scene.scene.start('Menu'));
  pixelText(scene, width / 2, height - 12, 'Enter: ' + again, { color: 0x5a6680 });
  scene.input.keyboard?.once('keydown-ENTER', retry);
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }
  create(data: { levelId: string }): void {
    endScreen(this, 'Game Over', 0xd8283c, 'The crypt claims another knight.', 'Retry', data.levelId);
  }
}

export class VictoryScene extends Phaser.Scene {
  constructor() {
    super('Victory');
  }
  create(data: { levelId: string; timeMs: number }): void {
    const s = Math.round((data.timeMs ?? 0) / 1000);
    const time = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    endScreen(this, 'Victory!', 0xffd25e, `Every enemy defeated in ${time}`, 'Play again', data.levelId);
  }
}
