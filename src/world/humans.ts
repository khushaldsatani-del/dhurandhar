import * as THREE from 'three';
import { mat, box, cyl, sphere } from '@/world/materials';

export interface HumanStyle {
  shirt: number;
  pants?: number;
  skin?: number;
  hair?: number;
  shoes?: number;
  /** Saree (women): skirt + pallu instead of trousers. */
  saree?: number;
  sareeBorder?: number;
  bun?: boolean;
  quiff?: boolean;
  bald?: boolean;
  mustache?: boolean;
  beard?: boolean;
  glasses?: boolean;
  cap?: number;
  helmet?: number;
  chain?: boolean;
  gamchha?: boolean;
  bindi?: boolean;
  height?: number;
  belly?: number;
}

const SKIN = 0xb77b52;

/**
 * Low-poly jointed human, ~1.7 m tall, facing -Z. Feet at y=0.
 * Animate with walk(speed, dt); poses: sit(), stand().
 */
export class Human {
  readonly root = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly hipL = new THREE.Group();
  private readonly hipR = new THREE.Group();
  private readonly kneeL = new THREE.Group();
  private readonly kneeR = new THREE.Group();
  private readonly shL = new THREE.Group();
  private readonly shR = new THREE.Group();
  private readonly elL = new THREE.Group();
  private readonly elR = new THREE.Group();
  readonly head = new THREE.Group();
  private phase = Math.random() * 6;
  private sitting = false;
  readonly style: HumanStyle;

