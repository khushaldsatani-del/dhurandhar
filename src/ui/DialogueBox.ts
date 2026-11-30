import { SPEAKERS, type Speaker, type SpeakerId } from '@/data/characters';
import { GameState } from '@/core/GameState';
import { Settings } from '@/core/Settings';
import { Voice, type Speech } from '@/core/Voice';
import { Sfx } from '@/core/Sfx';
import { el, uiRoot } from '@/ui/dom';
import { isChoice, resolveLine, type AdultVariant, type Dialogue, type Line } from '@/systems/dialogue/types';

/** Subtitle text for a line ('' = hide because it is spoken and subtitles are off). */
export function displayText(line: { text: string }, speaking: boolean): string {
  if (Settings.subtitles === 'en') return line.text;
  return speaking ? '' : line.text;
}

/** Would this line be voiced right now (in the chosen voice language)? */
export function willSpeak(line: { text: string; hi?: string; who?: SpeakerId }): boolean {
  if (!Settings.voice) return false;
  const spoken = Voice.spokenText(line);
  if (!spoken || spoken.replace(/[.…\s]/g, '').length === 0) return false;
  return Voice.hasClip(spoken, line.who ?? 'arjun') || Voice.available;
}

/** Bottom dialogue box: portrait, name, voice + subtitles, typewriter, choices. */
export class DialogueBox {
  private readonly box = el('div', 'dialogue hidden', uiRoot());
  private readonly portrait = el('div', 'portrait', this.box);
  private readonly img = el('img', '', this.portrait);
  private readonly body = el('div', 'body', this.box);
  private readonly name = el('div', 'name', this.body);
  private readonly text = el('div', 'text', this.body);
  private readonly choicesEl = el('div', 'choices hidden', this.body);
  private readonly hint = el('div', 'hint', this.box, '▼');
  private readonly subtitle = el('div', 'subtitle hidden', uiRoot());
  private speech?: Speech;

  get isOpen(): boolean {
    return !this.box.classList.contains('hidden');
  }

  stop(): void {
    this.speech?.cancel();
    this.box.classList.add('hidden');
    this.subtitle.classList.add('hidden');
  }

  async play(dialogue: Dialogue): Promise<void> {
    this.box.classList.remove('hidden');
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
    this.box.classList.add('hidden');
  }

  async ask(prompt: Line | null, options: { text: string; hi?: string }[]): Promise<number> {
    this.box.classList.remove('hidden');
    if (prompt) await this.showLine(prompt);
    const picked = await this.choose(options);
    this.box.classList.add('hidden');
    return options.indexOf(picked);
  }

  /** Non-blocking subtitles (earpiece call while riding). */
  async playAuto(lines: Line[]): Promise<void> {
    this.subtitle.classList.remove('hidden');
    for (const raw of lines) {
      const line = resolveLine(raw);
      const sp: Speaker = SPEAKERS[line.who];
      const speak = willSpeak(line);
      const shown = displayText(line, speak);
      this.subtitle.textContent = shown ? `${sp.name}: ${shown}` : `🔊 ${sp.name}`;
      this.subtitle.style.color = sp.color;
      if (speak) {
        this.speech = Voice.speak(line);
        await this.speech.done;
        await sleep(220);
      } else await sleep(900 + line.text.length * 45);
    }
    this.subtitle.classList.add('hidden');
  }

  private setSpeaker(line: Line): void {
    const sp: Speaker = SPEAKERS[line.who];
    this.name.textContent = sp.name;
    this.name.style.color = sp.color;
    this.name.style.borderColor = sp.color;
    this.name.classList.toggle('hidden', !sp.name);
    this.portrait.classList.toggle('hidden', !sp.portrait);
    if (sp.portrait) {
      this.img.src = `assets/portraits/${sp.portrait}.svg`;
      this.portrait.style.borderColor = sp.color;
      this.portrait.style.opacity = sp.italic ? '0.8' : '1';
    }
    this.text.classList.toggle('italic', !!sp.italic);
  }

