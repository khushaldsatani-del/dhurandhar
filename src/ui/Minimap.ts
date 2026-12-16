import { el, uiRoot } from '@/ui/dom';

export interface MapRoad {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  width: number;
}
export interface MapBlip {
  x: number;
  z: number;
  color: string;
  label?: string;
}

const ROUTE = '#d24cff'; // GTA-style purple route

/**
 * GTA-style circular minimap (rotates with the player) + full-screen map (M).
 * World units are metres, x = east, z = south.
 */
export class Minimap {
  private readonly wrap = el('div', 'minimap hidden', uiRoot());
  private readonly canvas = el('canvas', '', this.wrap);
  private readonly dist = el('div', 'dist hidden', this.wrap);
  private readonly big = el('div', 'bigmap hidden', uiRoot());
  private readonly bigCanvas = el('canvas', '', this.big);
  roads: MapRoad[] = [];
  areas: { x: number; z: number; w: number; d: number; color: string }[] = [];
  route: { x: number; z: number }[] = [];
  blips: MapBlip[] = [];
  /** Called with world x/z when the player clicks the full-screen map (set a waypoint). */
  onPick?: (x: number, z: number) => void;
  private bigXf = { s: 1, ox: 0, oz: 0 };
  worldW = 800;
  worldH = 500;
  scale = 1.6; // px per metre on the minimap

  constructor() {
    el('div', 'k', this.big, 'M  close map · click to set a waypoint');
    this.canvas.width = 460;
    this.canvas.height = 460;
    this.big.classList.add('click');
    this.bigCanvas.addEventListener('click', (e) => {
      const r = this.bigCanvas.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * this.bigCanvas.width;
      const py = ((e.clientY - r.top) / r.height) * this.bigCanvas.height;
      const x = (px - this.bigXf.ox) / this.bigXf.s;
      const z = (py - this.bigXf.oz) / this.bigXf.s;
      this.onPick?.(x, z);
    });
  }

  show(v: boolean): void {
    this.wrap.classList.toggle('hidden', !v);
    if (!v) this.big.classList.add('hidden');
  }

  toggleBig(): void {
    this.big.classList.toggle('hidden');
  }

  get bigOpen(): boolean {
    return !this.big.classList.contains('hidden');
  }

  private drawWorld(ctx: CanvasRenderingContext2D, k: number): void {
    for (const a of this.areas) {
      ctx.fillStyle = a.color;
      ctx.fillRect(a.x - a.w / 2, a.z - a.d / 2, a.w, a.d);
    }
    ctx.lineCap = 'square';
    ctx.strokeStyle = '#7d8187';
    for (const r of this.roads) {
      ctx.lineWidth = r.width + 2 / k;
      ctx.beginPath();
      ctx.moveTo(r.ax, r.az);
      ctx.lineTo(r.bx, r.bz);
      ctx.stroke();
    }
    ctx.strokeStyle = '#a9adb2';
    for (const r of this.roads) {
      ctx.lineWidth = r.width;
      ctx.beginPath();
      ctx.moveTo(r.ax, r.az);
      ctx.lineTo(r.bx, r.bz);
      ctx.stroke();
    }
    if (this.route.length > 1) {
      ctx.strokeStyle = ROUTE;
      ctx.lineWidth = Math.max(5, 7 / k);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.route[0].x, this.route[0].z);
      for (const p of this.route) ctx.lineTo(p.x, p.z);
      ctx.stroke();
    }
    for (const b of this.blips) {
      ctx.fillStyle = b.color;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2 / k;
      ctx.beginPath();
      ctx.arc(b.x, b.z, 7 / k, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private arrow(ctx: CanvasRenderingContext2D, size: number): void {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.7, size * 0.8);
    ctx.lineTo(0, size * 0.4);
    ctx.lineTo(-size * 0.7, size * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  /** heading: radians, 0 = facing -z (north), increasing clockwise. */
  update(px: number, pz: number, heading: number, distanceM?: number): void {
    if (this.wrap.classList.contains('hidden')) return;
    const ctx = this.canvas.getContext('2d')!;
    const W = this.canvas.width;
    const k = this.scale * (W / 230);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#3b4038';
    ctx.fillRect(0, 0, W, W);
    ctx.translate(W / 2, W / 2 + W * 0.12); // player slightly below centre, like GTA
    ctx.rotate(-heading);
    ctx.scale(k, k);
    ctx.translate(-px, -pz);
    this.drawWorld(ctx, k);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(W / 2, W / 2 + W * 0.12);
    this.arrow(ctx, 16);
    // north marker
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const na = -heading - Math.PI / 2;
    const nr = W / 2 - 22;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', W / 2 + Math.cos(na) * nr, W / 2 + Math.sin(na) * nr);

    if (distanceM !== undefined) {
      this.dist.classList.remove('hidden');
      this.dist.textContent = distanceM > 1000 ? `${(distanceM / 1000).toFixed(1)} km` : `${Math.round(distanceM)} m`;
    } else this.dist.classList.add('hidden');

    if (this.bigOpen) {
      const bc = this.bigCanvas;
      bc.width = bc.clientWidth;
      bc.height = bc.clientHeight;
      const b = bc.getContext('2d')!;
      const s = Math.min(bc.width / (this.worldW + 40), bc.height / (this.worldH + 40));
      b.fillStyle = '#2c302a';
      b.fillRect(0, 0, bc.width, bc.height);
      this.bigXf = { s, ox: (bc.width - this.worldW * s) / 2, oz: (bc.height - this.worldH * s) / 2 };
      b.translate(this.bigXf.ox, this.bigXf.oz);
      b.scale(s, s);
      this.drawWorld(b, s);
      b.translate(px, pz);
      b.rotate(heading);
      b.scale(1 / s, 1 / s);
      this.arrow(b, 14);
    }
  }
}
