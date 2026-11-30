import Phaser from 'phaser';
import { WorldScene } from '@/core/WorldScene';
import { BikeController } from '@/systems/BikeController';
import { Traffic } from '@/systems/Traffic';
import { BREAKERS, buildDelhiStreets, COWS, LANES, POINTS, POTHOLES, STREETS_H, STREETS_W, type Sidewalk } from '@/maps/delhiStreets';
import { EngineAudio } from '@/core/EngineAudio';
import { Sfx } from '@/core/Sfx';
import { Voice } from '@/core/Voice';
import { displayText, willSpeak } from '@/ui/DialogueBox';
import { resolveLine, type Line } from '@/systems/dialogue/types';
import { COLOR, DEPTH, FONT, GAME_HEIGHT, GAME_WIDTH } from '@/core/constants';
import { M01 } from '@/data/dialogue/v1/m01';

interface Ped {
  img: Phaser.Physics.Arcade.Image;
  axis: 'h' | 'v';
  dodging: boolean;
}

/**
 * Scene 1.3b — Arjun's motorcycle ride to the office through Delhi.
 * Fun-drive features: boost, drifts (handbrake), horn, near misses, style points,
 * reactive traffic, pedestrians who dodge, cows, potholes and speed breakers.
 */
export class M01Ride extends WorldScene {
  private bike!: BikeController;
  private traffic!: Traffic;
  private engine?: EngineAudio;
  private wp = 0;
  private wpMarker!: Phaser.GameObjects.Arc;
  private arrow!: Phaser.GameObjects.Triangle;
  private dial!: Phaser.GameObjects.Graphics;
  private speedText!: Phaser.GameObjects.Text;
  private gearText!: Phaser.GameObjects.Text;
  private styleText!: Phaser.GameObjects.Text;
  private peds: Ped[] = [];
  private skids: Phaser.GameObjects.Image[] = [];
  private skidIdx = 0;
  private camOff = new Phaser.Math.Vector2();
  private style = 0;
  private driftTime = 0;
  private callActive = false;
  private called = false;
  private arrived = false;
  private lastYell = 0;
  private lastBump = 0;
  private lastHazard = 0;
  private cowLine = false;
  private hornKey!: Phaser.Input.Keyboard.Key;
  private beam!: Phaser.GameObjects.Triangle;

  constructor() {
    super('M01Ride');
  }

  create(): void {
    this.initWorld();
    Object.assign(this, { wp: 0, style: 0, driftTime: 0, callActive: false, called: false, arrived: false, cowLine: false, peds: [], skids: [], skidIdx: 0 });
    this.camOff.set(0, 0);
    this.phoneEnabled = false;

    this.physics.world.setBounds(0, 0, STREETS_W, STREETS_H);
    const { map, sidewalks } = buildDelhiStreets(this);

    this.bike = new BikeController(this, POINTS.start.x, POINTS.start.y, 'bike', () => this.canAct());
    this.bike.setHeading(-Math.PI / 2);
    // Headlight beam: makes the player easy to spot and shows where the bike points
    this.beam = this.add.triangle(0, 0, 0, 0, 150, -42, 150, 42, 0xfff3b0, 0.13).setOrigin(0, 0.5).setDepth(DEPTH.vehicles - 1);
    this.physics.add.collider(this.bike.sprite, map.solids, () => this.onCrash(false));

    this.traffic = new Traffic(this, LANES);
    this.traffic.addSignal(1600, 1500, 60, 60);
    this.traffic.player = { sprite: this.bike.sprite, speed: () => this.bike.speed };
    this.traffic.onHonk = (x, y) => this.distantHorn(x, y);
    this.traffic.onNearMiss = (x, y) => this.addStyle(50, 'CLOSE CALL!', x, y);
    this.physics.add.collider(this.bike.sprite, this.traffic.group, () => this.onCrash(true));

    this.spawnPedestrians(sidewalks);
    this.spawnCows(map.solids);
    this.makeSkidPool();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, STREETS_W, STREETS_H);
    cam.startFollow(this.bike.sprite, true, 0.1, 0.1);

    this.wpMarker = this.add.circle(0, 0, 26, COLOR.goldHex, 0.35).setStrokeStyle(3, COLOR.goldHex).setDepth(DEPTH.roofs + 2);
    this.tweens.add({ targets: this.wpMarker, scale: 1.3, duration: 600, yoyo: true, repeat: -1 });
    this.arrow = this.add.triangle(0, 0, 0, -10, 22, 0, 0, 10, COLOR.goldHex).setDepth(DEPTH.roofs + 3);
    this.buildDashboard();
    this.hud.setControls('W throttle · S brake · A/D steer · SPACE handbrake (drift) · SHIFT boost · H horn');
    this.placeMarker();

