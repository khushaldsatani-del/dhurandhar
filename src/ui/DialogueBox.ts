import Phaser from 'phaser';
import { SPEAKERS, type Speaker, type SpeakerId } from '@/data/characters';
import { GameState } from '@/core/GameState';
import { Settings } from '@/core/Settings';
import { Voice, type Speech } from '@/core/Voice';
import { Sfx } from '@/core/Sfx';
import { COLOR, DEPTH, FONT, GAME_WIDTH } from '@/core/constants';
import { isChoice, resolveLine, type AdultVariant, type Dialogue, type Line } from '@/systems/dialogue/types';

const BOX_X = 40;
const BOX_Y = 548;
const BOX_W = GAME_WIDTH - 80;
const BOX_H = 150;
const CHARS_PER_SEC = 45;
const SPEAKING = '🔊  · · ·';

/** Text the player sees for a line: English subtitles, or '' when subtitles are off and the line is spoken. */
export function displayText(line: { text: string; hi?: string }, speaking: boolean): string {
  if (Settings.subtitles === 'en') return line.text;
  // Subtitles off: only hide text when the line is actually being spoken.
  return speaking ? '' : line.text;
}

function graphemes(text: string): string[] {
  try {
    return Array.from(new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(text), (g) => g.segment);
  } catch {
    return Array.from(text);
  }
}

export function willSpeak(line: { hi?: string; who?: SpeakerId }): boolean {
  if (!Settings.voice || !line.hi || line.hi.replace(/[.…\s]/g, '').length === 0) return false;
  return Voice.hasClip(line.hi, line.who ?? 'arjun') || Voice.available;
}

/**
 * Bottom-of-screen dialogue box: Hindi voice, subtitles (off / Hindi / English),
 * typewriter text when silent, name tags and branching choices.
 */
export class DialogueBox {
  private readonly root: Phaser.GameObjects.Container;
  private readonly nameBg: Phaser.GameObjects.Rectangle;
  private readonly nameText: Phaser.GameObjects.Text;
  private readonly body: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly subtitle: Phaser.GameObjects.Text;
  private readonly portrait: Phaser.GameObjects.Image;
  private readonly portraitFrame: Phaser.GameObjects.Rectangle;
  private choiceTexts: Phaser.GameObjects.Text[] = [];
  private typing?: Phaser.Time.TimerEvent;
  private finishTyping?: () => void;
  private speech?: Speech;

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
      lineSpacing: 8,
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

    // Portrait sits on the left, overlapping the top edge of the box.
    this.portraitFrame = scene.add.rectangle(BOX_X + 14, BOX_Y - 34, 132, 132, 0x000000).setOrigin(0).setStrokeStyle(3, COLOR.goldHex);
    this.portrait = scene.add.image(BOX_X + 16, BOX_Y - 32, '__DEFAULT').setOrigin(0).setDisplaySize(128, 128);

