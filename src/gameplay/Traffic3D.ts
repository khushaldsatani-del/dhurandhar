import * as THREE from 'three';
import { EDGES, NODES, node, type REdge, type RNode, type Signal } from '@/world/delhiCity';
import { randomTraffic, type Vehicle3D } from '@/world/vehicles';

interface V2 {
  x: number;
  z: number;
}
interface Lane {
  edge: REdge;
  from: RNode;
  to: RNode;
  p0: V2;
  p1: V2;
  dir: V2;
  len: number;
  axis: 'x' | 'z';
  signal?: Signal;
}
interface Car {
  v: Vehicle3D;
  kind: string;
  lane: Lane;
  s: number;
  speed: number;
  cruise: number;
  pos: V2;
  head: V2;
  turn: { a: V2; c: V2; b: V2; len: number; t: number; next: Lane } | null;
  lastHonk: number;
  lastNear: number;
}

export interface PlayerProbe {
  x: number;
  z: number;
  speed: number;
  radius: number;
}

const BOUNDARY = new Set(['M0', 'M1', 'O1']);

/**
 * Lane-following traffic on the road graph (drives on the LEFT, as in India).
 * Vehicles turn through junctions on curves, stop at red lights, keep distance,
 * brake + honk for the player, and can be collided with.
 */
export class Traffic3D {
  readonly cars: Car[] = [];
  private readonly lanes: Lane[] = [];
  private time = 0;
  onHonk?: (x: number, z: number) => void;
  onNearMiss?: (x: number, z: number) => void;

  constructor(
    private readonly group: THREE.Group,
    signals: Signal[],
    count: number,
    avoid: V2,
    private readonly r: () => number,
  ) {
    const half = new Map<string, number>();
    for (const e of EDGES) for (const id of [e.a, e.b]) half.set(id, Math.max(half.get(id) ?? 0, e.width / 2));
    for (const e of EDGES) {
      if (e.a === 'H' || e.b === 'H') continue; // colony lane: no through traffic
      for (const [f, t] of [
        [node(e.a), node(e.b)],
        [node(e.b), node(e.a)],
      ]) {
        const len0 = Math.hypot(t.x - f.x, t.z - f.z);
        const d = { x: (t.x - f.x) / len0, z: (t.z - f.z) / len0 };
        const left = { x: d.z, z: -d.x };
        for (let i = 0; i < e.lanes; i++) {
          const off = e.lanes > 1 ? 1.9 + 3.6 * i : e.width / 4;
          const tf = BOUNDARY.has(f.id) ? 0 : (half.get(f.id) ?? 0) + 1.5;
          const tt = BOUNDARY.has(t.id) ? 0 : (half.get(t.id) ?? 0) + 1.5;
          const p0 = { x: f.x + d.x * tf + left.x * off, z: f.z + d.z * tf + left.z * off };
          const p1 = { x: t.x - d.x * tt + left.x * off, z: t.z - d.z * tt + left.z * off };
          this.lanes.push({ edge: e, from: f, to: t, p0, p1, dir: d, len: Math.hypot(p1.x - p0.x, p1.z - p0.z), axis: Math.abs(d.x) > 0.5 ? 'x' : 'z', signal: signals.find((s) => s.node.id === t.id) });
        }
      }
    }
    for (let i = 0; i < count; i++) {
      const lane = this.lanes[Math.floor(r() * this.lanes.length)];
      const s = r() * lane.len;
      const pos = { x: lane.p0.x + lane.dir.x * s, z: lane.p0.z + lane.dir.z * s };
      if (Math.hypot(pos.x - avoid.x, pos.z - avoid.z) < 40) continue;
      if (this.cars.some((c) => c.lane === lane && Math.abs(c.s - s) < 14)) continue;
      const { v, kind } = randomTraffic(r);
      v.root.traverse((o) => (o.castShadow = true));
      group.add(v.root);
      const cruise = kind === 'bus' || kind === 'truck' ? 9 : kind === 'auto' ? 10.5 : kind === 'scooter' ? 13 : 11 + r() * 4;
      this.cars.push({ v, kind, lane, s, speed: cruise, cruise: lane.edge.lanes > 1 ? cruise * 1.15 : cruise * 0.8, pos, head: { ...lane.dir }, turn: null, lastHonk: 0, lastNear: 0 });
    }
  }

