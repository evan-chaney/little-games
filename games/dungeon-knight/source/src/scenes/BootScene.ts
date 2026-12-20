import Phaser from 'phaser';
import { createAnimations, generateAllTextures } from '../art';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.input.addPointer(3); // multi-touch: joystick + two shield fingers
    generateAllTextures(this);
    createAnimations(this);
    // ?play skips the menu; ?play=vault picks a level.
    const params = new URLSearchParams(window.location.search);
    if (params.has('play')) this.scene.start('Game', { levelId: params.get('play') || undefined });
    else this.scene.start('Menu');
  }
}
