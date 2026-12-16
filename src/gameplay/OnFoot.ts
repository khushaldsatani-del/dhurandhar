import * as THREE from 'three';
import { Input } from '@/engine/Input';
import type { CollisionWorld } from '@/engine/Collision';
import { Human, type HumanStyle } from '@/world/humans';
import { UI } from '@/ui/UI';

/** Third-person on-foot player: camera-relative WASD, Shift to jog, collision with walls/furniture. */
export class PlayerWalker {
  readonly human: Human;
  x: number;
  z: number;
  yaw: number;
  speed = 0;
  readonly radius = 0.3;

  constructor(style: HumanStyle, x: number, z: number, yaw = 0) {
    this.human = new Human(style);
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.sync();
  }

  setStyle(group: THREE.Object3D, style: HumanStyle): void {
    group.remove(this.human.root);
    const h = new Human(style);
    (this as { human: Human }).human = h;
    group.add(h.root);
    this.sync();
  }

  update(dt: number, camYaw: number, canMove: boolean, world: CollisionWorld): void {
    let mx = 0;
    let mz = 0;
    if (canMove) {
      const f = Input.axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']);
      const s = Input.axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']);
      // camera forward on the ground plane
      const fx = -Math.sin(camYaw);
      const fz = -Math.cos(camYaw);
      mx = fx * f + Math.cos(camYaw) * s;
      mz = fz * f - Math.sin(camYaw) * s;
    }
    const len = Math.hypot(mx, mz);
    const run = Input.isDown('ShiftLeft', 'ShiftRight');
    const target = len > 0 ? (run ? 4.2 : 2.4) : 0;
    this.speed += (target - this.speed) * Math.min(1, dt * 10);
    if (len > 0) {
      mx /= len;
      mz /= len;
      const want = Math.atan2(-mx, -mz);
      let d = want - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 12);
      this.x += mx * this.speed * dt;
      this.z += mz * this.speed * dt;
    }
    const p = { x: this.x, z: this.z };
    world.resolve(p, this.radius);
    this.x = p.x;
    this.z = p.z;
    this.human.walk(this.speed, dt);
    this.sync();
  }

  sync(): void {
    this.human.root.position.set(this.x, 0, this.z);
    this.human.root.rotation.y = this.yaw;
  }

  faceTo(x: number, z: number): void {
    this.yaw = Math.atan2(-(x - this.x), -(z - this.z));
    this.sync();
  }
}

/** Angled follow camera for interiors/streets; fades walls that block the view of the player. */
export class FollowCamera {
  yaw: number;
  private readonly target = new THREE.Vector3();
  private readonly ray = new THREE.Raycaster();
  private faded = new Set<THREE.Mesh>();

  constructor(
    private readonly cam: THREE.PerspectiveCamera,
    yaw = 0,
    private readonly dist = 7.5,
    private readonly height = 7,
    private readonly occluders: THREE.Mesh[] = [],
  ) {
    this.yaw = yaw;
    cam.fov = 50;
    cam.updateProjectionMatrix();
  }

  update(dt: number, x: number, z: number, snap = false): void {
    // Q / R rotate the camera
    if (Input.isDown('KeyQ')) this.yaw += dt * 1.6;
    if (Input.isDown('KeyR')) this.yaw -= dt * 1.6;
    this.target.set(x, 1.1, z);
    const want = new THREE.Vector3(x + Math.sin(this.yaw) * this.dist, this.height, z + Math.cos(this.yaw) * this.dist);
    if (snap) this.cam.position.copy(want);
    else this.cam.position.lerp(want, 1 - Math.exp(-dt * 6));
    this.cam.lookAt(this.target);

    if (!this.occluders.length) return;
    const dir = this.target.clone().sub(this.cam.position);
    const far = dir.length();
    this.ray.set(this.cam.position, dir.normalize());
    this.ray.far = far - 0.4;
    const hits = new Set(this.ray.intersectObjects(this.occluders, false).map((h) => h.object as THREE.Mesh));
    for (const m of this.faded) if (!hits.has(m)) ((m.material as THREE.MeshStandardMaterial).opacity = 1), this.faded.delete(m);
    for (const m of hits) {
      (m.material as THREE.MeshStandardMaterial).opacity = 0.18;
      this.faded.add(m);
    }
  }
}

export interface Interactable {
  id: string;
  x: number;
  z: number;
  y?: number;
  label: string | (() => string);
  radius?: number;
  enabled?: () => boolean;
  highlight?: () => boolean;
  onInteract: () => void | Promise<void>;
}

