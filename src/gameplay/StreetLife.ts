import * as THREE from 'three';
import { Human, randomPedStyle } from '@/world/humans';
import { makeCow } from '@/world/vehicles';
import type { SidewalkPath } from '@/world/delhiCity';

interface Ped {
  h: Human;
  path: SidewalkPath;
  t: number; // 0..1 along path
  dir: 1 | -1;
  speed: number;
  dodge: number; // seconds left
  side: number; // dodge direction
  stumble: number;
}

/** People walking the footpaths; they step aside for fast bikes and horns. */
export class Pedestrians {
  readonly peds: Ped[] = [];
  constructor(
    group: THREE.Group,
    paths: SidewalkPath[],
    r: () => number,
    perMetre = 1 / 22,
  ) {
    for (const p of paths) {
      const len = Math.hypot(p.bx - p.ax, p.bz - p.az);
      const n = Math.floor(len * perMetre);
      for (let i = 0; i < n; i++) {
        const h = new Human(randomPedStyle(r));
        group.add(h.root);
        this.peds.push({ h, path: p, t: r(), dir: r() < 0.5 ? 1 : -1, speed: 1.0 + r() * 0.6, dodge: 0, side: 1, stumble: 0 });
      }
    }
  }

  /** Bike nearby → step aside. Returns a ped that was hit (if any). */
  update(dt: number, px: number, pz: number, bikeSpeed: number, horn: boolean): Ped | null {
    let hit: Ped | null = null;
    for (const p of this.peds) {
      const len = Math.hypot(p.path.bx - p.path.ax, p.path.bz - p.path.az);
      const ux = (p.path.bx - p.path.ax) / len;
      const uz = (p.path.bz - p.path.az) / len;
      const near = Math.abs(p.h.root.position.x - px) < 60 && Math.abs(p.h.root.position.z - pz) < 60;
      if (p.stumble > 0) {
        p.stumble -= dt;
        p.h.root.rotation.z = Math.sin(p.stumble * 10) * 0.25;
        continue;
      }
      p.h.root.rotation.z = 0;
      p.t += (p.dir * p.speed * dt) / len;
      if (p.t > 1 || p.t < 0) {
        p.dir = p.dir === 1 ? -1 : 1;
        p.t = Math.max(0, Math.min(1, p.t));
      }
      const bx = p.path.ax + (p.path.bx - p.path.ax) * p.t;
      const bz = p.path.az + (p.path.bz - p.path.az) * p.t;
      const dist = Math.hypot(bx - px, bz - pz);
      if ((dist < 9 && bikeSpeed > 6) || (horn && dist < 18)) {
        if (p.dodge <= 0) p.side = (bx - px) * -uz + (bz - pz) * ux > 0 ? 1 : -1;
        p.dodge = 1.4;
      }
      p.dodge = Math.max(0, p.dodge - dt);
      const off = p.dodge > 0 ? Math.min(1, p.dodge) * 1.3 * p.side : 0;
      p.h.root.position.set(bx + -uz * off, 0, bz + ux * off);
      p.h.root.rotation.y = Math.atan2(-ux * p.dir, -uz * p.dir);
      if (near) p.h.walk(p.speed, dt);
      const d2 = Math.hypot(p.h.root.position.x - px, p.h.root.position.z - pz);
      if (d2 < 0.95 && bikeSpeed > 2.5) {
        p.stumble = 0.8;
        hit = p;
      }
    }
    return hit;
  }
}

interface Cow {
  g: THREE.Group;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  t: number;
  dir: 1 | -1;
  pause: number;
}

/** Cows ambling along (and across) roads. */
export class Cows {
  readonly cows: Cow[] = [];
  constructor(group: THREE.Group, spots: [number, number, number, number][]) {
    for (const [ax, az, bx, bz] of spots) {
      const g = makeCow();
      group.add(g);
      this.cows.push({ g, ax, az, bx, bz, t: Math.random(), dir: 1, pause: 0 });
    }
  }

  update(dt: number): void {
    for (const c of this.cows) {
      if (c.pause > 0) {
        c.pause -= dt;
        continue;
      }
      const len = Math.hypot(c.bx - c.ax, c.bz - c.az);
      c.t += (c.dir * 0.6 * dt) / len;
      if (c.t > 1 || c.t < 0) {
        c.dir = c.dir === 1 ? -1 : 1;
        c.t = Math.max(0, Math.min(1, c.t));
        c.pause = 3 + Math.random() * 4;
      }
      c.g.position.set(c.ax + (c.bx - c.ax) * c.t, 0, c.az + (c.bz - c.az) * c.t);
      c.g.rotation.y = Math.atan2(-(c.bx - c.ax) * c.dir, -(c.bz - c.az) * c.dir);
    }
  }

  collide(p: { x: number; z: number }, r: number): boolean {
    let hit = false;
    for (const c of this.cows) {
      const dx = p.x - c.g.position.x;
      const dz = p.z - c.g.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.1 + r && d > 1e-4) {
        const push = 1.1 + r - d;
        p.x += (dx / d) * push;
        p.z += (dz / d) * push;
        hit = true;
      }
    }
    return hit;
  }
}

/** GTA-style GPS route painted on the road: purple ribbon with moving chevrons. */
export class RouteLine {
  private mesh: THREE.Mesh | null = null;
  private readonly tex: THREE.CanvasTexture;
  private readonly material: THREE.MeshBasicMaterial;

  constructor(private readonly group: THREE.Group) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d')!;
    // thin centre stripe + small chevrons on a transparent strip (subtle, not a carpet)
    g.clearRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(255,200,60,0.55)';
    g.fillRect(0, 28, 64, 8);
    g.fillStyle = 'rgba(255,225,120,0.95)';
    g.beginPath();
    g.moveTo(20, 14);
    g.lineTo(40, 32);
    g.lineTo(20, 50);
    g.lineTo(28, 50);
    g.lineTo(48, 32);
    g.lineTo(28, 14);
    g.closePath();
    g.fill();
    this.tex = new THREE.CanvasTexture(c);
    this.tex.wrapS = THREE.RepeatWrapping;
    this.material = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, opacity: 0.8, depthWrite: false, fog: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  }

  set(points: { x: number; z: number }[]): void {
    if (this.mesh) {
      this.group.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh = null;
    }
    if (points.length < 2) return;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    let along = 0;
    const W = 0.42;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 0.01) continue;
      const nx = -(b.z - a.z) / len;
      const nz = (b.x - a.x) / len;
      const base = pos.length / 3;
      pos.push(a.x + nx * W, 0.1, a.z + nz * W, a.x - nx * W, 0.1, a.z - nz * W, b.x + nx * W, 0.1, b.z + nz * W, b.x - nx * W, 0.1, b.z - nz * W);
      uv.push(along / 1.4, 1, along / 1.4, 0, (along + len) / 1.4, 1, (along + len) / 1.4, 0);
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      along += len;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.renderOrder = 2;
    this.group.add(this.mesh);
  }

  update(dt: number): void {
    this.tex.offset.x -= dt * 1.6;
  }
}
