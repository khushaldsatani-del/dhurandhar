import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat } from '@/world/materials';
import { Tex } from '@/world/textures';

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
  /** Short stubble shadow on the jaw. */
  stubble?: boolean;
  glasses?: boolean;
  cap?: number;
  helmet?: number;
  chain?: boolean;
  gamchha?: boolean;
  bindi?: boolean;
  height?: number;
  belly?: number;
  /** Long sleeves (default short for men's casual shirts, long for formal). */
  longSleeves?: boolean;
  /** Wrist watch on the left arm. */
  watch?: boolean;
  /** Jacket / hoodie colour worn over the shirt. */
  jacket?: number;
  /** Shoulder bag strap colour. */
  bag?: number;
  /** Slimmer frame for women's builds. */
  female?: boolean;
}

const SKIN = 0xb77b52;
const V = (x: number, y: number) => new THREE.Vector2(x, y);

/** Smooth lathe from (radius, y) control points. */
function lathe(pts: [number, number][], seg = 14): THREE.BufferGeometry {
  const curve = new THREE.SplineCurve(pts.map(([r, y]) => V(r, y)));
  return new THREE.LatheGeometry(curve.getPoints(pts.length * 4), seg);
}

/**
 * Collects the pieces of one body segment and merges them per material, so a whole
 * person is ~20 draw calls instead of ~80 loose meshes.
 */
class Parts {
  private readonly bins = new Map<THREE.Object3D, Map<THREE.Material, THREE.BufferGeometry[]>>();
  add(
    parent: THREE.Object3D,
    g: THREE.BufferGeometry,
    m: THREE.Material,
    p: [number, number, number] = [0, 0, 0],
    s: [number, number, number] = [1, 1, 1],
    r: [number, number, number] = [0, 0, 0],
  ): void {
    const mtx = new THREE.Matrix4().compose(
      new THREE.Vector3(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      new THREE.Vector3(...s),
    );
    const geo = (g.index ? g : g).clone().applyMatrix4(mtx);
    if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    let bin = this.bins.get(parent);
    if (!bin) this.bins.set(parent, (bin = new Map()));
    const list = bin.get(m) ?? [];
    list.push(geo);
    bin.set(m, list);
  }
  build(shadows: boolean): void {
    for (const [parent, bin] of this.bins) {
      for (const [m, geos] of bin) {
        const merged = mergeGeometries(geos, false);
        if (!merged) continue;
        const mesh = new THREE.Mesh(merged, m);
        mesh.castShadow = shadows;
        mesh.receiveShadow = true;
        parent.add(mesh);
        geos.forEach((g) => g.dispose());
      }
    }
  }
}

const G = {
  sphere: (seg = 16) => new THREE.SphereGeometry(1, seg, Math.max(8, Math.floor(seg * 0.7))),
  box: () => new THREE.BoxGeometry(1, 1, 1),
  cyl: (seg = 12) => new THREE.CylinderGeometry(1, 1, 1, seg),
  cap: (len: number, seg = 10) => new THREE.CapsuleGeometry(1, len, 4, seg),
};

/** Fabric texture so shirts and trousers read as cloth instead of plastic. */
function cloth(color: number, rough = 0.9): THREE.MeshStandardMaterial {
  return mat(color, { r: rough, t: Tex.fabric() });
}

/**
 * Jointed human, ~1.72 m tall, facing -Z, feet at y=0.
 * Shaped torso and limbs, face with eyes, brows, nose, lips and ears, hands,
 * shoes, clothing details, blinking, breathing and a weighted walk cycle.
 * API: walk(speed, dt), sit(), stand(), gesture(), type(), lookAt().
 */
export class Human {
  readonly root = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly pelvis = new THREE.Group();
  private readonly spine = new THREE.Group();
  private readonly chest = new THREE.Group();
  private readonly hipL = new THREE.Group();
  private readonly hipR = new THREE.Group();
  private readonly kneeL = new THREE.Group();
  private readonly kneeR = new THREE.Group();
  private readonly ankleL = new THREE.Group();
  private readonly ankleR = new THREE.Group();
  private readonly shL = new THREE.Group();
  private readonly shR = new THREE.Group();
  private readonly elL = new THREE.Group();
  private readonly elR = new THREE.Group();
  readonly head = new THREE.Group();
  private readonly eyes = new THREE.Group();
  private phase = Math.random() * 6;
  private blinkT = 1 + Math.random() * 3;
  private idleT = Math.random() * 10;
  private headYaw = 0;
  private headTarget = 0;
  private sitting = false;
  private gesturing = { L: false, R: false };
  readonly style: HumanStyle;

