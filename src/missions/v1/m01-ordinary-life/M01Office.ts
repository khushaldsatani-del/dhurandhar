import * as THREE from 'three';
import { Scene3D } from '@/engine/Scene3D';
import { Engine } from '@/engine/Engine';
import { wait } from '@/engine/Tween';
import { buildOffice, type Office } from '@/world/office';
import { setupEnv, type Env } from '@/world/env';
import { Human, STYLES } from '@/world/humans';
import { PlayerWalker, FollowCamera, Interactions, walkTo } from '@/gameplay/OnFoot';
import { GameState } from '@/core/GameState';
import { Sfx } from '@/core/Sfx';
import { mat, box } from '@/world/materials';
import { makeCar } from '@/world/vehicles';
import { showMissionResult } from '@/ui/Menus';
import { Ambience } from '@/core/Ambience';
import { M01, M01_PHONE } from '@/data/dialogue/v1/m01';

type Step = 'findHamza' | 'claim' | 'chai' | 'back' | 'done';

/** Scenes 1.4 + 1.5 — the claims office with Hamza, claim #4471, evening chai, the stranger's envelope. */
export class M01Office extends Scene3D {
  private o!: Office;
  private env!: Env;
  private player!: PlayerWalker;
  private camCtl!: FollowCamera;
  private its!: Interactions;
  private hamza!: Human;
  private chaiwala!: Human;
  private stranger!: Human;
  private step: Step = 'findHamza';
  private lights: THREE.PointLight[] = [];

  constructor() {
    super('M01Office');
  }

  enter(): void {
    this.phoneThreads = M01_PHONE;
    this.o = buildOffice();
    this.scene.add(this.o.group);
    this.env = setupEnv(this.scene, 'morning', 30);
    this.env.follow(12, 10);
    for (const [x, z] of [
      [5, 5],
      [12, 5],
      [19, 5],
    ]) {
      const l = new THREE.PointLight(0xf6f8ff, 5, 12, 1.5);
      l.position.set(x, 2.8, z);
      this.scene.add(l);
      this.lights.push(l);
    }
    const p = this.o.pts;
    this.hamza = new Human(STYLES.hamza);
    this.hamza.sit(1.0);
    this.hamza.root.position.set(p.hamzaSeat.x, 0.05, p.hamzaSeat.z);
    this.scene.add(this.hamza.root);
    this.chaiwala = new Human(STYLES.chaiwala);
    this.chaiwala.root.position.set(p.chaiwala.x, 0.12, p.chaiwala.z);
    this.chaiwala.root.rotation.y = Math.PI;
    this.scene.add(this.chaiwala.root);
    this.stranger = new Human(STYLES.stranger);
    this.stranger.sit(0.4);
    this.stranger.root.position.set(p.bench.x, 0.2, p.bench.z - 0.1);
    this.stranger.root.rotation.y = Math.PI;
    this.scene.add(this.stranger.root);

    this.player = new PlayerWalker(STYLES.arjun, p.spawn.x, p.spawn.z, 0);
    this.scene.add(this.player.human.root);
    this.camCtl = new FollowCamera(this.camera, 0, 7, 8, this.o.walls);
    this.camCtl.update(0, this.player.x, this.player.z, true);
    this.ui.hud.setControls('WASD move · SHIFT jog · E interact · TAB phone · Q/R rotate camera');

    this.its = new Interactions(this.scene);
    this.its.add({
      id: 'hamza',
      x: p.hamzaDesk.x,
      z: p.hamzaDesk.z,
      label: 'Hamza',
      radius: 1.8,
      enabled: () => this.step === 'findHamza',
      highlight: () => true,
      onInteract: async () => {
        this.player.faceTo(this.hamza.root.position.x, this.hamza.root.position.z);
        await this.say(M01.hamzaOffice);
        this.step = 'claim';
        this.ui.hud.setObjective('Review claim #4471 at your desk');
      },
    });
    this.its.add({
      id: 'claim',
      x: p.arjunDesk.x,
      z: p.arjunDesk.z,
      label: 'Your desk · Claim #4471',
      radius: 1.6,
      enabled: () => this.step === 'claim',
      highlight: () => true,
      onInteract: () => this.solveClaim(),
    });
    this.its.add({
      id: 'stall',
      x: p.stall.x,
      z: p.stall.z,
      y: 1.3,
      label: 'Tea stall · Chai with Hamza',
      radius: 2,
      enabled: () => this.step === 'chai',
      highlight: () => true,
      onInteract: () => this.teaStall(),
    });
    this.its.add({
      id: 'back',
      x: p.stall.x,
      z: p.stall.z,
      y: 1.3,
      label: 'Tea stall · Hamza',
      radius: 2,
      enabled: () => this.step === 'back',
      highlight: () => true,
      onInteract: () => this.backToHamza(),
    });
    Ambience.set('interior', 0.6);
    void this.intro();
  }

