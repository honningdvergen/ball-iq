// Batch 2, Draft: the finish (the Season component in src/screens/Draft.jsx).
// Notes: ../../batch-2-draft.md
//
// SPOILER RULE. Draft has no hidden answer, but its board is the day's board.
// Every state plays a PAST day's board (daysBack 4) or a practice board, so
// today's and tomorrow's spins are never drawn. The picks are made in the page
// by rule (the first man who can be taken, or the longest name), never from a
// list written here.
import { openApp, SKIP } from '../harness.mjs';

const DAYS_BACK = 4;
const SEL = {
  header: '.gh',
  pitch: '.dr-pitch',
  record: '.dr-record',
  ticker: '.dr-ticker',
  points: '.dr-points',
  verdict: '.dr-verdict',
  share: '.dr-share',
  xi: '.dr-xi',
  quiet: '.dr-quiet',
};

async function openDraft(page, origin) {
  await openApp(page, origin, '?game=draft');
  await page.waitForSelector('.screen.dr', { timeout: 15000 });
  await page.waitForSelector('.dr-intro, .dr-spin, .dr-season', { timeout: 15000 });
}

// Spin, take one man, eleven times. `how`: 'first' takes the first man who can
// be taken; 'longest' takes the one with the longest name (for the long-names
// state). Waits for each spin to land before choosing.
async function playEleven(page, how = 'first', { hard = false } = {}) {
  if (await page.locator('.dr-intro').count()) {
    if (hard) await page.locator('.dr-hard input').check();
    await page.locator('.dr-intro .dr-cta').click();
  }
  for (let i = 0; i < 11; i++) {
    if (await page.locator('.dr-season').count()) break;
    await page.waitForSelector('.dr-line.dr-in .dr-row:not([disabled])', { timeout: 8000 });
    const idx = await page.evaluate((how) => {
      document.querySelectorAll('[data-biq]').forEach((b) => b.removeAttribute('data-biq'));
      const rows = [...document.querySelectorAll('.dr-line.dr-in .dr-row')].filter((b) => !b.disabled);
      if (!rows.length) return -1;
      if (how === 'longest') {
        let best = 0;
        rows.forEach((b, j) => { if (b.querySelector('.dr-row-name').textContent.length > rows[best].querySelector('.dr-row-name').textContent.length) best = j; });
        rows[best].setAttribute('data-biq', 'pick');
        return best;
      }
      rows[0].setAttribute('data-biq', 'pick');
      return 0;
    }, how);
    if (idx < 0) SKIP('no man could be taken from a spin');
    await page.locator('[data-biq="pick"]').click();
    await page.locator('.dr-take .dr-cta:not([disabled])').click();
    await page.waitForTimeout(250);
  }
  await page.waitForSelector('.dr-season', { timeout: 8000 });
}
async function waitPlayed(page) {
  await page.waitForSelector('.dr-final', { timeout: 10000 });
  await page.waitForTimeout(500);
}
const scrollTo = (page, sel) => page.evaluate((sel) => {
  const el = sel ? document.querySelector(sel) : null;
  window.scrollTo({ top: el ? el.getBoundingClientRect().top + window.scrollY - 12 : document.documentElement.scrollHeight, behavior: 'instant' });
}, sel);

const base = { screen: 'draft', daysBack: DAYS_BACK, selectors: SEL, settle: 700 };

