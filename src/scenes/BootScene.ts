import Phaser from 'phaser';

/** Loads the minimum needed for the title screen, then hands over. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.scene.start('Title');
  }
}
