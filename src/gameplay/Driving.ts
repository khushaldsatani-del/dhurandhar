import * as THREE from 'three';
import { Input } from '@/engine/Input';
import type { City } from '@/world/delhiCity';
import { gpsRoute } from '@/world/delhiCity';
import type { Vehicle3D } from '@/world/vehicles';
import { BikePhysics, type VehicleSpec } from '@/gameplay/BikePhysics';
import { ChaseCamera } from '@/gameplay/ChaseCamera';
import { Traffic3D } from '@/gameplay/Traffic3D';
import { Pedestrians, Cows, RouteLine } from '@/gameplay/StreetLife';
import { EngineAudio } from '@/core/EngineAudio';
import { Radio } from '@/core/Radio';
import { Sfx } from '@/core/Sfx';
import { UI } from '@/ui/UI';

export type HitKind = 'wall' | 'car' | 'cow' | 'ped';

function rng(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Everything alive in the streets: traffic, pedestrians, cows, signals, the Metro. */
export class CityLife {
  readonly traffic: Traffic3D;
  readonly peds: Pedestrians;
  readonly cows: Cows;

  constructor(readonly city: City, start: { x: number; z: number }, opts: { traffic?: number; peds?: number } = {}) {
    const r = rng(42);
    this.traffic = new Traffic3D(city.group, city.signals, opts.traffic ?? 46, start, r);
    this.peds = new Pedestrians(city.group, city.sidewalks, r, opts.peds ?? 1 / 26);
    this.cows = new Cows(city.group, [
      [300, 366, 340, 374],
      [402, 210, 398, 160],
      [230, 248, 270, 252],
      [560, 118, 600, 122],
      [100, 440, 98, 430],
    ]);
  }

  /** Returns true if a pedestrian was hit by the player's vehicle this frame. */
  update(dt: number, px: number, pz: number, speed: number, horn: boolean, onFoot = false): boolean {
    this.city.update(dt);
    this.traffic.update(dt, { x: px, z: pz, speed: onFoot ? 0 : speed, radius: onFoot ? 0.4 : 0.6 });
    const hit = this.peds.update(dt, px, pz, onFoot ? 0 : speed, horn);
    this.cows.update(dt);
    return !!hit;
  }
}

/** GPS destination + route painted on the road + minimap path. */
export class Gps {
  private readonly line: RouteLine;
  private t = 0;
  dest: { x: number; z: number; node: string } | null = null;
  distance = 0;

  constructor(group: THREE.Group) {
    this.line = new RouteLine(group);
  }

  set(x: number, z: number, node: string): void {
    this.dest = { x, z, node };
    this.t = 0;
  }

  clear(): void {
    this.dest = null;
    this.line.set([]);
    UI.minimap.route = [];
    this.distance = 0;
  }

  update(dt: number, x: number, z: number): void {
    this.line.update(dt);
    if (!this.dest) return;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.5;
    const pts = gpsRoute(x, z, this.dest.x, this.dest.z, this.dest.node);
    this.line.set(pts.slice(1));
    UI.minimap.route = pts;
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    this.distance = len;
  }
}

/**
 * The player's vehicle: physics, model, camera, engine + tyre sound, radio, skid marks,
 * damage, collisions with the city / traffic / cows, potholes and speed breakers.
 */
export class Driving {
  phys: BikePhysics;
  model: Vehicle3D;
  readonly chase: ChaseCamera;
  private readonly engine = new EngineAudio();
  /** 1 = perfect, 0 = wrecked. */
  health = 1;
  /** How much damage hits do (missions can make the bike more fragile). */
  fragility = 1;
  onHit?: (impact: number, kind: HitKind) => void;
  private skids: THREE.Mesh[] = [];
  private skidIdx = 0;
  private bump = 0;
  private shake = 0;
  private lastHit = -10;
  private lastHazard = -10;
  private now = 0;
  private hornCool = 0;

  constructor(
    private readonly group: THREE.Object3D,
    private readonly cam: THREE.PerspectiveCamera,
    private readonly life: CityLife,
    phys: BikePhysics,
    model: Vehicle3D,
  ) {
    this.phys = phys;
    this.model = model;
    this.chase = new ChaseCamera(cam);
    for (let i = 0; i < 300; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.5), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.4, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      group.add(m);
      this.skids.push(m);
    }
    this.engine.start();
    Radio.onChange = (st, song) => UI.hud.radio(st.name, song);
    Radio.start();
  }

  get spec(): VehicleSpec {
    return this.phys.spec;
  }

  private lamp: THREE.SpotLight | null = null;
  private lampOn = false;
  /** Headlight beam on the player's vehicle (night / dusk). */
  setHeadlights(on: boolean): void {
    this.lampOn = on;
    if (!this.lamp) {
      this.lamp = new THREE.SpotLight(0xfff1d0, 0, 70, 0.5, 0.45, 1.2);
      this.lamp.castShadow = false;
    }
    this.attachLamp();
  }

  private attachLamp(): void {
    const l = this.lamp;
    if (!l) return;
    l.parent?.remove(l);
    l.target.parent?.remove(l.target);
    const car = this.spec.kind === 'car';
    l.position.set(0, car ? 0.9 : 1.0, car ? -2.2 : -0.9);
    l.target.position.set(0, 0, -25);
    this.model.root.add(l, l.target);
    l.intensity = this.lampOn ? 60 : 0;
  }

  /** Swap to another vehicle (e.g. getting into a car in free roam). */
  setVehicle(phys: BikePhysics, model: Vehicle3D): void {
    this.phys = phys;
    this.model = model;
    this.health = 1;
    this.attachLamp();
  }

  pause(): void {
    this.engine.stop();
    Radio.stop();
  }

  resume(): void {
    this.engine.start();
    Radio.start();
  }

  private skid(): void {
    const b = this.phys;
    const m = this.skids[this.skidIdx];
    this.skidIdx = (this.skidIdx + 1) % this.skids.length;
    const back = this.spec.kind === 'car' ? 1.3 : 0.7;
    const fx = -Math.sin(b.yaw);
    const fz = -Math.cos(b.yaw);
    m.position.set(b.x - fx * back, 0.05, b.z - fz * back);
    m.rotation.z = b.yaw;
    m.scale.x = this.spec.kind === 'car' ? 9 : 1;
    m.visible = true;
  }

  private hit(impact: number, kind: HitKind): void {
    if (this.now - this.lastHit < 0.5) return;
    this.lastHit = this.now;
    Sfx.bump();
    this.shake = Math.min(0.6, impact / 25);
    const base = this.spec.kind === 'bike' ? 0.022 : 0.012;
    const dmg = kind === 'ped' ? 0.02 : kind === 'cow' ? 0.04 : Math.max(0, impact - 3) * base;
    this.health = Math.max(0, this.health - dmg * this.fragility);
    this.onHit?.(impact, kind);
  }

  update(dt: number, active: boolean): void {
    this.now += dt;
    const b = this.phys;
    if (active) {
      if (Input.justPressed('KeyC')) UI.hud.toast(`Camera: ${this.chase.cycle()}`, 1000);
      if (Input.justPressed('KeyR')) Radio.next();
      if (Input.justPressed('KeyQ')) Radio.prev();
      if (Input.justPressed('KeyN')) Radio.nextSong();
    }
    const wrecked = this.health <= 0;
    const hit = b.step(
      dt,
      {
        throttle: active && !wrecked && Input.isDown('KeyW', 'ArrowUp'),
        brake: active && Input.isDown('KeyS', 'ArrowDown'),
        steer: active ? Input.axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']) : 0,
        handbrake: active && Input.isDown('Space'),
        boost: active && !wrecked && Input.isDown('ShiftLeft', 'ShiftRight'),
      },
      this.life.city.collision,
    );
    if (hit && hit.impact > 3) {
      b.knock(1, hit.impact > 12 ? 0.6 : 0);
      this.hit(hit.impact, 'wall');
    }
    const p = { x: b.x, z: b.z };
    const carHit = this.life.traffic.collide(p, b.radius);
    if (carHit) {
      const impact = Math.abs(b.v) + carHit.car.speed * 0.5;
      b.x = p.x;
      b.z = p.z;
      b.knock(this.spec.kind === 'car' ? 0.5 : 0.25, impact > 9 ? 0.7 : 0);
      this.hit(impact, 'car');
    }
    if (this.life.cows.collide(p, b.radius)) {
      b.x = p.x;
      b.z = p.z;
      b.knock(0.15, 0.4);
      this.hit(Math.abs(b.v), 'cow');
    }
    // Horn
    this.hornCool -= dt;
    if (active && Input.justPressed('KeyH') && this.hornCool <= 0) {
      Sfx.horn();
      this.hornCool = 0.3;
    }

    // Potholes / speed breakers (cars feel them less)
    const soft = this.spec.kind === 'car' ? 0.5 : 1;
    if (this.now - this.lastHazard > 0.8) {
      for (const ph of this.life.city.potholes) {
        if (Math.hypot(b.x - ph.x, b.z - ph.z) < 1.1 && Math.abs(b.v) > 5) {
          this.lastHazard = this.now;
          b.knock(1 - 0.22 * soft);
          this.bump = 0.25 * soft;
          Sfx.bump();
        }
      }
      for (const br of this.life.city.breakers) {
        if (Math.abs(b.x - br.x) < br.w / 2 && Math.abs(b.z - br.z) < br.d / 2 + 0.3 && Math.abs(b.v) > 3) {
          this.lastHazard = this.now;
          if (Math.abs(b.v) > 9) {
            b.knock(1 - 0.45 * soft);
            this.bump = 0.45 * soft;
            Sfx.bump();
            if (Math.abs(b.v) > 14) this.health = Math.max(0, this.health - 0.03 * this.fragility);
          } else this.bump = 0.12 * soft;
        }
      }
    }
    this.bump = Math.max(0, this.bump - dt * 1.6);
    this.shake = Math.max(0, this.shake - dt * 1.5);

    if ((Math.abs(b.slip) > 0.12 && Math.abs(b.v) > 8) || (Input.isDown('KeyS') && b.v > 14)) this.skid();

    // Model
    const m = this.model;
    const hop = Math.abs(Math.sin(this.bump * 12)) * this.bump * 0.6;
    m.root.position.set(b.x, hop, b.z);
    m.root.rotation.y = b.yaw;
    if (m.lean) m.lean.rotation.z = -b.lean;
    else m.root.rotation.z = -b.lean;
    if (m.fork) m.fork.rotation.y = -b.steer * (0.5 - Math.min(0.45, Math.abs(b.v) / 40));
    for (const w of m.wheels) w.rotation.x -= (b.v * dt) / m.wheelRadius;

    // Camera
    this.chase.update(dt, b.x, b.z, b.yaw, b.v, this.spec.lean ? b.lean : 0, hop, this.spec.kind === 'car' ? 1.6 : 1);
    if (this.shake > 0) this.cam.position.add(new THREE.Vector3((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake));

    // Audio + HUD
    const g = b.gear;
    this.engine.update(g.rpm, b.throttle01, Math.min(1, Math.abs(b.slip) * 3), b.boosting);
    UI.speedo.draw(b.kmh, b.v < -0.3 ? 'R' : b.kmh < 1 ? 'N' : String(g.n), b.boostTank, b.boosting);
  }

  dispose(): void {
    this.engine.stop();
    Radio.stop();
    for (const s of this.skids) this.group.remove(s);
  }
}
