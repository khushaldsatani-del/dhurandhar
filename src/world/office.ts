import * as THREE from 'three';
import { CollisionWorld } from '@/engine/Collision';
import { Tex } from '@/world/textures';
import { mat, box, cyl } from '@/world/materials';
import { Human, STYLES } from '@/world/humans';
import { makeBike } from '@/world/vehicles';

/**
 * Suraksha Insurance Co. claims floor (x 0–24, z 0–12) + the street outside (tea stall, Arjun's bike).
 */
export interface Office {
  group: THREE.Group;
  collision: CollisionWorld;
  walls: THREE.Mesh[];
  pts: Record<string, THREE.Vector3>;
  workers: Human[];
  steam: THREE.Mesh[];
  lamps: THREE.Mesh[];
  passing: THREE.Group[];
  update(dt: number): void;
}

const V = (x: number, z: number): THREE.Vector3 => new THREE.Vector3(x, 0, z);

export function buildOffice(): Office {
  const group = new THREE.Group();
  const col = new CollisionWorld();
  const walls: THREE.Mesh[] = [];
  const H = 3;

  const plane = (x0: number, z0: number, x1: number, z1: number, m: THREE.Material, tile: number, y = 0.01): void => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / tile, (uv.getY(i) * (z1 - z0)) / tile);
    const p = new THREE.Mesh(g, m);
    p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    p.receiveShadow = true;
    group.add(p);
  };
  plane(0, 0, 24, 12, new THREE.MeshStandardMaterial({ map: Tex.tiles('#c8c0b0', '#9a9282', 64, 'officetile'), roughness: 0.6 }), 3);
  plane(-30, 12, 54, 17, new THREE.MeshStandardMaterial({ map: Tex.pavement() }), 3, 0.12);
  plane(-30, 17, 54, 28, new THREE.MeshStandardMaterial({ map: Tex.asphalt() }), 8);
  plane(-30, 28, 54, 33, new THREE.MeshStandardMaterial({ map: Tex.pavement() }), 3, 0.12);
  plane(-30, -20, 0, 12, new THREE.MeshStandardMaterial({ map: Tex.ground() }), 6);
  plane(24, -20, 54, 12, new THREE.MeshStandardMaterial({ map: Tex.ground() }), 6);
  for (let x = -28; x < 54; x += 8) plane(x, 22.4, x + 3, 22.6, mat(0xeeeadf), 1, 0.02);

  const wallMat = (): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ map: Tex.wall('#e6e2d8'), transparent: true });
  const wall = (x0: number, z0: number, x1: number, z1: number, gaps: [number, number][] = [], glass = false): void => {
    const horiz = z0 === z1;
    const a = horiz ? x0 : z0;
    const b = horiz ? x1 : z1;
    let cur = a;
    const segs: [number, number][] = [];
    for (const [g0, g1] of gaps) {
      if (g0 > cur) segs.push([cur, g0]);
      cur = g1;
    }
    if (cur < b) segs.push([cur, b]);
    for (const [s0, s1] of segs) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(horiz ? s1 - s0 : 0.15, H, horiz ? 0.15 : s1 - s0),
        glass ? new THREE.MeshStandardMaterial({ color: 0x9ab8c8, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.4 }) : wallMat(),
      );
      m.position.set(horiz ? (s0 + s1) / 2 : x0, H / 2, horiz ? z0 : (s0 + s1) / 2);
      m.castShadow = !glass;
      group.add(m);
      if (!glass) walls.push(m);
      if (horiz) col.add({ minX: s0, maxX: s1, minZ: z0 - 0.1, maxZ: z0 + 0.1 });
      else col.add({ minX: x0 - 0.1, maxX: x0 + 0.1, minZ: s0, maxZ: s1 });
    }
  };
  wall(0, 0, 24, 0);
  wall(0, 0, 0, 12);
  wall(24, 0, 24, 12);
  wall(0, 12, 24, 12, [[11, 13]]);
  wall(18, 0, 18, 6, [], true); // Bhalla's glass cabin
  wall(18, 6, 24, 6, [[19, 20.2]], true);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.35), new THREE.MeshStandardMaterial({ map: Tex.text('R.K. BHALLA · Regional Manager', '#1a1a1a', '#e8c873', 512, 112, 'bold 36px Arial') }));
  plate.position.set(21.5, 2.2, 6.09);
  group.add(plate);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.6), new THREE.MeshStandardMaterial({ map: Tex.text('SURAKSHA INSURANCE CO. · CLAIMS', '#1f4f8a', '#ffffff', 1024, 120, 'bold 52px Arial') }));
  sign.position.set(12, 2.6, 12.09);
  group.add(sign);

  // Desks + monitors + chairs
  const deskTop = mat(0x8a6a4a, { t: Tex.wood(), r: 0.5 });
  const desk = (x: number, z: number, label?: string): void => {
    const g = new THREE.Group();
    g.add(box(1.6, 0.05, 0.8, deskTop, 0, 0.75, 0));
    g.add(box(1.5, 0.7, 0.04, mat(0x5a5048), 0, 0.37, -0.35));
    g.add(box(0.5, 0.32, 0.03, mat(0x111111, { r: 0.2 }), 0, 1.05, -0.2));
    g.add(box(0.46, 0.28, 0.01, new THREE.MeshStandardMaterial({ color: 0x0a1a2a, emissive: 0x4a7aaa, emissiveIntensity: 0.8 }), 0, 1.05, -0.18, false));
    g.add(box(0.4, 0.02, 0.15, mat(0x222222), 0, 0.78, 0.1));
    g.add(box(0.3, 0.05, 0.4, mat(0xf0f0f0), 0.55, 0.8, 0)); // files
    g.add(box(0.5, 1.0, 0.08, mat(0x9aa8b8), 0, 0.5, 0.5)); // partition
    g.position.set(x, 0, z);
    group.add(g);
    col.addRect(x, z, 1.6, 0.8);
    if (label) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.15), new THREE.MeshStandardMaterial({ map: Tex.text(label, '#ffffff', '#1a1a1a', 256, 64, 'bold 36px Arial') }));
      l.position.set(x, 1.32, z - 0.21);
      group.add(l);
    }
  };
  desk(3, 3);
  desk(7, 3, 'HAMZA');
  desk(11, 3, 'ARJUN');
  desk(15, 3);
  desk(3, 8);
  desk(7, 8);
  desk(15, 8);
  // Bhalla's desk inside the cabin
  group.add(box(2, 0.06, 1, mat(0x4a3020), 21, 0.75, 2.5), box(0.6, 1.1, 0.6, mat(0x222222), 21, 0.55, 1.5));
  col.addRect(21, 2.5, 2, 1);
  // Water cooler, filing cabinets, plants, wall clock
  group.add(box(0.4, 1.0, 0.4, mat(0xe0e0e0), 22.8, 0.5, 10.5), cyl(0.16, 0.16, 0.45, mat(0x6aa0d0, { transparent: 0.7 }), 12, 22.8, 1.25, 10.5));
  col.addRect(22.8, 10.5, 0.4, 0.4);
  for (let i = 0; i < 3; i++) {
    group.add(box(0.6, 1.4, 0.6, mat(0x7a7f86, { m: 0.5, r: 0.4 }), 0.5, 0.7, 2 + i * 0.7));
    col.addRect(0.5, 2 + i * 0.7, 0.6, 0.6);
  }
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshStandardMaterial({ map: Tex.text('10:05', '#ffffff', '#111111', 128, 128, 'bold 34px Arial') }));
  clock.position.set(12, 2.4, 0.09);
  group.add(clock);

  // Office chairs
  for (const [x, z] of [
    [3, 3.75],
    [7, 3.75],
    [11, 3.75],
    [15, 3.75],
    [3, 8.75],
    [7, 8.75],
    [15, 8.75],
  ]) {
    group.add(box(0.5, 0.08, 0.5, mat(0x2a2a2a), x, 0.46, z + 0.05), box(0.5, 0.6, 0.08, mat(0x2a2a2a), x, 0.8, z + 0.3), cyl(0.04, 0.04, 0.42, mat(0x888888, { m: 0.8 }), 6, x, 0.21, z + 0.05));
  }

  // Colleagues working
  const workers: Human[] = [];
  for (const [x, z, s] of [
    [3, 3.7, STYLES.colleague1],
    [15, 3.7, STYLES.colleague2],
    [3, 8.7, STYLES.colleague3],
    [15, 8.7, STYLES.colleague1],
  ] as const) {
    const h = new Human(s);
    h.sit(1.0);
    h.root.position.set(x, 0.05, z);
    group.add(h.root);
    workers.push(h);
  }

  // ── Street: tea stall, bench, Arjun's bike, lamps, buildings opposite
  const stall = new THREE.Group();
  stall.add(box(2.2, 0.95, 1.1, mat(0x6b4a2b, { t: Tex.wood() }), 0, 0.6, 0));
  stall.add(box(2.6, 0.06, 1.6, mat(0xc03030), 0, 2.3, 0));
  stall.add(cyl(0.04, 0.04, 2.2, mat(0x333333), 6, -1.15, 1.2, -0.6), cyl(0.04, 0.04, 2.2, mat(0x333333), 6, 1.15, 1.2, -0.6));
  stall.add(cyl(0.18, 0.2, 0.12, mat(0x222222), 12, -0.5, 1.13, 0)); // stove
  stall.add(cyl(0.16, 0.14, 0.22, mat(0xb8b8b8, { m: 0.8, r: 0.3 }), 12, -0.5, 1.3, 0)); // kettle
  for (let i = 0; i < 4; i++) stall.add(cyl(0.12, 0.12, 0.3, mat(0xddeeff, { transparent: 0.5 }), 10, 0.2 + i * 0.28, 1.23, -0.2)); // jars
  for (let i = 0; i < 6; i++) stall.add(cyl(0.03, 0.025, 0.07, mat(0xf0f0f0, { transparent: 0.6 }), 8, 0.2 + i * 0.12, 1.12, 0.35)); // cutting glasses
  const stallSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.4), new THREE.MeshStandardMaterial({ map: Tex.text('PAPPU TEA STALL · चाय', '#f2c230', '#7a1a1a', 512, 96, 'bold 44px Arial') }));
  stallSign.position.set(0, 2.05, 0.81);
  stall.add(stallSign);
  stall.position.set(5, 0.12, 14.2);
  group.add(stall);
  col.addRect(5, 14.2, 2.2, 1.1);
  const steam: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
    p.position.set(4.5, 1.6 + i * 0.15, 14.2);
    group.add(p);
    steam.push(p);
  }
  group.add(box(1.8, 0.08, 0.45, mat(0x6b4a2b), 1.8, 0.55, 15), box(0.08, 0.45, 0.4, mat(0x444444), 1.1, 0.3, 15), box(0.08, 0.45, 0.4, mat(0x444444), 2.5, 0.3, 15)); // bench
  col.addRect(1.8, 15, 1.8, 0.45);
  const bike = makeBike(false);
  bike.root.position.set(16, 0.12, 14.8);
  bike.root.rotation.y = -Math.PI / 2 + 0.25;
  bike.lean!.rotation.z = 0.12;
  group.add(bike.root);
  col.addRect(16, 14.8, 1.9, 0.8);
  const lamps: THREE.Mesh[] = [];
  for (let x = -18; x < 50; x += 16) {
    group.add(cyl(0.08, 0.12, 6, mat(0x6a6e72, { m: 0.6 }), 6, x, 3, 16.6));
    const l = box(0.6, 0.15, 0.4, new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffd890, emissiveIntensity: 0.1 }), x, 6, 16.2);
    group.add(l);
    lamps.push(l);
  }
  for (const [x, w, h, c] of [
    [-18, 14, 12, 0xe9d9b8],
    [-2, 14, 15, 0xd8b48a],
    [14, 12, 10, 0xf0c8b0],
    [30, 16, 13, 0xe0b0a0],
    [46, 12, 16, 0xc8d0c0],
  ] as const) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 10), new THREE.MeshStandardMaterial({ map: Tex.facade(0), color: c }));
    b.position.set(x, h / 2, 38);
    b.castShadow = true;
    group.add(b);
  }
  col.add({ minX: -40, maxX: 60, minZ: 28, maxZ: 40 });
  col.add({ minX: -40, maxX: -2, minZ: 12, maxZ: 28 });
  col.add({ minX: 30, maxX: 60, minZ: 12, maxZ: 28 });

  // A few cars passing on the road (simple loops)
  const passing: THREE.Group[] = [];

  return {
    group,
    collision: col,
    walls,
    workers,
    steam,
    lamps,
    passing,
    pts: {
      spawn: V(12, 13.4),
      hamzaSeat: V(7, 3.75),
      hamzaDesk: V(7, 4.4),
      arjunDesk: V(11, 4.4),
      stall: V(5, 15.3),
      chaiwala: V(5.3, 13.4),
      bench: V(1.8, 15.5),
      hamzaAtStall: V(6.6, 15.6),
      door: V(12, 12),
    },
    update(dt) {
      for (const w of workers) w.type(dt);
      for (const s of steam) {
        s.position.y += dt * 0.5;
        (s.material as THREE.MeshBasicMaterial).opacity -= dt * 0.25;
        s.scale.multiplyScalar(1 + dt * 0.6);
        if (s.position.y > 2.6) {
          s.position.set(4.5 + (Math.random() - 0.5) * 0.1, 1.5, 14.2);
          (s.material as THREE.MeshBasicMaterial).opacity = 0.35;
          s.scale.setScalar(1);
        }
      }
    },
  };
}
