/**
 * 2D collision on the ground plane (x, z). Static obstacles are axis-aligned boxes stored in a grid.
 * Movers are circles.
 */
export interface Box {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export interface Hit {
  nx: number;
  nz: number;
  depth: number;
  box: Box;
}

export class CollisionWorld {
  private readonly cell = 16;
  private readonly grid = new Map<string, Box[]>();
  readonly boxes: Box[] = [];

  add(b: Box): Box {
    this.boxes.push(b);
    for (let cx = Math.floor(b.minX / this.cell); cx <= Math.floor(b.maxX / this.cell); cx++) {
      for (let cz = Math.floor(b.minZ / this.cell); cz <= Math.floor(b.maxZ / this.cell); cz++) {
        const k = `${cx},${cz}`;
        let list = this.grid.get(k);
        if (!list) this.grid.set(k, (list = []));
        list.push(b);
      }
    }
    return b;
  }

  /** Box from center + size (+ optional tag). */
  addRect(cx: number, cz: number, w: number, d: number, tag?: string): Box {
    return this.add({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, tag });
  }

  remove(b: Box): void {
    const i = this.boxes.indexOf(b);
    if (i >= 0) this.boxes.splice(i, 1);
    for (const list of this.grid.values()) {
      const j = list.indexOf(b);
      if (j >= 0) list.splice(j, 1);
    }
  }

  private near(x: number, z: number): Box[] {
    const cx = Math.floor(x / this.cell);
    const cz = Math.floor(z / this.cell);
    const out = new Set<Box>();
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const b of this.grid.get(`${cx + dx},${cz + dz}`) ?? []) out.add(b);
    return [...out];
  }

  /** Push a circle out of all boxes. Mutates pos; returns the deepest hit, if any. */
  resolve(pos: { x: number; z: number }, r: number): Hit | null {
    let worst: Hit | null = null;
    for (let iter = 0; iter < 3; iter++) {
      let any = false;
      for (const b of this.near(pos.x, pos.z)) {
        const qx = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const qz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        let dx = pos.x - qx;
        let dz = pos.z - qz;
        let d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        let depth: number;
        if (d2 < 1e-8) {
          // centre inside the box: push out along the smallest axis
          const pens = [pos.x - b.minX, b.maxX - pos.x, pos.z - b.minZ, b.maxZ - pos.z];
          const m = Math.min(...pens);
          const i = pens.indexOf(m);
          dx = i === 0 ? -1 : i === 1 ? 1 : 0;
          dz = i === 2 ? -1 : i === 3 ? 1 : 0;
          depth = m + r;
          d2 = 1;
        } else {
          const d = Math.sqrt(d2);
          dx /= d;
          dz /= d;
          depth = r - d;
        }
        pos.x += dx * depth;
        pos.z += dz * depth;
        any = true;
        if (!worst || depth > worst.depth) worst = { nx: dx, nz: dz, depth, box: b };
      }
      if (!any) break;
    }
    return worst;
  }
}
