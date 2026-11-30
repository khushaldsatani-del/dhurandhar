import Phaser from 'phaser';
import { wait, tweenAsync } from '@/core/async';
import { COLOR, DEPTH, FONT, GAME_HEIGHT, GAME_WIDTH } from '@/core/constants';
import { Voice } from '@/core/Voice';
import { displayText, willSpeak } from '@/ui/DialogueBox';
import type { SpeakerId } from '@/data/characters';

/** Letterbox bars, black screens, captions and title cards for story moments. */
export class Cinematic {
  private readonly top: Phaser.GameObjects.Rectangle;
  private readonly bottom: Phaser.GameObjects.Rectangle;
  private readonly black: Phaser.GameObjects.Rectangle;

  constructor(private readonly scene: Phaser.Scene) {
    this.top = scene.add.rectangle(0, 0, GAME_WIDTH, 0, 0x000000).setOrigin(0);
    this.bottom = scene.add.rectangle(0, GAME_HEIGHT, GAME_WIDTH, 0, 0x000000).setOrigin(0, 1);
    this.black = scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000).setOrigin(0).setAlpha(0);
    for (const r of [this.top, this.bottom]) r.setScrollFactor(0).setDepth(DEPTH.cinematic - 1);
    this.black.setScrollFactor(0).setDepth(DEPTH.cinematic);
  }

  async letterbox(on: boolean, ms = 600): Promise<void> {
    const h = on ? 72 : 0;
    await Promise.all([tweenAsync(this.scene, { targets: this.top, height: h, duration: ms }), tweenAsync(this.scene, { targets: this.bottom, height: h, duration: ms })]);
  }

  /** Fade the whole screen to black (alpha 1) or back (alpha 0). Covers the HUD too. */
  async toBlack(alpha: 0 | 1, ms = 800): Promise<void> {
    await tweenAsync(this.scene, { targets: this.black, alpha, duration: ms });
  }

  setBlack(alpha: number): void {
    this.black.setAlpha(alpha);
  }

  /**
   * Centered caption on top of everything (V.O. over black, etc.).
   * With `hi`, the line is spoken in Hindi and the caption follows the subtitle setting.
   */
  async caption(
    text: string,
    opts: { hold?: number; italic?: boolean; size?: number; color?: string; y?: number; hi?: string; who?: SpeakerId } = {},
  ): Promise<void> {
    const line = { text, hi: opts.hi, who: opts.who ?? ('vo' as SpeakerId) };
    const speak = willSpeak(line);
    const shown = displayText(line, speak);
    const t = this.scene.add
      .text(GAME_WIDTH / 2, opts.y ?? GAME_HEIGHT / 2, shown, {
        fontFamily: opts.italic === false ? FONT.sans : FONT.serif,
        fontSize: `${opts.size ?? 30}px`,
        fontStyle: opts.italic === false ? 'normal' : 'italic',
        color: opts.color ?? COLOR.text,
        align: 'center',
        wordWrap: { width: GAME_WIDTH - 200 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.cinematic + 1)
      .setAlpha(0);
    await tweenAsync(this.scene, { targets: t, alpha: 1, duration: 600 });
    if (speak) {
      await Voice.speak(opts.hi!, opts.who ?? 'vo').done;
      await wait(this.scene, 500);
    } else {
      await wait(this.scene, opts.hold ?? 1800);
    }
    await tweenAsync(this.scene, { targets: t, alpha: 0, duration: 600 });
    t.destroy();
  }

  /** Several sound-cue captions stacked, e.g. "[Birds singing]". */
  async soundCues(cues: string[], each = 900): Promise<void> {
    const texts: Phaser.GameObjects.Text[] = [];
    for (let i = 0; i < cues.length; i++) {
      const t = this.scene.add
        .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - ((cues.length - 1) * 34) / 2 + i * 34, cues[i], { fontFamily: FONT.mono, fontSize: '20px', color: '#8d8a82' })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(DEPTH.cinematic + 1)
        .setAlpha(0);
      texts.push(t);
      await tweenAsync(this.scene, { targets: t, alpha: 1, duration: 400 });
      await wait(this.scene, each - 400);
    }
    await wait(this.scene, 600);
    await tweenAsync(this.scene, { targets: texts, alpha: 0, duration: 600 });
    texts.forEach((t) => t.destroy());
  }

  /** Typewriter time/place card in the lower-left, film style: "6:15 AM · NEW DELHI · DAY 1". */
  async titleCard(text: string, hold = 2200): Promise<void> {
    const t = this.scene.add
      .text(60, GAME_HEIGHT - 130, '', { fontFamily: FONT.mono, fontSize: '26px', color: COLOR.gold, backgroundColor: '#000000aa', padding: { x: 12, y: 6 } })
      .setScrollFactor(0)
      .setDepth(DEPTH.cinematic + 1);
    for (let i = 1; i <= text.length; i++) {
      t.setText(text.slice(0, i));
      await wait(this.scene, 45);
    }
    await wait(this.scene, hold);
    await tweenAsync(this.scene, { targets: t, alpha: 0, duration: 500 });
    t.destroy();
  }

  /** Big readable card (a note, a document) that waits for a key press. */
  showCard(title: string, body: string): Promise<void> {
    const bg = this.scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 640, 360, 0xf1ead8).setStrokeStyle(4, 0x8a7a55);
    const h = this.scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 140, title, { fontFamily: FONT.mono, fontSize: '16px', color: '#6b5d3e' }).setOrigin(0.5);
    const b = this.scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, body, { fontFamily: FONT.mono, fontSize: '26px', color: '#1a1a1a', align: 'center', wordWrap: { width: 560 }, lineSpacing: 10 })
      .setOrigin(0.5);
    const hint = this.scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 150, 'press E / SPACE', { fontFamily: FONT.mono, fontSize: '13px', color: '#6b5d3e' }).setOrigin(0.5);
    const c = this.scene.add.container(0, 0, [bg, h, b, hint]).setScrollFactor(0).setDepth(DEPTH.cinematic + 2).setAlpha(0);
    this.scene.tweens.add({ targets: c, alpha: 1, duration: 300 });
    return new Promise((resolve) => {
      const onKey = (e: KeyboardEvent): void => {
        if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
          this.scene.input.keyboard?.off('keydown', onKey);
          c.destroy();
          resolve();
        }
      };
      this.scene.time.delayedCall(400, () => this.scene.input.keyboard?.on('keydown', onKey));
    });
  }
}
