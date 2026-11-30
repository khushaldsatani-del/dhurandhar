import Phaser from 'phaser';
import { WorldScene } from '@/core/WorldScene';
import { Walker } from '@/systems/Walker';
import { buildDelhiOffice } from '@/maps/delhiOffice';
import { GameState } from '@/core/GameState';
import { Sfx } from '@/core/Sfx';
import { wait, tweenAsync } from '@/core/async';
import { DEPTH } from '@/core/constants';
import { M01, M01_PHONE } from '@/data/dialogue/v1/m01';

type Step = 'findKabir' | 'claim' | 'chai' | 'done';

/** Scenes 1.4 + 1.5 — Office with Kabir, claim #4471, evening chai, the envelope. */
export class M01Office extends WorldScene {
  private player!: Walker;
  private step: Step = 'findKabir';
  private kabir!: Phaser.GameObjects.Image;
  private stranger!: Phaser.GameObjects.Image;

  constructor() {
    super('M01Office');
  }

  create(): void {
    this.initWorld();
    this.step = 'findKabir';
    this.phoneThreads = M01_PHONE;

    const { map, pts } = buildDelhiOffice(this);
    this.kabir = this.add.image(pts.kabirSeat.x, pts.kabirSeat.y, 'kabir').setRotation(Math.PI / 2).setDepth(DEPTH.actors);
    this.add.image(pts.chaiwala.x, pts.chaiwala.y + 4, 'chaiwala').setRotation(Math.PI / 2).setDepth(DEPTH.actors);
    this.stranger = this.add.image(pts.bench.x, pts.bench.y - 18, 'stranger').setRotation(Math.PI / 2).setDepth(DEPTH.actors);
    // a few colleagues
    this.add.image(185, 80, 'ped-3').setRotation(Math.PI / 2).setDepth(DEPTH.actors);
    this.add.image(785, 220, 'ped-1').setRotation(Math.PI / 2).setDepth(DEPTH.actors);
    this.add.image(185, 220, 'ped-4').setRotation(Math.PI / 2).setDepth(DEPTH.actors);

    this.player = new Walker(this, pts.spawn.x, pts.spawn.y, 'arjun', () => this.canAct());
    this.player.sprite.setRotation(-Math.PI / 2);
    this.physics.add.collider(this.player.sprite, map.solids);
    this.hud.setControls('WASD / arrows: move · E: interact · TAB: phone');

    this.interactions.add({
      id: 'kabir',
      x: pts.kabirDesk.x,
      y: pts.kabirDesk.y,
      radius: 70,
      label: 'Kabir',
      enabled: () => this.step === 'findKabir',
      highlight: () => true,
      onInteract: async () => {
        this.player.face(this.kabir.x, this.kabir.y);
        await this.say(M01.kabirOffice);
        this.step = 'claim';
        this.hud.setObjective('Review claim #4471 at your desk');
      },
    });
    this.interactions.add({
      id: 'claim',
      x: pts.arjunDesk.x,
      y: pts.arjunDesk.y,
      radius: 70,
      label: 'Your desk · Claim #4471',
      enabled: () => this.step === 'claim',
      highlight: () => true,
      onInteract: () => this.solveClaim(pts.kabirAtStall),
    });
    this.interactions.add({
      id: 'stall',
      x: pts.stall.x,
      y: pts.stall.y,
      radius: 80,
      label: 'Tea stall · Chai with Kabir',
      enabled: () => this.step === 'chai',
      highlight: () => true,
      onInteract: () => this.teaStall(pts.stall),
    });

    void this.intro();
  }

  private async intro(): Promise<void> {
    this.cine.setBlack(1);
    await this.cine.toBlack(0, 700);
    this.hud.setObjective('Find Kabir in the claims department');
  }

