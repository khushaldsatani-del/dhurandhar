import Phaser from 'phaser';
import { GameState } from '@/core/GameState';
import { Sfx } from '@/core/Sfx';
import { Settings } from '@/core/Settings';
import { Voice } from '@/core/Voice';
import { COLOR, FONT, GAME_HEIGHT, GAME_WIDTH } from '@/core/constants';
import { MISSIONS } from '@/missions';

/** Title screen: New Game / Continue. */
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const hasSave = GameState.load();

    const title = this.add.text(cx, cy - 60, 'OPERATION DHURANDHAR', { fontFamily: FONT.serif, fontSize: '64px', color: COLOR.gold }).setOrigin(0.5).setAlpha(0);
    const sub = this.add.text(cx, cy + 6, 'VERSION 1 · THE BEGINNING', { fontFamily: FONT.mono, fontSize: '18px', color: '#bbbbbb' }).setOrigin(0.5).setAlpha(0);
    const tag = this.add.text(cx, cy + 44, 'Every country has secrets.', { fontFamily: FONT.serif, fontSize: '20px', fontStyle: 'italic', color: '#888' }).setOrigin(0.5).setAlpha(0);
    const menu = this.add
      .text(cx, GAME_HEIGHT - 120, hasSave ? 'ENTER  New game        C  Continue' : 'Press ENTER', { fontFamily: FONT.mono, fontSize: '18px', color: '#cccccc' })
      .setOrigin(0.5)
      .setAlpha(0);
    this.add.text(16, GAME_HEIGHT - 24, 'Working title · prototype build · placeholder art', { fontFamily: FONT.mono, fontSize: '12px', color: '#444' });

    const audio = this.add.text(cx, GAME_HEIGHT - 66, '', { fontFamily: FONT.mono, fontSize: '14px', color: '#8d8a82', align: 'center' }).setOrigin(0.5);
    const renderAudio = (): void => {
      const voices = Voice.available ? Voice.voiceNames().slice(0, 2).join(', ') : 'no Hindi voice in this browser (try Edge or Chrome)';
      audio.setText(`V  Hindi voice: ${Settings.voice ? 'ON' : 'OFF'}    T  Subtitles: ${Settings.subtitleLabel()}\n${voices}`);
    };
    renderAudio();
    this.time.delayedCall(800, renderAudio); // voices load asynchronously
    this.input.keyboard!.on('keydown-V', () => {
      Settings.toggleVoice();
      renderAudio();
    });
    this.input.keyboard!.on('keydown-T', () => {
      Settings.cycleSubtitles();
      renderAudio();
    });

    this.tweens.add({ targets: title, alpha: 1, duration: 1800 });
    this.tweens.add({ targets: [sub, tag], alpha: 1, duration: 1500, delay: 900 });
    this.tweens.add({ targets: menu, alpha: { from: 0.3, to: 1 }, duration: 900, delay: 1800, yoyo: true, repeat: -1 });

    const start = (key: string): void => {
      Sfx.unlock();
      Sfx.confirm();
      this.input.keyboard!.removeAllListeners();
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(key));
    };
    this.input.keyboard!.on('keydown-ENTER', () => {
      GameState.newGame();
      start(MISSIONS[0].firstScene);
    });
    if (hasSave) this.input.keyboard!.on('keydown-C', () => start(GameState.checkpoint));
  }
}
