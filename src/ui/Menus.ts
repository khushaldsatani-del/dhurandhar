import { el, uiRoot } from '@/ui/dom';
import { GameState } from '@/core/GameState';
import { Settings } from '@/core/Settings';
import { Sfx } from '@/core/Sfx';
import { Voice } from '@/core/Voice';
import { SelfRadio } from '@/core/SelfRadio';

interface Item {
  label: () => string;
  action: () => void;
}

/** Title screen: new game / continue + settings (voice, language, subtitles, 18+). */
export function showTitle(onStart: (sceneKey: string | null) => void): void {
  const hasSave = GameState.load();
  const s = el('div', 'screen', uiRoot());
  el('h1', '', s, 'OPERATION DHURANDHAR');
  el('div', 'sub', s, 'VERSION 1 · THE BEGINNING');
  el('div', 'tag', s, 'Every country has secrets.');
  const menu = el('div', 'menu', s);
  el('div', 'foot', s, 'Working title · prototype · ↑↓ + ENTER · V voice · L language · T subtitles · G 18+');

  let modal: HTMLElement | null = null;
  let songCount = 0;
  void SelfRadio.list().then((l) => {
    songCount = l.length;
    render();
  });
  const close = (key: string | null): void => {
    window.removeEventListener('keydown', onKey);
    Sfx.unlock();
    Sfx.confirm();
    s.remove();
    onStart(key);
  };
  const ageGate = (then: () => void): void => {
    modal = el('div', 'modal', s);
    el('div', '', modal, 'This game contains strong language (Hindi gaali) and mature themes.');
    el('div', '', modal, 'Are you 18 or older?').style.marginTop = '10px';
    const row = el('div', 'row', modal);
    const yes = el('button', '', row, 'Y  Yes, I am 18+');
    const no = el('button', '', row, 'N  No');
    const answer = (v: boolean): void => {
      Settings.confirmAge(v);
      modal?.remove();
      modal = null;
      render();
      then();
    };
    yes.onclick = () => answer(true);
    no.onclick = () => answer(false);
  };
  const newGame = (): void => {
    const go = (): void => {
      GameState.newGame();
      close(null);
    };
    if (!Settings.ageAsked) ageGate(go);
    else go();
  };

  const items: Item[] = [
    { label: () => 'New game', action: newGame },
    ...(hasSave ? [{ label: () => 'Continue', action: () => close(GameState.checkpoint) }] : []),
    { label: () => 'Free roam Delhi', action: () => close('FreeRoam') },
    {
      label: () => `Self Radio: add your songs (${songCount} saved)`,
      action: () =>
        void SelfRadio.pick().then(async (n) => {
          songCount = (await SelfRadio.list()).length;
          render();
          if (n) Sfx.confirm();
        }),
    },
    { label: () => `Voice: ${Settings.voice ? 'ON' : 'OFF'}`, action: () => Settings.toggleVoice() },
    { label: () => `Dialogue language: ${Settings.voiceLangLabel()} (${Voice.clipCount} lines)`, action: () => Settings.toggleVoiceLang() },
    { label: () => `English subtitles: ${Settings.subtitleLabel()}`, action: () => Settings.cycleSubtitles() },
    { label: () => `Graphics: ${Settings.graphics.toUpperCase()} (reload to apply)`, action: () => Settings.cycleGraphics() },
    {
      label: () => `Adult language 18+: ${Settings.ageConfirmed ? (Settings.adult ? 'ON' : 'OFF') : 'OFF (needs 18+ check)'}`,
      action: () => (Settings.ageConfirmed ? Settings.toggleAdult() : ageGate(() => {})),
    },
  ];
  let sel = 0;
  const buttons = items.map((it, i) => {
    const b = el('button', '', menu);
    b.onclick = () => {
      sel = i;
      it.action();
      render();
    };
    return b;
  });
  const render = (): void =>
    buttons.forEach((b, i) => {
      b.textContent = items[i].label();
      b.classList.toggle('sel', i === sel);
    });
  render();

  const onKey = (e: KeyboardEvent): void => {
    if (modal) {
      if (e.code === 'KeyY') (modal.querySelectorAll('button')[0] as HTMLButtonElement).click();
      if (e.code === 'KeyN') (modal.querySelectorAll('button')[1] as HTMLButtonElement).click();
      return;
    }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') sel = (sel + 1) % items.length;
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') sel = (sel + items.length - 1) % items.length;
    else if (e.code === 'Enter' || e.code === 'Space') items[sel].action();
    else if (e.code === 'KeyC' && hasSave) return close(GameState.checkpoint);
    else if (e.code === 'KeyV') Settings.toggleVoice();
    else if (e.code === 'KeyL') Settings.toggleVoiceLang();
    else if (e.code === 'KeyT') Settings.cycleSubtitles();
    else if (e.code === 'KeyG') items[items.length - 1].action();
    else return;
    Sfx.blip();
    render();
  };
  window.addEventListener('keydown', onKey);
}

export function showMissionComplete(label: string, title: string, next: string, onDone: () => void): void {
  Sfx.sting();
  const s = el('div', 'screen', uiRoot());
  el('div', 'sub', s, label);
  el('h1', '', s, title);
  el('div', 'tag', s, next);
  el('div', 'foot', s, 'ENTER  return to title');
  setTimeout(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.code !== 'Enter') return;
      window.removeEventListener('keydown', onKey);
      s.remove();
      onDone();
    };
    window.addEventListener('keydown', onKey);
  }, 2500);
}

/** GTA-style result card. Resolves when the player presses ENTER (retry / continue). */
export function showMissionResult(kind: 'fail' | 'pass', title: string, reason: string, hint = kind === 'fail' ? 'ENTER  retry' : 'ENTER  continue'): Promise<void> {
  if (kind === 'fail') Sfx.hangup();
  else Sfx.sting();
  const s = el('div', `mres ${kind}`, uiRoot());
  el('h2', '', s, title);
  el('p', '', s, reason);
  el('small', '', s, hint);
  return new Promise((resolve) => {
    setTimeout(() => {
      const onKey = (e: KeyboardEvent): void => {
        if (e.code !== 'Enter') return;
        window.removeEventListener('keydown', onKey);
        s.remove();
        resolve();
      };
      window.addEventListener('keydown', onKey);
    }, 900);
  });
}
