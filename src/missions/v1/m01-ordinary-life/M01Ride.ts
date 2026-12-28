import * as THREE from 'three';
import { Scene3D } from '@/engine/Scene3D';
import { Engine } from '@/engine/Engine';
import { Input } from '@/engine/Input';
import { wait } from '@/engine/Tween';
import { buildDelhiCity, PLACES, type City } from '@/world/delhiCity';
import { setupEnv, type Env } from '@/world/env';
import { makeBike } from '@/world/vehicles';
import { BikePhysics, BIKE } from '@/gameplay/BikePhysics';
import { CityLife, Driving, Gps, type HitKind } from '@/gameplay/Driving';
import { Snatcher } from '@/gameplay/Snatcher';
import { Ambience } from '@/core/Ambience';
import { Radio } from '@/core/Radio';
import { Sfx } from '@/core/Sfx';
import { Voice } from '@/core/Voice';
import { GameState } from '@/core/GameState';
import { displayText, willSpeak } from '@/ui/DialogueBox';
import { showMissionResult } from '@/ui/Menus';
import { resolveLine, type Line } from '@/systems/dialogue/types';
import { M01 } from '@/data/dialogue/v1/m01';

type Phase = 'ride' | 'chase' | 'caught' | 'late' | 'arrived' | 'failed';

/**
 * Scene 1.3b — the ride to the office:
 *   • get to the office before Bhalla (late is a story consequence, never a game over)
 *   • crashes damage the bike; a wreck respawns you at the last auto-checkpoint
 *   • a chain-snatcher strikes on the Main Road: chase him down and ram him off his scooter
 *     (if he gets away the story simply goes on)
 */
export class M01Ride extends Scene3D {
  private city!: City;
  private env!: Env;
  private life!: CityLife;
  private drive!: Driving;
  private gps!: Gps;
  private ring!: THREE.Mesh;
  private snatcher: Snatcher | null = null;
  private phase: Phase = 'ride';
  private timeLeft = 210;
  private late = false;
  private cpTimer = 0;
  private farFor = 0;
  private called = false;
  private callActive = false;
  private now = 0;
  private lastYell = -10;
  private cp = { x: 0, z: 0, yaw: 0, health: 1 };
  private cowLine = false;

  constructor() {
    super('M01Ride');
  }

  enter(): void {
    this.phoneEnabled = false;
    this.city = buildDelhiCity();
    this.scene.add(this.city.group);
    this.env = setupEnv(this.scene, 'morning', 60);
    this.camera.far = 1400;
    const start = PLACES.bikeStart;
    this.life = new CityLife(this.city, start);
    const model = makeBike(true);
    model.root.traverse((o) => (o.castShadow = true));
    this.scene.add(model.root);
    this.drive = new Driving(this.scene, this.camera, this.life, new BikePhysics(start.x, start.z, 0, BIKE), model);
    this.drive.onHit = (impact, kind) => this.onHit(impact, kind);
    this.life.traffic.onHonk = (x, z) => {
      if (Math.hypot(x - this.drive.phys.x, z - this.drive.phys.z) < 30) Sfx.horn();
    };
    this.gps = new Gps(this.city.group);
    this.gps.set(PLACES.parking.x, PLACES.parking.z, 'N9');

    this.ring = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 2.5, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    this.ring.position.set(PLACES.parking.x, 1.25, PLACES.parking.z);
    this.scene.add(this.ring);

    const mm = this.ui.minimap;
    mm.roads = this.city.mapRoads;
    mm.areas = this.city.mapAreas;
    mm.show(true);
    this.ui.speedo.show(true);
    this.ui.speedo.setStyle(0);
    this.ui.hud.setControls('W gas · S brake · A/D steer · SPACE handbrake · SHIFT boost · H horn · C camera · M map · Q/R radio · N next song');
    Ambience.set('street', 0.6);
    void this.intro();
  }

  private async intro(): Promise<void> {
    await this.lock(async () => {
      this.ui.cine.setBlack(1);
      await this.ui.cine.toBlack(0, 900);
    });
    this.ui.hud.setObjective('Reach the office before Bhalla does (follow the GPS)');
    this.ui.hud.toast('Bhalla walks in at 10:00 sharp. Follow the yellow GPS line. M opens the map.', 3500);
    this.saveCheckpoint();
  }

