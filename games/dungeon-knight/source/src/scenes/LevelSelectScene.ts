import Phaser from 'phaser';
import { ensureTexture } from '../art';
import { sfx } from '../audio/sfx';
import { TUNING } from '../config/tuning';
import { ACTS, levelNumber, levels } from '../content/levels';
import { parseLevel } from '../level/LevelLoader';
import { pixelButton, pixelText } from '../ui/text';

const NUMBER_KEYS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];

/**
 * Every level is playable from the start; picking one starts a fresh knight.
 * Levels are grouped into acts, one tab each. Number keys pick a level in
 * the open tab; Left / Right switch tabs.
 */
export class LevelSelectScene extends Phaser.Scene {
  private actIndex = 0;

  constructor() {
    super('LevelSelect');
  }

  init(data: { act?: string }): void {
    const i = ACTS.findIndex((a) => a.id === data?.act);
    this.actIndex = i >= 0 ? i : 0;
  }

  create(): void {
    const { width, height } = TUNING.display;
    const act = ACTS[this.actIndex];
    this.cameras.main.setBackgroundColor('#08080c');
    const vignette = act.id === 'frost' ? 'vignette_frost' : 'vignette';
    this.add.image(0, 16, ensureTexture(this, vignette, 256, 160)).setOrigin(0);
    pixelText(this, width / 2, 14, 'Choose a level', { scale: 2, color: 0xffd25e });

    const showAct = (i: number) => {
      if (i === this.actIndex || i < 0 || i >= ACTS.length) return;
      sfx.play('click');
      this.scene.restart({ act: ACTS[i].id });
    };

    // Act tabs.
    const tabW = Math.min(120, Math.floor((width - 12) / ACTS.length) - 4);
    ACTS.forEach((a, i) => {
      const x = width / 2 + (i - (ACTS.length - 1) / 2) * (tabW + 4);
      const label = a.name.split(':')[0];
      const tab = pixelButton(this, x, 36, i === this.actIndex ? `> ${label} <` : label, () => showAct(i), tabW);
      if (i === this.actIndex) (tab.container.list[0] as Phaser.GameObjects.Rectangle).setStrokeStyle(1, 0xffd25e);
    });
    pixelText(this, width / 2, 48, act.name.split(':')[1]?.trim() ?? act.name, { color: 0x9fc4e8 });

    const start = (levelId: string) => {
      sfx.unlock();
      sfx.play('click');
      this.scene.start('Game', { levelId });
    };

    act.levels.forEach((id, i) => {
      const def = levels.get(id);
      const parsed = parseLevel(def, TUNING.tileSize);
      const foes = parsed.spawns.filter((s) => s.kind === 'enemy').length;
      const y = 64 + i * 24;
      pixelButton(this, width / 2, y, `${levelNumber(id)}. ${def.name}`, () => start(id), 150);
      pixelText(this, width / 2, y + 11, `${parsed.rooms.length} rooms  ${foes} enemies`, { color: 0x7b8494 });
      const key = NUMBER_KEYS[i];
      if (key) this.input.keyboard?.once(`keydown-${key}`, () => start(id));
    });

    pixelButton(this, width / 2, height - 12, '< Back', () => this.scene.start('Menu'), 80);
    const kb = this.input.keyboard;
    kb?.once('keydown-ESC', () => this.scene.start('Menu'));
    kb?.once('keydown-ENTER', () => start(act.levels[0]));
    kb?.once('keydown-LEFT', () => showAct(this.actIndex - 1));
    kb?.once('keydown-RIGHT', () => showAct(this.actIndex + 1));
  }
}
