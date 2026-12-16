import * as THREE from 'three';
import { node } from '@/world/delhiCity';
import { makeScooter, type Vehicle3D } from '@/world/vehicles';

/**
 * Chain-snatcher on a scooter: rides a loop through the streets (on the left, weaving),
 * speeds up when the player gets close, slows for corners. Ram him to catch him.
 */
const LOOP = ['N3', 'N5', 'N6', 'N2', 'N3', 'N4', 'N8', 'N7', 'N5', 'N6', 'N2'];

export class Snatcher {
  readonly v: Vehicle3D;
  x: number;
  z: number;
  yaw = -Math.PI / 2;
  speed = 15;
  private target = 0;
  private t = 0;
  fallen = false;
  private fallT = 0;

  constructor(
    group: THREE.Object3D,
    x: number,
    z: number,
  ) {
    this.v = makeScooter(Math.random);
    this.v.root.traverse((o) => (o.castShadow = true));
    group.add(this.v.root);
    this.x = x;
    this.z = z;
  }

  private waypoint(i: number): { x: number; z: number } {
    const n = node(LOOP[i % LOOP.length]);
    const p = node(LOOP[(i + LOOP.length - 1) % LOOP.length]);
    // keep left of the road centre (Indian traffic)
    const dx = n.x - p.x;
    const dz = n.z - p.z;
    const l = Math.hypot(dx, dz) || 1;
    return { x: n.x + (dz / l) * 2.5, z: n.z + (-dx / l) * 2.5 };
  }

  update(dt: number, px: number, pz: number): void {
    if (this.fallen) {
      this.fallT = Math.min(1, this.fallT + dt * 3);
      this.v.lean!.rotation.z = this.fallT * 1.4;
      return;
    }
    this.t += dt;
    const w = this.waypoint(this.target);
    const dx = w.x - this.x;
    const dz = w.z - this.z;
    const d = Math.hypot(dx, dz);
    if (d < 6) this.target++;
    const want = Math.atan2(-dx, -dz);
    let diff = want - this.yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.yaw += THREE.MathUtils.clamp(diff, -2.2 * dt, 2.2 * dt);
    const toPlayer = Math.hypot(px - this.x, pz - this.z);
    const corner = Math.abs(diff) > 0.5 ? 9 : 0;
    const panic = toPlayer < 18 ? 4 : toPlayer > 60 ? -3 : 0;
    const target = 17 + panic - corner;
    this.speed += (target - this.speed) * Math.min(1, dt * 1.5);
    const weave = Math.sin(this.t * 1.7) * 0.8;
    this.x += (-Math.sin(this.yaw) * this.speed + Math.cos(this.yaw) * weave) * dt;
    this.z += (-Math.cos(this.yaw) * this.speed - Math.sin(this.yaw) * weave) * dt;
    this.v.root.position.set(this.x, 0, this.z);
    this.v.root.rotation.y = this.yaw;
    this.v.lean!.rotation.z = -THREE.MathUtils.clamp(diff * 0.8 + weave * 0.05, -0.5, 0.5);
    for (const wh of this.v.wheels) wh.rotation.x -= (this.speed * dt) / this.v.wheelRadius;
  }

  fall(): void {
    this.fallen = true;
    this.speed = 0;
  }

  reset(x: number, z: number, yaw: number, target: number): void {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.target = target;
    this.fallen = false;
    this.fallT = 0;
    this.speed = 15;
    this.v.lean!.rotation.z = 0;
  }

  dispose(group: THREE.Object3D): void {
    group.remove(this.v.root);
  }
}
