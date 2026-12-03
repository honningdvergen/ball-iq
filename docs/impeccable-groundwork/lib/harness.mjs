// Shared capture harness for the Impeccable groundwork batches.
//
// What it does, and nothing more:
//   1. Serves the production build in dist/ on a local port (a tiny static
//      server with the SPA fallback, so /play?game=... reaches index.html).
//   2. Opens WebKit at the sizes asked for (393x852 and 320x568 by default).
//   3. Answers every request that leaves localhost: Supabase gets empty test
//      data, every other host is aborted. Nothing reaches the real backend.
//   4. Fakes the clock BACK by a number of days, with time still running, so a
//      daily game shows a past day and never today's or a future puzzle.
//   5. Seeds localStorage before the app boots (guest mode, onboarded,
//      analytics consent denied, plus whatever the batch adds).
//   6. Takes viewport screenshots named <screen>-<state>-<width>.png and
//      measures each one: positions of the main elements, text that is cut
//      off, and tappable things under 44 points tall.
//
// It changes nothing in the app. Run from the repository root after a build:
//   npm run build
//   node docs/impeccable-groundwork/capture-batch-2.mjs
//
// Environment knobs (all optional):
//   BIQ_DIST       folder to serve (default: dist)
//   BIQ_OUT        output folder (default: docs/impeccable-groundwork/out/batch-N)
//   BIQ_ONLY       comma list of screen names to run (default: all)
//   BIQ_STATES     comma list of state names to run (default: all)
//   BIQ_WIDTHS     comma list of widths, from 393,320,1024,1280 (default: 393,320,
//                  or the state's own `widths`)
//   BIQ_BROWSER    webkit (default) or chromium
//   BIQ_HEADED     1 to watch it run

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.resolve('package.json'));

export const SIZES = {
  393: { width: 393, height: 852 },
  320: { width: 320, height: 568 },
  // Wide windows (batch 8): a laptop browser, no touch, not a phone.
  1024: { width: 1024, height: 768 },
  1280: { width: 1280, height: 800 },
};
const isWide = (w) => w >= 1000;

// ── 1. Static server ────────────────────────────────────────────────────────
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain', '.xml': 'application/xml',
  '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
};

export function serveDist(dir = process.env.BIQ_DIST || 'dist') {
  const root = path.resolve(dir);
  if (!fs.existsSync(path.join(root, 'index.html'))) {
    throw new Error(`No build at ${root}. Run "npm run build" first.`);
  }
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(root, p);
    if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    try {
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!fs.existsSync(file)) {
        // SPA fallback for app paths only; a missing script or image is a 404,
        // not index.html (which WebKit would try to run as JavaScript).
        if (path.extname(p)) { res.writeHead(404); return res.end(); }
        file = path.join(root, 'index.html');
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      fs.createReadStream(file).pipe(res);
    } catch (e) { res.writeHead(500); res.end(String(e)); }
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ origin: `http://localhost:${port}`, close: () => new Promise((r) => server.close(r)) });
    });
  });
}

// ── 3. Network: Supabase gets test data, everything else off-host is aborted ─
// `supabaseData` maps a REST table or RPC name to a value (or a function of
// the request) so a batch can feed, for example, a crowd stat to a finish
// card. Anything not mapped gets an empty answer of the right shape.
export async function routeNetwork(context, origin, supabaseData = {}) {
  const log = [];
  await context.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.startsWith(origin) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
    const u = new URL(url);
    if (/\.supabase\.co$/.test(u.hostname)) {
      const m = u.pathname.match(/\/rest\/v1\/(rpc\/)?([^/?]+)/);
      const name = m ? (m[1] ? 'rpc/' : '') + m[2] : u.pathname;
      log.push(`supabase ${route.request().method()} ${name}`);
      let body;
      if (name in supabaseData) {
        const v = supabaseData[name];
        body = typeof v === 'function' ? v(route.request()) : v;
      } else if (u.pathname.startsWith('/auth/')) {
        // Signed out: no session, no user.
        return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'not_signed_in', message: 'test harness: signed out' }) });
      } else if (u.pathname.startsWith('/realtime/')) {
        return route.abort();
      } else {
        body = m && m[1] ? null : [];
      }
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    }
    log.push(`aborted ${u.hostname}`);
    return route.abort();
  });
  return log;
}

