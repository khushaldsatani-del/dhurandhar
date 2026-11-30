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

  setPrompt(text: string | null): void {
    if (!text) {
      this.prompt.classList.add('hidden');
      return;
    }
    this.prompt.replaceChildren();
    el('b', '', this.prompt, '[E] ');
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

  reset(): void {
    this.setObjective(null);
    this.setPrompt(null);
    this.setControls('');
    this.toasts.replaceChildren();
    this.setVisible(true);
  }
}