export const states = [
  // The season being played out: the record and the 38-match ticker filling.
  // Full motion; captured about a second in. Timing decides the exact match.
  { ...base, state: 'season-ticking', settle: 300,
    run: async (page, { origin }) => { await openDraft(page, origin); await playEleven(page); await page.waitForTimeout(900); } },
  // The season played: points, par, verdict, why, Share. Reduce Motion shows
  // all 38 at once (the app's own rule), which keeps the capture steady.
  { ...base, state: 'finish-top', reducedMotion: true,
    run: async (page, { origin }) => { await openDraft(page, origin); await playEleven(page); await waitPlayed(page); } },
  // The list of eleven under Share.
  { ...base, state: 'finish-eleven', reducedMotion: true,
    run: async (page, { origin }) => { await openDraft(page, origin); await playEleven(page); await waitPlayed(page); await scrollTo(page, '.dr-xi-h'); } },
  // The foot: "Another board", "Back to Home", the credit line.
  { ...base, state: 'finish-foot', reducedMotion: true,
    run: async (page, { origin }) => { await openDraft(page, origin); await playEleven(page); await waitPlayed(page); await scrollTo(page, null); } },
  // Opened again after finishing (the saved board, g.seen): all at once.
  { ...base, state: 'finish-already-played',
    run: async (page, { origin }) => {
      await openDraft(page, origin); await playEleven(page, 'first');
      await page.locator('.dr-ticker').click(); // skip to the end, as a player can
      await waitPlayed(page);
      await openDraft(page, origin); await waitPlayed(page);
    } },
  // The longest names the board offers, on the pitch and in the list.
  { ...base, state: 'finish-long-names', reducedMotion: true,
    run: async (page, { origin }) => { await openDraft(page, origin); await playEleven(page, 'longest'); await waitPlayed(page); await scrollTo(page, '.dr-xi-h'); } },
  // Hard mode: no numbers while picking; the finish adds the hard note.
  { ...base, state: 'finish-hard', reducedMotion: true,
    run: async (page, { origin }) => { await openDraft(page, origin); await playEleven(page, 'first', { hard: true }); await waitPlayed(page); await scrollTo(page, '.dr-xi-h'); } },
  // A practice board ("Another board"), finished: no number, the practice par line.
  { ...base, state: 'finish-practice', reducedMotion: true,
    run: async (page, { origin }) => {
      await openDraft(page, origin); await playEleven(page); await waitPlayed(page);
      await page.locator('.dr-quiet').first().click();
      await page.waitForSelector('.dr-intro, .dr-spin', { timeout: 8000 });
      await playEleven(page); await waitPlayed(page);
    } },
  // Spanish.
  { ...base, state: 'finish-es', lang: 'es', reducedMotion: true,
    run: async (page, { origin }) => { await openDraft(page, origin); await playEleven(page); await waitPlayed(page); } },
  { ...base, state: 'finish-eleven-es', lang: 'es', reducedMotion: true,
    run: async (page, { origin }) => { await openDraft(page, origin); await playEleven(page); await waitPlayed(page); await scrollTo(page, '.dr-xi-h'); } },
  // Large text: root font size at 130 percent (see the notes on why this
  // stands in for, and does not equal, iOS Larger Text).
  { ...base, state: 'finish-large-text', textScale: 1.3, reducedMotion: true,
    run: async (page, { origin }) => { await openDraft(page, origin); await playEleven(page); await waitPlayed(page); } },
  // The squads still loading (chunk held back 6 s): "Loading" text.
  { ...base, state: 'loading', settle: 200,
    run: async (page, { origin, context }) => {
      await context.route(/\/assets\/draftSquads-[^/]+\.js$/, async (r) => { await new Promise((ok) => setTimeout(ok, 6000)); try { await r.continue(); } catch {} });
      await openApp(page, origin, '?game=draft');
      await page.waitForSelector('.screen.dr[aria-busy="true"]', { timeout: 8000 });
    } },
  // The squads fail to load. The one-reload guard in main.jsx is pre-spent so
  // the screen's own failure text shows (otherwise: a reload to the front door).
  { ...base, state: 'load-failed',
    run: async (page, { origin, context }) => {
      await context.addInitScript(() => { try { sessionStorage.setItem('biq_chunk_reload', String(Date.now())); } catch {} });
      await context.route(/\/assets\/draftSquads-[^/]+\.js$/, (r) => r.abort());
      await openApp(page, origin, '?game=draft');
      await page.waitForTimeout(2500);
    } },
];
