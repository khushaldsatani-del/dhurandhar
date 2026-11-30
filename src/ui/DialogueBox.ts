import Phaser from 'phaser';
import { SPEAKERS, type Speaker } from '@/data/characters';
import { GameState } from '@/core/GameState';
import { Sfx } from '@/core/Sfx';
import { COLOR, DEPTH, FONT, GAME_WIDTH } from '@/core/constants';
import { isChoice, type Choice, type Dialogue, type Line } from '@/systems/dialogue/types';

const BOX_X = 40;
const BOX_Y = 548;
const BOX_W = GAME_WIDTH - 80;
const BOX_H = 150;
const CHARS_PER_SEC = 45;

/** Bottom-of-screen dialogue box: typewriter text, name tags, branching choices. */
export class DialogueBox {
  private readonly root: Phaser.GameObjects.Container;
  private readonly nameBg: Phaser.GameObjects.Rectangle;
  private readonly nameText: Phaser.GameObjects.Text;
  private readonly body: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private choiceTexts: Phaser.GameObjects.Text[] = [];
  private readonly subtitle: Phaser.GameObjects.Text;
  private typing?: Phaser.Time.TimerEvent;
  private finishTyping?: () => void;

  constructor(private readonly scene: Phaser.Scene) {
    const bg = scene.add
      .rectangle(BOX_X, BOX_Y, BOX_W, BOX_H, COLOR.panel, 0.92)
      .setOrigin(0)
      .setStrokeStyle(2, COLOR.panelEdge);
    this.nameBg = scene.add.rectangle(BOX_X + 20, BOX_Y - 18, 200, 36, 0x000000, 0.95).setOrigin(0).setStrokeStyle(2, COLOR.goldHex);
    this.nameText = scene.add.text(BOX_X + 36, BOX_Y - 11, '', { fontFamily: FONT.sans, fontSize: '20px', fontStyle: 'bold' });
    this.body = scene.add.text(BOX_X + 32, BOX_Y + 30, '', {
      fontFamily: FONT.sans,
      fontSize: '24px',
      color: COLOR.text,
      wordWrap: { width: BOX_W - 64 },
      lineSpacing: 6,
    });
    this.hint = scene.add.text(BOX_X + BOX_W - 36, BOX_Y + BOX_H - 30, '▼', { fontFamily: FONT.sans, fontSize: '18px', color: COLOR.gold });
    scene.tweens.add({ targets: this.hint, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });

    this.subtitle = scene.add
      .text(GAME_WIDTH / 2, BOX_Y + BOX_H - 40, '', {
        fontFamily: FONT.sans,
        fontSize: '22px',
        color: COLOR.text,
        backgroundColor: '#000000b0',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 900 },
      })
      .setOrigin(0.5, 1)
      .setScrollFactor(0)
      .setDepth(DEPTH.dialogue)
      .setVisible(false);

