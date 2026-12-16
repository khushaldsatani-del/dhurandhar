import { Scene3D } from '@/engine/Scene3D';
import { Engine } from '@/engine/Engine';
import { Input } from '@/engine/Input';
import { buildDelhiCity, nearestOnRoads, PLACES, type City } from '@/world/delhiCity';
import { setupEnv, type Env, type TimeOfDay } from '@/world/env';
import { makeBike, makeCar, type Vehicle3D } from '@/world/vehicles';
import { Human, STYLES } from '@/world/humans';
import { BikePhysics, BIKE, CAR } from '@/gameplay/BikePhysics';
import { CityLife, Driving, Gps } from '@/gameplay/Driving';
import { PlayerWalker, ThirdPersonCamera } from '@/gameplay/OnFoot';
import { Ambience } from '@/core/Ambience';
import { Sfx } from '@/core/Sfx';

interface Parked {
  phys: BikePhysics;
  model: Vehicle3D;
  driver?: Human;
  name: string;
}

const TIMES: TimeOfDay[] = ['morning', 'noon', 'dusk', 'night'];

/**
 * Free roam: walk anywhere in Delhi, hop on Arjun's bike or into parked cars (F),
 * set a waypoint on the map (M + click), radio in every vehicle, change time of day (K).
 */
export class FreeRoam extends Scene3D {
  private city!: City;
  private env!: Env;
  private life!: CityLife;
  private gps!: Gps;
  private walker!: PlayerWalker;
  private tpc!: ThirdPersonCamera;
  private drive: Driving | null = null;
  private inside: Parked | null = null;
  private parked: Parked[] = [];
  private timeIdx = 0;
  private escAt = -10;
  private now = 0;

  constructor() {
    super('FreeRoam');
    this.checkpoint = false;
  }

  enter(): void {
    this.phoneEnabled = false;
    this.city = buildDelhiCity();
    this.scene.add(this.city.group);
    this.env = setupEnv(this.scene, 'morning', 60);
    this.camera.far = 1400;
    const s = PLACES.bikeStart;
    this.life = new CityLife(this.city, s, { traffic: 52, peds: 1 / 22 });
    this.life.traffic.onHonk = (x, z) => {
      if (Math.hypot(x - this.px, z - this.pz) < 30) Sfx.horn();
    };
    this.gps = new Gps(this.city.group);

    // Arjun's bike + parked cars around the city
    const spots: [number, number, number, 'bike' | 'hatch' | 'sedan' | 'suv' | 'taxi', number, string][] = [
      [s.x, s.z, 0, 'bike', 0xb02222, "Arjun's bike"],
      [112, 488, Math.PI / 2, 'hatch', 0xe8e8e8, 'White hatchback'],
      [240, 386, Math.PI / 2, 'sedan', 0x2e5fb8, 'Blue sedan'],
      [262, 386, Math.PI / 2, 'suv', 0x1a1a1a, 'Black SUV'],
      [710, 144, 0, 'sedan', 0xb82e2e, 'Red sedan'],
      [745, 144, 0, 'taxi', 0xf2d23c, 'Taxi'],
      [655, 300, 0, 'hatch', 0x3a8a5a, 'Green hatchback'],
    ];
    for (const [x, z, yaw, kind, color, name] of spots) {
      const model = kind === 'bike' ? makeBike(false) : makeCar(kind, color);
      model.root.traverse((o) => (o.castShadow = true));
      model.root.position.set(x, 0, z);
      model.root.rotation.y = yaw;
      this.scene.add(model.root);
      const phys = new BikePhysics(x, z, yaw, kind === 'bike' ? BIKE : CAR);
      this.parked.push({ phys, model, name });
      this.city.collision.addRect(x, z, kind === 'bike' ? 0.6 : 1.9, kind === 'bike' ? 0.6 : 1.9, 'parked');
    }

    this.walker = new PlayerWalker(STYLES.arjun, s.x + 2, s.z + 2, 0);
    this.scene.add(this.walker.human.root);
    this.tpc = new ThirdPersonCamera(this.camera, Engine.renderer.domElement, 0);
    this.tpc.update(0, this.walker.x, this.walker.z, true);

    const mm = this.ui.minimap;
    mm.roads = this.city.mapRoads;
    mm.areas = this.city.mapAreas;
    mm.onPick = (x, z) => this.setWaypoint(x, z);
    mm.show(true);
    this.controls();
    Ambience.set('street', 0.7);
    this.ui.cine.setBlack(1);
    void this.ui.cine.toBlack(0, 900);
    this.ui.hud.setObjective('Free roam: go anywhere. F: get on a vehicle · M: map (click to set a waypoint)');
    this.ui.hud.toast('Click the game to use the mouse to look around · ESC twice to quit', 3500);
  }

