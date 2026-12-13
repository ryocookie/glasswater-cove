// Screenshot taker and play-test for Glasswater Cove.
//   node tools/shots.mjs          take the shots.json screenshots into screenshots/
//   node tools/shots.mjs --play   drive real input cast->bite->fight->catch, then let
//                                 the autopilot fish a full day to the summary and buy
//                                 gear at the shop; prints PASS lines, exits 1 on failure
// Needs Playwright in tools/node_modules (playwright-core + a Chromium build).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const PORT = 8917;
const BASE = `http://127.0.0.1:${PORT}`;
const playMode = process.argv.includes('--play');

function findChromium() {
  const candidates = [
    process.env.CHROMIUM_PATH,
    `${process.env.HOME}/.cache/puppeteer/chrome/linux-157.0.8103.50/chrome-linux64/chrome`,
    `${process.env.HOME}/.cache/puppeteer/chrome-headless-shell/linux-157.0.8103.50/chrome-headless-shell-linux64/chrome-headless-shell`,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
  ].filter(Boolean);
  for (const c of candidates) {
    try {
      statSync(c);
      return c;
    } catch { /* keep looking */ }
  }
  return undefined; // let playwright-core try its own registry
}

async function waitForServer() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`${BASE}/index.html`);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('serve.ts did not come up');
}

async function stateOf(page) {
  return page.evaluate(() => window.__glasswater.summary());
}

async function waitPhase(page, phases, timeoutMs, label) {
  const t0 = Date.now();
  for (;;) {
    const s = await stateOf(page);
    if (phases.includes(s.phase)) return s;
    if (Date.now() - t0 > timeoutMs) throw new Error(`timeout waiting for ${label}; last phase ${s.phase}`);
    await new Promise((r) => setTimeout(r, 70));
  }
}

