import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { Engine } from '@/engine/Engine';
import { Settings } from '@/core/Settings';
import { Tex } from '@/world/textures';

export type TimeOfDay = 'dawn' | 'morning' | 'noon' | 'dusk' | 'night' | 'citynight' | 'interior';

interface Preset {
  /** Sun elevation / azimuth in degrees (Sky shader + light direction). */
  elev: number;
  azim: number;
  turbidity: number;
  rayleigh: number;
  clouds: number;
  fog: number;
  fogNear: number;
  fogFar: number;
  sun: number;
  sunI: number;
  hemiSky: number;
  hemiGround: number;
  hemiI: number;
  envI: number;
  exposure: number;
  /** Night uses a painted gradient instead of the physical sky. */
  gradient?: [string, string, string];
}

const PRESETS: Record<TimeOfDay, Preset> = {
  dawn: { elev: 4, azim: 100, turbidity: 9, rayleigh: 3, clouds: 0.35, fog: 0xb88a78, fogNear: 90, fogFar: 650, sun: 0xffb37a, sunI: 1.8, hemiSky: 0x9aa0c8, hemiGround: 0x5a4a40, hemiI: 0.45, envI: 0.12, exposure: 0.55 },
  morning: { elev: 28, azim: 130, turbidity: 7, rayleigh: 1.6, clouds: 0.3, fog: 0xa8a49a, fogNear: 110, fogFar: 700, sun: 0xfff0d8, sunI: 2.2, hemiSky: 0xbcd2ee, hemiGround: 0x6a5a48, hemiI: 0.45, envI: 0.12, exposure: 0.5 },
  noon: { elev: 62, azim: 170, turbidity: 6, rayleigh: 1.2, clouds: 0.25, fog: 0xaaa8a0, fogNear: 120, fogFar: 750, sun: 0xffffff, sunI: 2.4, hemiSky: 0xcfe0f5, hemiGround: 0x6a5a48, hemiI: 0.5, envI: 0.12, exposure: 0.45 },
  dusk: { elev: 3, azim: 250, turbidity: 10, rayleigh: 3.5, clouds: 0.45, fog: 0x8a6a5c, fogNear: 70, fogFar: 560, sun: 0xff9050, sunI: 1.7, hemiSky: 0x8a80b0, hemiGround: 0x4a3a30, hemiI: 0.45, envI: 0.12, exposure: 0.6 },
  night: { elev: -12, azim: 250, turbidity: 2, rayleigh: 0.5, clouds: 0, fog: 0x0b1020, fogNear: 40, fogFar: 320, sun: 0x9ab0ff, sunI: 0.7, hemiSky: 0x3a4a75, hemiGround: 0x15151f, hemiI: 1.1, envI: 0.3, exposure: 1.25, gradient: ['#02040a', '#0a1430', '#1e2640'] },
  citynight: { elev: -12, azim: 250, turbidity: 2, rayleigh: 0.5, clouds: 0, fog: 0x1a1a2a, fogNear: 50, fogFar: 380, sun: 0xb0c0ff, sunI: 0.9, hemiSky: 0x5a6a95, hemiGround: 0x3a2a20, hemiI: 1.6, envI: 0.35, exposure: 1.3, gradient: ['#05070f', '#14203f', '#3a3048'] },
  interior: { elev: 40, azim: 140, turbidity: 5, rayleigh: 1.4, clouds: 0.25, fog: 0xb0aaa0, fogNear: 60, fogFar: 400, sun: 0xfff2dc, sunI: 2.0, hemiSky: 0xfff4e6, hemiGround: 0x8a7a68, hemiI: 0.8, envI: 0.12, exposure: 0.62 },
};

export interface Env {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  /** Keep the sun's shadow box centred on a point (the player). */
  follow(x: number, z: number): void;
  set(t: TimeOfDay): void;
}

/** Physical sky with clouds, matching image-based reflections, sun + fill lights, haze. */
export function setupEnv(scene: THREE.Scene, time: TimeOfDay, shadowSize = 70): Env {
  const q = Settings.graphics;
  const hemi = new THREE.HemisphereLight();
  scene.add(hemi);
  const sun = new THREE.DirectionalLight();
  sun.castShadow = q !== 'low';
  const res = q === 'high' ? 4096 : q === 'medium' ? 2048 : 1024;
  sun.shadow.mapSize.set(res, res);
  const c = sun.shadow.camera;
  c.left = c.bottom = -shadowSize;
  c.right = c.top = shadowSize;
  c.near = 1;
  c.far = 500;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  const sky = new Sky();
  sky.scale.setScalar(1000);
  scene.add(sky);
  const nightMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
  const nightSky = new THREE.Mesh(new THREE.SphereGeometry(950, 24, 16), nightMat);
  nightSky.renderOrder = -1;
  scene.add(nightSky);

  const pmrem = new THREE.PMREMGenerator(Engine.renderer);
  let envRT: THREE.WebGLRenderTarget | null = null;
  let dir = new THREE.Vector3(0, 1, 0);

  const env: Env = {
    sun,
    hemi,
    follow(x, z) {
      sun.position.set(x + dir.x * 200, Math.max(20, dir.y * 200), z + dir.z * 200);
      sun.target.position.set(x, 0, z);
      sky.position.set(x, 0, z);
      nightSky.position.set(x, 0, z);
    },
    set(t) {
      const p = PRESETS[t];
      const phi = THREE.MathUtils.degToRad(90 - p.elev);
      const theta = THREE.MathUtils.degToRad(p.azim);
      dir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
      const u = sky.material.uniforms;
      u.turbidity.value = p.turbidity;
      u.rayleigh.value = p.rayleigh;
      u.mieCoefficient.value = 0.006;
      u.mieDirectionalG.value = 0.85;
      u.sunPosition.value.copy(dir);
      if (u.cloudCoverage) u.cloudCoverage.value = p.clouds;
      if (u.showSunDisc) u.showSunDisc.value = false;
      sky.visible = !p.gradient;
      nightSky.visible = !!p.gradient;
      if (p.gradient) {
        const tex = Tex.sky(...p.gradient);
        tex.colorSpace = THREE.SRGBColorSpace;
        nightMat.map = tex;
        nightMat.needsUpdate = true;
      }
      scene.fog = new THREE.Fog(p.fog, p.fogNear, p.fogFar);
      sun.color.set(p.sun);
      sun.intensity = p.sunI;
      hemi.color.set(p.hemiSky);
      hemi.groundColor.set(p.hemiGround);
      hemi.intensity = p.hemiI;
      Engine.renderer.toneMappingExposure = p.exposure;
      Engine.setBloom(!!p.gradient);

      // Reflections (cars, glass, metal) come from the same sky.
      envRT?.dispose();
      const envScene = new THREE.Scene();
      if (p.gradient) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8), new THREE.MeshBasicMaterial({ map: nightMat.map, side: THREE.BackSide }));
        envScene.add(s);
      } else {
        const s2 = new Sky();
        s2.scale.setScalar(10);
        const u2 = s2.material.uniforms;
        for (const k of Object.keys(u)) if (u2[k] && k !== 'sunPosition') u2[k].value = u[k].value;
        u2.sunPosition.value.copy(dir);
        if (u2.cloudCoverage) u2.cloudCoverage.value = 0;
        if (u2.showSunDisc) u2.showSunDisc.value = false;
        envScene.add(s2);
      }
      envRT = pmrem.fromScene(envScene, 0, 0.1, 100);
      scene.environment = envRT.texture;
      scene.environmentIntensity = p.envI;
    },
  };
  env.set(time);
  env.follow(0, 0);
  return env;
}