    this.root = scene.add.container(0, 0, [bg, this.nameBg, this.nameText, this.body, this.hint]);
    this.root.setScrollFactor(0).setDepth(DEPTH.dialogue).setVisible(false);
  }

  get isOpen(): boolean {
    return this.root.visible;
  }

  /** Play a full dialogue (lines + choices). Resolves when the box closes. */
  async play(dialogue: Dialogue): Promise<void> {
    this.root.setVisible(true);
    for (const step of dialogue) {
      if (isChoice(step)) {
        if (step.prompt) await this.showLine(step.prompt);
        const picked = await this.choose(step.choices);
        if (picked.flag) GameState.setFlag(picked.flag[0], picked.flag[1]);
        for (const line of picked.reply ?? []) await this.showLine(line);
      } else {
        await this.showLine(step);
      }
    }
    this.root.setVisible(false);
  }

  /** Ask a question and return the picked choice index (no flags applied). Used by puzzles. */
  async ask(prompt: Line | null, options: string[]): Promise<number> {
    this.root.setVisible(true);
    if (prompt) await this.showLine(prompt);
    const choices = options.map((text) => ({ text }));
    const picked = await this.choose(choices);
    this.root.setVisible(false);
    return choices.indexOf(picked);
  }

  /**
   * Non-blocking subtitles (e.g. phone call while riding): each line shows for a time
   * based on its length; the player keeps control.
   */
  async playAuto(lines: Line[]): Promise<void> {
    this.subtitle.setVisible(true);
    for (const line of lines) {
      const sp: Speaker = SPEAKERS[line.who];
      this.subtitle.setText(sp.name ? `${sp.name}: ${line.text}` : line.text).setColor(sp.color);
      await new Promise<void>((r) => this.scene.time.delayedCall(900 + line.text.length * 45, () => r()));
    }
    this.subtitle.setVisible(false);
  }

  private setSpeaker(line: Line): void {
    const sp: Speaker = SPEAKERS[line.who];
    const hasName = sp.name.length > 0;
    this.nameBg.setVisible(hasName);
    this.nameText.setVisible(hasName).setText(sp.name).setColor(sp.color);
    this.nameBg.setSize(this.nameText.width + 32, 36);
    this.body.setFontStyle(sp.italic ? 'italic' : 'normal');
    this.body.setColor(sp.italic ? '#d8d2c4' : COLOR.text);
  }

  private showLine(line: Line): Promise<void> {
    this.clearChoices();
    this.setSpeaker(line);
    this.body.setVisible(true).setText('');
    this.hint.setVisible(false);

    const full = line.text;
    let i = 0;
    const done = (): void => {
      this.typing?.remove();
      this.typing = undefined;
      this.finishTyping = undefined;
      this.body.setText(full);
      this.hint.setVisible(true);
    };
    this.finishTyping = done;
    this.typing = this.scene.time.addEvent({
      delay: 1000 / CHARS_PER_SEC,
      loop: true,
      callback: () => {
        i++;
        this.body.setText(full.slice(0, i));
        if (i % 4 === 0 && full[i] !== ' ') Sfx.blip();
        if (i >= full.length) done();
      },
    });

    return new Promise((resolve) => {
      const advance = (): void => {
        if (this.finishTyping) {
          this.finishTyping();
          return;
        }
        cleanup();
        resolve();
      };
      const onKey = (e: KeyboardEvent): void => {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE' || e.code === 'NumpadEnter') advance();
      };
      const cleanup = (): void => {
        this.scene.input.keyboard?.off('keydown', onKey);
        this.scene.input.off('pointerdown', advance);
      };
      // Defer listener registration so the key press that opened the box doesn't skip line 1.
      this.scene.time.delayedCall(60, () => {
        this.scene.input.keyboard?.on('keydown', onKey);
        this.scene.input.on('pointerdown', advance);
      });
    });
  }

  private choose(choices: Choice[]): Promise<Choice> {
    this.body.setVisible(false);
    this.hint.setVisible(false);
    this.nameBg.setVisible(false);
    this.nameText.setVisible(false);
    let selected = 0;

    this.choiceTexts = choices.map((c, idx) => {
      const t = this.scene.add
        .text(BOX_X + 40, BOX_Y + 18 + idx * 40, `${idx + 1}.  ${c.text}`, {
          fontFamily: FONT.sans,
          fontSize: '22px',
          color: COLOR.text,
          wordWrap: { width: BOX_W - 100 },
        })
        .setInteractive({ useHandCursor: true });
      t.on('pointerover', () => {
        selected = idx;
        render();
      });
      this.root.add(t);
      return t;
    });

    const render = (): void => {
      this.choiceTexts.forEach((t, idx) => {
        t.setColor(idx === selected ? COLOR.gold : COLOR.dim);
        t.setText(`${idx === selected ? '▶' : '  '} ${idx + 1}.  ${choices[idx].text}`);
      });
    };
    render();

    return new Promise((resolve) => {
      const pick = (idx: number): void => {
        cleanup();
        Sfx.confirm();
        this.clearChoices();
        resolve(choices[idx]);
      };
      const onKey = (e: KeyboardEvent): void => {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') selected = (selected + choices.length - 1) % choices.length;
        else if (e.code === 'ArrowDown' || e.code === 'KeyS') selected = (selected + 1) % choices.length;
        else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') return pick(selected);
        else {
          const n = Number(e.key);
          if (n >= 1 && n <= choices.length) return pick(n - 1);
        }
        render();
      };
      const clickHandlers = this.choiceTexts.map((t, idx) => {
        const h = (): void => pick(idx);
        t.on('pointerdown', h);
        return h;
      });
      const cleanup = (): void => {
        this.scene.input.keyboard?.off('keydown', onKey);
        this.choiceTexts.forEach((t, idx) => t.off('pointerdown', clickHandlers[idx]));
      };
      this.scene.time.delayedCall(60, () => this.scene.input.keyboard?.on('keydown', onKey));
    });
  }

  private clearChoices(): void {
    this.choiceTexts.forEach((t) => t.destroy());
    this.choiceTexts = [];
  }
}
