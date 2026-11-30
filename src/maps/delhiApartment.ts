import Phaser from 'phaser';
import { MapBuilder } from '@/maps/MapBuilder';

/**
 * Arjun & Maa's flat in Delhi (used in M01, and again in M05 "The Last Morning").
 * Single-screen layout, 1280×720.
 *
 *  ┌──────────┬────────┬────────────┐
 *  │ Bedroom  │ Bath   │  Kitchen   │
 *  │          ├──  ────┤            │
 *  ├────  ────┘ hall    └───  ──────┤
 *  door  Living room        │Balcony│
 *  │                         ║       │
 *  └─────────────────────────┴───────┘
 */
export interface ApartmentPoints {
  bed: Phaser.Math.Vector2;
  sideTable: Phaser.Math.Vector2;
  wardrobe: Phaser.Math.Vector2;
  mirror: Phaser.Math.Vector2;
  sink: Phaser.Math.Vector2;
  fridge: Phaser.Math.Vector2;
  stove: Phaser.Math.Vector2;
  dining: Phaser.Math.Vector2;
  laptop: Phaser.Math.Vector2;
  tv: Phaser.Math.Vector2;
  photos: Phaser.Math.Vector2;
  balcony: Phaser.Math.Vector2;
  frontDoor: Phaser.Math.Vector2;
  spawnBed: Phaser.Math.Vector2;
}

const V = (x: number, y: number): Phaser.Math.Vector2 => new Phaser.Math.Vector2(x, y);

export function buildDelhiApartment(scene: Phaser.Scene, night = false): { map: MapBuilder; points: ApartmentPoints; doorBlocker: Phaser.GameObjects.Rectangle } {
  const m = new MapBuilder(scene);
  scene.cameras.main.setBackgroundColor(night ? '#05070c' : '#1b1712');

  // Floors
  m.floor(80, 60, 440, 300, 0x8a6f52); // bedroom wood
  m.floor(520, 60, 240, 240, 0x9fb3b8); // bathroom tiles
  m.floor(520, 300, 240, 60, 0xb9a88c); // hall
  m.floor(760, 60, 440, 300, 0xc9b48c); // kitchen
  m.floor(80, 360, 920, 320, 0xb9a88c); // living
  m.floor(1000, 360, 200, 320, 0x8d8a80); // balcony
  m.floor(20, 520, 60, 80, 0x5a5048); // landing outside door

  // Outer walls (front door gap on the left wall, 520-600)
  m.hWall(80, 1200, 60);
  m.hWall(80, 1200, 680);
  m.vWall(60, 680, 80, [[520, 600]]);
  m.vWall(60, 680, 1200);
  // Interior walls with door gaps
  m.vWall(60, 360, 520);
  m.hWall(80, 520, 360, [[390, 470]]); // bedroom → living
  m.hWall(520, 760, 300, [[600, 670]]); // bath → hall
  m.vWall(60, 360, 760);
  m.hWall(760, 1200, 360, [[830, 910]]); // kitchen → living
  m.vWall(360, 680, 1000, [[480, 570]]); // living → balcony (sliding door)

  // Bedroom
  m.furniture(110, 100, 150, 100, 0xe7e0d0, 'Bed');
  m.furniture(270, 100, 40, 40, 0x6d5136, '');
  m.furniture(450, 80, 56, 110, 0x5b4430, 'Wardrobe');
  m.furniture(110, 290, 130, 50, 0x5b4430, 'Desk');
  scene.add.rectangle(160, 312, 36, 22, 0x222831).setDepth(11); // laptop
  // Bathroom
  m.furniture(540, 80, 70, 40, 0xf2f2f2, 'Sink');
  m.furniture(690, 80, 56, 80, 0xf2f2f2, 'Shower', false);
  scene.add.rectangle(575, 70, 60, 8, 0xb8e0f0).setDepth(31); // mirror on wall
  // Kitchen
  m.furniture(1130, 80, 56, 70, 0xdfe6ea, 'Fridge');
  m.furniture(900, 76, 200, 46, 0x7a6a58, 'Stove · Counter');
  m.furniture(940, 230, 150, 80, 0x8a5a3a, 'Dining table');
  // Living
  m.furniture(380, 640, 220, 28, 0x15171b, 'TV');
  m.furniture(390, 500, 200, 60, 0x7a3b3b, 'Sofa');
  m.furniture(110, 400, 60, 120, 0x6d5136, 'Shoe rack');
  scene.add.rectangle(270, 372, 120, 10, 0xd8c8a0).setDepth(31); // photo frames on wall
  m.label(270, 390, 'Family photos', 11, '#3b2f20');
  // Balcony
  m.furniture(1150, 400, 36, 240, 0x555555, '', true); // railing
  m.label(1100, 620, 'Balcony', 12, '#ffffffaa');

  // Front door (blocks exit until the scene removes it)
  const doorBlocker = m.solid(66, 520, 28, 80, 0x6b4a2b, 32);

  const points: ApartmentPoints = {
    bed: V(185, 150),
    sideTable: V(290, 150),
    wardrobe: V(430, 135),
    mirror: V(575, 110),
    sink: V(575, 140),
    fridge: V(1110, 115),
    stove: V(980, 150),
    dining: V(1015, 220),
    laptop: V(160, 270),
    tv: V(490, 610),
    photos: V(270, 400),
    balcony: V(1110, 520),
    frontDoor: V(110, 560),
    spawnBed: V(200, 230),
  };
  return { map: m, points, doorBlocker };
}
