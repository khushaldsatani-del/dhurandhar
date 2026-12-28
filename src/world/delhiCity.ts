import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CollisionWorld } from '@/engine/Collision';
import { Tex } from '@/world/textures';
import { mat, box, cyl } from '@/world/materials';
import type { MapRoad } from '@/ui/Minimap';

/**
 * Arjun's Delhi (fictional neighbourhood, real city). Metres; x = east, z = south.
 *
 *  O-road (z=120) ─────────N7━━━━━━━━━━━N8━━━━━N9 [OFFICE]━━━ O1
 *                           ┃            ┃
 *  Market (z=250) N6━━━━━━━N5            ┃ east link
 *                 ┃         ┃ North Ave  ┃
 *  Main road (z=370) M0━N1━N2━━━━━━━━━━━N3(signal)━━━━━━━N4━━━━━ M1      (Metro viaduct alongside)
 *                    ┃ colony lane
 *                    H (home)
 */
export interface RNode {
  id: string;
  x: number;
  z: number;
  signal?: boolean;
}
export interface REdge {
  a: string;
  b: string;
  width: number;
  lanes: number; // lanes per direction
  name: string;
  sidewalk: number;
}

export const NODES: RNode[] = [
  { id: 'H', x: 100, z: 484 },
  { id: 'N1', x: 100, z: 370 },
  { id: 'N2', x: 150, z: 370 },
  { id: 'N3', x: 400, z: 370, signal: true },
  { id: 'N4', x: 650, z: 370 },
  { id: 'M0', x: -20, z: 370 },
  { id: 'M1', x: 820, z: 370 },
  { id: 'N5', x: 400, z: 250 },
  { id: 'N6', x: 150, z: 250 },
  { id: 'N7', x: 400, z: 120 },
  { id: 'N8', x: 650, z: 120, signal: true },
  { id: 'N9', x: 730, z: 120 },
  { id: 'O1', x: 820, z: 120 },
];

export const EDGES: REdge[] = [
  { a: 'H', b: 'N1', width: 8, lanes: 1, name: 'Shanti Nagar Colony Lane', sidewalk: 2 },
  { a: 'M0', b: 'N1', width: 16, lanes: 2, name: 'Main Road', sidewalk: 3.5 },
  { a: 'N1', b: 'N2', width: 16, lanes: 2, name: 'Main Road', sidewalk: 3.5 },
  { a: 'N2', b: 'N3', width: 16, lanes: 2, name: 'Main Road', sidewalk: 3.5 },
  { a: 'N3', b: 'N4', width: 16, lanes: 2, name: 'Main Road', sidewalk: 3.5 },
  { a: 'N4', b: 'M1', width: 16, lanes: 2, name: 'Main Road', sidewalk: 3.5 },
  { a: 'N3', b: 'N5', width: 12, lanes: 1, name: 'North Avenue', sidewalk: 3 },
  { a: 'N5', b: 'N7', width: 12, lanes: 1, name: 'North Avenue', sidewalk: 3 },
  { a: 'N6', b: 'N5', width: 9, lanes: 1, name: 'Sadar Market', sidewalk: 3 },
  { a: 'N2', b: 'N6', width: 8, lanes: 1, name: 'Market Link', sidewalk: 2 },
  { a: 'N7', b: 'N8', width: 12, lanes: 1, name: 'Office Road', sidewalk: 3 },
  { a: 'N8', b: 'N9', width: 12, lanes: 1, name: 'Office Road', sidewalk: 3 },
  { a: 'N9', b: 'O1', width: 12, lanes: 1, name: 'Office Road', sidewalk: 3 },
  { a: 'N4', b: 'N8', width: 9, lanes: 1, name: 'East Link', sidewalk: 2.5 },
];

export const PLACES = {
  bikeStart: new THREE.Vector3(100, 0, 474),
  parking: new THREE.Vector3(730, 0, 140),
  home: new THREE.Vector3(80, 0, 470),
};

type Rect = [x: number, z: number, w: number, d: number]; // centre + size

/** Reserved open areas (no buildings). */
const LOTS: Rect[] = [
  [100, 486, 60, 22], // colony courtyard
  [250, 391, 60, 20], // petrol pump
  [730, 140, 70, 26], // office parking
  [730, 92, 90, 42], // office building (custom)
  [400, 345, 900, 12], // metro corridor (pillars)
];

export const node = (id: string): RNode => NODES.find((n) => n.id === id)!;

export function edgeRect(e: REdge, extra = 0): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const a = node(e.a);
  const b = node(e.b);
  const h = e.width / 2 + extra;
  return { minX: Math.min(a.x, b.x) - (a.x === b.x ? h : 0), maxX: Math.max(a.x, b.x) + (a.x === b.x ? h : 0), minZ: Math.min(a.z, b.z) - (a.z === b.z ? h : 0), maxZ: Math.max(a.z, b.z) + (a.z === b.z ? h : 0) };
}

/** A* over the road graph. Returns node ids. */
export function findPath(from: string, to: string): string[] {
  const open = new Set([from]);
  const came = new Map<string, string>();
  const g = new Map<string, number>([[from, 0]]);
  const h = (id: string): number => Math.hypot(node(id).x - node(to).x, node(id).z - node(to).z);
  while (open.size) {
    let cur = '';
    let best = Infinity;
    for (const id of open) {
      const f = (g.get(id) ?? Infinity) + h(id);
      if (f < best) {
        best = f;
        cur = id;
      }
    }
    if (cur === to) {
      const path = [cur];
      while (came.has(cur)) path.unshift((cur = came.get(cur)!));
      return path;
    }
    open.delete(cur);
    for (const e of EDGES) {
      const nb = e.a === cur ? e.b : e.b === cur ? e.a : null;
      if (!nb) continue;
      const d = (g.get(cur) ?? 0) + Math.hypot(node(nb).x - node(cur).x, node(nb).z - node(cur).z);
      if (d < (g.get(nb) ?? Infinity)) {
        g.set(nb, d);
        came.set(nb, cur);
        open.add(nb);
      }
    }
  }
  return [];
}

