import * as THREE from 'three';
import { Scene3D } from '@/engine/Scene3D';
import { Engine } from '@/engine/Engine';
import { wait } from '@/engine/Tween';
import { buildApartment, type Apartment } from '@/world/apartment';
import { setupEnv } from '@/world/env';
import { Human, STYLES } from '@/world/humans';
import { PlayerWalker, FollowCamera, Interactions } from '@/gameplay/OnFoot';
import { GameState } from '@/core/GameState';
import { Sfx } from '@/core/Sfx';
import { Ambience } from '@/core/Ambience';
import { M01, M01_PHONE } from '@/data/dialogue/v1/m01';
import type { Dialogue } from '@/systems/dialogue/types';

/** Scenes 1.2 + 1.3 — wake up, explore the flat, get dressed, breakfast with Maa, leave. */
export class M01Apartment extends Scene3D {
  private apt!: Apartment;
  private player!: PlayerWalker;
  private camCtl!: FollowCamera;
  private its!: Interactions;
  private maa!: Human;
  private alarmOff = false;
  private dressed = false;
  private breakfastDone = false;
  private vibrate?: ReturnType<typeof setInterval>;

  constructor() {
    super('M01Apartment');
  }

  enter(): void {
    this.apt = buildApartment(false);
    this.scene.add(this.apt.group);
    const env = setupEnv(this.scene, 'interior', 14);
    env.follow(7, 4.5);
    for (const [x, z, c] of [
      [2.5, 2, 0xfff1d6],
      [5, 6.5, 0xfff6e6],
      [11, 2, 0xfff1d6],
    ] as const) {
      const l = new THREE.PointLight(c, 6, 9, 1.6);
      l.position.set(x, 2.5, z);
      this.scene.add(l);
    }
    const p = this.apt.pts;
    this.maa = new Human(STYLES.anita);
    this.maa.root.position.set(p.stove.x, 0, p.stove.z);
    this.maa.root.rotation.y = 0;
    this.scene.add(this.maa.root);
    this.apt.collision.addRect(p.stove.x, p.stove.z, 0.5, 0.5);

    this.player = new PlayerWalker(STYLES.arjunCasual, p.spawnBed.x, p.spawnBed.z, Math.PI);
    this.scene.add(this.player.human.root);
    this.camCtl = new FollowCamera(this.camera, Math.PI * 0.08, 6.5, 7.5, this.apt.walls);
    this.camCtl.update(0, this.player.x, this.player.z, true);
    this.ui.hud.setControls('WASD move · SHIFT jog · E interact · TAB phone · Q/R rotate camera');

    this.its = new Interactions(this.scene);
    const it = this.its;
    const say = (d: Dialogue, flag?: string) => async (): Promise<void> => {
      await this.say(d);
      if (flag) GameState.setFlag(flag, true);
    };
    it.add({
      id: 'alarm',
      x: p.sideTable.x,
      z: p.sideTable.z,
      y: 0.6,
      label: () => (this.alarmOff ? 'Phone · Messages' : 'Phone · Stop the alarm'),
      highlight: () => !this.alarmOff,
      onInteract: async () => {
        if (this.alarmOff) return void (await this.lock(() => this.ui.phone.browse(this.phoneThreads)));
        this.alarmOff = true;
        if (this.vibrate) clearInterval(this.vibrate);
        (this.apt.phoneScreen.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
        this.phoneThreads = M01_PHONE;
        this.ui.phone.notify('Hamza', "Bhai don't be late today…");
        await this.say(M01.objects.alarmOff);
        this.ui.hud.toast('TAB: open the phone any time');
        this.updateObjective();
      },
    });
    it.add({
      id: 'wardrobe',
      x: p.wardrobe.x,
      z: p.wardrobe.z,
      label: 'Wardrobe · Change clothes',
      enabled: () => this.alarmOff,
      highlight: () => !this.dressed,
      onInteract: async () => {
        await this.lock(async () => {
          await this.ui.cine.toBlack(1, 350);
          this.player.setStyle(this.scene, STYLES.arjun);
          this.dressed = true;
          await wait(250);
          await this.ui.cine.toBlack(0, 350);
        });
        await this.say(M01.objects.wardrobe);
        this.updateObjective();
      },
    });
    it.add({ id: 'mirror', x: p.mirror.x, z: p.mirror.z, label: 'Mirror', enabled: () => this.alarmOff, onInteract: say(M01.objects.mirror) });
    it.add({ id: 'bucket', x: 7.1, z: 1.7, label: 'Bucket', enabled: () => this.alarmOff, onInteract: say(M01.objects.bucket) });
    it.add({ id: 'fridge', x: p.fridge.x, z: p.fridge.z, label: 'Fridge', enabled: () => this.alarmOff, onInteract: say(M01.objects.fridge) });
    it.add({ id: 'laptop', x: p.laptop.x, z: p.laptop.z, label: 'Laptop', enabled: () => this.alarmOff, onInteract: say(M01.objects.laptop) });
    it.add({ id: 'photos', x: p.photos.x, z: p.photos.z, y: 1.4, label: 'Family photographs', enabled: () => this.alarmOff, onInteract: say(M01.objects.photos, 'v1_m01_photos_seen') });
    it.add({ id: 'balcony', x: p.balcony.x, z: p.balcony.z, label: 'Balcony · Look at the city', radius: 1.8, enabled: () => this.alarmOff, onInteract: say(M01.objects.balcony) });
    it.add({ id: 'tv', x: p.tv.x, z: p.tv.z, label: 'Television', enabled: () => this.alarmOff && !this.breakfastDone, onInteract: say(M01.objects.tvAlone) });
    it.add({
      id: 'maa',
      x: p.stove.x,
      z: p.stove.z + 0.7,
      label: 'Maa · Breakfast',
      radius: 1.6,
      enabled: () => this.alarmOff && !this.breakfastDone,
      highlight: () => this.alarmOff && !this.breakfastDone,
      onInteract: () => this.breakfast(),
    });
    it.add({
      id: 'door',
      x: p.frontDoor.x,
      z: p.frontDoor.z,
      label: 'Front door · Leave for work',
      enabled: () => this.alarmOff,
      highlight: () => this.dressed && this.breakfastDone,
      onInteract: async () => {
        if (!this.breakfastDone) return this.say(M01.objects.doorNoBreakfast);
        if (!this.dressed) return this.say(M01.objects.doorNoClothes);
        this.ui.hud.setObjective(null);
        await this.lock(() => Engine.goTo('M01Ride'));
      },
    });
    Ambience.set('interior', 0.6);
    void this.intro();
  }

  private async intro(): Promise<void> {
    await this.lock(async () => {
      this.ui.cine.setBlack(1);
      this.ui.hud.setVisible(false);
      const scr = this.apt.phoneScreen.material as THREE.MeshStandardMaterial;
      this.vibrate = setInterval(() => {
        Sfx.vibrate();
        scr.emissiveIntensity = scr.emissiveIntensity > 0 ? 0 : 1.5;
      }, 900);
      await wait(600);
      await this.ui.cine.toBlack(0, 1200);
      await this.ui.cine.letterbox(true);
      await this.ui.dialogue.play(M01.wakeUp);
      await this.ui.cine.letterbox(false);
      this.ui.hud.setVisible(true);
    });
    this.updateObjective();
  }

  private updateObjective(): void {
    if (!this.alarmOff) return this.ui.hud.setObjective('Stop the alarm (phone on the side table)');
    if (!this.dressed || !this.breakfastDone) {
      const c = (d: boolean): string => (d ? '☑' : '☐');
      return this.ui.hud.setObjective(`Get ready for work\n${c(this.dressed)} Change clothes (wardrobe)\n${c(this.breakfastDone)} Breakfast with Maa (kitchen)`);
    }
    this.ui.hud.setObjective('Leave for work (front door)');
  }

  private async breakfast(): Promise<void> {
    await this.cutscene(async () => {
      const seat = { x: 10.6, z: 3.15 };
      this.player.x = seat.x;
      this.player.z = seat.z;
      this.player.faceTo(11, 2.6);
      this.player.human.sit(0.9);
      this.player.human.root.position.y = 0.0;
      this.maa.root.rotation.y = Math.PI;
      this.maa.gesture('R', 0.8);
      await this.ui.dialogue.play(M01.breakfast);
      this.player.human.stand();
      this.maa.stand();
      this.maa.root.rotation.y = 0;
      this.player.z = 3.7;
      this.player.sync();
    });
    this.breakfastDone = true;
    this.updateObjective();
  }

  tick(dt: number): void {
    this.apt.update(dt);
    this.player.update(dt, this.camCtl.yaw, this.canAct(), this.apt.collision);
    this.camCtl.update(dt, this.player.x, this.player.z);
    this.its.update(dt, this.player.x, this.player.z, this.canAct());
    if (this.canAct()) this.maa.walk(0, dt);
  }

  dispose(): void {
    Ambience.stop();
    if (this.vibrate) clearInterval(this.vibrate);
    super.dispose();
  }
}
