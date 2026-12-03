// Batch 7: Top 10 in turns (pass and play's list mode, src/screens/Top10Turns.jsx).
// States for capture-batch-7.mjs (see batch-7-top10-turns.md).
//
// SPOILER RULE. The screen draws a list at random from the daily Top 10's lists,
// barring yesterday's, today's and every later scheduled one (lib/top10Turns.js
// turnsBank). That still leaves lists never scheduled, the likeliest next
// dailies, and a player list can hold a later Mystery, Trail or Footle answer.
// So the list each state plays is chosen here, at run time:
//   - it was a Top 10 daily before yesterday (real date), at every place the
//     schedule holds it, and never one still to come;
//   - for a player list, no name on it is a Trail or Mystery answer from 3 days
//     ago on (batch-6 stitch-up.mjs lib()) or a Footle answer from 3 days ago to
//     30 days on (reviews.mjs bank());
//   - the page is made to draw it: Math.random returns a set value only while
//     the Start button is pressed, then the shown title is checked against it.
// A wrong name typed is a safe Trail name (player lists) or a club from the
// lists' own pool. Open dropdowns have any unsafe name swapped (maskNames).
// The round that ends and shows all ten is a club list. No name is written to a file.
import { SKIP } from '../harness.mjs';
import { osloDay } from '../batch-2/footle.mjs';
import { lib, maskNames } from '../batch-6/stitch-up.mjs';
import { bank } from './reviews.mjs';

const D = 5;
let P = null;
async function plan() {
  if (P) return P;
  const { tt, lists, footle } = await bank();
  const { st, tr, unsafe } = await lib();
  const pageBank = tt.turnsBank(lists, osloDay(D).date);
  // The bank on the real day: it bars every list the schedule holds from the
  // real yesterday on, at any place (lib/top10Turns.js turnsBank).
  const realBank = new Set(tt.turnsBank(lists, osloDay(0).date));
  const seen = new Set(lists.log);
  const nameSafe = (n) => {
    const k = tr.normaliseGuess(n);
    const last = String(n).split(/\s+/).pop();
    return !unsafe.has(k) && !footle.has(tr.normaliseGuess(last));
  };
  // Safe: in the page's bank, in the real day's bank too (so nothing from
  // yesterday on), scheduled at least once before, and (players) every name safe.
  const ok = (id) => {
    const l = lists.lists[id];
    if (!pageBank.includes(id) || !realBank.has(id) || !seen.has(id)) return false;
    return l.kind !== 'player' || l.slots.every((s) => nameSafe(s.name));
  };
  const pickOf = (kind) => pageBank.filter((id) => lists.lists[id].kind === kind && ok(id))
    .sort((a, b) => lists.lists[b].title.length - lists.lists[a].title.length)[0] || null;
  const player = pickOf('player');
  const club = pickOf('club');
  // Wrong guesses for a player list: safe Trail names not on it.
  const onList = (id) => new Set(lists.lists[id].slots.map((s) => tr.normaliseGuess(s.name)));
  const trailSafe = st.stitchPlayers(osloDay(D).date).filter((x) => x.src === 't' && nameSafe(x.name)).map((x) => x.name);
  const wrongPlayers = player ? trailSafe.filter((n) => !onList(player).has(tr.normaliseGuess(n))).sort((a, b) => a.length - b.length) : [];
  const wrongClubs = club ? lists.pools.club.filter((c) => !lists.lists[club].slots.some((s) => s.key === c.key || s.also?.includes(c.key)))
    .sort((a, b) => b.w - a.w).map((c) => c.name) : [];
  P = { lists, pageBank, player, club, wrongPlayers, wrongClubs, nameSafe };
  return P;
}

