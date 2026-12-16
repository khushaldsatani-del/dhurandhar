import { el, uiRoot } from '@/ui/dom';
import { Sfx } from '@/core/Sfx';

/** Objective panel, interaction prompt, toasts and control hints. */
export class Hud {
  private readonly obj = el('div', 'objective hidden', uiRoot());
  private readonly objText: HTMLDivElement;
  private readonly prompt = el('div', 'prompt hidden', uiRoot());
  private readonly toasts = el('div', 'toasts', uiRoot());
  private readonly controls = el('div', 'controls hidden', uiRoot());
  private hiddenAll = false;
  private objectiveText = '';

  constructor() {
    el('small', '', this.obj, 'OBJECTIVE');
    this.objText = el('div', '', this.obj);
  }

  setObjective(text: string | null, quiet = false): void {
    this.objectiveText = text ?? '';
    this.objText.textContent = this.objectiveText;
    this.obj.classList.toggle('hidden', !text || this.hiddenAll);
    if (text && !quiet) {
      Sfx.objective();
      this.obj.classList.remove('flash');
      void this.obj.offsetWidth;
      this.obj.classList.add('flash');
    }
  }

  setPrompt(text: string | null, key = 'E'): void {
    if (!text) {
      this.prompt.classList.add('hidden');
      return;
    }
    this.prompt.replaceChildren();
    el('b', '', this.prompt, `[${key}] `);
    this.prompt.append(text);
    this.prompt.classList.toggle('hidden', this.hiddenAll);
  }

  setControls(text: string): void {
    this.controls.textContent = text;
    this.controls.classList.toggle('hidden', !text || this.hiddenAll);
  }

  setVisible(v: boolean): void {
    this.hiddenAll = !v;
    this.obj.classList.toggle('hidden', !v || !this.objectiveText);
    this.controls.classList.toggle('hidden', !v || !this.controls.textContent);
    if (!v) this.prompt.classList.add('hidden');
  }

  toast(text: string, ms = 2200): void {
    const t = el('div', 'toast', this.toasts, text);
    setTimeout(() => t.remove(), ms);
    while (this.toasts.childElementCount > 3) this.toasts.firstElementChild?.remove();
  }

  private radioEl: HTMLElement | null = null;
  private radioTimer: ReturnType<typeof setTimeout> | null = null;
  /** GTA-style station banner. */
  radio(station: string, song: string): void {
    this.radioEl?.remove();
    if (this.radioTimer) clearTimeout(this.radioTimer);
    const r = el('div', 'radio', uiRoot());
    el('b', '', r, station);
    if (song) el('span', '', r, song);
    this.radioEl = r;
    this.radioTimer = setTimeout(() => r.remove(), 3500);
  }

  private mbar: HTMLElement | null = null;
  /** Mission timer (seconds left, null = hide) + health 0..1 (null = hide). */
  mission(secondsLeft: number | null, health: number | null, label = 'BIKE'): void {
    if (secondsLeft === null && health === null) {
      this.mbar?.remove();
      this.mbar = null;
      return;
    }
    if (!this.mbar) this.mbar = el('div', 'mbar', uiRoot());
    this.mbar.replaceChildren();
    if (secondsLeft !== null) {
      const s = Math.max(0, Math.ceil(secondsLeft));
      const t = el('div', `timer${s <= 20 ? ' low' : ''}`, this.mbar, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
      void t;
    }
    if (health !== null) {
      el('div', 'label', this.mbar, label);
      const hp = el('div', 'hp', this.mbar);
      const i = el('i', '', hp);
      i.style.width = `${Math.max(0, health) * 100}%`;
      i.style.background = health > 0.5 ? '#5ad06a' : health > 0.25 ? '#e8c840' : '#e04848';
    }
  }

  reset(): void {
    this.mission(null, null);
    this.setObjective(null);
    this.setPrompt(null);
    this.setControls('');
    this.toasts.replaceChildren();
    this.setVisible(true);
  }
}
