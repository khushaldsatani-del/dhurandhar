import { WorldScene } from '@/core/WorldScene';
import { Walker } from '@/systems/Walker';
import { buildDelhiApartment } from '@/maps/delhiApartment';
import { Sfx } from '@/core/Sfx';
import { wait } from '@/core/async';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH } from '@/core/constants';
import { M01, M01_PHONE } from '@/data/dialogue/v1/m01';

/** Scene 1.6 — Night. The envelope. The unknown caller. */
export class M01Night extends WorldScene {
  private player!: Walker;
  private opened = false;

  constructor() {
    super('M01Night');
  }

  create(): void {
    this.initWorld();
    this.opened = false;
    this.phoneThreads = M01_PHONE;

    const { map, points: p } = buildDelhiApartment(this, true);
    // Night lighting: dark overlay, warm lamp glow by the bed
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x050816, 0.62).setOrigin(0).setDepth(DEPTH.overlay);
    this.add.circle(p.sideTable.x, p.sideTable.y, 110, 0xffc870, 0.12).setDepth(DEPTH.overlay + 1);
    const env = this.add.rectangle(p.bed.x + 10, p.bed.y, 18, 12, 0xf1ead8).setStrokeStyle(1, 0x8a7a55).setDepth(DEPTH.overlay + 2);

    this.player = new Walker(this, p.frontDoor.x + 40, p.frontDoor.y, 'arjun', () => this.canAct());
    this.player.sprite.setDepth(DEPTH.overlay + 2);
    this.physics.add.collider(this.player.sprite, map.solids);
    this.hud.setControls('WASD / arrows: move · E: interact · TAB: phone');

    this.interactions.add({
      id: 'envelope',
      x: p.bed.x,
      y: p.bed.y + 40,
      radius: 80,
      label: 'The envelope',
      enabled: () => !this.opened,
      highlight: () => true,
      onInteract: async () => {
        this.opened = true;
        env.destroy();
        await this.ending();
      },
    });
    this.interactions.add({
      id: 'door',
      x: p.frontDoor.x,
      y: p.frontDoor.y,
      label: 'Front door',
      onInteract: () => this.say([{ who: 'arjunThought', text: "It's late. Maa's asleep. Bed." }]),
    });

    void this.intro();
  }

  private async intro(): Promise<void> {
    await this.lock(async () => {
      this.cine.setBlack(1);
      this.hud.setVisible(false);
      await this.cine.titleCard(M01.night.card, 1200);
      await this.cine.toBlack(0, 900);
      this.hud.setVisible(true);
    });
    this.hud.toast("Maa's asleep. Quietly.");
    this.hud.setObjective('Open the envelope (your bedroom)');
  }

  private async ending(): Promise<void> {
    this.hud.setObjective(null);
    await this.cutscene(async () => {
      await this.cine.showCard('', M01.night.note);
      await this.dialogue.play(M01.night.afterNote);
      await wait(this, 700);
      Sfx.vibrate();
    });
    this.hud.setObjective('Answer the phone');
    await this.lock(async () => {
      await this.phone.incomingCall('Unknown Number');
      this.hud.setObjective(null);
      await this.dialogue.play(M01.night.call);
      await this.phone.endCall('Call disconnected');
      await this.dialogue.play(M01.night.afterCall);
      await wait(this, 600);
    });
    await this.goTo('MissionComplete', {
      label: 'MISSION 01 COMPLETED',
      title: 'THE ORDINARY LIFE',
      next: 'Next: Mission 02 — The Selection',
    });
  }

  update(): void {
    this.player.update();
    this.interactions.update(this.player.sprite.x, this.player.sprite.y);
  }
}
