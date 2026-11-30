import Phaser from 'phaser';
import { MapBuilder } from '@/maps/MapBuilder';
import type { Lane } from '@/systems/Traffic';
import { DEPTH } from '@/core/constants';

/**
 * Arjun's Delhi commute (M01, reused for M05 "The Last Ride").
 * World 3200×2000. Colony (bottom-left) → Main Road → North Avenue / Market Street → Office Road → office (top-right).
 */
export const STREETS_W = 3200;
export const STREETS_H = 2000;

type R = [x: number, y: number, w: number, h: number];

export const ROADS: Record<string, R> = {
  colonyLane: [360, 1500, 80, 420],
  mainRoad: [0, 1440, 3200, 120],
  northAvenue: [1540, 440, 120, 1120],
  officeRoad: [1540, 440, 1660, 120],
  marketStreet: [600, 960, 940, 80],
  marketLink: [600, 1040, 80, 400],
  eastLink: [2600, 560, 90, 880],
};

/** Open areas with no buildings. */
const LOTS: Record<string, R> = {
  colonyYard: [260, 1840, 300, 160],
  petrolPump: [1000, 1560, 260, 150],
  officeParking: [2780, 560, 300, 160],
  officeFront: [2760, 300, 360, 140],
};

export const LANES: Lane[] = [
  // Main Road (drive on the left: eastbound on the north half)
  { axis: 'h', at: 1470, from: 0, to: 3200, dir: 1, count: 9 },
  { axis: 'h', at: 1530, from: 0, to: 3200, dir: -1, count: 9 },
  // North Avenue (northbound on the west half)
  { axis: 'v', at: 1570, from: 560, to: 1440, dir: -1, count: 4 },
  { axis: 'v', at: 1630, from: 560, to: 1440, dir: 1, count: 4 },
  // Office Road
  { axis: 'h', at: 470, from: 1660, to: 3200, dir: 1, count: 5 },
  { axis: 'h', at: 530, from: 1660, to: 3200, dir: -1, count: 5 },
];

export const POINTS = {
  start: new Phaser.Math.Vector2(400, 1880),
  parking: new Phaser.Math.Vector2(2930, 640),
  waypoints: [
    new Phaser.Math.Vector2(400, 1500),
    new Phaser.Math.Vector2(1600, 1500),
    new Phaser.Math.Vector2(1600, 500),
    new Phaser.Math.Vector2(2930, 600),
  ],
};

/** Road hazards. */
export const POTHOLES: [number, number][] = [
  [700, 1480], [2100, 1528], [2420, 1470], [1585, 1100], [2250, 515], [1250, 1005], [2950, 1530],
];
/** Speed breakers: [x, y, w, h] painted strips across the road. */
export const BREAKERS: [number, number, number, number][] = [
  [360, 1760, 80, 14],
  [360, 1620, 80, 14],
  [1000, 960, 14, 80],
  [1540, 1300, 120, 14],
];
/** Cows: [x, y, axis they wander along, range]. */
export const COWS: [number, number, 'h' | 'v', number][] = [
  [1250, 1495, 'h', 120],
  [880, 1000, 'h', 90],
  [2300, 500, 'h', 140],
  [1600, 800, 'v', 110],
];

export interface Sidewalk {
  axis: 'h' | 'v';
  at: number;
  from: number;
  to: number;
}