    this.root = scene.add.container(0, 0, [bg, this.nameBg, this.nameText, this.body, this.hint, this.portraitFrame, this.portrait]);
    this.root.setScrollFactor(0).setDepth(DEPTH.dialogue).setVisible(false);
    scene.events.once('shutdown', () => this.speech?.cancel());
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
        const said = resolveLine(picked);
        if (willSpeak({ ...said, who: 'arjun' })) await this.showLine({ who: 'arjun', text: said.text, hi: said.hi });
        for (const line of picked.reply ?? []) await this.showLine(line);
      } else {
        await this.showLine(step);
      }
    }
    this.root.setVisible(false);
  }

  /** Ask a question and return the picked option index (no flags applied). Used by puzzles. */
  async ask(prompt: Line | null, options: { text: string; hi?: string }[]): Promise<number> {
    this.root.setVisible(true);
    if (prompt) await this.showLine(prompt);
    const picked = await this.choose(options);
    this.root.setVisible(false);
    return options.indexOf(picked);
  }

  /** Non-blocking subtitles (e.g. an earpiece call while riding): the player keeps control. */
  async playAuto(lines: Line[]): Promise<void> {
    this.subtitle.setVisible(true);
    for (const raw of lines) {
      const line = resolveLine(raw);
      const sp: Speaker = SPEAKERS[line.who];
      const speak = willSpeak(line);
      const shown = displayText(line, speak);
      this.subtitle.setText(shown ? (sp.name ? `${sp.name}: ${shown}` : shown) : `🔊 ${sp.name}`).setColor(sp.color);
      if (speak) {
        this.speech = Voice.speak(line.hi!, line.who);
        await this.speech.done;
        await this.delay(250);
      } else {
        await this.delay(900 + line.text.length * 45);
      }
    }
    this.subtitle.setVisible(false);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((r) => this.scene.time.delayedCall(ms, () => r()));
  }

  private setSpeaker(line: Line): void {
    const sp: Speaker = SPEAKERS[line.who];
    const hasName = sp.name.length > 0;
    this.nameBg.setVisible(hasName);
    this.nameText.setVisible(hasName).setText(sp.name).setColor(sp.color);
    this.nameBg.setSize(this.nameText.width + 32, 36);

    // Portrait (shift name + text right when shown)
    const key = sp.portrait ? `portrait-${sp.portrait}` : '';
    const has = !!key && this.scene.textures.exists(key);
    this.portrait.setVisible(has);
    this.portraitFrame.setVisible(has).setStrokeStyle(3, Phaser.Display.Color.HexStringToColor(sp.color).color);
    if (has) this.portrait.setTexture(key).setDisplaySize(128, 128).setAlpha(sp.italic ? 0.75 : 1);
    const left = has ? BOX_X + 160 : BOX_X + 20;
    this.nameBg.setX(left);
    this.nameText.setX(left + 16);
    this.body.setX(has ? BOX_X + 168 : BOX_X + 32);
    this.body.setWordWrapWidth(has ? BOX_W - 200 : BOX_W - 64);
    this.body.setFontStyle(sp.italic ? 'italic' : 'normal');
    this.body.setColor(sp.italic ? '#d8d2c4' : COLOR.text);
  }

  private showLine(raw: Line): Promise<void> {
    const line = resolveLine(raw);
    this.clearChoices();
    this.setSpeaker(line);
    this.body.setVisible(true).setText('');
    this.hint.setVisible(false);

    const speak = willSpeak(line);
    const shown = displayText(line, speak);

    return new Promise((resolve) => {
      let finished = false;
      const cleanup = (): void => {
        this.scene.input.keyboard?.off('keydown', onKey);
        this.scene.input.off('pointerdown', advance);
      };
      const end = (): void => {
        if (finished) return;
        finished = true;
        cleanup();
        resolve();
      };
      const advance = (): void => {
        if (this.finishTyping) {
          this.finishTyping();
          return;
        }
        this.speech?.cancel();
        end();
      };
      const onKey = (e: KeyboardEvent): void => {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE' || e.code === 'NumpadEnter') advance();
      };

      if (speak) {
        // Voice line: show the subtitle (or a speaking indicator) and auto-advance when speech ends.
        if (shown) this.body.setText(shown);
        else this.body.setText(SPEAKING).setColor(COLOR.dim);
        this.hint.setVisible(true);
        this.speech = Voice.speak(line.hi!, line.who);
        void this.speech.done.then(() => this.delay(350)).then(end);
      } else {
        // Silent line: typewriter, wait for the player. Step by grapheme so Hindi conjuncts never split.
        const chars = graphemes(shown);
        let i = 0;
        const done = (): void => {
          this.typing?.remove();
          this.typing = undefined;
          this.finishTyping = undefined;
          this.body.setText(shown);
          this.hint.setVisible(true);
        };
        this.finishTyping = done;
        this.typing = this.scene.time.addEvent({
          delay: 1000 / CHARS_PER_SEC,
          loop: true,
          callback: () => {
            i++;
            this.body.setText(chars.slice(0, i).join(''));
            if (i % 4 === 0 && chars[i] !== ' ') Sfx.blip();
            if (i >= chars.length) done();
          },
        });
      }

      // Defer listener registration so the key press that opened the box doesn't skip line 1.
      this.scene.time.delayedCall(60, () => {
        if (finished) return;
        this.scene.input.keyboard?.on('keydown', onKey);
        this.scene.input.on('pointerdown', advance);
      });
    });
  }

  private choose<T extends { text: string; hi?: string; adult?: AdultVariant }>(choices: T[]): Promise<T> {
    this.body.setVisible(false);
    this.hint.setVisible(false);
    this.nameBg.setVisible(false);
    this.nameText.setVisible(false);
    this.portrait.setVisible(false);
    this.portraitFrame.setVisible(false);
    let selected = 0;
    const label = (c: T): string => resolveLine(c).text;

    this.choiceTexts = choices.map((_c, idx) => {
      const t = this.scene.add
        .text(BOX_X + 40, BOX_Y + 18 + idx * 40, '', {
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
        t.setText(`${idx === selected ? '▶' : '  '} ${idx + 1}.  ${label(choices[idx])}`);
      });
    };
    render();

    return new Promise((resolve) => {
      const pick = (idx: number): void => {
        cleanup();
        Sfx.confirm();
        this.clearChoices();
        this.body.setVisible(true);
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