  private get px(): number {
    return this.drive && this.inside ? this.drive.phys.x : this.walker.x;
  }
  private get pz(): number {
    return this.drive && this.inside ? this.drive.phys.z : this.walker.z;
  }

  private controls(): void {
    this.ui.hud.setControls(
      this.inside
        ? 'W/S gas & brake · A/D steer · SPACE handbrake · SHIFT boost · H horn · C camera · Q/R radio · N next song · F get off · M map · K time of day'
        : 'WASD walk · SHIFT run · mouse/Q/R look · F get on vehicle · M map · K time of day',
    );
  }

  private setWaypoint(x: number, z: number): void {
    const n = nearestOnRoads(x, z);
    const id = n.e.a === 'H' ? n.e.b : n.e.a; // route to a real junction near the click
    this.gps.set(n.px, n.pz, id);
    this.ui.minimap.blips = [{ x: n.px, z: n.pz, color: '#d24cff' }];
    this.ui.hud.toast('Waypoint set', 1200);
  }

  private enterVehicle(p: Parked): void {
    this.inside = p;
    this.ui.hud.setPrompt(null);
    this.walker.human.root.visible = false;
    this.city.collision.boxes
      .filter((b) => b.tag === 'parked' && Math.abs((b.minX + b.maxX) / 2 - p.phys.x) < 0.1 && Math.abs((b.minZ + b.maxZ) / 2 - p.phys.z) < 0.1)
      .forEach((b) => this.city.collision.remove(b));
    if (p.phys.spec.kind === 'bike') {
      const r = new Human(STYLES.arjunRider);
      r.sit(1.0);
      r.root.position.set(0, 0.58, 0.32);
      r.root.rotation.x = -0.15;
      p.model.lean!.add(r.root);
      p.driver = r;
    } else {
      const r = new Human(STYLES.arjun);
      r.sit(1.0);
      r.root.position.set(0.38, 0.3, 0.1); // right-hand drive
      p.model.root.add(r.root);
      p.driver = r;
    }
    if (!this.drive) this.drive = new Driving(this.scene, this.camera, this.life, p.phys, p.model);
    else {
      this.drive.setVehicle(p.phys, p.model);
      this.drive.resume();
    }
    this.drive.fragility = 0.6;
    this.drive.setHeadlights(TIMES[this.timeIdx] === 'night' || TIMES[this.timeIdx] === 'dusk');
    Sfx.confirm();
    this.controls();
    this.ui.speedo.show(true);
  }

  private exitVehicle(): void {
    const p = this.inside!;
    if (p.driver) {
      p.driver.root.parent?.remove(p.driver.root);
      p.driver = undefined;
    }
    const side = p.phys.spec.kind === 'car' ? 1.6 : 1.0;
    this.walker.x = p.phys.x + Math.cos(p.phys.yaw) * side;
    this.walker.z = p.phys.z - Math.sin(p.phys.yaw) * side;
    this.walker.yaw = p.phys.yaw;
    this.walker.human.root.visible = true;
    this.walker.sync();
    this.tpc.yaw = p.phys.yaw;
    p.phys.v = 0;
    this.city.collision.addRect(p.phys.x, p.phys.z, p.phys.spec.kind === 'bike' ? 0.6 : 1.9, p.phys.spec.kind === 'bike' ? 0.6 : 1.9, 'parked');
    this.inside = null;
    this.drive?.pause();
    this.ui.speedo.show(false);
    this.controls();
  }

