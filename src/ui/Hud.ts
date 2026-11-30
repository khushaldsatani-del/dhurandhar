import Phaser from 'phaser';
import { Sfx } from '@/core/Sfx';
import { COLOR, DEPTH, FONT, GAME_WIDTH, GAME_HEIGHT } from '@/core/constants';

/** Objective panel, interaction prompt, toasts and control hints. */
export class Hud {
  private readonly objLabel: Phaser.GameObjects.Text;
  private readonly objText: Phaser.GameObjects.Text;
  private readonly objBg: Phaser.GameObjects.Rectangle;
  private readonly prompt: Phaser.GameObjects.Text;
  private readonly controls: Phaser.GameObjects.Text;
  private toastQueue: Promise<void> = Promise.resolve();

  constructor(private readonly scene: Phaser.Scene) {
    this.objBg = scene.add.rectangle(16, 16, 380, 64, 0x000000, 0.55).setOrigin(0);
    this.objLabel = scene.add.text(30, 24, 'OBJECTIVE', { fontFamily: FONT.mono, fontSize: '13px', color: COLOR.gold });
    this.objText = scene.add.text(30, 44, '', { fontFamily: FONT.sans, fontSize: '18px', color: COLOR.text, wordWrap: { width: 350 } });
    this.prompt = scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 70, '', {
        fontFamily: FONT.sans,
        fontSize: '20px',
        color: COLOR.text,
        backgroundColor: '#000000cc',
        padding: { x: 14, y: 8 },
      })
      .setOrigin(0.5);
    this.controls = scene.add.text(16, GAME_HEIGHT - 26, '', { fontFamily: FONT.mono, fontSize: '13px', color: '#8d8a82' });

    for (const o of [this.objBg, this.objLabel, this.objText, this.prompt, this.controls]) o.setScrollFactor(0).setDepth(DEPTH.hud);
    this.setObjective(null);
    this.prompt.setVisible(false);
  }

  setObjective(text: string | null, quiet = false): void {
    const show = !!text;
    this.objBg.setVisible(show);
    this.objLabel.setVisible(show);
    this.objText.setVisible(show).setText(text ?? '');
    if (!show) return;
    this.objBg.setSize(380, this.objText.height + 42);
    if (!quiet) {
      Sfx.objective();
      this.scene.tweens.add({ targets: [this.objBg, this.objText, this.objLabel], alpha: { from: 0.2, to: 1 }, duration: 250, repeat: 2 });
    }
  }

  setPrompt(text: string | null): void {
    this.prompt.setVisible(!!text).setText(text ?? '');
  }

  setControls(text: string): void {
    this.controls.setText(text);
  }

  setVisible(v: boolean): void {
    this.controls.setVisible(v);
    if (!v) {
      this.objBg.setVisible(false);
      this.objLabel.setVisible(false);
      this.objText.setVisible(false);
      this.prompt.setVisible(false);
    } else if (this.objText.text) {
      this.objBg.setVisible(true);
      this.objLabel.setVisible(true);
      this.objText.setVisible(true);
    }
  }

  /** Short message at top-centre. Toasts queue so they never overlap. */
  toast(text: string, ms = 2200): void {
    this.toastQueue = this.toastQueue.then(
      () =>
        new Promise<void>((resolve) => {
          const t = this.scene.add
            .text(GAME_WIDTH / 2, 34, text, {
              fontFamily: FONT.sans,
              fontSize: '19px',
              color: COLOR.text,
              backgroundColor: '#000000cc',
              padding: { x: 16, y: 8 },
            })
            .setOrigin(0.5, 0)
            .setScrollFactor(0)
            .setDepth(DEPTH.hud)
            .setAlpha(0);
          this.scene.tweens.add({
            targets: t,
            alpha: 1,
            duration: 200,
            hold: ms,
            yoyo: true,
            onComplete: () => {
              t.destroy();
              resolve();
            },
          });
        }),
    );
  }
}