async function setup(page, origin, { players = 2 } = {}) {
  await page.addInitScript(() => {
    const real = Math.random;
    Math.random = () => (typeof window.__tt === 'number' ? window.__tt : real());
  });
  await page.goto(`${origin}/play?tab=online`, { waitUntil: 'domcontentloaded' });
  await page.locator('.online-hub').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('.online-hub .is-pass .mp-row-open').click();
  await page.locator('.pp-page').waitFor({ state: 'visible', timeout: 15000 });
  if (players !== 2) await page.locator('.pp-seg button', { hasText: String(players) }).click();
  await page.locator('.pp-row.is-tall', { hasText: /Top 10 in turns|Top 10 por turnos|Top 10/ }).first().click();
  await page.waitForTimeout(200);
}
async function start(page, origin, { kind = 'player', players = 2 } = {}) {
  const pl = await plan();
  const id = pl[kind];
  if (!id) SKIP(`no ${kind} list is safe to play today`);
  await setup(page, origin, { players });
  const v = (pl.pageBank.indexOf(id) + 0.5) / pl.pageBank.length;
  await page.evaluate((x) => { window.__tt = x; }, v);
  await page.locator('.pp-go').click();
  await page.locator('.tt .pp-tt p').waitFor({ state: 'visible', timeout: 20000 });
  await page.evaluate(() => { delete window.__tt; });
  const shown = (await page.locator('.tt .pp-tt p').innerText()).trim();
  if (shown !== pl.lists.lists[id].title.trim()) SKIP('the page drew another list than the safe one');
  await page.waitForTimeout(500);
  return { pl, id, list: pl.lists.lists[id] };
}
async function type(page, name) {
  const input = page.locator('.tt-in input');
  await input.click();
  await input.fill(name);
  await page.waitForTimeout(450);
}
async function send(page, name) {
  await type(page, name);
  const exact = new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
  const opt = page.locator('.tt-opt').filter({ has: page.locator('.tt-opt-n', { hasText: exact }) }).first();
  if (!(await opt.count())) return false;
  await opt.click();
  await page.waitForTimeout(1600); // the landing runs about 1.0 s
  return true;
}
// A right name: the shortest safe one on the list that the search offers.
async function hit(page, ctx) {
  const names = ctx.list.slots.map((s) => s.name).filter((n) => ctx.pl.nameSafe(n)).sort((a, b) => a.length - b.length);
  for (const n of names.slice(0, 4)) if (await send(page, n)) return true;
  SKIP('no safe right name was offered by the search');
}
async function miss(page, ctx, k = 1) {
  const pool = ctx.list.kind === 'player' ? ctx.pl.wrongPlayers : ctx.pl.wrongClubs;
  let made = 0;
  for (const n of pool.slice(0, k + 12)) { if (made >= k) break; if (await send(page, n)) made++; }
  if (made < k) SKIP('not enough wrong names were offered by the search');
}
const blur = (page) => page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
const scrollEnd = (page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

const S = {
  top: '.pp-top', title: '.pp-tt h1', listTitle: '.pp-tt p', chips: '.tt-sc', chipName: '.tt-sc-t b', chipN: '.tt-sc-n', strikes: '.tt-stk em',
  field: '.tt-in', input: '.tt-in input', say: '.tt-say', drop: '.tt-drop', opts: '.tt-opt', missed: '.tt-ms', rows: '.tt-list > div', clue: '.tt-list .q',
  rule: '.tt-rule', wait: '.tt-wait', win: '.pp-win', again: '.pp-again', go: '.pp-go',
};
const base = { screen: 'top10-turns', daysBack: D, selectors: S };

export const states = [
  { ...base, state: 'board-start', run: async (p, c) => { await start(p, c.origin); await blur(p); } },
  // The field with focus and nothing typed (round 6: its focus ring).
  { ...base, state: 'board-focused', run: async (p, c) => { await start(p, c.origin); await p.locator('.tt-in input').click(); await p.evaluate(() => window.scrollTo(0, 0)); } },
  { ...base, state: 'board-typing', run: async (p, c) => {
    const ctx = await start(p, c.origin);
    await type(p, ctx.pl.wrongPlayers[0]?.slice(0, 3) || 'Mar');
    const n = await maskNames(p, '.tt-opt-n');
    void n;
  } },
  { ...base, state: 'board-after-hit', run: async (p, c) => { const ctx = await start(p, c.origin); await hit(p, ctx); await blur(p); } },
  { ...base, state: 'board-after-miss', run: async (p, c) => { const ctx = await start(p, c.origin); await miss(p, ctx, 1); await blur(p); } },
  { ...base, state: 'board-mid-game', run: async (p, c) => {
    const ctx = await start(p, c.origin);
    await hit(p, ctx); await miss(p, ctx, 3);
    await blur(p);
  } },
  { ...base, state: 'board-mid-game-foot', run: async (p, c) => {
    const ctx = await start(p, c.origin);
    await hit(p, ctx); await miss(p, ctx, 3);
    await p.evaluate(() => document.activeElement?.blur?.());
    await scrollEnd(p);
  } },
  { ...base, state: 'board-six-players', run: async (p, c) => { const ctx = await start(p, c.origin, { players: 6 }); await miss(p, ctx, 2); await blur(p); } },
  { ...base, state: 'club-list-start', run: async (p, c) => { await start(p, c.origin, { kind: 'club' }); await blur(p); } },
  // Every player out: the round ends and all ten are shown (a club list).
  { ...base, state: 'end-all-out', run: async (p, c) => {
    const ctx = await start(p, c.origin, { kind: 'club' });
    await miss(p, ctx, 6);
    await p.locator('.pp-win').waitFor({ state: 'visible', timeout: 10000 });
    await p.waitForTimeout(800);
    await blur(p);
  } },
  { ...base, state: 'end-all-out-foot', run: async (p, c) => {
    const ctx = await start(p, c.origin, { kind: 'club' });
    await miss(p, ctx, 6);
    await p.locator('.pp-win').waitFor({ state: 'visible', timeout: 10000 });
    await p.waitForTimeout(800);
    await scrollEnd(p);
  } },
  // The lists not yet loaded: their chunk held back.
  { ...base, state: 'loading', settle: 200, run: async (p, c) => {
    await p.route(/\/assets\/top10Lists-[^/]*\.js/, async (route) => { await new Promise((r) => setTimeout(r, 9000)); try { await route.continue(); } catch {} });
    await setup(p, c.origin);
    await p.locator('.pp-go').click();
    await p.locator('.tt-wait').waitFor({ state: 'visible', timeout: 8000 });
  } },
  // The lists failed to load.
  { ...base, state: 'load-failed', run: async (p, c) => {
    await p.route(/\/assets\/top10Lists-[^/]*\.js/, (route) => route.abort());
    // A failed chunk reloads the page once (App.jsx, biq_chunk_reload); marking
    // it as just done lets the screen's own failure line show (as batch-2 top10.mjs).
    await p.addInitScript(() => { try { sessionStorage.setItem('biq_chunk_reload', String(Date.now())); } catch {} });
    await setup(p, c.origin);
    await p.locator('.pp-go').click();
    await p.locator('.tt-wait').waitFor({ state: 'visible', timeout: 8000 });
    await p.waitForTimeout(1500);
  } },
  { ...base, state: 'board-es', lang: 'es', run: async (p, c) => { const ctx = await start(p, c.origin); await miss(p, ctx, 1); await blur(p); } },
  { ...base, state: 'board-large-text', textScale: 1.3, run: async (p, c) => { const ctx = await start(p, c.origin); await hit(p, ctx); await blur(p); } },
  { ...base, state: 'end-large-text', textScale: 1.3, run: async (p, c) => {
    const ctx = await start(p, c.origin, { kind: 'club' });
    await miss(p, ctx, 6);
    await p.locator('.pp-win').waitFor({ state: 'visible', timeout: 10000 });
    await p.waitForTimeout(800);
    await blur(p);
  } },
];
