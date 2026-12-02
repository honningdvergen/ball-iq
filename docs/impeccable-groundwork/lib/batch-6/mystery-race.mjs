// Batch 6: the Mystery Player race (pass and play's fifth mode, one phone, two
// to six players). States for capture-batch-6.mjs (see batch-6-mystery-race.md).
//
// SPOILER RULE. The race's secret is never a daily answer from yesterday to a
// month on (lib/mysteryRace.js barredDailyIds), but a later Mystery day could
// be drawn. So (via stitch-up.mjs's lib()):
// - the guesses typed are Trail names that are no daily answer from 3 days ago
//   to 30 days on and no Mystery answer from 3 days ago to the schedule's end;
// - an open dropdown has any such name swapped in the page (maskNames);
// - the reveal at the end must be a Mystery answer from before 3 days ago, or
//   the race is played again.
// No name is written to a file.
import { SKIP } from '../harness.mjs';
import { lib, namesSafe, maskNames } from './stitch-up.mjs';
import { osloDay } from '../batch-2/footle.mjs';

const D = 5;
async function safeGuesses(n = 3) {
  const { st, tr, unsafe } = await lib();
  const list = st.stitchPlayers(osloDay(D).date).filter((p) => p.src === 't' && !unsafe.has(tr.normaliseGuess(p.name)));
  // Well-known, short and long names: the first n by a stable order.
  return list.slice(0, 40).sort((a, b) => a.name.length - b.name.length).filter((_, i) => i % 7 === 0).slice(0, n).map((p) => p.name);
}
async function openSetup(page, origin) {
  await page.goto(`${origin}/play?tab=online`, { waitUntil: 'domcontentloaded' });
  await page.locator('.online-hub').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('.online-hub .is-pass .mp-row-open').click();
  await page.locator('.pp-page').waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(300);
}
async function start(page, origin, { players = 3 } = {}) {
  await openSetup(page, origin);
  await page.locator('.pp-seg button', { hasText: String(players) }).click();
  await page.locator('.pp-row.is-tall', { hasText: /Mystery Player race|Mystery Player/ }).first().click();
  await page.waitForTimeout(200);
  await page.locator('.pp-go').click();
  await page.locator('.mpr-card, .mpr-wait').first().waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('.mpr-card').waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(500);
}
async function guess(page, name) {
  const input = page.locator('.mpr-search input');
  await input.click();
  await input.fill(name);
  await page.waitForTimeout(400);
  // The option whose name is exactly this one, not a longer name holding it.
  const exact = new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
  const opt = page.locator('.tt-opt').filter({ has: page.locator('.tt-opt-n', { hasText: exact }) }).first();
  if (!(await opt.count())) return false;
  await opt.click();
  await page.waitForTimeout(1200);
  return true;
}
async function board(page, origin, n = 3) {
  await start(page, origin);
  let made = 0;
  for (const name of await safeGuesses(n + 3)) { if (made >= n) break; if (await guess(page, name)) made++; }
  if (made === 0) SKIP('no safe guess was in the race pool');
  if (await page.locator('.mpr-win').count()) SKIP('a guess named the secret');
  await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
  await page.waitForTimeout(400);
  if (!(await namesSafe(page, '.mq-list .mq-name, .mq-list b'))) SKIP('a guessed name was a recent or future daily');
}
async function giveUp(page) {
  for (let i = 0; i < 2; i++) { await page.locator('.mq-give').click(); await page.waitForTimeout(300); }
  await page.locator('.mpr-win').waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(500);
}
async function ended(page, origin) {
  const { tr, mysteryPast } = await lib();
  for (let i = 0; i < 20; i++) {
    await board(page, origin, 1);
    await giveUp(page);
    const name = await page.locator('.mpr-fin-name').innerText();
    if (mysteryPast.has(tr.normaliseGuess(name)) && (await namesSafe(page, '.mpr-fin-name'))) return;
  }
  SKIP('no secret drawn was a past Mystery answer');
}

const S = { top: '.mpr-top', chips: '.mpr-sc', card: '.mpr-card', search: '.mpr-search', list: '.mq-list li', give: '.mq-give', win: '.mpr-win', reveal: '.mpr-reveal', another: '.pp-go' };
const base = { screen: 'mrace', daysBack: D, selectors: S, settle: 700 };

