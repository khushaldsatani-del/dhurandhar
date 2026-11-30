import * as THREE from 'three';
import { CollisionWorld } from '@/engine/Collision';
import { Tex } from '@/world/textures';
import { mat, box, cyl, sphere } from '@/world/materials';

/**
 * Arjun & Maa's 2-room flat in Delhi (M01, reused in M05). 14 × 9 m, origin at the NW corner.
 *
 *   x→ 0        5     8            14
 *  z 0 ┌────────┬─────┬────────────┐
 *      │Bedroom │Bath │  Kitchen   │
 *    3 │        ├─  ──┤            │
 *    4 ├──  ────┘hall └──  ────┬───┤
 *      door  Living room       │Bal│
 *    9 └───────────────────────┴───┘
 */
export interface Apartment {
  group: THREE.Group;
  collision: CollisionWorld;
  walls: THREE.Mesh[];
  pts: Record<string, THREE.Vector3>;
  tvScreen: THREE.Mesh;
  phoneScreen: THREE.Mesh;
  envelope: THREE.Mesh;
  doorBlock: ReturnType<CollisionWorld['add']>;
  update(dt: number): void;
}

const V = (x: number, z: number, y = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const H = 2.8; // wall height
const T = 0.15; // wall thickness

export function buildApartment(night = false): Apartment {
  const group = new THREE.Group();
  const col = new CollisionWorld();
  const walls: THREE.Mesh[] = [];
  const paint = (c: string): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ map: Tex.wall(c), roughness: 0.95, transparent: true });

  // Floors
  const floor = (x0: number, z0: number, x1: number, z1: number, tex: THREE.Texture, tile: number): void => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (x1 - x0)) / tile, (uv.getY(i) * (z1 - z0)) / tile);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }));
    m.position.set((x0 + x1) / 2, 0.01, (z0 + z1) / 2);
    m.receiveShadow = true;
    group.add(m);
  };
  floor(0, 0, 5, 4, Tex.wood(), 2.5);
  floor(5, 0, 8, 3, Tex.tiles('#cfe0e6', '#8fa8b0', 32, 'bathtile'), 1.2);
  floor(5, 3, 8, 4, Tex.marble(), 2);
  floor(8, 0, 14, 4, Tex.tiles('#e6dcc8', '#a89a82', 64, 'kitchentile'), 2);
  floor(0, 4, 11, 9, Tex.marble(), 2.4);
  floor(11, 4, 14, 9, Tex.tiles('#b8a088', '#7a6a5a', 32, 'balcony'), 1.5);
  // outside: building corridor / courtyard
  floor(-20, -20, 34, 0, Tex.pavement(), 3);
  floor(-20, 9, 34, 29, Tex.pavement(), 3);
  floor(-20, 0, 0, 9, Tex.pavement(), 3);
  floor(14, 0, 34, 9, Tex.ground(), 6);

  // Walls (gaps = doors)
  const wall = (x0: number, z0: number, x1: number, z1: number, color: string, gaps: [number, number][] = []): void => {
    const horiz = z0 === z1;
    const a = horiz ? x0 : z0;
    const b = horiz ? x1 : z1;
    let cur = a;
    const segs: [number, number][] = [];
    for (const [g0, g1] of gaps.sort((p, q) => p[0] - q[0])) {
      if (g0 > cur) segs.push([cur, g0]);
      cur = g1;
    }
    if (cur < b) segs.push([cur, b]);
    for (const [s0, s1] of segs) {
      const len = s1 - s0;
      const m = new THREE.Mesh(new THREE.BoxGeometry(horiz ? len : T, H, horiz ? T : len), paint(color));
      m.position.set(horiz ? (s0 + s1) / 2 : x0, H / 2, horiz ? z0 : (s0 + s1) / 2);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      walls.push(m);
      if (horiz) col.add({ minX: s0, maxX: s1, minZ: z0 - T / 2, maxZ: z0 + T / 2 });
      else col.add({ minX: x0 - T / 2, maxX: x0 + T / 2, minZ: s0, maxZ: s1 });
    }
    // lintel over door gaps
    for (const [g0, g1] of gaps) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(horiz ? g1 - g0 : T, 0.6, horiz ? T : g1 - g0), paint(color));
      m.position.set(horiz ? (g0 + g1) / 2 : x0, H - 0.3, horiz ? z0 : (g0 + g1) / 2);
      group.add(m);
      walls.push(m);
    }
  };
  wall(0, 0, 14, 0, '#e8dcc0');
  wall(0, 9, 11, 9, '#e8dcc0');
  wall(0, 0, 0, 9, '#e8dcc0', [[6.4, 7.6]]); // front door gap
  wall(14, 0, 14, 4, '#e8dcc0');
  wall(5, 0, 5, 4, '#b8d0c8'); // bedroom | bath
  wall(0, 4, 5, 4, '#b8d0c8', [[3.4, 4.6]]); // bedroom → living
  wall(5, 3, 8, 3, '#cfe0e6', [[6, 7.1]]); // bath → hall
  wall(8, 0, 8, 4, '#f2e2b0');
  wall(8, 4, 14, 4, '#f2e2b0', [[9, 10.2]]); // kitchen → living
  wall(11, 4, 11, 9, '#e8dcc0', [[5.8, 7.6]]); // living → balcony

  // Front door (blocks the exit until the scene removes it)
  const door = box(0.08, 2.2, 1.2, mat(0x6b4a2b, { t: Tex.wood() }), -0.05, 1.1, 7);
  group.add(door);
  const doorBlock = col.add({ minX: -0.3, maxX: 0.1, minZ: 6.4, maxZ: 7.6, tag: 'door' });

  const solid = (m: THREE.Object3D, w: number, d: number): void => {
    group.add(m);
    col.addRect(m.position.x, m.position.z, w, d);
  };
  const wood = mat(0x7a5434, { t: Tex.wood(), r: 0.6 });
  const darkWood = mat(0x4a3020, { r: 0.6 });

  // ── Bedroom
  const bed = new THREE.Group();
  bed.add(box(1.7, 0.4, 2.1, darkWood, 0, 0.2, 0));
  bed.add(box(1.6, 0.22, 2.0, mat(0xf2ede0), 0, 0.5, 0));
  bed.add(box(1.62, 0.06, 1.3, mat(0x3a6aa8), 0, 0.63, 0.35)); // bedsheet
  bed.add(box(0.6, 0.14, 0.38, mat(0xffffff), -0.4, 0.66, -0.75), box(0.6, 0.14, 0.38, mat(0xffffff), 0.4, 0.66, -0.75));
  bed.add(box(1.7, 1.1, 0.08, darkWood, 0, 0.55, -1.05));
  bed.position.set(1.3, 0, 1.15);
  solid(bed, 1.7, 2.1);
  const side = box(0.5, 0.55, 0.45, wood, 2.5, 0.275, 0.4);
  solid(side, 0.5, 0.45);
  const phone = box(0.08, 0.015, 0.15, mat(0x111111, { r: 0.2 }), 2.5, 0.57, 0.4);
  group.add(phone);
  const phoneScreen = box(0.07, 0.005, 0.13, new THREE.MeshStandardMaterial({ color: 0x223344, emissive: 0x88aaff, emissiveIntensity: 0 }), 2.5, 0.58, 0.4, false);
  group.add(phoneScreen);
  const lamp = new THREE.Group();
  lamp.add(cyl(0.08, 0.1, 0.05, mat(0x222222), 8, 0, 0.58, 0), cyl(0.015, 0.015, 0.3, mat(0x888888), 6, 0, 0.73, 0), cyl(0.09, 0.15, 0.18, mat(0xf2e6c8, { e: night ? 0xffcf80 : 0x000000, ei: 1.2 }), 12, 0, 0.92, 0));
  lamp.position.set(2.5, 0, 0.25);
  group.add(lamp);
  const wardrobe = new THREE.Group();
  wardrobe.add(box(0.62, 2.1, 1.8, wood, 0, 1.05, 0));
  wardrobe.add(box(0.02, 1.9, 0.02, mat(0xc8a050, { m: 0.8, r: 0.3 }), -0.32, 1.05, 0));
  wardrobe.add(box(0.03, 1.6, 0.6, mat(0xb8d8e8, { r: 0.05, m: 0.8 }), -0.32, 1.1, 0.5)); // mirror door
  wardrobe.position.set(4.6, 0, 1.4);
  solid(wardrobe, 0.62, 1.8);
  const desk = new THREE.Group();
  desk.add(box(1.3, 0.05, 0.6, wood, 0, 0.75, 0));
  for (const [x, z] of [
    [-0.6, -0.25],
    [0.6, -0.25],
    [-0.6, 0.25],
    [0.6, 0.25],
  ])
    desk.add(box(0.05, 0.75, 0.05, darkWood, x, 0.375, z));
  desk.add(box(0.38, 0.02, 0.26, mat(0x2a2d33, { m: 0.6, r: 0.3 }), 0, 0.79, 0.05));
  const screen = box(0.38, 0.25, 0.015, new THREE.MeshStandardMaterial({ color: 0x0a1a2a, emissive: 0x3a6a9a, emissiveIntensity: 0.9 }), 0, 0.92, -0.08, false);
  screen.rotation.x = -0.25;
  desk.add(screen);
  desk.position.set(1.1, 0, 3.55);
  solid(desk, 1.3, 0.6);
  const chair = box(0.45, 0.45, 0.45, mat(0x3a3a3a), 1.1, 0.45, 2.95);
  group.add(chair);
  // poster
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), new THREE.MeshStandardMaterial({ map: Tex.text('DELHI\nCAPITALS', '#1f3f8a', '#f2c230', 256, 352, 'bold 46px Arial') }));
  poster.position.set(0.09, 1.6, 2.6);
  poster.rotation.y = Math.PI / 2;
  group.add(poster);

  // ── Bathroom (Indian: bucket + mug)
  group.add(box(0.6, 0.85, 0.45, mat(0xf4f4f4, { r: 0.3 }), 5.6, 0.425, 0.32));
  group.add(box(0.5, 0.7, 0.03, mat(0xbfdbe8, { r: 0.05, m: 0.9 }), 5.6, 1.55, 0.09));
  col.addRect(5.6, 0.32, 0.6, 0.45);
  group.add(cyl(0.2, 0.17, 0.38, mat(0x2a6ad8, { r: 0.4 }), 14, 7.3, 0.19, 1.3));
  group.add(cyl(0.07, 0.06, 0.12, mat(0xe03a3a), 10, 7.1, 0.06, 1.65));
  group.add(box(0.4, 0.4, 0.55, mat(0xf4f4f4, { r: 0.3 }), 7.55, 0.2, 2.4));
  col.addRect(7.3, 1.3, 0.4, 0.4);
  col.addRect(7.55, 2.4, 0.4, 0.55);
  group.add(cyl(0.02, 0.02, 0.3, mat(0xcccccc, { m: 0.9 }), 6, 7.9, 2.2, 0.6));

  // ── Kitchen
  const counter = box(4.6, 0.9, 0.62, mat(0x9a8a78, { t: Tex.marble(), r: 0.4 }), 10.6, 0.45, 0.32);
  solid(counter, 4.6, 0.62);
  group.add(box(0.7, 0.08, 0.45, mat(0x222222, { m: 0.6, r: 0.4 }), 10.4, 0.94, 0.3)); // gas stove
  const cooker = new THREE.Group();
  cooker.add(cyl(0.13, 0.12, 0.22, mat(0xc8ccd0, { m: 0.9, r: 0.25 }), 14, 0, 1.09, 0), cyl(0.02, 0.02, 0.1, mat(0x222222), 6, 0, 1.25, 0));
  cooker.position.set(10.25, 0, 0.3);
  group.add(cooker);
  group.add(cyl(0.14, 0.1, 0.1, mat(0x8a8f96, { m: 0.8, r: 0.3 }), 14, 10.6, 1.03, 0.3)); // kadhai
  for (let i = 0; i < 5; i++) group.add(cyl(0.05, 0.05, 0.14, mat([0xc03030, 0xe8b830, 0x8a5a2a, 0x3a8a3a, 0xe0e0e0][i]), 8, 11.6 + i * 0.16, 0.97, 0.18)); // masala dabba
  const fridge = box(0.75, 1.75, 0.68, mat(0xdfe6ea, { r: 0.3, m: 0.2 }), 13.5, 0.875, 0.42);
  solid(fridge, 0.75, 0.68);
  const table = new THREE.Group();
  table.add(box(1.5, 0.05, 0.9, wood, 0, 0.76, 0));
  for (const [x, z] of [
    [-0.68, -0.38],
    [0.68, -0.38],
    [-0.68, 0.38],
    [0.68, 0.38],
  ])
    table.add(box(0.05, 0.76, 0.05, darkWood, x, 0.38, z));
  table.add(cyl(0.12, 0.12, 0.02, mat(0xf0f0f0), 16, -0.3, 0.8, 0), cyl(0.12, 0.12, 0.02, mat(0xf0f0f0), 16, 0.3, 0.8, 0));
  table.position.set(11, 0, 2.6);
  solid(table, 1.5, 0.9);
  for (const [x, z] of [
    [10.6, 2.05],
    [11.4, 2.05],
    [10.6, 3.15],
    [11.4, 3.15],
  ])
    group.add(box(0.42, 0.45, 0.42, mat(0x6b4a2b), x, 0.45, z));

  // ── Living room
  const sofa = new THREE.Group();
  sofa.add(box(2.3, 0.45, 0.85, mat(0x7a3b3b), 0, 0.3, 0));
  sofa.add(box(2.3, 0.6, 0.2, mat(0x7a3b3b), 0, 0.75, -0.35));
  sofa.add(box(0.2, 0.55, 0.85, mat(0x6a2f2f), -1.15, 0.5, 0), box(0.2, 0.55, 0.85, mat(0x6a2f2f), 1.15, 0.5, 0));
  for (const x of [-0.6, 0, 0.6]) sofa.add(box(0.5, 0.35, 0.12, mat([0xf2c230, 0x3a8a6a, 0xd06020][(x + 0.6) / 0.6]), x, 0.75, -0.22));
  sofa.position.set(5, 0, 5.4);
  sofa.rotation.y = Math.PI;
  solid(sofa, 2.3, 0.85);
  group.add(box(1.2, 0.4, 0.6, wood, 5, 0.2, 6.6)); // centre table
  col.addRect(5, 6.6, 1.2, 0.6);
  group.add(box(2.4, 0.5, 0.45, darkWood, 5, 0.25, 8.6)); // TV unit
  col.addRect(5, 8.6, 2.4, 0.45);
  group.add(box(1.5, 0.9, 0.06, mat(0x111111, { r: 0.2 }), 5, 1.05, 8.6));
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), new THREE.MeshStandardMaterial({ map: Tex.text('AAJ KI KHABAR\nBREAKING · सीमा पर सेंधमारी', '#8a1020', '#ffffff', 512, 300, 'bold 40px Arial'), emissive: 0xffffff, emissiveIntensity: night ? 0 : 0.6, emissiveMap: Tex.text('AAJ KI KHABAR\nBREAKING · सीमा पर सेंधमारी', '#8a1020', '#ffffff', 512, 300, 'bold 40px Arial') }));
  tvScreen.position.set(5, 1.05, 8.565);
  tvScreen.rotation.y = Math.PI;
  group.add(tvScreen);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), new THREE.MeshStandardMaterial({ map: Tex.text('', '#8a2a2a', '#000', 64, 64), roughness: 1 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(5, 0.02, 6.6);
  group.add(rug);
  group.add(box(0.4, 0.9, 1.2, wood, 0.35, 0.45, 5.0)); // shoe rack
  col.addRect(0.35, 5, 0.4, 1.2);
  for (let i = 0; i < 4; i++) group.add(box(0.12, 0.08, 0.28, mat([0x222222, 0x8a5a2a, 0xffffff, 0x2a4a8a][i]), 0.35, 0.94, 4.55 + i * 0.3));
  // Family photos on the bedroom wall (living-room side)
  for (const [x, w] of [
    [1.6, 0.6],
    [2.4, 0.45],
  ] as const) {
    const f = box(w + 0.08, w * 0.75 + 0.08, 0.03, mat(0x5a3a20), x, 1.7, 4.09);
    group.add(f);
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.75), new THREE.MeshStandardMaterial({ map: Tex.photo() }));
    ph.position.set(x, 1.7, 4.11);
    group.add(ph);
  }
  // Plant + god photo shelf
  group.add(cyl(0.18, 0.14, 0.35, mat(0xb05a30), 10, 10.6, 0.175, 8.6), sphere(0.32, mat(0x3a7a3a), 10.6, 0.6, 8.6));

  // ── Balcony
  group.add(box(0.06, 1.0, 5, mat(0x555555, { m: 0.7, r: 0.4 }), 13.95, 0.5, 6.5));
  group.add(box(3, 1.0, 0.06, mat(0x555555, { m: 0.7, r: 0.4 }), 12.5, 0.5, 8.97));
  col.add({ minX: 13.9, maxX: 14.2, minZ: 4, maxZ: 9 });
  col.add({ minX: 11, maxX: 14, minZ: 8.9, maxZ: 9.2 });
  group.add(cyl(0.22, 0.18, 0.5, mat(0xc0602a), 10, 13.4, 0.25, 4.6), sphere(0.25, mat(0x2f6a2f), 13.4, 0.7, 4.6)); // tulsi
  col.addRect(13.4, 4.6, 0.45, 0.45);
  for (const [x, z] of [
    [12.2, 7.6],
    [12.9, 7.9],
  ])
    group.add(box(0.45, 0.42, 0.45, mat(0xe8e8e8, { r: 0.4 }), x, 0.21, z));
  group.add(cyl(0.01, 0.01, 3, mat(0x444444), 4, 12.5, 2, 6.5));
  const line = group.children[group.children.length - 1];
  line.rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) group.add(box(0.4, 0.55, 0.02, mat([0xc03030, 0x3060c0, 0xf0c030, 0xffffff][i]), 12.5, 1.7, 5.4 + i * 0.7));

  // Ceiling fans (spin) + tube lights
  const fans: THREE.Group[] = [];
  for (const [x, z] of [
    [2.5, 2],
    [5, 6.5],
    [11, 2],
  ]) {
    const f = new THREE.Group();
    f.add(cyl(0.02, 0.02, 0.4, mat(0x888888), 6, 0, -0.2, 0), cyl(0.12, 0.12, 0.1, mat(0xdddddd, { m: 0.5 }), 12, 0, -0.42, 0));
    for (let i = 0; i < 3; i++) {
      const b = box(0.7, 0.01, 0.12, mat(0xeeeeee, { m: 0.3 }), 0.4, -0.45, 0, false);
      const holder = new THREE.Group();
      holder.add(b);
      holder.rotation.y = (i * Math.PI * 2) / 3;
      f.add(holder);
    }
    f.position.set(x, H + 0.15, z);
    group.add(f);
    fans.push(f);
  }

  // Envelope (night scene) on the bed
  const envelope = box(0.22, 0.01, 0.12, mat(0xf1ead8), 1.4, 0.68, 1.6, false);
  envelope.visible = night;
  group.add(envelope);

  // Neighbouring buildings (view through the balcony/door)
  for (const [x, z, w, d, h, c] of [
    [24, 3, 10, 12, 16, 0xe9d9b8],
    [24, 18, 12, 10, 12, 0xf0c8b0],
    [-10, 18, 12, 10, 19, 0xd8b48a],
    [7, 20, 14, 8, 14, 0xe8e0d0],
    [-10, -8, 14, 10, 13, 0xc8d0c0],
    [8, -12, 16, 10, 18, 0xe0b0a0],
  ] as const) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: Tex.facade(1), color: c }));
    (b.material as THREE.MeshStandardMaterial).map!.repeat.set(1, 1);
    b.position.set(x, h / 2, z);
    b.receiveShadow = true;
    group.add(b);
  }

  return {
    group,
    collision: col,
    walls,
    tvScreen,
    phoneScreen,
    envelope,
    doorBlock,
    pts: {
      spawnBed: V(2.2, 2.0),
      sideTable: V(2.5, 1.0),
      wardrobe: V(4.0, 1.4),
      mirror: V(5.6, 0.9),
      fridge: V(13.4, 1.2),
      stove: V(10.4, 0.9),
      dining: V(11, 1.9),
      laptop: V(1.1, 3.0),
      tv: V(5, 7.9),
      photos: V(2.0, 4.6),
      balcony: V(12.6, 6.6),
      frontDoor: V(0.6, 7),
      sofa: V(5, 5.9),
    },
    update(dt) {
      for (const f of fans) f.rotation.y += dt * (night ? 6 : 9);
    },
  };
}
