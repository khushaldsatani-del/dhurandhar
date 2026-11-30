import Phaser from 'phaser';
import { generatePlaceholderArt } from '@/systems/PlaceholderArt';
import { PORTRAITS } from '@/data/characters';

/**
 * Generates placeholder art, then opens the title screen.
 * Dev shortcut: add ?scene=M01Ride (any scene key) to the URL to jump straight there.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    for (const p of PORTRAITS) this.load.svg(`portrait-${p}`, `assets/portraits/${p}.svg`, { width: 160, height: 160 });
  }

  create(): void {
    generatePlaceholderArt(this);
    const jump = new URLSearchParams(window.location.search).get('scene');
    if (jump && this.scene.get(jump)) this.scene.start(jump);
    else this.scene.start('Title');
  }
}
