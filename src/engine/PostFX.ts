import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { Settings } from '@/core/Settings';

/** Cinematic grade: contrast, saturation, warm/teal split, vignette, a little film grain. */
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.32 },
    uSaturation: { value: 1.12 },
    uContrast: { value: 1.06 },
    uGrain: { value: 0.035 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uVignette, uSaturation, uContrast, uGrain;
    varying vec2 vUv;
    float rand(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, uSaturation);
      c.rgb = (c.rgb - 0.18) * uContrast + 0.18;
      // warm highlights, slightly teal shadows (Indian thriller look)
      c.rgb += vec3(0.02, 0.008, -0.012) * smoothstep(0.2, 1.0, l) + vec3(-0.008, 0.004, 0.012) * (1.0 - smoothstep(0.0, 0.25, l));
      vec2 d = vUv - 0.5;
      c.rgb *= 1.0 - uVignette * smoothstep(0.25, 0.75, length(d) * 1.2);
      c.rgb += (rand(vUv * 811.0 + uTime) - 0.5) * uGrain * (0.4 + l);
      gl_FragColor = vec4(max(c.rgb, 0.0), c.a);
    }`,
};

/** Post-processing pipeline. 'low' renders directly (fastest). */
export class PostFX {
  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private grade: ShaderPass | null = null;
  private bloom: UnrealBloomPass | null = null;
  /** Ambient occlusion (contact shadows in corners, under cars, between buildings). High only. */
  private gtao: GTAOPass | null = null;
  private readonly useAO: boolean;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    const q = Settings.graphics;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, q === 'high' ? 2 : q === 'medium' ? 1.25 : 1));
    renderer.shadowMap.type = q === 'low' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.useAO = q === 'high';
    if (q === 'low') return;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: q === 'high' ? 4 : 2 });
    this.composer = new EffectComposer(renderer, rt);
    this.renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), q === 'high' ? 0.7 : 0.5, 0.45, 0.6);
    this.bloom.enabled = false; // only at night: the daytime sky is far too bright for bloom
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
  }

  /** Glow on lamps/neon. Enable only when the sky is dark (night presets). */
  setBloom(on: boolean): void {
    if (this.bloom) this.bloom.enabled = on;
  }

  setSize(w: number, h: number): void {
    this.composer?.setSize(w, h);
    this.gtao?.setSize(w * this.renderer.getPixelRatio(), h * this.renderer.getPixelRatio());
  }

  /** GTAO is bound to one scene + camera, so rebuild it when the scene changes. */
  private ensureAO(scene: THREE.Scene, camera: THREE.Camera): void {
    if (!this.useAO || !this.composer) return;
    if (this.gtao && this.gtao.scene === scene && this.gtao.camera === camera) return;
    if (this.gtao) {
      this.composer.removePass(this.gtao);
      this.gtao.dispose();
    }
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const ao = new GTAOPass(scene, camera, size.x, size.y);
    ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.5, scale: 1.2, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    ao.blendIntensity = 0.9;
    this.composer.insertPass(ao, 1);
    this.gtao = ao;
  }

  render(scene: THREE.Scene, camera: THREE.Camera, time: number): void {
    if (!this.composer || !this.renderPass) {
      this.renderer.render(scene, camera);
      return;
    }
    this.renderPass.scene = scene;
    this.renderPass.camera = camera;
    this.ensureAO(scene, camera);
    if (this.grade) this.grade.uniforms.uTime.value = time % 100;
    this.composer.render();
  }
}
