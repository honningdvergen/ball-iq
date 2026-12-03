// Batch 6: the quiz pickers. See batch-6-quiz-pickers.md.
//
//   clubpick   the all-clubs screen (src/screens/ClubQuizScreen.jsx), reached
//              by /play?game=clubquiz (startMode("clubquiz"), App.jsx:5047) or
//              by "All N clubs" on the Quiz screen.
//   leaguepick the Quiz screen (src/screens/QuizScreen.jsx, screen
//              "quiz-topics"), reached by Home's Quiz row (HomeScreen.jsx:759,
//              topic Everything) or /play?game=leaguequiz (App.jsx:5051,
//              topic Premier League).
//
// Nothing here is a daily puzzle. The club and league rounds draw from the
// question bank; the first question of a round is shown, never answered, and
// no answer is written anywhere.
//
// Thin pack: launchClubQuiz (App.jsx:5213) warns once a day per club when
// fewer than ten of the club's questions are fresh in the 14-day seen
// history. The state seeds "biq_seen_history_v2" with every bank id as seen
// two days ago, so any club's round is "spent" and the toast shows.

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openApp } from '../harness.mjs';

const { QB } = await import(pathToFileURL(path.resolve('src/questions.js')).href);

const seenTs = Date.now() - 2 * 86400000;
const ALL_SEEN = {};
for (const q of QB) if (q && q.id) ALL_SEEN[`q:${q.id}`] = seenTs;

// ── Selectors measured on each state ───────────────────────────────────────
const CLUB_SEL = {
  header: '.cq-screen .qz-top',
  title: '.cq-screen .qz-title',
  search: '.cq-screen .qz-in',
  rows: '.cq-screen .qz-row',
  showAll: '.screen button[aria-expanded]',
};
const QUIZ_SEL = {
  header: '.qz-top',
  title: '.qz-title',
  line: '.qz-line',
  search: '.qz-in',
  rows: '.qz-row',
  foot: '.qz-foot',
  summary: '.qz-sum',
  start: '.qz-start',
};

// ── Helpers ────────────────────────────────────────────────────────────────
async function openClubs(page, origin) {
  await openApp(page, origin, '?game=clubquiz');
  await page.locator('.cq-screen .qz-row.qz-chip').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(400);
}
async function clubSearch(page, text) {
  const input = page.locator('.cq-screen .qz-in').first();
  await input.fill(text);
  await page.waitForTimeout(400);
  // The phone keyboard is not drawn in a headless browser; blur so the
  // focus ring does not stand in for it.
  await input.evaluate((el) => el.blur());
  await page.evaluate(() => window.scrollTo(0, 0));
}
async function openQuizFromHome(page, origin) {
  await openApp(page, origin, '?tab=home');
  const row = page.locator('.quiz-entry').first();
  await row.waitFor({ state: 'visible', timeout: 15000 });
  await row.click();
  await page.locator('.qz-screen').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(500);
}
async function openQuizLeague(page, origin) {
  await openApp(page, origin, '?game=leaguequiz');
  await page.locator('.qz-screen').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(500);
}
async function quizSearch(page, text) {
  const input = page.locator('.qz-in').first();
  await input.fill(text);
  await page.waitForTimeout(400);
  await input.evaluate((el) => el.blur());
  // QuizScreen scrolls the field to the top on focus (QuizScreen.jsx:202).
  await page.waitForTimeout(500);
}
async function waitFirstQuestion(page) {
  await page.locator('.qq-card, .q-card').first().waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(600);
}
// Hold a lazy chunk back so the Suspense fallback shows.
async function holdChunk(context, re, ms = 8000) {
  await context.route(re, async (r) => { await new Promise((ok) => setTimeout(ok, ms)); try { await r.continue(); } catch { /* closed */ } });
}
// main.jsx (lines 201-233) reloads once on a failed chunk, to bare /play,
// which a browser sends to the front door. Pre-spend that one reload so the
// screen's own failure shows.
async function spendReloadGuard(context) {
  await context.addInitScript(() => { try { sessionStorage.setItem('biq_chunk_reload', String(Date.now())); } catch { /* blocked */ } });
}

const club = { screen: 'clubpick', daysBack: 0, selectors: CLUB_SEL };
const quiz = { screen: 'leaguepick', daysBack: 0, selectors: QUIZ_SEL };

