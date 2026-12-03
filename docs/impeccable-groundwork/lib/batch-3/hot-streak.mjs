// Batch 3, part B: Hot Streak (HotStreakEngine in src/App.jsx, its finish in
// src/screens/ModeResults.jsx). States are documented in
// docs/impeccable-groundwork/batch-3-hot-streak.md.
//
// Hot Streak is not a daily: it draws from the whole bank, so reading the
// bank at run time to answer right or wrong on purpose is fine. Nothing is
// written down.
import { openApp } from '../harness.mjs';
import { chooseOption, readQuestion, hasHint } from './results.mjs';

const OPT = '.opts .opt:visible';
const open = async (page, { origin }) => {
  await openApp(page, origin, '?game=hotstreak');
  await page.waitForSelector('.quiz-wrap .opts .opt', { timeout: 15000 });
};
const counter = (page) => page.locator('.q-top .q-ctr').innerText().then((s) => parseInt(s, 10));
const fresh = (page) => page.waitForFunction(() => [...document.querySelectorAll('.opts .opt')].some((b) => !b.disabled), null, { timeout: 5000 });

// One answer. A right answer moves on by itself after 400ms; a wrong one is
// skipped at once with Enter (the hold is a ceiling, App.jsx:1195).
async function answer(page, right, { hold = false } = {}) {
  await fresh(page);
  const { index } = await chooseOption(page, right);
  await page.locator(OPT).nth(index).click();
  if (hold) return;
  if (right) await page.waitForTimeout(470);
  else { await page.waitForTimeout(120); await page.keyboard.press('Enter'); await page.waitForTimeout(80); }
}
// Answer right until the question on screen passes test(q, opts), at most n times.
async function skipUntil(page, test, n = 30) {
  for (let i = 0; i < n; i++) {
    await fresh(page);
    const { q, opts } = await readQuestion(page);
    if (await test(q, opts)) return true;
    await answer(page, true);
  }
  return false;
}
// A whole run: `rights` right answers, then wrong ones until the clock is gone.
const run = (rights) => async (page, ctx) => {
  await open(page, ctx);
  for (let i = 0; i < rights; i++) await answer(page, true);
  for (let i = 0; i < 40; i++) {
    if (await page.locator('.results-actions').count()) break;
    try { await answer(page, false); } catch { /* the run ended mid-answer */ }
  }
  await page.waitForSelector('.results-actions', { timeout: 70000 });
  // The number counts up for 900ms after 250ms. The best-score toast comes at
  // 1.4s and a level-up overlay can come from 1.6s (App.jsx:6431, :6407), so
  // this frame is taken before either.
  await page.waitForTimeout(1250);
};

const playing = {
  back: '.q-top .back-btn', bar: '.q-top .prog-wrap', counter: '.q-top .q-ctr', help: '.q-top .icon-btn',
  miss: '.hs-miss', question: '.q-card', tag: '.q-tag', text: '.q-text', options: '.opts .opt',
};
const finish = {
  back: 'button[aria-label="Back to Home"]', eyebrow: '.ds-eyebrow', number: '.screen .numeric',
  best: '.new-best', retry: '.results-actions > .btn-3d', share: '.results-actions .ghost', exit: '.results-exit',
};

const base = [
  { screen: 'hotstreak', state: 'question', selectors: playing, settle: 200, run: open },
  { screen: 'hotstreak', state: 'right', selectors: playing, settle: 120,
    run: async (page, ctx) => { await open(page, ctx); await answer(page, true, { hold: true }); } },
  // A miss with an explanation: red, minus three seconds, the Why box and "tap to skip".
  { screen: 'hotstreak', state: 'wrong-why', selectors: { ...playing, why: '.quiz-wrap > div:last-child' }, settle: 450,
    run: async (page, ctx) => { await open(page, ctx); await skipUntil(page, (q) => hasHint(q)); await answer(page, false, { hold: true }); } },
  // The last ten seconds: the bar and the counter turn red. Reached by missing on purpose (3s each).
  { screen: 'hotstreak', state: 'last-ten', selectors: playing, settle: 150,
    run: async (page, ctx) => {
      await open(page, ctx);
      for (let i = 0; i < 25 && (await counter(page)) > 12; i++) await answer(page, false);
      await page.waitForFunction(() => parseInt(document.querySelector('.q-top .q-ctr')?.textContent, 10) <= 10, null, { timeout: 8000 });
      await fresh(page);
    } },
  // A long question: right answers until one of 110 characters or more, or an option of 34 or more.
  { screen: 'hotstreak', state: 'long-question', selectors: playing, settle: 200,
    run: async (page, ctx) => {
      await open(page, ctx);
      const found = await skipUntil(page, (q, opts) => q.length >= 110 || opts.some((o) => o.length >= 34), 35);
      if (!found) throw new Error('no long question met in 35 draws');
    } },
  // The rules sheet from "?" (the clock stops while it is open).
  { screen: 'hotstreak', state: 'rules', selectors: { sheet: '[role="dialog"]' }, settle: 500,
    run: async (page, ctx) => { await open(page, ctx); await page.locator('.q-top .icon-btn').click(); } },
  { screen: 'hotstreak', state: 'question-es', lang: 'es', selectors: playing, settle: 200, run: open },
  // Larger text: the harness zooms the page to 130% (the app's sizes are px, so this stands in for iOS Larger Text).
  { screen: 'hotstreak', state: 'question-large-text', textScale: 1.3, selectors: playing, settle: 200, run: open },
  { screen: 'hotstreak', state: 'finish-large-text', textScale: 1.3, selectors: finish, settle: 0, seeds: { biq_hotstreak_best: '3' }, run: run(9) },

  // The finish (HotStreakResults).
  { screen: 'hotstreak', state: 'finish-first', selectors: finish, settle: 0, run: run(3) },
  { screen: 'hotstreak', state: 'finish-zero', selectors: finish, settle: 0, seeds: { biq_hotstreak_best: '6' }, run: run(0) },
  { screen: 'hotstreak', state: 'finish-under-best', selectors: finish, settle: 0, seeds: { biq_hotstreak_best: '40' }, run: run(4) },
  // 9 right on a best of 3: the number in green (8 or more) and "New Hot Streak best".
  { screen: 'hotstreak', state: 'finish-new-best', selectors: finish, settle: 0, seeds: { biq_hotstreak_best: '3' }, run: run(9) },
  // 16 right: confetti (15 or more) and the second title.
  { screen: 'hotstreak', state: 'finish-confetti', selectors: finish, settle: 0, seeds: { biq_hotstreak_best: '10' }, run: run(16) },
  { screen: 'hotstreak', state: 'finish-es', lang: 'es', selectors: finish, settle: 0, seeds: { biq_hotstreak_best: '3' }, run: run(9) },
];

// 1000 XP to start (see results.mjs): no run crosses a level, so no overlay.
export const states = base.map((s) => ({ ...s, seeds: { biq_xp: '1000', ...(s.seeds || {}) } }));