  tick(dt: number): void {
    this.now += dt;
    if (Input.justPressed('Escape')) {
      if (this.now - this.escAt < 2) location.reload();
      this.escAt = this.now;
      this.ui.hud.toast('Press ESC again to quit to the title screen', 1800);
    }
    if (Input.justPressed('KeyM')) {
      this.ui.minimap.toggleBig();
      if (this.ui.minimap.bigOpen) document.exitPointerLock?.();
    }
    if (Input.justPressed('KeyK')) {
      this.timeIdx = (this.timeIdx + 1) % TIMES.length;
      const t = TIMES[this.timeIdx];
      this.env.set(t === 'night' ? 'citynight' : t);
      this.city.setLights(t === 'night' || t === 'dusk');
      this.drive?.setHeadlights(t === 'night' || t === 'dusk');
      Ambience.set(t === 'night' ? 'night' : 'street', 0.7);
      this.ui.hud.toast(`Time: ${t}`, 1200);
    }

    if (this.inside && this.drive) {
      const b = this.drive.phys;
      this.drive.update(dt, this.canAct());
      if (Input.justPressed('KeyF') && Math.abs(b.v) < 3) this.exitVehicle();
      if (this.drive.health <= 0 && Math.abs(b.v) < 0.5) {
        this.ui.hud.toast('Wrecked. Find another ride.', 2000);
        this.exitVehicle();
      }
    } else {
      this.walker.update(dt, this.tpc.yaw, this.canAct() && !this.ui.minimap.bigOpen, this.city.collision);
      const p = { x: this.walker.x, z: this.walker.z };
      if (this.life.traffic.collide(p, 0.35)) {
        this.walker.x = p.x;
        this.walker.z = p.z;
        this.walker.sync();
      }
      this.tpc.update(dt, this.walker.x, this.walker.z);
      // nearest vehicle prompt
      let best: Parked | null = null;
      let bd = 3.2;
      for (const v of this.parked) {
        const d = Math.hypot(v.phys.x - this.walker.x, v.phys.z - this.walker.z);
        if (d < bd) {
          bd = d;
          best = v;
        }
      }
      this.ui.hud.setPrompt(best ? `Get on: ${best.name}` : null, 'F');
      if (best && Input.justPressed('KeyF')) this.enterVehicle(best);
    }
    // parked vehicles stay where they were left
    for (const v of this.parked) {
      if (v === this.inside) continue;
      v.model.root.position.set(v.phys.x, 0, v.phys.z);
      v.model.root.rotation.y = v.phys.yaw;
      if (v.model.lean) v.model.lean.rotation.z = v.phys.spec.kind === 'bike' ? 0.12 : 0;
    }

    const speed = this.inside && this.drive ? Math.abs(this.drive.phys.v) : 0;
    const hit = this.life.update(dt, this.px, this.pz, speed, Input.justPressed('KeyH'), !this.inside);
    if (hit && this.drive) this.drive.phys.knock(0.5);
    this.env.follow(this.px, this.pz);
    this.gps.update(dt, this.px, this.pz);
    if (this.gps.dest && Math.hypot(this.gps.dest.x - this.px, this.gps.dest.z - this.pz) < 10) {
      this.gps.clear();
      this.ui.minimap.blips = [];
      Sfx.objective();
      this.ui.hud.toast('You have arrived', 1500);
    }
    const heading = this.inside && this.drive ? -this.drive.phys.yaw : -this.tpc.yaw;
    this.ui.minimap.update(this.px, this.pz, heading, this.gps.dest ? this.gps.distance : undefined);
  }

  dispose(): void {
    this.tpc.dispose();
    this.drive?.dispose();
    Ambience.stop();
    this.ui.minimap.onPick = undefined;
    super.dispose();
  }
}

export const FREE_ROAM_SCENES = { FreeRoam: () => new FreeRoam() };