// ── 4 + 5. Clock and storage, set before any app script runs ───────────────
// daysBack: how many days the clock is moved back (time keeps running).
// The day is moved, not frozen, so timers, countdowns and animations behave.
export async function prepareContext(context, { daysBack = 0, atLocal = null, seeds = {}, extraInit = null } = {}) {
  await context.addInitScript(({ daysBack, atLocal, seeds }) => {
    // Clock: shift Date by a fixed offset. atLocal ('HH:MM') pins the start
    // time of day so a run does not cross midnight halfway through.
    const RealDate = Date;
    const realNow = RealDate.now();
    let target = realNow - daysBack * 86400000;
    if (atLocal) {
      const d = new RealDate(target);
      const [h, mi] = atLocal.split(':').map(Number);
      d.setHours(h, mi, 0, 0);
      target = d.getTime();
    }
    const offset = target - realNow;
    if (offset !== 0) {
      class FakeDate extends RealDate {
        constructor(...a) { if (a.length === 0) super(RealDate.now() + offset); else super(...a); }
        static now() { return RealDate.now() + offset; }
      }
      // eslint-disable-next-line no-global-assign
      Date = FakeDate;
    }
    // Storage seeds: written once per tab, so a reload inside a run keeps
    // whatever the app itself wrote since.
    try {
      if (!sessionStorage.getItem('__biq_seeded')) {
        for (const [k, v] of Object.entries(seeds)) {
          if (v === null) localStorage.removeItem(k);
          else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
        }
        sessionStorage.setItem('__biq_seeded', '1');
      }
    } catch {}
  }, { daysBack, atLocal, seeds });
  if (extraInit) await context.addInitScript(extraInit);
}

export const BASE_SEEDS = {
  ballIQ_guestMode: 'true', // a guest, not signed in
  biq_onboarded: '1', // past the first-run warm-up
  biq_consent_analytics: 'denied', // no consent banner over the bottom of the screen
};

