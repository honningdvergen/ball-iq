// Batch 3, part B: the round's results screen (src/screens/ResultsScreen.jsx).
// States are documented in docs/impeccable-groundwork/batch-3-results.md.
//
// How a round is played on purpose: the question on screen is looked up in the
// question bank (src/questions.js, and src/i18n/questions.es.json for Spanish)
// at run time, so the script can pick the right or a wrong option. Nothing is
// written down: the lookup lives in memory for the length of the run. The
// Daily 7 is played on a day moved back four days (daysBack: 4), never today.
//
// The helpers at the top are also used by hot-streak.mjs.
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { openApp, SKIP } from '../harness.mjs';

// ── The answer key, built in memory from the bank ──────────────────────────
const norm = (s) => String(s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
let KEY = null;
async function answerKey() {
  if (KEY) return KEY;
  const mod = await import(pathToFileURL(path.resolve('src/questions.js')).href);
  const es = JSON.parse(fs.readFileSync(path.resolve('src/i18n/questions.es.json'), 'utf8'));
  KEY = new Map();
  for (const r of mod.QB) {
    if (!Array.isArray(r.o) || typeof r.a !== 'number') continue;
    KEY.set(norm(r.q), norm(r.o[r.a]));
    const t = es[r.id];
    if (t && t.q && Array.isArray(t.o) && t.o[r.a]) KEY.set(norm(t.q), norm(t.o[r.a]));
  }
  return KEY;
}

// The question and its options as the player sees them. The phone quiz draws
// .qq-q and .qq-os .qq-o (QuizEngine.jsx:1370, :1395); Hot Streak and the wide
// quiz draw .q-text and .opts .opt with a letter chip (.opt-l).
const OPT = '.qq-os .qq-o:visible, .opts .opt:visible';
export async function readQuestion(page) {
  return page.evaluate(() => {
    const vis = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
    const q = [...document.querySelectorAll('.qq-q, .q-text')].find(vis);
    const btns = [...document.querySelectorAll('.qq-os .qq-o, .opts .opt')].filter(vis);
    const opts = btns.map((b) => {
      const t = b.querySelector('.qq-ot');
      if (t) return t.textContent.trim();
      const c = b.cloneNode(true);
      c.querySelectorAll('.opt-l, .qq-w').forEach((n) => n.remove());
      return c.textContent.trim();
    });
    const open = btns.some((b) => !b.disabled && b.getAttribute('aria-disabled') !== 'true');
    return { q: q ? q.textContent.trim() : '', opts, open };
  });
}

// Index of the right option (wantRight) or of a wrong one. -1 if not found.
export async function chooseOption(page, wantRight) {
  const key = await answerKey();
  const { q, opts } = await readQuestion(page);
  const right = key.get(norm(q));
  const ri = right == null ? -1 : opts.findIndex((o) => norm(o) === right);
  if (ri < 0) return { index: wantRight ? 0 : opts.length - 1, known: false, q, opts };
  if (wantRight) return { index: ri, known: true, q, opts };
  return { index: ri === 0 ? 1 : 0, known: true, q, opts };
}

export const hasHint = async (q) => {
  const mod = await import(pathToFileURL(path.resolve('src/questions.js')).href);
  return !!mod.QB.find((r) => norm(r.q) === norm(q) && r.hint);
};

// ── Playing a QuizEngine round (Classic, Survival, Legends, Chaos, a club, the Daily 7)
// plan(i) returns true (answer right), false (answer wrong) or 'timeout' (let the clock run out).
const RESULTS = '.rc, .dd-one, .rd-mobile .dd-hd';
export async function playRound(page, plan, { max = 40 } = {}) {
  let last = '';
  for (let i = 0; i < max; i++) {
    // A question is ready, or the round is over.
    const ready = await page.waitForFunction((last) => {
      if (document.querySelector('.rc') || document.querySelector('.dd-one')) return 'done';
      const vis = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
      const q = [...document.querySelectorAll('.qq-q, .q-text')].find(vis);
      const open = [...document.querySelectorAll('.qq-os .qq-o, .opts .opt')].filter(vis)
        .some((b) => !b.disabled && b.getAttribute('aria-disabled') !== 'true');
      return q && open && q.textContent.trim() !== last ? 'q' : false;
    }, last, { timeout: 30000 }).then((h) => h.jsonValue());
    if (ready === 'done') return;
    const { q } = await readQuestion(page);
    last = q;
    const want = plan(i);
    if (want === 'timeout') {
      await page.locator('.next-btn-primary:visible').first().waitFor({ state: 'visible', timeout: 30000 });
    } else {
      const { index } = await chooseOption(page, want === true);
      await page.locator(OPT).nth(index).click();
    }
    // Next (or "See results"), unless the mode moved on by itself (Survival ends on a miss).
    const next = page.locator('.next-btn-primary:visible').first();
    try { await next.waitFor({ state: 'visible', timeout: 4000 }); await page.waitForTimeout(150); await next.click(); }
    catch { /* auto-advanced or ended */ }
  }
}

export async function waitResults(page) {
  await page.waitForSelector(RESULTS, { timeout: 20000 });
  // CountUp runs 900ms after a 200ms delay; the card slides in over 420ms.
  await page.waitForTimeout(1300);
}

const card = {
  back: '.rd-mobile .dd-hd .back-btn', card: '.rc', score: '.rc-num', verdict: '.rc-v', xp: '.rc-xp',
  marks: '.rc-kicks', note: '.rc-note', share: '.rc-act', delta: '.results-card-delta',
  list: '.dd-list', rows: '.dd-list .dd-li', playPills: '.dd-li-go', homePill: '.rf-pill',
  reviewHead: '.wr-head', reviewCards: '.wm-card', toast: '.toast',
};

const go = (query) => async (page, { origin }) => { await openApp(page, origin, query); };
const round = (query, plan, after = null) => async (page, ctx) => {
  await go(query)(page, ctx);
  await playRound(page, plan);
  await waitResults(page);
  if (after) await after(page, ctx);
};
const toReview = async (page) => {
  const h = page.locator('.wr-head:visible').first();
  if (!(await h.count())) SKIP('no missed questions on this round');
  await h.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 124));
  await page.waitForTimeout(300);
};

