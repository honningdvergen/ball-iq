// Batch 2: Transfer Trail won. States for capture-batch-2.mjs (see batch-2-transfer-trail.md).
//
// SPOILER RULE: every state plays a PAST day (daysBack >= 4). The day's player
// is worked out at run time from the app's own source (src/lib/trail.js, the
// bundled answer log the build uses; the remote log is aborted by the harness)
// and typed into the box. It is never written to a file or printed.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openApp, SKIP } from '../harness.mjs';
import { osloDay, streakSeed, CROWD, waitForShare } from './footle.mjs';

const SRC = (p) => pathToFileURL(path.resolve('src', p)).href;
let trailLib = null;
async function lib() { return (trailLib ||= await import(SRC('lib/trail.js'))); }

async function trailPlayer(daysBack) {
  const L = await lib();
  return L.getTrailAnswer(osloDay(daysBack).date);
}

// The past day, 4 to 60 days back, with the longest career and the longest
// club names: the tallest card and the widest rows.
async function longestDay() {
  const L = await lib();
  let best = { daysBack: 4, score: -1 };
  for (let b = 4; b <= 60; b++) {
    const p = L.getTrailAnswer(osloDay(b).date);
    if (!p) continue;
    const score = p.clubs.length * 1000 + Math.max(...p.clubs.map((c) => c.length)) * 10 + (p.display || []).join(' ').length;
    if (score > best.score) best = { daysBack: b, score };
  }
  return best.daysBack;
}

// skips: how many times "Skip a guess and show the next club" is pressed first.
async function playTrail(page, origin, daysBack, { skips = 0 } = {}) {
  const player = await trailPlayer(daysBack);
  if (!player) SKIP('no Trail scheduled on that day');
  await openApp(page, origin, '?game=trail');
  const input = page.locator('.screen input').first();
  await input.waitFor({ state: 'visible', timeout: 15000 });
  for (let i = 0; i < skips; i++) {
    // The skip button is the last direct button of the screen (no class of its own).
    await page.locator('.screen > button').last().click();
    await page.waitForTimeout(400);
  }
  await input.click();
  await input.fill((player.display || []).join(' ').trim());
  await page.waitForTimeout(300);
  await input.press('Enter');
  await waitForShare(page);
  // The guess box pulls itself into view while playing; start every picture
  // from the top of the finish.
  await page.evaluate(() => window.scrollTo(0, 0));
}

const DB = 5;
const S = { header: '.gh', streakChip: '.dd-stk', card: '.rc', score: '.rc-num', verdict: '.rc-v', clubs: '.rc-clubs li', nameLine: '.rc-note', share: '.rc-act', caption: '.dd-cap', list: '.dd-list', listRows: '.dd-li', xpCard: '.dd-xpc', home: '.rf-pill' };
const base = { screen: 'trail', daysBack: DB, selectors: S, settle: 1400 };

export const states = [
  // Named on the opening clubs, just now: confetti, every later club "Not needed".
  { ...base, state: 'won-first', run: (p, c) => playTrail(p, c.origin, DB) },
  // Named after two skips: one club "Got him here", the rest dimmed.
  { ...base, state: 'won-mid', run: (p, c) => playTrail(p, c.origin, DB, { skips: 2 }) },
  // Named on the last attempt (four skips): the last-guess word.
  { ...base, state: 'won-last', run: (p, c) => playTrail(p, c.origin, DB, { skips: 4 }) },
  // Already played: the same win opened again from its link.
  { ...base, state: 'won-reopen', run: async (p, c) => {
    await playTrail(p, c.origin, DB, { skips: 1 });
    await openApp(p, c.origin, '?game=trail');
    await waitForShare(p);
  } },
  { ...base, state: 'won-streak', seeds: streakSeed(DB, 6), run: (p, c) => playTrail(p, c.origin, DB, { skips: 1 }) },
  { ...base, state: 'won-crowd', supabase: CROWD({ 1: 0, 2: 88, 3: 121, 4: 74, 5: 40, 0: 61 }, 384), run: (p, c) => playTrail(p, c.origin, DB, { skips: 1 }) },
  { ...base, state: 'won-es', lang: 'es', run: (p, c) => playTrail(p, c.origin, DB, { skips: 1 }) },
  { ...base, state: 'won-large-text', textScale: 1.3, run: (p, c) => playTrail(p, c.origin, DB, { skips: 1 }) },
  // The foot of the finish: Back to Home and "Career looks wrong? Tell us".
  { ...base, state: 'won-foot', run: async (p, c) => {
    await playTrail(p, c.origin, DB, { skips: 1 });
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  } },
  { ...base, state: 'won-long-career', daysBack: 'auto', run: null },
];

const lc = states.find((s) => s.state === 'won-long-career');
lc.daysBack = await longestDay();
lc.run = (p, c) => playTrail(p, c.origin, lc.daysBack, { skips: 4 });
