import * as THREE from 'three';
import { Input } from '@/engine/Input';
import { Tweens } from '@/engine/Tween';
import { UI } from '@/ui/UI';
import { PostFX } from '@/engine/PostFX';
import type { Scene3D } from '@/engine/Scene3D';

type Factory = () => Scene3D;

/** Renderer, main loop and scene switching. */
class EngineImpl {
  renderer!: THREE.WebGLRenderer;
  private fx!: PostFX;
  private elapsed = 0;
  current: Scene3D | null = null;
  private readonly registry = new Map<string, Factory>();
  private last = performance.now();
  private overlayScreen: { update?: (dt: number) => void } | null = null;

  init(container: HTMLElement): void {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);
    this.fx = new PostFX(this.renderer);
    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.fx.setSize(window.innerWidth, window.innerHeight);
      this.current?.resize(window.innerWidth, window.innerHeight);
    });
    this.renderer.setAnimationLoop(() => this.frame());
  }

  setBloom(on: boolean): void {
    this.fx?.setBloom(on);
  }

  register(key: string, factory: Factory): void {
    this.registry.set(key, factory);
  }

  has(key: string): boolean {
    return this.registry.has(key);
  }

  /** Fade out, swap scene, fade in is up to the new scene. */
  async goTo(key: string): Promise<void> {
    const f = this.registry.get(key);
    if (!f) throw new Error(`Unknown scene ${key}`);
    await UI.cine.toBlack(1, 600);
    this.current?.dispose();
    this.current = null;
    Tweens.clear();
    UI.reset();
    const next = f();
    next.resize(window.innerWidth, window.innerHeight);
    this.current = next;
    next.start();
  }

  /** Stop rendering any 3D scene (menus). */
  clear(): void {
    this.current?.dispose();
    this.current = null;
    Tweens.clear();
    UI.reset();
  }

  setOverlay(s: { update?: (dt: number) => void } | null): void {
    this.overlayScreen = s;
  }

  private frame(): void {
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    Tweens.tick(dt * 1000);
    this.overlayScreen?.update?.(dt);
    const s = this.current;
    this.elapsed += dt;
    if (s) {
      s.update(dt);
      this.fx.render(s.scene, s.camera, this.elapsed);
    } else {
      this.renderer.setClearColor(0x000000);
      this.renderer.clear();
    }
    Input.endFrame();
  }
}

export const Engine = new EngineImpl();