/** Nearest point on the road network. */
export function nearestOnRoads(x: number, z: number): { e: REdge; px: number; pz: number; d: number } {
  let best = { e: EDGES[0], px: 0, pz: 0, d: Infinity };
  for (const e of EDGES) {
    const a = node(e.a);
    const b = node(e.b);
    const vx = b.x - a.x;
    const vz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz)));
    const px = a.x + vx * t;
    const pz = a.z + vz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { e, px, pz, d };
  }
  return best;
}

/** GPS route from a world position to a target point via the road graph. */
export function gpsRoute(x: number, z: number, tx: number, tz: number, targetNode: string): { x: number; z: number }[] {
  const s = nearestOnRoads(x, z);
  let bestPath: string[] = [];
  let bestLen = Infinity;
  for (const start of [s.e.a, s.e.b]) {
    const p = findPath(start, targetNode);
    if (!p.length) continue;
    let len = Math.hypot(node(start).x - s.px, node(start).z - s.pz);
    for (let i = 1; i < p.length; i++) len += Math.hypot(node(p[i]).x - node(p[i - 1]).x, node(p[i]).z - node(p[i - 1]).z);
    if (len < bestLen) {
      bestLen = len;
      bestPath = p;
    }
  }
  const pts = [{ x, z }, { x: s.px, z: s.pz }, ...bestPath.map((id) => ({ x: node(id).x, z: node(id).z })), { x: tx, z: tz }];
  // drop a redundant first node if we are already past it along the same edge
  return pts.filter((p, i) => i <= 1 || Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) > 0.5);
}

export interface SidewalkPath {
  ax: number;
  az: number;
  bx: number;
  bz: number;
}

export interface Signal {
  node: RNode;
  /** Axis that currently has green: 'x' = east-west traffic, 'z' = north-south. */
  green: 'x' | 'z';
  amber: boolean;
  lights: { axis: 'x' | 'z'; red: THREE.Mesh; amber: THREE.Mesh; green: THREE.Mesh }[];
  t: number;
}

export interface City {
  group: THREE.Group;
  collision: CollisionWorld;
  sidewalks: SidewalkPath[];
  signals: Signal[];
  mapRoads: MapRoad[];
  mapAreas: { x: number; z: number; w: number; d: number; color: string }[];
  potholes: { x: number; z: number }[];
  breakers: { x: number; z: number; w: number; d: number }[];
  update(dt: number): void;
  /** Street lamps, shop signs and lit windows on/off (night). */
  setLights(on: boolean): void;
}

function rng(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Plane geometry lying on the ground with UVs scaled for a repeating texture. */
function groundPlane(cx: number, cz: number, w: number, d: number, y: number, tile: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  g.translate(cx, y, cz);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * d) / tile);
  return g;
}

/** Box geometry with UVs in metres / tile on every face. */
function uvBox(w: number, h: number, d: number, cx: number, cy: number, cz: number, tile: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const sx = ax > 0.5 ? d : w;
    const sy = ay > 0.5 ? d : h;
    uv.setXY(i, (uv.getX(i) * sx) / tile, (uv.getY(i) * sy) / tile);
  }
  g.translate(cx, cy, cz);
  return g;
}

