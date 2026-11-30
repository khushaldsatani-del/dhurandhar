import * as THREE from 'three';
import { Scene3D } from '@/engine/Scene3D';
import { Engine } from '@/engine/Engine';
import { Input } from '@/engine/Input';
import { wait } from '@/engine/Tween';
import { buildDelhiCity, type City } from '@/world/delhiCity';
import { setupEnv, type Env } from '@/world/env';
import { Sfx } from '@/core/Sfx';
import { M01 } from '@/data/dialogue/v1/m01';

/** Scene 1.1 — black screen, sound cues, V.O., then a dawn flyover of Delhi ending at Arjun's colony. */
export class M01Opening extends Scene3D {
  private city!: City;
  private env!: Env;
  private t = 0;
  private flying = false;
  private skipped = false;
  private readonly path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(560, 70, 470),
    new THREE.Vector3(470, 45, 300),
    new THREE.Vector3(330, 28, 262),
    new THREE.Vector3(230, 22, 300),
    new THREE.Vector3(160, 26, 400),
    new THREE.Vector3(115, 18, 520),
  ]);
  private readonly lookPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(400, 10, 250),
    new THREE.Vector3(330, 4, 250),
    new THREE.Vector3(250, 4, 250),
    new THREE.Vector3(160, 4, 340),
    new THREE.Vector3(100, 3, 420),
    new THREE.Vector3(85, 6, 470),
  ]);

  constructor() {
    super('M01Opening');
  }

  enter(): void {
    this.city = buildDelhiCity();
    this.scene.add(this.city.group);
    this.env = setupEnv(this.scene, 'dawn', 160);
    this.camera.far = 2000;
    this.camera.position.copy(this.path.getPoint(0));
    this.camera.lookAt(this.lookPath.getPoint(0));
    this.ui.cine.setBlack(1);
    this.ui.hud.setVisible(false);
    this.ui.hud.setControls('ESC  skip');
    void this.play();
  }

  private async play(): Promise<void> {
    await wait(700);
    Sfx.vibrate();
    await this.ui.cine.soundCues(M01.opening.cues, 950);
    for (const l of M01.opening.vo) {
      if (this.skipped) return;
      await this.ui.cine.caption(l.text, { hi: l.hi, who: l.who, hold: 1600 });
    }
    if (this.skipped) return;
    this.flying = true;
    await this.ui.cine.toBlack(0, 2200);
    await wait(14000);
    if (this.skipped) return;
    await this.ui.cine.titleCard(M01.opening.card, 2000);
    this.finish();
  }

  private finish(): void {
    if (this.skipped) return;
    this.skipped = true;
    void Engine.goTo('M01Apartment');
  }

  tick(dt: number): void {
    if (Input.justPressed('Escape')) this.finish();
    this.city.update(dt);
    if (!this.flying) return;
    this.t = Math.min(1, this.t + dt / 19);
    const e = this.t < 0.5 ? 2 * this.t * this.t : 1 - (-2 * this.t + 2) ** 2 / 2;
    this.camera.position.copy(this.path.getPoint(e));
    this.camera.lookAt(this.lookPath.getPoint(e));
    // dawn → morning light
    if (this.t > 0.45 && this.t < 0.47) this.env.set('morning');
    this.env.follow(this.camera.position.x, this.camera.position.z);
  }
}
