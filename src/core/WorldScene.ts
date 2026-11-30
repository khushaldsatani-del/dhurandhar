import Phaser from 'phaser';
import { Hud } from '@/ui/Hud';
import { DialogueBox } from '@/ui/DialogueBox';
import { PhoneUI, type PhoneThread } from '@/ui/PhoneUI';
import { Cinematic } from '@/systems/Cinematic';
import { InteractionSystem } from '@/systems/InteractionSystem';
import { GameState } from '@/core/GameState';
import { Settings } from '@/core/Settings';
import { Voice } from '@/core/Voice';
import type { Dialogue } from '@/systems/dialogue/types';

/**
 * Base class for every playable scene. Provides the shared UI (HUD, dialogue, phone, cinematics),
 * the interaction system and a "busy" lock so input is ignored during dialogue and cutscenes.
 */
export abstract class WorldScene extends Phaser.Scene {
  hud!: Hud;
  dialogue!: DialogueBox;
  phone!: PhoneUI;
  cine!: Cinematic;
  interactions!: InteractionSystem;
  /** Threads available when the player opens the phone with TAB. */
  phoneThreads: PhoneThread[] = [];
  phoneEnabled = true;

  private busyCount = 0;
  private cooldownUntil = 0;

  /** Call at the start of create(). */
  protected initWorld(opts: { checkpoint?: boolean } = {}): void {
    this.busyCount = 0;
    this.cooldownUntil = 0;
    this.hud = new Hud(this);
    this.dialogue = new DialogueBox(this);
    this.phone = new PhoneUI(this);
    this.cine = new Cinematic(this);
    this.interactions = new InteractionSystem(this, this.hud, () => this.canAct());

    const kb = this.input.keyboard!;
    kb.addCapture('TAB,SPACE,UP,DOWN,LEFT,RIGHT');
    kb.on('keydown-TAB', () => {
      if (!this.phoneEnabled || !this.canAct() || this.phoneThreads.length === 0) return;
      void this.lock(() => this.phone.browse(this.phoneThreads));
    });
    kb.on('keydown-V', () => this.hud.toast(`Hindi voice: ${Settings.toggleVoice() ? 'ON' : 'OFF'}`, 1200));
    kb.on('keydown-G', () => {
      if (!Settings.ageConfirmed) return this.hud.toast('Adult language needs the 18+ check (title screen)', 1600);
      this.hud.toast(`Adult language (18+): ${Settings.toggleAdult() ? 'ON' : 'OFF'}`, 1200);
    });
    kb.on('keydown-T', () => this.hud.toast(`English subtitles: ${Settings.subtitleLabel(Settings.cycleSubtitles())}`, 1200));
    this.events.once('shutdown', () => Voice.stop());
    if (opts.checkpoint !== false) GameState.setCheckpoint(this.scene.key);
  }

  get busy(): boolean {
    return this.busyCount > 0;
  }

  /** True when the player may move / interact. */
  canAct(): boolean {
    return this.busyCount === 0 && this.time.now >= this.cooldownUntil;
  }

  /** Run an async sequence with player input locked. */
  async lock<T>(fn: () => Promise<T>): Promise<T> {
    this.busyCount++;
    try {
      return await fn();
    } finally {
      this.busyCount--;
      this.cooldownUntil = this.time.now + 200;
    }
  }

  say(d: Dialogue): Promise<void> {
    return this.lock(() => this.dialogue.play(d));
  }

  /** Locked cutscene with letterbox bars and hidden HUD. */
  cutscene(fn: () => Promise<void>): Promise<void> {
    return this.lock(async () => {
      this.hud.setVisible(false);
      await this.cine.letterbox(true, 400);
      try {
        await fn();
      } finally {
        await this.cine.letterbox(false, 400);
        this.hud.setVisible(true);
      }
    });
  }

  /** Fade to black and start another scene. */
  async goTo(key: string, data?: object): Promise<void> {
    this.busyCount++;
    await this.cine.toBlack(1, 700);
    this.scene.start(key, data);
  }
}