// ── 6. Measurements ────────────────────────────────────────────────────────
// `selectors` maps a label to a CSS selector for the main elements of a state.
export async function measure(page, selectors = {}) {
  return page.evaluate((selectors) => {
    const r = (el) => { const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
    const visible = (el) => {
      const b = el.getBoundingClientRect();
      if (b.width === 0 || b.height === 0) return false;
      const s = getComputedStyle(el);
      if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false;
      return b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth;
    };
    const label = (el) => (el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    const cls = (el) => (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).slice(0, 3).join('.');
    const main = {};
    for (const [k, sel] of Object.entries(selectors)) {
      const els = [...document.querySelectorAll(sel)].filter(visible);
      main[k] = els.length ? (els.length === 1 ? r(els[0]) : els.slice(0, 12).map(r)) : null;
    }
    // Text cut off: an element whose own text overflows its box while it
    // clips (ellipsis, hidden overflow, or a line clamp).
    const cut = [];
    for (const el of document.querySelectorAll('body *')) {
      if (!visible(el) || !el.childNodes.length) continue;
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!hasText) continue;
      const s = getComputedStyle(el);
      const clips = s.overflow !== 'visible' || s.overflowX !== 'visible' || s.textOverflow === 'ellipsis' || s.webkitLineClamp !== 'none';
      if (!clips) continue;
      const b = el.getBoundingClientRect();
      // Screen-reader-only text (a 1x1 clipped box) is hidden on purpose.
      if (b.width <= 2 || b.height <= 2) continue;
      // WebKit reports scrollWidth == clientWidth when an ellipsis cut is
      // under one pixel, so also measure the text itself against the box.
      let textW = 0;
      if (s.textOverflow === 'ellipsis') {
        const range = document.createRange();
        range.selectNodeContents(el);
        textW = range.getBoundingClientRect().width;
      }
      const padX = parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth);
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1 || (textW && textW > b.width - padX + 0.25)) {
        cut.push({ text: el.innerText.trim().slice(0, 60), cls: cls(el), box: r(el), scrollW: el.scrollWidth, scrollH: el.scrollHeight, textW: textW ? Math.round(textW * 100) / 100 : undefined });
      }
    }
    // Spill: a box whose text is taller than the box, while nothing clips it,
    // so the lines run into whatever sits below (bigger text in a px height).
    const spill = [];
    for (const el of document.querySelectorAll('body *')) {
      if (!visible(el) || el.clientHeight < 4) continue;
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!hasText) continue;
      const s = getComputedStyle(el);
      if (s.overflowY !== 'visible' || s.webkitLineClamp !== 'none') continue;
      if (el.scrollHeight > el.clientHeight + 2) {
        spill.push({ text: el.innerText.trim().slice(0, 50), cls: cls(el), box: r(el), scrollH: el.scrollHeight });
        if (spill.length > 20) break;
      }
    }
    // Off-screen sideways: anything visible that runs past the right edge.
    const offRight = [];
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect();
      if (b.width && b.right > innerWidth + 1 && b.left < innerWidth && getComputedStyle(el).position !== 'fixed') {
        offRight.push({ cls: cls(el), tag: el.tagName.toLowerCase(), box: r(el) });
        if (offRight.length > 15) break;
      }
    }
    // Small taps: tappable and visible, under 44 tall (or under 44 wide).
    const small = [];
    const tappables = document.querySelectorAll('button, a[href], [role="button"], [role="tab"], input, select, textarea, label[for], [tabindex]:not([tabindex="-1"])');
    const seen = new Set();
    for (const el of tappables) {
      if (!visible(el) || seen.has(el)) continue;
      seen.add(el);
      if (el.disabled) continue;
      const b = el.getBoundingClientRect();
      if (b.height < 44 || b.width < 44) small.push({ label: label(el), tag: el.tagName.toLowerCase(), cls: cls(el), box: r(el) });
    }
    // Any pointer-cursor element that is not one of the above (React onClick on a div).
    for (const el of document.querySelectorAll('body div, body span, body li, body img, body svg')) {
      if (seen.has(el) || !visible(el)) continue;
      if (getComputedStyle(el).cursor !== 'pointer') continue;
      if (el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer') continue;
      const b = el.getBoundingClientRect();
      if (b.height < 44 || b.width < 44) small.push({ label: label(el), tag: el.tagName.toLowerCase(), cls: cls(el), box: r(el), via: 'cursor:pointer' });
    }
    // Fonts actually used by visible text, and font sizes in use.
    const fonts = {}; const sizes = {};
    for (const el of document.querySelectorAll('body *')) {
      if (!visible(el)) continue;
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!hasText) continue;
      const s = getComputedStyle(el);
      const fam = s.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      fonts[fam] = (fonts[fam] || 0) + 1;
      sizes[s.fontSize] = (sizes[s.fontSize] || 0) + 1;
    }
    return {
      viewport: { w: innerWidth, h: innerHeight },
      scrollHeight: document.documentElement.scrollHeight,
      main, cutOff: cut, spill, offRight, smallTaps: small, fontsUsed: fonts, fontSizesUsed: sizes,
      interLoaded: document.fonts ? [...document.fonts].some((f) => f.family.replace(/["']/g, '') === 'Inter' && f.status === 'loaded') : null,
    };
  }, selectors);
}

// ── Runner ─────────────────────────────────────────────────────────────────
// A state is { screen, state, daysBack?, seeds?, supabase?, lang?, textScale?,
//              widths? (its own sizes), isMobile? (false: WebKit without its
//              phone mode, which hides Notification and PushManager),
//              offline?, run: async (page, ctx) => {}, selectors?: {} }.
// run() drives the page to the state; it may throw SKIP('why') to record a
// state that cannot be reached and carry on.
export class Skip extends Error {}
export const SKIP = (why) => { throw new Skip(why); };

