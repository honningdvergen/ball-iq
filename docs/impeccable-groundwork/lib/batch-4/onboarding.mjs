// Batch 4: first run and onboarding (src/screens/OnboardingScreen.jsx, and the
// static copy of it that index.html paints before the app loads).
//
// Who sees onboarding: an installed PWA or the native app, on a device with no
// biq_onboarded=1. A browser tab never does: main.jsx writes biq_onboarded=1
// before React mounts for any /play visit, and index.html's shell returns early
// when display-mode is not standalone. So every state here:
//   1. removes the harness's default biq_onboarded seed (seed value null), and
//   2. fakes an installed PWA with an init script: window.matchMedia answers
//      true for "(display-mode: standalone)" and navigator.standalone is true.
// Caveat: this fakes the JavaScript checks only. CSS @media (display-mode:
// standalone) rules in index.html and app.css cannot be faked from script, so
// anything those rules change is drawn as in a browser tab. The onboarding
// overlay itself is position:fixed over the whole screen, so it is not affected.
//
// The sample question is fixed in code (ONBOARD_SAMPLE, not a daily), so there
// is no spoiler concern on this screen.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

export const fakeStandalone = () => {
  const real = window.matchMedia ? window.matchMedia.bind(window) : null;
  window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q)
    ? { matches: true, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } }
    : real(q));
  try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch {}
};

// The harness's own textScale option passes no argument to its init script, so
// it sets font-size to "NaN%". This one works: it scales the root size, which
// is what rem- and %-based rules follow. Rules in px (most of this screen) do
// not follow it, which is itself the finding.
export const largeText = (scale) => (s) => {
  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.style.fontSize = `${s * 100}%`;
    document.documentElement.style.webkitTextSizeAdjust = `${s * 100}%`;
  });
};

const SEEDS = { biq_onboarded: null };
const SEL = {
  wrap: '.onboard-wrap',
  mark: '.onboard-mark',
  title: '.onboard-title',
  body: '.onboard-body',
  options: '.onboard-sample-opt',
  feedback: '.onboard-sample-fb',
  skip: '.onboard-skip',
  play: '.onboard-btn',
};

async function open(page, origin, { scale = null } = {}) {
  await page.addInitScript(fakeStandalone);
  if (scale) await page.addInitScript(largeText(scale), scale);
  await page.goto(`${origin}/play`, { waitUntil: 'domcontentloaded' });
  await page.locator('.onboard-wrap').waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(400);
}


// Drive one page to the pre-boot shell: app chunk held back, optional tap.
async function toShell(page, origin, answer) {
  await page.addInitScript(fakeStandalone);
  await page.route(/\/assets\/GameRoot-[^/]+\.js$/, async (route) => {
    await new Promise((r) => setTimeout(r, 20000));
    try { await route.continue(); } catch {}
  });
  await page.goto(`${origin}/play`, { waitUntil: 'domcontentloaded' });
  await page.locator('#preboot-onboard').waitFor({ state: 'visible', timeout: 8000 });
  // A script click: WebKit has no rendering frames here, so an actionability
  // check (which waits for one) can time out.
  if (answer) await page.evaluate(() => document.querySelector('[data-biq-opt="1"]').click());
  await page.waitForTimeout(500);
}

// The WebKit page goes to the shell as the runner expects; a Chromium page
// does the same and saves its own picture, because WebKit draws no frame there.
// Chromium is found the usual Playwright way, or at BIQ_CHROMIUM_PATH.
async function preboot(page, { origin, width }, state, answer) {
  await toShell(page, origin, answer);
  try {
    const require = createRequire(path.resolve('package.json'));
    const pw = require('playwright');
    const exe = process.env.BIQ_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
    const b = await pw.chromium.launch(exe ? { executablePath: exe } : {});
    const vp = width === 320 ? { width: 320, height: 568 } : { width: 393, height: 852 };
    const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/Oslo', serviceWorkers: 'block' });
    await c.route('**/*', (r) => (r.request().url().startsWith(origin) ? r.continue() : r.abort()));
    await c.addInitScript(() => { try { if (!sessionStorage.getItem('__s')) { localStorage.removeItem('biq_onboarded'); localStorage.setItem('ballIQ_guestMode', 'true'); localStorage.setItem('biq_consent_analytics', 'denied'); sessionStorage.setItem('__s', '1'); } } catch {} });
    const p = await c.newPage();
    await toShell(p, origin, answer);
    const out = path.resolve(process.env.BIQ_OUT || 'docs/impeccable-groundwork/out/batch-4');
    fs.mkdirSync(out, { recursive: true });
    await p.screenshot({ path: path.join(out, `onboarding-${state}-${width}-chromium.png`) });
    await b.close();
  } catch (e) {
    console.log(`  (no Chromium picture for ${state}: ${e.message.split('\n')[0]})`);
  }
}

