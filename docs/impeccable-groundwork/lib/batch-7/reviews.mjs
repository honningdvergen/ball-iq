// Batch 7: the review screens (src/screens/ReviewScreens.jsx). States for
// capture-batch-7.mjs (see batch-7-reviews.md).
//
// SPOILER RULE. The Daily 7 review lists questions and their right answers, so
// the questions shown here are never Daily 7 questions at all: multiple-choice
// questions the Daily 7 draw cannot pick (Legends, or before the draw's era,
// lib/dailyDraw.js pickDailyFresh), that are in no day of the frozen log, and in
// no draw from 3 days ago to 400 days on. They are chosen at run time from the
// bank and never written to a file. The page's clock is 5 days back, so the
// "today" whose review opens is a past day.
//
// This file also exports bank(), which stump.mjs and top10-turns.mjs use: the
// app's own modules, loaded once through Vite's SSR loader.
import path from 'node:path';
import { openApp, SKIP } from '../harness.mjs';
import { osloDay } from '../batch-2/footle.mjs';

const D = 5;
let B = null;
export async function bank() {
  if (B) return B;
  const { createServer } = await import(path.resolve('node_modules/vite/dist/node/index.js'));
  const server = await createServer({ root: path.resolve('.'), logLevel: 'silent', server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  const { QB } = await server.ssrLoadModule('/src/questions.js');
  const dd = await server.ssrLoadModule('/src/lib/dailyDraw.js');
  const qz = await server.ssrLoadModule('/src/lib/quiz.js');
  const dt = await server.ssrLoadModule('/src/lib/date.js');
  const log = (await server.ssrLoadModule('/src/data/dailyLog.js')).default;
  const wd = await server.ssrLoadModule('/src/lib/wordle.js');
  const tt = await server.ssrLoadModule('/src/lib/top10Turns.js');
  const lists = (await server.ssrLoadModule('/src/data/top10Lists.json')).default;
  await server.close();

  // Every question any Daily 7 day has used or will use in the window.
  const today = dt.dayIndexForDate(new Date());
  const barred = new Set();
  for (const ids of log?.days || []) for (const id of ids || []) barred.add(id);
  for (let d = today - 3; d <= today + 400; d++) for (const q of dd.pickDailyQuestions(QB, d)) barred.add(q.id);
  const neverDrawn = (q) => q.cat === 'Legends' || !qz.isModernEra(q);
  const safeMcq = QB.filter((q) => q.type === 'mcq' && Array.isArray(q.o) && q.o.length === 4 && neverDrawn(q) && !barred.has(q.id));
  // Footle answers from 3 days ago to 30 days on (single words, upper case).
  const footle = new Set();
  for (let d = today - 3; d <= today + 30; d++) footle.add(String(wd.getWordleAnswerForDayIndex(d, null) || '').toLowerCase());
  B = { QB, safeMcq, footle, wd, tt, lists, barredCount: barred.size };
  return B;
}

// Seven safe questions: the longest first (the long-text edge), then a spread.
async function sevenQuestions() {
  const { safeMcq } = await bank();
  if (safeMcq.length < 7) SKIP('fewer than seven questions the Daily 7 can never draw');
  const byLen = [...safeMcq].sort((a, b) => b.q.length - a.q.length || (a.id < b.id ? -1 : 1));
  const step = Math.floor(byLen.length / 7);
  return [byLen[0], ...Array.from({ length: 6 }, (_, i) => byLen[(i + 1) * step])];
}
const RIGHT = [true, false, true, true, false, true, false]; // 4 of 7
function record(q, ok) {
  const user = ok ? q.a : (q.a + 1) % 4;
  return { q: q.q, type: 'mcq', cat: q.cat || null, realCat: null, club: q.club || null, diff: q.diff || 'medium',
    options: q.o, userIdx: user, correctIdx: q.a, userText: null, correctText: q.o[q.a], isCorrect: ok, timedOut: false };
}
const ymd = osloDay(D).ymd;
const streak = { biq_login_streak: JSON.stringify({ streak: 6, lastDay: osloDay(D).dayNo, best: 9 }) };
// The past days' strip (Mini7Strip): played, missed, played.
const strip = Object.fromEntries([1, 2, 4, 5].map((k) => [`biq_daily_${osloDay(D + k).ymd}`, JSON.stringify({ score: 3 + k % 3 })]));

async function review(page, origin, seed) {
  await page.addInitScript(([k, v]) => { try { if (!sessionStorage.getItem('__rv')) { localStorage.setItem(k, v); sessionStorage.setItem('__rv', '1'); } } catch {} }, [`biq_daily_${ymd}`, JSON.stringify(seed)]);
  await openApp(page, origin, '?tab=home');
  const row = page.locator('.daily-row').first();
  await row.waitFor({ state: 'visible', timeout: 15000 });
  await row.click();
  await page.locator('.gh, .page-hdr').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(700);
}
async function full(page, origin, { all = RIGHT } = {}) {
  const qs = await sevenQuestions();
  const allAnswers = qs.map((q, i) => record(q, all[i]));
  await review(page, origin, { score: all.filter(Boolean).length, allAnswers });
  if ((await page.locator('.wr-item').count()) !== 7) SKIP('the review did not list seven answers');
}
const scrollEnd = (page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

const S = {
  header: '.gh', back: '.gh .back-btn, .gh button', card: '.settings-card', strip: '.mini7, [class*="m7"]',
  eyebrow: '.ds-eyebrow', items: '.wr-item', num: '.wr-n', q: '.wr-q', a: '.wr-a', said: '.wr-user', why: '.wr-why',
  install: '.install-banner, [class*="install"]',
};
const base = { screen: 'reviews', daysBack: D, selectors: S, seeds: { ...streak, ...strip } };

export const states = [
  // ── Daily 7 review ──
  { ...base, state: 'd7-full', run: (p, c) => full(p, c.origin) },
  { ...base, state: 'd7-full-foot', run: async (p, c) => { await full(p, c.origin); await scrollEnd(p); } },
  { ...base, state: 'd7-perfect', run: (p, c) => full(p, c.origin, { all: Array(7).fill(true) }) },
  { ...base, state: 'd7-none-right', run: (p, c) => full(p, c.origin, { all: Array(7).fill(false) }) },
  // The older save: only the missed answers (Phase 5u to 5w).
  { ...base, state: 'd7-missed-only', run: async (p, c) => {
    const qs = (await sevenQuestions()).slice(0, 3);
    const wrongAnswers = qs.map((q) => ({ q: q.q, user: q.o[(q.a + 1) % 4], correct: q.o[q.a], hint: q.hint || null }));
    await review(p, c.origin, { score: 4, wrongAnswers });
  } },
  // A score with no answers saved: batch 6 captured this before round 3 changed the header.
  { ...base, state: 'd7-score-only', run: (p, c) => review(p, c.origin, { score: 4 }) },
  { ...base, state: 'd7-score-only-no-streak', seeds: {}, run: (p, c) => review(p, c.origin, { score: 2 }) },
  { ...base, state: 'd7-full-es', lang: 'es', run: (p, c) => full(p, c.origin) },
  { ...base, state: 'd7-full-large-text', textScale: 1.3, run: (p, c) => full(p, c.origin) },
  // ── Footle review (PuzzleReviewScreen) ──
  // App.jsx sets screen "puzzle-review" only in viewPuzzleStatus, and nothing
  // calls it: HomeScreen takes the prop (HomeScreen.jsx:110) and its Footle row
  // opens the Footle screen instead (HomeScreen.jsx:478). Recorded, not forced.
  { ...base, state: 'footle-review', run: () => SKIP('no tap reaches PuzzleReviewScreen: viewPuzzleStatus is never called') },
];
