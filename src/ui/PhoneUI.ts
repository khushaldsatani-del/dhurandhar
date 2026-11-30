import { el, uiRoot } from '@/ui/dom';
import { Sfx } from '@/core/Sfx';

export interface PhoneMessage {
  /** 'me' = Arjun; otherwise the sender's name. */
  from: string;
  text: string;
}
export interface PhoneThread {
  id: string;
  name: string;
  messages: PhoneMessage[];
}

/** Arjun's smartphone: messages, incoming calls, notifications. */
export class PhoneUI {
  private readonly phone = el('div', 'phone hidden', uiRoot());
  private readonly screen = el('div', 'screen', this.phone);
  private readonly foot = el('div', 'foot', this.phone);
  private timer: ReturnType<typeof setInterval> | null = null;

  get isOpen(): boolean {
    return !this.phone.classList.contains('hidden');
  }

  close(): void {
    this.phone.classList.add('hidden', 'ringing');
    this.phone.classList.remove('ringing');
    if (this.timer) clearInterval(this.timer);
  }

  browse(threads: PhoneThread[]): Promise<void> {
    this.phone.classList.remove('hidden');
    return new Promise((resolve) => {
      let view: number | null = null;
      const render = (): void => {
        this.screen.replaceChildren();
        if (view === null) {
          el('div', 'head', this.screen, 'Messages');
          this.foot.textContent = '1-9 / click open · TAB close';
          threads.forEach((t, i) => {
            const r = el('div', 'row click', this.screen);
            el('b', '', r, `${i + 1}. ${t.name}`);
            const last = t.messages[t.messages.length - 1]?.text ?? '';
            el('span', '', r, last.length > 32 ? last.slice(0, 32) + '…' : last);
            r.addEventListener('click', () => {
              view = i;
              render();
            });
          });
        } else {
          const t = threads[view];
          el('div', 'head', this.screen, `‹ ${t.name}`);
          this.foot.textContent = 'ESC back · TAB close';
          for (const m of t.messages) {
            const label = m.from !== 'me' && m.from !== t.name ? `${m.from}: ` : '';
            el('div', m.from === 'me' ? 'msg me' : 'msg', this.screen, label + m.text);
          }
        }
      };
      const onKey = (e: KeyboardEvent): void => {
        if (e.code === 'Tab' || (view === null && e.code === 'Escape')) {
          e.preventDefault();
          window.removeEventListener('keydown', onKey);
          this.close();
          resolve();
        } else if (view !== null && (e.code === 'Escape' || e.code === 'Backspace')) {
          view = null;
          render();
        } else {
          const n = Number(e.key);
          if (view === null && n >= 1 && n <= threads.length) {
            view = n - 1;
            Sfx.blip();
            render();
          }
        }
      };
      render();
      setTimeout(() => window.addEventListener('keydown', onKey), 80);
    });
  }

  incomingCall(caller: string): Promise<void> {
    this.phone.classList.remove('hidden');
    this.phone.classList.add('ringing');
    this.screen.replaceChildren();
    this.foot.textContent = 'E / ENTER / click to answer';
    const c = el('div', 'call', this.screen);
    el('div', '', c, 'Incoming call');
    el('div', 'head', c, caller);
    el('div', 'avatar', c, caller.startsWith('Unknown') ? '?' : caller[0]);
    const ans = el('div', 'answer click', c, '✆');
    Sfx.ring();
    const ring = setInterval(() => Sfx.ring(), 1400);
    return new Promise((resolve) => {
      const done = (): void => {
        clearInterval(ring);
        window.removeEventListener('keydown', onKey);
        this.phone.classList.remove('ringing');
        this.screen.replaceChildren();
        this.foot.textContent = '';
        const cc = el('div', 'call', this.screen);
        el('div', 'head', cc, caller);
        const st = el('div', '', cc, '00:00');
        st.style.color = '#7fd18f';
        let s = 0;
        this.timer = setInterval(() => (st.textContent = `00:${String(++s).padStart(2, '0')}`), 1000);
        resolve();
      };
      const onKey = (e: KeyboardEvent): void => {
        if (['KeyE', 'Enter', 'Space'].includes(e.code)) done();
      };
      ans.addEventListener('click', done);
      setTimeout(() => window.addEventListener('keydown', onKey), 80);
    });
  }

  async endCall(text = 'Call ended'): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    this.screen.replaceChildren();
    const c = el('div', 'call', this.screen);
    el('div', '', c, text).style.color = '#d55050';
    Sfx.hangup();
    await new Promise((r) => setTimeout(r, 900));
    this.close();
  }

  notify(from: string, text: string): void {
    Sfx.vibrate();
    const b = el('div', 'banner', uiRoot());
    el('b', '', b, from);
    b.append(text.length > 40 ? text.slice(0, 40) + '…' : text);
    setTimeout(() => b.remove(), 3000);
  }

  earpiece(caller: string, ms: number): void {
    Sfx.ring();
    const b = el('div', 'banner call', uiRoot(), `✆  ${caller} · earpiece`);
    setTimeout(() => b.remove(), ms);
  }
}
