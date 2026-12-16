import * as THREE from 'three';
import { mat, box, cyl, sphere } from '@/world/materials';
import { Human, STYLES, randomPedStyle, type HumanStyle } from '@/world/humans';
import { Tex } from '@/world/textures';

/** All vehicles face -Z with the origin at ground level, centre of the footprint. */
export interface Vehicle3D {
  root: THREE.Group;
  /** Rolls with the bike's lean (two-wheelers only). */
  lean?: THREE.Group;
  /** Front fork / steering (two-wheelers). */
  fork?: THREE.Group;
  wheels: THREE.Object3D[];
  length: number;
  width: number;
  wheelRadius: number;
  rider?: Human;
}

const rubber = (): THREE.Material => mat(0x111111, { r: 0.9 });
const chrome = (): THREE.Material => mat(0xcfd3d6, { r: 0.2, m: 0.95 });
const glass = (): THREE.Material => mat(0x16222c, { r: 0.04, m: 0.9 });

function wheel(r: number, w: number): THREE.Group {
  const g = new THREE.Group();
  const tyre = cyl(r, r, w, rubber(), 16);
  tyre.rotation.z = Math.PI / 2;
  g.add(tyre);
  const hub = cyl(r * 0.55, r * 0.55, w + 0.02, mat(0x8a8f96, { r: 0.35, m: 0.7 }), 10);
  hub.rotation.z = Math.PI / 2;
  g.add(hub);
  return g;
}

function plate(text: string): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.11), new THREE.MeshStandardMaterial({ map: Tex.text(text, '#ffffff', '#111111', 256, 64, 'bold 34px Arial') }));
  return m;
}

/** Arjun's motorcycle (150cc commuter, red) with optional rider. */
export function makeBike(withRider = true, riderStyle: HumanStyle = STYLES.arjunRider, color = 0xb02222): Vehicle3D {
  const root = new THREE.Group();
  const lean = new THREE.Group();
  root.add(lean);
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
  const black = mat(0x1a1a1a, { r: 0.6 });

  const rear = wheel(0.31, 0.12);
  rear.position.set(0, 0.31, 0.68);
  lean.add(rear);
  const fork = new THREE.Group();
  fork.position.set(0, 0.31, -0.7);
  lean.add(fork);
  const front = wheel(0.31, 0.1);
  fork.add(front);
  const tube = cyl(0.025, 0.025, 0.75, chrome(), 8, 0, 0.36, 0.1);
  tube.rotation.x = -0.35;
  fork.add(tube);
  const bar = cyl(0.018, 0.018, 0.72, chrome(), 8, 0, 0.74, 0.22);
  bar.rotation.z = Math.PI / 2;
  fork.add(bar);
  fork.add(box(0.05, 0.05, 0.08, black, -0.36, 0.74, 0.22)); // grips
  fork.add(box(0.05, 0.05, 0.08, black, 0.36, 0.74, 0.22));
  const lamp = sphere(0.085, mat(0xfff6d0, { e: 0xfff1b0, ei: 1.4, r: 0.2 }), 0, 0.62, -0.02, 10);
  lamp.scale.z = 0.6;
  fork.add(lamp);
  fork.add(box(0.12, 0.04, 0.5, paint, 0, 0.34, 0)); // mudguard

  lean.add(box(0.26, 0.24, 0.5, paint, 0, 0.92, -0.2)); // tank
  lean.add(box(0.24, 0.1, 0.62, black, 0, 0.88, 0.32)); // seat
  lean.add(box(0.3, 0.3, 0.42, mat(0x55595e, { r: 0.4, m: 0.6 }), 0, 0.5, 0)); // engine
  const exh = cyl(0.045, 0.05, 0.75, chrome(), 10, 0.18, 0.36, 0.42);
  exh.rotation.x = Math.PI / 2 - 0.15;
  lean.add(exh);
  lean.add(box(0.06, 0.06, 0.9, black, 0, 0.62, 0.1)); // frame
  lean.add(box(0.14, 0.06, 0.12, mat(0xff2020, { e: 0xff0000, ei: 0.8 }), 0, 0.86, 0.7)); // tail light
  const p = plate('DL 3S AB 2209');
  p.position.set(0, 0.7, 0.76);
  p.scale.setScalar(0.7);
  lean.add(p);

  const v: Vehicle3D = { root, lean, fork, wheels: [front, rear], length: 2, width: 0.75, wheelRadius: 0.31 };
  if (withRider) {
    const r = new Human(riderStyle);
    r.sit(1.0);
    r.root.position.set(0, 0.58, 0.32);
    r.root.rotation.x = -0.15;
    lean.add(r.root);
    v.rider = r;
  }
  return v;
}