  private async solveClaim(stall: Phaser.Math.Vector2): Promise<void> {
    const c = M01.claim;
    let firstTry = true;
    await this.lock(async () => {
      await this.cine.showCard(c.title, c.body);
      for (;;) {
        const pick = await this.dialogue.ask(c.prompt, c.options);
        if (pick === c.correct) break;
        firstTry = false;
        await this.dialogue.play(c.wrong[pick] ?? c.wrong[0]);
        await this.cine.showCard(c.title, c.body);
      }
      Sfx.confirm();
      GameState.setFlag('v1_m01_claim_first_try', firstTry);
      // Kabir leans over
      await tweenAsync(this, { targets: this.kabir, x: this.player.sprite.x - 50, y: this.player.sprite.y + 10, duration: 700 });
      this.kabir.setRotation(0);
      await this.dialogue.play(c.solved);
    });
    await this.eveningSkip(stall);
  }

  private async eveningSkip(stall: Phaser.Math.Vector2): Promise<void> {
    await this.lock(async () => {
      this.hud.setVisible(false);
      await this.cine.toBlack(1, 700);
      await this.cine.titleCard('6:40 PM', 1200);
      this.cameras.main.setBackgroundColor('#1a1a22');
      this.add.rectangle(0, 400, 1280, 320, 0x1a1030, 0.35).setOrigin(0).setDepth(DEPTH.overlay - 1); // dusk outside
      await this.cine.toBlack(0, 700);
      this.hud.setVisible(true);
      await this.dialogue.play(M01.eveningInvite);
      await tweenAsync(this, { targets: this.kabir, x: 645, y: 430, duration: 900 });
      await tweenAsync(this, { targets: this.kabir, x: stall.x + 50, y: stall.y, duration: 900 });
      this.kabir.setRotation(Math.PI);
    });
    this.step = 'chai';
    this.hud.setObjective('Chai with Kabir at the tea stall outside');
  }

  private async teaStall(stall: Phaser.Math.Vector2): Promise<void> {
    this.step = 'done';
    this.hud.setObjective(null);
    const t = M01.teaStall;
    await this.cutscene(async () => {
      const p = this.player.sprite;
      await tweenAsync(this, { targets: p, x: stall.x - 10, y: stall.y, duration: 500 });
      p.setRotation(-Math.PI / 2);
      await this.dialogue.play(t.order);
      Sfx.vibrate();
      await wait(this, 500);
      await this.dialogue.play(t.kabirLeaves);
      this.kabir.setRotation(0);
      await tweenAsync(this, { targets: this.kabir, x: 1320, duration: 2200 });

      // The stranger
      await wait(this, 600);
      this.stranger.setRotation(0);
      await tweenAsync(this, { targets: this.stranger, x: p.x - 50, y: p.y, duration: 1600 });
      p.setRotation(Math.PI);
      await this.dialogue.play(t.stranger);
      const env = this.add.rectangle(this.stranger.x + 14, this.stranger.y, 16, 11, 0xf1ead8).setStrokeStyle(1, 0x8a7a55).setDepth(DEPTH.actors + 1);
      Sfx.sting();
      await tweenAsync(this, { targets: env, x: p.x - 10, duration: 700 });
      env.destroy();
      this.hud.toast('Received: a plain envelope');
      this.stranger.setRotation(Math.PI);
      void tweenAsync(this, { targets: this.stranger, x: -40, y: 600, duration: 1500 });
      await wait(this, 500);
      await this.dialogue.play(t.strangerGone);

      // Kabir returns
      this.kabir.setRotation(Math.PI);
      await tweenAsync(this, { targets: this.kabir, x: p.x + 50, duration: 2000 });
      p.setRotation(0);
      await this.dialogue.play(t.kabirBack);
      this.kabir.setRotation(Math.PI);
      await wait(this, 800);
    });
    await this.goTo('M01Night');
  }

  update(): void {
    this.player.update();
    this.interactions.update(this.player.sprite.x, this.player.sprite.y);
  }
}