  constructor(style: HumanStyle) {
    this.style = style;
    const s = style.height ?? 1;
    const skin = mat(style.skin ?? SKIN, { r: 0.7 });
    const shirt = mat(style.shirt);
    const pants = mat(style.pants ?? 0x2b2f3a);
    const shoes = mat(style.shoes ?? 0x1a1410, { r: 0.5 });
    const hair = mat(style.hair ?? 0x161210, { r: 0.6 });

    this.root.add(this.body);
    this.body.scale.setScalar(s);

    // Legs (hip → knee → foot)
    for (const [hip, knee, x] of [
      [this.hipL, this.kneeL, -0.1],
      [this.hipR, this.kneeR, 0.1],
    ] as const) {
      hip.position.set(x, 0.92, 0);
      this.body.add(hip);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.34, 4, 8), style.saree ? skin : pants);
      thigh.position.y = -0.21;
      thigh.castShadow = true;
      hip.add(thigh);
      knee.position.y = -0.44;
      hip.add(knee);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 4, 8), style.saree ? skin : pants);
      shin.position.y = -0.2;
      shin.castShadow = true;
      knee.add(shin);
      const foot = box(0.11, 0.08, 0.24, shoes, 0, -0.44, -0.05);
      knee.add(foot);
    }

    // Torso
    const belly = style.belly ?? 1;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.36, 4, 10), shirt);
    torso.scale.set(1.12 * belly, 1, 0.72 * belly);
    torso.position.y = 1.24;
    torso.castShadow = true;
    this.body.add(torso);
    const hips = box(0.34, 0.16, 0.22, style.saree ? mat(style.saree) : pants, 0, 0.98, 0);
    this.body.add(hips);

    if (style.saree !== undefined) {
      const skirt = cyl(0.17, 0.3, 0.95, mat(style.saree), 14, 0, 0.5, 0);
      this.body.add(skirt);
      const border = cyl(0.302, 0.302, 0.08, mat(style.sareeBorder ?? 0xf2c230, { r: 0.4, m: 0.3 }), 14, 0, 0.06, 0);
      this.body.add(border);
      const pallu = box(0.2, 0.7, 0.03, mat(style.saree), -0.08, 1.2, -0.13);
      pallu.rotation.z = 0.5;
      this.body.add(pallu);
      // hide trouser legs under the skirt (legs still animate slightly for walking)
      this.hipL.visible = this.hipR.visible = false;
    }
    if (style.chain) {
      const chain = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 20), mat(0xf2c230, { r: 0.25, m: 0.9 }));
      chain.position.set(0, 1.4, -0.08);
      chain.rotation.x = 1.2;
      this.body.add(chain);
    }
    if (style.gamchha) {
      const g = box(0.12, 0.5, 0.05, mat(0xc03030), 0.17, 1.3, -0.04);
      g.rotation.z = -0.2;
      this.body.add(g);
    }

    // Arms (shoulder → elbow)
    for (const [sh, el, x] of [
      [this.shL, this.elL, -0.25],
      [this.shR, this.elR, 0.25],
    ] as const) {
      sh.position.set(x, 1.46, 0);
      this.body.add(sh);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.24, 4, 8), shirt);
      upper.position.y = -0.15;
      upper.castShadow = true;
      sh.add(upper);
      el.position.y = -0.32;
      sh.add(el);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), skin);
      fore.position.y = -0.14;
      fore.castShadow = true;
      el.add(fore);
      el.add(sphere(0.055, skin, 0, -0.3, 0, 8));
    }

    // Head
    this.head.position.y = 1.62;
    this.body.add(this.head);
    this.head.add(cyl(0.05, 0.06, 0.12, skin, 8, 0, -0.1, 0));
    const skull = sphere(0.125, skin, 0, 0.04, 0, 16);
    skull.scale.set(0.92, 1.08, 1);
    this.head.add(skull);
    const eyeM = mat(0x111111, { r: 0.3 });
    this.head.add(sphere(0.016, eyeM, -0.045, 0.06, -0.112, 6));
    this.head.add(sphere(0.016, eyeM, 0.045, 0.06, -0.112, 6));
    this.head.add(box(0.022, 0.05, 0.03, skin, 0, 0.02, -0.125, false));
    this.head.add(sphere(0.03, skin, -0.122, 0.04, 0, 6));
    this.head.add(sphere(0.03, skin, 0.122, 0.04, 0, 6));
    if (!style.bald) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.134, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
      h.position.y = 0.06;
      h.rotation.x = 0.25;
      h.castShadow = true;
      this.head.add(h);
    } else {
      this.head.add(box(0.05, 0.08, 0.2, hair, -0.12, 0.04, 0.02, false));
      this.head.add(box(0.05, 0.08, 0.2, hair, 0.12, 0.04, 0.02, false));
    }
    if (style.quiff) {
      const q = sphere(0.1, hair, 0, 0.2, -0.04, 10);
      q.scale.set(1.1, 1.2, 1.4);
      this.head.add(q);
    }
    if (style.bun) this.head.add(sphere(0.07, hair, 0, 0.12, 0.13, 10));
    if (style.mustache) this.head.add(box(0.11, 0.022, 0.03, hair, 0, -0.025, -0.118, false));
    if (style.beard) {
      const b = sphere(0.11, hair, 0, -0.05, -0.04, 10);
      b.scale.set(1, 0.8, 0.9);
      this.head.add(b);
    }
    if (style.glasses) {
      const gm = mat(0x222222, { r: 0.3, m: 0.5 });
      this.head.add(box(0.06, 0.035, 0.01, gm, -0.045, 0.06, -0.128, false));
      this.head.add(box(0.06, 0.035, 0.01, gm, 0.045, 0.06, -0.128, false));
    }
    if (style.bindi) this.head.add(sphere(0.012, mat(0xd0102a), 0, 0.11, -0.122, 6));
    if (style.cap !== undefined) {
      const c = cyl(0.13, 0.135, 0.07, mat(style.cap), 14, 0, 0.14, 0);
      this.head.add(c);
      this.head.add(box(0.14, 0.015, 0.12, mat(style.cap), 0, 0.11, -0.15, false));
    }
    if (style.helmet !== undefined) {
      const hm = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(style.helmet, { r: 0.3 }));
      hm.position.y = 0.04;
      hm.castShadow = true;
      this.head.add(hm);
      this.head.add(box(0.22, 0.07, 0.02, mat(0x223344, { r: 0.1, m: 0.4 }), 0, 0.04, -0.155, false));
    }
  }

  /** Walk cycle; speed in m/s (0 = idle breathing). */
  walk(speed: number, dt: number): void {
    if (this.sitting) return;
    const amt = Math.min(1, speed / 1.6);
    this.phase += dt * (4 + speed * 3.2);
    const sw = Math.sin(this.phase) * 0.55 * amt;
    this.hipL.rotation.x = sw;
    this.hipR.rotation.x = -sw;
    this.kneeL.rotation.x = -Math.max(0, -Math.sin(this.phase + 0.6)) * 0.8 * amt;
    this.kneeR.rotation.x = -Math.max(0, Math.sin(this.phase + 0.6)) * 0.8 * amt;
    this.shL.rotation.x = -sw * 0.8;
    this.shR.rotation.x = sw * 0.8;
    this.elL.rotation.x = 0.25 * amt + 0.05;
    this.elR.rotation.x = 0.25 * amt + 0.05;
    this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.04 * amt + Math.sin(this.phase * 0.25) * 0.004;
  }

  /** Seated pose (on a chair / bike). */
  sit(armsForward = 0.9): void {
    this.sitting = true;
    this.hipL.rotation.x = this.hipR.rotation.x = 1.5;
    this.kneeL.rotation.x = this.kneeR.rotation.x = -1.45;
    this.shL.rotation.x = this.shR.rotation.x = armsForward;
    this.elL.rotation.x = this.elR.rotation.x = 0.4;
    this.body.position.y = -0.45;
  }

  stand(): void {
    this.sitting = false;
    this.body.position.y = 0;
    for (const j of [this.hipL, this.hipR, this.kneeL, this.kneeR, this.shL, this.shR, this.elL, this.elR]) j.rotation.set(0, 0, 0);
  }

  /** Point one arm forward (talking on the phone, gesturing). */
  gesture(arm: 'L' | 'R', up = 1.2): void {
    const sh = arm === 'L' ? this.shL : this.shR;
    const el = arm === 'L' ? this.elL : this.elR;
    sh.rotation.x = up;
    el.rotation.x = 0.9;
  }

  /** Simple typing animation for seated office workers. */
  type(dt: number): void {
    this.phase += dt * 14;
    this.elL.rotation.x = 0.5 + Math.sin(this.phase) * 0.08;
    this.elR.rotation.x = 0.5 + Math.cos(this.phase * 1.3) * 0.08;
  }
}