    this.hornKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.H);
    this.engine = new EngineAudio();
    this.engine.start();
    this.events.once('shutdown', () => this.engine?.stop());

    void this.intro();
  }

  private async intro(): Promise<void> {
    this.cine.setBlack(1);
    await this.cine.toBlack(0, 800);
    this.hud.setObjective('Ride to the office (follow the marker)');
    this.hud.toast('Shanti Nagar → Suraksha Insurance Co.   SHIFT = boost · SPACE = drift');
  }

  // ───────────────────────── HUD ─────────────────────────
  private buildDashboard(): void {
    const cx = GAME_WIDTH - 110;
    const cy = GAME_HEIGHT - 100;
    this.add.circle(cx, cy, 86, 0x000000, 0.6).setScrollFactor(0).setDepth(DEPTH.hud).setStrokeStyle(2, 0x3a3426);
    this.dial = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.hud);
    this.speedText = this.add.text(cx, cy + 26, '0', { fontFamily: FONT.mono, fontSize: '30px', color: COLOR.text }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.hud);
    this.add.text(cx, cy + 50, 'km/h', { fontFamily: FONT.mono, fontSize: '12px', color: COLOR.dim }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.hud);
    this.gearText = this.add.text(cx, cy - 30, 'N', { fontFamily: FONT.mono, fontSize: '18px', color: COLOR.gold }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.hud);
    this.styleText = this.add
      .text(GAME_WIDTH - 24, 20, 'STYLE 0', { fontFamily: FONT.mono, fontSize: '20px', color: COLOR.gold, backgroundColor: '#00000088', padding: { x: 10, y: 4 } })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
  }

  private drawDial(): void {
    const cx = GAME_WIDTH - 110;
    const cy = GAME_HEIGHT - 100;
    const g = this.dial;
    g.clear();
    const a0 = Phaser.Math.DegToRad(150);
    const span = Phaser.Math.DegToRad(240);
    const maxKmh = 140;
    g.lineStyle(6, 0x333333, 1).beginPath().arc(cx, cy, 70, a0, a0 + span).strokePath();
    const frac = Math.min(1, this.bike.kmh / maxKmh);
    g.lineStyle(6, this.bike.boosting ? 0x40c8ff : COLOR.goldHex, 1).beginPath().arc(cx, cy, 70, a0, a0 + span * frac).strokePath();
    for (let k = 0; k <= maxKmh; k += 20) {
      const a = a0 + span * (k / maxKmh);
      g.lineStyle(2, 0x888888, 1).lineBetween(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58, cx + Math.cos(a) * 64, cy + Math.sin(a) * 64);
    }
    const na = a0 + span * frac;
    g.lineStyle(3, 0xd55050, 1).lineBetween(cx, cy, cx + Math.cos(na) * 56, cy + Math.sin(na) * 56);
    g.fillStyle(0xd55050, 1).fillCircle(cx, cy, 5);
    // boost tank
    g.fillStyle(0x222222, 1).fillRect(cx - 50, cy + 66, 100, 7);
    g.fillStyle(0x40c8ff, 1).fillRect(cx - 50, cy + 66, 100 * this.bike.boostTank, 7);
    this.speedText.setText(String(this.bike.kmh));
    const gr = this.bike.gear;
    this.gearText.setText(this.bike.forwardSpeed < -5 ? 'R' : this.bike.speed < 5 ? 'N' : String(gr.n));
  }

  private addStyle(points: number, label: string, x: number, y: number): void {
    this.style += points;
    this.styleText.setText(`STYLE ${this.style}`);
    const t = this.add.text(x, y - 20, `${label} +${points}`, { fontFamily: FONT.sans, fontSize: '18px', fontStyle: 'bold', color: '#ffe27a', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(DEPTH.roofs + 5);
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
  }

  private placeMarker(): void {
    const t = POINTS.waypoints[this.wp];
    this.wpMarker.setPosition(t.x, t.y);
  }

  // ───────────────────────── World life ─────────────────────────
  private makeSkidPool(): void {
    for (let i = 0; i < 360; i++) this.skids.push(this.add.image(-50, -50, 'px').setTint(0x101010).setAlpha(0).setDepth(DEPTH.floor + 3).setScale(0.8, 0.8));
  }

  private skidMark(): void {
    const b = this.bike.sprite;
    const back = -14;
    const fx = Math.cos(this.bike.heading);
    const fy = Math.sin(this.bike.heading);
    const m = this.skids[this.skidIdx];
    this.skidIdx = (this.skidIdx + 1) % this.skids.length;
    m.setPosition(b.x + fx * back, b.y + fy * back).setAlpha(0.45);
    this.tweens.killTweensOf(m);
    this.tweens.add({ targets: m, alpha: 0, duration: 7000 });
  }

  private spawnPedestrians(walks: Sidewalk[]): void {
    const group = this.physics.add.group({ allowGravity: false });
    const rng = new Phaser.Math.RandomDataGenerator(['peds']);
    for (const w of walks) {
      const n = Math.floor(Math.abs(w.to - w.from) / 140);
      for (let i = 0; i < n; i++) {
        const along = rng.between(w.from, w.to);
        const x = w.axis === 'h' ? along : w.at + rng.between(-4, 4);
        const y = w.axis === 'h' ? w.at + rng.between(-4, 4) : along;
        const img = group.create(x, y, `ped-${rng.between(0, 5)}`) as Phaser.Physics.Arcade.Image;
        img.setDepth(DEPTH.actors);
        const dist = rng.between(80, 260) * (rng.frac() < 0.5 ? -1 : 1);
        const prop = w.axis === 'h' ? 'x' : 'y';
        img.setRotation(w.axis === 'h' ? (dist > 0 ? 0 : Math.PI) : dist > 0 ? Math.PI / 2 : -Math.PI / 2);
        this.tweens.add({
          targets: img,
          [prop]: (w.axis === 'h' ? x : y) + dist,
          duration: Math.abs(dist) * 30,
          yoyo: true,
          repeat: -1,
          onYoyo: () => img.setRotation(img.rotation + Math.PI),
          onRepeat: () => img.setRotation(img.rotation + Math.PI),
        });
        this.peds.push({ img, axis: w.axis, dodging: false });
      }
    }
    this.physics.add.overlap(this.bike.sprite, group, (_b, pedObj) => {
      const ped = pedObj as Phaser.Physics.Arcade.Image;
      if (this.bike.speed < 50 || this.time.now - this.lastYell < 2500) return;
      this.lastYell = this.time.now;
      const body = this.bike.sprite.body as Phaser.Physics.Arcade.Body;
      body.velocity.scale(0.35);
      Sfx.bump();
      this.tweens.add({ targets: ped, scale: 1.4, duration: 120, yoyo: true });
      this.yell(M01.pedestrianYells);
    });
  }

  /** People step aside when a fast bike (or a horn) comes at them. */
  private dodge(ped: Ped, fromX: number, fromY: number): void {
    if (ped.dodging) return;
    ped.dodging = true;
    const prop = ped.axis === 'h' ? 'y' : 'x';
    const dir = Math.sign((prop === 'y' ? ped.img.y - fromY : ped.img.x - fromX) || 1);
    this.tweens.add({ targets: ped.img, [prop]: (ped.img as unknown as Record<string, number>)[prop] + dir * 18, duration: 180, yoyo: true, hold: 900, onComplete: () => (ped.dodging = false) });
  }

  private spawnCows(solids: Phaser.Physics.Arcade.StaticGroup): void {
    void solids;
    const cows = this.physics.add.group({ immovable: true, allowGravity: false });
    for (const [x, y, axis, range] of COWS) {
      const cow = cows.create(x, y, 'cow') as Phaser.Physics.Arcade.Image;
      cow.setDepth(DEPTH.actors).setRotation(axis === 'h' ? 0 : Math.PI / 2);
      (cow.body as Phaser.Physics.Arcade.Body).pushable = false;
      cow.body?.setSize(40, 22);
      const prop = axis === 'h' ? 'x' : 'y';
      this.tweens.add({
        targets: cow,
        [prop]: (axis === 'h' ? x : y) + range,
        duration: range * 90,
        yoyo: true,
        repeat: -1,
        hold: 2500,
        repeatDelay: 2500,
        ease: 'Sine.easeInOut',
        onYoyo: () => cow.setRotation(cow.rotation + Math.PI),
        onRepeat: () => cow.setRotation(cow.rotation + Math.PI),
      });
    }
    this.physics.add.collider(this.bike.sprite, cows, () => {
      this.onCrash(false, true);
      if (!this.cowLine) {
        this.cowLine = true;
        void this.say(M01.cow);
      }
    });
  }

  private distantHorn(x: number, y: number): void {
    const d = Phaser.Math.Distance.Between(x, y, this.bike.sprite.x, this.bike.sprite.y);
    if (d < 400) Sfx.horn();
  }

  /** Speak (and/or show) a random shouted line without blocking the ride. */
  private yell(lines: Line[]): void {
    const line = resolveLine(lines[Math.floor(Math.random() * lines.length)]);
    const speak = willSpeak(line) && !this.callActive;
    if (speak) Voice.speak(line.hi!, line.who);
    const shown = displayText(line, speak);
    if (shown) this.hud.toast(`"${shown}"`, 1400);
  }

  private onCrash(vehicle: boolean, cow = false): void {
    const now = this.time.now;
    if (now - this.lastBump < 450) return;
    this.lastBump = now;
    const impact = this.bike.lastSpeed;
    if (impact < 60) return;
    this.bike.crash(impact);
    Sfx.bump();
    this.cameras.main.shake(140 + Math.min(impact, 400) * 0.6, Math.min(0.012, impact / 30000));
    if (cow) Sfx.moo();
    if (impact > 160 && now - this.lastYell > 2200) {
      this.lastYell = now;
      this.yell(M01.crashYells);
      if (vehicle) {
        Sfx.horn();
        this.time.delayedCall(900, () => this.yell(M01.driverYells));
      }
    }
  }

  // ───────────────────────── Loop ─────────────────────────
  update(_t: number, dt: number): void {
    const bike = this.bike;
    bike.update(dt);
    this.traffic.update(dt);
    const b = bike.sprite;
    const now = this.time.now;

    // Engine + screech
    const g = bike.gear;
    this.engine?.update(g.rpm, bike.throttle, bike.slip, bike.boosting);

    // Skid marks + drift style
    const hardBrake = bike.braking && bike.speed > 220;
    if (bike.slip > 0.25 || hardBrake) this.skidMark();
    if (bike.slip > 0.45 && bike.speed > 160) {
      this.driftTime += dt;
      if (this.driftTime > 400) {
        this.driftTime = 0;
        this.addStyle(15, 'DRIFT', b.x, b.y);
      }
    } else this.driftTime = 0;

    // Hazards
    if (now - this.lastHazard > 700) {
      for (const [x, y] of POTHOLES) {
        if (Phaser.Math.Distance.Between(b.x, b.y, x, y) < 18 && bike.speed > 80) {
          this.lastHazard = now;
          (b.body as Phaser.Physics.Arcade.Body).velocity.scale(0.6);
          this.cameras.main.shake(200, 0.008);
          Sfx.bump();
          this.hud.toast('Pothole! Welcome to Delhi.', 1000);
        }
      }
      for (const [x, y, w, h] of BREAKERS) {
        if (b.x > x && b.x < x + w && b.y > y && b.y < y + h && bike.speed > 140) {
          this.lastHazard = now;
          (b.body as Phaser.Physics.Arcade.Body).velocity.scale(0.5);
          this.cameras.main.shake(260, 0.012);
          Sfx.bump();
          this.tweens.add({ targets: b, scale: 1.25, duration: 120, yoyo: true });
        }
      }
    }

    // Horn
    if (Phaser.Input.Keyboard.JustDown(this.hornKey)) {
      Sfx.horn();
      for (const p of this.peds) if (Phaser.Math.Distance.Between(b.x, b.y, p.img.x, p.img.y) < 170) this.dodge(p, b.x, b.y);
    }
    // Pedestrians react to a fast bike
    if (bike.speed > 140) {
      for (const p of this.peds) if (Phaser.Math.Distance.Between(b.x, b.y, p.img.x, p.img.y) < 70) this.dodge(p, b.x, b.y);
    }

    this.beam.setPosition(b.x + Math.cos(bike.heading) * 26, b.y + Math.sin(bike.heading) * 26).setRotation(bike.heading);

    // Camera looks ahead in the direction of travel
    this.camOff.x = Phaser.Math.Linear(this.camOff.x, -bike.vx * 0.32, 0.05);
    this.camOff.y = Phaser.Math.Linear(this.camOff.y, -bike.vy * 0.32, 0.05);
    this.cameras.main.setFollowOffset(this.camOff.x, this.camOff.y);

    this.drawDial();

    // Navigation
    const target = POINTS.waypoints[this.wp];
    const ang = Phaser.Math.Angle.Between(b.x, b.y, target.x, target.y);
    this.arrow.setPosition(b.x + Math.cos(ang) * 46, b.y + Math.sin(ang) * 46).setRotation(ang);
    if (!this.arrived && Phaser.Math.Distance.Between(b.x, b.y, target.x, target.y) < 90) {
      if (this.wp < POINTS.waypoints.length - 1) {
        this.wp++;
        this.placeMarker();
        Sfx.blip();
        if (this.wp === 2 && !this.called) void this.hamzaCalls();
      } else {
        void this.arrive();
      }
    }
  }

  /** Earpiece call — the player keeps riding while subtitles play. */
  private async hamzaCalls(): Promise<void> {
    this.called = true;
    this.callActive = true;
    const ms = M01.hamzaCall.reduce((sum, l) => sum + 900 + l.text.length * 45, 0);
    this.phone.earpiece('Hamza', ms);
    await this.dialogue.playAuto(M01.hamzaCall);
    Sfx.hangup();
    this.callActive = false;
  }

  private async arrive(): Promise<void> {
    this.arrived = true;
    this.wpMarker.setVisible(false);
    this.arrow.setVisible(false);
    this.hud.setObjective(null);
    await this.lock(async () => {
      (this.bike.sprite.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
      this.hud.toast(`Parked at Suraksha Insurance Co.  ·  Style ${this.style}`);
    });
    await this.goTo('M01Office');
  }
}
