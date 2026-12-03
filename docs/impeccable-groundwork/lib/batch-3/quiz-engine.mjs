// Batch 3, part A: the quiz engine's true or false questions, typed answers,
// the "Why?" box and the last question of a round (src/screens/QuizEngine.jsx,
// the phone drawing, under 1024 wide). See batch-3-true-false.md,
// batch-3-typed-answer.md, batch-3-why-box.md and batch-3-last-question.md.
//
// HOW A ROUND IS STEERED, without touching the app:
//   Classic (/play?game=classic) draws ten questions from the bank through
//   getQs (src/App.jsx:554). Its seen-history filter (applySeenFilter,
//   src/App.jsx:454) keeps only questions not seen in the last 14 days when
//   at least ten such remain. So we seed localStorage "biq_seen_history_v2"
//   with every bank id marked as seen two days ago EXCEPT the ten we want.
//   The round is then exactly those ten, in a random order, and the walker
//   below answers its way to the one a state needs.
//
// TYPED ANSWERS ARE INJECTED. The bank has no typed question today (9,390
// multiple choice, 7 true or false, 0 typed), so the typed input cannot
// appear in the real app. For the typed states only, the built bank chunk
// (dist/assets/questions-*.js) is rewritten in flight so that ONE multiple
// choice row becomes type "typed" with its own correct option as typed_a.
// Nothing on disk changes. Every other state uses the bank as built.
//
// Answers are read at run time from src/questions.js (not a daily puzzle) and
// are never written to any file or to the console.

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openApp, SKIP } from '../harness.mjs';

const { QB } = await import(pathToFileURL(path.resolve('src/questions.js')).href);
const ES = (await import(pathToFileURL(path.resolve('src/i18n/questions.es.json')).href, { with: { type: 'json' } })).default;

// ── The ten questions of the round ─────────────────────────────────────────
const RETIRED = new Set(['summer2026', 'unverified', 'duplicate']); // src/lib/quiz.js:208
const eligible = (q) => q && !q.flag && (!q.tag || !RETIRED.has(q.tag)) && q.cat !== 'Legends' && q.cat !== 'chaos' && q.tag !== 'chaos';
const byId = (a, b) => (a.id < b.id ? -1 : 1);
const mcqs = QB.filter((q) => eligible(q) && q.type === 'mcq' && Array.isArray(q.o) && q.hint && ES[q.id]?.hint).sort(byId);

const TF = QB.filter((q) => eligible(q) && q.type === 'tf').sort(byId); // all seven
// A long true or false statement for the "long text" state: the longest of the seven.
const TF_LONG = [...TF].sort((a, b) => b.q.length - a.q.length)[0];
// The typed candidate: an easy question whose answer is a two-word name (so
// the "Starts with" note shows and the autocomplete has names to offer).
const TYPED = mcqs.find((q) => q.diff === 'easy' && /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(q.o[q.a]) && q.o[q.a].length <= 16 && /player|striker|who/i.test(q.q));
// The longest explanation in the bank that has a Spanish one too.
const WHY_LONG = [...mcqs].sort((a, b) => b.hint.length - a.hint.length)[0];
// A typical explanation: the median length among medium questions.
const meds = mcqs.filter((q) => q.diff === 'medium').sort((a, b) => a.hint.length - b.hint.length);
const WHY_MID = meds[Math.floor(meds.length / 2)];
const POOL = [...TF, TYPED, WHY_LONG, WHY_MID];
if (new Set(POOL.map((q) => q.id)).size !== 10) throw new Error('quiz-engine: pool is not ten distinct questions');

// Every other id is "seen two days ago", inside the 14-day window.
const seenTs = Date.now() - 2 * 86400000;
const keep = new Set(POOL.map((q) => q.id));
const SEEN = {};
for (const q of QB) if (q && q.id && !keep.has(q.id)) SEEN[`q:${q.id}`] = seenTs;
const seeds = { biq_seen_history_v2: JSON.stringify(SEEN) };

// ── Reading the screen ─────────────────────────────────────────────────────
const squash = (s) => String(s || '').normalize('NFKD').replace(/[^a-z0-9]/gi, '').toLowerCase();
const TEXT = new Map();
for (const q of POOL) { TEXT.set(squash(q.q), q); if (ES[q.id]?.q) TEXT.set(squash(ES[q.id].q), q); }