/** Cast of the game. */
export const STYLES = {
  arjunCasual: { shirt: 0x6b7280, pants: 0x2b3550, hair: 0x14100c, skin: 0xb77b52 } satisfies HumanStyle,
  arjun: { shirt: 0x8fb3d9, pants: 0x24262c, hair: 0x14100c, skin: 0xb77b52 } satisfies HumanStyle,
  arjunRider: { shirt: 0x8fb3d9, pants: 0x24262c, skin: 0xb77b52, helmet: 0x1a1a1a } satisfies HumanStyle,
  hamza: { shirt: 0xe8892e, pants: 0x3a3f52, hair: 0x2b1d14, skin: 0xa96c45, quiff: true, mustache: true, chain: true } satisfies HumanStyle,
  anita: { shirt: 0xd94d7a, saree: 0xd94d7a, sareeBorder: 0xf2c230, hair: 0x2a1f1a, skin: 0xc08458, bun: true, glasses: true, bindi: true, height: 0.94 } satisfies HumanStyle,
  stranger: { shirt: 0x6e7176, pants: 0x3a3a3a, cap: 0x3a3d42, skin: 0xa87a56, glasses: true } satisfies HumanStyle,
  chaiwala: { shirt: 0xe9e2cf, pants: 0x8a7a5a, skin: 0x8a5434, bald: true, mustache: true, gamchha: true, belly: 1.15 } satisfies HumanStyle,
  colleague1: { shirt: 0x3a5fa8, pants: 0x2a2a2a, skin: 0xb07a50, glasses: true } satisfies HumanStyle,
  colleague2: { shirt: 0xe0e0e0, pants: 0x3a3a3a, skin: 0x9a6440, mustache: true, belly: 1.2 } satisfies HumanStyle,
  colleague3: { shirt: 0x8c4f9e, saree: 0x8c4f9e, sareeBorder: 0xd0d0d0, skin: 0xc08458, bun: true, bindi: true } satisfies HumanStyle,
};

const PED_SHIRTS = [0x3f8f6b, 0x8c4f9e, 0xc9b23a, 0x3a5fa8, 0xa84a3a, 0xe0e0e0, 0x2a2a2a, 0xd07a30, 0x6a8a9a];
const SKINS = [0xb77b52, 0x8a5434, 0xc08458, 0x9a6440, 0xa86c44];

/** Random Delhi pedestrian. */
export function randomPedStyle(r: () => number): HumanStyle {
  const pick = <T,>(a: T[]): T => a[Math.floor(r() * a.length)];
  if (r() < 0.35) return { shirt: pick(PED_SHIRTS), saree: pick(PED_SHIRTS), sareeBorder: pick(PED_SHIRTS), skin: pick(SKINS), bun: r() < 0.6, bindi: r() < 0.5, height: 0.94 };
  return {
    shirt: pick(PED_SHIRTS),
    pants: pick([0x2b2f3a, 0x3a3a3a, 0x5a5048, 0x1f2f4a, 0xe9e2cf]),
    skin: pick(SKINS),
    mustache: r() < 0.4,
    beard: r() < 0.15,
    cap: r() < 0.15 ? pick([0xffffff, 0x2a4a8a, 0xc03030]) : undefined,
    bald: r() < 0.1,
    belly: r() < 0.25 ? 1.2 : 1,
  };
}
