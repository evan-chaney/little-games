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
    const params = new URLSearchParams(window.location.search);
    this.scene.start(params.has('play') ? 'Game' : 'Menu');
  }
}
