import Phaser from 'phaser';
import { WorldScene } from '@/core/WorldScene';
import { BikeController } from '@/systems/BikeController';
import { Traffic } from '@/systems/Traffic';
import { buildDelhiStreets, LANES, POINTS, STREETS_H, STREETS_W, type Sidewalk } from '@/maps/delhiStreets';
import { Sfx } from '@/core/Sfx';
import { Voice } from '@/core/Voice';
import { displayText, willSpeak } from '@/ui/DialogueBox';
import { COLOR, DEPTH, FONT, GAME_HEIGHT, GAME_WIDTH } from '@/core/constants';
import { M01 } from '@/data/dialogue/v1/m01';

/** Scene 1.3b — First motorcycle ride through Delhi to the office. Kabir calls on the way. */
export class M01Ride extends WorldScene {
  private bike!: BikeController;
  private traffic!: Traffic;
  private wp = 0;
  private wpMarker!: Phaser.GameObjects.Arc;
  private arrow!: Phaser.GameObjects.Triangle;
  private speedo!: Phaser.GameObjects.Text;
  private called = false;
  private arrived = false;
  private lastYell = 0;
  private lastBump = 0;

  constructor() {
    super('M01Ride');
  }

  create(): void {
    this.initWorld();
    this.wp = 0;
    this.called = false;
    this.arrived = false;
    this.phoneEnabled = false;

    this.physics.world.setBounds(0, 0, STREETS_W, STREETS_H);
    const { map, sidewalks } = buildDelhiStreets(this);

    this.bike = new BikeController(this, POINTS.start.x, POINTS.start.y, 'bike', () => this.canAct());
    this.bike.sprite.setRotation(-Math.PI / 2);
    this.physics.add.collider(this.bike.sprite, map.solids, () => this.onBump(0.2));

    this.traffic = new Traffic(this, LANES);
    this.traffic.addSignal(1600, 1500, 60, 60);
    this.physics.add.collider(this.bike.sprite, this.traffic.group, () => this.onBump(-0.3, true));

    this.spawnPedestrians(sidewalks);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, STREETS_W, STREETS_H);
    cam.startFollow(this.bike.sprite, true, 0.12, 0.12);

    this.wpMarker = this.add.circle(0, 0, 26, COLOR.goldHex, 0.35).setStrokeStyle(3, COLOR.goldHex).setDepth(DEPTH.roofs + 2);
    this.tweens.add({ targets: this.wpMarker, scale: 1.3, duration: 600, yoyo: true, repeat: -1 });
    this.arrow = this.add.triangle(0, 0, 0, -10, 22, 0, 0, 10, COLOR.goldHex).setDepth(DEPTH.roofs + 3);
    this.speedo = this.add
      .text(GAME_WIDTH - 24, GAME_HEIGHT - 24, '', { fontFamily: FONT.mono, fontSize: '28px', color: COLOR.text, backgroundColor: '#00000088', padding: { x: 10, y: 4 } })
      .setOrigin(1)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
    this.hud.setControls('W/↑ throttle · S/↓ brake · A/D steer · SPACE handbrake');
    this.placeMarker();

