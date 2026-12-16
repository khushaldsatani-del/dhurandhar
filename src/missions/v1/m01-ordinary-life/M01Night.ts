import * as THREE from 'three';
import { Scene3D } from '@/engine/Scene3D';
import { Engine } from '@/engine/Engine';
import { wait } from '@/engine/Tween';
import { buildApartment, type Apartment } from '@/world/apartment';
import { setupEnv } from '@/world/env';
import { STYLES } from '@/world/humans';
import { PlayerWalker, FollowCamera, Interactions } from '@/gameplay/OnFoot';
import { Sfx } from '@/core/Sfx';
import { Ambience } from '@/core/Ambience';
import { showMissionComplete } from '@/ui/Menus';
import { M01, M01_PHONE } from '@/data/dialogue/v1/m01';

/** Scene 1.6 — night. The envelope. The unknown caller. */
export class M01Night extends Scene3D {
  private apt!: Apartment;
  private player!: PlayerWalker;
  private camCtl!: FollowCamera;
  private its!: Interactions;
  private opened = false;

  constructor() {
    super('M01Night');
  }

  enter(): void {
    this.phoneThreads = M01_PHONE;
    this.apt = buildApartment(true);
    this.scene.add(this.apt.group);
    const env = setupEnv(this.scene, 'night', 14);
    env.follow(7, 4.5);
    const lamp = new THREE.PointLight(0xffc070, 7, 6, 1.4);
    lamp.position.set(2.5, 1.2, 0.3);
    lamp.castShadow = true;
    this.scene.add(lamp);
    const moon = new THREE.PointLight(0x6a8aff, 3, 10, 1.2);
    moon.position.set(12.5, 2.4, 6.5);
    this.scene.add(moon);
    const p = this.apt.pts;
    this.player = new PlayerWalker(STYLES.arjun, p.frontDoor.x + 0.8, p.frontDoor.z, -Math.PI / 2);
    this.scene.add(this.player.human.root);
    this.camCtl = new FollowCamera(this.camera, Math.PI * 0.08, 6.5, 7.5, this.apt.walls);
    this.camCtl.update(0, this.player.x, this.player.z, true);
    this.ui.hud.setControls('WASD move · E interact · TAB phone · Q/R rotate camera');
    this.its = new Interactions(this.scene);
    this.its.add({
      id: 'envelope',
      x: 1.4,
      z: 2.3,
      y: 0.7,
      label: 'The envelope',
      radius: 1.6,
      enabled: () => !this.opened,
      highlight: () => true,
      onInteract: async () => {
        this.opened = true;
        this.apt.envelope.visible = false;
        await this.ending();
      },
    });
    this.its.add({ id: 'door', x: p.frontDoor.x, z: p.frontDoor.z, label: 'Front door', onInteract: () => this.say(M01.objects.doorNight) });
    Ambience.set('night', 0.6);
    void this.intro();
  }

  private async intro(): Promise<void> {
    await this.lock(async () => {
      this.ui.cine.setBlack(1);
      this.ui.hud.setVisible(false);
      await this.ui.cine.titleCard(M01.night.card, 1100);
      await this.ui.cine.toBlack(0, 900);
      this.ui.hud.setVisible(true);
    });
    this.ui.hud.toast("Maa's asleep. Quietly.");
    this.ui.hud.setObjective('Open the envelope (your bedroom)');
  }

  private async ending(): Promise<void> {
    this.ui.hud.setObjective(null);
    await this.cutscene(async () => {
      this.player.x = 1.4;
      this.player.z = 2.5;
      this.player.faceTo(1.4, 1.6);
      await this.ui.cine.showCard('', M01.night.note);
      await this.ui.dialogue.play(M01.night.afterNote);
      await wait(700);
      Sfx.vibrate();
    });
    this.ui.hud.setObjective('Answer the phone');
    await this.lock(async () => {
      await this.ui.phone.incomingCall('Unknown Number');
      this.ui.hud.setObjective(null);
      await this.ui.dialogue.play(M01.night.call);
      await this.ui.phone.endCall('Call disconnected');
      await this.ui.dialogue.play(M01.night.afterCall);
      await wait(600);
      await this.ui.cine.toBlack(1, 1200);
    });
    Engine.clear();
    showMissionComplete('MISSION 01 COMPLETED', 'THE ORDINARY LIFE', 'Next: Mission 02 — The Selection', () => location.reload());
  }

  tick(dt: number): void {
    this.apt.update(dt);
    this.player.update(dt, this.camCtl.yaw, this.canAct(), this.apt.collision);
    this.camCtl.update(dt, this.player.x, this.player.z);
    this.its.update(dt, this.player.x, this.player.z, this.canAct());
  }

  dispose(): void {
    Ambience.stop();
    super.dispose();
  }
}
