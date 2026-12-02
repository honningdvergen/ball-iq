// Batch 6: Stitch-up (web only). States for capture-batch-6.mjs (see batch-6-stitch-up.md).
//
// SPOILER RULE. A stitch-up is built on a Transfer Trail (or scheduled Mystery
// Player) career, so:
//   - the player picked and played is a Trail answer from a PAST day, 10 to 60
//     days back, worked out at run time from the app's own source;
//   - that player is also no daily answer from 3 days ago to 120 days ahead;
//   - the builder's five random "ideas", and any search result list, are checked
//     at run time against every daily answer from 3 days ago to 30 days ahead
//     (Trail and Mystery, the app's own dailyAnswerNames), the same month the
//     app's own Mystery race bars; a list that holds one is reloaded or the
//     state is skipped, never captured. A wider window cannot be met: the Trail
//     schedule comes round again, so over 400 days every career in the pool is
//     some later day's answer (measured 2 Dec 2026: 203 of 203);
//   - no name is written to any file or printed. Names live in memory only.
//
// The app's own modules load through Vite's SSR loader (lib/stitch.js imports
// JSON), started once and closed as soon as the modules are loaded.
import path from 'node:path';
import { openApp, SKIP } from '../harness.mjs';
import { osloDay } from '../batch-2/footle.mjs';