    void this.intro();
  }

  private async intro(): Promise<void> {
    this.cine.setBlack(1);
    await this.cine.toBlack(0, 800);
    this.hud.setObjective('Ride to the office (follow the marker)');
    this.hud.toast('Shanti Nagar → Suraksha Insurance Co.');
  }

  private placeMarker(): void {
    const t = POINTS.waypoints[this.wp];
    this.wpMarker.setPosition(t.x, t.y);
  }

  private onBump(factor: number, vehicle = false): void {
    if (this.time.now - this.lastBump < 400) return;
    this.lastBump = this.time.now;
    if (Math.abs(this.bike.speed) > 60) {
      Sfx.bump();
      this.cameras.main.shake(120, 0.004);
      if (vehicle) Sfx.horn();
    }
    this.bike.bump(factor);
  }

  private spawnPedestrians(walks: Sidewalk[]): void {
    const peds = this.physics.add.group({ allowGravity: false });
    const rng = new Phaser.Math.RandomDataGenerator(['peds']);
    for (const w of walks) {
      const n = Math.floor(Math.abs(w.to - w.from) / 160);
      for (let i = 0; i < n; i++) {
        const along = rng.between(w.from, w.to);
        const x = w.axis === 'h' ? along : w.at + rng.between(-4, 4);
        const y = w.axis === 'h' ? w.at + rng.between(-4, 4) : along;
        const p = peds.create(x, y, `ped-${rng.between(0, 5)}`) as Phaser.Physics.Arcade.Image;
        p.setDepth(DEPTH.actors);
        const dist = rng.between(80, 260) * (rng.frac() < 0.5 ? -1 : 1);
        const prop = w.axis === 'h' ? 'x' : 'y';
        p.setRotation(w.axis === 'h' ? (dist > 0 ? 0 : Math.PI) : dist > 0 ? Math.PI / 2 : -Math.PI / 2);
        this.tweens.add({
          targets: p,
          [prop]: (w.axis === 'h' ? x : y) + dist,
          duration: Math.abs(dist) * 30,
          yoyo: true,
          repeat: -1,
          onYoyo: () => p.setRotation(p.rotation + Math.PI),
          onRepeat: () => p.setRotation(p.rotation + Math.PI),
        });
      }
    }
    this.physics.add.overlap(this.bike.sprite, peds, (_b, pedObj) => {
      const ped = pedObj as Phaser.Physics.Arcade.Image;
      if (Math.abs(this.bike.speed) < 50 || this.time.now - this.lastYell < 2500) return;
      this.lastYell = this.time.now;
      this.bike.speed *= 0.3;
      Sfx.bump();
      this.tweens.add({ targets: ped, scale: 1.4, duration: 120, yoyo: true });
      const lines = M01.pedestrianYells;
      const yell = lines[Math.floor(Math.random() * lines.length)];
      const speak = willSpeak(yell) && !this.called; // don't talk over Kabir's call
      if (speak) Voice.speak(yell.hi!, yell.who);
      const shown = displayText(yell, speak);
      if (shown) this.hud.toast(`"${shown}"`, 1400);
    });
  }

  update(_t: number, dt: number): void {
    this.bike.update(dt);
    this.traffic.update(dt);
    this.speedo.setText(`${this.bike.kmh} km/h`);

    const b = this.bike.sprite;
    const target = POINTS.waypoints[this.wp];
    const ang = Phaser.Math.Angle.Between(b.x, b.y, target.x, target.y);
    this.arrow.setPosition(b.x + Math.cos(ang) * 46, b.y + Math.sin(ang) * 46).setRotation(ang);

    if (!this.arrived && Phaser.Math.Distance.Between(b.x, b.y, target.x, target.y) < 90) {
      if (this.wp < POINTS.waypoints.length - 1) {
        this.wp++;
        this.placeMarker();
        Sfx.blip();
        if (this.wp === 2 && !this.called) void this.kabirCalls();
      } else {
        void this.arrive();
      }
    }
  }

  /** Earpiece call — the player keeps riding while subtitles play. */
  private async kabirCalls(): Promise<void> {
    this.called = true;
    const ms = M01.kabirCall.reduce((sum, l) => sum + 900 + l.text.length * 45, 0);
    this.phone.earpiece('Kabir', ms);
    await this.dialogue.playAuto(M01.kabirCall);
    Sfx.hangup();
  }

  private async arrive(): Promise<void> {
    this.arrived = true;
    this.wpMarker.setVisible(false);
    this.arrow.setVisible(false);
    this.hud.setObjective(null);
    await this.lock(async () => {
      this.bike.speed = 0;
      this.hud.toast('Parked at Suraksha Insurance Co.');
    });
    await this.goTo('M01Office');
  }
}
