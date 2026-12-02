// Batch 6: Ballpark (src/screens/Ballpark.jsx), a WEB-ONLY PROTOTYPE that
// nothing in the app links to: App.jsx opens it from /play?ballpark=1 in a
// browser tab only (LEAGUES_WEB), and BALLPARK_LIVE is off in a normal build,
// so a finished day ends on its own card, not the dailies' panel.
//
// SPOILER RULE: it is not a live daily, but every state still plays the day
// five days back (the harness moves the clock), and the three answers are
// worked out at run time from the app's own data (src/data/ballparkQuestions.json,
// src/lib/ballparkSave.js's day index). No answer is written in this file.
// Progress lives in localStorage biq_ballpark = { d<dayIndex>: { g: [guesses], s: seen, c?: count } }.
import fs from 'node:fs';
import { openApp } from '../harness.mjs';

const DAYS_BACK = 5;
const ANCHOR = 20778; // BALLPARK_ANCHOR_DAY, src/lib/ballparkSave.js:16
const DAY = 86400000;
const DATA = JSON.parse(fs.readFileSync(new URL('../../../../src/data/ballparkQuestions.json', import.meta.url), 'utf8'));

// The page's local day (Europe/Oslo at 12:00, DAYS_BACK days ago), as
// localDayIndex counts it: days since 1970-01-01 of the local calendar date.
function dayIndex(daysBack = DAYS_BACK) {
  const d = new Date(Date.now() - daysBack * DAY);
  const [y, m, dd] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, dd) / DAY);
}
function dayQuestions(daysBack = DAYS_BACK) {
  const n = DATA.days.length;
  const slot = ((((dayIndex(daysBack) - ANCHOR) % n) + n) % n) + 1;
  const byId = new Map(DATA.questions.map((q) => [q.id, q]));
  return { slot, questions: (DATA.days[slot - 1] || []).map((id) => byId.get(id)) };
}
// A guess at a set distance from the answer: 1 is exact, 1.6 is "in the
// ballpark", 20 is "miles off", 1/2000 is "over 1,000 times too low".
const near = (answer, f) => { const v = answer * f; return v >= 100 ? Math.round(v) : Math.round(v * 100) / 100; };

async function seedDay(ctx, row) {
  const key = `d${dayIndex()}`;
  await ctx.addInitScript(([k, r]) => {
    try {
      if (!sessionStorage.getItem('__bp_seeded')) {
        localStorage.setItem('biq_ballpark', JSON.stringify({ [k]: r }));
        sessionStorage.setItem('__bp_seeded', '1');
      }
    } catch {}
  }, [key, row]);
}
async function open(page, origin, query = '?ballpark=1') {
  await openApp(page, origin, query);
  await page.locator('.bp-screen').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(500);
}
async function typeNumber(page, digits) {
  // Each digit key's aria-label is its digit (Ballpark.jsx:158).
  for (const ch of String(digits)) await page.locator(`.bp-key[aria-label="${ch}"]`).first().click();
}
const toTop = (page) => page.evaluate(() => window.scrollTo(0, 0));
const toEnd = (page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

const SEL = { q: '.bp-q', fig: '.bp-fig', pad: '.bp-pad', solid: '.bp-solid', card: '.bp-card', truth: '.bp-truth-n', miss: '.bp-miss', rows: '.bp-row' };
const base = { screen: 'ballpark', daysBack: DAYS_BACK, selectors: SEL, reducedMotion: true };

// A reveal: guess f times the answer on the first question.
const reveal = (state, f, extra = {}) => ({ ...base, ...extra, state, run: async (p, c) => {
  const { questions } = dayQuestions();
  await seedDay(c.context, { g: [near(questions[0].answer, f)], s: 0 });
  await open(p, c.origin);
  if (extra.end) await toEnd(p); else await toTop(p);
  await p.waitForTimeout(300);
} });
// A finished day: three guesses, each f[i] times its answer.
const done = (state, fs3, extra = {}) => ({ ...base, ...extra, state, run: async (p, c) => {
  const { questions } = dayQuestions();
  const g = questions.map((q, i) => near(q.answer, fs3[i]));
  const tierOk = (f) => { const x = Math.max(f, 1 / f); return x <= 2; };
  await seedDay(c.context, { g, s: 3, c: fs3.filter(tierOk).length });
  await open(p, c.origin);
  if (extra.end) await toEnd(p);
  await p.waitForTimeout(300);
} });

export const states = [
  // ── Ask ──
  { ...base, state: 'ask-empty', run: (p, c) => open(p, c.origin) },
  { ...base, state: 'ask-typed', run: async (p, c) => { await open(p, c.origin); await typeNumber(p, '3600000'); await p.waitForTimeout(200); } },
  // Twelve characters or more: the figure steps down a size (ballpark.css .bp-fig-n.is-long).
  { ...base, state: 'ask-long', run: async (p, c) => { await open(p, c.origin); await typeNumber(p, '987654321012'); await p.waitForTimeout(200); } },
  // The second question, the first one done (the pips show it).
  { ...base, state: 'ask-second', run: async (p, c) => {
    const { questions } = dayQuestions();
    await seedDay(c.context, { g: [near(questions[0].answer, 1.6)], s: 1 });
    await open(p, c.origin);
  } },

  // ── Reveal ──
  reveal('reveal-spot-on', 1),
  reveal('reveal-ballpark', 1.6),
  reveal('reveal-miles-off', 20),
  // "Over 1,000 times too low": the one miss that takes two lines (ballpark.css .bp-miss).
  reveal('reveal-over-1000', 1 / 2000),
  reveal('reveal-foot', 1.6, { end: true }),

  // ── Done (BALLPARK_LIVE off: the day's card, the review, "Three new numbers at midnight.") ──
  done('done-three', [1, 1.15, 1.6]),
  done('done-none', [20, 1 / 30, 8]),
  done('done-foot', [1, 1.6, 20], { end: true }),

  // ── Edge states ──
  // ?day=N, the prototype's door to one frozen day: a test play, never announced (Ballpark.jsx:510-519).
  { ...base, state: 'forced-day', run: async (p, c) => { const { slot } = dayQuestions(); await open(p, c.origin, `?ballpark=1&day=${slot}`); } },
  { ...base, state: 'ask-es', lang: 'es', run: async (p, c) => { await open(p, c.origin); await typeNumber(p, '3600000'); await p.waitForTimeout(200); } },
  reveal('reveal-es', 1.6, { lang: 'es' }),
  reveal('reveal-large-text', 1.6, { textScale: 1.3 }),
  { ...base, state: 'ask-large-text', textScale: 1.3, run: (p, c) => open(p, c.origin) },
  // The screen's chunk held back: "Loading Ballpark" (App.jsx:8541).
  { ...base, state: 'loading', settle: 300, run: async (p, c) => {
    await c.context.route(/\/assets\/Ballpark-[^/]*\.js$/, () => { /* never answered */ });
    await p.goto(`${c.origin}/play?ballpark=1`, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(2500);
  } },
];
