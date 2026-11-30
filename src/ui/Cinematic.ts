import { el, uiRoot } from '@/ui/dom';
import { Voice } from '@/core/Voice';
import { displayText, willSpeak } from '@/ui/DialogueBox';
import type { SpeakerId } from '@/data/characters';

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Letterbox bars, fades to black, captions, sound cues, title cards, readable notes. */
export class Cinematic {
  private readonly black: HTMLDivElement;

  constructor() {
    el('div', 'bar top', uiRoot());
    el('div', 'bar bottom', uiRoot());
    this.black = el('div', 'black', uiRoot());
  }

  async letterbox(on: boolean): Promise<void> {
    uiRoot().classList.toggle('cine-on', on);
    await sleep(500);
  }

  async toBlack(alpha: 0 | 1, ms = 800): Promise<void> {
    this.black.style.transition = `opacity ${ms}ms`;
    this.black.style.opacity = String(alpha);
    await sleep(ms);
  }

  setBlack(alpha: number): void {
    this.black.style.transition = 'none';
    this.black.style.opacity = String(alpha);
    void this.black.offsetWidth;
  }

  async caption(text: string, opts: { hold?: number; hi?: string; who?: SpeakerId } = {}): Promise<void> {
    const line = { text, hi: opts.hi, who: opts.who ?? ('vo' as SpeakerId) };
    const speak = willSpeak(line);
    const shown = displayText(line, speak);
    const c = el('div', 'caption', uiRoot(), shown);
    void c.offsetWidth;
    c.style.opacity = '1';
    await sleep(600);
    if (speak) {
      await Voice.speak(line).done;
      await sleep(400);
    } else await sleep(opts.hold ?? 1800);
    c.style.opacity = '0';
    await sleep(600);
    c.remove();
  }

  async soundCues(cues: string[], each = 900): Promise<void> {
    const box = el('div', 'cues', uiRoot());
    for (const cue of cues) {
      el('div', '', box, cue);
      await sleep(each);
    }
    await sleep(700);
    box.remove();
  }

  async titleCard(text: string, hold = 2200): Promise<void> {
    const t = el('div', 'titlecard', uiRoot());
    for (let i = 1; i <= text.length; i++) {
      t.textContent = text.slice(0, i);
      await sleep(42);
    }
    await sleep(hold);
    t.remove();
  }

  showCard(title: string, body: string): Promise<void> {
    const c = el('div', 'card', uiRoot());
    if (title) el('small', '', c, title);
    c.append(body);
    el('span', 'k', c, 'press E / SPACE');
    return new Promise((resolve) => {
      const onKey = (e: KeyboardEvent): void => {
        if (['KeyE', 'Space', 'Enter'].includes(e.code)) {
          window.removeEventListener('keydown', onKey);
          c.remove();
          resolve();
        }
      };
      setTimeout(() => window.addEventListener('keydown', onKey), 350);
    });
  }

  reset(): void {
    uiRoot().classList.remove('cine-on');
  }
}