  private nextLane(l: Lane): Lane | null {
    const opts = this.lanes.filter((x) => x.from.id === l.to.id && !(x.edge === l.edge));
    if (!opts.length) return null;
    const straight = opts.filter((x) => x.dir.x * l.dir.x + x.dir.z * l.dir.z > 0.9);
    if (straight.length && this.r() < 0.55) return straight[Math.floor(this.r() * straight.length)];
    return opts[Math.floor(this.r() * opts.length)];
  }

  private respawn(c: Car, player: V2): void {
    const entries = this.lanes.filter((l) => BOUNDARY.has(l.from.id) && Math.hypot(l.p0.x - player.x, l.p0.z - player.z) > 120);
    const lane = entries[Math.floor(this.r() * entries.length)];
    if (!lane || this.cars.some((o) => o.lane === lane && o.s < 15)) {
      c.speed = 0;
      return;
    }
    c.lane = lane;
    c.s = 0;
    c.turn = null;
  }

  update(dt: number, player: PlayerProbe): void {
    this.time += dt;
    for (const c of this.cars) {
      let target = c.cruise;
      // red light ahead?
      if (!c.turn && c.lane.signal) {
        const sig = c.lane.signal;
        const toEnd = c.lane.len - c.s;
        const red = sig.green !== c.lane.axis || (sig.amber && toEnd > 9);
        if (red && toEnd < 26 && toEnd > -0.5) target = Math.min(target, Math.max(0, (toEnd - 1.5) * 0.9));
      }
      // vehicles + player ahead
      const myLen = c.v.length;
      const check = (ox: number, oz: number, oLen: number): void => {
        const rx = ox - c.pos.x;
        const rz = oz - c.pos.z;
        const ahead = rx * c.head.x + rz * c.head.z;
        const lat = Math.abs(rx * c.head.z - rz * c.head.x);
        if (ahead > 0 && ahead < 30 && lat < 2.1) {
          const gap = ahead - myLen / 2 - oLen / 2;
          target = Math.min(target, gap < 2.5 ? 0 : (gap - 2.5) * 1.1);
        }
      };
      for (const o of this.cars) if (o !== c) check(o.pos.x, o.pos.z, o.v.length);
      check(player.x, player.z, 2);
      // honk at the player when blocked
      const prx = player.x - c.pos.x;
      const prz = player.z - c.pos.z;
      const pAhead = prx * c.head.x + prz * c.head.z;
      const pLat = Math.abs(prx * c.head.z - prz * c.head.x);
      if (pAhead > 0 && pAhead < 14 && pLat < 2.2 && c.speed > 2 && this.time - c.lastHonk > 3) {
        c.lastHonk = this.time;
        this.onHonk?.(c.pos.x, c.pos.z);
      }
      const pd = Math.hypot(prx, prz);
      if (pd < c.v.width / 2 + 2.2 && pd > c.v.width / 2 + 0.7 && player.speed > 13 && this.time - c.lastNear > 3) {
        c.lastNear = this.time;
        this.onNearMiss?.(c.pos.x, c.pos.z);
      }

      const accel = target > c.speed ? 2.6 : 7;
      c.speed += Math.max(-accel * dt, Math.min(accel * dt, target - c.speed));
      c.speed = Math.max(0, c.speed);

      if (c.turn) {
        const T = c.turn;
        T.t += (c.speed * dt) / T.len;
        if (T.t >= 1) {
          c.lane = T.next;
          c.s = 0;
          c.turn = null;
        } else {
          const t = T.t;
          const u = 1 - t;
          c.pos = { x: u * u * T.a.x + 2 * u * t * T.c.x + t * t * T.b.x, z: u * u * T.a.z + 2 * u * t * T.c.z + t * t * T.b.z };
          const hx = 2 * u * (T.c.x - T.a.x) + 2 * t * (T.b.x - T.c.x);
          const hz = 2 * u * (T.c.z - T.a.z) + 2 * t * (T.b.z - T.c.z);
          const hl = Math.hypot(hx, hz) || 1;
          c.head = { x: hx / hl, z: hz / hl };
        }
      }
      if (!c.turn) {
        c.s += c.speed * dt;
        if (c.s >= c.lane.len) {
          if (BOUNDARY.has(c.lane.to.id)) this.respawn(c, player);
          else {
            const next = this.nextLane(c.lane);
            if (!next) this.respawn(c, player);
            else {
              const a = { ...c.lane.p1 };
              const b = { ...next.p0 };
              // control point: intersection of the two lane lines (or midpoint if parallel)
              const den = c.lane.dir.x * next.dir.z - c.lane.dir.z * next.dir.x;
              let ctl = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
              if (Math.abs(den) > 0.1) {
                const t = ((b.x - a.x) * next.dir.z - (b.z - a.z) * next.dir.x) / den;
                ctl = { x: a.x + c.lane.dir.x * t, z: a.z + c.lane.dir.z * t };
              }
              let len = 0;
              let prev = a;
              for (let i = 1; i <= 8; i++) {
                const t = i / 8;
                const u = 1 - t;
                const p = { x: u * u * a.x + 2 * u * t * ctl.x + t * t * b.x, z: u * u * a.z + 2 * u * t * ctl.z + t * t * b.z };
                len += Math.hypot(p.x - prev.x, p.z - prev.z);
                prev = p;
              }
              c.turn = { a, c: ctl, b, len: Math.max(len, 1), t: 0, next };
            }
          }
        }
        if (!c.turn) {
          c.pos = { x: c.lane.p0.x + c.lane.dir.x * c.s, z: c.lane.p0.z + c.lane.dir.z * c.s };
          c.head = { ...c.lane.dir };
        }
      }
      c.v.root.position.set(c.pos.x, 0, c.pos.z);
      c.v.root.rotation.y = Math.atan2(-c.head.x, -c.head.z);
      for (const w of c.v.wheels) w.rotation.x -= (c.speed * dt) / c.v.wheelRadius;
    }
  }