export function makeScooter(r: () => number): Vehicle3D {
  const colors = [0xe0e0e0, 0x2f6aa8, 0xd0a020, 0x3a8a5a, 0x8a2a2a];
  const v = makeBike(true, { ...randomPedStyle(r), saree: undefined, helmet: r() < 0.7 ? 0xffffff : undefined }, colors[Math.floor(r() * colors.length)]);
  v.lean!.children.filter((c) => (c as THREE.Mesh).geometry?.type === 'BoxGeometry' && c.position.y > 0.85 && c.position.z < 0).forEach((c) => (c.scale.y = 0.6));
  return v;
}

type CarKind = 'hatch' | 'sedan' | 'suv' | 'taxi';

export function makeCar(kind: CarKind, color: number, plates = true): Vehicle3D {
  const root = new THREE.Group();
  const L = kind === 'hatch' ? 3.7 : kind === 'suv' ? 4.5 : 4.3;
  const W = kind === 'suv' ? 1.85 : 1.7;
  const H = kind === 'suv' ? 0.85 : 0.68;
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 });
  const wr = kind === 'suv' ? 0.36 : 0.3;
  root.add(box(W, H, L, paint, 0, wr + H / 2 - 0.05, 0));
  const cabL = kind === 'hatch' ? L * 0.62 : L * 0.5;
  const cabZ = kind === 'hatch' ? 0.25 : 0.15;
  const cabH = kind === 'suv' ? 0.68 : 0.56;
  const cab = box(W * 0.9, cabH, cabL, glass(), 0, wr + H + cabH / 2 - 0.08, cabZ);
  root.add(cab);
  root.add(box(W * 0.92, 0.07, cabL * 0.88, paint, 0, wr + H + cabH - 0.06, cabZ)); // roof
  root.add(box(W * 0.06, cabH * 0.9, 0.08, paint, -W * 0.44, wr + H + cabH / 2 - 0.08, cabZ - cabL * 0.15)); // pillar
  root.add(box(W * 0.06, cabH * 0.9, 0.08, paint, W * 0.44, wr + H + cabH / 2 - 0.08, cabZ - cabL * 0.15));
  if (kind === 'taxi') {
    root.add(box(0.5, 0.12, 0.25, mat(0xf2d23c, { e: 0xf2d23c, ei: 0.3 }), 0, wr + H + cabH + 0.02, cabZ));
  }
  const hl = mat(0xfff6d0, { e: 0xfff6d0, ei: 1.2, r: 0.2 });
  root.add(box(0.3, 0.12, 0.05, hl, -W * 0.33, wr + H * 0.62, -L / 2));
  root.add(box(0.3, 0.12, 0.05, hl, W * 0.33, wr + H * 0.62, -L / 2));
  const tl = mat(0xc01010, { e: 0xff1010, ei: 0.6 });
  root.add(box(0.28, 0.1, 0.05, tl, -W * 0.36, wr + H * 0.65, L / 2));
  root.add(box(0.28, 0.1, 0.05, tl, W * 0.36, wr + H * 0.65, L / 2));
  root.add(box(W * 1.02, 0.14, 0.12, mat(0x2a2a2a), 0, wr + 0.05, -L / 2)); // bumpers
  root.add(box(W * 1.02, 0.14, 0.12, mat(0x2a2a2a), 0, wr + 0.05, L / 2));
  const pf = plate(`DL ${Math.floor(1 + Math.random() * 13)}C ${String(Math.floor(Math.random() * 9999)).padStart(4, '0')}`);
  pf.position.set(0, wr + 0.2, -L / 2 - 0.07);
  pf.rotation.y = Math.PI;
  const pr = pf.clone();
  pr.position.z = L / 2 + 0.07;
  pr.rotation.y = 0;
  if (plates) root.add(pf, pr);
  const wheels: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-W / 2, -L * 0.32],
    [W / 2, -L * 0.32],
    [-W / 2, L * 0.32],
    [W / 2, L * 0.32],
  ]) {
    const w = wheel(wr, 0.22);
    w.position.set(x, wr, z);
    root.add(w);
    wheels.push(w);
  }
  return { root, wheels, length: L, width: W, wheelRadius: wr };
}

