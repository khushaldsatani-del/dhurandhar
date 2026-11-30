import Phaser from 'phaser';
import type { Hud } from '@/ui/Hud';
import { COLOR, DEPTH } from '@/core/constants';

export interface Interactable {
  id: string;
  x: number;
  y: number;
  /** Shown in the prompt: "[E] {label}". */
  label: string | (() => string);
  radius?: number;
  /** Return false to hide this interactable for now. */
  enabled?: () => boolean;
  /** Draw a pulsing marker (use for current objectives). */
  highlight?: () => boolean;
  onInteract: () => void | Promise<void>;
}

/** Finds the nearest interactable to the player, shows the prompt, fires on E. */
export class InteractionSystem {
  private readonly items: Interactable[] = [];
  private readonly markers = new Map<string, Phaser.GameObjects.Arc>();
  /** Set on keydown so very short taps are never lost between frames. */
  private pressed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly hud: Hud,
    private readonly canAct: () => boolean,
  ) {
    scene.input.keyboard!.on('keydown-E', () => {
      this.pressed = true;
    });
  }

  add(item: Interactable): void {
    this.items.push(item);
    const m = this.scene.add.circle(item.x, item.y, 9, COLOR.goldHex, 0.9).setDepth(DEPTH.roofs).setVisible(false);
    this.scene.tweens.add({ targets: m, scale: 1.8, alpha: 0.15, duration: 800, repeat: -1 });
    this.markers.set(item.id, m);
  }

  remove(id: string): void {
    const i = this.items.findIndex((it) => it.id === id);
    if (i >= 0) this.items.splice(i, 1);
    this.markers.get(id)?.destroy();
    this.markers.delete(id);
  }

  update(px: number, py: number): void {
    for (const it of this.items) {
      const on = (it.enabled?.() ?? true) && (it.highlight?.() ?? false);
      this.markers.get(it.id)?.setVisible(on);
    }

    const pressed = this.pressed;
    this.pressed = false;
    if (!this.canAct()) {
      this.hud.setPrompt(null);
      return;
    }

    let best: Interactable | null = null;
    let bestD = Infinity;
    for (const it of this.items) {
      if (it.enabled && !it.enabled()) continue;
      const d = Phaser.Math.Distance.Between(px, py, it.x, it.y);
      if (d < (it.radius ?? 56) && d < bestD) {
        best = it;
        bestD = d;
      }
    }
    this.hud.setPrompt(best ? `[E]  ${typeof best.label === 'function' ? best.label() : best.label}` : null);

    if (best && pressed) {
      this.hud.setPrompt(null);
      void best.onInteract();
    }
  }
}
