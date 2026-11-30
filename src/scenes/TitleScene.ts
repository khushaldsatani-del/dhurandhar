import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '@/config/gameConfig';

/** Placeholder title card. Replaced by the Mission 01 opening cinematic later. */
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    const title = this.add
      .text(cx, cy - 30, 'OPERATION DHURANDHAR', {
        fontFamily: 'Georgia, serif',
        fontSize: '64px',
        color: '#e8c873',
      })
      .setOrigin(0.5)
      .setAlpha(0);

    const tagline = this.add
      .text(cx, cy + 40, 'Every country has secrets.', {
        fontFamily: 'Georgia, serif',
        fontSize: '22px',
        color: '#bbbbbb',
      })
      .setOrigin(0.5)
      .setAlpha(0);

    const prompt = this.add
      .text(cx, GAME_HEIGHT - 80, 'Press ENTER', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#888888',
      })
      .setOrigin(0.5)
      .setAlpha(0);

    this.tweens.add({ targets: title, alpha: 1, duration: 2000 });
    this.tweens.add({ targets: tagline, alpha: 1, duration: 2000, delay: 1200 });
    this.tweens.add({
      targets: prompt,
      alpha: 1,
      duration: 900,
      delay: 2600,
      yoyo: true,
      repeat: -1,
    });
  }
}