/** Delhi CNG auto-rickshaw: green body, yellow canopy, 3 wheels. */
export function makeAuto(): Vehicle3D {
  const root = new THREE.Group();
  const green = mat(0x2f8a3a, { r: 0.4, m: 0.2 });
  const yellow = mat(0xf2c230, { r: 0.5 });
  root.add(box(1.3, 0.5, 2.5, green, 0, 0.55, 0.1));
  root.add(box(1.32, 0.9, 1.7, yellow, 0, 1.25, 0.35)); // canopy body
  root.add(box(1.36, 0.06, 2.1, mat(0x111111), 0, 1.72, 0.15)); // roof
  root.add(box(1.1, 0.55, 0.05, glass(), 0, 1.3, -0.72)); // windshield
  root.add(box(0.9, 0.6, 0.6, green, 0, 0.85, -0.9)); // nose
  root.add(box(0.2, 0.1, 0.05, mat(0xfff6d0, { e: 0xfff6d0, ei: 1 }), 0, 0.95, -1.21));
  const driver = new Human(randomPedStyle(Math.random));
  driver.sit(1.1);
  driver.root.position.set(0, 0.62, -0.3);
  driver.root.scale.setScalar(0.92);
  root.add(driver.root);
  const wheels: THREE.Object3D[] = [];
  for (const [x, z] of [
    [0, -1.05],
    [-0.62, 0.95],
    [0.62, 0.95],
  ]) {
    const w = wheel(0.22, 0.14);
    w.position.set(x, 0.22, z);
    root.add(w);
    wheels.push(w);
  }
  return { root, wheels, length: 2.6, width: 1.35, wheelRadius: 0.22 };
}

export function makeBus(): Vehicle3D {
  const root = new THREE.Group();
  const body = mat(0xd9531e, { r: 0.45, m: 0.2 });
  const L = 11;
  root.add(box(2.5, 2.5, L, body, 0, 1.75, 0));
  root.add(box(2.52, 0.9, L * 0.9, glass(), 0, 2.2, 0.3));
  root.add(box(2.4, 1.1, 0.06, glass(), 0, 2.1, -L / 2 - 0.01));
  root.add(box(2.54, 0.25, L, mat(0x2f6a3a), 0, 0.75, 0)); // green stripe
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.32), new THREE.MeshStandardMaterial({ map: Tex.text('534  SADAR BAZAR', '#111', '#ffb020', 512, 96, 'bold 52px Arial'), emissive: 0x332200 }));
  board.position.set(0, 2.85, -L / 2 - 0.04);
  board.rotation.y = Math.PI;
  root.add(board);
  const wheels: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-1.2, -3.6],
    [1.2, -3.6],
    [-1.2, 3.4],
    [1.2, 3.4],
  ]) {
    const w = wheel(0.5, 0.3);
    w.position.set(x, 0.5, z);
    root.add(w);
    wheels.push(w);
  }
  return { root, wheels, length: L, width: 2.5, wheelRadius: 0.5 };
}

