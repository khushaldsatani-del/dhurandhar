/**
 * Automated end-to-end playthrough of Mission 01 (3D build) with screenshots.
 * Usage:  npm run dev            (in another terminal)
 *         node tools/playtest-m01.cjs [baseUrl]
 * Env:    ADULT=1  → answer the 18+ check with Yes    VOICE_LANG=en → English voice track
 * Screenshots go to tools/.shots/. Requires Playwright + Chromium (software WebGL is fine, just slow).
 */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const OUT = path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
const BASE = process.argv[2] || 'http://localhost:5173/';

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const errs = [];
  const clips = { ok: 0, missing: 0 };
  p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('response', (r) => r.url().includes('/voice/') && (r.status() < 400 ? clips.ok++ : clips.missing++));
  const sleep = (ms) => p.waitForTimeout(ms);
  const shot = (n) => p.screenshot({ path: `${OUT}/${n}.png` });
  const key = () => p.evaluate(() => window.__game.current && window.__game.current.key);
  const busy = () => p.evaluate(() => !!(window.__game.current && window.__game.current.busy));
  const choicesOpen = () => p.evaluate(() => !!document.querySelector('.choices:not(.hidden)'));
  async function waitScene(k, ms = 60000) {
    const t = Date.now();
    while (Date.now() - t < ms) {
      if ((await key()) === k) return true;
      await sleep(300);
    }
    console.log('TIMEOUT waiting for', k, 'at', await key());
    return false;
  }
  /** Press through dialogue until the scene is free (or leaves). choice = key to press on choices. */
  async function advance(k, choice = '1', max = 200) {
    for (let i = 0; i < max; i++) {
      await sleep(350);
      if ((await key()) !== k) return;
      if (!(await busy())) return;
      if (await choicesOpen()) await p.keyboard.press(choice);
      else await p.keyboard.press('Space');
    }
    console.log('still busy in', k);
  }
  const tp = (x, z) => p.evaluate(([x, z]) => {
    const s = window.__game.current;
    s.player.x = x;
    s.player.z = z;
    s.player.sync();
  }, [x, z]);
  const use = async (x, z) => {
    await tp(x, z);
    await sleep(400);
    await p.keyboard.press('e');
  };

  await p.goto(BASE);
  await p.evaluate((lang) => {
    try {
      localStorage.setItem('op-dhurandhar-settings-v2', JSON.stringify({ voice: true, voiceLang: lang, subtitles: 'en', adult: false, ageConfirmed: false, ageAsked: false }));
    } catch {}
  }, process.env.VOICE_LANG === 'en' ? 'en' : 'hi');
  await p.reload();
  await sleep(1500);
  await shot('01-title');
  await p.keyboard.press('Enter');
  await sleep(500);
  await p.keyboard.press(process.env.ADULT ? 'y' : 'n');
  await waitScene('M01Opening');
  await sleep(14000);
  await shot('02-opening');
  await p.keyboard.press('Escape');

  const A = 'M01Apartment';
  await waitScene(A);
  await sleep(2500);
  await shot('03-wakeup');
  await advance(A);
  await use(2.5, 1.0); // alarm
  await advance(A);
  await shot('04-apartment');
  await use(4.0, 1.4); // wardrobe
  await advance(A);
  await use(2.0, 4.6); // photos
  await sleep(1500);
  await shot('05-photos');
  await advance(A);
  await use(10.4, 1.6); // Maa
  await sleep(3000);
  await shot('06-breakfast');
  await advance(A, '1');
  await use(0.6, 7); // door

  const R = 'M01Ride';
  await waitScene(R);
  await sleep(3000);
  await p.keyboard.down('w');
  await sleep(5000);
  await p.keyboard.up('w');
  await shot('07-ride');
  await p.evaluate(() => {
    const s = window.__game.current;
    s.bike.x = 380;
    s.bike.z = 373;
    s.bike.yaw = -Math.PI / 2;
  });
  await sleep(4000);
  await shot('08-ride-mainroad');
  await p.evaluate(() => {
    const s = window.__game.current;
    s.bike.x = 730;
    s.bike.z = 139;
    s.bike.v = 0;
  });

  const O = 'M01Office';
  await waitScene(O);
  await sleep(2500);
  await shot('09-office');
  await use(7, 4.6); // Hamza
  await advance(O);
  await use(11, 4.6); // desk / claim
  await sleep(1200);
  await shot('10-claim');
  let wrong = false;
  for (let i = 0; i < 300; i++) {
    await sleep(400);
    const st = await p.evaluate(() => ({ step: window.__game.current.step, busy: window.__game.current.busy }));
    if (st.step === 'chai' && !st.busy) break;
    if (await choicesOpen()) {
      await p.keyboard.press(wrong ? '3' : '1');
      wrong = true;
    } else await p.keyboard.press('Space');
  }
  await shot('11-evening');
  await use(5, 15.3); // stall
  for (let i = 0; i < 400; i++) {
    await sleep(400);
    if (i === 30) await shot('12-stranger');
    if ((await key()) !== O) break;
    await p.keyboard.press('Space');
  }

  const N = 'M01Night';
  await waitScene(N);
  await sleep(3500);
  await shot('13-night');
  await use(1.4, 2.3);
  await sleep(1500);
  await shot('14-note');
  for (let i = 0; i < 120; i++) {
    await sleep(400);
    if (await p.evaluate(() => !!document.querySelector('.screen'))) break;
    await p.keyboard.press('Space');
  }
  await sleep(3000);
  await shot('15-complete');
  console.log('save:', await p.evaluate(() => localStorage.getItem('op-dhurandhar-save-v1')));
  console.log('voice clips loaded:', clips.ok, 'missing:', clips.missing);
  console.log('errors:', JSON.stringify(errs.slice(0, 10), null, 1));
  await b.close();
})();