  dispose(): void {
    Ambience.stop();
    super.dispose();
  }

  private async intro(): Promise<void> {
    this.ui.cine.setBlack(1);
    await this.ui.cine.toBlack(0, 800);
    this.ui.hud.setObjective('Find Hamza in the claims department');
  }

  /**
   * Three-step investigation. Wrong calls cost nothing but pride: after two misses on a
   * question the right answer is marked as a hint, so nobody gets stuck here.
   */
  private async solveClaim(): Promise<void> {
    const c = M01.claim;
    let mistakes = 0;
    await this.lock(async () => {
      this.player.x = this.o.pts.arjunDesk.x;
      this.player.z = this.o.pts.arjunDesk.z - 0.1;
      this.player.yaw = 0;
      this.player.sync();
      this.ui.hud.setObjective('Investigate claim #4471. Read the file, then make the call.', true);
      const stages = [{ prompt: c.prompt, options: c.options, correct: c.correct }, ...M01.claimStages];
      await this.ui.cine.showCard(c.title, c.body);
      for (let i = 0; i < stages.length; i++) {
        const st = stages[i];
        let missesHere = 0;
        for (;;) {
          this.ui.hud.setObjective(`Investigate claim #4471 · question ${i + 1} of ${stages.length}`, true);
          const opts = missesHere >= 2 ? st.options.map((o, k) => (k === st.correct ? { ...o, text: `${o.text}  ← (Hamza taps this one)`, hi: o.hi ? `${o.hi}  ← (हमज़ा इशारा करता है)` : undefined } : o)) : st.options;
          const pick = await this.ui.dialogue.ask(st.prompt, opts);
          if (pick === st.correct) {
            Sfx.confirm();
            break;
          }
          mistakes++;
          missesHere++;
          await this.ui.dialogue.play(i === 0 ? (c.wrong[pick] ?? c.wrong[0]) : M01.claimWrong);
          if (i === 0) await this.ui.cine.showCard(c.title, c.body);
        }
      }
    });
    await this.lock(async () => {
      Sfx.confirm();
      GameState.setFlag('v1_m01_claim_first_try', mistakes === 0);
      this.hamza.stand();
      this.hamza.root.position.y = 0;
      await walkTo(this.hamza, [{ x: 9.8, z: 4.6 }], 1.6, (f) => this.until(f));
      this.hamza.root.rotation.y = -Math.PI / 2;
      await this.ui.dialogue.play(c.solved);
    });
    await this.lock(() => showMissionResult('pass', 'CASE CRACKED', mistakes === 0 ? 'Not a single wrong call.' : `${mistakes} wrong call${mistakes > 1 ? 's' : ''}, but you got there.`));
    await this.evening();
  }

