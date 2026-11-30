import Phaser from 'phaser';
import { DEPTH } from '@/core/constants';

/** Top-down on-foot movement (WASD / arrows). The sprite faces its movement direction. */
export class Walker {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  speed = 170;
  private readonly keys: Record<'W' | 'A' | 'S' | 'D' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT', Phaser.Input.Keyboard.Key>;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    private readonly canMove: () => boolean,
  ) {
    this.sprite = scene.physics.add.sprite(x, y, texture).setDepth(DEPTH.actors);
    this.sprite.setCircle(10, this.sprite.width / 2 - 10, this.sprite.height / 2 - 10);
    this.sprite.setCollideWorldBounds(true);
    this.keys = scene.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Walker['keys'];
  }

  update(): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (!this.canMove()) {
      body.setVelocity(0, 0);
      return;
    }
    const k = this.keys;
    const dx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const dy = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    const v = new Phaser.Math.Vector2(dx, dy).normalize().scale(this.speed);
    body.setVelocity(v.x, v.y);
    if (dx || dy) {
      const target = Math.atan2(dy, dx);
      this.sprite.rotation = Phaser.Math.Angle.RotateTo(this.sprite.rotation, target, 0.25);
    }
  }

  face(x: number, y: number): void {
    this.sprite.rotation = Phaser.Math.Angle.Between(this.sprite.x, this.sprite.y, x, y);
  }
}
