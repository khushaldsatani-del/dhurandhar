import Phaser from 'phaser';
import { generatePlaceholderArt } from '@/systems/PlaceholderArt';

/**
 * Generates placeholder art, then opens the title screen.
 * Dev shortcut: add ?scene=M01Ride (any scene key) to the URL to jump straight there.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    generatePlaceholderArt(this);
    const jump = new URLSearchParams(window.location.search).get('scene');
    if (jump && this.scene.get(jump)) this.scene.start(jump);
    else this.scene.start('Title');
  }
}
