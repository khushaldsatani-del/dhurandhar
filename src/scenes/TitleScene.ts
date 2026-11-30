import Phaser from 'phaser';
import { GameState } from '@/core/GameState';
import { Sfx } from '@/core/Sfx';
import { Settings } from '@/core/Settings';
import { COLOR, FONT, GAME_HEIGHT, GAME_WIDTH } from '@/core/constants';
import { MISSIONS } from '@/missions';

/** Title screen: New Game / Continue, audio + language settings, 18+ check. */
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const hasSave = GameState.load();
    const kb = this.input.keyboard!;

    const title = this.add.text(cx, cy - 80, 'OPERATION DHURANDHAR', { fontFamily: FONT.serif, fontSize: '64px', color: COLOR.gold }).setOrigin(0.5).setAlpha(0);
    const sub = this.add.text(cx, cy - 14, 'VERSION 1 · THE BEGINNING', { fontFamily: FONT.mono, fontSize: '18px', color: '#bbbbbb' }).setOrigin(0.5).setAlpha(0);
    const tag = this.add.text(cx, cy + 24, 'Every country has secrets.', { fontFamily: FONT.serif, fontSize: '20px', fontStyle: 'italic', color: '#888' }).setOrigin(0.5).setAlpha(0);
    const menu = this.add
      .text(cx, GAME_HEIGHT - 150, hasSave ? 'ENTER  New game        C  Continue' : 'Press ENTER', { fontFamily: FONT.mono, fontSize: '18px', color: '#cccccc' })
      .setOrigin(0.5)
      .setAlpha(0);
    this.add.text(16, GAME_HEIGHT - 24, 'Working title · prototype build · placeholder art · prototype voices', { fontFamily: FONT.mono, fontSize: '12px', color: '#444' });

    const opts = this.add.text(cx, GAME_HEIGHT - 92, '', { fontFamily: FONT.mono, fontSize: '14px', color: '#8d8a82', align: 'center', lineSpacing: 6 }).setOrigin(0.5);
    const render = (): void => {
      const adult = Settings.ageConfirmed ? (Settings.adult ? 'ON' : 'OFF') : 'OFF (18+ check on new game)';
      opts.setText(
        `V  Hindi voice: ${Settings.voice ? 'ON' : 'OFF'}     T  English subtitles: ${Settings.subtitleLabel()}\nG  Adult language (gaali, 18+): ${adult}`,
      );
    };
    render();

    this.tweens.add({ targets: title, alpha: 1, duration: 1800 });
    this.tweens.add({ targets: [sub, tag], alpha: 1, duration: 1500, delay: 900 });
    this.tweens.add({ targets: menu, alpha: { from: 0.3, to: 1 }, duration: 900, delay: 1800, yoyo: true, repeat: -1 });

    let asking = false;
    const start = (key: string): void => {
      Sfx.unlock();
      Sfx.confirm();
      kb.removeAllListeners();
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(key));
    };
    const newGame = (): void => {
      GameState.newGame();
      start(MISSIONS[0].firstScene);
    };

    /** One-time age check before the first new game. */
    const ageGate = (then: () => void): void => {
      asking = true;
      const bg = this.add.rectangle(cx, cy, 760, 260, 0x0e0f12, 0.97).setStrokeStyle(2, COLOR.goldHex);
      const q = this.add
        .text(cx, cy - 50, 'This game contains strong language (Hindi gaali)\nand mature themes.\n\nAre you 18 or older?', {
          fontFamily: FONT.sans,
          fontSize: '22px',
          color: COLOR.text,
          align: 'center',
        })
        .setOrigin(0.5);
      const a = this.add
        .text(cx, cy + 90, 'Y  Yes, 18+ (adult language ON)        N  No (clean language)', { fontFamily: FONT.mono, fontSize: '15px', color: COLOR.gold })
        .setOrigin(0.5);
      const answer = (yes: boolean): void => {
        Settings.confirmAge(yes);
        [bg, q, a].forEach((o) => o.destroy());
        asking = false;
        render();
        then();
      };
      kb.once('keydown-Y', () => answer(true));
      kb.once('keydown-N', () => answer(false));
    };

    kb.on('keydown-ENTER', () => {
      if (asking) return;
      if (!Settings.ageAsked) ageGate(newGame);
      else newGame();
    });
    if (hasSave) kb.on('keydown-C', () => !asking && start(GameState.checkpoint));
    kb.on('keydown-V', () => {
      Settings.toggleVoice();
      render();
    });
    kb.on('keydown-T', () => {
      Settings.cycleSubtitles();
      render();
    });
    kb.on('keydown-G', () => {
      if (asking) return;
      if (!Settings.ageConfirmed) ageGate(() => {});
      else Settings.toggleAdult();
      render();
    });
  }
}