const right = () => true;
const wrong = () => false;
// 6 of 10, with a run of four in the middle (so "Best run 4 in a row" shows).
const six = (i) => [false, true, true, true, true, false, true, false, true, false][i] ?? false;

const base = [
  // Classic, the ordinary quiz (?game=classic, ten questions, the clock on).
  { screen: 'results', state: 'classic-perfect', selectors: card, settle: 300,
    run: round('?game=classic', right) },
  { screen: 'results', state: 'classic-middling', selectors: card, settle: 300,
    seeds: { biq_stats: JSON.stringify({ gamesPlayed: 4, bestScore: 9, bestStreak: 0 }) },
    run: round('?game=classic', six) },
  { screen: 'results', state: 'classic-new-best', selectors: card, settle: 300,
    seeds: { biq_stats: JSON.stringify({ gamesPlayed: 4, bestScore: 4, bestStreak: 0 }) },
    run: round('?game=classic', six) },
  { screen: 'results', state: 'classic-zero', selectors: card, settle: 300,
    run: round('?game=classic', wrong) },
  // Second round in one sitting: the rating line moves from "Rated N" to "Ball IQ a → b".
  { screen: 'results', state: 'classic-rated-delta', selectors: card, settle: 300,
    run: round('?game=classic', six, async (page) => {
      await page.locator('.dd-li.is-quiet').first().click(); // Play again
      await playRound(page, right);
      await waitResults(page);
    }) },
  // The list of missed questions, scrolled to just under the site header (one question left to time out, so it has no "You said").
  { screen: 'results', state: 'classic-review', selectors: card, settle: 300,
    run: round('?game=classic', (i) => (i === 0 ? 'timeout' : six(i)), toReview) },
  // The way out at the foot of a long review (ten misses).
  { screen: 'results', state: 'classic-review-end', selectors: card, settle: 300,
    run: round('?game=classic', wrong, async (page) => { await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(300); }) },
  // Survival: a run with no denominator. Out on the first question, then a run of five.
  { screen: 'results', state: 'survival-zero', selectors: card, settle: 300,
    run: round('?game=survival', wrong) },
  { screen: 'results', state: 'survival-run', selectors: card, settle: 300,
    seeds: { biq_stats: JSON.stringify({ gamesPlayed: 3, bestScore: 0, bestStreak: 0, bestSurvival: 3 }) },
    run: round('?game=survival', (i) => i < 5) },
  // The other modes that end here: their name on the card's top line.
  { screen: 'results', state: 'legends', selectors: card, settle: 300, run: round('?game=legends', six) },
  { screen: 'results', state: 'chaos', selectors: card, settle: 300, run: round('?game=chaos', six) },
  // A club quiz with the longest club name in the packs: badge and name on the card's top line.
  { screen: 'results', state: 'club-long-name', selectors: card, settle: 300,
    run: round('?club=borussia-monchengladbach', six) },
  { screen: 'results', state: 'league', selectors: card, settle: 300,
    run: round('?quiz=champions-league', six) },
  // Spanish.
  { screen: 'results', state: 'classic-middling-es', lang: 'es', selectors: card, settle: 300,
    run: round('?game=classic', six) },
  // Larger text: the page zoomed to 130% by the harness (textScale).
  { screen: 'results', state: 'classic-middling-large-text', textScale: 1.3, selectors: card, settle: 300,
    run: round('?game=classic', six) },
  { screen: 'results', state: 'club-long-name-large-text', textScale: 1.3, selectors: card, settle: 300,
    run: round('?club=borussia-monchengladbach', six) },
  // The Daily 7, on a past day (four days back). Its own header and finish panel.
  { screen: 'results', state: 'daily7-finish', daysBack: 4, selectors: { ...card, title: '.dd-hd-t', streak: '.dd-hd .streak-chip, .dd-hd [class*="streak"]' }, settle: 300,
    run: round('?game=daily', (i) => i % 2 === 0) },
  // ...and opening it again the same day: the app stays on Home and says so in a toast.
  { screen: 'results', state: 'daily7-already-played', daysBack: 4, selectors: { toast: '.toast, [role="status"]' }, settle: 900,
    run: round('?game=daily', (i) => i % 2 === 0, async (page, { origin }) => {
      await page.goto(`${origin}/play?game=daily`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1200);
    }) },
];