async function current(page) {
  await page.locator('.qq-q').first().waitFor({ state: 'visible', timeout: 15000 });
  const txt = await page.locator('.qq-q').first().innerText();
  const q = TEXT.get(squash(txt));
  if (!q) throw new Error('quiz-engine: question on screen is not one of the ten (the seen-history steer did not hold)');
  const step = await page.locator('.qq-steps i').count();
  const n = await page.locator('.qq-steps i.ok, .qq-steps i.no').count();
  return { q, n, total: step };
}

// The typed injection: one row of the built bank becomes a typed question.
async function injectTyped(context) {
  const id = TYPED.id; const ans = TYPED.o[TYPED.a];
  await context.route((u) => /\/assets\/questions-(?!index)[^/]+\.js$/.test(u.pathname), async (route) => {
    const res = await route.fetch();
    let body = await res.text();
    const at = body.indexOf(`{id:"${id}",`);
    const next = body.indexOf('{id:"', at + 5);
    const row = body.slice(at, next);
    const swapped = row.replace('type:"mcq"', `type:"typed",typed_a:${JSON.stringify(ans)}`);
    if (at < 0 || swapped === row) throw new Error('quiz-engine: could not find the typed row in the bank chunk');
    body = body.slice(0, at) + swapped + body.slice(next);
    await route.fulfill({ response: res, body, headers: { ...res.headers(), 'content-type': 'text/javascript' } });
  });
}

// Answer whatever is on screen quickly and move on (not a state we record).
async function passThrough(page, q) {
  if (await page.locator('.typed-inp').count()) {
    await page.locator('.typed-inp').fill('Nobody');
    await page.locator('.typed-btn').click();
  } else {
    await page.locator('.qq-os .qq-o').first().click();
  }
  await page.locator('.qq-next').click();
  await page.waitForTimeout(350);
}

// Walk the round until `want(q, n)` is true; returns that question.
async function walkTo(page, want) {
  for (let i = 0; i < 10; i++) {
    const cur = await current(page);
    if (want(cur.q, cur.n)) return cur;
    await passThrough(page, cur.q);
  }
  throw new Error('quiz-engine: walked the whole round without meeting the question this state needs');
}

async function startClassic(page, origin) {
  await openApp(page, origin, '?game=classic');
  if (page.__zoom) await page.evaluate((z) => { document.documentElement.style.zoom = String(z); }, page.__zoom);
  await page.locator('.qq-q').first().waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(500);
}

// A NOTE FOR WHOEVER READS THE TYPED SHOTS: two or three copies of the
// question card above the typed input are REAL, not a screenshot fault. The
// DOM holds that many <section class="qq-card"> elements: the card and the
// typed input are siblings with the same React key (QuizEngine.jsx:1361 and
// 1424, both key={idx}). See batch-3-typed-answer.md, section 5.

const tfTile = (page, val) => page.locator('.qq-os .qq-o').nth(val ? 0 : 1); // drawn True, then False (QuizEngine.jsx:1376)
const isTF = (q) => q.type === 'tf';

const MAIN = {
  header: '.qq-top', steps: '.qq-steps', card: '.qq-card', question: '.qq-q', tiles: '.qq-os .qq-o',
  verdict: '.qq-fb:not(.sr-only)', why: '.qq-why', report: '.qq-foot > button:not(.qq-next)', next: '.qq-next',
  typedInput: '.typed-inp', typedSubmit: '.typed-btn', startsWith: '.hint-note', suggestions: '.ac-list',
};
const base = { seeds, selectors: MAIN, settle: 900 };