export function buildDelhiStreets(scene: Phaser.Scene): { map: MapBuilder; sidewalks: Sidewalk[] } {
  const m = new MapBuilder(scene);
  scene.cameras.main.setBackgroundColor('#4a4f3a');
  m.texFloor(0, 0, STREETS_W, STREETS_H, 'ground');

  const roads = Object.values(ROADS);
  const lots = Object.values(LOTS);
  const SW = 18; // sidewalk width

  for (const [x, y, w, h] of roads) m.texFloor(x - SW, y - SW, w + SW * 2, h + SW * 2, 'pavement');
  for (const [x, y, w, h] of lots) m.texFloor(x, y, w, h, 'pavement').setTint(0xd8d2c6);
  for (const [x, y, w, h] of roads) m.texFloor(x, y, w, h, 'asphalt');
  // kerb shading + worn edge lines
  const edge = scene.add.graphics().setDepth(DEPTH.floor + 1);
  for (const [x, y, w, h] of roads) {
    edge.lineStyle(3, 0x1f2022, 0.5).strokeRect(x, y, w, h);
    edge.lineStyle(2, 0xd8d2b8, 0.35).strokeRect(x + 6, y + 6, w - 12, h - 12);
  }

  // Lane markings on the main arteries
  const g = scene.add.graphics().setDepth(DEPTH.floor + 1);
  g.fillStyle(0xe8e2c8, 0.7);
  for (let x = 0; x < 3200; x += 60) if (x < 1530 || x > 1670) g.fillRect(x, 1498, 30, 4);
  for (let y = 560; y < 1440; y += 60) g.fillRect(1598, y, 4, 30);
  for (let x = 1680; x < 3200; x += 60) g.fillRect(x, 498, 30, 4);
  // Zebra crossings at the big junction
  g.fillStyle(0xf2f2f2, 0.8);
  for (let i = 0; i < 6; i++) {
    g.fillRect(1510, 1446 + i * 19, 22, 10);
    g.fillRect(1668, 1446 + i * 19, 22, 10);
  }

  // Buildings: fill a grid, skipping anything touching roads or lots.
  const rng = new Phaser.Math.RandomDataGenerator(['delhi-blocks']);
  const roofs = [0x8a6a5a, 0x9a8f7a, 0x7a7f88, 0xb08a6a, 0x6f6458, 0xa0785a, 0x8f9a8a];
  const pad = SW + 10;
  const hits = (x: number, y: number, w: number, h: number): boolean =>
    [...roads.map(([a, b, c, d]): R => [a - pad, b - pad, c + pad * 2, d + pad * 2]), ...lots].some(
      ([a, b, c, d]) => x < a + c && x + w > a && y < b + d && y + h > b,
    );
  const CELL = 150;
  for (let cy = 0; cy < STREETS_H; cy += CELL) {
    for (let cx = 0; cx < STREETS_W; cx += CELL) {
      // shrink until the block fits between roads
      let x = cx + 8;
      let y = cy + 8;
      let w = CELL - 16;
      let h = CELL - 16;
      for (let k = 0; k < 4 && hits(x, y, w, h); k++) {
        x += 12;
        y += 12;
        w -= 24;
        h -= 24;
      }
      if (w < 40 || hits(x, y, w, h)) continue;
      scene.add.rectangle(x + 9, y + 11, w, h, 0x000000, 0.28).setOrigin(0).setDepth(DEPTH.roofs - 1); // shadow
      const roof = m.solid(x, y, w, h, roofs[rng.between(0, roofs.length - 1)], DEPTH.roofs);
      roof.setStrokeStyle(3, 0x000000, 0.2);
      // parapet + roof clutter for a lived-in look
      scene.add.rectangle(x + 4, y + 4, w - 8, h - 8).setOrigin(0).setStrokeStyle(2, 0xffffff, 0.12).setDepth(DEPTH.roofs + 1);
      if (rng.frac() < 0.35) scene.add.rectangle(x + w * 0.25, y + h * 0.65, w * 0.3, 4, 0x555555, 0.8).setDepth(DEPTH.roofs + 1); // clothes line
      if (rng.frac() < 0.3) scene.add.rectangle(x + w * 0.55, y + h * 0.55, 18, 12, 0xdddddd).setDepth(DEPTH.roofs + 1); // AC unit
      if (rng.frac() < 0.4) scene.add.rectangle(x + w * 0.7, y + h * 0.3, 14, 14, 0x2a6a9a).setDepth(DEPTH.roofs + 1); // water tank
    }
  }

  // Landmarks
  m.label(400, 1920, 'SHANTI NAGAR COLONY', 14, '#ffffffcc');
  m.furniture(1040, 1600, 30, 30, 0xd03030, 'P');
  m.furniture(1120, 1600, 30, 30, 0xd03030, 'P');
  m.furniture(1200, 1600, 30, 30, 0xd03030, 'P');
  m.label(1130, 1680, '⛽ PETROL PUMP', 14, '#ffffffcc');
  const stalls: [number, string, number][] = [
    [700, 'Sabzi', 0x3a8a3a],
    [820, 'Chai', 0x8a5a2a],
    [940, 'Mobile covers', 0x2a5a9a],
    [1080, 'Jalebi', 0xd9a02a],
    [1220, 'Chappals', 0x9a3a6a],
    [1360, 'Phal', 0xc04a2a],
  ];
  for (const [x, name, color] of stalls) {
    m.furniture(x, 918, 90, 34, color, name);
    m.furniture(x + 20, 1048, 90, 30, color, '');
  }
  m.label(1070, 1000, 'SADAR MARKET', 16, '#ffffffbb');
  m.solid(2790, 310, 340, 120, 0x5a6a7a, DEPTH.roofs).setStrokeStyle(3, 0x000000, 0.3);
  m.label(2960, 370, 'SURAKSHA INSURANCE CO.', 16, '#ffffffee').setDepth(DEPTH.roofs + 1);
  m.label(2930, 700, 'P  PARKING', 14, '#ffffffcc');
  // railway crossing over the main road west section (decorative)
  for (let i = 0; i < 10; i++) scene.add.rectangle(240, 1430 + i * 15, 46, 5, 0x5a4a3a).setDepth(DEPTH.floor + 1);

  // Hazards
  for (const [x, y] of POTHOLES) {
    scene.add.ellipse(x, y, 30, 22, 0x1c1c1c, 0.9).setDepth(DEPTH.floor + 2);
    scene.add.ellipse(x - 2, y - 2, 20, 13, 0x2a2622, 1).setDepth(DEPTH.floor + 2);
  }
  for (const [x, y, w, h] of BREAKERS) {
    const g2 = scene.add.graphics().setDepth(DEPTH.floor + 2);
    const n = Math.max(w, h) / 14;
    for (let i = 0; i < n; i++) {
      g2.fillStyle(i % 2 ? 0x111111 : 0xf2c230, 1);
      if (w > h) g2.fillRect(x + i * 14, y, 14, h);
      else g2.fillRect(x, y + i * 14, w, 14);
    }
  }

  const sidewalks: Sidewalk[] = [
    { axis: 'h', at: 1430, from: 100, to: 1500 },
    { axis: 'h', at: 1570, from: 1700, to: 3100 },
    { axis: 'h', at: 1430, from: 1700, to: 2550 },
    { axis: 'h', at: 955, from: 640, to: 1500 },
    { axis: 'h', at: 1045, from: 640, to: 1500 },
    { axis: 'v', at: 1530, from: 600, to: 1400 },
    { axis: 'h', at: 430, from: 1700, to: 2700 },
  ];
  return { map: m, sidewalks };
}