// Every state starts at 1000 XP (between the 700 and 1500 rungs of LEVELS in
// src/lib/scoring.js), so no round crosses a level and the full-screen level-up
// overlay (App.jsx:8017) does not cover the card. That overlay is its own state:
const LEVEL_UP = { screen: 'results', state: 'level-up-overlay', selectors: { go: 'button' }, settle: 0,
  // A first perfect round from 0 XP crosses 100 (Non-League). The overlay is up from about 1.6s.
  run: round('?game=classic', right, async (page) => { await page.waitForTimeout(1500); }) };
// The results screen's code never arrives (a connection that does not answer):
// the spinner, then after 8s (SCREEN_SLOW_MS, App.jsx:2501) the note and a way Home.
const STALLED = { screen: 'results', state: 'loading-stalled', selectors: { home: 'button' }, settle: 0, seeds: { biq_xp: '1000' },
  run: async (page, ctx) => {
    await ctx.context.route(/\/assets\/ResultsScreen-[^/]*\.js/, () => { /* never answered */ });
    await go('?game=classic')(page, ctx);
    await playRound(page, right, { max: 10 }); // ten answers; the results never come
    await page.getByText(/Loading results/).first().waitFor({ timeout: 10000 });
    await page.waitForTimeout(8800);
  } };
export const states = [...base.map((s) => ({ ...s, seeds: { biq_xp: '1000', ...(s.seeds || {}) } })), LEVEL_UP, STALLED];
