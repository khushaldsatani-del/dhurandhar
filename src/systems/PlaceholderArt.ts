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

export function generatePlaceholderArt(scene: Phaser.Scene): void {
  const px = scene.add.graphics();
  px.fillStyle(0xffffff, 1).fillRect(0, 0, 4, 4);
  px.generateTexture('px', 4, 4);
  px.destroy();

  person(scene, 'arjun-casual', { shirt: 0x6b7280 }); // grey tee
  person(scene, 'arjun', { shirt: 0x8fb3d9 }); // light-blue work shirt
  person(scene, 'anita', { shirt: 0xb03a5b, long: 0xd98aa0, hair: 0x2a1f1a });
  person(scene, 'kabir', { shirt: 0xd9822b, hair: 0x2b1d14 });
  person(scene, 'stranger', { shirt: 0x6e7176, hair: 0x3a3a3a });
  person(scene, 'chaiwala', { shirt: 0xe9e2cf, hair: 0x101010 });
  const pedShirts = [0x3f8f6b, 0x8c4f9e, 0xc9b23a, 0x3a5fa8, 0xa84a3a, 0xe0e0e0];
  pedShirts.forEach((shirt, i) => person(scene, `ped-${i}`, { shirt, long: i % 3 === 1 ? 0xd0a0c0 : undefined }));
  person(scene, 'officer', { shirt: 0xf0f0f0 });

  // Motorcycle with Arjun on it
  const b = scene.add.graphics();
  b.fillStyle(0x000000, 0.3).fillEllipse(22, 10, 40, 14);
  b.fillStyle(0x1a1a1a, 1).fillRoundedRect(2, 6, 10, 6, 2).fillRoundedRect(30, 6, 10, 6, 2); // tyres
  b.fillStyle(0x8a1f1f, 1).fillRoundedRect(8, 4, 26, 10, 4); // tank/body
  b.lineStyle(2, 0xbbbbbb, 1).lineBetween(32, 1, 32, 17); // handlebar
  b.fillStyle(0x8fb3d9, 1).fillEllipse(19, 9, 10, 16); // rider
  b.fillStyle(0x222222, 1).fillCircle(21, 9, 5.5); // helmet
  b.generateTexture('bike', 42, 19);
  b.destroy();

  car(scene, 'car-0', 0xe8e8e8);
  car(scene, 'car-1', 0xb82e2e);
  car(scene, 'car-2', 0x2e5fb8);
  car(scene, 'car-3', 0x3a3a3a);
  car(scene, 'car-4', 0xd9c56a);
  car(scene, 'bus', 0xd9692b, 120, 32);

  // Auto-rickshaw roof stripe
  const a = scene.add.graphics();
  a.fillStyle(0x3c9a3c, 1).fillRoundedRect(0, 0, 36, 24, 8);
  a.fillStyle(0xf0d23c, 1).fillRoundedRect(4, 4, 22, 16, 6);
  a.fillStyle(0x111111, 1).fillCircle(32, 12, 3);
  a.generateTexture('auto', 37, 25);
  a.destroy();
}