  private showLine(raw: Line): Promise<void> {
    const line = resolveLine(raw);
    this.choicesEl.classList.add('hidden');
    this.text.classList.remove('hidden', 'speaking');
    this.setSpeaker(line);
    const speak = willSpeak(line);
    const shown = displayText(line, speak);
    this.hint.classList.add('hidden');

    return new Promise((resolve) => {
      let finished = false;
      let typing: ReturnType<typeof setInterval> | null = null;
      const end = (): void => {
        if (finished) return;
        finished = true;
        if (typing) clearInterval(typing);
        window.removeEventListener('keydown', onKey);
        this.box.removeEventListener('pointerdown', advance);
        resolve();
      };
      const finishTyping = (): boolean => {
        if (!typing) return false;
        clearInterval(typing);
        typing = null;
        this.text.textContent = shown;
        this.hint.classList.remove('hidden');
        return true;
      };
      const advance = (): void => {
        if (finishTyping()) return;
        this.speech?.cancel();
        end();
      };
      const onKey = (e: KeyboardEvent): void => {
        if (e.repeat) return;
        if (['Space', 'Enter', 'KeyE', 'NumpadEnter'].includes(e.code)) advance();
      };

      if (speak) {
        if (shown) this.text.textContent = shown;
        else {
          this.text.textContent = '🔊  · · ·';
          this.text.classList.add('speaking');
        }
        this.hint.classList.remove('hidden');
        this.speech = Voice.speak(line);
        void this.speech.done.then(() => sleep(320)).then(end);
      } else {
        const chars = graphemes(shown);
        let i = 0;
        this.text.textContent = '';
        typing = setInterval(() => {
          i++;
          this.text.textContent = chars.slice(0, i).join('');
          if (i % 4 === 0) Sfx.blip();
          if (i >= chars.length) finishTyping();
        }, 22);
      }
      setTimeout(() => {
        if (finished) return;
        window.addEventListener('keydown', onKey);
        this.box.addEventListener('pointerdown', advance);
      }, 80);
    });
  }

  private choose<T extends { text: string; hi?: string; adult?: AdultVariant }>(choices: T[]): Promise<T> {
    this.text.classList.add('hidden');
    this.name.classList.add('hidden');
    this.portrait.classList.add('hidden');
    this.hint.classList.add('hidden');
    this.choicesEl.classList.remove('hidden');
    this.choicesEl.replaceChildren();
    let sel = 0;
    const rows = choices.map((c, i) => {
      const r = el('div', 'choice click', this.choicesEl);
      r.addEventListener('mouseenter', () => {
        sel = i;
        render();
      });
      r.addEventListener('click', () => pick(i));
      void c;
      return r;
    });
    const render = (): void =>
      rows.forEach((r, i) => {
        r.textContent = `${i === sel ? '▶' : '  '} ${i + 1}.  ${resolveLine(choices[i]).text}`;
        r.classList.toggle('sel', i === sel);
      });
    render();
    let resolveFn: (c: T) => void = () => {};
    const onKey = (e: KeyboardEvent): void => {
      if (e.repeat) return;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') sel = (sel + choices.length - 1) % choices.length;
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') sel = (sel + 1) % choices.length;
      else if (['Enter', 'Space', 'KeyE'].includes(e.code)) return pick(sel);
      else {
        const n = Number(e.key);
        if (n >= 1 && n <= choices.length) return pick(n - 1);
      }
      render();
    };
    const pick = (i: number): void => {
      window.removeEventListener('keydown', onKey);
      Sfx.confirm();
      this.choicesEl.classList.add('hidden');
      this.text.classList.remove('hidden');
      resolveFn(choices[i]);
    };
    setTimeout(() => window.addEventListener('keydown', onKey), 80);
    return new Promise((r) => (resolveFn = r));
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function graphemes(text: string): string[] {
  try {
    return Array.from(new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(text), (g) => g.segment);
  } catch {
    return Array.from(text);
  }
}
