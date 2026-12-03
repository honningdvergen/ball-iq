// Batch 7: Stump a mate, the side that opens the link (src/screens/StumpScreen.jsx).
// States for capture-batch-7.mjs (see batch-7-stump.md).
//
// SPOILER RULE. A stump link carries one bank question (?stump=q_…). The
// question used here is one the Daily 7 can never draw and that no Daily 7 day
// holds from 3 days ago to 400 days on (reviews.mjs bank()). It is chosen at run
// time and its id lives only in the URL of the run; nothing is written to a file.
import { openApp, SKIP } from '../harness.mjs';
import { bank } from './reviews.mjs';

const D = 5;
// Two questions: one with a "why" line of middling length, and the longest
// question that also has one (the long-text edge).
async function pick(kind = 'typical') {
  const { safeMcq } = await bank();
  const withHint = safeMcq.filter((q) => q.hint && /^q_[a-z0-9]+$/.test(q.id)).sort((a, b) => a.q.length - b.q.length || (a.id < b.id ? -1 : 1));
  if (!withHint.length) SKIP('no safe question with a hint');
  return kind === 'long' ? withHint[withHint.length - 1] : withHint[Math.floor(withHint.length / 2)];
}
async function open(page, origin, kind) {
  const q = await pick(kind);
  await openApp(page, origin, `?stump=${q.id}`);
  await page.locator('.screen .page-title').first().waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(600);
  return q;
}
async function answer(page, q, right) {
  const i = right ? q.a : (q.a + 1) % 4;
  await page.locator('.screen button').nth(i).click();
  await page.waitForTimeout(600);
}
const scrollEnd = (page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

const S = {
  title: '.page-title', options: '.screen > div > button', cta: '.btn-3d', ghost: '.btn-3d.ghost',
};
const base = { screen: 'stump', daysBack: D, selectors: S };

export const states = [
  { ...base, state: 'question', run: (p, c) => open(p, c.origin) },
  { ...base, state: 'got-it', run: async (p, c) => { const q = await open(p, c.origin); await answer(p, q, true); } },
  { ...base, state: 'got-it-foot', run: async (p, c) => { const q = await open(p, c.origin); await answer(p, q, true); await scrollEnd(p); } },
  { ...base, state: 'stumped', run: async (p, c) => { const q = await open(p, c.origin); await answer(p, q, false); } },
  { ...base, state: 'stumped-foot', run: async (p, c) => { const q = await open(p, c.origin); await answer(p, q, false); await scrollEnd(p); } },
  { ...base, state: 'long-question', run: (p, c) => open(p, c.origin, 'long') },
  { ...base, state: 'long-stumped-foot', run: async (p, c) => { const q = await open(p, c.origin, 'long'); await answer(p, q, false); await scrollEnd(p); } },
  { ...base, state: 'question-es', lang: 'es', run: (p, c) => open(p, c.origin) },
  { ...base, state: 'stumped-es', lang: 'es', run: async (p, c) => { const q = await open(p, c.origin); await answer(p, q, false); } },
  { ...base, state: 'question-large-text', textScale: 1.3, run: (p, c) => open(p, c.origin) },
  { ...base, state: 'stumped-large-text', textScale: 1.3, run: async (p, c) => { const q = await open(p, c.origin); await answer(p, q, false); await scrollEnd(p); } },
  // A link whose question is gone from the bank: the app drops it and opens Home.
  { ...base, state: 'unknown-id', run: async (p, c) => {
    await openApp(p, c.origin, '?stump=q_zzzzzz');
    await p.waitForTimeout(2500);
    if (await p.locator('.screen .page-title', { hasText: /stump/i }).count()) SKIP('an unknown id opened the stump screen');
  } },
];
