import Phaser from 'phaser';
import { WorldScene } from '@/core/WorldScene';
import { Walker } from '@/systems/Walker';
import { buildDelhiApartment } from '@/maps/delhiApartment';
import { GameState } from '@/core/GameState';
import { Sfx } from '@/core/Sfx';
import { wait, tweenAsync } from '@/core/async';
import { DEPTH } from '@/core/constants';
import { M01, M01_PHONE } from '@/data/dialogue/v1/m01';

/** Scenes 1.2 + 1.3 — Wake up, explore the flat, get dressed, breakfast with Maa, leave for work. */
export class M01Apartment extends WorldScene {
  private player!: Walker;
  private alarmOff = false;
  private dressed = false;
  private breakfastDone = false;

  constructor() {
    super('M01Apartment');
  }

  create(): void {
    this.initWorld();
    this.alarmOff = false;
    this.dressed = false;
    this.breakfastDone = false;
    this.phoneThreads = [];

    const { map, points: p, doorBlocker } = buildDelhiApartment(this);
    const anita = this.physics.add.staticImage(p.stove.x, p.stove.y - 6, 'anita').setRotation(-Math.PI / 2).setDepth(DEPTH.actors);
    map.solids.add(anita);

    this.player = new Walker(this, p.spawnBed.x, p.spawnBed.y, 'arjun-casual', () => this.canAct());
    this.player.sprite.setRotation(-Math.PI / 2);
    this.physics.add.collider(this.player.sprite, map.solids);
    this.hud.setControls('WASD / arrows: move · E: interact · TAB: phone');

    const it = this.interactions;
    const once = (key: string, d: Parameters<WorldScene['say']>[0]) => async () => {
      await this.say(d);
      if (key === 'photos') GameState.setFlag('v1_m01_photos_seen', true);
    };

    it.add({
      id: 'alarm',
      x: p.sideTable.x,
      y: p.sideTable.y,
      label: () => (this.alarmOff ? 'Phone · Messages' : 'Phone · Stop the alarm'),
      highlight: () => !this.alarmOff,
      onInteract: async () => {
        if (!this.alarmOff) {
          this.alarmOff = true;
          this.alarmTimer?.remove();
          this.phoneThreads = M01_PHONE;
          this.phone.notify('Hamza', 'Bhai aaj late mat aana…');
          await this.say(M01.objects.alarmOff);
          this.hud.toast('TAB: open the phone any time');
          this.updateObjective();
        } else {
          await this.lock(() => this.phone.browse(this.phoneThreads));
        }
      },
    });
    it.add({
      id: 'wardrobe',
      x: p.wardrobe.x,
      y: p.wardrobe.y,
      label: 'Wardrobe · Change clothes',
      enabled: () => this.alarmOff,
      highlight: () => !this.dressed,
      onInteract: async () => {
        await this.lock(async () => {
          await this.cine.toBlack(1, 300);
          this.player.sprite.setTexture('arjun');
          this.dressed = true;
          await wait(this, 300);
          await this.cine.toBlack(0, 300);
        });
        await this.say(M01.objects.wardrobe);
        this.updateObjective();
      },
    });
    it.add({ id: 'mirror', x: p.mirror.x, y: p.mirror.y, label: 'Mirror', enabled: () => this.alarmOff, onInteract: once('mirror', M01.objects.mirror) });
    it.add({ id: 'sink', x: p.sink.x + 60, y: p.sink.y, label: 'Sink · Freshen up', enabled: () => this.alarmOff, onInteract: once('sink', M01.objects.sink) });
    it.add({ id: 'fridge', x: p.fridge.x, y: p.fridge.y + 10, label: 'Fridge', enabled: () => this.alarmOff, onInteract: once('fridge', M01.objects.fridge) });
    it.add({ id: 'laptop', x: p.laptop.x, y: p.laptop.y, label: 'Laptop', enabled: () => this.alarmOff, onInteract: once('laptop', M01.objects.laptop) });
    it.add({ id: 'photos', x: p.photos.x, y: p.photos.y, label: 'Family photographs', enabled: () => this.alarmOff, onInteract: once('photos', M01.objects.photos) });
    it.add({ id: 'balcony', x: p.balcony.x, y: p.balcony.y, label: 'Balcony · Look at the city', radius: 70, enabled: () => this.alarmOff, onInteract: once('balcony', M01.objects.balcony) });
    it.add({ id: 'tv', x: p.tv.x, y: p.tv.y - 20, label: 'Television', enabled: () => this.alarmOff && !this.breakfastDone, onInteract: once('tv', M01.objects.tvAlone) });
    it.add({
      id: 'anita',
      x: p.stove.x,
      y: p.stove.y + 40,
      radius: 70,
      label: 'Maa · Breakfast',
      enabled: () => this.alarmOff && !this.breakfastDone,
      highlight: () => this.alarmOff && !this.breakfastDone,
      onInteract: () => this.breakfast(p.dining),
    });
    it.add({
      id: 'door',
      x: p.frontDoor.x,
      y: p.frontDoor.y,
      label: 'Front door · Leave for work',
      enabled: () => this.alarmOff,
      highlight: () => this.dressed && this.breakfastDone,
      onInteract: async () => {
        if (!this.breakfastDone) return this.say(M01.objects.doorNoBreakfast);
        if (!this.dressed) return this.say(M01.objects.doorNoClothes);
        doorBlocker.destroy();
        this.hud.setObjective(null);
        await this.goTo('M01Ride');
      },
    });

    void this.intro();
  }

  private alarmTimer?: Phaser.Time.TimerEvent;

  private async intro(): Promise<void> {
    await this.lock(async () => {
      this.cine.setBlack(1);
      this.hud.setVisible(false);
      this.alarmTimer = this.time.addEvent({ delay: 1600, loop: true, callback: () => Sfx.vibrate() });
      Sfx.vibrate();
      await wait(this, 600);
      await this.cine.toBlack(0, 1200);
      await this.cine.letterbox(true, 300);
      await this.dialogue.play(M01.wakeUp);
      await this.cine.letterbox(false, 300);
      this.hud.setVisible(true);
    });
    this.updateObjective();
  }

  private updateObjective(): void {
    if (!this.alarmOff) return this.hud.setObjective('Stop the alarm (phone on the side table)');
    if (!this.dressed || !this.breakfastDone) {
      const c = (done: boolean): string => (done ? '☑' : '☐');
      return this.hud.setObjective(`Get ready for work\n${c(this.dressed)} Change clothes (wardrobe)\n${c(this.breakfastDone)} Breakfast with Maa (kitchen)`);
    }
    this.hud.setObjective('Leave for work (front door)');
  }

  private async breakfast(table: Phaser.Math.Vector2): Promise<void> {
    await this.cutscene(async () => {
      const s = this.player.sprite;
      await tweenAsync(this, { targets: s, x: table.x - 20, y: table.y + 40, duration: 600 });
      s.setRotation(-Math.PI / 2);
      await this.dialogue.play(M01.breakfast);
    });
    this.breakfastDone = true;
    this.updateObjective();
  }

  update(): void {
    this.player.update();
    this.interactions.update(this.player.sprite.x, this.player.sprite.y);
  }
}
