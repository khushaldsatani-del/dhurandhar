import * as THREE from 'three';

/** Procedural canvas textures (no external image files needed). Cached by key. */
const cache = new Map<string, THREE.CanvasTexture>();

function rng(seed: number): () => number {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function make(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, repeat = true): THREE.CanvasTexture {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  draw(g, rng([...key].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache.set(key, t);
  return t;
}

function noise(g: CanvasRenderingContext2D, r: () => number, w: number, h: number, base: [number, number, number], spread: number, count: number): void {
  g.fillStyle = `rgb(${base.join(',')})`;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < count; i++) {
    const d = (r() - 0.5) * 2 * spread;
    g.fillStyle = `rgba(${base[0] + d},${base[1] + d},${base[2] + d},${0.5 + r() * 0.5})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

export const Tex = {
  /** Woven cloth: fine light weave on white so it tints with the material colour. */
  fabric(): THREE.CanvasTexture {
    const t = make('fabric', 128, 128, (g, r) => {
      g.fillStyle = '#f4f4f4';
      g.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 2) {
        g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.03})`;
        g.fillRect(0, y, 128, 1);
      }
      for (let x = 0; x < 128; x += 2) {
        g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.03})`;
        g.fillRect(x, 0, 1, 128);
      }
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.05 + r() * 0.06})`;
        g.fillRect(r() * 128, r() * 128, 1 + r() * 3, 1);
      }
    });
    t.repeat.set(3, 3);
    return t;
  },

  asphalt(): THREE.CanvasTexture {
    return make('asphalt', 256, 256, (g, r) => {
      noise(g, r, 256, 256, [62, 63, 66], 22, 9000);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = `rgba(20,20,22,${0.1 + r() * 0.15})`;
        g.beginPath();
        g.ellipse(r() * 256, r() * 256, 10 + r() * 30, 6 + r() * 16, r() * 3, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = 'rgba(30,30,30,.5)';
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        let x = r() * 256;
        let y = r() * 256;
        g.moveTo(x, y);
        for (let k = 0; k < 6; k++) g.lineTo((x += (r() - 0.5) * 30), (y += (r() - 0.5) * 30));
        g.stroke();
      }
    });
  },

  pavement(): THREE.CanvasTexture {
    return make('pavement', 256, 256, (g, r) => {
      noise(g, r, 256, 256, [168, 160, 146], 14, 5000);
      g.strokeStyle = 'rgba(60,55,50,.45)';
      g.lineWidth = 2;
      for (let y = 0; y < 256; y += 32) {
        for (let x = (y / 32) % 2 ? 0 : -32; x < 256; x += 64) g.strokeRect(x, y, 64, 32);
      }
      for (let i = 0; i < 20; i++) {
        g.fillStyle = `rgba(80,70,60,${r() * 0.2})`;
        g.fillRect(r() * 256, r() * 256, 10 + r() * 20, 6 + r() * 10);
      }
    });
  },

  ground(): THREE.CanvasTexture {
    return make('ground', 256, 256, (g, r) => {
      noise(g, r, 256, 256, [118, 108, 84], 24, 12000);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(70,95,50,${0.2 + r() * 0.3})`;
        g.beginPath();
        g.arc(r() * 256, r() * 256, 4 + r() * 14, 0, Math.PI * 2);
        g.fill();
      }
    });
  },

  /** Facade: two floors × two bays, tinted per building with material.color. */
  facade(style: number): THREE.CanvasTexture {
    return make(`facade${style}`, 256, 256, (g, r) => {
      noise(g, r, 256, 256, [236, 232, 224], 10, 3000);
      // rain streaks / grime (Delhi weathering)
      for (let i = 0; i < 18; i++) {
        g.fillStyle = `rgba(90,80,70,${0.05 + r() * 0.08})`;
        g.fillRect(r() * 256, 0, 2 + r() * 6, 256);
      }
      for (let fl = 0; fl < 2; fl++) {
        const y = fl * 128;
        g.fillStyle = 'rgba(120,110,100,.35)';
        g.fillRect(0, y + 122, 256, 6); // floor band
        for (let bay = 0; bay < 2; bay++) {
          const x = bay * 128;
          if (style === 1) {
            // balcony with railing
            g.fillStyle = '#2d3640';
            g.fillRect(x + 22, y + 22, 84, 70);
            g.fillStyle = 'rgba(255,220,150,.35)';
            if (r() < 0.3) g.fillRect(x + 26, y + 26, 76, 62);
            g.fillStyle = '#8a8076';
            g.fillRect(x + 14, y + 86, 100, 8);
            g.strokeStyle = '#4a4640';
            g.lineWidth = 3;
            for (let k = 0; k < 9; k++) {
              g.beginPath();
              g.moveTo(x + 18 + k * 11, y + 60);
              g.lineTo(x + 18 + k * 11, y + 88);
              g.stroke();
            }
            g.fillRect(x + 14, y + 58, 100, 4);
            if (r() < 0.5) {
              // laundry
              const cols = ['#c03030', '#3060c0', '#f0c030', '#30a060', '#ffffff'];
              for (let k = 0; k < 4; k++) {
                g.fillStyle = cols[Math.floor(r() * cols.length)];
                g.fillRect(x + 24 + k * 20, y + 40, 14, 18 + r() * 8);
              }
            }
          } else {
            // window with grille + sunshade (chajja)
            g.fillStyle = '#7a7268';
            g.fillRect(x + 20, y + 24, 88, 10);
            g.fillStyle = r() < 0.25 ? '#ffd98a' : '#2b3640';
            g.fillRect(x + 30, y + 38, 68, 58);
            g.strokeStyle = '#1a1a1a';
            g.lineWidth = 2;
            for (let k = 1; k < 5; k++) {
              g.beginPath();
              g.moveTo(x + 30 + k * 13.6, y + 38);
              g.lineTo(x + 30 + k * 13.6, y + 96);
              g.stroke();
            }
            g.strokeRect(x + 30, y + 38, 68, 58);
            if (r() < 0.35) {
              // AC unit
              g.fillStyle = '#e8e8e8';
              g.fillRect(x + 76, y + 98, 30, 18);
              g.fillStyle = '#999';
              for (let k = 0; k < 5; k++) g.fillRect(x + 79 + k * 5, y + 101, 2, 12);
            }
          }
        }
      }
    });
  },

  /** Ground-floor shop fronts with shutters and signboards. */
  shopfront(): THREE.CanvasTexture {
    return make('shopfront', 512, 128, (g, r) => {
      g.fillStyle = '#5a5048';
      g.fillRect(0, 0, 512, 128);
      const signs = ['#c0282e', '#1f5fa8', '#f2c230', '#2f8a4a', '#d06020', '#7a2a8a'];
      const words = ['GUPTA STORE', 'MOBILE', 'SWEETS', 'CHEMIST', 'TAILOR', 'DHABA', 'XEROX', 'KIRANA'];
      for (let i = 0; i < 4; i++) {
        const x = i * 128;
        g.fillStyle = signs[Math.floor(r() * signs.length)];
        g.fillRect(x + 4, 4, 120, 30);
        g.fillStyle = '#fff';
        g.font = 'bold 18px Arial';
        g.textAlign = 'center';
        g.fillText(words[Math.floor(r() * words.length)], x + 64, 26);
        if (r() < 0.5) {
          g.fillStyle = '#8c8c8c';
          g.fillRect(x + 8, 40, 112, 86);
          g.fillStyle = '#6e6e6e';
          for (let k = 0; k < 10; k++) g.fillRect(x + 8, 44 + k * 8, 112, 3);
        } else {
          g.fillStyle = '#ffd98a';
          g.fillRect(x + 8, 40, 112, 86);
          for (let k = 0; k < 14; k++) {
            g.fillStyle = signs[Math.floor(r() * signs.length)];
            g.fillRect(x + 12 + r() * 100, 46 + r() * 70, 8, 10);
          }
        }
      }
    });
  },

  roof(): THREE.CanvasTexture {
    return make('roof', 128, 128, (g, r) => noise(g, r, 128, 128, [150, 140, 128], 20, 3000));
  },

  wood(): THREE.CanvasTexture {
    return make('wood', 256, 256, (g, r) => {
      g.fillStyle = '#8a6440';
      g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        g.fillStyle = `rgb(${120 + r() * 30},${84 + r() * 20},${52 + r() * 14})`;
        g.fillRect(0, y, 256, 30);
        g.strokeStyle = 'rgba(60,40,20,.25)';
        for (let k = 0; k < 6; k++) {
          g.beginPath();
          g.moveTo(0, y + r() * 30);
          g.bezierCurveTo(80, y + r() * 30, 160, y + r() * 30, 256, y + r() * 30);
          g.stroke();
        }
      }
    });
  },

  tiles(color = '#d8d4cc', line = '#9a958c', size = 32, key = 'tiles'): THREE.CanvasTexture {
    return make(key, 256, 256, (g, r) => {
      g.fillStyle = color;
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = `rgba(0,0,0,${r() * 0.05})`;
        g.fillRect(r() * 256, r() * 256, 2, 2);
      }
      g.strokeStyle = line;
      g.lineWidth = 2;
      for (let p = 0; p <= 256; p += size) {
        g.beginPath();
        g.moveTo(p, 0);
        g.lineTo(p, 256);
        g.moveTo(0, p);
        g.lineTo(256, p);
        g.stroke();
      }
    });
  },

  marble(): THREE.CanvasTexture {
    return make('marble', 256, 256, (g, r) => {
      g.fillStyle = '#e9e4da';
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(150,140,130,.35)';
      for (let i = 0; i < 14; i++) {
        g.lineWidth = r() * 2;
        g.beginPath();
        g.moveTo(r() * 256, 0);
        g.bezierCurveTo(r() * 256, 90, r() * 256, 170, r() * 256, 256);
        g.stroke();
      }
      g.strokeStyle = 'rgba(120,110,100,.4)';
      g.lineWidth = 1;
      for (let p = 0; p <= 256; p += 128) {
        g.beginPath();
        g.moveTo(p, 0);
        g.lineTo(p, 256);
        g.moveTo(0, p);
        g.lineTo(256, p);
        g.stroke();
      }
    });
  },

  wall(color: string): THREE.CanvasTexture {
    return make(`wall${color}`, 128, 128, (g, r) => {
      g.fillStyle = color;
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(0,0,0,${r() * 0.04})`;
        g.fillRect(r() * 128, r() * 128, 2, 2);
      }
    });
  },

  /** Single text label (signboards, billboards, number plates). Not repeating. */
  text(text: string, bg: string, fg: string, w = 512, h = 128, font = 'bold 56px Arial'): THREE.CanvasTexture {
    return make(`text:${text}:${bg}:${fg}:${w}x${h}:${font}`, w, h, (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = fg;
      g.font = font;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const lines = text.split('\n');
      lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (h / (lines.length + 0.6))));
    }, false);
  },

  /** Vertical sky gradient for a big background sphere. */
  sky(top: string, mid: string, bottom: string): THREE.CanvasTexture {
    return make(`sky:${top}:${mid}:${bottom}`, 4, 256, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, top);
      gr.addColorStop(0.55, mid);
      gr.addColorStop(1, bottom);
      g.fillStyle = gr;
      g.fillRect(0, 0, 4, 256);
    }, false);
  },

  /** Family photo frame content. */
  photo(): THREE.CanvasTexture {
    return make('photo', 128, 96, (g) => {
      g.fillStyle = '#c9b48a';
      g.fillRect(0, 0, 128, 96);
      g.fillStyle = '#7a8a9a';
      g.fillRect(6, 6, 116, 84);
      g.fillStyle = '#3a2a20';
      g.beginPath();
      g.arc(54, 36, 10, 0, Math.PI * 2); // father's head turned away
      g.fill();
      g.fillRect(42, 46, 24, 40);
      g.beginPath();
      g.arc(56, 22, 6, 0, Math.PI * 2); // child on shoulders
      g.fill();
      g.fillStyle = '#d0a080';
      g.beginPath();
      g.arc(82, 46, 9, 0, Math.PI * 2); // mother
      g.fill();
      g.fillStyle = '#b03a5b';
      g.fillRect(72, 56, 20, 30);
    }, false);
  },
};
