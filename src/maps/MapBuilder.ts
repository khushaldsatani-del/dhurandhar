import Phaser from 'phaser';
import { DEPTH, FONT } from '@/core/constants';

/**
 * Helpers for code-built placeholder maps (until Tiled maps exist in public/assets/maps/).
 * Coordinates are top-left based (x, y, w, h).
 */
export class MapBuilder {
  readonly solids: Phaser.Physics.Arcade.StaticGroup;

  constructor(private readonly scene: Phaser.Scene) {
    this.solids = scene.physics.add.staticGroup();
  }

  floor(x: number, y: number, w: number, h: number, color: number, alpha = 1): Phaser.GameObjects.Rectangle {
    return this.scene.add.rectangle(x, y, w, h, color, alpha).setOrigin(0).setDepth(DEPTH.floor);
  }

  /** Textured floor (tiled noise texture, e.g. 'asphalt', 'pavement', 'ground'). */
  texFloor(x: number, y: number, w: number, h: number, key: string, depth: number = DEPTH.floor): Phaser.GameObjects.TileSprite {
    return this.scene.add.tileSprite(x, y, w, h, key).setOrigin(0).setDepth(depth);
  }

  /** Solid block (wall, furniture, building). */
  solid(x: number, y: number, w: number, h: number, color: number, depth: number = DEPTH.furniture): Phaser.GameObjects.Rectangle {
    const r = this.scene.add.rectangle(x + w / 2, y + h / 2, w, h, color).setDepth(depth);
    this.solids.add(r);
    return r;
  }

  /** Furniture with a small label (placeholder art). */
  furniture(x: number, y: number, w: number, h: number, color: number, label?: string, solid = true): Phaser.GameObjects.Rectangle {
    const r = solid ? this.solid(x, y, w, h, color) : this.scene.add.rectangle(x + w / 2, y + h / 2, w, h, color).setDepth(DEPTH.furniture);
    r.setStrokeStyle(2, 0x000000, 0.25);
    if (label) this.label(x + w / 2, y + h / 2, label);
    return r;
  }

  label(x: number, y: number, text: string, size = 12, color = '#00000099'): Phaser.GameObjects.Text {
    return this.scene.add
      .text(x, y, text, { fontFamily: FONT.sans, fontSize: `${size}px`, color, align: 'center' })
      .setOrigin(0.5)
      .setDepth(DEPTH.furniture + 1);
  }

  /** Horizontal wall from x1→x2 at y, with optional door gaps [from, to] along X. */
  hWall(x1: number, x2: number, y: number, gaps: [number, number][] = [], t = 14, color = 0x3d3a36): void {
    for (const [a, b] of this.segments(x1, x2, gaps)) this.solid(a, y - t / 2, b - a, t, color, DEPTH.roofs);
  }

  /** Vertical wall from y1→y2 at x, with optional door gaps along Y. */
  vWall(y1: number, y2: number, x: number, gaps: [number, number][] = [], t = 14, color = 0x3d3a36): void {
    for (const [a, b] of this.segments(y1, y2, gaps)) this.solid(x - t / 2, a, t, b - a, color, DEPTH.roofs);
  }

  private segments(start: number, end: number, gaps: [number, number][]): [number, number][] {
    const out: [number, number][] = [];
    let cur = start;
    for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) {
      if (a > cur) out.push([cur, a]);
      cur = Math.max(cur, b);
    }
    if (cur < end) out.push([cur, end]);
    return out;
  }
}
