import { el, uiRoot } from '@/ui/dom';

export class Speedometer {
  private readonly c = el('canvas', 'speedo hidden', uiRoot());
  private readonly styleEl = el('div', 'style hidden', uiRoot());

  constructor() {
    this.c.width = 400;
    this.c.height = 400;
  }

  show(v: boolean): void {
    this.c.classList.toggle('hidden', !v);
    this.styleEl.classList.toggle('hidden', !v);
  }

  setStyle(points: number): void {
    this.styleEl.textContent = `STYLE ${points}`;
  }

  popup(text: string, xPx: number, yPx: number): void {
    const p = el('div', 'popup', uiRoot(), text);
    p.style.left = `${xPx}px`;
    p.style.top = `${yPx}px`;
    setTimeout(() => p.remove(), 1100);
  }

  draw(kmh: number, gear: string, boost01: number, boosting: boolean): void {
    const g = this.c.getContext('2d')!;
    const cx = 200;
    const cy = 200;
    g.clearRect(0, 0, 400, 400);
    g.fillStyle = 'rgba(0,0,0,.62)';
    g.beginPath();
    g.arc(cx, cy, 190, 0, Math.PI * 2);
    g.fill();
    const a0 = (150 * Math.PI) / 180;
    const span = (240 * Math.PI) / 180;
    const max = 140;
    g.lineWidth = 14;
    g.strokeStyle = '#333';
    g.beginPath();
    g.arc(cx, cy, 160, a0, a0 + span);
    g.stroke();
    const f = Math.min(1, kmh / max);
    g.strokeStyle = boosting ? '#40c8ff' : kmh > 100 ? '#ff6a4a' : '#e8c873';
    g.beginPath();
    g.arc(cx, cy, 160, a0, a0 + span * f);
    g.stroke();
    g.fillStyle = '#aaa';
    g.font = '22px Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let k = 0; k <= max; k += 20) {
      const a = a0 + span * (k / max);
      g.fillText(String(k), cx + Math.cos(a) * 128, cy + Math.sin(a) * 128);
    }
    const na = a0 + span * f;
    g.strokeStyle = '#d55050';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(na) * 118, cy + Math.sin(na) * 118);
    g.stroke();
    g.fillStyle = '#fff';
    g.font = 'bold 64px Arial';
    g.fillText(String(Math.round(kmh)), cx, cy + 60);
    g.font = '22px Arial';
    g.fillStyle = '#999';
    g.fillText('km/h', cx, cy + 102);
    g.fillStyle = '#e8c873';
    g.font = 'bold 36px Arial';
    g.fillText(gear, cx, cy - 56);
    g.fillStyle = '#222';
    g.fillRect(cx - 90, cy + 130, 180, 14);
    g.fillStyle = '#40c8ff';
    g.fillRect(cx - 90, cy + 130, 180 * boost01, 14);
  }
}
