import Phaser from 'phaser';
import { DEPTH } from '@/core/constants';

/**
 * Arcade-style motorcycle: W/↑ throttle, S/↓ brake & reverse, A/D steer, SPACE handbrake.
 * Steering scales with speed so the bike can't spin on the spot.
 */
export class BikeController {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  speed = 0;
  maxSpeed = 360;
  accel = 260;
  brake = 520;
  drag = 140;
  turnRate = 2.8; // rad/s at full steering authority
  private readonly keys: Record<'W' | 'A' | 'S' | 'D' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'SPACE', Phaser.Input.Keyboard.Key>;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    private readonly canDrive: () => boolean,
  ) {
    this.sprite = scene.physics.add.sprite(x, y, texture).setDepth(DEPTH.vehicles);
    this.sprite.setSize(18, 18);
    this.sprite.setCollideWorldBounds(true);
    this.keys = scene.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE') as BikeController['keys'];
  }

  update(dtMs: number): void {
    const dt = dtMs / 1000;
    const k = this.keys;
    const active = this.canDrive();
    const throttle = active && (k.W.isDown || k.UP.isDown);
    const reverse = active && (k.S.isDown || k.DOWN.isDown);
    const steer = active ? (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0) : 0;

    if (throttle) this.speed += this.accel * dt;
    else if (reverse) this.speed -= (this.speed > 0 ? this.brake : this.accel * 0.4) * dt;
    else this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), this.drag * dt);
    if (active && k.SPACE.isDown) this.speed *= 1 - 3 * dt;
    if (!active) this.speed *= 1 - 2.5 * dt;

    this.speed = Phaser.Math.Clamp(this.speed, -90, this.maxSpeed);
    const authority = Phaser.Math.Clamp(Math.abs(this.speed) / 120, 0, 1) * Math.sign(this.speed || 1);
    this.sprite.rotation += steer * this.turnRate * authority * dt;

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(Math.cos(this.sprite.rotation) * this.speed, Math.sin(this.sprite.rotation) * this.speed);
  }

  /** Called on collision: lose most speed and bounce slightly. */
  bump(factor = -0.25): void {
    this.speed *= factor;
  }

  get kmh(): number {
    return Math.round(Math.abs(this.speed) / 4.5);
  }
}
