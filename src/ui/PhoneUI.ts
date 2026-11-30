import Phaser from 'phaser';
import { Sfx } from '@/core/Sfx';
import { COLOR, DEPTH, FONT, GAME_WIDTH } from '@/core/constants';

export interface PhoneMessage {
  /** 'me' = Arjun; anything else is shown as the sender name (useful for group chats). */
  from: string;
  text: string;
}

export interface PhoneThread {
  id: string;
  name: string;
  messages: PhoneMessage[];
}

const W = 300;
const H = 540;
const X = GAME_WIDTH - W - 40;
const Y = 70;
const SCREEN = { x: X + 14, y: Y + 46, w: W - 28, h: H - 92 };

/** Arjun's smartphone: messages, incoming calls, notifications. */
export class PhoneUI {
  private readonly root: Phaser.GameObjects.Container;
  private readonly content: Phaser.GameObjects.Container;
  private readonly header: Phaser.GameObjects.Text;
  private readonly footer: Phaser.GameObjects.Text;

  constructor(private readonly scene: Phaser.Scene) {
    const g = scene.add.graphics();
    g.fillStyle(0x15161a, 1).fillRoundedRect(X, Y, W, H, 32);
    g.lineStyle(3, 0x40434a, 1).strokeRoundedRect(X, Y, W, H, 32);
    g.fillStyle(0x0b1a2a, 1).fillRoundedRect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 10);
    g.fillStyle(0x000000, 1).fillRoundedRect(X + W / 2 - 40, Y + 14, 80, 16, 8);
    this.header = scene.add.text(SCREEN.x + 12, SCREEN.y + 10, '', { fontFamily: FONT.sans, fontSize: '18px', color: COLOR.text, fontStyle: 'bold' });
    this.footer = scene.add
      .text(X + W / 2, Y + H - 28, '', { fontFamily: FONT.mono, fontSize: '12px', color: '#8d8a82' })
      .setOrigin(0.5);
    this.content = scene.add.container(0, 0);
    this.root = scene.add.container(0, 0, [g, this.header, this.content, this.footer]);
    this.root.setScrollFactor(0).setDepth(DEPTH.phone).setVisible(false);
  }

  get isOpen(): boolean {
    return this.root.visible;
  }

  private clear(): void {
    this.content.removeAll(true);
  }

  private open(): void {
    if (!this.root.visible) {
      this.root.setVisible(true);
      this.root.y = 40;
      this.root.alpha = 0;
      this.scene.tweens.add({ targets: this.root, y: 0, alpha: 1, duration: 180 });
    }
  }

  close(): void {
    this.root.setVisible(false);
    this.clear();
  }

  /** Browse message threads until the player closes the phone. */
  browse(threads: PhoneThread[]): Promise<void> {
    this.open();
    return new Promise((resolve) => {
      let view: 'list' | number = 'list';
      const render = (): void => {
        this.clear();
        if (view === 'list') {
          this.header.setText('Messages');
          this.footer.setText('1-9 / click open · TAB close');
          threads.forEach((t, i) => {
            const y = SCREEN.y + 50 + i * 64;
            const row = this.scene.add.rectangle(SCREEN.x + 6, y, SCREEN.w - 12, 56, 0x1d3550, 1).setOrigin(0).setInteractive({ useHandCursor: true });
            const name = this.scene.add.text(SCREEN.x + 16, y + 6, `${i + 1}. ${t.name}`, { fontFamily: FONT.sans, fontSize: '16px', color: COLOR.text, fontStyle: 'bold' });
            const last = t.messages[t.messages.length - 1]?.text ?? '';
            const prev = this.scene.add.text(SCREEN.x + 16, y + 30, last.length > 30 ? last.slice(0, 30) + '…' : last, { fontFamily: FONT.sans, fontSize: '13px', color: '#a9b8c8' });
            row.on('pointerdown', () => {
              view = i;
              Sfx.blip();
              render();
            });
            this.content.add([row, name, prev]);
          });
        } else {
          const t = threads[view];
          this.header.setText(`‹ ${t.name}`);
          this.footer.setText('ESC / BACKSPACE back · TAB close');
          let y = SCREEN.y + 48;
          for (const m of t.messages) {
            const mine = m.from === 'me';
            const label = !mine && m.from !== t.name ? `${m.from}: ` : '';
            const txt = this.scene.add.text(0, 0, label + m.text, {
              fontFamily: FONT.sans,
              fontSize: '14px',
              color: mine ? '#0b1a2a' : COLOR.text,
              wordWrap: { width: SCREEN.w - 70 },
            });
            const bw = txt.width + 20;
            const bh = txt.height + 12;
            const bx = mine ? SCREEN.x + SCREEN.w - bw - 8 : SCREEN.x + 8;
            const bubble = this.scene.add.rectangle(bx, y, bw, bh, mine ? COLOR.goldHex : 0x2a4a6a, 1).setOrigin(0);
            txt.setPosition(bx + 10, y + 6);
            this.content.add([bubble, txt]);
            y += bh + 8;
          }
        }
      };
      const onKey = (e: KeyboardEvent): void => {
        if (e.code === 'Tab' || (view === 'list' && e.code === 'Escape')) {
          e.preventDefault();
          this.scene.input.keyboard?.off('keydown', onKey);
          this.close();
          resolve();
          return;
        }
        if (view !== 'list' && (e.code === 'Escape' || e.code === 'Backspace')) {
          view = 'list';
          render();
          return;
        }
        const n = Number(e.key);
        if (view === 'list' && n >= 1 && n <= threads.length) {
          view = n - 1;
          Sfx.blip();
          render();
        }
      };
      render();
      this.scene.time.delayedCall(60, () => this.scene.input.keyboard?.on('keydown', onKey));
    });
  }

  /** Show an incoming call and wait for the player to answer. */
  incomingCall(caller: string, autoAnswerMs?: number): Promise<void> {
    this.open();
    this.clear();
    this.header.setText('');
    this.footer.setText(autoAnswerMs ? 'Earpiece' : 'E / ENTER / click to answer');
    const cx = SCREEN.x + SCREEN.w / 2;
    const label = this.scene.add.text(cx, SCREEN.y + 90, 'Incoming call', { fontFamily: FONT.sans, fontSize: '15px', color: '#a9b8c8' }).setOrigin(0.5);
    const name = this.scene.add.text(cx, SCREEN.y + 130, caller, { fontFamily: FONT.sans, fontSize: '26px', color: COLOR.text, fontStyle: 'bold', align: 'center', wordWrap: { width: SCREEN.w - 20 } }).setOrigin(0.5);
    const avatar = this.scene.add.circle(cx, SCREEN.y + 230, 46, 0x2a4a6a);
    const initial = this.scene.add.text(cx, SCREEN.y + 230, caller.startsWith('Unknown') ? '?' : caller[0], { fontFamily: FONT.sans, fontSize: '40px', color: COLOR.text }).setOrigin(0.5);
    const answer = this.scene.add.circle(cx, SCREEN.y + SCREEN.h - 70, 30, 0x2fa84f).setInteractive({ useHandCursor: true });
    const icon = this.scene.add.text(cx, SCREEN.y + SCREEN.h - 70, '✆', { fontFamily: FONT.sans, fontSize: '30px', color: '#ffffff' }).setOrigin(0.5);
    this.content.add([label, name, avatar, initial, answer, icon]);

    const shake = this.scene.tweens.add({ targets: this.root, x: { from: -3, to: 3 }, duration: 50, yoyo: true, repeat: -1 });
    const pulse = this.scene.tweens.add({ targets: answer, scale: 1.15, duration: 400, yoyo: true, repeat: -1 });
    Sfx.ring();
    const ringer = this.scene.time.addEvent({ delay: 1400, loop: true, callback: () => Sfx.ring() });

    return new Promise((resolve) => {
      const done = (): void => {
        this.scene.input.keyboard?.off('keydown', onKey);
        answer.off('pointerdown', done);
        ringer.remove();
        shake.stop();
        pulse.stop();
        this.root.x = 0;
        this.inCall(caller);
        resolve();
      };
      const onKey = (e: KeyboardEvent): void => {
        if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') done();
      };
      if (autoAnswerMs) {
        this.scene.time.delayedCall(autoAnswerMs, done);
      } else {
        answer.on('pointerdown', done);
        this.scene.time.delayedCall(60, () => this.scene.input.keyboard?.on('keydown', onKey));
      }
    });
  }

  private inCall(caller: string): void {
    this.clear();
    this.footer.setText('');
    const cx = SCREEN.x + SCREEN.w / 2;
    const name = this.scene.add.text(cx, SCREEN.y + 120, caller, { fontFamily: FONT.sans, fontSize: '22px', color: COLOR.text, fontStyle: 'bold', align: 'center', wordWrap: { width: SCREEN.w - 20 } }).setOrigin(0.5);
    const status = this.scene.add.text(cx, SCREEN.y + 160, '00:00', { fontFamily: FONT.mono, fontSize: '16px', color: '#7fd18f' }).setOrigin(0.5);
    let secs = 0;
    const timer = this.scene.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        secs++;
        if (status.active) status.setText(`00:${String(secs).padStart(2, '0')}`);
        else timer.remove();
      },
    });
    this.content.add([name, status]);
  }

  /** Hang up: brief "Call ended" then hide. */
  async endCall(text = 'Call ended'): Promise<void> {
    this.clear();
    Sfx.hangup();
    const t = this.scene.add.text(SCREEN.x + SCREEN.w / 2, SCREEN.y + 160, text, { fontFamily: FONT.sans, fontSize: '20px', color: '#d55050' }).setOrigin(0.5);
    this.content.add(t);
    await new Promise<void>((r) => this.scene.time.delayedCall(900, () => r()));
    this.close();
  }

  /** Compact call banner used while driving (earpiece): no full phone on screen. */
  earpiece(caller: string, ms: number): void {
    Sfx.ring();
    const bg = this.scene.add.rectangle(X, 16, W, 44, 0x123a22, 0.95).setOrigin(0).setStrokeStyle(1, 0x2fa84f);
    const t = this.scene.add.text(X + 14, 28, `✆  ${caller} · earpiece`, { fontFamily: FONT.sans, fontSize: '16px', color: '#bff0c8' });
    const c = this.scene.add.container(0, -60, [bg, t]).setScrollFactor(0).setDepth(DEPTH.phone);
    this.scene.tweens.add({ targets: c, y: 0, duration: 250, hold: ms, yoyo: true, onComplete: () => c.destroy() });
  }

  /** Small notification banner (vibrate). */
  notify(from: string, text: string): void {
    Sfx.vibrate();
    const bg = this.scene.add.rectangle(X, 16, W, 58, 0x1d3550, 0.96).setOrigin(0).setStrokeStyle(1, 0x40434a);
    const a = this.scene.add.text(X + 12, 22, from, { fontFamily: FONT.sans, fontSize: '14px', color: COLOR.gold, fontStyle: 'bold' });
    const b = this.scene.add.text(X + 12, 42, text.length > 34 ? text.slice(0, 34) + '…' : text, { fontFamily: FONT.sans, fontSize: '13px', color: COLOR.text });
    const c = this.scene.add.container(0, -80, [bg, a, b]).setScrollFactor(0).setDepth(DEPTH.phone);
    this.scene.tweens.add({ targets: c, y: 0, duration: 250, hold: 2600, yoyo: true, onComplete: () => c.destroy() });
  }
}
