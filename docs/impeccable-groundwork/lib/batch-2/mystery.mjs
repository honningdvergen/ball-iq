// Batch 2: Mystery Player won (the finish card). States for capture-batch-2.mjs
// (see batch-2-mystery-player.md).
//
// SPOILER RULE: every state plays a PAST day (daysBack >= 4). The day's player
// is worked out at run time from the app's own data (the bundled schedule in
// src/data/mysterySchedule.json and the pool in src/data/mysteryPool.json,
// through mysteryDayIndex/answerIdForDay in src/lib/mysteryPlayer.js; the remote
// schedule is aborted by the harness) and typed into the search. It is never
// written to a file or printed.
//
// Player photos come from upload.wikimedia.org, which the harness aborts, so
// the face on the card is the app's no-photo fallback in every capture.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openApp, SKIP } from '../harness.mjs';
import { osloDay, streakSeed, CROWD, waitForShare } from './footle.mjs';

let data = null;
async function load() {
  if (data) return data;
  const lib = await import(pathToFileURL(path.resolve('src/lib/mysteryPlayer.js')).href);
  const schedule = JSON.parse(fs.readFileSync(path.resolve('src/data/mysterySchedule.json'), 'utf8'));
  const pool = JSON.parse(fs.readFileSync(path.resolve('src/data/mysteryPool.json'), 'utf8'));
  // Wrong guesses: the best-known players in the pool (never the answer).
  const famous = [...pool].sort((a, b) => b.fame - a.fame).slice(0, 40);
  data = { lib, schedule, famous, byId: new Map(pool.map((p) => [p.id, p])) };
  return data;
}

async function mysteryAnswer(daysBack) {
  const { lib, schedule, byId } = await load();
  const id = lib.answerIdForDay(schedule, lib.mysteryDayIndex(osloDay(daysBack).date));
  return id ? byId.get(id) || null : null;
}

// The past day, 4 to 60 days back, whose player has the longest name.
async function longestDay() {
  let best = { daysBack: 4, len: -1 };
  for (let b = 4; b <= 60; b++) {
    const p = await mysteryAnswer(b);
    if (p && p.name.length > best.len) best = { daysBack: b, len: p.name.length };
  }
  return best.daysBack;
}

async function guessByName(page, input, name) {
  await input.click();
  await input.fill(name);
  const row = page.locator('.mq-sug .mq-row').first();
  try { await row.waitFor({ state: 'visible', timeout: 8000 }); await row.click(); }
  catch { await input.press('Enter'); }
  await page.waitForTimeout(500);
}

// misses: wrong guesses before the answer. The first is a suggested starter
// (never the answer); the rest are well-known pool players typed by name.
async function playMystery(page, origin, daysBack, { starters = 0 } = {}) {
  const { famous } = await load();
  const answer = await mysteryAnswer(daysBack);
  if (!answer) SKIP('no Mystery Player scheduled on that day');
  await openApp(page, origin, '?game=mystery');
  const input = page.locator('.mq-search input');
  await input.waitFor({ state: 'visible', timeout: 15000 });
  if (starters > 0) {
    const s = page.locator('.mq-row.is-start').first();
    await s.waitFor({ state: 'visible', timeout: 15000 });
    await s.click();
    await page.waitForTimeout(500);
  }
  const others = famous.filter((p) => p.id !== answer.id);
  for (let i = 1; i < starters; i++) await guessByName(page, input, others[i].name);
  // The first suggestion for the full name is the player; Enter does the same.
  await guessByName(page, input, answer.name);
  await page.locator('.mq-fin').waitFor({ state: 'visible', timeout: 15000 });
  await waitForShare(page);
  // The win scrolls the game's top into view; start every picture from the top.
  await page.evaluate(() => window.scrollTo(0, 0));
}

const DB = 5;
const S = { header: '.gh', streakChip: '.dd-stk', card: '.mq-fin', face: '.mq-fin-face', name: '.mq-fin-name', meta: '.mq-fin-meta', result: '.mq-fin-res', career: '.mq-fin-career li', share: '.rc-act', caption: '.dd-cap', list: '.dd-list', listRows: '.dd-li', xpCard: '.dd-xpc', home: '.rf-pill' };
const base = { screen: 'mystery', daysBack: DB, selectors: S, settle: 1400 };

export const states = [
  // Solved on the first guess, just now (confetti).
  { ...base, state: 'won-1', run: (p, c) => playMystery(p, c.origin, DB) },
  // Solved on the fourth guess (a starter, then two well-known names).
  { ...base, state: 'won-4', run: (p, c) => playMystery(p, c.origin, DB, { starters: 3 }) },
  // Already played: opened again from its link.
  { ...base, state: 'won-reopen', run: async (p, c) => {
    await playMystery(p, c.origin, DB, { starters: 1 });
    await openApp(p, c.origin, '?game=mystery');
    await p.locator('.mq-fin').waitFor({ state: 'visible', timeout: 15000 });
    await waitForShare(p);
  } },
  { ...base, state: 'won-streak', seeds: streakSeed(DB, 6), run: (p, c) => playMystery(p, c.origin, DB, { starters: 1 }) },
  { ...base, state: 'won-crowd', supabase: CROWD({ 1: 3, 2: 9, 3: 14, 4: 22, 5: 30, 6: 41, 7: 38, 8: 52, 9: 47, 10: 60, 0: 44 }, 360), run: (p, c) => playMystery(p, c.origin, DB, { starters: 1 }) },
  { ...base, state: 'won-es', lang: 'es', run: (p, c) => playMystery(p, c.origin, DB, { starters: 1 }) },
  { ...base, state: 'won-large-text', textScale: 1.3, run: (p, c) => playMystery(p, c.origin, DB, { starters: 1 }) },
  // The card scrolled to its foot: the career, Share and what sits under it.
  { ...base, state: 'won-scrolled', run: async (p, c) => {
    await playMystery(p, c.origin, DB, { starters: 1 });
    await p.locator('.mq-fin .rc-act').scrollIntoViewIfNeeded();
  } },
  { ...base, state: 'won-long-name', daysBack: 'auto', run: null },
];

const ln = states.find((s) => s.state === 'won-long-name');
ln.daysBack = await longestDay();
ln.run = (p, c) => playMystery(p, c.origin, ln.daysBack, { starters: 1 });
