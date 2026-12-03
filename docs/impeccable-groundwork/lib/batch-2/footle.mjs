// Batch 2: Footle won. States for capture-batch-2.mjs (see batch-2-footle.md).
//
// SPOILER RULE: every state plays a PAST day (daysBack >= 4). The day's
// answer is worked out at run time from the app's own source (src/lib/wordle.js,
// the same bundled schedule the build uses) and typed into the board. It is
// never written to a file, printed, or kept anywhere but in memory.
//
// This file also exports the small helpers the Trail and Mystery modules use.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openApp, SKIP } from '../harness.mjs';

const SRC = (p) => pathToFileURL(path.resolve('src', p)).href;

// ── Shared helpers ─────────────────────────────────────────────────────────
// The calendar day in Oslo `daysBack` days ago, as the page sees it (the
// harness moves the page clock back by whole days and pins it at 12:00 Oslo).
export function osloDay(daysBack) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo' }).format(new Date());
  const [y, m, d] = today.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d) - daysBack * 86400000);
  const Y = t.getUTCFullYear(); const M = t.getUTCMonth() + 1; const D = t.getUTCDate();
  const z = (n) => String(n).padStart(2, '0');
  return {
    ymd: `${Y}-${z(M)}-${z(D)}`,
    // Noon on that calendar day in Node's own zone, so the app's libraries,
    // which read local dates, land on the same day as the page.
    date: new Date(Y, M - 1, D, 12, 0, 0),
    // Days since 1970 on that calendar day (the app's localDay / lastDay unit).
    dayNo: Date.UTC(Y, M - 1, D) / 86400000,
  };
}

// The app's one streak (biq_login_streak), shown in the finish header's chip.
export function streakSeed(daysBack, n) {
  const { dayNo } = osloDay(daysBack);
  return { biq_login_streak: JSON.stringify({ streak: n, lastDay: dayNo - 1, best: Math.max(n, 9) }) };
}

// A believable crowd for "how everyone did" (test data, not real numbers).
// n >= 300 makes the panel speak in headcounts.
export const CROWD = (buckets, n) => ({ 'rpc/get_daily_distribution': { n, won: n - (buckets[0] || 0), buckets } });

export async function waitForShare(page, timeout = 15000) {
  await page.locator('.rc-act').first().waitFor({ state: 'visible', timeout });
}

// ── Footle ─────────────────────────────────────────────────────────────────
let wordleLib = null;
async function footleAnswer(daysBack) {
  wordleLib ||= await import(SRC('lib/wordle.js'));
  // `null` storage: the bundled schedule, which is what a capture run sees
  // (the remote log on balliq.app is aborted by the harness).
  return wordleLib.footleAnswerFor(osloDay(daysBack).date, undefined, null);
}

// The past day, between 4 and 60 days back, whose answer is longest: the
// widest board and the longest name line on the card.
async function longestDay() {
  wordleLib ||= await import(SRC('lib/wordle.js'));
  let best = { daysBack: 4, score: -1 };
  for (let b = 4; b <= 60; b++) {
    const a = wordleLib.footleAnswerFor(osloDay(b).date, undefined, null);
    const [pre, sur] = wordleLib.WORDLE_FULL_NAMES[a] || ['', a];
    const score = a.length * 100 + `${pre} ${sur}`.length;
    if (score > best.score) best = { daysBack: b, score };
  }
  return best.daysBack;
}

// A wrong guess of the right length: any letters count outside hard mode.
function wrongWord(len, i, answer) {
  const pool = 'STRAINLOCEDHUMPBGYKWFVZXJQ';
  let w = '';
  for (let k = 0; k < len; k++) w += pool[(k * 3 + i * 5) % pool.length];
  return w === answer ? w.split('').reverse().join('') : w;
}

async function typeGuess(page, word) {
  await page.keyboard.type(word, { delay: 15 });
  await page.keyboard.press('Enter');
  // Let the row turn (180ms a tile) before the next one.
  await page.waitForTimeout(180 * word.length + 500);
}