export const states = [
  // ── True or false ─────────────────────────────────────────────────────────
  { ...base, screen: 'quiz-tf', state: 'question',
    run: async (page, { origin }) => { await startClassic(page, origin); await walkTo(page, isTF); } },
  { ...base, screen: 'quiz-tf', state: 'right',
    run: async (page, { origin }) => { await startClassic(page, origin); const { q } = await walkTo(page, isTF); await tfTile(page, q.a === true || q.a === 1).click(); } },
  { ...base, screen: 'quiz-tf', state: 'wrong',
    run: async (page, { origin }) => { await startClassic(page, origin); const { q } = await walkTo(page, isTF); await tfTile(page, !(q.a === true || q.a === 1)).click(); } },
  { ...base, screen: 'quiz-tf', state: 'long-wrong',
    run: async (page, { origin }) => { await startClassic(page, origin); const { q } = await walkTo(page, (x) => x.id === TF_LONG.id); await tfTile(page, !(q.a === true || q.a === 1)).click(); } },
  { ...base, screen: 'quiz-tf', state: 'spanish-wrong', lang: 'es',
    run: async (page, { origin }) => { await startClassic(page, origin); const { q } = await walkTo(page, isTF); await tfTile(page, !(q.a === true || q.a === 1)).click(); } },
  { ...base, screen: 'quiz-tf', state: 'large-text-right', zoom: 1.3,
    run: async (page, { origin }) => { page.__zoom = 1.3; await startClassic(page, origin); const { q } = await walkTo(page, isTF); await tfTile(page, q.a === true || q.a === 1).click(); } },
  { screen: 'quiz-tf', state: 'timesup',
    run: async () => SKIP('not applicable: a true or false question has no clock (QuizEngine.jsx:466, timed = roundTimed && type !== "tf")') },

  // ── Typed answers (injected, see the top of this file) ───────────────────
  { ...base, screen: 'quiz-typed', state: 'empty',
    run: async (page, { origin, context }) => { await injectTyped(context); await startClassic(page, origin); await walkTo(page, (x) => x.id === TYPED.id); await page.locator('.typed-inp').blur(); } },
  { ...base, screen: 'quiz-typed', state: 'suggestions',
    run: async (page, { origin, context }) => { await injectTyped(context); await startClassic(page, origin); await walkTo(page, (x) => x.id === TYPED.id);
      await page.locator('.typed-inp').pressSequentially(TYPED.o[TYPED.a].split(' ')[1].slice(0, 3), { delay: 40 });
      if (!(await page.locator('.ac-list').count())) SKIP('the autocomplete offered nothing for these letters'); } },
  { ...base, screen: 'quiz-typed', state: 'right',
    run: async (page, { origin, context }) => { await injectTyped(context); await startClassic(page, origin); await walkTo(page, (x) => x.id === TYPED.id);
      await page.locator('.typed-inp').fill(TYPED.o[TYPED.a]); await page.locator('.typed-btn').click(); } },
  { ...base, screen: 'quiz-typed', state: 'wrong',
    run: async (page, { origin, context }) => { await injectTyped(context); await startClassic(page, origin); await walkTo(page, (x) => x.id === TYPED.id);
      await page.locator('.typed-inp').fill('Nobody Atall'); await page.locator('.typed-btn').click(); } },
  { ...base, screen: 'quiz-typed', state: 'spanish-wrong', lang: 'es',
    run: async (page, { origin, context }) => { await injectTyped(context); await startClassic(page, origin); await walkTo(page, (x) => x.id === TYPED.id);
      await page.locator('.typed-inp').fill('Nobody Atall'); await page.locator('.typed-btn').click(); } },

  // ── The "Why?" box (on a multiple choice question; the reveal itself is batch 1) ─
  { ...base, screen: 'quiz-why', state: 'typical',
    run: async (page, { origin }) => { await startClassic(page, origin); await walkTo(page, (x) => x.id === WHY_MID.id); await page.locator('.qq-os .qq-o').nth(0).click(); } },
  { ...base, screen: 'quiz-why', state: 'longest',
    run: async (page, { origin }) => { await startClassic(page, origin); await walkTo(page, (x) => x.id === WHY_LONG.id); await page.locator('.qq-os .qq-o').nth(0).click(); } },
  { ...base, screen: 'quiz-why', state: 'longest-spanish', lang: 'es',
    run: async (page, { origin }) => { await startClassic(page, origin); await walkTo(page, (x) => x.id === WHY_LONG.id); await page.locator('.qq-os .qq-o').nth(0).click(); } },
  { ...base, screen: 'quiz-why', state: 'longest-large-text', zoom: 1.3,
    run: async (page, { origin }) => { page.__zoom = 1.3; await startClassic(page, origin); await walkTo(page, (x) => x.id === WHY_LONG.id); await page.locator('.qq-os .qq-o').nth(0).click(); } },
  { ...base, screen: 'quiz-why', state: 'longest-scrolled-end',
    run: async (page, { origin }) => { await startClassic(page, origin); await walkTo(page, (x) => x.id === WHY_LONG.id); await page.locator('.qq-os .qq-o').nth(0).click();
      await page.waitForTimeout(500); await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); } },

  // ── The last question of a round ─────────────────────────────────────────
  { ...base, screen: 'quiz-last', state: 'question',
    run: async (page, { origin }) => { await startClassic(page, origin); await walkTo(page, (_q, n) => n === 9); } },
  { ...base, screen: 'quiz-last', state: 'answered',
    run: async (page, { origin }) => { await startClassic(page, origin); const { q } = await walkTo(page, (_q, n) => n === 9);
      if (isTF(q)) await tfTile(page, q.a === true || q.a === 1).click(); else await page.locator('.qq-os .qq-o').nth(0).click(); } },
];
