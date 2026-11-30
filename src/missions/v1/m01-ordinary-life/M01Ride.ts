import * as THREE from 'three';
import { Scene3D } from '@/engine/Scene3D';
import { Engine } from '@/engine/Engine';
import { Input } from '@/engine/Input';
import { buildDelhiCity, gpsRoute, PLACES, type City } from '@/world/delhiCity';
import { setupEnv, type Env } from '@/world/env';
import { makeBike, type Vehicle3D } from '@/world/vehicles';
import { BikePhysics } from '@/gameplay/BikePhysics';
import { ChaseCamera } from '@/gameplay/ChaseCamera';
import { Traffic3D } from '@/gameplay/Traffic3D';
import { Pedestrians, Cows, RouteLine } from '@/gameplay/StreetLife';
import { EngineAudio } from '@/core/EngineAudio';
import { Sfx } from '@/core/Sfx';
import { Voice } from '@/core/Voice';
import { displayText, willSpeak } from '@/ui/DialogueBox';
import { resolveLine, type Line } from '@/systems/dialogue/types';
import { M01 } from '@/data/dialogue/v1/m01';

function rng(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/**
 * Scene 1.3b — the ride to the office in 3D.
 * Chase camera (C cycles: chase / far / helmet), GTA-style GPS (minimap + purple route on the road, M = full map),
 * bicycle-model steering, boost, drift, horn, reactive traffic, pedestrians, cows, potholes and speed breakers.
 */
export class M01Ride extends Scene3D {
  private city!: City;
  private env!: Env;
  private bike!: BikePhysics;
  private model!: Vehicle3D;
  private chase!: ChaseCamera;
  private traffic!: Traffic3D;
  private peds!: Pedestrians;
  private cows!: Cows;
  private route!: RouteLine;
  private engine = new EngineAudio();
  private ring!: THREE.Mesh;
  private skids: THREE.Mesh[] = [];
  private skidIdx = 0;
  private routeTimer = 0;
  private routeLen = 0;
  private style = 0;
  private driftT = 0;
  private bump = 0;
  private shake = 0;
  private lastYell = -10;
  private lastHit = -10;
  private lastHazard = -10;
  private called = false;
  private callActive = false;
  private arrived = false;
  private cowLine = false;
  private now = 0;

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
    this.bike = new BikePhysics(start.x, start.z, 0);
    this.model = makeBike(true);
    this.model.root.traverse((o) => (o.castShadow = true));
    this.scene.add(this.model.root);
    this.chase = new ChaseCamera(this.camera);

    const r = rng(42);
    this.traffic = new Traffic3D(this.city.group, this.city.signals, 46, { x: start.x, z: start.z }, r);
    this.traffic.onHonk = (x, z) => {
      if (Math.hypot(x - this.bike.x, z - this.bike.z) < 30) Sfx.horn();
    };
    this.traffic.onNearMiss = () => this.addStyle(50, 'CLOSE CALL!');
    this.peds = new Pedestrians(this.city.group, this.city.sidewalks, r, 1 / 26);
    this.cows = new Cows(this.city.group, [
      [300, 366, 340, 374],
      [402, 210, 398, 160],
      [230, 248, 270, 252],
      [560, 118, 600, 122],
      [100, 440, 98, 430],
    ]);
    this.route = new RouteLine(this.city.group);

    // Destination checkpoint (GTA-style glowing cylinder)
    this.ring = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 2.5, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    this.ring.position.set(PLACES.parking.x, 1.25, PLACES.parking.z);
    this.scene.add(this.ring);

    for (let i = 0; i < 400; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.5), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.4, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      this.scene.add(m);
      this.skids.push(m);
    }

    const mm = this.ui.minimap;
    mm.roads = this.city.mapRoads;
    mm.areas = this.city.mapAreas;
    mm.blips = [{ x: PLACES.parking.x, z: PLACES.parking.z, color: '#ffd23c' }];
    mm.show(true);
    this.ui.speedo.show(true);
    this.ui.speedo.setStyle(0);
    this.ui.hud.setControls('W gas · S brake · A/D steer · SPACE handbrake · SHIFT boost · H horn · C camera · M map');
    this.engine.start();
    this.updateRoute();
    void this.intro();
  }

  private async intro(): Promise<void> {
    this.ui.cine.setBlack(1);
    await this.ui.cine.toBlack(0, 900);
    this.ui.hud.setObjective('Ride to the office (follow the purple GPS route)');
    this.ui.hud.toast('Shanti Nagar → Suraksha Insurance Co. · SHIFT boost · SPACE drift · C camera');
  }

  private updateRoute(): void {
    const pts = gpsRoute(this.bike.x, this.bike.z, PLACES.parking.x, PLACES.parking.z, 'N9');
    this.route.set(pts.slice(1));
    this.ui.minimap.route = pts;
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    this.routeLen = len;
  }

  private addStyle(points: number, label: string): void {
    this.style += points;
    this.ui.speedo.setStyle(this.style);
    this.ui.speedo.popup(`${label} +${points}`, window.innerWidth / 2, window.innerHeight * 0.42);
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

  private crash(impact: number, kind: 'wall' | 'car' | 'cow' | 'ped'): void {
    if (this.now - this.lastHit < 0.5) return;
    this.lastHit = this.now;
    Sfx.bump();
    this.shake = Math.min(0.6, impact / 25);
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

  private skid(): void {
    const m = this.skids[this.skidIdx];
    this.skidIdx = (this.skidIdx + 1) % this.skids.length;
    const fx = -Math.sin(this.bike.yaw);
    const fz = -Math.cos(this.bike.yaw);
    m.position.set(this.bike.x - fx * 0.7, 0.05, this.bike.z - fz * 0.7);
    m.rotation.z = this.bike.yaw;
    m.visible = true;
  }

  tick(dt: number): void {
    this.now += dt;
    const b = this.bike;
    const active = this.canAct() && !this.arrived;
    if (Input.justPressed('KeyC')) this.ui.hud.toast(`Camera: ${this.chase.cycle()}`, 1000);
    if (Input.justPressed('KeyM')) this.ui.minimap.toggleBig();

    // Physics
    const hit = b.step(
      dt,
      {
        throttle: active && Input.isDown('KeyW', 'ArrowUp'),
        brake: active && Input.isDown('KeyS', 'ArrowDown'),
        steer: active ? Input.axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']) : 0,
        handbrake: active && Input.isDown('Space'),
        boost: active && Input.isDown('ShiftLeft', 'ShiftRight'),
      },
      this.city.collision,
    );
    if (hit && hit.impact > 3) {
      b.knock(1, hit.impact > 12 ? 0.6 : 0);
      this.crash(hit.impact, 'wall');
    }
    const p = { x: b.x, z: b.z };
    const carHit = this.traffic.collide(p, 0.6);
    if (carHit) {
      const impact = Math.abs(b.v) + carHit.car.speed * 0.5;
      b.x = p.x;
      b.z = p.z;
      b.knock(0.25, impact > 9 ? 0.7 : 0);
      this.crash(impact, 'car');
    }
    if (this.cows.collide(p, 0.6)) {
      b.x = p.x;
      b.z = p.z;
      b.knock(0.15, 0.4);
      this.crash(Math.abs(b.v), 'cow');
    }

    // World
    this.city.update(dt);
    this.traffic.update(dt, { x: b.x, z: b.z, speed: Math.abs(b.v), radius: 0.6 });
    const pedHit = this.peds.update(dt, b.x, b.z, Math.abs(b.v), Input.justPressed('KeyH'));
    if (pedHit) {
      b.knock(0.45);
      this.crash(Math.abs(b.v), 'ped');
    }
    this.cows.update(dt);
    if (Input.justPressed('KeyH')) Sfx.horn();

    // Hazards
    if (this.now - this.lastHazard > 0.8) {
      for (const ph of this.city.potholes) {
        if (Math.hypot(b.x - ph.x, b.z - ph.z) < 1.1 && Math.abs(b.v) > 5) {
          this.lastHazard = this.now;
          b.knock(0.78);
          this.bump = 0.25;
          Sfx.bump();
          this.yell(M01.pothole, true);
        }
      }
      for (const br of this.city.breakers) {
        if (Math.abs(b.x - br.x) < br.w / 2 && Math.abs(b.z - br.z) < br.d / 2 + 0.3 && Math.abs(b.v) > 3) {
          this.lastHazard = this.now;
          if (Math.abs(b.v) > 9) {
            b.knock(0.55);
            this.bump = 0.45;
            Sfx.bump();
          } else this.bump = 0.12;
        }
      }
    }
    this.bump = Math.max(0, this.bump - dt * 1.6);
    this.shake = Math.max(0, this.shake - dt * 1.5);

    // Drift style + skid marks
    if (Math.abs(b.slip) > 0.12 && Math.abs(b.v) > 8) {
      this.skid();
      this.driftT += dt;
      if (this.driftT > 0.5) {
        this.driftT = 0;
        this.addStyle(15, 'DRIFT');
      }
    } else this.driftT = 0;
    if (Input.isDown('KeyS') && b.v > 14) this.skid();

    // Model
    const m = this.model;
    const hop = Math.abs(Math.sin(this.bump * 12)) * this.bump * 0.6;
    m.root.position.set(b.x, hop, b.z);
    m.root.rotation.y = b.yaw;
    m.lean!.rotation.z = -b.lean;
    m.fork!.rotation.y = -b.steer * (0.5 - Math.min(0.45, Math.abs(b.v) / 40));
    for (const w of m.wheels) w.rotation.x -= (b.v * dt) / m.wheelRadius;

    // Camera
    this.chase.update(dt, b.x, b.z, b.yaw, b.v, b.lean, hop);
    if (this.shake > 0) this.camera.position.add(new THREE.Vector3((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake));
    this.env.follow(b.x, b.z);

    // Audio + HUD
    const g = b.gear;
    this.engine.update(g.rpm, b.throttle01, Math.min(1, Math.abs(b.slip) * 3), b.boosting);
    this.ui.speedo.draw(b.kmh, b.v < -0.3 ? 'R' : b.kmh < 1 ? 'N' : String(g.n), b.boostTank, b.boosting);
    this.routeTimer -= dt;
    if (this.routeTimer <= 0) {
      this.routeTimer = 0.5;
      this.updateRoute();
    }
    this.route.update(dt);
    this.ui.minimap.update(b.x, b.z, -b.yaw, this.routeLen);
    (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(this.now * 4) * 0.1;

    // Story beats
    if (!this.called && b.z < 385) void this.hamzaCalls();
    if (!this.arrived && Math.hypot(b.x - PLACES.parking.x, b.z - PLACES.parking.z) < 3.2) void this.arrive();
  }

  private async hamzaCalls(): Promise<void> {
    this.called = true;
    this.callActive = true;
    const ms = M01.hamzaCall.reduce((s, l) => s + 1200 + l.text.length * 55, 0);
    this.ui.phone.earpiece('Hamza', ms);
    await this.ui.dialogue.playAuto(M01.hamzaCall);
    Sfx.hangup();
    this.callActive = false;
  }

  private async arrive(): Promise<void> {
    this.arrived = true;
    this.ui.hud.setObjective(null);
    this.ui.hud.toast(`Parked at Suraksha Insurance Co. · Style ${this.style}`);
    await this.lock(async () => {
      await this.until(() => {
        this.bike.v *= 0.9;
        return Math.abs(this.bike.v) < 0.2;
      });
      await Engine.goTo('M01Office');
    });
  }

  dispose(): void {
    this.engine.stop();
    super.dispose();
  }
}