export async function runBatch({ batch, states, outDir }) {
  const pw = require('playwright');
  const browserName = process.env.BIQ_BROWSER || 'webkit';
  const only = (process.env.BIQ_ONLY || '').split(',').filter(Boolean);
  const onlyStates = (process.env.BIQ_STATES || '').split(',').filter(Boolean);
  const widths = (process.env.BIQ_WIDTHS || '393,320').split(',').map(Number);
  const out = path.resolve(process.env.BIQ_OUT || outDir || `docs/impeccable-groundwork/out/batch-${batch}`);
  fs.mkdirSync(out, { recursive: true });
  const server = await serveDist();
  const browser = await pw[browserName].launch({ headless: process.env.BIQ_HEADED !== '1' });
  const results = [];
  try {
    for (const st of states) {
      if (only.length && !only.includes(st.screen)) continue;
      if (onlyStates.length && !onlyStates.includes(st.state)) continue;
      // A state may name its own widths (the wide-window states do); the
      // BIQ_WIDTHS knob still narrows them when it is set.
      const ws = st.widths ? st.widths.filter((x) => !process.env.BIQ_WIDTHS || widths.includes(x)) : widths;
      for (const w of ws) {
        const name = `${st.screen}-${st.state}-${w}`;
        const t0 = Date.now();
        const context = await browser.newContext({
          viewport: SIZES[w], deviceScaleFactor: isWide(w) ? 1 : 2, isMobile: st.isMobile ?? (browserName !== 'firefox' && !isWide(w)),
          hasTouch: !isWide(w), locale: st.lang === 'es' ? 'es-ES' : 'en-GB', timezoneId: 'Europe/Oslo',
          serviceWorkers: 'block', reducedMotion: st.reducedMotion ? 'reduce' : 'no-preference',
        });
        const netLog = await routeNetwork(context, server.origin, st.supabase || {});
        await prepareContext(context, {
          daysBack: st.daysBack ?? 0,
          atLocal: st.atLocal ?? '12:00',
          seeds: { ...BASE_SEEDS, ...(st.lang ? { biq_lang: st.lang } : {}), ...(st.seeds || {}) },
        });
        // Large text. The app sets its sizes in px, so a bigger root font size
        // alone changes nothing; CSS zoom on <html> is the stand-in (it also
        // narrows the layout, as iOS Larger Text does in effect). It is not
        // Dynamic Type: confirm on a phone before ruling on it.
        if (st.textScale) {
          await context.addInitScript((s) => {
            document.addEventListener('DOMContentLoaded', () => {
              document.documentElement.style.fontSize = `${s * 100}%`;
              document.documentElement.style.zoom = String(s);
            });
          }, st.textScale);
        }
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        let status = 'ok'; let note = '';
        try {
          await st.run(page, { origin: server.origin, width: w, context });
          if (st.offline) await context.setOffline(true);
          await page.waitForTimeout(st.settle ?? 600);
          await page.screenshot({ path: path.join(out, `${name}.png`) });
          const m = await measure(page, st.selectors || {});
          results.push({ name, screen: st.screen, state: st.state, width: w, status, ms: Date.now() - t0, url: page.url(), ...m, pageErrors: errors, network: [...new Set(netLog)] });
        } catch (e) {
          status = e instanceof Skip ? 'skipped' : 'failed'; note = e.message.split('\n')[0];
          try { await page.screenshot({ path: path.join(out, `${name}--${status}.png`) }); } catch {}
          results.push({ name, screen: st.screen, state: st.state, width: w, status, note, pageErrors: errors, url: page.url() });
        }
        console.log(`${status.padEnd(7)} ${name}${note ? '  (' + note + ')' : ''}`);
        await context.close();
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }
  const file = path.join(out, `measurements-batch-${batch}.json`);
  fs.writeFileSync(file, JSON.stringify({ batch, browser: browserName, ranAt: new Date().toISOString(), results }, null, 2));
  const counts = results.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {});
  console.log(`\n${results.length} captures: ${JSON.stringify(counts)}\nShots and ${path.basename(file)} in ${out}`);
  return results;
}

// ── Small helpers the batch scripts share ──────────────────────────────────
export async function openApp(page, origin, query = '') {
  await page.goto(`${origin}/play${query}`, { waitUntil: 'domcontentloaded' });
  // The splash hides once the game tree mounts.
  await page.waitForFunction(() => !document.querySelector('.biq-splash') || getComputedStyle(document.querySelector('.biq-splash')).opacity === '0' || document.querySelector('#root')?.children.length > 0, null, { timeout: 15000 });
  await page.waitForTimeout(800);
}

export async function tapText(page, re, { timeout = 5000 } = {}) {
  const loc = page.getByText(re).first();
  await loc.waitFor({ state: 'visible', timeout });
  await loc.click();
}

// Local date key the app's dailies use (YYYY-MM-DD in the device's zone),
// for a clock moved back `daysBack` days.
export function pastDayKey(daysBack) {
  const d = new Date(Date.now() - daysBack * 86400000);
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