async function playFootle(page, origin, daysBack, { misses = 0, clue = false } = {}) {
  await openApp(page, origin, '?game=footle');
  await page.locator('.wd-keyboard').waitFor({ state: 'visible', timeout: 15000 });
  const answer = await footleAnswer(daysBack);
  for (let i = 0; i < misses; i++) await typeGuess(page, wrongWord(answer.length, i, answer));
  if (clue) {
    const offer = page.locator('.wd-clue--offer');
    if (!(await offer.count())) SKIP('clue offer not on screen after three guesses');
    await offer.click();
    await page.waitForTimeout(300);
  }
  await typeGuess(page, answer);
  await waitForShare(page);
}

const DB = 5; // days back for the ordinary states
const S = { header: '.wd-header', streakChip: '.dd-stk', card: '.rc', score: '.rc-num', verdict: '.rc-v', grid: '.wd-cg', nameLine: '.rc-note', share: '.rc-act', caption: '.dd-cap', list: '.dd-list', listRows: '.dd-li', xpCard: '.dd-xpc', remind: '.dd-line', home: '.rf-pill', reportRow: '.wd-report-row' };
const base = { screen: 'footle', daysBack: DB, selectors: S, settle: 1200 };

export const states = [
  // A first-guess win, just made: confetti over the card.
  { ...base, state: 'won-1', run: (p, c) => playFootle(p, c.origin, DB) },
  // A middle win: four rows on the card.
  { ...base, state: 'won-4', run: (p, c) => playFootle(p, c.origin, DB, { misses: 3 }) },
  // A sixth-guess win: the card's tall grid (.wd-cg.is-tall).
  { ...base, state: 'won-6', run: (p, c) => playFootle(p, c.origin, DB, { misses: 5 }) },
  // A win after taking the clue.
  { ...base, state: 'won-clue', run: (p, c) => playFootle(p, c.origin, DB, { misses: 3, clue: true }) },
  // Hard mode on before the first guess: the header line says so.
  { ...base, state: 'won-hard', seeds: { biq_footle_hard: '1' }, run: (p, c) => playFootle(p, c.origin, DB, { misses: 0 }) },
  // Already played: the same win, reopened (no confetti, no flip).
  { ...base, state: 'won-reopen', run: async (p, c) => {
    await playFootle(p, c.origin, DB, { misses: 2 });
    // Open it again by its link (a reload lands on bare /play, which a
    // browser sends to the front door).
    await openApp(p, c.origin, '?game=footle');
    await waitForShare(p);
  } },
  // A running streak in the header chip.
  { ...base, state: 'won-streak', seeds: streakSeed(DB, 6), run: (p, c) => playFootle(p, c.origin, DB, { misses: 1 }) },
  // A crowd (test numbers): the verdict compares with everyone.
  { ...base, state: 'won-crowd', supabase: CROWD({ 1: 6, 2: 31, 3: 96, 4: 118, 5: 74, 6: 39, 0: 48 }, 412), run: (p, c) => playFootle(p, c.origin, DB, { misses: 2 }) },
  // Spanish.
  { ...base, state: 'won-es', lang: 'es', run: (p, c) => playFootle(p, c.origin, DB, { misses: 2 }) },
  // Root text at 130% (the closest a browser gets to large Dynamic Type).
  { ...base, state: 'won-large-text', textScale: 1.3, run: (p, c) => playFootle(p, c.origin, DB, { misses: 2 }) },
  // The foot of the finish: Back to Home, "Answer looks wrong? Tell us", "How to play".
  { ...base, state: 'won-foot', run: async (p, c) => {
    await playFootle(p, c.origin, DB, { misses: 2 });
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  } },
  // The longest name in the last eight weeks: widest board, longest name line.
  { ...base, state: 'won-long-name', daysBack: 'auto', run: null },
];

// The long-name state needs its day before the context is made.
const ln = states.find((s) => s.state === 'won-long-name');
ln.daysBack = await longestDay();
ln.run = (p, c) => playFootle(p, c.origin, ln.daysBack, { misses: 1 });
