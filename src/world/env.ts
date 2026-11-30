import * as THREE from 'three';
import { Tex } from '@/world/textures';

export type TimeOfDay = 'dawn' | 'morning' | 'dusk' | 'night' | 'interior';

const PRESETS: Record<TimeOfDay, { sky: [string, string, string]; fog: number; fogNear: number; fogFar: number; sun: number; sunI: number; hemiSky: number; hemiGround: number; hemiI: number; sunPos: [number, number, number] }> = {
  dawn: { sky: ['#1b2a55', '#c86a6a', '#f2b27a'], fog: 0xd89a80, fogNear: 60, fogFar: 520, sun: 0xffb27a, sunI: 1.6, hemiSky: 0x8a90c0, hemiGround: 0x5a4a40, hemiI: 0.7, sunPos: [-1, 0.25, -0.4] },
  morning: { sky: ['#5f8fc8', '#bcd0de', '#e6d2b0'], fog: 0xd6cdb8, fogNear: 70, fogFar: 460, sun: 0xfff0d6, sunI: 2.2, hemiSky: 0xbfd4ee, hemiGround: 0x6a5a48, hemiI: 1.0, sunPos: [-0.6, 0.75, -0.35] },
  dusk: { sky: ['#2a3060', '#d0705a', '#f6a860'], fog: 0xc0806a, fogNear: 50, fogFar: 420, sun: 0xff9a5a, sunI: 1.5, hemiSky: 0x8a80b0, hemiGround: 0x4a3a30, hemiI: 0.75, sunPos: [0.8, 0.22, 0.2] },
  night: { sky: ['#03050c', '#0b1430', '#1a2240'], fog: 0x0b1020, fogNear: 30, fogFar: 260, sun: 0x8aa0ff, sunI: 0.35, hemiSky: 0x223355, hemiGround: 0x0a0a10, hemiI: 0.35, sunPos: [0.3, 0.8, 0.4] },
  interior: { sky: ['#7fa8d8', '#cfdbe6', '#e6dcc8'], fog: 0xd8d0c0, fogNear: 40, fogFar: 300, sun: 0xfff2dc, sunI: 2.0, hemiSky: 0xfff4e6, hemiGround: 0x8a7a68, hemiI: 1.1, sunPos: [-0.5, 0.8, -0.3] },
};

export interface Env {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  sky: THREE.Mesh;
  /** Keep the sun's shadow box centred on a point (the player). */
  follow(x: number, z: number): void;
  set(t: TimeOfDay): void;
}

export function setupEnv(scene: THREE.Scene, time: TimeOfDay, shadowSize = 70): Env {
  const hemi = new THREE.HemisphereLight();
  scene.add(hemi);
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const c = sun.shadow.camera;
  c.left = c.bottom = -shadowSize;
  c.right = c.top = shadowSize;
  c.near = 1;
  c.far = 400;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), skyMat);
  sky.renderOrder = -1;
  scene.add(sky);
  let dir = new THREE.Vector3();

  const env: Env = {
    sun,
    hemi,
    sky,
    follow(x, z) {
      sun.position.set(x + dir.x * 150, dir.y * 150, z + dir.z * 150);
      sun.target.position.set(x, 0, z);
      sky.position.set(x, 0, z);
    },
    set(t) {
      const p = PRESETS[t];
      const tex = Tex.sky(...p.sky);
      tex.colorSpace = THREE.SRGBColorSpace;
      skyMat.map = tex;
      skyMat.needsUpdate = true;
      scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);
      sun.color.set(p.sun);
      sun.intensity = p.sunI;
      hemi.color.set(p.hemiSky);
      hemi.groundColor.set(p.hemiGround);
      hemi.intensity = p.hemiI;
      dir = new THREE.Vector3(...p.sunPos).normalize();
    },
  };
  env.set(time);
  env.follow(0, 0);
  return env;
}