let ctx = null;
export async function lib() {
  if (ctx) return ctx;
  const { createServer } = await import(path.resolve('node_modules/vite/dist/node/index.js'));
  const server = await createServer({ root: path.resolve('.'), logLevel: 'silent', server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  const st = await server.ssrLoadModule('/src/lib/stitch.js');
  const tk = await server.ssrLoadModule('/src/lib/stitchToken.js');
  const tr = await server.ssrLoadModule('/src/lib/trail.js');
  const pf = await server.ssrLoadModule('/src/lib/profanity.js');
  const mp = await server.ssrLoadModule('/src/lib/mysteryPlayer.js');
  const pool = (await server.ssrLoadModule('/src/data/mysteryPool.json')).default;
  const sched = (await server.ssrLoadModule('/src/data/mysterySchedule.json')).default;
  await server.close();
  // The Trail comes round again, so its window is a month (a year would bar
  // every career). The Mystery daily does not: its schedule is one list of 400
  // days, so every Mystery answer from 3 days ago to the list's end is barred,
  // and only one from before that counts as past.
  const today = mp.mysteryDayIndex(new Date());
  const nameOf = new Map(pool.map((r) => [r.id, r.name]));
  const mysteryFuture = new Set();
  const mysteryPast = new Set();
  for (let d = today - 3; mp.answerIdForDay(sched, d); d++) mysteryFuture.add(tr.normaliseGuess(nameOf.get(mp.answerIdForDay(sched, d)) || ''));
  for (let d = today - 4; mp.answerIdForDay(sched, d); d--) mysteryPast.add(tr.normaliseGuess(nameOf.get(mp.answerIdForDay(sched, d)) || ''));
  for (const k of mysteryFuture) mysteryPast.delete(k);
  const window = (to) => { const u = new Set(mysteryFuture); for (let d = -3; d <= to; d++) for (const n of st.dailyAnswerNames(new Date(Date.now() + d * 86400000))) u.add(n); return u; };
  ctx = { st, tk, tr, pf, unsafe: window(30), unsafePicked: window(120), mysteryPast };
  return ctx;
}
const D = 5; // the page's clock, 5 days back

// The past Trail answer with the longest career (ties: the longest name),
// 10 to 60 days back, that the builder lists on the page's day.
async function pastPlayer() {
  const { st, tr, unsafePicked: unsafe } = await lib();
  const list = st.stitchPlayers(osloDay(D).date);
  const listed = new Set(list.map((p) => p.id));
  let best = null;
  for (let b = 10; b <= 60; b++) {
    const a = tr.getTrailAnswer(osloDay(b).date);
    if (!a) continue;
    const p = list.find((x) => x.src === 't' && x.key === a.key);
    if (!p || !listed.has(p.id) || unsafe.has(tr.normaliseGuess(p.name))) continue;
    const score = p.clubs.length * 100 + p.name.length;
    if (!best || score > best.score) best = { p, score };
  }
  if (!best) SKIP('no past Trail answer listed for a stitch-up');
  return best.p;
}
async function tokenFor({ shown = 2, taunt = 3, name = 'Alex', tally = [0, 0] } = {}) {
  const { st, tk } = await lib();
  const p = await pastPlayer();
  return tk.makeStitchToken({ hash: st.stitchHashOf(p), shown, taunt, name, tally });
}
// Names on screen must be safe before a picture is taken.
export async function namesSafe(page, sel) {
  const { tr, unsafe } = await lib();
  const names = await page.locator(sel).allInnerTexts();
  return names.every((n) => !unsafe.has(tr.normaliseGuess(n)));
}
// Random lists (the builder's five ideas, a search, a dropdown) often hold a
// recent or future daily answer: with every future Mystery answer barred, only
// about a third of the Trail careers are safe. So before the picture each such
// name is swapped, in the page only, for a safe Trail name of about the same
// length. The layout stays the app's own; the name is never read or written.
// Returns how many were swapped.
export async function maskNames(page, sel) {
  const { st, tr, unsafe } = await lib();
  const safe = st.stitchPlayers(osloDay(D).date).filter((x) => x.src === 't' && !unsafe.has(tr.normaliseGuess(x.name))).map((x) => x.name);
  const texts = await page.locator(sel).allInnerTexts();
  const shown = new Set(texts.map((t) => tr.normaliseGuess(t)));
  const swaps = [];
  texts.forEach((t, i) => {
    if (!unsafe.has(tr.normaliseGuess(t))) return;
    const pool = safe.filter((n) => !shown.has(tr.normaliseGuess(n)));
    const by = pool.sort((a, b) => Math.abs(a.length - t.length) - Math.abs(b.length - t.length))[0];
    if (!by) return;
    shown.add(tr.normaliseGuess(by));
    swaps.push([i, by]);
  });
  if (swaps.length) await page.evaluate(([q, sw]) => { const els = document.querySelectorAll(q); for (const [i, n] of sw) if (els[i]) els[i].textContent = n; }, [sel, swaps]);
  if (!(await namesSafe(page, sel))) SKIP('a recent or future daily answer could not be swapped out');
  return swaps.length;
}

async function openBuild(page, origin) {
  await page.goto(`${origin}/play?stitch=new`, { waitUntil: 'domcontentloaded' });
  await page.locator('.st-screen').waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(400);
  await maskNames(page, '.st-pick-name');
}
async function pick(page, origin) {
  const p = await pastPlayer();
  await openBuild(page, origin);
  await page.locator('.st-search .st-input').fill(p.name);
  await page.waitForTimeout(300);
  await page.locator('.st-pick', { hasText: p.name }).first().click();
  await page.locator('.st-career').waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForTimeout(300);
}
async function share(page, origin) {
  await pick(page, origin);
  await page.locator('.st-taunt').nth(3).click();
  await page.locator('#st-name').fill('Alex');
  await page.locator('.st-solid').click();
  await page.locator('.st-card').waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForTimeout(300);
}
async function receive(page, origin, opts) {
  const tok = await tokenFor(opts);
  await page.goto(`${origin}/play?stitch=${encodeURIComponent(tok)}`, { waitUntil: 'domcontentloaded' });
  await page.locator('.st-taunt-in').waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(500);
}
async function finish(page, origin, { win, opts } = {}) {
  await receive(page, origin, opts);
  if (win) {
    const p = await pastPlayer();
    const input = page.locator('.screen input').first();
    await input.click();
    await input.fill(p.name);
    await page.waitForTimeout(300);
    await input.press('Enter');
  } else {
    for (let i = 0; i < 8 && !(await page.locator('.st-h2h').count()); i++) {
      await page.locator('.screen > button').last().click();
      await page.waitForTimeout(500);
    }
  }
  await page.locator('.st-h2h').waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(600);
}
const bottom = async (p) => { await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(300); };
const top = async (p) => { await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200); };
// Today's Trail (the page's day) already played: the finish's solid button then
// says "Back to the app" (StitchUp.jsx trailOpen). A status only, no answer.
const trailDone = () => ({ [`biq_trail_${osloDay(D).ymd}`]: JSON.stringify({ status: 'won', attempts: [] }) });

const S = { title: '.st-title', sub: '.st-sub', search: '.st-search', list: '.st-list', picks: '.st-pick', career: '.st-career', clubs: '.st-club', step: '.st-step', rounds: '.st-round', taunts: '.st-taunt', name: '#st-name', solid: '.st-solid', links: '.st-link', card: '.st-card', url: '.st-url', banner: '.st-taunt-in', h2h: '.st-h2h', header: '.gh' };
const base = { screen: 'stitch', daysBack: D, selectors: S, settle: 700 };

export const states = [
  // ── Build ──
  { ...base, state: 'build-ideas', run: (p, c) => openBuild(p, c.origin) },
  { ...base, state: 'build-search', run: async (p, c) => {
    const pl = await pastPlayer();
    await openBuild(p, c.origin);
    await p.locator('.st-search .st-input').fill(pl.name.split(' ').slice(-1)[0].slice(0, 4));
    await p.waitForTimeout(300);
    await maskNames(p, '.st-pick-name');
  } },
  { ...base, state: 'build-no-results', run: async (p, c) => { await openBuild(p, c.origin); await p.locator('.st-search .st-input').fill('Zqxw'); await p.waitForTimeout(300); } },
  { ...base, state: 'build-picked', run: (p, c) => pick(p, c.origin) },
  { ...base, state: 'build-picked-foot', run: async (p, c) => { await pick(p, c.origin); await bottom(p); } },
  { ...base, state: 'build-more-shown', run: async (p, c) => { await pick(p, c.origin); for (let i = 0; i < 6; i++) { const b = p.locator('.st-round').nth(1); if (await b.isDisabled()) break; await b.click(); await p.waitForTimeout(100); } await p.locator('.st-step').scrollIntoViewIfNeeded(); } },
  { ...base, state: 'build-bad-name', run: async (p, c) => {
    const { pf } = await lib();
    await pick(p, c.origin);
    // A term from the app's own list, read at run time and never written down.
    const src = await import('node:fs').then((fs) => fs.readFileSync(path.resolve('src/lib/profanity.js'), 'utf8'));
    const terms = [...src.matchAll(/'([a-z]{4,8})'/g)].map((m) => m[1]).filter((w) => pf.isProfaneUsername(w));
    if (!terms.length) SKIP('no term from the list to try');
    await p.locator('#st-name').fill(terms[0]);
    await p.locator('.st-solid').click();
    await p.locator('.st-err').waitFor({ state: 'visible', timeout: 3000 });
    await bottom(p);
  } },
  { ...base, state: 'build-long-name', run: async (p, c) => { await pick(p, c.origin); await p.locator('#st-name').fill('Maximilian-Alexander'); await bottom(p); } },
  // ── Share ──
  { ...base, state: 'share', run: (p, c) => share(p, c.origin) },
  { ...base, state: 'share-copied', run: async (p, c) => {
    await share(p, c.origin);
    await p.evaluate(() => { try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch { /* nothing */ } });
    await p.locator('.st-link').first().click();
    await p.waitForTimeout(400);
  } },
  // ── Receive and play ──
  { ...base, state: 'receive', run: (p, c) => receive(p, c.origin) },
  { ...base, state: 'receive-tally', run: (p, c) => receive(p, c.origin, { tally: [2, 1], name: 'Kristoffer' }) },
  { ...base, state: 'receive-no-name', run: (p, c) => receive(p, c.origin, { name: '' }) },
  { ...base, state: 'won', run: async (p, c) => { await finish(p, c.origin, { win: true }); await top(p); } },
  { ...base, state: 'won-foot', run: async (p, c) => { await finish(p, c.origin, { win: true }); await bottom(p); } },
  { ...base, state: 'won-trail-done', seeds: trailDone(), run: async (p, c) => { await finish(p, c.origin, { win: true }); await bottom(p); } },
  { ...base, state: 'lost', run: async (p, c) => { await finish(p, c.origin, { win: false }); await bottom(p); } },
  { ...base, state: 'reopened', run: async (p, c) => {
    await finish(p, c.origin, { win: true });
    const tok = await tokenFor();
    await p.goto(`${c.origin}/play?stitch=${encodeURIComponent(tok)}`, { waitUntil: 'domcontentloaded' });
    await p.locator('.st-h2h').waitFor({ state: 'visible', timeout: 15000 });
    await bottom(p);
  } },
  { ...base, state: 'send-back', run: async (p, c) => {
    await finish(p, c.origin, { win: true, opts: { name: 'Kristoffer', tally: [1, 1] } });
    await p.locator('.st-link', { hasText: /back/i }).click();
    await p.locator('.st-screen').waitFor({ state: 'visible', timeout: 5000 });
    await p.waitForTimeout(400);
    await maskNames(p, '.st-pick-name');
  } },
  // A well-formed link whose player is in no list (there is no expiry: a link
  // goes bad only when its player leaves the verified list, StitchUp.jsx:326).
  { ...base, state: 'unknown-player', run: async (p, c) => {
    const { st, tk } = await lib();
    const hash = 'zzzzzzz';
    if (st.findStitchPlayer(hash)) SKIP('the made-up hash matched a player');
    const tok = tk.makeStitchToken({ hash, shown: 2, taunt: 3, name: 'Alex', tally: [0, 0] });
    await p.goto(`${c.origin}/play?stitch=${encodeURIComponent(tok)}`, { waitUntil: 'domcontentloaded' });
    await p.locator('.st-screen').waitFor({ state: 'visible', timeout: 15000 });
  } },
  // ── Broken, edge, language, size ──
  { ...base, state: 'broken', run: async (p, c) => { await p.goto(`${c.origin}/play?stitch=not-a-real-token`, { waitUntil: 'domcontentloaded' }); await p.locator('.st-screen').waitFor({ state: 'visible', timeout: 15000 }); } },
  { ...base, state: 'signed-out', seeds: { ballIQ_guestMode: null }, run: (p, c) => receive(p, c.origin) },
  { ...base, state: 'build-es', lang: 'es', run: (p, c) => pick(p, c.origin) },
  { ...base, state: 'receive-es', lang: 'es', run: (p, c) => receive(p, c.origin) },
  { ...base, state: 'build-large-text', textScale: 1.3, run: (p, c) => pick(p, c.origin) },
  { ...base, state: 'receive-large-text', textScale: 1.3, run: (p, c) => receive(p, c.origin) },
  // Loading: the screen's own chunk held back, so its Suspense fallback shows.
  { ...base, state: 'loading', settle: 150, run: async (p, c) => {
    await p.route(/\/assets\/StitchUp-[^/]*\.js$/, () => new Promise(() => {}));
    await p.goto(`${c.origin}/play?stitch=new`, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(2500);
  } },
  // Error: the chunk fails. main.jsx's reload guard is pre-spent (as in batch 2)
  // so the screen's own error boundary shows instead of a reload to "/".
  { ...base, state: 'chunk-error', settle: 300, run: async (p, c) => {
    await p.addInitScript(() => { try { sessionStorage.setItem('biq_chunk_reload', String(Date.now())); } catch { /* nothing */ } });
    await p.route(/\/assets\/StitchUp-[^/]*\.js$/, (r) => r.abort());
    await p.goto(`${c.origin}/play?stitch=new`, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(3000);
  } },
];