/** Vertical wall quad facing `normal` (one of ±x, ±z) with facade UVs + vertex colour tint. */
function facadeQuad(cx: number, cz: number, w: number, h: number, facing: 'px' | 'nx' | 'pz' | 'nz', color: THREE.Color, floors: number, y0 = 0): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 6.4, (uv.getY(i) * floors) / 2);
  const rot = { pz: 0, nz: Math.PI, px: Math.PI / 2, nx: -Math.PI / 2 }[facing];
  g.rotateY(rot);
  g.translate(cx, y0 + h / 2, cz);
  const cols = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < cols.length; i += 3) cols.set([color.r, color.g, color.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

const BUILDING_COLORS = ['#e9d9b8', '#f0c8b0', '#e8e0d0', '#d8b48a', '#f2e2a0', '#c8d0c0', '#e0b0a0', '#d0c0e0', '#f5f0e6', '#cf9a7a'];

export function buildDelhiCity(opts: { lightsOn?: boolean } = {}): City {
  const group = new THREE.Group();
  const col = new CollisionWorld();
  const r = rng(20261130);
  const mapRoads: MapRoad[] = [];
  const mapAreas: City['mapAreas'] = [];

  // ── Ground
  const groundTex = Tex.ground();
  const ground = new THREE.Mesh(groundPlane(400, 250, 1400, 1100, -0.08, 12), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
  ground.receiveShadow = true;
  group.add(ground);

  // ── Roads + intersections + markings
  const roadGeoms: THREE.BufferGeometry[] = [];
  const walkGeoms: THREE.BufferGeometry[] = [];
  const lineGeoms: THREE.BufferGeometry[] = [];
  const yellowGeoms: THREE.BufferGeometry[] = [];
  const nodeHalf = new Map<string, number>();
  for (const e of EDGES) for (const id of [e.a, e.b]) nodeHalf.set(id, Math.max(nodeHalf.get(id) ?? 0, e.width / 2));

  for (const e of EDGES) {
    const a = node(e.a);
    const b = node(e.b);
    const horiz = a.z === b.z;
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const cx = (a.x + b.x) / 2;
    const cz = (a.z + b.z) / 2;
    roadGeoms.push(groundPlane(cx, cz, horiz ? len : e.width, horiz ? e.width : len, 0.02, 10));
    mapRoads.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, width: e.width });

    // Kerbs + sidewalks on both sides, trimmed at junctions
    const ta = (nodeHalf.get(e.a) ?? 0) + (EDGES.filter((x) => x.a === e.a || x.b === e.a).length > 1 ? e.sidewalk : 0);
    const tb = (nodeHalf.get(e.b) ?? 0) + (EDGES.filter((x) => x.a === e.b || x.b === e.b).length > 1 ? e.sidewalk : 0);
    const dirSign = horiz ? Math.sign(b.x - a.x) : Math.sign(b.z - a.z);
    const s0 = (horiz ? a.x : a.z) + dirSign * ta;
    const s1 = (horiz ? b.x : b.z) - dirSign * tb;
    const swLen = Math.abs(s1 - s0);
    const swMid = (s0 + s1) / 2;
    if (swLen > 1) {
      for (const side of [-1, 1]) {
        const off = side * (e.width / 2 + e.sidewalk / 2);
        if (horiz) walkGeoms.push(uvBox(swLen, 0.16, e.sidewalk, swMid, 0.08, a.z + off, 3));
        else walkGeoms.push(uvBox(e.sidewalk, 0.16, swLen, a.x + off, 0.08, swMid, 3));
      }
    }

    // Lane markings: dashed centre line (two-way), solid edge lines
    const dash = 3;
    const gap = 5;
    const L0 = (horiz ? a.x : a.z) + dirSign * (nodeHalf.get(e.a) ?? 0);
    const L1 = (horiz ? b.x : b.z) - dirSign * (nodeHalf.get(e.b) ?? 0);
    const lo = Math.min(L0, L1);
    const hi = Math.max(L0, L1);
    for (let p = lo + 1; p < hi - dash; p += dash + gap) {
      if (horiz) lineGeoms.push(groundPlane(p + dash / 2, a.z, dash, 0.18, 0.035, 1));
      else lineGeoms.push(groundPlane(a.x, p + dash / 2, 0.18, dash, 0.035, 1));
    }
    if (e.lanes > 1) {
      // lane dividers + double yellow median
      for (const side of [-1, 1]) {
        const off = side * 3.6;
        for (let p = lo + 1; p < hi - dash; p += dash + gap) {
          if (horiz) lineGeoms.push(groundPlane(p + dash / 2, a.z + off, dash, 0.14, 0.035, 1));
          else lineGeoms.push(groundPlane(a.x + off, p + dash / 2, 0.14, dash, 0.035, 1));
        }
      }
      if (horiz) yellowGeoms.push(groundPlane((lo + hi) / 2, a.z, hi - lo, 0.4, 0.036, 1));
    }
    for (const side of [-1, 1]) {
      const off = side * (e.width / 2 - 0.35);
      if (horiz) lineGeoms.push(groundPlane((lo + hi) / 2, a.z + off, hi - lo, 0.12, 0.034, 1));
      else lineGeoms.push(groundPlane(a.x + off, (lo + hi) / 2, 0.12, hi - lo, 0.034, 1));
    }
  }
  for (const n of NODES) {
    const h = nodeHalf.get(n.id) ?? 0;
    roadGeoms.push(groundPlane(n.x, n.z, h * 2 + 0.2, h * 2 + 0.2, 0.025, 10));
    if (n.signal) {
      // zebra crossings on all four sides
      for (const [dx, dz, horizStripes] of [
        [0, -h - 2, false],
        [0, h + 2, false],
        [-h - 2, 0, true],
        [h + 2, 0, true],
      ] as const) {
        for (let k = -h + 1; k < h - 0.5; k += 1.2) {
          if (horizStripes) lineGeoms.push(groundPlane(n.x + dx, n.z + k, 3, 0.6, 0.036, 1));
          else lineGeoms.push(groundPlane(n.x + k, n.z + dz, 0.6, 3, 0.036, 1));
        }
      }
    }
  }
  const asphalt = new THREE.Mesh(mergeGeometries(roadGeoms), new THREE.MeshStandardMaterial({ map: Tex.asphalt(), color: 0x9a9ca2, roughness: 0.92 }));
  asphalt.receiveShadow = true;
  group.add(asphalt);
  const walks = new THREE.Mesh(mergeGeometries(walkGeoms), new THREE.MeshStandardMaterial({ map: Tex.pavement(), roughness: 0.9 }));
  walks.receiveShadow = true;
  walks.castShadow = true;
  group.add(walks);
  group.add(new THREE.Mesh(mergeGeometries(lineGeoms), new THREE.MeshStandardMaterial({ color: 0xeeeadf, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })));
  if (yellowGeoms.length) group.add(new THREE.Mesh(mergeGeometries(yellowGeoms), new THREE.MeshStandardMaterial({ color: 0xe8b830, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })));

  // ── Reserved lots: paved
  for (const [x, z, w, d] of LOTS.slice(0, 3)) {
    const lot = new THREE.Mesh(groundPlane(x, z, w, d, 0.015, 3), new THREE.MeshStandardMaterial({ map: Tex.pavement(), color: 0xd8d2c6, roughness: 0.9 }));
    lot.receiveShadow = true;
    group.add(lot);
    mapAreas.push({ x, z, w, d, color: '#55584f' });
  }

  let shopsRef: THREE.Mesh | null = null;
  // ── Buildings (merged facades, vertex-tinted)
  const facadeGeo: [THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], []];
  const shopGeo: THREE.BufferGeometry[] = [];
  const roofGeo: THREE.BufferGeometry[] = [];
  const tanks: THREE.Matrix4[] = [];
  // 3D facade detail (instanced): window sunshades, AC units, shop awnings
  const chajja: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  const acs: THREE.Matrix4[] = [];
  const awnings: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  const AWNING = [0xc0392b, 0x2e86c1, 0xf1c40f, 0x27ae60, 0xe67e22, 0x8e44ad, 0xecf0f1];
  const placeDetail = (f: 'px' | 'nx' | 'pz' | 'nz', fx: number, fz: number, fw: number, floors: number, y0: number, color: THREE.Color, shop: boolean): void => {
    const rot = { pz: 0, nz: Math.PI, px: Math.PI / 2, nx: -Math.PI / 2 }[f];
    const nx = Math.sin(rot);
    const nz = Math.cos(rot);
    const tx = Math.cos(rot);
    const tz = -Math.sin(rot);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0));
    const shade = color.clone().multiplyScalar(0.78);
    for (let fl = 0; fl < floors; fl++) {
      const y = y0 + fl * 3.2 + 2.85;
      chajja.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(fx + nx * 0.28, y, fz + nz * 0.28), q, new THREE.Vector3(fw * 0.96, 0.12, 0.56)), c: shade });
      const bays = Math.max(1, Math.floor(fw / 3.2));
      for (let b = 0; b < bays; b++) {
        if (r() > 0.22) continue;
        const along = (b + 0.5) * (fw / bays) - fw / 2 + 1.0;
        acs.push(new THREE.Matrix4().compose(new THREE.Vector3(fx + tx * along + nx * 0.25, y0 + fl * 3.2 + 1.0, fz + tz * along + nz * 0.25), q, new THREE.Vector3(0.85, 0.55, 0.45)));
      }
    }
    if (shop) {
      const segs = Math.max(1, Math.floor(fw / 4.5));
      for (let k = 0; k < segs; k++) {
        const along = (k + 0.5) * (fw / segs) - fw / 2;
        const e = new THREE.Euler(0.38, rot, 0, 'YXZ');
        awnings.push({
          m: new THREE.Matrix4().compose(new THREE.Vector3(fx + tx * along + nx * 0.75, 3.05, fz + tz * along + nz * 0.75), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(fw / segs - 0.25, 0.06, 1.6)),
          c: new THREE.Color(AWNING[Math.floor(r() * AWNING.length)]),
        });
      }
    }
  };
  const blocked = (x: number, z: number, w: number, d: number): boolean => {
    const minX = x - w / 2;
    const maxX = x + w / 2;
    const minZ = z - d / 2;
    const maxZ = z + d / 2;
    for (const e of EDGES) {
      const rr = edgeRect(e, e.sidewalk + 1.5);
      if (minX < rr.maxX && maxX > rr.minX && minZ < rr.maxZ && maxZ > rr.minZ) return true;
    }
    for (const n of NODES) {
      const h = (nodeHalf.get(n.id) ?? 0) + 6;
      if (minX < n.x + h && maxX > n.x - h && minZ < n.z + h && maxZ > n.z - h) return true;
    }
    for (const [lx, lz, lw, ld] of LOTS) if (minX < lx + lw / 2 && maxX > lx - lw / 2 && minZ < lz + ld / 2 && maxZ > lz - ld / 2) return true;
    return false;
  };
  const near = (x: number, z: number, m: number): REdge | null => {
    for (const e of EDGES) {
      const rr = edgeRect(e, e.sidewalk + m);
      if (x > rr.minX && x < rr.maxX && z > rr.minZ && z < rr.maxZ) return e;
    }
    return null;
  };
  const CELL = 24;
  for (let gz = -140; gz < 640; gz += CELL) {
    for (let gx = -140; gx < 940; gx += CELL) {
      const w0 = 14 + r() * 8;
      const d0 = 14 + r() * 8;
      let x = gx + CELL / 2 + (r() - 0.5) * 3;
      let z = gz + CELL / 2 + (r() - 0.5) * 3;
      let w = w0;
      let d = d0;
      // shrink toward fitting if a road is close
      for (let k = 0; k < 5 && blocked(x, z, w, d); k++) {
        w *= 0.82;
        d *= 0.82;
      }
      if (w < 7 || d < 7 || blocked(x, z, w, d)) continue;
      const inside = x > -10 && x < 810 && z > 40 && z < 500;
      const floors = inside ? 2 + Math.floor(r() * 4) : 3 + Math.floor(r() * 6);
      const h = floors * 3.2;
      const color = new THREE.Color(BUILDING_COLORS[Math.floor(r() * BUILDING_COLORS.length)]);
      const style = r() < 0.5 ? 0 : 1;
      const roadSide = near(x, z, 10);
      const shopFaces = new Set<string>();
      if (roadSide && (roadSide.name === 'Main Road' || roadSide.name === 'Sadar Market' || roadSide.name === 'North Avenue')) {
        const a = node(roadSide.a);
        if (a.z === node(roadSide.b).z) shopFaces.add(z < a.z ? 'pz' : 'nz');
        else shopFaces.add(x < a.x ? 'px' : 'nx');
      }
      const faces: ['px' | 'nx' | 'pz' | 'nz', number, number, number][] = [
        ['pz', x, z + d / 2, w],
        ['nz', x, z - d / 2, w],
        ['px', x + w / 2, z, d],
        ['nx', x - w / 2, z, d],
      ];
      for (const [f, fx, fz, fw] of faces) {
        if (shopFaces.has(f)) {
          facadeGeo[style].push(facadeQuad(fx, fz, fw, h - 3.2, f, color, floors - 1, 3.2));
          if (style === 0) placeDetail(f, fx, fz, fw, floors - 1, 3.2, color, true);
          else placeDetail(f, fx, fz, fw, 0, 3.2, color, true);
          const sg = new THREE.PlaneGeometry(fw, 3.2);
          const uv = sg.attributes.uv as THREE.BufferAttribute;
          for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * fw) / 14);
          sg.rotateY({ pz: 0, nz: Math.PI, px: Math.PI / 2, nx: -Math.PI / 2 }[f]);
          sg.translate(fx, 1.6, fz);
          shopGeo.push(sg);
        } else {
          facadeGeo[style].push(facadeQuad(fx, fz, fw, h, f, color, floors));
          if (style === 0) placeDetail(f, fx, fz, fw, floors, 0, color, false);
        }
      }
      roofGeo.push(uvBox(w, 0.5, d, x, h + 0.25, z, 4));
      // parapet walls round the roof
      roofGeo.push(uvBox(w, 0.9, 0.2, x, h + 0.95, z + d / 2 - 0.1, 4), uvBox(w, 0.9, 0.2, x, h + 0.95, z - d / 2 + 0.1, 4));
      roofGeo.push(uvBox(0.2, 0.9, d, x + w / 2 - 0.1, h + 0.95, z, 4), uvBox(0.2, 0.9, d, x - w / 2 + 0.1, h + 0.95, z, 4));
      if (r() < 0.75) {
        const m = new THREE.Matrix4().makeTranslation(x + (r() - 0.5) * w * 0.5, h + 1.2, z + (r() - 0.5) * d * 0.5);
        tanks.push(m);
      }
      col.add({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, tag: 'building' });
      if (inside) mapAreas.push({ x, z, w, d, color: '#4b4f47' });
    }
  }
  for (const style of [0, 1]) {
    if (!facadeGeo[style].length) continue;
    const m = new THREE.Mesh(mergeGeometries(facadeGeo[style]), new THREE.MeshStandardMaterial({ map: Tex.facade(style), vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }
  if (shopGeo.length) {
    shopsRef = new THREE.Mesh(mergeGeometries(shopGeo), new THREE.MeshStandardMaterial({ map: Tex.shopfront(), roughness: 0.8, side: THREE.DoubleSide, emissive: opts.lightsOn ? 0x553311 : 0x000000, emissiveMap: opts.lightsOn ? Tex.shopfront() : null }));
    shopsRef.receiveShadow = true;
    group.add(shopsRef);
  }
  const roofs = new THREE.Mesh(mergeGeometries(roofGeo), new THREE.MeshStandardMaterial({ map: Tex.roof(), roughness: 1 }));
  roofs.castShadow = true;
  roofs.receiveShadow = true;
  group.add(roofs);
  const inst = (geo: THREE.BufferGeometry, m: THREE.Material, list: { m: THREE.Matrix4; c?: THREE.Color }[], cast = true): void => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach((it, i) => {
      im.setMatrixAt(i, it.m);
      if (it.c) im.setColorAt(i, it.c);
    });
    im.castShadow = cast;
    im.receiveShadow = true;
    group.add(im);
  };
  inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), chajja);
  inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, side: THREE.DoubleSide }), awnings);
  {
    // AC outdoor unit: casing + darker fan grille
    const g1 = new THREE.BoxGeometry(1, 1, 1);
    const g2 = new THREE.CylinderGeometry(0.32, 0.32, 0.02, 16).rotateX(Math.PI / 2).translate(-0.15, 0, 0.51);
    const acGeo = mergeGeometries([g1.toNonIndexed(), g2.toNonIndexed()].map((g) => {
      g.deleteAttribute('uv');
      return g;
    }));
    const cols: number[] = [];
    const n1 = g1.toNonIndexed().attributes.position.count;
    for (let i = 0; i < acGeo.attributes.position.count; i++) cols.push(...(i < n1 ? [0.86, 0.86, 0.84] : [0.25, 0.26, 0.28]));
    acGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    inst(acGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 }), acs.map((m) => ({ m })));
  }
  const tankMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.75, 0.75, 1.5, 12), mat(0x1a1a1a, { r: 0.6 }), tanks.length);
  tanks.forEach((m, i) => tankMesh.setMatrixAt(i, m));
  tankMesh.castShadow = true;
  group.add(tankMesh);

  // ── Trees + street lights along roads
  const trunks: THREE.Matrix4[] = [];
  const crowns: THREE.Matrix4[] = [];
  const poles: THREE.Matrix4[] = [];
  const lamps: THREE.Vector3[] = [];
  const sidewalks: SidewalkPath[] = [];
  const wire: number[] = []; // sagging overhead cables between poles (line segments)
  const span = (ax: number, az: number, bx: number, bz: number, h: number, sag: number): void => {
    const N = 10;
    for (let i = 0; i < N; i++) {
      const t0 = i / N;
      const t1 = (i + 1) / N;
      const y0 = h - sag * 4 * t0 * (1 - t0);
      const y1 = h - sag * 4 * t1 * (1 - t1);
      wire.push(ax + (bx - ax) * t0, y0, az + (bz - az) * t0, ax + (bx - ax) * t1, y1, az + (bz - az) * t1);
    }
  };
  for (const e of EDGES) {
    const a = node(e.a);
    const b = node(e.b);
    const horiz = a.z === b.z;
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const ux = (b.x - a.x) / len;
    const uz = (b.z - a.z) / len;
    for (const side of [-1, 1]) {
      let lastPole: { x: number; z: number } | null = null;
      const off = side * (e.width / 2 + e.sidewalk * 0.55);
      const px = horiz ? 0 : off;
      const pz = horiz ? off : 0;
      const m0 = (nodeHalf.get(e.a) ?? 0) + e.sidewalk + 2;
      const m1 = (nodeHalf.get(e.b) ?? 0) + e.sidewalk + 2;
      if (len - m0 - m1 > 6) sidewalks.push({ ax: a.x + ux * m0 + px, az: a.z + uz * m0 + pz, bx: b.x - ux * m1 + px, bz: b.z - uz * m1 + pz });
      for (let t = m0 + 6; t < len - m1; t += e.lanes > 1 ? 28 : 34) {
        const x = a.x + ux * t + (horiz ? 0 : side * (e.width / 2 + e.sidewalk - 0.6));
        const z = a.z + uz * t + (horiz ? side * (e.width / 2 + e.sidewalk - 0.6) : 0);
        if (x < -10 || x > 810) continue;
        if ((t / 14) % 2 < 1) {
          const s = 0.8 + r() * 0.6;
          trunks.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 1.6 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)));
          for (let k = 0; k < 3; k++) {
            const cs = (2 + r() * 1.4) * s;
            crowns.push(new THREE.Matrix4().compose(new THREE.Vector3(x + (r() - 0.5) * 2, (3.6 + r() * 1.6) * s, z + (r() - 0.5) * 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(r(), r(), r())), new THREE.Vector3(cs, cs * 0.8, cs)));
          }
          col.add({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3, tag: 'tree' });
        } else if (e.lanes > 1 || e.name === 'North Avenue' || e.name === 'Office Road') {
          poles.push(new THREE.Matrix4().makeTranslation(x, 4, z));
          if (lastPole) {
            span(lastPole.x, lastPole.z, x, z, 7.4, 0.9 + r() * 0.5);
            span(lastPole.x, lastPole.z, x, z, 6.9, 1.1 + r() * 0.6);
            if (r() < 0.3) span(lastPole.x, lastPole.z, x, z, 6.4, 1.5 + r() * 0.8);
          }
          lastPole = { x, z };
          lamps.push(new THREE.Vector3(x - (horiz ? 0 : side * 1.6), 7.8, z - (horiz ? side * 1.6 : 0)));
          col.add({ minX: x - 0.15, maxX: x + 0.15, minZ: z - 0.15, maxZ: z + 0.15, tag: 'pole' });
        }
      }
    }
  }
  const trunkMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 3.2, 7), mat(0x5a4030), trunks.length);
  trunks.forEach((m, i) => trunkMesh.setMatrixAt(i, m));
  trunkMesh.castShadow = true;
  const crownMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat(0x3f6a2f, { r: 0.9 }), crowns.length);
  crowns.forEach((m, i) => {
    crownMesh.setMatrixAt(i, m);
    crownMesh.setColorAt(i, new THREE.Color().setHSL(0.24 + r() * 0.06, 0.4, 0.25 + r() * 0.1));
  });
  crownMesh.castShadow = true;
  const poleMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 8, 6), mat(0x6a6e72, { r: 0.5, m: 0.6 }), poles.length);
  poles.forEach((m, i) => poleMesh.setMatrixAt(i, m));
  poleMesh.castShadow = true;
  const lampMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.18, 0.9), mat(0xfff2c0, { e: 0xffd890, ei: opts.lightsOn ? 2.2 : 0.15 }), lamps.length);
  lamps.forEach((p, i) => lampMesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)));
  group.add(trunkMesh, crownMesh, poleMesh, lampMesh);
  if (wire.length) {
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    group.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x15161a, transparent: true, opacity: 0.85 })));
  }

  // ── Delhi Metro viaduct along the main road (north side)
  const viaZ = 345;
  const pillars: THREE.Matrix4[] = [];
  for (let x = -100; x <= 900; x += 32) {
    pillars.push(new THREE.Matrix4().makeTranslation(x, 5.5, viaZ));
    col.add({ minX: x - 1, maxX: x + 1, minZ: viaZ - 1, maxZ: viaZ + 1, tag: 'pillar' });
  }
  const pillarMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 11, 2), mat(0xb8b4aa, { r: 0.9 }), pillars.length);
  pillars.forEach((m, i) => pillarMesh.setMatrixAt(i, m));
  pillarMesh.castShadow = true;
  group.add(pillarMesh);
  const deck = box(1000, 1.4, 9, mat(0xc8c4ba, { r: 0.9 }), 400, 11.7, viaZ);
  group.add(deck);
  group.add(box(1000, 1.2, 0.3, mat(0xc8c4ba), 400, 12.9, viaZ - 4.4), box(1000, 1.2, 0.3, mat(0xc8c4ba), 400, 12.9, viaZ + 4.4));
  const metro = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const car = box(21, 3.2, 3, mat(0xd8dde2, { r: 0.35, m: 0.5 }), i * 21.5, 14.2, 0);
    metro.add(car, box(21.02, 0.5, 3.02, mat(0xc03a3a), i * 21.5, 13.3, 0), box(21.02, 1, 3.02, mat(0x24303a, { r: 0.1, m: 0.5 }), i * 21.5, 14.6, 0));
  }
  metro.position.set(-300, 0, viaZ - 1.8);
  group.add(metro);
  mapAreas.push({ x: 400, z: viaZ, w: 1000, d: 3, color: '#8a6a9a' });

  // ── Traffic signals
  const signals: Signal[] = [];
  for (const n of NODES.filter((x) => x.signal)) {
    const h = nodeHalf.get(n.id) ?? 6;
    const sig: Signal = { node: n, green: 'x', amber: false, lights: [], t: 0 };
    for (const [dx, dz, axis, rot] of [
      [-h - 1.2, -h - 1.2, 'z', 0],
      [h + 1.2, h + 1.2, 'z', Math.PI],
      [h + 1.2, -h - 1.2, 'x', -Math.PI / 2],
      [-h - 1.2, h + 1.2, 'x', Math.PI / 2],
    ] as const) {
      const pole = new THREE.Group();
      pole.position.set(n.x + dx, 0, n.z + dz);
      pole.rotation.y = rot;
      pole.add(cyl(0.1, 0.12, 4.4, mat(0x333333), 8, 0, 2.2, 0));
      pole.add(box(0.45, 1.3, 0.35, mat(0x1a1a1a), 0, 4.2, 0));
      const lr = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0x400000 }));
      const la = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0x403000 }));
      const lg = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0x003000 }));
      lr.position.set(0, 4.6, -0.19);
      la.position.set(0, 4.2, -0.19);
      lg.position.set(0, 3.8, -0.19);
      pole.add(lr, la, lg);
      group.add(pole);
      col.add({ minX: n.x + dx - 0.2, maxX: n.x + dx + 0.2, minZ: n.z + dz - 0.2, maxZ: n.z + dz + 0.2, tag: 'pole' });
      sig.lights.push({ axis, red: lr, amber: la, green: lg });
    }
    signals.push(sig);
  }
  const paintSignal = (s: Signal): void => {
    for (const l of s.lights) {
      const go = l.axis === s.green;
      (l.red.material as THREE.MeshStandardMaterial).emissive.set(!go ? 0xff2020 : 0x000000);
      (l.amber.material as THREE.MeshStandardMaterial).emissive.set(go && s.amber ? 0xffb020 : 0x000000);
      (l.green.material as THREE.MeshStandardMaterial).emissive.set(go && !s.amber ? 0x20ff60 : 0x000000);
      for (const m of [l.red, l.amber, l.green]) (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.2;
    }
  };
  signals.forEach(paintSignal);

  // ── Landmarks
  // Colony gate
  const gate = new THREE.Group();
  gate.add(box(0.8, 6, 0.8, mat(0xc87a50), -5.5, 3, 0), box(0.8, 6, 0.8, mat(0xc87a50), 5.5, 3, 0), box(12, 1.4, 0.9, mat(0xc87a50), 0, 6.4, 0));
  const gateSign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.1), new THREE.MeshStandardMaterial({ map: Tex.text('SHANTI NAGAR  ·  शांति नगर', '#7a2a1a', '#f2e2a0', 1024, 128, 'bold 64px Arial') }));
  gateSign.position.set(0, 6.4, 0.47);
  gate.add(gateSign);
  const gateBack = gateSign.clone();
  gateBack.rotation.y = Math.PI;
  gateBack.position.z = -0.47;
  gate.add(gateBack);
  gate.position.set(100, 0, 392);
  group.add(gate);
  col.add({ minX: 93.8, maxX: 95.2, minZ: 391.5, maxZ: 392.5, tag: 'gate' });
  col.add({ minX: 104.8, maxX: 106.2, minZ: 391.5, maxZ: 392.5, tag: 'gate' });

  // Arjun's building (pink, 4 floors) next to the courtyard
  const home = new THREE.Group();
  home.add(box(18, 12.8, 16, mat(0xe8a8a0, { t: Tex.facade(1) }), 0, 6.4, 0));
  home.position.set(PLACES.home.x - 12, 0, PLACES.home.z + 2);
  group.add(home);
  col.addRect(PLACES.home.x - 12, PLACES.home.z + 2, 18, 16, 'building');

  // Petrol pump
  const pump = new THREE.Group();
  pump.add(box(40, 0.6, 14, mat(0xf2f2f2), 0, 6, 0));
  pump.add(box(40.2, 0.8, 14.2, mat(0x2f6aa8), 0, 5.4, 0));
  for (const x of [-12, 0, 12]) {
    pump.add(box(0.6, 5.4, 0.6, mat(0xe0e0e0), x, 2.7, 0));
    pump.add(box(1, 1.8, 0.7, mat(0xd03030), x + 2.5, 0.9, 0));
  }
  const pumpSign = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.2), new THREE.MeshStandardMaterial({ map: Tex.text('BHARAT FUELS', '#2f6aa8', '#ffffff', 512, 80, 'bold 52px Arial') }));
  pumpSign.position.set(0, 5.4, -7.15);
  pumpSign.rotation.y = Math.PI;
  pump.add(pumpSign);
  pump.position.set(250, 0, 393);
  group.add(pump);
  for (const x of [-12, 0, 12]) col.addRect(250 + x, 393, 0.8, 0.8, 'pole');

  // Market stalls along Sadar Market
  const stallCols = [0xc03030, 0x2f8a3a, 0xf2c230, 0x2a5aa8, 0xd06020, 0x8a2a8a];
  for (let x = 170; x < 385; x += 9) {
    for (const side of [-1, 1]) {
      if (r() < 0.25) continue;
      const z = 250 + side * (4.5 + 3 + 0.2);
      const st = new THREE.Group();
      st.add(box(2.4, 0.9, 1.6, mat(0x6b4a2b), 0, 0.45, 0));
      const canopy = box(2.8, 0.08, 2.0, mat(stallCols[Math.floor(r() * stallCols.length)]), 0, 2.3, 0);
      canopy.rotation.x = side * 0.15;
      st.add(canopy);
      st.add(cyl(0.04, 0.04, 2.3, mat(0x444444), 6, -1.3, 1.15, -0.9), cyl(0.04, 0.04, 2.3, mat(0x444444), 6, 1.3, 1.15, -0.9));
      for (let k = 0; k < 8; k++) st.add(box(0.22, 0.2, 0.22, mat(stallCols[Math.floor(r() * stallCols.length)]), -1 + r() * 2, 1.0, -0.6 + r() * 1.2));
      st.position.set(x, 0, z);
      group.add(st);
      col.addRect(x, z, 2.4, 1.6, 'stall');
    }
  }
  const marketSign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.4), new THREE.MeshStandardMaterial({ map: Tex.text('SADAR BAZAR', '#c0282e', '#ffffff', 512, 80, 'bold 60px Arial') }));
  marketSign.position.set(160, 5, 250);
  marketSign.rotation.y = -Math.PI / 2;
  group.add(marketSign, box(0.4, 5, 0.4, mat(0x333333), 160, 2.5, 245), box(0.4, 5, 0.4, mat(0x333333), 160, 2.5, 255));

  // Billboards
  for (const [x, z, rot, text, bg, fg] of [
    [330, 386, 0, 'ROYAL CHAI\nEk cutting, poora josh!', '#7a2a1a', '#f2e2a0'],
    [520, 354, Math.PI, 'SURAKSHA INSURANCE\nHar claim ka hisaab', '#1f4f8a', '#ffffff'],
    [415, 200, -Math.PI / 2, 'NORTHSTAR BANK\nAapka paisa, aapka sitara', '#1a1a1a', '#f2c230'],
  ] as const) {
    const bb = new THREE.Group();
    bb.add(cyl(0.2, 0.2, 7, mat(0x555555), 8, 0, 3.5, 0));
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(9, 4), new THREE.MeshStandardMaterial({ map: Tex.text(text, bg, fg, 1024, 456, 'bold 76px Georgia'), emissive: opts.lightsOn ? 0x444444 : 0x000000, side: THREE.DoubleSide }));
    panel.position.y = 8.5;
    bb.add(panel);
    bb.position.set(x, 0, z);
    bb.rotation.y = rot;
    group.add(bb);
    col.addRect(x, z, 0.5, 0.5, 'pole');
  }

  // Office: Suraksha Insurance Co.
  const office = new THREE.Group();
  office.add(box(70, 14, 30, mat(0x8aa0b0, { r: 0.3, m: 0.4 }), 0, 7, 0));
  for (let fl = 0; fl < 4; fl++) office.add(box(70.2, 1.8, 30.2, mat(0x24303a, { r: 0.08, m: 0.6 }), 0, 2.2 + fl * 3.3, 0));
  const offSign = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.4), new THREE.MeshStandardMaterial({ map: Tex.text('SURAKSHA INSURANCE CO.', '#ffffff', '#1f4f8a', 1024, 96, 'bold 64px Arial'), emissive: opts.lightsOn ? 0x333333 : 0x000000 }));
  offSign.position.set(0, 12.5, 15.11);
  office.add(offSign);
  office.position.set(730, 0, 88);
  group.add(office);
  col.addRect(730, 88, 70, 30, 'building');
  mapAreas.push({ x: 730, z: 88, w: 70, d: 30, color: '#3a5a7a' });
  // parking bays
  for (let x = 704; x <= 756; x += 4) group.add(new THREE.Mesh(groundPlane(x, 144, 0.15, 6, 0.03, 1), mat(0xffffff)));

  // ── Speed breakers + potholes
  const breakers = [
    { x: 100, z: 455, w: 8, d: 0.9 },
    { x: 100, z: 420, w: 8, d: 0.9 },
    { x: 400, z: 300, w: 12, d: 0.9 },
    { x: 260, z: 250, w: 9, d: 0.9 },
  ];
  for (const b of breakers) {
    const g = new THREE.Group();
    const n = Math.round(b.w / 0.9);
    for (let i = 0; i < n; i++) g.add(box(b.w / n, 0.12, b.d, mat(i % 2 ? 0x111111 : 0xf2c230), -b.w / 2 + (i + 0.5) * (b.w / n), 0.06, 0, false));
    g.position.set(b.x, 0, b.z);
    group.add(g);
  }
  const potholes = [
    { x: 180, z: 373 },
    { x: 470, z: 366 },
    { x: 560, z: 374 },
    { x: 402, z: 180 },
    { x: 690, z: 118 },
    { x: 300, z: 252 },
  ];
  for (const p of potholes) {
    const ph = new THREE.Mesh(new THREE.CircleGeometry(0.9, 12), mat(0x1c1c1c, { r: 1 }));
    ph.rotation.x = -Math.PI / 2;
    ph.position.set(p.x, 0.04, p.z);
    ph.scale.set(1, 0.7, 1);
    group.add(ph);
  }

  // World edge walls
  col.add({ minX: -200, maxX: -30, minZ: -200, maxZ: 800 });
  col.add({ minX: 830, maxX: 1000, minZ: -200, maxZ: 800 });

  let metroX = -300;
  return {
    group,
    collision: col,
    sidewalks,
    signals,
    mapRoads,
    mapAreas,
    potholes,
    breakers,
    setLights(on) {
      const lm = lampMesh.material as THREE.MeshStandardMaterial;
      lm.emissiveIntensity = on ? 3 : 0.15;
      if (shopsRef) {
        const sm = shopsRef.material as THREE.MeshStandardMaterial;
        sm.emissive.set(on ? 0x8a6a40 : 0x000000);
        sm.emissiveMap = on ? sm.map : null;
        sm.needsUpdate = true;
      }
    },
    update(dt) {
      for (const s of signals) {
        s.t += dt;
        const cycle = 9;
        if (!s.amber && s.t > cycle) {
          s.amber = true;
          paintSignal(s);
        } else if (s.amber && s.t > cycle + 2) {
          s.amber = false;
          s.t = 0;
          s.green = s.green === 'x' ? 'z' : 'x';
          paintSignal(s);
        }
      }
      metroX += dt * 22;
      if (metroX > 1000) metroX = -400;
      metro.position.x = metroX;
    },
  };
}
