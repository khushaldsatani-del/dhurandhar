import * as THREE from 'three';

export type CamMode = 'chase' | 'far' | 'helmet';

/** Third-person chase camera behind a vehicle (+ helmet cam). Press C to cycle. */
export class ChaseCamera {
  mode: CamMode = 'chase';
  private camYaw = 0;
  private readonly look = new THREE.Vector3();
  private initialised = false;

  constructor(private readonly cam: THREE.PerspectiveCamera) {}

  cycle(): CamMode {
    this.mode = this.mode === 'chase' ? 'far' : this.mode === 'far' ? 'helmet' : 'chase';
    this.initialised = false;
    return this.mode;
  }

  /** size: 1 = bike, ~1.6 = car (camera sits further back and higher). */
  update(dt: number, x: number, z: number, yaw: number, speed: number, lean: number, bump = 0, size = 1): void {
    if (!this.initialised) {
      this.camYaw = yaw;
      this.initialised = true;
    }
    // smooth heading follow (shortest angle)
    let d = yaw - this.camYaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.camYaw += d * Math.min(1, dt * (this.mode === 'helmet' ? 20 : 4.5));
    const fx = -Math.sin(this.camYaw);
    const fz = -Math.cos(this.camYaw);
    const sp = Math.abs(speed);

    if (this.mode === 'helmet') {
      const side = size > 1.2 ? 0.4 : 0; // cars: Indian right-hand-drive seat
      this.cam.position.set(x + fx * 0.15 + Math.cos(this.camYaw) * (Math.sin(lean) * 1.4 + side), (size > 1.2 ? 1.25 : 1.55 * Math.cos(lean)) + bump, z + fz * 0.15 - Math.sin(this.camYaw) * (Math.sin(lean) * 1.4 + side));
      this.look.set(x + fx * 20, 1.3, z + fz * 20);
      this.cam.up.set(Math.cos(this.camYaw) * Math.sin(lean) * 0.6, 1, -Math.sin(this.camYaw) * Math.sin(lean) * 0.6).normalize();
      this.cam.lookAt(this.look);
      this.cam.fov = 75 + sp * 0.25;
      this.cam.updateProjectionMatrix();
      return;
    }
    this.cam.up.set(0, 1, 0);
    const far = this.mode === 'far';
    const dist = ((far ? 8.5 : 4.6) + sp * (far ? 0.12 : 0.07)) * size;
    const height = ((far ? 3.4 : 1.9) + sp * 0.02) * (0.7 + size * 0.3);
    const desired = new THREE.Vector3(x - fx * dist, height + bump * 0.5, z - fz * dist);
    this.cam.position.lerp(desired, 1 - Math.exp(-dt * 10));
    this.look.set(x + fx * 5, 1.1 + bump * 0.5, z + fz * 5);
    this.cam.lookAt(this.look);
    this.cam.fov = Math.min(84, 60 + sp * 0.62);
    this.cam.updateProjectionMatrix();
  }
}
