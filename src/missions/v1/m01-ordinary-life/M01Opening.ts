import Phaser from 'phaser';
import { Cinematic } from '@/systems/Cinematic';
import { wait, tweenAsync } from '@/core/async';
import { GameState } from '@/core/GameState';
import { Sfx } from '@/core/Sfx';
import { FONT, GAME_HEIGHT, GAME_WIDTH } from '@/core/constants';
import { M01 } from '@/data/dialogue/v1/m01';

/** Scene 1.1 — Opening cinematic: sound cues, V.O., sunrise over Delhi, title card. */
export class M01Opening extends Phaser.Scene {
  private skipped = false;

  constructor() {
    super('M01Opening');
  }

  create(): void {
    this.skipped = false;
    GameState.setCheckpoint(this.scene.key);
    const cine = new Cinematic(this);
    cine.setBlack(1);
    this.buildSunrise();

    const skip = this.add
      .text(GAME_WIDTH - 20, GAME_HEIGHT - 20, 'ESC  skip', { fontFamily: FONT.mono, fontSize: '13px', color: '#666' })
      .setOrigin(1)
      .setDepth(2000);
    this.input.keyboard!.once('keydown-ESC', () => this.finish());
    void this.play(cine).then(() => this.finish());
    skip.setAlpha(0.8);
  }

  private async play(cine: Cinematic): Promise<void> {
    await wait(this, 800);
    Sfx.vibrate();
    await cine.soundCues(M01.opening.cues, 1000);
    for (const line of M01.opening.vo) {
      if (this.skipped) return;
      await cine.caption(line.text, { hold: 1600, hi: line.hi, who: line.who });
    }
    if (this.skipped) return;
    await cine.toBlack(0, 2000);
    await wait(this, 3500);
    if (this.skipped) return;
    await cine.titleCard(M01.opening.card, 1800);
    await cine.toBlack(1, 900);
  }

  private finish(): void {
    if (this.skipped) return;
    this.skipped = true;
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('M01Apartment'));
  }

  /** Placeholder sunrise: dawn sky brightening, sun rising, skyline lights switching off, a train, a cyclist. */
  private buildSunrise(): void {
    const W = GAME_WIDTH;
    const H = GAME_HEIGHT;
    const day = this.add.graphics();
    day.fillGradientStyle(0x7fb2e0, 0x7fb2e0, 0xf6c27a, 0xf6c27a, 1).fillRect(0, 0, W, H);
    const dawn = this.add.graphics();
    dawn.fillGradientStyle(0x0b1530, 0x0b1530, 0x6a3a5a, 0x6a3a5a, 1).fillRect(0, 0, W, H);

    const sun = this.add.circle(W * 0.7, H * 0.85, 60, 0xffd27a);
    this.add.circle(W * 0.7, H * 0.85, 90, 0xffd27a, 0.15);

    // Skyline silhouettes with lit windows
    const rng = new Phaser.Math.RandomDataGenerator(['delhi']);
    const windows: Phaser.GameObjects.Rectangle[] = [];
    let x = 0;
    while (x < W) {
      const w = rng.between(60, 140);
      const h = rng.between(120, 300);
      this.add.rectangle(x, H - 120 - h, w, h, 0x1a1420).setOrigin(0);
      for (let wy = H - 120 - h + 16; wy < H - 140; wy += 26) {
        for (let wx = x + 10; wx < x + w - 14; wx += 22) {
          if (rng.frac() < 0.35) windows.push(this.add.rectangle(wx, wy, 8, 12, 0xffd98a).setOrigin(0));
        }
      }
      x += w + rng.between(4, 20);
    }
    // Rail line + train
    this.add.rectangle(0, H - 128, W, 6, 0x2b2228).setOrigin(0);
    const train = this.add.container(-700, H - 150);
    for (let i = 0; i < 7; i++) train.add(this.add.rectangle(i * 96, 0, 90, 22, 0x2d3a52).setOrigin(0));
    // Street
    this.add.rectangle(0, H - 120, W, 120, 0x2a2420).setOrigin(0);
    this.add.rectangle(0, H - 70, W, 4, 0x555048).setOrigin(0);
    const cyclist = this.add.container(W + 40, H - 92, [
      this.add.circle(-10, 10, 8, 0x111111),
      this.add.circle(14, 10, 8, 0x111111),
      this.add.rectangle(0, -4, 14, 20, 0xd9d9d9),
      this.add.rectangle(10, -2, 16, 10, 0xf2f2f2), // newspapers
    ]);
    const stall = this.add.rectangle(180, H - 140, 90, 40, 0x6b4a2b).setOrigin(0);
    this.add.text(stall.x + 45, stall.y + 20, 'CHAI', { fontFamily: FONT.sans, fontSize: '14px', color: '#ffd98a' }).setOrigin(0.5);
    this.time.addEvent({
      delay: 500,
      loop: true,
      callback: () => {
        const p = this.add.circle(225, H - 145, 6, 0xffffff, 0.4);
        this.tweens.add({ targets: p, y: p.y - 60, alpha: 0, scale: 2.5, duration: 2000, onComplete: () => p.destroy() });
      },
    });

    // Animate the sunrise across ~12s
    void tweenAsync(this, { targets: dawn, alpha: 0, duration: 12000, delay: 7500 });
    this.tweens.add({ targets: sun, y: H * 0.35, duration: 14000, delay: 7500, ease: 'Sine.easeOut' });
    windows.forEach((win) => this.tweens.add({ targets: win, alpha: 0, duration: 300, delay: 9000 + rng.between(0, 7000) }));
    this.tweens.add({ targets: train, x: W + 50, duration: 9000, delay: 9500 });
    this.tweens.add({ targets: cyclist, x: -60, duration: 10000, delay: 8500 });
  }
}