export const states = [
  // ── The all-clubs screen ─────────────────────────────────────────────────
  { ...club, state: 'top', run: (p, c) => openClubs(p, c.origin) },
  { ...club, state: 'section-open', run: async (p, c) => {
    await openClubs(p, c.origin);
    await p.locator('.screen button[aria-expanded="false"]').first().click();
    await p.waitForTimeout(400);
    await p.locator('.screen button[aria-expanded="true"]').first().scrollIntoViewIfNeeded();
    await p.waitForTimeout(300);
  } },
  { ...club, state: 'foot', run: async (p, c) => { await openClubs(p, c.origin); await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(400); } },
  { ...club, state: 'search-results', run: async (p, c) => { await openClubs(p, c.origin); await clubSearch(p, 'man'); } },
  { ...club, state: 'search-nickname', run: async (p, c) => { await openClubs(p, c.origin); await clubSearch(p, 'spurs'); } },
  { ...club, state: 'search-empty', run: async (p, c) => { await openClubs(p, c.origin); await clubSearch(p, 'Zzyzx Rovers Athletic'); } },
  { ...club, state: 'search-long-name', run: async (p, c) => { await openClubs(p, c.origin); await clubSearch(p, 'Borussia'); } },
  { ...club, state: 'es', lang: 'es', run: (p, c) => openClubs(p, c.origin) },
  { ...club, state: 'large-text', textScale: 1.3, run: (p, c) => openClubs(p, c.origin) },
  { ...club, state: 'loading', settle: 200, run: async (p, c) => {
    await holdChunk(c.context, /\/assets\/ClubQuizScreen-[^/]+\.js$/);
    await openApp(p, c.origin, '?game=clubquiz');
    await p.waitForTimeout(1200);
  } },
  { ...club, state: 'first-question', run: async (p, c) => {
    await openClubs(p, c.origin);
    await p.locator('.cq-screen .qz-row.qz-chip').first().click();
    await waitFirstQuestion(p);
  } },
  { ...club, state: 'thin-pack-toast', settle: 300, seeds: { biq_seen_history_v2: JSON.stringify(ALL_SEEN), biq_pack_thin_notice: null }, run: async (p, c) => {
    await openClubs(p, c.origin);
    await p.locator('.cq-screen .qz-row.qz-chip').first().click();
    await waitFirstQuestion(p);
    await p.locator('.toast').first().waitFor({ state: 'visible', timeout: 5000 });
  } },
  { ...club, state: 'start-failed', settle: 300, run: async (p, c) => {
    await spendReloadGuard(c.context);
    // The bank and the legacy fallback both fail from the start (the screen
    // prefetches the bank on open, ClubQuizScreen.jsx:50): launchClubQuiz then
    // says "No questions yet for this club" (App.jsx:5236).
    await c.context.route(/\/assets\/(questions|legacyClubQuestions)-[^/]+\.js$/, (r) => r.abort());
    await openClubs(p, c.origin);
    await p.locator('.cq-screen .qz-row.qz-chip').first().click();
    await p.locator('.toast').first().waitFor({ state: 'visible', timeout: 8000 });
  } },

  // ── The Quiz screen ──────────────────────────────────────────────────────
  { ...quiz, state: 'from-home', run: (p, c) => openQuizFromHome(p, c.origin) },
  { ...quiz, state: 'league-door', run: (p, c) => openQuizLeague(p, c.origin) },
  { ...quiz, state: 'foot', run: async (p, c) => { await openQuizFromHome(p, c.origin); await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(400); } },
  { ...quiz, state: 'search-results', run: async (p, c) => { await openQuizFromHome(p, c.origin); await quizSearch(p, 'man'); } },
  { ...quiz, state: 'search-empty', run: async (p, c) => { await openQuizFromHome(p, c.origin); await quizSearch(p, 'Zzyzx Rovers Athletic'); } },
  { ...quiz, state: 'club-long-name', run: async (p, c) => {
    await openQuizFromHome(p, c.origin);
    await quizSearch(p, 'monchen');
    // The club rows sit in the Clubs section, after the search row.
    await p.locator('section[aria-labelledby="qz-h-Clubs"] .qz-row.qz-chip').first().click();
    await p.waitForTimeout(500);
  } },
  { ...quiz, state: 'club-picked', run: async (p, c) => {
    await openQuizFromHome(p, c.origin);
    // The first of the three clubs under the search (lib/clubSearch.js).
    await p.locator('section[aria-labelledby="qz-h-Clubs"] .qz-row.qz-chip').first().click();
    await p.waitForTimeout(400);
  } },
  { ...quiz, state: 'es', lang: 'es', run: (p, c) => openQuizFromHome(p, c.origin) },
  { ...quiz, state: 'large-text', textScale: 1.3, run: (p, c) => openQuizFromHome(p, c.origin) },
  { ...quiz, state: 'loading', settle: 200, run: async (p, c) => {
    await holdChunk(c.context, /\/assets\/QuizScreen-[^/]+\.js$/);
    await openApp(p, c.origin, '?game=leaguequiz');
    await p.waitForTimeout(1200);
  } },
  { ...quiz, state: 'first-question', run: async (p, c) => {
    await openQuizLeague(p, c.origin);
    await p.locator('.qz-start').first().click();
    await waitFirstQuestion(p);
  } },
];