export function makeTruck(): Vehicle3D {
  const root = new THREE.Group();
  const L = 7.5;
  root.add(box(2.3, 1.9, 1.8, mat(0xe8892e, { r: 0.4 }), 0, 1.6, -L / 2 + 0.9)); // cabin
  root.add(box(2.1, 0.8, 0.05, glass(), 0, 1.95, -L / 2 - 0.01));
  root.add(box(2.4, 2.0, 5.4, mat(0x2a6ab8, { r: 0.6 }), 0, 1.9, 0.9)); // cargo
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.9), new THREE.MeshStandardMaterial({ map: Tex.text('HORN OK\nPLEASE', '#f2c230', '#c0282e', 512, 384, 'bold 96px Georgia') }));
  back.position.set(0, 1.9, 3.61);
  root.add(back);
  const wheels: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-1.1, -2.6],
    [1.1, -2.6],
    [-1.1, 2.2],
    [1.1, 2.2],
    [-1.1, 3.1],
    [1.1, 3.1],
  ]) {
    const w = wheel(0.5, 0.3);
    w.position.set(x, 0.5, z);
    root.add(w);
    wheels.push(w);
  }
  return { root, wheels, length: L, width: 2.4, wheelRadius: 0.5 };
}

/** Indian zebu cow with a hump. Faces -Z. */
export function makeCow(): THREE.Group {
  const g = new THREE.Group();
  const hide = mat(0xece6d8, { r: 0.9 });
  const patch = mat(0x8a6a4a, { r: 0.9 });
  g.add(box(0.7, 0.75, 1.6, hide, 0, 1.05, 0));
  g.add(box(0.55, 0.3, 0.45, hide, 0, 1.5, -0.45)); // hump
  g.add(box(0.72, 0.4, 0.5, patch, 0, 1.15, 0.4));
  g.add(box(0.36, 0.42, 0.55, hide, 0, 1.25, -1.0)); // head
  g.add(box(0.3, 0.2, 0.2, mat(0xd0b0a0), 0, 1.12, -1.3)); // muzzle
  const horn = mat(0x5a4a3a, { r: 0.5 });
  const h1 = cyl(0.03, 0.05, 0.3, horn, 6, -0.16, 1.55, -0.95);
  h1.rotation.z = 0.5;
  const h2 = cyl(0.03, 0.05, 0.3, horn, 6, 0.16, 1.55, -0.95);
  h2.rotation.z = -0.5;
  g.add(h1, h2);
  for (const [x, z] of [
    [-0.25, -0.6],
    [0.25, -0.6],
    [-0.25, 0.6],
    [0.25, 0.6],
  ])
    g.add(cyl(0.07, 0.06, 0.7, hide, 6, x, 0.35, z));
  const tail = cyl(0.025, 0.02, 0.7, hide, 5, 0, 0.9, 0.85);
  tail.rotation.x = 0.2;
  g.add(tail);
  return g;
}

/** Random traffic vehicle. */
export function randomTraffic(r: () => number): { v: Vehicle3D; kind: string } {
  const x = r();
  const colors = [0xe8e8e8, 0xb82e2e, 0x2e5fb8, 0x3a3a3a, 0xc0c4c8, 0x8a8f96, 0x6a2a2a, 0x2a4a3a];
  const c = colors[Math.floor(r() * colors.length)];
  if (x < 0.22) return { v: makeCar('hatch', c), kind: 'car' };
  if (x < 0.4) return { v: makeCar('sedan', c), kind: 'car' };
  if (x < 0.5) return { v: makeCar('suv', c), kind: 'car' };
  if (x < 0.56) return { v: makeCar('taxi', 0xf2d23c), kind: 'car' };
  if (x < 0.74) return { v: makeAuto(), kind: 'auto' };
  if (x < 0.88) return { v: makeScooter(r), kind: 'scooter' };
  if (x < 0.94) return { v: makeBus(), kind: 'bus' };
  return { v: makeTruck(), kind: 'truck' };
}
