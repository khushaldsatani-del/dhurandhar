import Phaser from 'phaser';
import { MapBuilder } from '@/maps/MapBuilder';

/**
 * Suraksha Insurance Co. claims floor + the street outside with the tea stall. 1280×720.
 * Office interior on top (y 60-400), pavement + road below.
 */
export function buildDelhiOffice(scene: Phaser.Scene): { map: MapBuilder; pts: Record<string, Phaser.Math.Vector2> } {
  const m = new MapBuilder(scene);
  const V = (x: number, y: number): Phaser.Math.Vector2 => new Phaser.Math.Vector2(x, y);
  scene.cameras.main.setBackgroundColor('#2a2a2a');

  m.floor(60, 60, 1160, 340, 0xcfc8b8); // office carpet
  m.floor(0, 400, 1280, 110, 0x9d978a); // pavement
  m.floor(0, 510, 1280, 210, 0x3b3d40); // road
  const g = scene.add.graphics();
  g.fillStyle(0xe8e2c8, 0.7);
  for (let x = 0; x < 1280; x += 60) g.fillRect(x, 612, 30, 4);

  m.hWall(60, 1220, 60);
  m.vWall(60, 400, 60);
  m.vWall(60, 400, 1220);
  m.hWall(60, 1220, 400, [[600, 690]]); // entrance
  // Bhalla sir's cabin
  m.vWall(60, 250, 960);
  m.hWall(960, 1220, 250);
  m.floor(960, 60, 260, 190, 0xa89f8c);
  m.label(1090, 150, "R.K. BHALLA\nRegional Manager\n(door shut)", 14, '#3b2f20');

  // Desks
  const desk = (x: number, y: number, label: string): void => {
    m.furniture(x, y, 130, 56, 0x8a6a4a, label);
    scene.add.rectangle(x + 65, y + 14, 34, 14, 0x222831).setDepth(11);
  };
  desk(120, 110, '');
  desk(320, 110, 'Kabir');
  desk(520, 110, 'Arjun');
  desk(720, 110, '');
  desk(120, 250, '');
  desk(320, 250, '');
  desk(720, 250, '');
  m.furniture(880, 300, 40, 50, 0x6aa0d0, 'Water');
  m.furniture(80, 330, 90, 50, 0x7a7a7a, 'Files');
  m.label(400, 380, 'CLAIMS DEPARTMENT', 14, '#3b2f20');

  // Street: tea stall, bench, parked bike
  m.furniture(220, 412, 120, 44, 0x6b4a2b, 'CHAI · TEA STALL');
  m.furniture(80, 470, 100, 22, 0x5a4a3a, 'Bench');
  const bike = scene.add.image(960, 470, 'bike').setRotation(Math.PI / 2);
  bike.setDepth(15);

  return {
    map: m,
    pts: {
      spawn: V(645, 470),
      kabirDesk: V(385, 190),
      arjunDesk: V(585, 190),
      kabirSeat: V(385, 80),
      arjunSeat: V(585, 190),
      stall: V(280, 480),
      chaiwala: V(280, 400),
      bench: V(130, 470),
      kabirAtStall: V(330, 480),
    },
  };
}