export const states = [
  { ...base, state: 'first-turn', run: (p, c) => start(p, c.origin) },
  // Two players: the default count, with its own chip layout (mysteryRace.css:100-102).
  { ...base, state: 'two-players', run: (p, c) => start(p, c.origin, { players: 2 }) },
  // A refusal in the field: text that names nobody, then Enter (MysteryRace.jsx:294-299).
  // It shows for 1.4 s, so the picture is taken at once.
  { ...base, state: 'note-pick', settle: 100, run: async (p, c) => {
    await start(p, c.origin);
    await p.locator('.mpr-search input').fill('Zqxw');
    await p.locator('.mpr-search input').press('Enter');
    await p.waitForTimeout(150);
    await p.locator('.mpr-search.is-note').waitFor({ state: 'visible', timeout: 2000 });
  } },
  // The same player twice: "Already guessed", the turn kept (MysteryRace.jsx:247-253).
  { ...base, state: 'note-repeat', settle: 100, run: async (p, c) => {
    await start(p, c.origin);
    const names = await safeGuesses(4);
    let done = null;
    for (const n of names) { if (await guess(p, n)) { done = n; break; } }
    if (!done) SKIP('no safe guess was in the race pool');
    if (await p.locator('.mpr-win').count()) SKIP('a guess named the secret');
    await p.locator('.mpr-search input').fill(done);
    await p.locator('.mpr-search input').press('Enter');
    await p.waitForTimeout(150);
    await p.locator('.mpr-search.is-note').waitFor({ state: 'visible', timeout: 2000 });
  } },
  { ...base, state: 'three-guesses', run: (p, c) => board(p, c.origin, 3) },
  { ...base, state: 'dropdown', run: async (p, c) => {
    await start(p, c.origin);
    const [name] = await safeGuesses(1);
    await p.locator('.mpr-search input').click();
    await p.locator('.mpr-search input').fill(name.slice(0, 4));
    await p.waitForTimeout(500);
    await maskNames(p, '.tt-opt-n');
  } },
  { ...base, state: 'rules-open', run: async (p, c) => { await start(p, c.origin); await p.locator('.mpr-top .mq-tile').last().click(); await p.waitForTimeout(300); } },
  { ...base, state: 'give-up-armed', run: async (p, c) => { await board(p, c.origin, 2); await p.locator('.mq-give').click(); await p.waitForTimeout(300); await p.locator('.mq-give').scrollIntoViewIfNeeded(); } },
  { ...base, state: 'ended-nobody', run: (p, c) => ended(p, c.origin) },
  { ...base, state: 'ended-foot', run: async (p, c) => { await ended(p, c.origin); await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(300); } },
  { ...base, state: 'six-players', run: async (p, c) => {
    await openSetup(p, c.origin);
    await p.locator('.pp-seg button', { hasText: '6' }).click();
    await p.locator('.pp-row.is-tall', { hasText: /Mystery Player/ }).first().click();
    await p.locator('.pp-go').click();
    await p.locator('.mpr-card').waitFor({ state: 'visible', timeout: 20000 });
    await p.waitForTimeout(500);
  } },
  { ...base, state: 'es', lang: 'es', run: (p, c) => start(p, c.origin) },
  { ...base, state: 'large-text', textScale: 1.3, run: (p, c) => start(p, c.origin) },
  // The pool still loading: the race's player pool (a JSON file Vite turns
  // into its own chunk) held back, so its wait line shows.
  { ...base, state: 'loading', settle: 200, run: async (p, c) => {
    await p.route(/\/assets\/(mysteryPool|mysteryCareers)-[^/]*\.js$/, () => new Promise(() => {}));
    await openSetup(p, c.origin);
    await p.locator('.pp-row.is-tall', { hasText: /Mystery Player/ }).first().click();
    await p.locator('.pp-go').click();
    await p.locator('.mpr-wait').waitFor({ state: 'visible', timeout: 15000 });
    await p.waitForTimeout(1500);
  } },
  // The pool fails to load: its chunk aborted, with main.jsx's one-time chunk
  // reload already spent (as in batch 2), so the race's own error line shows.
  { ...base, state: 'load-fail', settle: 200, run: async (p, c) => {
    await p.addInitScript(() => { try { sessionStorage.setItem('biq_chunk_reload', String(Date.now())); } catch { /* nothing */ } });
    await p.route(/\/assets\/(mysteryPool|mysteryCareers)-[^/]*\.js$/, (r) => r.abort());
    await openSetup(p, c.origin);
    await p.locator('.pp-row.is-tall', { hasText: /Mystery Player/ }).first().click();
    await p.locator('.pp-go').click();
    await p.waitForTimeout(3000);
  } },
];