  private yell(lines: Line[], force = false): void {
    if (!force && this.now - this.lastYell < 2.2) return;
    this.lastYell = this.now;
    const line = resolveLine(lines[Math.floor(Math.random() * lines.length)]);
    const speak = willSpeak(line) && !this.callActive;
    if (speak) Voice.speak(line);
    const shown = displayText(line, speak);
    if (shown) this.ui.hud.toast(`"${shown}"`, 1600);
  }

  private onHit(impact: number, kind: HitKind): void {
    if (kind === 'cow') {
      Sfx.moo();
      if (!this.cowLine) {
        this.cowLine = true;
        this.yell(M01.cow, true);
      }
      return;
    }
    if (kind === 'ped') return this.yell(M01.pedestrianYells, true);
    if (impact > 5) {
      this.yell(M01.crashYells, true);
      if (kind === 'car') {
        Sfx.horn();
        setTimeout(() => this.yell(M01.driverYells, true), 1000);
      }
    }
  }

  private saveCheckpoint(): void {
    const b = this.drive.phys;
    this.cp = { x: b.x, z: b.z, yaw: b.yaw, health: Math.max(0.5, this.drive.health) };
  }

  /** Wrecked bike: short fade and respawn at the last checkpoint (no restart from scratch). */
  private async fail(reason: string): Promise<void> {
    if (this.phase === 'failed') return;
    const was = this.phase;
    this.phase = 'failed';
    Radio.duck(true);
    await this.lock(async () => {
      this.ui.hud.toast(reason, 1800);
      await this.ui.cine.toBlack(1, 500);
      const b = this.drive.phys;
      const c = this.cp;
      b.x = c.x;
      b.z = c.z;
      b.yaw = c.yaw;
      b.v = 0;
      b.stunned = 0;
      this.drive.health = Math.max(0.6, c.health);
      if (was === 'chase') this.snatcher?.reset(c.x + 30, 367.5, -Math.PI / 2, 0);
      this.farFor = 0;
      this.phase = was === 'chase' ? 'chase' : 'ride';
      this.drive.update(0.016, false);
      await this.ui.cine.toBlack(0, 500);
      Radio.duck(false);
      this.ui.hud.toast('Back on the road (checkpoint)', 1400);
    });
  }

  /** Snatcher outran us: no game over, he just gets away and the day goes on. */
  private async escaped(): Promise<void> {
    this.phase = 'caught';
    this.snatcher?.dispose(this.city.group);
    this.snatcher = null;
    this.ui.minimap.blips = [];
    GameState.setFlag('v1_m01_snatcher_escaped', true);
    this.ui.hud.toast('He vanished into the market lanes. The aunty will have to file a report.', 3200);
    await wait(1500);
    this.phase = 'ride';
    this.saveCheckpoint();
    this.gps.set(PLACES.parking.x, PLACES.parking.z, 'N9');
    this.ui.hud.setObjective('Get to the office');
  }

  private startChase(): void {
    this.phase = 'chase';
    const b = this.drive.phys;
    this.saveCheckpoint();
    this.snatcher = new Snatcher(this.city.group, b.x + 30, 367.5);
    this.gps.clear();
    this.ui.hud.setObjective('Catch the chain-snatcher! Ram him off his scooter.');
    Radio.duck(true);
    void this.ui.dialogue.playAuto(M01.snatch).then(() => Radio.duck(false));
  }

  private async caught(): Promise<void> {
    this.phase = 'caught';
    this.snatcher?.fall();
    await this.cutscene(async () => {
      await this.until(() => {
        this.drive.phys.v *= 0.85;
        return Math.abs(this.drive.phys.v) < 0.3;
      });
      Radio.duck(true);
      await this.ui.dialogue.play(M01.caught);
      Radio.duck(false);
    });
    if (this.snatcher) {
      this.snatcher.dispose(this.city.group);
      this.snatcher = null;
    }
    GameState.setFlag('v1_m01_caught_snatcher', true);
    this.ui.minimap.blips = [];
    this.ui.phone.notify('Unknown Number', 'Nice reflexes, Mr. Rathore.');
    await wait(1800);
    void this.say(M01.observed);
    this.timeLeft += 40;
    this.phase = 'ride';
    this.gps.set(PLACES.parking.x, PLACES.parking.z, 'N9');
    this.ui.hud.setObjective('Get to the office! (+40 s for the good deed)');
  }

