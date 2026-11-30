import * as THREE from 'three';

const cache = new Map<string, THREE.MeshStandardMaterial>();

/** Shared standard material by colour (+ optional roughness/metalness/emissive). */
export function mat(color: number | string, opts: { r?: number; m?: number; e?: number | string; ei?: number; t?: THREE.Texture; transparent?: number } = {}): THREE.MeshStandardMaterial {
  const key = `${color}|${opts.r ?? 0.8}|${opts.m ?? 0}|${opts.e ?? ''}|${opts.ei ?? 0}|${opts.t?.uuid ?? ''}|${opts.transparent ?? ''}`;
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: opts.r ?? 0.8, metalness: opts.m ?? 0, map: opts.t ?? null });
    if (opts.e !== undefined) {
      m.emissive = new THREE.Color(opts.e);
      m.emissiveIntensity = opts.ei ?? 1;
    }
    if (opts.transparent !== undefined) {
      m.transparent = true;
      m.opacity = opts.transparent;
    }
    cache.set(key, m);
  }
  return m;
}

/** Box mesh helper with shadows. */
export function box(w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0, cast = true): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

export function cyl(rt: number, rb: number, h: number, material: THREE.Material, seg = 12, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function sphere(r: number, material: THREE.Material, x = 0, y = 0, z = 0, seg = 14): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg - 4)), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

/** Dispose cached materials when switching scenes is NOT needed: they are shared and small. */
export function clearMaterialCache(): void {
  cache.clear();
}
