import type { CollisionWorld, Hit } from '@/engine/Collision';

export interface BikeInput {
  throttle: boolean;
  brake: boolean;
  steer: number; // -1 left … +1 right
  handbrake: boolean;
  boost: boolean;
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/**
 * Motorcycle dynamics using a kinematic bicycle model (what real bikes do):
 *   yaw rate = speed / wheelbase × tan(steer angle)
 * Holding left gives a constant turning circle (not endless spinning). The maximum steer angle
 * shrinks with speed (31° at walking pace → ~2.5° at 100 km/h), and the bars self-centre on release.
 * Lean angle follows physics: tan(lean) = v·ω / g.
 * Units: metres, seconds, radians. yaw = THREE rotation.y (forward = (-sin yaw, -cos yaw)).
 */
export class BikePhysics {
  x: number;
  z: number;
  yaw: number;
  v = 0; // m/s along heading (negative = reverse)
  steer = 0; // -1..1 smoothed bar position
  lean = 0; // radians, + = leaning right
  slip = 0; // drift angle (radians)
  boostTank = 1;
  boosting = false;
  yawRate = 0;
  throttle01 = 0;
  stunned = 0;

  readonly wheelbase = 1.35;
  readonly radius = 0.55;
  readonly top = 30.5; // ≈ 110 km/h
  readonly boostTop = 37.5; // ≈ 135 km/h

  constructor(x: number, z: number, yaw: number) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
  }

  get kmh(): number {
    return Math.abs(this.v) * 3.6;
  }

  get gear(): { n: number; rpm: number } {
    const kmh = this.kmh;
    const tops = [22, 42, 62, 84, 110, 140];
    let n = 0;
    while (n < tops.length - 1 && kmh > tops[n]) n++;
    const lo = n === 0 ? 0 : tops[n - 1];
    return { n: n + 1, rpm: clamp((kmh - lo) / (tops[n] - lo), 0, 1) * 0.85 + 0.15 };
  }

  /** Advance the simulation. Returns the deepest wall hit (with impact speed) if any. */
  step(dt: number, inp: BikeInput, world: CollisionWorld): (Hit & { impact: number }) | null {
    const stunned = this.stunned > 0;
    if (stunned) this.stunned -= dt;
    const steerIn = stunned ? 0 : clamp(inp.steer, -1, 1);
    // Bars: move toward input; self-centre faster when released
    const rate = steerIn !== 0 ? 3.0 : 5.0;
    this.steer += clamp(steerIn - this.steer, -rate * dt, rate * dt);

    const spd = Math.abs(this.v);
    const k = Math.pow(clamp(spd / 30, 0, 1), 0.6);
    const maxSteer = 0.54 * (1 - k) + 0.045 * k;
    const delta = this.steer * maxSteer;
    let yawRate = (this.v / this.wheelbase) * Math.tan(delta);
    const drifting = inp.handbrake && spd > 7 && !stunned;
    if (drifting) yawRate *= 1.5;
    this.yawRate = yawRate;
    this.yaw -= yawRate * dt;

    // Longitudinal
    this.boosting = !stunned && inp.boost && inp.throttle && this.boostTank > 0.02;
    this.boostTank = clamp(this.boostTank + (this.boosting ? -dt / 3 : dt / 8), 0, 1);
    const top = this.boosting ? this.boostTop : this.top;
    let a = 0;
    this.throttle01 += ((inp.throttle && !stunned ? 1 : 0) - this.throttle01) * Math.min(1, dt * 6);
    if (inp.throttle && !stunned && this.v >= -0.5) a += (this.boosting ? 8 : 5.4) * Math.max(0, 1 - (this.v / top) ** 2);
    if (inp.brake && !stunned) {
      if (this.v > 0.4) a -= 9.5;
      else a -= this.v > -2.5 ? 2.5 : 0; // slow reverse
    }
    if (!inp.throttle && !inp.brake) a -= Math.sign(this.v) * Math.min(Math.abs(this.v) / dt, 0.7 + 0.011 * this.v * this.v);
    if (inp.handbrake) a -= Math.sign(this.v) * Math.min(Math.abs(this.v) / dt, 4.5);
    this.v += a * dt;
    if (stunned) this.v *= 1 - 2.5 * dt;

    // Drift: velocity direction lags the heading
    const slipTarget = drifting ? clamp(-yawRate * 0.35, -0.6, 0.6) : 0;
    this.slip += (slipTarget - this.slip) * Math.min(1, dt * (drifting ? 3 : 5));
    const dirYaw = this.yaw + this.slip;
    this.x += -Math.sin(dirYaw) * this.v * dt;
    this.z += -Math.cos(dirYaw) * this.v * dt;

    // Lean from physics (centripetal), smoothed
    const leanTarget = clamp(Math.atan((this.v * yawRate) / 9.81), -0.8, 0.8);
    this.lean += (leanTarget - this.lean) * Math.min(1, dt * 7);

    // Walls / buildings
    const pos = { x: this.x, z: this.z };
    const hit = world.resolve(pos, this.radius);
    if (hit) {
      this.x = pos.x;
      this.z = pos.z;
      const fx = -Math.sin(dirYaw) * Math.sign(this.v || 1);
      const fz = -Math.cos(dirYaw) * Math.sign(this.v || 1);
      const into = -(fx * hit.nx + fz * hit.nz); // 1 = head-on
      const impact = Math.max(0, into) * Math.abs(this.v);
      if (into > 0.3) this.v *= into > 0.85 ? -0.15 : 1 - into * 0.8;
      else this.v *= 0.97; // glancing scrape
      return { ...hit, impact };
    }
    return null;
  }

  /** Lose speed from an external hit (vehicle, cow, pedestrian). */
  knock(factor: number, stunSeconds = 0): void {
    this.v *= factor;
    if (stunSeconds) this.stunned = stunSeconds;
  }
}