  constructor(style: HumanStyle, shadows = true) {
    this.style = style;
    const s = style.height ?? 1;
    const fem = style.female ?? style.saree !== undefined;
    const skinC = style.skin ?? SKIN;
    const skin = mat(skinC, { r: 0.55 });
    const skinDark = mat(new THREE.Color(skinC).multiplyScalar(0.72).getHex(), { r: 0.6 });
    const lip = mat(new THREE.Color(skinC).lerp(new THREE.Color(0x7a2a2a), 0.35).multiplyScalar(0.8).getHex(), { r: 0.45 });
    const shirt = cloth(style.shirt);
    const shirtDark = cloth(new THREE.Color(style.shirt).multiplyScalar(0.8).getHex());
    const pants = cloth(style.pants ?? 0x2b2f3a);
    const shoe = mat(style.shoes ?? 0x1a1410, { r: 0.35 });
    const sole = mat(0x2a2522, { r: 0.9 });
    const hair = mat(style.hair ?? 0x161210, { r: 0.55 });
    const white = mat(0xf2ede6, { r: 0.25 });
    const iris = mat(0x2a1a10, { r: 0.15 });
    const jacket = style.jacket !== undefined ? cloth(style.jacket) : null;
    const top = jacket ?? shirt;
    const P = new Parts();
    const belly = style.belly ?? 1;
    const w = fem ? 0.9 : 1;

    // Hierarchy
    this.root.add(this.body);
    this.body.scale.setScalar(s);
    this.pelvis.position.y = 0.95;
    this.body.add(this.pelvis);
    this.spine.position.y = 0.05;
    this.pelvis.add(this.spine);
    this.chest.position.y = 0.22;
    this.spine.add(this.chest);

    // Pelvis + belt
    const legMat = style.saree !== undefined ? mat(style.saree) : pants;
    P.add(this.pelvis, lathe([[0.13, -0.1], [0.165, -0.04], [0.16, 0.04], [0.145, 0.08]]), legMat, [0, 0, 0], [w * belly, 1, 0.68 * belly]);
    if (style.saree === undefined) {
      P.add(this.pelvis, G.cyl(16), mat(0x2a1d14, { r: 0.4 }), [0, 0.06, 0], [0.148 * belly, 0.035, 0.1 * belly]);
      P.add(this.pelvis, G.box(), mat(0xb8a070, { r: 0.3, m: 0.7 }), [0, 0.06, -0.1 * belly], [0.04, 0.028, 0.01]);
    }

    // Lower torso (abdomen) on the spine, chest above
    P.add(this.spine, lathe([[0.15, 0], [0.155 * belly, 0.08], [0.15 * belly, 0.16], [0.155, 0.24]]), top, [0, 0, 0], [w * 1.02, 1, 0.66 * belly]);
    const chestPts: [number, number][] = fem
      ? [[0.15, 0], [0.165, 0.08], [0.16, 0.16], [0.17, 0.22], [0.13, 0.27], [0.06, 0.3]]
      : [[0.155, 0], [0.175, 0.08], [0.185, 0.16], [0.19, 0.22], [0.14, 0.28], [0.06, 0.31]];
    P.add(this.chest, lathe(chestPts), top, [0, 0, 0], [w * 1.08, 1, 0.64]);
    if (fem) P.add(this.chest, G.sphere(12), top, [0, 0.12, -0.075], [0.13, 0.07, 0.06]);
    // Shoulders (deltoid caps)
    for (const x of [-1, 1]) P.add(this.chest, G.sphere(12), top, [x * 0.2 * w, 0.22, 0], [0.075, 0.065, 0.075]);
    // Collar + placket + pocket
    if (!jacket) {
      P.add(this.chest, new THREE.TorusGeometry(1, 0.22, 6, 18), shirtDark, [0, 0.29, 0], [0.065, 0.065, 0.055], [Math.PI / 2, 0, 0]);
      for (const x of [-1, 1]) P.add(this.chest, G.box(), shirtDark, [x * 0.035, 0.27, -0.07], [0.06, 0.035, 0.012], [0.3, 0, x * 0.5]);
      if (!fem) {
        P.add(this.chest, G.box(), shirtDark, [0, 0.0 + 0.11, -0.118], [0.022, 0.32, 0.006]);
        P.add(this.chest, G.box(), shirtDark, [0.08, 0.13, -0.115], [0.06, 0.065, 0.006]);
        for (let i = 0; i < 4; i++) P.add(this.chest, G.sphere(6), white, [0, 0.22 - i * 0.07, -0.122], [0.006, 0.006, 0.004]);
      }
    } else {
      // jacket with open front showing the shirt
      P.add(this.chest, G.box(), shirt, [0, 0.12, -0.112], [0.07, 0.3, 0.01]);
      for (const x of [-1, 1]) P.add(this.chest, G.box(), jacket, [x * 0.06, 0.2, -0.11], [0.04, 0.16, 0.02], [0, 0, x * -0.25]);
      P.add(this.chest, new THREE.TorusGeometry(1, 0.3, 6, 18), jacket, [0, 0.29, 0.01], [0.075, 0.075, 0.06], [Math.PI / 2, 0, 0]);
    }
    if (style.chain) P.add(this.chest, new THREE.TorusGeometry(1, 0.08, 6, 24), mat(0xf2c230, { r: 0.2, m: 0.95 }), [0, 0.25, -0.06], [0.07, 0.085, 0.07], [1.25, 0, 0]);
    if (style.gamchha) {
      P.add(this.chest, G.box(), cloth(0xc03030), [0.12, 0.12, -0.06], [0.09, 0.42, 0.03], [0.05, 0, -0.25]);
      P.add(this.chest, G.box(), cloth(0xc03030), [0.12, 0.2, 0.08], [0.09, 0.3, 0.03], [-0.05, 0, -0.25]);
    }
    if (style.bag !== undefined) {
      P.add(this.chest, G.box(), mat(style.bag, { r: 0.6 }), [0, 0.1, -0.115], [0.035, 0.5, 0.008], [0, 0, 0.75]);
      P.add(this.chest, G.box(), mat(style.bag, { r: 0.6 }), [0, 0.1, 0.105], [0.035, 0.5, 0.008], [0, 0, 0.75]);
    }

    // Saree
    if (style.saree !== undefined) {
      const sareeM = cloth(style.saree, 0.7);
      P.add(this.pelvis, lathe([[0.27, -0.92], [0.24, -0.55], [0.2, -0.2], [0.16, 0.06]], 18), sareeM, [0, 0, 0], [1, 1, 0.82]);
      P.add(this.pelvis, G.cyl(18), mat(style.sareeBorder ?? 0xf2c230, { r: 0.35, m: 0.35 }), [0, -0.89, 0], [0.272, 0.06, 0.225]);
      // pleats
      // pallu over the left shoulder
      P.add(this.chest, G.box(), sareeM, [-0.05, 0.1, -0.12], [0.16, 0.42, 0.015], [0, 0, 0.55]);
      P.add(this.chest, G.box(), sareeM, [-0.14, 0.02, 0.12], [0.18, 0.62, 0.015], [0, 0, 0.12]);
      P.add(this.chest, G.box(), mat(style.sareeBorder ?? 0xf2c230, { r: 0.35, m: 0.35 }), [-0.17, -0.3, 0.125], [0.18, 0.04, 0.016], [0, 0, 0.12]);
    }

    // Legs: hip → knee → ankle
    for (const [hip, knee, ankle, x] of [
      [this.hipL, this.kneeL, this.ankleL, -0.095],
      [this.hipR, this.kneeR, this.ankleR, 0.095],
    ] as const) {
      hip.position.set(x * w, -0.03, 0);
      this.pelvis.add(hip);
      const legC = style.saree !== undefined ? skin : pants;
      P.add(hip, lathe([[0.062, -0.44], [0.07, -0.32], [0.082, -0.16], [0.088, -0.04], [0.08, 0.02]]), legC);
      knee.position.y = -0.44;
      hip.add(knee);
      P.add(knee, G.sphere(10), legC, [0, 0, 0], [0.064, 0.064, 0.064]);
      P.add(knee, lathe([[0.045, -0.42], [0.05, -0.33], [0.064, -0.16], [0.062, -0.04], [0.06, 0]]), legC);
      if (style.saree === undefined) P.add(knee, lathe([[0.062, -0.42], [0.066, -0.39]]), pants); // cuff
      ankle.position.y = -0.43;
      knee.add(ankle);
      // shoe: rounded toe, heel, sole
      P.add(ankle, G.cap(0.12, 10), shoe, [0, -0.045, -0.06], [0.05, 0.085, 0.042], [Math.PI / 2, 0, 0]);
      P.add(ankle, G.box(), shoe, [0, -0.025, 0.0], [0.09, 0.07, 0.11]);
      P.add(ankle, G.box(), sole, [0, -0.085, -0.045], [0.105, 0.022, 0.27]);
      if (style.shoes === undefined || style.shoes === 0xf0f0f0) P.add(ankle, G.box(), white, [0, -0.07, -0.045], [0.107, 0.012, 0.272]);
    }

    // Arms: shoulder → elbow → hand
    const sleeveLong = style.longSleeves ?? !!jacket;
    for (const [sh, el, side] of [
      [this.shL, this.elL, -1],
      [this.shR, this.elR, 1],
    ] as const) {
      sh.position.set(side * 0.215 * w, 0.2, 0);
      sh.rotation.z = side * 0.06;
      this.chest.add(sh);
      // upper arm: sleeve
      P.add(sh, lathe([[0.046, -0.29], [0.052, -0.2], [0.058, -0.06], [0.06, 0.02]]), top);
      if (!sleeveLong) {
        P.add(sh, lathe([[0.06, -0.17], [0.062, -0.12]]), top); // sleeve hem
        P.add(sh, lathe([[0.042, -0.3], [0.047, -0.17]]), skin);
      }
      el.position.y = -0.29;
      sh.add(el);
      const fore = sleeveLong ? top : skin;
      P.add(el, G.sphere(8), fore, [0, 0, 0], [0.045, 0.045, 0.045]);
      P.add(el, lathe([[0.032, -0.25], [0.036, -0.18], [0.043, -0.06], [0.044, 0]]), fore);
      if (sleeveLong) P.add(el, lathe([[0.04, -0.25], [0.042, -0.21]]), shirtDark);
      // hand: palm, fingers, thumb
      P.add(el, G.box(), skin, [0, -0.3, 0], [0.028, 0.08, 0.07]);
      P.add(el, G.sphere(10), skin, [0, -0.36, -0.002], [0.016, 0.05, 0.034]);
      P.add(el, G.sphere(8), skin, [side * -0.004, -0.305, -0.042], [0.012, 0.032, 0.012], [0.5, 0, 0]);
      if (style.watch && side === -1) P.add(el, G.cyl(12), mat(0x1a1a1a, { r: 0.3, m: 0.6 }), [0, -0.235, 0], [0.038, 0.018, 0.038]);
    }

    // Neck + head
    P.add(this.chest, lathe([[0.048, 0.26], [0.05, 0.34], [0.046, 0.4]]), skin);
    this.head.position.y = 0.385;
    this.chest.add(this.head);
    const H = this.head;
    // cranium + face + jaw
    P.add(H, G.sphere(20), skin, [0, 0.1, 0.005], [0.098, 0.118, 0.112]);
    P.add(H, G.sphere(16), skin, [0, 0.035, -0.03], [0.083, 0.088, 0.085]);
    P.add(H, G.sphere(14), skin, [0, 0.0, -0.04], fem ? [0.066, 0.062, 0.066] : [0.074, 0.066, 0.07]);
    // cheekbones
    for (const x of [-1, 1]) P.add(H, G.sphere(10), skin, [x * 0.05, 0.068, -0.062], [0.026, 0.02, 0.02]);
    // brow ridge
    P.add(H, G.sphere(12), skin, [0, 0.122, -0.088], [0.074, 0.02, 0.025]);
    // nose: bridge + tip + nostrils
    P.add(H, new THREE.CylinderGeometry(0.006, 0.012, 0.05, 8), skin, [0, 0.083, -0.106], [1, 1, 1.4], [-0.3, 0, 0]);
    P.add(H, G.sphere(10), skin, [0, 0.059, -0.114], [0.013, 0.012, 0.013]);
    for (const x of [-1, 1]) P.add(H, G.sphere(8), skin, [x * 0.011, 0.056, -0.108], [0.008, 0.007, 0.008]);
    // lips
    P.add(H, G.cap(0.6, 8), lip, [0, 0.022, -0.103], [0.012, 0.022, 0.008], [0, 0, Math.PI / 2]);
    P.add(H, G.cap(0.5, 8), lip, [0, 0.008, -0.1], [0.011, 0.02, 0.008], [0, 0, Math.PI / 2]);
    // ears
    for (const x of [-1, 1]) {
      P.add(H, G.sphere(10), skin, [x * 0.1, 0.085, 0.005], [0.014, 0.034, 0.024]);
      P.add(H, G.sphere(8), skinDark, [x * 0.104, 0.085, 0.003], [0.006, 0.02, 0.014]);
    }
    // eyes (separate group so we can blink)
    this.eyes.position.set(0, 0.098, -0.088);
    H.add(this.eyes);
    for (const x of [-1, 1]) {
      P.add(this.eyes, G.sphere(10), white, [x * 0.033, 0, 0], [0.018, 0.012, 0.011]);
      P.add(this.eyes, G.sphere(8), iris, [x * 0.033, 0, -0.009], [0.0085, 0.0085, 0.004]);
      P.add(H, G.sphere(8), skinDark, [x * 0.033, 0.106, -0.095], [0.019, 0.006, 0.01]); // upper lid crease
      // brows
      P.add(H, G.cap(0.8, 6), hair, [x * 0.034, 0.122, -0.105], [0.005, 0.02, 0.005], [0, 0, Math.PI / 2 + x * 0.12]);
    }

    // Hair
    if (!style.bald) {
      const capG = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
      P.add(H, capG, hair, [0, 0.118, 0.012], [0.104, 0.116, 0.118], [0.32, 0, 0]);
      // back + sides so the hairline isn't a straight cut
      P.add(H, G.sphere(14), hair, [0, 0.095, 0.04], [0.1, 0.1, 0.085]);
      for (const x of [-1, 1]) P.add(H, G.box(), hair, [x * 0.093, 0.118, 0.0], [0.012, 0.05, 0.07]);
      if (fem || style.bun) {
        P.add(H, G.sphere(14), hair, [0, 0.07, 0.07], [0.105, 0.12, 0.07]);
        if (style.bun) P.add(H, G.sphere(12), hair, [0, 0.08, 0.13], [0.055, 0.055, 0.05]);
        else P.add(H, G.cap(0.2, 10), hair, [0, -0.02, 0.085], [0.07, 0.07, 0.035]);
        P.add(H, G.box(), skinDark, [0, 0.205, -0.03], [0.004, 0.002, 0.08]); // parting
      } else {
        // fringe
        P.add(H, G.sphere(12), hair, [0.012, 0.198, -0.062], [0.082, 0.03, 0.05], [0.35, 0, 0.12]);
      }
    } else {
      for (const x of [-1, 1]) P.add(H, G.sphere(10), hair, [x * 0.09, 0.09, 0.03], [0.02, 0.035, 0.07]);
      P.add(H, G.sphere(12), hair, [0, 0.08, 0.09], [0.07, 0.04, 0.03]);
    }
    if (style.quiff) P.add(H, G.sphere(14), hair, [0, 0.2, -0.05], [0.085, 0.05, 0.08], [0.3, 0, 0]);
    if (style.mustache) P.add(H, G.cap(0.8, 8), hair, [0, 0.036, -0.112], [0.01, 0.028, 0.009], [0, 0, Math.PI / 2]);
    if (style.beard) {
      P.add(H, G.sphere(14), hair, [0, -0.01, -0.05], [0.075, 0.066, 0.068]);
      for (const x of [-1, 1]) P.add(H, G.box(), hair, [x * 0.075, 0.04, -0.03], [0.012, 0.08, 0.06]);
    } else if (style.stubble) {
      P.add(H, G.sphere(14), mat(new THREE.Color(skinC).multiplyScalar(0.82).getHex(), { r: 0.85 }), [0, -0.012, -0.047], [0.0715, 0.0605, 0.0655]);
    }
    if (style.glasses) {
      const gm = mat(0x202020, { r: 0.3, m: 0.6 });
      const lens = mat(0x9fb4c4, { r: 0.05, m: 0.2, transparent: 0.35 });
      for (const x of [-1, 1]) {
        P.add(H, new THREE.TorusGeometry(1, 0.12, 6, 16), gm, [x * 0.034, 0.098, -0.112], [0.022, 0.017, 0.02]);
        P.add(H, G.cyl(14), lens, [x * 0.034, 0.098, -0.112], [0.021, 0.003, 0.016], [Math.PI / 2, 0, 0]);
        P.add(H, G.box(), gm, [x * 0.08, 0.1, -0.06], [0.004, 0.004, 0.11]);
      }
      P.add(H, G.box(), gm, [0, 0.1, -0.114], [0.024, 0.004, 0.004]);
    }
    if (style.bindi) P.add(H, G.sphere(6), mat(0xd0102a, { r: 0.3 }), [0, 0.125, -0.112], [0.007, 0.007, 0.003]);
    if (style.cap !== undefined) {
      const cm = cloth(style.cap);
      P.add(H, new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), cm, [0, 0.14, 0.005], [0.112, 0.085, 0.124]);
      P.add(H, G.cyl(18), cm, [0, 0.168, -0.135], [0.075, 0.008, 0.055]);
    }
    if (style.helmet !== undefined) {
      const hm = mat(style.helmet, { r: 0.2, m: 0.1 });
      P.add(H, new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), hm, [0, 0.1, 0.01], [0.15, 0.16, 0.165]);
      P.add(H, G.cyl(20), hm, [0, 0.06, 0.03], [0.15, 0.05, 0.16]);
      P.add(H, new THREE.SphereGeometry(1, 16, 8, -Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.32, Math.PI * 0.3), mat(0x1c2a38, { r: 0.05, m: 0.5 }), [0, 0.09, 0.01], [0.155, 0.16, 0.168], [0, Math.PI, 0]);
    }
    if (style.watch) {
      /* added on the forearm above */
    }