  private async evening(): Promise<void> {
    await this.lock(async () => {
      this.ui.hud.setVisible(false);
      await this.ui.cine.toBlack(1, 700);
      await this.ui.cine.titleCard('6:40 PM', 1100);
      this.env.set('dusk');
      for (const l of this.o.lamps) (l.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.5;
      for (const l of this.lights) l.intensity = 7;
      const street = new THREE.PointLight(0xffb060, 8, 14, 1.6);
      street.position.set(5, 3.5, 15);
      this.scene.add(street);
      await this.ui.cine.toBlack(0, 700);
      this.ui.hud.setVisible(true);
      await this.ui.dialogue.play(M01.eveningInvite);
      const sp = this.o.pts.hamzaAtStall;
      await walkTo(this.hamza, [{ x: 12, z: 11 }, { x: 12, z: 13.5 }, { x: sp.x, z: sp.z }], 1.8, (f) => this.until(f));
      this.hamza.root.rotation.y = Math.PI / 2;
    });
    this.step = 'chai';
    this.ui.hud.setObjective('Chai with Hamza at the tea stall outside');
  }

  private async teaStall(): Promise<void> {
    this.step = 'done';
    this.ui.hud.setObjective(null);
    const t = M01.teaStall;
    await this.cutscene(async () => {
      const pl = this.player;
      pl.x = 5;
      pl.z = 15.6;
      pl.faceTo(5, 14);
      this.hamza.root.position.set(6.4, 0.12, 15.7);
      this.hamza.root.rotation.y = Math.PI / 2 + 0.3;
      this.camCtl.yaw = 0.5;
      this.scene.add(box(0.06, 0.1, 0.06, mat(0xc8904a), 4.7, 1.17, 14.75));
      await this.ui.dialogue.play(t.order);
      Sfx.vibrate();
      await wait(600);
      this.hamza.gesture('R', 2.4);
      await this.ui.dialogue.play(t.hamzaLeaves);
      await walkTo(this.hamza, [{ x: 14, z: 15.5 }, { x: 24, z: 15 }], 1.5, (f) => this.until(f));
      this.hamza.root.visible = false;
      await wait(500);
      this.stranger.stand();
      this.stranger.root.position.y = 0.12;
      await walkTo(this.stranger, [{ x: 3.4, z: 15.7 }], 1.2, (f) => this.until(f));
      this.stranger.root.rotation.y = -Math.PI / 2;
      pl.faceTo(3.4, 15.7);
      await this.ui.dialogue.play(t.stranger);
      const env = box(0.22, 0.01, 0.12, mat(0xf1ead8), 3.7, 1.1, 15.7, false);
      this.scene.add(env);
      this.stranger.gesture('L', 1.2);
      Sfx.sting();
      await wait(900);
      this.scene.remove(env);
      this.stranger.stand();
      this.ui.hud.toast('Received: a plain envelope');
      await walkTo(this.stranger, [{ x: 6, z: 15.6 }], 1.3, (f) => this.until(f));
      await this.ui.dialogue.play(t.strangerGone);
      await this.ui.dialogue.play(M01.tail.start);
    });
    this.startTail();
  }

  // ───────────── Tail mission: follow the stranger without being seen ─────────────
  private readonly tailPath = [
    { x: 14, z: 15.6, look: true },
    { x: 26, z: 15.6, look: true },
    { x: 26, z: 25.5, look: true },
    { x: 12, z: 25.5, look: true },
    { x: 3, z: 25.5, look: false },
  ];
  private tail: { i: number; pause: number; lost: number; active: boolean; grace: number } = { i: 0, pause: 0, lost: 0, active: false, grace: 0 };
  private suv: THREE.Group | null = null;

  private startTail(): void {
    this.stranger.root.position.set(6, 0.12, 15.6);
    this.player.x = 0.2;
    this.player.z = 15.0;
    this.player.faceTo(6, 15.6);
    this.tail = { i: 0, pause: 0, lost: 0, active: true, grace: 2 };
    if (!this.suv) {
      const car = makeCar('suv', 0x0c0c0e, false);
      car.root.position.set(0.5, 0.0, 24.8);
      car.root.rotation.y = Math.PI / 2;
      this.scene.add(car.root);
      this.suv = car.root;
    }
    this.ui.hud.setObjective('Follow the stranger. Not too close, and don\'t lose him.');
  }

  private async tailFail(reason: string, spotted: boolean): Promise<void> {
    this.tail.active = false;
    await this.lock(async () => {
      if (spotted) {
        this.stranger.root.rotation.y = Math.atan2(-(this.player.x - this.stranger.root.position.x), -(this.player.z - this.stranger.root.position.z));
        await this.ui.dialogue.play(M01.tail.spotted);
      }
      this.ui.hud.toast(`${reason} Try again from the last corner.`, 2600);
      await this.ui.cine.toBlack(1, 450);
      this.resumeTail();
      await this.ui.cine.toBlack(0, 450);
    });
  }

  /** Restart the tail from the last corner he reached, not from the very beginning. */
  private resumeTail(): void {
    const T = this.tail;
    const back = Math.max(0, T.i - 1);
    const from = back === 0 ? { x: 6, z: 15.6 } : this.tailPath[back - 1];
    const to = this.tailPath[back];
    this.stranger.root.position.set(from.x, 0.12, from.z);
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const l = Math.hypot(dx, dz) || 1;
    this.player.x = from.x - (dx / l) * 9;
    this.player.z = from.z - (dz / l) * 9;
    this.player.faceTo(from.x, from.z);
    this.player.sync();
    this.tail = { i: back, pause: 0, lost: 0, active: true, grace: 2.5 };
  }

  private async tailDone(): Promise<void> {
    this.tail.active = false;
    this.ui.hud.setObjective(null);
    await this.cutscene(async () => {
      this.stranger.root.visible = false;
      Sfx.horn();
      const car = this.suv!;
      await this.until((dt) => {
        car.position.x -= dt * 9;
        return car.position.x < -30;
      });
      await this.ui.dialogue.play(M01.tail.end);
    });
    GameState.setFlag('v1_m01_saw_suv', true);
    await this.lock(() => showMissionResult('pass', 'TARGET LOST IN TRAFFIC', 'A black SUV with no number plate. Remember it.'));
    this.step = 'back';
    this.ui.hud.setObjective('Go back to the tea stall');
  }

  private updateTail(dt: number): void {
    const s = this.stranger.root.position;
    const d = Math.hypot(this.player.x - s.x, this.player.z - s.z);
    const T = this.tail;
    let status = 'OK';
    T.grace = Math.max(0, T.grace - dt);
    if (T.pause > 0) {
      // he stops and looks back
      T.pause -= dt;
      this.stranger.root.rotation.y = Math.atan2(-(this.player.x - s.x), -(this.player.z - s.z));
      this.stranger.walk(0, dt);
      status = 'HE IS LOOKING BACK — STAY BACK!';
      if (d < 5.5 && T.grace <= 0) return void this.tailFail('He spotted you when he looked back.', true);
    } else {
      const w = this.tailPath[T.i];
      const dx = w.x - s.x;
      const dz = w.z - s.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.2) {
        if (w.look) T.pause = 1.8;
        T.i++;
        if (T.i >= this.tailPath.length) return void this.tailDone();
      } else {
        const step = Math.min(dist, 1.35 * dt);
        s.x += (dx / dist) * step;
        s.z += (dz / dist) * step;
        this.stranger.root.rotation.y = Math.atan2(-dx, -dz);
        this.stranger.walk(1.35, dt);
      }
    }
    if (T.grace > 0) return;
    if (d < 2.5) return void this.tailFail('Way too close. He knew you were there.', true);
    T.lost = d > 28 ? T.lost + dt : 0;
    if (T.lost > 6) return void this.tailFail('You lost him.', false);
    const tag = d > 20 ? 'TOO FAR — CATCH UP' : d < 6 ? 'TOO CLOSE' : status;
    this.ui.hud.setObjective(`Follow the stranger. Not too close, and don't lose him.\nDistance ${Math.round(d)} m · ${tag}`, true);
  }

  private async backToHamza(): Promise<void> {
    this.step = 'done';
    this.ui.hud.setObjective(null);
    await this.cutscene(async () => {
      this.player.x = 5;
      this.player.z = 15.6;
      this.player.faceTo(6.4, 15.7);
      this.hamza.root.visible = true;
      this.hamza.stand();
      this.hamza.root.position.set(6.4, 0.12, 15.7);
      this.hamza.root.rotation.y = Math.PI / 2;
      await this.ui.dialogue.play(M01.tail.hamzaWhere);
      await this.ui.dialogue.play(M01.teaStall.hamzaBack);
      await wait(600);
    });
    await this.lock(() => Engine.goTo('M01Night'));
  }

  tick(dt: number): void {
    this.o.update(dt);
    if (this.tail.active && this.canAct()) this.updateTail(dt);
    this.player.update(dt, this.camCtl.yaw, this.canAct(), this.o.collision);
    this.camCtl.update(dt, this.player.x, this.player.z);
    this.its.update(dt, this.player.x, this.player.z, this.canAct());
  }
}
