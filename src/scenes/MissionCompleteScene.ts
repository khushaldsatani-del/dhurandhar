import Phaser from 'phaser';
import { Sfx } from '@/core/Sfx';
import { COLOR, FONT, GAME_HEIGHT, GAME_WIDTH } from '@/core/constants';

export interface MissionCompleteData {
  label: string;
  title: string;
  next?: string;
}

/** Shown at the end of every mission. */
export class MissionCompleteScene extends Phaser.Scene {
  constructor() {
    super('MissionComplete');
  }

  create(data: MissionCompleteData): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.cameras.main.setBackgroundColor('#000000');
    Sfx.sting();
    const a = this.add.text(cx, cy - 50, data.label ?? 'MISSION COMPLETED', { fontFamily: FONT.mono, fontSize: '22px', color: '#999' }).setOrigin(0.5).setAlpha(0);
    const b = this.add.text(cx, cy, data.title ?? '', { fontFamily: FONT.serif, fontSize: '52px', color: COLOR.gold }).setOrigin(0.5).setAlpha(0);
    const c = this.add.text(cx, cy + 60, data.next ?? '', { fontFamily: FONT.sans, fontSize: '18px', color: '#bbb' }).setOrigin(0.5).setAlpha(0);
    const d = this.add.text(cx, GAME_HEIGHT - 60, 'ENTER  return to title', { fontFamily: FONT.mono, fontSize: '14px', color: '#666' }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: a, alpha: 1, duration: 1200, delay: 600 });
    this.tweens.add({ targets: b, alpha: 1, duration: 1600, delay: 1400 });
    this.tweens.add({ targets: [c, d], alpha: 1, duration: 1200, delay: 3000 });
    this.time.delayedCall(3000, () => this.input.keyboard!.once('keydown-ENTER', () => this.scene.start('Title')));
  }
}
