import Phaser from 'phaser';
import { DEPTH } from '@/core/constants';

/**
 * Motorcycle physics (top-down, arcade-realistic).
 *  - Power curve: strong pull at low speed, tapering towards top speed; 5 gears (for sound/HUD).
 *  - Grip: sideways velocity is scrubbed by tyre grip. Handbrake (SPACE) cuts rear grip → slides/drifts.
 *  - Steering: smoothed input; sharpest at medium speed, calmer at high speed, none when stopped.
 *  - Collisions: velocity is read back from the physics body every frame, so hits bounce naturally.
 *  - Boost (SHIFT): extra power + top speed while the tank lasts; recharges when not used.
 * Keys: W/↑ throttle · S/↓ brake/reverse · A/D steer · SPACE handbrake · SHIFT boost.
 */
export class BikeController {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  heading = 0;
  vx = 0;
  vy = 0;

  readonly maxSpeed = 470; // ≈ 105 km/h
  readonly boostMax = 600; // ≈ 133 km/h
  private readonly power = 560;
  private readonly brakeForce = 720;
  private readonly rollDrag = 60;
  private readonly airDrag = 0.0009;

  steer = 0; // smoothed -1..1
  throttle = 0; // smoothed 0..1
  slip = 0; // 0..1 (for screech + skid marks)
  boostTank = 1; // 0..1
  boosting = false;
  braking = false;
  stunUntil = 0;
  /** Speed at the end of the last update (= speed going into a collision). */
  lastSpeed = 0;

  private readonly keys: Record<'W' | 'A' | 'S' | 'D' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'SPACE' | 'SHIFT', Phaser.Input.Keyboard.Key>;

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    private readonly canDrive: () => boolean,
  ) {
    this.sprite = scene.physics.add.sprite(x, y, texture).setDepth(DEPTH.vehicles);
    this.sprite.setSize(22, 22);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setBounce(0.35);
    this.keys = scene.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE,SHIFT') as BikeController['keys'];
  }

  setHeading(rad: number): void {
    this.heading = rad;
    this.sprite.rotation = rad;
  }

  get speed(): number {
    return Math.hypot(this.vx, this.vy);
  }

  /** Signed speed along the heading (negative = reversing). */
  get forwardSpeed(): number {
    return this.vx * Math.cos(this.heading) + this.vy * Math.sin(this.heading);
  }

  get kmh(): number {
    return Math.round(this.speed / 4.5);
  }

  /** Gear 1-5 and RPM within that gear (0..1), for the engine sound and HUD. */
  get gear(): { n: number; rpm: number } {
    const s = Math.abs(this.forwardSpeed);
    const tops = [90, 180, 270, 370, 470, 620];
    let n = 0;
    while (n < tops.length - 1 && s > tops[n]) n++;
    const lo = n === 0 ? 0 : tops[n - 1];
    return { n: n + 1, rpm: Phaser.Math.Clamp((s - lo) / (tops[n] - lo), 0, 1) * 0.85 + 0.15 };
  }

  update(dtMs: number): void {
    const dt = Math.min(dtMs, 50) / 1000;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    // Read back post-collision velocity so bounces and pushes feel physical.
    this.vx = body.velocity.x;
    this.vy = body.velocity.y;

    const k = this.keys;
    const now = this.scene.time.now;
    const active = this.canDrive() && now >= this.stunUntil;
    const thrIn = active && (k.W.isDown || k.UP.isDown) ? 1 : 0;
    const brkIn = active && (k.S.isDown || k.DOWN.isDown) ? 1 : 0;
    const steerIn = active ? (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0) : 0;
    const handbrake = active && k.SPACE.isDown;
    this.braking = !!brkIn;
    const wantBoost = active && k.SHIFT.isDown && thrIn > 0 && this.boostTank > 0.02;

    // Smooth inputs (no instant full lock — feels like leaning a real bike)
    this.steer = Phaser.Math.Linear(this.steer, steerIn, Math.min(1, dt * 7));
    this.throttle = Phaser.Math.Linear(this.throttle, thrIn, Math.min(1, dt * 6));

    this.boosting = wantBoost;
    this.boostTank = Phaser.Math.Clamp(this.boostTank + (this.boosting ? -dt / 2.6 : dt / 7), 0, 1);

    const fx = Math.cos(this.heading);
    const fy = Math.sin(this.heading);
    const rx = -fy;
    const ry = fx;
    let vf = this.vx * fx + this.vy * fy; // forward component
    let vl = this.vx * rx + this.vy * ry; // lateral component
    const speed = Math.abs(vf);

    // Longitudinal forces
    const top = this.boosting ? this.boostMax : this.maxSpeed;
    if (this.throttle > 0.01) {
      const curve = Math.max(0, 1 - (Math.max(vf, 0) / top) ** 2);
      vf += this.throttle * this.power * (this.boosting ? 1.6 : 1) * curve * dt;
    }
    if (brkIn) {
      if (vf > 15) vf -= this.brakeForce * dt;
      else vf = Math.max(vf - 160 * dt, -110); // reverse
    }
    if (!thrIn && !brkIn) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (this.rollDrag + speed * 0.25) * dt); // engine braking
    vf -= vf * Math.abs(vf) * this.airDrag * dt;
    if (handbrake) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 260 * dt);
    if (!active && now < this.stunUntil) vf *= 1 - 3 * dt;

    // Steering: authority rises with speed then eases off at high speed
    const sf = Phaser.Math.Clamp(speed / 70, 0, 1) * (1 - 0.45 * Phaser.Math.Clamp(speed / this.maxSpeed, 0, 1));
    let yaw = this.steer * 3.1 * sf * Math.sign(vf || 1);
    if (handbrake && speed > 120) yaw *= 1.7; // rear steps out → drift
    this.heading += yaw * dt;

    // Lateral grip
    const grip = handbrake ? 1.6 : speed > 380 && Math.abs(this.steer) > 0.8 ? 5 : 9;
    vl *= Math.max(0, 1 - grip * dt);
    this.slip = Phaser.Math.Clamp((Math.abs(vl) - 25) / 160, 0, 1);

    // Recompose with the new heading
    const nfx = Math.cos(this.heading);
    const nfy = Math.sin(this.heading);
    this.vx = nfx * vf + -nfy * vl;
    this.vy = nfy * vf + nfx * vl;
    body.setVelocity(this.vx, this.vy);
    this.lastSpeed = Math.hypot(this.vx, this.vy);

    // Visual: rotate with heading + a little lean-in
    this.sprite.rotation = this.heading + this.steer * 0.12 * sf;
    this.sprite.setScale(1, 1 - Math.abs(this.steer) * 0.12 * sf);
  }

  /** Called on collision with impact speed; stuns steering briefly on big hits. */
  crash(impact: number): void {
    if (impact > 260) this.stunUntil = this.scene.time.now + 650;
    this.heading += (Math.random() - 0.5) * Math.min(0.9, impact / 500);
  }
}
