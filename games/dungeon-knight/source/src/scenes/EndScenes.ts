import Phaser from 'phaser';
import { ensureTexture } from '../art';
import { TUNING } from '../config/tuning';
import { actOf, levelNumber, levels, nextLevelId } from '../content/levels';
import type { PlayerState } from '../core/types';
import { pixelButton, pixelText } from '../ui/text';

interface EndAction {
  label: string;
  run: () => void;
}

function endScreen(scene: Phaser.Scene, title: string, color: number, subtitle: string, actions: EndAction[]): void {
  const { width, height } = TUNING.display;
  scene.cameras.main.setBackgroundColor('#08080c');
  scene.add.image(0, 16, ensureTexture(scene, 'vignette', 256, 160)).setOrigin(0);
  pixelText(scene, width / 2, 46, title, { scale: 3, color });
  pixelText(scene, width / 2, 68, subtitle, { color: 0xb6bfcc });
  actions.forEach((a, i) => pixelButton(scene, width / 2, 96 + i * 16, a.label, a.run, 110));
  pixelText(scene, width / 2, height - 12, 'Enter: ' + actions[0].label, { color: 0x5a6680 });
  scene.input.keyboard?.once('keydown-ENTER', actions[0].run);
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }
  create(data: { levelId: string; playerState?: PlayerState }): void {
    endScreen(this, 'Game Over', 0xd8283c, 'The crypt claims another knight.', [
      // Retry restarts the level with the stats you entered it with.
      { label: 'Retry', run: () => this.scene.start('Game', { levelId: data.levelId, playerState: data.playerState }) },
      { label: 'Level select', run: () => this.scene.start('LevelSelect', { act: actOf(data.levelId)?.id }) },
      { label: 'Main menu', run: () => this.scene.start('Menu') },
    ]);
  }
}

export class VictoryScene extends Phaser.Scene {
  constructor() {
    super('Victory');
  }
  create(data: { levelId: string; timeMs: number; playerState?: PlayerState }): void {
    const s = Math.round((data.timeMs ?? 0) / 1000);
    const time = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const next = nextLevelId(data.levelId);
    const actions: EndAction[] = [];
    if (next) {
      // Stats and items carry over into the next level.
      actions.push({
        label: `Next: ${levels.get(next).name}`,
        run: () => this.scene.start('Game', { levelId: next, playerState: data.playerState }),
      });
    }
    actions.push(
      { label: 'Level select', run: () => this.scene.start('LevelSelect', { act: actOf(data.levelId)?.id }) },
      { label: 'Main menu', run: () => this.scene.start('Menu') },
    );
    const actDone = next !== null && actOf(next) !== actOf(data.levelId);
    const title = !next ? 'Dungeon cleared!' : actDone ? 'Act complete!' : 'Victory!';
    endScreen(this, title, 0xffd25e, `Level ${levelNumber(data.levelId)} cleared in ${time}`, actions);
  }
}