    P.build(shadows);
    this.stand();
  }

  /** Walk cycle; speed in m/s (0 = idle breathing and looking around). */
  walk(speed: number, dt: number): void {
    this.blink(dt);
    if (this.sitting) {
      this.breathe(dt);
      return;
    }
    const amt = Math.min(1, speed / 1.6);
    const run = Math.max(0, Math.min(1, (speed - 2.6) / 1.8));
    this.phase += dt * (3.6 + speed * 2.6);
    const ph = this.phase;
    const sw = Math.sin(ph) * (0.5 + run * 0.25) * amt;
    this.hipL.rotation.x = sw;
    this.hipR.rotation.x = -sw;
    // knees bend through the swing phase, slight bend at heel strike
    const kl = Math.max(0, Math.sin(ph + 1.4));
    const kr = Math.max(0, Math.sin(ph + 1.4 + Math.PI));
    this.kneeL.rotation.x = -(0.08 + kl * (0.9 + run * 0.6)) * amt;
    this.kneeR.rotation.x = -(0.08 + kr * (0.9 + run * 0.6)) * amt;
    this.ankleL.rotation.x = (0.15 * Math.sin(ph) + kl * 0.15) * amt;
    this.ankleR.rotation.x = (-0.15 * Math.sin(ph) + kr * 0.15) * amt;
    // arms counter-swing; elbows bend more when jogging
    if (!this.gesturing.L) {
      this.shL.rotation.x = -sw * 0.75;
      this.elL.rotation.x = 0.15 + 0.2 * amt + run * 0.9 + Math.max(0, -sw) * 0.3;
    }
    if (!this.gesturing.R) {
      this.shR.rotation.x = sw * 0.75;
      this.elR.rotation.x = 0.15 + 0.2 * amt + run * 0.9 + Math.max(0, sw) * 0.3;
    }
    // weight: bob, hip roll, shoulders twist against hips, forward lean when running
    this.pelvis.position.y = 0.95 - 0.015 * amt + Math.abs(Math.cos(ph)) * 0.03 * amt;
    this.pelvis.rotation.y = Math.sin(ph) * 0.09 * amt;
    this.pelvis.rotation.z = Math.cos(ph) * 0.035 * amt;
    this.spine.rotation.y = -Math.sin(ph) * 0.14 * amt;
    this.spine.rotation.x = -0.04 * amt - run * 0.12;
    this.head.rotation.x = 0.02 * amt + run * 0.08;
    if (amt < 0.05) this.idle(dt);
    else this.head.rotation.y *= 0.9;
    this.breathe(dt);
  }

  private blink(dt: number): void {
    this.blinkT -= dt;
    if (this.blinkT < 0) {
      this.eyes.scale.y = 0.1;
      if (this.blinkT < -0.12) {
        this.blinkT = 2 + Math.random() * 4;
        this.eyes.scale.y = 1;
      }
    }
  }

  private breathe(dt: number): void {
    this.idleT += dt;
    const b = Math.sin(this.idleT * 1.6);
    this.chest.scale.set(1 + b * 0.008, 1 + b * 0.006, 1 + b * 0.014);
  }

  /** Standing idle: weight shift and the odd glance around. */
  private idle(dt: number): void {
    const t = this.idleT;
    this.pelvis.rotation.z = Math.sin(t * 0.35) * 0.025;
    this.spine.rotation.z = -Math.sin(t * 0.35) * 0.02;
    this.hipL.rotation.z = Math.sin(t * 0.35) * 0.02;
    this.hipR.rotation.z = Math.sin(t * 0.35) * 0.02;
    if (Math.random() < dt * 0.25) this.headTarget = (Math.random() - 0.5) * 1.0;
    this.headYaw += (this.headTarget - this.headYaw) * Math.min(1, dt * 2.5);
    this.head.rotation.y = this.headYaw;
    if (!this.gesturing.L) {
      this.shL.rotation.x *= 0.9;
      this.elL.rotation.x = 0.12;
    }
    if (!this.gesturing.R) {
      this.shR.rotation.x *= 0.9;
      this.elR.rotation.x = 0.12;
    }
  }

  /** Turn the head toward a yaw offset (radians, relative to the body). */
  lookAt(yaw: number): void {
    this.headTarget = Math.max(-1.1, Math.min(1.1, yaw));
  }

  /** Seated pose (on a chair / bike). */
  sit(armsForward = 0.9): void {
    this.sitting = true;
    this.pelvis.position.y = 0.95 - 0.45;
    this.pelvis.rotation.set(0, 0, 0);
    this.spine.rotation.set(0.04, 0, 0);
    this.hipL.rotation.set(1.5, 0, -0.06);
    this.hipR.rotation.set(1.5, 0, 0.06);
    this.kneeL.rotation.x = this.kneeR.rotation.x = -1.45;
    this.ankleL.rotation.x = this.ankleR.rotation.x = -0.05;
    this.shL.rotation.x = this.shR.rotation.x = armsForward;
    this.elL.rotation.x = this.elR.rotation.x = 0.45;
  }

  stand(): void {
    this.sitting = false;
    this.gesturing = { L: false, R: false };
    this.pelvis.position.y = 0.95;
    for (const j of [this.pelvis, this.spine, this.hipL, this.hipR, this.kneeL, this.kneeR, this.ankleL, this.ankleR, this.elL, this.elR]) j.rotation.set(0, 0, 0);
    this.shL.rotation.set(0, 0, -0.06);
    this.shR.rotation.set(0, 0, 0.06);
    this.elL.rotation.x = this.elR.rotation.x = 0.12;
  }

  /** Raise one arm forward (talking on the phone, gesturing). */
  gesture(arm: 'L' | 'R', up = 1.2): void {
    const sh = arm === 'L' ? this.shL : this.shR;
    const el = arm === 'L' ? this.elL : this.elR;
    this.gesturing[arm] = true;
    sh.rotation.x = up;
    el.rotation.x = 0.9;
  }

  /** Release a gesture back to the idle arm. */
  relax(arm: 'L' | 'R'): void {
    this.gesturing[arm] = false;
  }

  /** Typing animation for seated office workers. */
  type(dt: number): void {
    this.phase += dt * 14;
    this.blink(dt);
    this.breathe(dt);
    this.elL.rotation.x = 0.55 + Math.sin(this.phase) * 0.06;
    this.elR.rotation.x = 0.55 + Math.cos(this.phase * 1.3) * 0.06;
    this.head.rotation.x = -0.12 + Math.sin(this.phase * 0.05) * 0.04;
  }
}

