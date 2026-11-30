import Phaser from 'phaser';

/**
 * Generates simple placeholder textures at boot so the game is playable before real art exists.
 * Every sprite faces RIGHT (rotation 0). Replace with real sprites in public/assets/ later,
 * keeping the same texture keys.
 */

interface PersonStyle {
  shirt: number;
  skin?: number;
  hair?: number;
  /** Long hair / dupatta trail behind the head. */
  long?: number;
}

const SKIN = 0xc68a5e;

function person(scene: Phaser.Scene, key: string, s: PersonStyle): void {
  const g = scene.add.graphics();
  const c = 16;
  // shadow
  g.fillStyle(0x000000, 0.25).fillEllipse(c + 2, c + 2, 18, 28);
  // shoulders (top-down, facing right => wide on Y axis)
  g.fillStyle(s.shirt, 1).fillEllipse(c - 1, c, 14, 26);
  if (s.long !== undefined) g.fillStyle(s.long, 1).fillEllipse(c - 7, c + 4, 10, 22);
  // arms hint
  g.fillStyle(s.skin ?? SKIN, 1).fillCircle(c + 3, c - 11, 3).fillCircle(c + 3, c + 11, 3);
  // head
  g.fillStyle(s.skin ?? SKIN, 1).fillCircle(c + 1, c, 7);
  // hair on the back of the head
  g.fillStyle(s.hair ?? 0x1b1410, 1).slice(c + 1, c, 7.5, Phaser.Math.DegToRad(100), Phaser.Math.DegToRad(260), false).fillPath();
  g.generateTexture(key, 32, 32);
  g.destroy();
}

function car(scene: Phaser.Scene, key: string, body: number, w = 54, h = 26): void {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.3).fillRoundedRect(3, 3, w, h, 6);
  g.fillStyle(body, 1).fillRoundedRect(0, 0, w, h, 6);
  g.fillStyle(0x1c2a36, 1).fillRoundedRect(w * 0.55, 3, w * 0.2, h - 6, 3); // windscreen
  g.fillStyle(0x1c2a36, 1).fillRoundedRect(w * 0.12, 4, w * 0.13, h - 8, 3); // rear glass
  g.fillStyle(0xfff3b0, 1).fillRect(w - 3, 3, 3, 5).fillRect(w - 3, h - 8, 3, 5); // headlights
  g.generateTexture(key, w + 3, h + 3);
  g.destroy();
}

/** Speckled tileable texture: base colour + random light/dark grains (+ optional slab grid). */
function noiseTexture(scene: Phaser.Scene, key: string, base: number, spread: number, density: number, grid = 0): void {
  const size = 128;
  const tex = scene.textures.createCanvas(key, size, size);
  if (!tex) return;
  const ctx = tex.getContext();
  const c = Phaser.Display.Color.IntegerToColor(base);
  ctx.fillStyle = `rgb(${c.red},${c.green},${c.blue})`;
  ctx.fillRect(0, 0, size, size);
  const rng = new Phaser.Math.RandomDataGenerator([key]);
  for (let i = 0; i < size * size * density; i++) {
    const d = rng.between(-spread, spread);
    ctx.fillStyle = `rgb(${c.red + d},${c.green + d},${c.blue + d})`;
    ctx.fillRect(rng.between(0, size - 1), rng.between(0, size - 1), rng.between(1, 2), rng.between(1, 2));
  }
  if (grid) {
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    for (let g = 0; g <= size; g += grid) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, size);
      ctx.moveTo(0, g);
      ctx.lineTo(size, g);
      ctx.stroke();
    }
  }
  tex.refresh();
}

