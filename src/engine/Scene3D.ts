import * as THREE from 'three';
import { UI } from '@/ui/UI';
import { Input } from '@/engine/Input';
import { GameState } from '@/core/GameState';
import { Settings } from '@/core/Settings';
import { Voice } from '@/core/Voice';
import type { Dialogue } from '@/systems/dialogue/types';
import type { PhoneThread } from '@/ui/PhoneUI';

/**
 * Base class for every 3D scene: owns a THREE.Scene + camera, gives access to the shared UI,
 * and provides the "busy" lock so player input is ignored during dialogue and cutscenes.
 */
export abstract class Scene3D {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.3, 1200);
  readonly ui = UI;
  phoneThreads: PhoneThread[] = [];
  phoneEnabled = true;
  /** Save a checkpoint when this scene starts. */
  checkpoint = true;
  private hooks: ((dt: number) => boolean)[] = [];
  private busyCount = 0;
  private cooldownUntil = 0;
  protected time = 0;

  constructor(readonly key: string) {}

  /** Build the scene. Called once when the scene starts. */
  abstract enter(): void | Promise<void>;
  /** Per-frame logic. */
  abstract tick(dt: number): void;

  start(): void {
    if (this.checkpoint) GameState.setCheckpoint(this.key);
    void this.enter();
  }

  update(dt: number): void {
    this.time += dt * 1000;
    // Global hotkeys
    if (Input.justPressed('Tab') && this.phoneEnabled && this.canAct() && this.phoneThreads.length) {
      void this.lock(() => this.ui.phone.browse(this.phoneThreads));
    }
    if (Input.justPressed('KeyV')) this.ui.hud.toast(`Voice: ${Settings.toggleVoice() ? 'ON' : 'OFF'}`, 1200);
    if (Input.justPressed('KeyL')) this.ui.hud.toast(`Dialogue language: ${(Settings.toggleVoiceLang(), Settings.voiceLangLabel())}`, 1400);
    if (Input.justPressed('KeyT')) this.ui.hud.toast(`English subtitles: ${Settings.subtitleLabel(Settings.cycleSubtitles())}`, 1200);
    if (Input.justPressed('KeyG')) {
      if (!Settings.ageConfirmed) this.ui.hud.toast('Adult language needs the 18+ check (title screen)', 1600);
      else this.ui.hud.toast(`Adult language (18+): ${Settings.toggleAdult() ? 'ON' : 'OFF'}`, 1200);
    }
    this.tick(dt);
    if (this.hooks.length) this.hooks = this.hooks.filter((h) => !h(dt));
  }

  /** Run fn every frame until it returns true (for scripted movement in cutscenes). */
  until(fn: (dt: number) => boolean): Promise<void> {
    return new Promise((resolve) =>
      this.hooks.push((dt) => {
        const done = fn(dt);
        if (done) resolve();
        return done;
      }),
    );
  }

  get busy(): boolean {
    return this.busyCount > 0;
  }

  canAct(): boolean {
    return this.busyCount === 0 && this.time >= this.cooldownUntil;
  }

  async lock<T>(fn: () => Promise<T>): Promise<T> {
    this.busyCount++;
    try {
      return await fn();
    } finally {
      this.busyCount--;
      this.cooldownUntil = this.time + 220;
    }
  }

  say(d: Dialogue): Promise<void> {
    return this.lock(() => this.ui.dialogue.play(d));
  }

  cutscene(fn: () => Promise<void>): Promise<void> {
    return this.lock(async () => {
      this.ui.hud.setVisible(false);
      await this.ui.cine.letterbox(true);
      try {
        await fn();
      } finally {
        await this.ui.cine.letterbox(false);
        this.ui.hud.setVisible(true);
      }
    });
  }

  resize(w: number, h: number): void {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Free GPU memory. */
  dispose(): void {
    Voice.stop();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose?.();
    });
  }
}