  tick(dt: number): void {
    this.now += dt;
    const b = this.drive.phys;
    const playing = this.phase === 'ride' || this.phase === 'chase';
    const active = this.canAct() && playing;
    if (Input.justPressed('KeyM')) this.ui.minimap.toggleBig();

    this.drive.update(dt, active);
    const pedHit = this.life.update(dt, b.x, b.z, Math.abs(b.v), Input.justPressed('KeyH'));
    if (pedHit) {
      b.knock(0.45);
      this.onHit(Math.abs(b.v), 'ped');
    }
    this.env.follow(b.x, b.z);
    this.gps.update(dt, b.x, b.z);
    this.ui.minimap.update(b.x, b.z, -b.yaw, this.gps.dest ? this.gps.distance : undefined);
    (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(this.now * 4) * 0.1;

    // Mission rules
    if (playing && this.canAct()) {
      if (this.phase === 'ride') this.timeLeft -= dt;
      this.ui.hud.mission(this.phase === 'chase' || this.late ? null : Math.max(0, this.timeLeft), this.drive.health);
      if (this.drive.health <= 0) void this.fail('Bike wrecked. Respawning…');
      else if (this.timeLeft <= 0 && !this.late) {
        this.late = true;
        this.ui.hud.toast("10:00. Bhalla's in. You're officially late — no rush now, just get there.", 3500);
      }
      // auto-checkpoint every 15 s while riding cleanly
      this.cpTimer += dt;
      if (this.phase === 'ride' && this.cpTimer > 15 && this.drive.health > 0.3 && Math.abs(b.v) > 2) {
        this.cpTimer = 0;
        this.saveCheckpoint();
      }
    }

    // Story beats
    if (!this.called && b.z < 385) void this.hamzaCalls();
    if (this.phase === 'ride' && !this.snatcher && !GameState.hasFlag('v1_m01_caught_snatcher') && b.z > 355 && b.z < 385 && b.x > 170 && b.x < 330 && !this.callActive && this.called) this.startChase();

    if (this.phase === 'chase' && this.snatcher) {
      const s = this.snatcher;
      s.update(dt, b.x, b.z);
      this.ui.minimap.blips = [{ x: s.x, z: s.z, color: '#ff3030' }];
      const d = Math.hypot(s.x - b.x, s.z - b.z);
      this.ui.hud.setObjective(`Catch the chain-snatcher! Ram him off his scooter.\nDistance: ${Math.round(d)} m`, true);
      if (d < 3.2 && Math.abs(b.v) > 2) void this.caught();
      else if (d < 25 && Math.random() < dt * 0.25) this.yell(M01.snatchClose);
      this.farFor = d > 150 ? this.farFor + dt : 0;
      if (this.farFor > 8) void this.escaped();
    } else if (this.phase === 'ride') {
      this.ui.minimap.blips = [{ x: PLACES.parking.x, z: PLACES.parking.z, color: '#ffd23c' }];
    }

    if (this.phase === 'ride' && Math.hypot(b.x - PLACES.parking.x, b.z - PLACES.parking.z) < 3.2) void this.arrive();
  }

  private async hamzaCalls(): Promise<void> {
    this.called = true;
    this.callActive = true;
    Radio.duck(true);
    const ms = M01.hamzaCall.reduce((s, l) => s + 1200 + l.text.length * 55, 0);
    this.ui.phone.earpiece('Hamza', ms);
    await this.ui.dialogue.playAuto(M01.hamzaCall);
    Sfx.hangup();
    Radio.duck(false);
    this.callActive = false;
  }

  private async arrive(): Promise<void> {
    this.phase = 'arrived';
    this.ui.hud.setObjective(null);
    this.ui.hud.mission(null, null);
    await this.lock(async () => {
      await this.until(() => {
        this.drive.phys.v *= 0.9;
        return Math.abs(this.drive.phys.v) < 0.2;
      });
      const secs = Math.max(0, Math.round(this.timeLeft));
      const caught = GameState.hasFlag('v1_m01_caught_snatcher');
      if (this.late) await showMissionResult('pass', 'MADE IT (LATE)', `Bhalla saw you walk in. Bike condition: ${Math.round(this.drive.health * 100)}%.`);
      else await showMissionResult('pass', 'ON TIME', `With ${secs} seconds to spare.${caught ? ' And a snatcher off the streets.' : ''} Bike condition: ${Math.round(this.drive.health * 100)}%.`);
      GameState.setFlag('v1_m01_ride_time_left', secs);
      GameState.setFlag('v1_m01_late', this.late);
      await Engine.goTo('M01Office');
    });
  }

  dispose(): void {
    this.drive.dispose();
    Ambience.stop();
    super.dispose();
  }
}