export const states = [
  {
    // The static shell from index.html, before the app's code has arrived.
    // Reached by holding back the app chunk (GameRoot-*.js) for 20 seconds.
    // WebKit here draws NO frame while that chunk is pending
    // (requestAnimationFrame never fires), so its screenshot shows the splash,
    // not the shell, although the shell is in the DOM and answers taps.
    // Chromium draws the shell. So this state also saves a Chromium picture
    // beside the WebKit one (<name>-chromium.png). See batch-4-onboarding.md.
    screen: 'onboarding', state: 'preboot-shell', seeds: SEEDS, settle: 300,
    selectors: { shell: '#preboot-onboard', options: '#preboot-onboard [data-biq-opt]', skip: '[data-biq-act="skip"]' },
    run: async (page, ctx) => { await preboot(page, ctx, 'preboot-shell', false); },
  },
  {
    screen: 'onboarding', state: 'preboot-shell-answered', seeds: SEEDS, settle: 300,
    selectors: { shell: '#preboot-onboard', options: '#preboot-onboard [data-biq-opt]', start: '#preboot-start' },
    run: async (page, ctx) => { await preboot(page, ctx, 'preboot-shell-answered', true); },
  },
  {
    screen: 'onboarding', state: 'question', seeds: SEEDS, selectors: SEL,
    run: async (page, { origin }) => { await open(page, origin); },
  },
  {
    screen: 'onboarding', state: 'right', seeds: SEEDS, selectors: SEL, settle: 900,
    run: async (page, { origin }) => {
      await open(page, origin);
      await page.locator('.onboard-sample-opt').nth(1).click();
    },
  },
  {
    screen: 'onboarding', state: 'wrong', seeds: SEEDS, selectors: SEL, settle: 900,
    run: async (page, { origin }) => {
      await open(page, origin);
      await page.locator('.onboard-sample-opt').nth(0).click();
    },
  },
  {
    // Spanish is not live (I18N_LIVE=false), but an explicit biq_lang=es works.
    screen: 'onboarding', state: 'es-question', lang: 'es', seeds: SEEDS, selectors: SEL,
    run: async (page, { origin }) => { await open(page, origin); },
  },
  {
    // The longest copy on the screen: the Spanish wrong-answer line.
    screen: 'onboarding', state: 'es-wrong', lang: 'es', seeds: SEEDS, selectors: SEL, settle: 900,
    run: async (page, { origin }) => {
      await open(page, origin);
      await page.locator('.onboard-sample-opt').nth(3).click();
    },
  },
  {
    screen: 'onboarding', state: 'large-text-wrong', seeds: SEEDS, selectors: SEL, settle: 900,
    run: async (page, { origin }) => {
      await open(page, origin, { scale: 1.3 });
      await page.locator('.onboard-sample-opt').nth(0).click();
    },
  },
  {
    // What "Let's play" leads to: onboarding writes biq_onboarded=1 and opens
    // the Daily 7 (App.jsx onDone). Captured only to show the hand-off lands.
    screen: 'onboarding', state: 'after-play', seeds: SEEDS, daysBack: 5, settle: 1500,
    selectors: { wrap: '.onboard-wrap' },
    run: async (page, { origin }) => {
      await open(page, origin);
      await page.locator('.onboard-sample-opt').nth(1).click();
      await page.locator('.onboard-btn').click();
    },
  },
];