export function generatePlaceholderArt(scene: Phaser.Scene): void {
  const px = scene.add.graphics();
  px.fillStyle(0xffffff, 1).fillRect(0, 0, 4, 4);
  px.generateTexture('px', 4, 4);
  px.destroy();

  person(scene, 'arjun-casual', { shirt: 0x6b7280 }); // grey tee
  person(scene, 'arjun', { shirt: 0x8fb3d9 }); // light-blue work shirt
  person(scene, 'anita', { shirt: 0xb03a5b, long: 0xd98aa0, hair: 0x2a1f1a });
  person(scene, 'hamza', { shirt: 0xd9822b, hair: 0x2b1d14 });
  person(scene, 'stranger', { shirt: 0x6e7176, hair: 0x3a3a3a });
  person(scene, 'chaiwala', { shirt: 0xe9e2cf, hair: 0x101010 });
  const pedShirts = [0x3f8f6b, 0x8c4f9e, 0xc9b23a, 0x3a5fa8, 0xa84a3a, 0xe0e0e0];
  pedShirts.forEach((shirt, i) => person(scene, `ped-${i}`, { shirt, long: i % 3 === 1 ? 0xd0a0c0 : undefined }));
  person(scene, 'officer', { shirt: 0xf0f0f0 });

  // Motorcycle with Arjun on it (facing right), drawn larger than traffic bikes so the player reads clearly
  const b = scene.add.graphics();
  b.fillStyle(0x000000, 0.3).fillEllipse(30, 14, 56, 18);
  b.fillStyle(0x1a1a1a, 1).fillRoundedRect(2, 8, 14, 9, 3).fillRoundedRect(42, 8, 14, 9, 3); // tyres
  b.fillStyle(0xb02222, 1).fillRoundedRect(11, 5, 36, 15, 6); // tank/body
  b.fillStyle(0xe04848, 1).fillRoundedRect(30, 7, 12, 11, 4); // tank highlight
  b.lineStyle(3, 0xcccccc, 1).lineBetween(45, 0, 45, 25); // handlebar
  b.fillStyle(0xfff3b0, 1).fillCircle(55, 12.5, 2.5); // headlight
  b.fillStyle(0x8fb3d9, 1).fillEllipse(25, 12.5, 14, 22); // rider shoulders
  b.fillStyle(0x222222, 1).fillCircle(28, 12.5, 7.5); // helmet
  b.fillStyle(0x6fa8dc, 0.8).fillRect(32, 9, 3, 7); // visor
  b.generateTexture('bike', 58, 26);
  b.destroy();

  car(scene, 'car-0', 0xe8e8e8);
  car(scene, 'car-1', 0xb82e2e);
  car(scene, 'car-2', 0x2e5fb8);
  car(scene, 'car-3', 0x3a3a3a);
  car(scene, 'car-4', 0xd9c56a);
  car(scene, 'bus', 0xd9692b, 120, 32);

  car(scene, 'truck', 0x3a6a3a, 96, 34);

  // Scooter / other bikes in traffic
  const sc = scene.add.graphics();
  sc.fillStyle(0x000000, 0.3).fillEllipse(20, 9, 36, 12);
  sc.fillStyle(0x1a1a1a, 1).fillRoundedRect(1, 5, 8, 6, 2).fillRoundedRect(28, 5, 8, 6, 2);
  sc.fillStyle(0xe0e0e0, 1).fillRoundedRect(7, 3, 22, 10, 4);
  sc.fillStyle(0x3f8f6b, 1).fillEllipse(17, 8, 9, 14);
  sc.fillStyle(0xd0a020, 1).fillCircle(19, 8, 5);
  sc.generateTexture('scooter', 38, 17);
  sc.destroy();

  // Cow (top-down)
  const cw = scene.add.graphics();
  cw.fillStyle(0x000000, 0.25).fillEllipse(30, 18, 54, 26);
  cw.fillStyle(0xf2efe6, 1).fillEllipse(26, 16, 44, 24);
  cw.fillStyle(0x8a6a4a, 1).fillEllipse(18, 12, 12, 9).fillEllipse(32, 21, 10, 7);
  cw.fillStyle(0xe8e2d4, 1).fillEllipse(50, 16, 14, 12);
  cw.fillStyle(0x6a5a4a, 1).fillTriangle(50, 9, 56, 3, 54, 10).fillTriangle(50, 23, 56, 29, 54, 22);
  cw.lineStyle(2, 0x8a7a6a, 1).lineBetween(4, 16, -2, 20);
  cw.generateTexture('cow', 60, 34);
  cw.destroy();

  // Ground textures (noise) — tile with TileSprite
  noiseTexture(scene, 'asphalt', 0x3a3c3f, 18, 0.08);
  noiseTexture(scene, 'pavement', 0x9d978a, 14, 0.05, 32);
  noiseTexture(scene, 'ground', 0x4f5640, 22, 0.1);

  // Auto-rickshaw roof stripe
  const a = scene.add.graphics();
  a.fillStyle(0x3c9a3c, 1).fillRoundedRect(0, 0, 36, 24, 8);
  a.fillStyle(0xf0d23c, 1).fillRoundedRect(4, 4, 22, 16, 6);
  a.fillStyle(0x111111, 1).fillCircle(32, 12, 3);
  a.generateTexture('auto', 37, 25);
  a.destroy();
}
