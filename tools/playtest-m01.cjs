/**
 * Automated end-to-end playthrough of Mission 01 with screenshots.
 * Usage:  npm run dev   (in another terminal)
 *         node tools/playtest-m01.cjs [baseUrl]
 * Screenshots go to tools/.shots/. Requires Playwright + Chromium.
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.argv[2] || 'http://localhost:5173/';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  // MOCK_TTS=1 simulates a browser with a Hindi voice (headless Chromium has none).
  if (process.env.MOCK_TTS) {
    await p.addInitScript(() => {
      window.__spoken = [];
      window.SpeechSynthesisUtterance = function (text) { this.text = text; };
      const voices = [{ name: 'Google हिन्दी', lang: 'hi-IN' }, { name: 'Microsoft Madhur Online (Natural)', lang: 'hi-IN' }];
      const synth = {
        getVoices: () => voices,
        addEventListener: () => {},
        cancel: () => {},
        speak: (u) => { window.__spoken.push([u.voice && u.voice.name, u.pitch, u.text]); setTimeout(() => u.onend && u.onend(), 250 + u.text.length * 15); },
      };
      Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
    });
  }
  const errs = [];
  const clips = { ok: 0, missing: 0 };
  p.on('response', (r) => { if (r.url().includes('/voice/hi/')) r.status() < 400 ? clips.ok++ : clips.missing++; });
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  const sleep = ms => p.waitForTimeout(ms);
  const shot = n => p.screenshot({ path: `${OUT}/${n}.png` });
  const active = () => p.evaluate(() => window.__game.scene.getScenes(true).map(s => s.scene.key).join(','));
  const busy = k => p.evaluate(k => window.__game.scene.getScene(k).busy, k);
  async function advance(k, max = 60) {
    for (let i = 0; i < max; i++) { await sleep(350); if (!(await busy(k))) return; await p.keyboard.press('Space'); }
    console.log('still busy after advance', k);
  }
  const tp = (k, x, y, obj = 'player') => p.evaluate(([k, x, y, obj]) => { const s = window.__game.scene.getScene(k); s[obj].sprite.setPosition(x, y); }, [k, x, y, obj]);
  async function waitScene(k, ms = 15000) {
    const t = Date.now();
    while (Date.now() - t < ms) { if ((await active()).split(',').includes(k)) return; await sleep(200); }
    console.log('TIMEOUT waiting for', k, 'active=', await active());
  }

  await p.goto(BASE); await sleep(2500); await shot('01-title');
  await p.keyboard.press('Enter'); await sleep(600);
  await p.keyboard.press(process.env.ADULT ? 'y' : 'n'); // 18+ check
  await waitScene('M01Opening'); await sleep(9000); await shot('02-opening'); await sleep(9000); await shot('02b-opening-sunrise');
  await p.keyboard.press('Escape'); await waitScene('M01Apartment'); await sleep(2500); await shot('03-wakeup');
  const A = 'M01Apartment';
  await advance(A); await shot('04-apartment');
  await tp(A, 290, 172); await sleep(300); await p.keyboard.press('e'); await advance(A);
  await p.keyboard.press('Tab'); await sleep(600); await p.keyboard.press('1'); await sleep(400); await shot('05-phone'); await p.keyboard.press('Tab'); await sleep(400);
  await tp(A, 420, 140); await sleep(300); await p.keyboard.press('e'); await advance(A);
  await tp(A, 270, 420); await sleep(300); await p.keyboard.press('e'); await sleep(900); await shot('06-photos'); await advance(A);
  await tp(A, 980, 200); await sleep(300); await p.keyboard.press('e'); await sleep(2500); await shot('07-breakfast'); await advance(A);
  await shot('08-ready');
  await tp(A, 130, 560); await sleep(300); await p.keyboard.press('e');
  const R = 'M01Ride'; await waitScene(R); await sleep(1500);
  await p.keyboard.down('w'); await sleep(1500); await p.keyboard.up('w'); await shot('09-ride-start');
  const wps = [[400,1500],[1600,1500]];
  for (const [x,y] of wps) { await tp(R, x, y, 'bike'); await sleep(600); }
  await sleep(2500); await shot('10-ride-hamza-call');
  await tp(R, 1600, 900, 'bike'); await sleep(1500); await shot('10b-north-ave');
  await tp(R, 1100, 1000, 'bike'); await sleep(800); await shot('10c-market');
  await sleep(8000);
  await tp(R, 1600, 500, 'bike'); await sleep(600); await tp(R, 2930, 600, 'bike');
  const O = 'M01Office'; await waitScene(O); await sleep(1500); await shot('11-office');
  await tp(O, 385, 185); await sleep(300); await p.keyboard.press('e'); await advance(O);
  await tp(O, 585, 185); await sleep(300); await p.keyboard.press('e'); await sleep(800); await shot('12-claim');
  let wrongDone = false;
  for (let i = 0; i < 120; i++) {
    await sleep(400);
    const st = await p.evaluate(() => { const s = window.__game.scene.getScene('M01Office'); return { step: s.step, busy: s.busy, choices: s.dialogue.choiceTexts.length }; });
    if (st.step !== 'claim' && !st.busy) break;
    if (st.choices) { if (!wrongDone) { await shot('12b-choices'); await p.keyboard.press('1'); wrongDone = true; } else await p.keyboard.press('3'); }
    else await p.keyboard.press('Space');
  }
  await shot('13-evening');
  await tp(O, 280, 495); await sleep(300); await p.keyboard.press('e'); await sleep(3000);
  for (let i = 0; i < 80; i++) { await sleep(400); if (i === 14) await shot('14-stranger'); if (!(await active()).includes(O)) break; await p.keyboard.press('Space'); }
  const N = 'M01Night'; await waitScene(N); await sleep(3500); await shot('15-night');
  await tp(N, 185, 210); await sleep(300); await p.keyboard.press('e'); await sleep(1500); await shot('16-note');
  for (let i = 0; i < 12; i++) { await sleep(400); await p.keyboard.press('Space'); }
  await sleep(1500); await shot('17-call'); await p.keyboard.press('e');
  for (let i = 0; i < 40; i++) { await sleep(400); if (!(await active()).includes(N)) break; await p.keyboard.press('Space'); }
  await waitScene('MissionComplete'); await sleep(4000); await shot('18-complete');
  const flags = await p.evaluate(() => localStorage.getItem('op-dhurandhar-save-v1'));
  console.log('save:', flags);
  console.log('voice clips loaded:', clips.ok, 'missing:', clips.missing);
  if (process.env.MOCK_TTS) {
    const spoken = await p.evaluate(() => window.__spoken);
    console.log('lines spoken:', spoken.length);
    console.log(spoken.slice(0, 8).map((x) => x.join(' | ')).join('\n'));
  }
  console.log('errors:', JSON.stringify(errs, null, 1));
  await b.close();
})();
