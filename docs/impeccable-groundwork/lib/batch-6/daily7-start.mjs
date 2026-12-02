// Batch 6, the Daily 7 before its first question and around it.
// Notes: ../../batch-6-daily7-start.md
//
// SPOILER RULE. Every state is on a PAST day: the page's clock is 5 days back,
// and the History catch-up plays the day before that. No question or answer is
// written here; the first-question state is a past day's question, as the app
// draws it.
import { openApp } from '../harness.mjs';

const DB = 5; // days back for the page's clock

// The page's local date (Europe/Oslo, 12:00) k days before its "today".
function ymdBack(k) {
  const base = new Date(Date.now() - DB * 86400000);
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(base).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - k)).toISOString().slice(0, 10);
}
const dayNum = (k) => { const [y, m, d] = ymdBack(k).split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); };
const xs = (n) => Array.from({ length: n }, () => 'x');

// Today's Daily 7 finished with a score, and no stored answers (an older save,
// or a day synced from another phone): the review then has nothing to list.
const DONE_TODAY = { [`biq_daily_${ymdBack(0)}`]: { score: 4 } };
// Yesterday not played, the days before it played: History offers the catch-up.
const MISSED_YDAY = {
  [`biq_daily_${ymdBack(2)}`]: { score: 5 }, [`biq_wordle_${ymdBack(2)}`]: { status: 'won', guesses: xs(3) },
  [`biq_daily_${ymdBack(3)}`]: { score: 6 },
  biq_login_streak: { streak: 2, lastDay: dayNum(2), best: 9 },
};

const SEL = {
  row: '.daily-row',
  rowCta: '.daily-row .t7s-cta',
  rowSub: '.daily-row .t7s-sub',
  overlay: '.starting-quiz',
  header: '.qq-top, .gh',
  steps: '.qq-steps',
  card: '.qq-card',
  tiles: '.qq-os .qq-o',
  toast: '.toast',
  review: '.screen',
};

async function home(page, origin) {
  await openApp(page, origin, '?tab=home');
  await page.locator('.daily-row').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(400);
}
async function firstQuestion(page, origin) {
  await openApp(page, origin, '?game=daily');
  await page.locator('.qq-q').first().waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(500);
}
// Answer the question on screen (the first tile; right or wrong does not matter).
async function answerOne(page) {
  await page.locator('.qq-os .qq-o').first().click();
  await page.waitForTimeout(900);
}
// Leave the quiz from its back tile; confirm the leave sheet if it shows.
async function leave(page) {
  await page.locator('.qq-top button, .gh-tile').first().click();
  await page.waitForTimeout(500);
  const confirm = page.locator('.modal-confirm');
  if (await confirm.count()) { await confirm.first().click(); await page.waitForTimeout(600); }
}

const base = { screen: 'daily7start', daysBack: DB, selectors: SEL, settle: 600 };

export const states = [
  // Home's Daily 7 row, nothing played today: "7 questions · ~3 min", Play.
  { ...base, state: 'home-row-new', run: (p, c) => home(p, c.origin) },
  // The first tap of a cold start waits on the question chunk: the full-screen
  // "Getting your questions" overlay (it fades in after 260 ms). The chunk is
  // held back so the overlay stays.
  { ...base, state: 'loading-overlay', settle: 200, run: async (p, c) => {
    await c.context.route(/\/assets\/questions-[^/]*\.js$/, async (route) => { await new Promise((r) => setTimeout(r, 25000)); try { await route.continue(); } catch { /* closed */ } });
    await home(p, c.origin);
    await p.locator('.daily-row').first().click();
    await p.waitForTimeout(900);
  } },
  // Play: straight into question 1 of 7. There is no intro screen.
  { ...base, state: 'question-1', run: (p, c) => firstQuestion(p, c.origin) },
  // Question 1 answered, then left: Home's row says Continue and how many are answered.
  { ...base, state: 'home-row-in-progress', run: async (p, c) => {
    await firstQuestion(p, c.origin); await answerOne(p); await leave(p);
    await home(p, c.origin);
  } },
  // Continue: the run resumes on question 2 (lib/dailyRun.js).
  { ...base, state: 'resumed-question-2', run: async (p, c) => {
    await firstQuestion(p, c.origin); await answerOne(p); await leave(p);
    await home(p, c.origin);
    await p.locator('.daily-row').first().click();
    await p.locator('.qq-q').first().waitFor({ state: 'visible', timeout: 20000 });
    await p.waitForTimeout(500);
  } },
  // Done today: the row says the score and Review.
  { ...base, state: 'home-row-done', seeds: DONE_TODAY, run: (p, c) => home(p, c.origin) },
  // Review with no stored answers: what the score-only review shows.
  { ...base, state: 'done-review-empty', seeds: DONE_TODAY, run: async (p, c) => {
    await home(p, c.origin);
    await p.locator('.daily-row').first().click();
    await p.waitForTimeout(1200);
  } },
  // The Daily 7 link (?game=daily) on a day already played: Home and a toast.
  { ...base, state: 'already-played-toast', seeds: DONE_TODAY, settle: 300, run: async (p, c) => {
    await openApp(p, c.origin, '?game=daily');
    await p.locator('.toast').first().waitFor({ state: 'visible', timeout: 8000 });
  } },
  // History's catch-up: yesterday's Daily 7, not played, opened from its row.
  { ...base, state: 'archive-yesterday-question-1', seeds: MISSED_YDAY, run: async (p, c) => {
    await p.goto(`${c.origin}/play?tab=daily`, { waitUntil: 'domcontentloaded' });
    await p.locator('.hs .hs-list').waitFor({ state: 'visible', timeout: 15000 });
    await p.waitForTimeout(500);
    // Yesterday's own catch-up arrow (is-bare), not today's Daily 7 play button.
    const btn = p.locator('.hs .hs-play.is-bare[aria-label*="Daily 7"]').first();
    await btn.waitFor({ state: 'visible', timeout: 6000 });
    await btn.click();
    await p.locator('.qq-q').first().waitFor({ state: 'visible', timeout: 20000 });
    await p.waitForTimeout(500);
  } },
  // Edge states of the first question and the row.
  { ...base, state: 'question-1-es', lang: 'es', run: (p, c) => firstQuestion(p, c.origin) },
  { ...base, state: 'question-1-large-text', textScale: 1.3, run: (p, c) => firstQuestion(p, c.origin) },
  { ...base, state: 'home-row-new-es', lang: 'es', run: (p, c) => home(p, c.origin) },
  // The question chunk fails to load: the start gives up with a toast.
  { ...base, state: 'load-failed', settle: 300, run: async (p, c) => {
    // The reload guard (main.jsx) is spent first, as batch 2 does, or a failed
    // chunk reloads to bare /play, which a browser sends to the front door.
    await c.context.addInitScript(() => { try { sessionStorage.setItem('biq_chunk_reload', String(Date.now())); } catch { /* blocked */ } });
    await c.context.route(/\/assets\/(questions-[^/]*\.js|dailyDraw-[^/]*\.js)$/, (route) => route.abort());
    await home(p, c.origin);
    await p.locator('.daily-row').first().click();
    await p.locator('.toast').first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  } },
];