/** Nearest-interactable prompt + E to use; floating gold diamond marks objectives. */
export class Interactions {
  private readonly items: Interactable[] = [];
  private readonly markers = new Map<string, THREE.Mesh>();
  private t = 0;

  constructor(private readonly group: THREE.Object3D) {}

  add(it: Interactable): void {
    this.items.push(it);
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0xe8c873, fog: false }));
    m.position.set(it.x, (it.y ?? 1.2) + 0.9, it.z);
    m.visible = false;
    this.group.add(m);
    this.markers.set(it.id, m);
  }

  update(dt: number, px: number, pz: number, canAct: boolean): void {
    this.t += dt;
    for (const it of this.items) {
      const m = this.markers.get(it.id)!;
      m.visible = (it.enabled?.() ?? true) && (it.highlight?.() ?? false);
      m.rotation.y += dt * 2;
      m.position.y = (it.y ?? 1.2) + 0.9 + Math.sin(this.t * 3) * 0.08;
    }
    if (!canAct) {
      UI.hud.setPrompt(null);
      return;
    }
    let best: Interactable | null = null;
    let bd = Infinity;
    for (const it of this.items) {
      if (it.enabled && !it.enabled()) continue;
      const d = Math.hypot(px - it.x, pz - it.z);
      if (d < (it.radius ?? 1.4) && d < bd) {
        best = it;
        bd = d;
      }
    }
    UI.hud.setPrompt(best ? (typeof best.label === 'function' ? best.label() : best.label) : null);
    if (best && Input.justPressed('KeyE')) {
      UI.hud.setPrompt(null);
      void best.onInteract();
    }
  }
}

/** Move a human along straight segments (for cutscenes). */
export async function walkTo(h: Human, path: { x: number; z: number }[], speed = 1.6, tick: (fn: (dt: number) => boolean) => Promise<void>): Promise<void> {
  for (const p of path) {
    await tick((dt) => {
      const r = h.root.position;
      const dx = p.x - r.x;
      const dz = p.z - r.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.05) {
        h.walk(0, dt);
        return true;
      }
      const step = Math.min(d, speed * dt);
      r.x += (dx / d) * step;
      r.z += (dz / d) * step;
      h.root.rotation.y = Math.atan2(-dx, -dz);
      h.walk(speed, dt);
      return false;
    });
  }
}

/**
 * GTA-style third-person camera for walking around the city: behind the shoulder,
 * mouse look (click the game to capture the mouse, ESC releases it), Q/R also rotate.
 */
export class ThirdPersonCamera {
  yaw: number;
  pitch = 0.28;
  private readonly look = new THREE.Vector3();
  private readonly onMove: (e: MouseEvent) => void;
  private readonly onClick: () => void;

  constructor(
    private readonly cam: THREE.PerspectiveCamera,
    private readonly dom: HTMLElement,
    yaw = 0,
  ) {
    this.yaw = yaw;
    cam.fov = 62;
    cam.updateProjectionMatrix();
    this.onMove = (e) => {
      if (document.pointerLockElement !== this.dom) return;
      this.yaw -= e.movementX * 0.0025;
      this.pitch = THREE.MathUtils.clamp(this.pitch + e.movementY * 0.002, -0.25, 1.1);
    };
    this.onClick = () => {
      if (document.pointerLockElement !== this.dom) void this.dom.requestPointerLock?.();
    };
    window.addEventListener('mousemove', this.onMove);
    dom.addEventListener('click', this.onClick);
  }

  update(dt: number, x: number, z: number, snap = false): void {
    if (Input.isDown('KeyQ')) this.yaw += dt * 1.8;
    if (Input.isDown('KeyR')) this.yaw -= dt * 1.8;
    const dist = 4.2;
    const want = new THREE.Vector3(x + Math.sin(this.yaw) * Math.cos(this.pitch) * dist + Math.cos(this.yaw) * 0.45, 1.55 + Math.sin(this.pitch) * dist, z + Math.cos(this.yaw) * Math.cos(this.pitch) * dist - Math.sin(this.yaw) * 0.45);
    if (snap) this.cam.position.copy(want);
    else this.cam.position.lerp(want, 1 - Math.exp(-dt * 14));
    this.look.set(x + Math.cos(this.yaw) * 0.45, 1.45, z - Math.sin(this.yaw) * 0.45);
    this.cam.up.set(0, 1, 0);
    this.cam.lookAt(this.look);
    if (this.cam.fov !== 62) {
      this.cam.fov = 62;
      this.cam.updateProjectionMatrix();
    }
  }

  dispose(): void {
    window.removeEventListener('mousemove', this.onMove);
    this.dom.removeEventListener('click', this.onClick);
    if (document.pointerLockElement === this.dom) document.exitPointerLock?.();
  }
}