/** Cast of the game. */
export const STYLES = {
  arjunCasual: { shirt: 0x5a6270, pants: 0x2b3550, hair: 0x14100c, skin: 0xb77b52, stubble: true, watch: true } satisfies HumanStyle,
  arjun: { shirt: 0x9db8d8, pants: 0x24262c, hair: 0x14100c, skin: 0xb77b52, stubble: true, longSleeves: true, watch: true, bag: 0x3a2a1e } satisfies HumanStyle,
  arjunRider: { shirt: 0x9db8d8, pants: 0x24262c, skin: 0xb77b52, helmet: 0x1a1a1a, longSleeves: true, watch: true } satisfies HumanStyle,
  hamza: { shirt: 0xe8892e, pants: 0x3a3f52, hair: 0x2b1d14, skin: 0xa96c45, quiff: true, mustache: true, chain: true, shoes: 0xf0f0f0 } satisfies HumanStyle,
  anita: { shirt: 0xd94d7a, saree: 0xd94d7a, sareeBorder: 0xf2c230, hair: 0x2a1f1a, skin: 0xc08458, bun: true, glasses: true, bindi: true, height: 0.94 } satisfies HumanStyle,
  stranger: { shirt: 0x6e7176, pants: 0x3a3a3a, cap: 0x3a3d42, skin: 0xa87a56, glasses: true, jacket: 0x2e3238, stubble: true } satisfies HumanStyle,
  chaiwala: { shirt: 0xe9e2cf, pants: 0x8a7a5a, skin: 0x8a5434, bald: true, mustache: true, gamchha: true, belly: 1.15, shoes: 0x5a4030 } satisfies HumanStyle,
  colleague1: { shirt: 0x3a5fa8, pants: 0x2a2a2a, skin: 0xb07a50, glasses: true, longSleeves: true } satisfies HumanStyle,
  colleague2: { shirt: 0xe0e0e0, pants: 0x3a3a3a, skin: 0x9a6440, mustache: true, belly: 1.2, longSleeves: true } satisfies HumanStyle,
  colleague3: { shirt: 0x8c4f9e, saree: 0x8c4f9e, sareeBorder: 0xd0d0d0, skin: 0xc08458, bun: true, bindi: true } satisfies HumanStyle,
};

