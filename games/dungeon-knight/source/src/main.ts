import Phaser from 'phaser';
import { installAudioUnlock } from './audio/sfx';
import { TUNING } from './config/tuning';
import './content';
import { BootScene } from './scenes/BootScene';
import { GameOverScene, VictoryScene } from './scenes/EndScenes';
import { GameScene } from './scenes/GameScene';
import { HudScene } from './scenes/HudScene';
import { LevelSelectScene } from './scenes/LevelSelectScene';
import { MenuScene } from './scenes/MenuScene';

installAudioUnlock();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: TUNING.display.width,
  height: TUNING.display.height,
  backgroundColor: '#000000',
  pixelArt: true,
  roundPixels: true,
  physics: { default: 'arcade', arcade: { debug: false } },
  input: { activePointers: 4 },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, LevelSelectScene, GameScene, HudScene, GameOverScene, VictoryScene],
});

// Handy for debugging in the console.
(window as unknown as { __dungeonKnight: Phaser.Game }).__dungeonKnight = game;
