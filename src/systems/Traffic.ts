import Phaser from 'phaser';
import { DEPTH } from '@/core/constants';

/**
 * Simple lane-based traffic. Vehicles drive along straight lanes, keep distance from the
 * vehicle ahead, stop at red signals and wrap around at the lane ends (fading in/out).
 * India drives on the LEFT — lane positions in map data should respect that.
 */
export interface Lane {
  axis: 'h' | 'v';
  /** Fixed coordinate (y for horizontal lanes, x for vertical). */
  at: number;
  from: number;
  to: number;
  dir: 1 | -1;
  count: number;
}

export interface Signal {
  x: number;
  y: number;
  /** Half-size of the junction box (stop lines are just outside it). */
  half: { h: number; v: number };
  /** Which axis currently has green. */
  green: 'h' | 'v';
  lights: Phaser.GameObjects.Arc[];
}

interface Vehicle {
  img: Phaser.Physics.Arcade.Image;
  lane: Lane;
  pos: number;
  cruise: number;
  speed: number;
  lastHonk: number;
  lastNearMiss: number;
}

const TEXTURES = ['car-0', 'car-1', 'car-2', 'car-3', 'car-4', 'auto', 'auto', 'bus', 'scooter', 'scooter', 'truck'];

export class Traffic {
  readonly group: Phaser.Physics.Arcade.Group;
  private readonly vehicles: Vehicle[] = [];
  readonly signals: Signal[] = [];
  /** The player's vehicle: traffic brakes and honks when it is in the way. */
  player?: { sprite: Phaser.GameObjects.Components.Transform; speed: () => number };
  onHonk?: (x: number, y: number) => void;
  onNearMiss?: (x: number, y: number) => void;

  constructor(
    private readonly scene: Phaser.Scene,
    lanes: Lane[],
  ) {
    this.group = scene.physics.add.group({ immovable: true, allowGravity: false });
    const rng = new Phaser.Math.RandomDataGenerator(['traffic']);
    for (const lane of lanes) {
      const len = Math.abs(lane.to - lane.from);
      for (let i = 0; i < lane.count; i++) {
        const tex = TEXTURES[rng.between(0, TEXTURES.length - 1)];
        const img = this.group.create(0, 0, tex) as Phaser.Physics.Arcade.Image;
        img.setDepth(DEPTH.vehicles);
        (img.body as Phaser.Physics.Arcade.Body).pushable = false;
        const cruise = tex === 'bus' || tex === 'truck' ? 85 : tex === 'auto' ? 115 : tex === 'scooter' ? 175 : rng.between(130, 185);
        this.vehicles.push({ img, lane, pos: (len / lane.count) * i + rng.between(0, 40), cruise, speed: cruise, lastHonk: 0, lastNearMiss: 0 });
      }
    }
  }

  addSignal(x: number, y: number, halfH: number, halfV: number): void {
    const lights: Phaser.GameObjects.Arc[] = [];
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const pole = this.scene.add.rectangle(x + dx * (halfH + 14), y + dy * (halfV + 14), 10, 22, 0x222222).setDepth(DEPTH.roofs);
      lights.push(this.scene.add.circle(pole.x, pole.y, 5, 0x00ff00).setDepth(DEPTH.roofs + 1));
    }
    const s: Signal = { x, y, half: { h: halfH, v: halfV }, green: 'h', lights };
    this.signals.push(s);
    this.scene.time.addEvent({
      delay: 6500,
      loop: true,
      callback: () => {
        s.green = s.green === 'h' ? 'v' : 'h';
        this.paint(s);
      },
    });
    this.paint(s);
  }

  private paint(s: Signal): void {
    // Corners 0,3 face horizontal traffic; 1,2 face vertical traffic.
    s.lights.forEach((l, i) => {
      const forH = i === 0 || i === 3;
      const green = (forH && s.green === 'h') || (!forH && s.green === 'v');
      l.setFillStyle(green ? 0x33dd55 : 0xdd3333);
    });
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000;
    for (const v of this.vehicles) {
      const { lane } = v;
      const len = Math.abs(lane.to - lane.from);
      let target = v.cruise;

      // Keep distance from the vehicle ahead in the same lane.
      for (const o of this.vehicles) {
        if (o === v || o.lane !== lane) continue;
        let gap = o.pos - v.pos;
        if (gap < 0) gap += len;
        if (gap < 95) target = Math.min(target, gap < 70 ? 0 : o.speed);
      }

      // Red lights.
      const world = this.worldPos(v);
      for (const s of this.signals) {
        if (s.green === lane.axis) continue;
        const along = lane.axis === 'h' ? world.x : world.y;
        const across = lane.axis === 'h' ? world.y : world.x;
        const centerAlong = lane.axis === 'h' ? s.x : s.y;
        const centerAcross = lane.axis === 'h' ? s.y : s.x;
        const halfAlong = lane.axis === 'h' ? s.half.h : s.half.v;
        const halfAcross = lane.axis === 'h' ? s.half.v : s.half.h;
        if (Math.abs(across - centerAcross) > halfAcross) continue;
        const stopLine = centerAlong - lane.dir * (halfAlong + 30);
        const dist = (stopLine - along) * lane.dir;
        if (dist > 0 && dist < 90) target = 0;
      }

      // Brake (and honk) for the player if they are in the lane ahead.
      const now = this.scene.time.now;
      if (this.player) {
        const px = this.player.sprite.x;
        const py = this.player.sprite.y;
        const ahead = (lane.axis === 'h' ? px - world.x : py - world.y) * lane.dir;
        const side = lane.axis === 'h' ? py - world.y : px - world.x;
        if (ahead > 0 && ahead < 120 && Math.abs(side) < 26) {
          target = Math.min(target, ahead < 70 ? 0 : 40);
          if (now - v.lastHonk > 2500 && v.speed > 40) {
            v.lastHonk = now;
            this.onHonk?.(world.x, world.y);
          }
        }
        // Near miss: player flashes past at speed without touching
        const d = Phaser.Math.Distance.Between(px, py, world.x, world.y);
        if (d < 48 && d > 26 && this.player.speed() > 230 && now - v.lastNearMiss > 3000) {
          v.lastNearMiss = now;
          this.onNearMiss?.(world.x, world.y);
        }
      }

      v.speed = Phaser.Math.Linear(v.speed, target, Math.min(1, dt * (target < v.speed ? 5 : 2)));
      v.pos = (v.pos + v.speed * dt) % len;
      const p = this.worldPos(v);
      v.img.setPosition(p.x, p.y);
      v.img.setRotation(lane.axis === 'h' ? (lane.dir === 1 ? 0 : Math.PI) : lane.dir === 1 ? Math.PI / 2 : -Math.PI / 2);
      const edge = Math.min(v.pos, len - v.pos);
      v.img.setAlpha(Phaser.Math.Clamp(edge / 60, 0, 1));
      (v.img.body as Phaser.Physics.Arcade.Body).enable = edge > 30;
    }
  }

  private worldPos(v: Vehicle): { x: number; y: number } {
    const { lane } = v;
    const along = lane.dir === 1 ? Math.min(lane.from, lane.to) + v.pos : Math.max(lane.from, lane.to) - v.pos;
    return lane.axis === 'h' ? { x: along, y: lane.at } : { x: lane.at, y: along };
  }
}