const PED_SHIRTS = [0x3f8f6b, 0x8c4f9e, 0xc9b23a, 0x3a5fa8, 0xa84a3a, 0xe0e0e0, 0x2a2a2a, 0xd07a30, 0x6a8a9a, 0xf0e6d0, 0x7a2a3a];
const SKINS = [0xb77b52, 0x8a5434, 0xc08458, 0x9a6440, 0xa86c44, 0x7a4a2e];
const HAIRS = [0x14100c, 0x1e1612, 0x2a1f1a, 0x4a4440, 0x8a8580];

/** Random Delhi pedestrian. */
export function randomPedStyle(r: () => number): HumanStyle {
  const pick = <T,>(a: T[]): T => a[Math.floor(r() * a.length)];
  if (r() < 0.35) {
    if (r() < 0.25) return { shirt: pick(PED_SHIRTS), pants: pick([0x2b2f3a, 0x1f2f4a, 0x3a3a3a]), skin: pick(SKINS), hair: pick(HAIRS), female: true, height: 0.94, bag: r() < 0.5 ? pick([0x3a2a1e, 0x8a2a2a]) : undefined };
    return { shirt: pick(PED_SHIRTS), saree: pick(PED_SHIRTS), sareeBorder: pick(PED_SHIRTS), skin: pick(SKINS), hair: pick(HAIRS), bun: r() < 0.6, bindi: r() < 0.5, height: 0.94 };
  }
  return {
    shirt: pick(PED_SHIRTS),
    pants: pick([0x2b2f3a, 0x3a3a3a, 0x5a5048, 0x1f2f4a, 0xe9e2cf]),
    skin: pick(SKINS),
    hair: pick(HAIRS),
    mustache: r() < 0.4,
    beard: r() < 0.15,
    stubble: r() < 0.3,
    cap: r() < 0.15 ? pick([0xffffff, 0x2a4a8a, 0xc03030]) : undefined,
    bald: r() < 0.1,
    belly: r() < 0.25 ? 1.2 : 1,
    longSleeves: r() < 0.4,
    jacket: r() < 0.12 ? pick([0x2a2a2a, 0x3a4a5a, 0x5a3a2a]) : undefined,
    watch: r() < 0.3,
    height: 0.94 + r() * 0.1,
    shoes: pick([0x1a1410, 0x3a2a1e, 0xf0f0f0, 0x2a2a3a]),
  };
}