async function takeShots(page) {
  const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
  mkdirSync(join(root, 'screenshots'), { recursive: true });
  for (const shot of shots) {
    await page.goto(`${BASE}/${shot.query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 20000 });
    await page.waitForTimeout(120);
    const path = join(root, 'screenshots', shot.name);
    let quality = 84;
    await page.screenshot({ path, type: 'jpeg', quality });
    while (statSync(path).size > 262144 && quality > 40) {
      quality -= 12;
      await page.screenshot({ path, type: 'jpeg', quality });
    }
    console.log(`SHOT ${shot.name} ${statSync(path).size} bytes q=${quality}`);
  }
}

async function playTest(page, externalRequests) {
  const pass = (label) => console.log(`PASS ${label}`);
  await page.goto(`${BASE}/?seed=7`, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__glasswater, null, { timeout: 15000 });

  // (a) Real input: Enter starts the day, mouse aims and charges, release casts.
  await page.keyboard.press('Enter');
  await waitPhase(page, ['aim'], 5000, 'aim after Enter');
  pass('title -> day start via Enter');
  await page.mouse.move(900, 300);
  await page.mouse.down();
  const t0 = Date.now();
  for (;;) {
    const power = await page.evaluate(() => window.__glasswater.state().power);
    if (power >= 0.7) break;
    if (Date.now() - t0 > 5000) throw new Error('power never charged');
    await page.waitForTimeout(40);
  }
  await page.mouse.up();
  await waitPhase(page, ['waiting', 'bite'], 6000, 'bobber down');
  pass('cast lands, bobber afloat');

  // Hook on the bite with a real Space press.
  await waitPhase(page, ['bite'], 20000, 'bite window');
  await page.keyboard.press('Space');
  await waitPhase(page, ['fight'], 4000, 'fight after hook');
  pass('bite hooked with Space');

  // Fight with real key holds, reading tension like a player would.
  const fightStart = Date.now();
  let spaceDown = false;
  for (;;) {
    const s = await page.evaluate(() => {
      const st = window.__glasswater.state();
      return { phase: st.phase, tension: st.tension, surging: st.surging, catches: st.catches.length };
    });
    if (s.phase === 'caught') break;
    if (s.phase !== 'fight') throw new Error(`fight ended in phase ${s.phase}`);
    const want = s.tension < 0.58 && s.surging <= 0;
    if (want && !spaceDown) { await page.keyboard.down('Space'); spaceDown = true; }
    if (!want && spaceDown) { await page.keyboard.up('Space'); spaceDown = false; }
    if (Date.now() - fightStart > 60000) throw new Error('fight never landed');
    await page.waitForTimeout(60);
  }
  if (spaceDown) await page.keyboard.up('Space');
  const after = await stateOf(page);
  if (after.catches < 1 || after.coins <= 0) throw new Error(`catch not banked: ${JSON.stringify(after)}`);
  pass(`tension fight won, catch banked (${after.catches} fish, ${after.coins} coins)`);
  await page.keyboard.press('Enter');
  await waitPhase(page, ['aim'], 4000, 'back to aim');
  pass('catch card dismissed, ready to cast again');

  // (b) Autopilot fishes a full day to the end-of-day summary.
  await page.goto(`${BASE}/?seed=11`, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__glasswater, null, { timeout: 15000 });
  let sawDayEnd = false;
  let s = await stateOf(page);
  const startDay = s.day;
  for (let i = 0; i < 1200 && !sawDayEnd; i += 1) {
    s = await page.evaluate(() => window.__glasswater.autoStep(0.25, 900));
    // The autopilot confirms the summary at once, so a rolled-over day also proves it.
    if (s.phase === 'day-end' || s.day > startDay) sawDayEnd = true;
  }
  if (!sawDayEnd) throw new Error(`autopilot never reached day-end: ${JSON.stringify(s)}`);
  if (s.catches < 2) throw new Error(`autopilot caught too little: ${JSON.stringify(s)}`);
  pass(`autopilot full day -> summary (${s.catches} fish, day worth ${s.totalValue} coins)`);

  // Next day, then a real-key shop purchase once coins allow.
  s = await stateOf(page);
  if (s.phase === 'day-end') await page.keyboard.press('Enter');
  for (let i = 0; i < 600; i += 1) {
    s = await stateOf(page);
    if (s.coins >= 50 && s.phase === 'aim') break;
    s = await page.evaluate(() => window.__glasswater.autoStep(0.5, 900));
    if (s.phase === 'day-end') await page.keyboard.press('Enter');
  }
  s = await stateOf(page);
  if (s.coins < 50) throw new Error(`never earned 50 coins: ${JSON.stringify(s)}`);
  const coinsBefore = s.coins;
  await page.keyboard.press('b');
  await page.waitForTimeout(150);
  s = await stateOf(page);
  if (!s.shopOpen) throw new Error('shop did not open with B');
  await page.keyboard.press('3'); // lure track: Copper Spoon, 50 coins
  await page.waitForTimeout(200);
  s = await stateOf(page);
  if (s.gear.lure !== 1 || s.coins !== coinsBefore - 50) {
    throw new Error(`shop purchase failed: ${JSON.stringify(s)} (coins before ${coinsBefore})`);
  }
  pass(`shop purchase via B + 3 (Copper Spoon, coins ${coinsBefore} -> ${s.coins})`);
  await page.keyboard.press('Escape');

  if (externalRequests.length > 0) throw new Error(`external requests made: ${externalRequests.join(', ')}`);
  pass('no network requests beyond the local server');
}

async function main() {
  const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: root, stdio: 'ignore' });
  try {
    await waitForServer();
    const exe = findChromium();
    const browser = await chromium.launch(exe ? { executablePath: exe } : {});
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      const externalRequests = [];
      page.on('request', (req) => {
        const url = req.url();
        if (!url.startsWith(BASE) && !url.startsWith('data:')) externalRequests.push(url);
      });
      page.on('pageerror', (err) => console.error(`PAGEERROR ${err.message}`));
      if (playMode) await playTest(page, externalRequests);
      else await takeShots(page);
    } finally {
      await browser.close();
    }
  } finally {
    server.kill();
  }
}

main().then(
  () => { if (playMode) console.log('PLAYTEST COMPLETE'); },
  (err) => { console.error(`FAIL ${err.message}`); process.exit(1); },
);