  /** Push the player out of any vehicle. Returns the hit vehicle + push normal. */
  collide(p: { x: number; z: number }, r: number): { nx: number; nz: number; car: Car } | null {
    let res: { nx: number; nz: number; car: Car } | null = null;
    for (const c of this.cars) {
      if (Math.abs(p.x - c.pos.x) > 8 || Math.abs(p.z - c.pos.z) > 8) continue;
      const n = Math.max(1, Math.ceil(c.v.length / 2));
      const cr = c.v.width / 2;
      for (let i = 0; i < n; i++) {
        const off = -c.v.length / 2 + cr * 0.8 + (i * (c.v.length - cr * 1.6)) / Math.max(1, n - 1);
        const cx = c.pos.x + c.head.x * off;
        const cz = c.pos.z + c.head.z * off;
        const dx = p.x - cx;
        const dz = p.z - cz;
        const d = Math.hypot(dx, dz);
        if (d < cr + r && d > 1e-4) {
          const push = cr + r - d;
          p.x += (dx / d) * push;
          p.z += (dz / d) * push;
          res = { nx: dx / d, nz: dz / d, car: c };
        }
      }
    }
    return res;
  }

  dispose(): void {
    for (const c of this.cars) this.group.remove(c.v.root);
  }
}

export const allNodes = NODES;
