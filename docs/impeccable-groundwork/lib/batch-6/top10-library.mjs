// Batch 6, the Top 10 library (?game=top10lists) and a list opened from it.
// Notes: ../../batch-6-top10-library.md
//
// SPOILER RULE. The page's clock is 5 days back. The library itself shows
// titles only, never a list's names. Saved progress is seeded with placeholder
// picks ('x'), never real names, and only for club lists whose daily is
// already past for the page. The list opened from the library is one of
// those, opened at its start (nothing found yet).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openApp } from '../harness.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/top10Lists.json'), 'utf8'));
const DB = 5;

const META = fs.readFileSync(path.join(ROOT, 'src/data/top10Meta.js'), 'utf8');
const ANCHOR = Number(META.match(/TOP10_ANCHOR_DAY = (\d+)/)[1]);
// The page's Top 10 number (its clock is DB days back), as lib/top10.js counts it.
function pageTop10Number() {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(Date.now() - DB * 86400000).split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000) - ANCHOR + 1;
}
const TODAY_N = pageTop10Number();
const dayOf = (id) => { const i = DATA.log.indexOf(id); return i < 0 ? null : i + 1; };
// Club lists whose daily is already past for the page (or never scheduled):
// open in the library, and nothing about today's or a coming daily.
const PAST_CLUB = Object.values(DATA.lists).filter((l) => l.club && (dayOf(l.id) === null || dayOf(l.id) < TODAY_N));
// The club with the most such lists: the one to star, open and seed.
const byClub = {};
for (const l of PAST_CLUB) (byClub[l.club] ||= []).push(l);
const CLUB = Object.entries(byClub).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))[0][0];
export const PICKED = CLUB;
const LISTS = byClub[CLUB];
// The club's name as the library prints it (the app's own index: {n, s, ...}).
const IDX = fs.readFileSync(path.join(ROOT, 'src/marketing/clubIndex.js'), 'utf8');
const CLUB_NAME = (IDX.match(new RegExp(`n:"([^"]+)",s:"${CLUB}"`)) || [])[1] || CLUB.replace(/-/g, ' ');

// Saved progress for this phone, as lib/top10Library.js listStatus reads it
// (biq_top10_list_<id>): one finished on 7, one begun on 3. Placeholder picks.
const ph = (n) => Array.from({ length: n }, (_, i) => ({ k: `x${i}`, n: 'x' }));
const PROGRESS = {
  ...(LISTS[0] ? { [`biq_top10_list_${LISTS[0].id}`]: { id: LISTS[0].id, status: 'done', score: 7, picks: ph(7), gaveUp: true, hints: [] } } : {}),
  ...(LISTS[1] ? { [`biq_top10_list_${LISTS[1].id}`]: { id: LISTS[1].id, status: 'playing', score: 3, picks: ph(3), gaveUp: false, hints: [] } } : {}),
};

const SEL = {
  head: '.t10-head',
  title: '.t10-head-title',
  sections: '.t10lib-h',
  cards: '.t10lib-card',
  groups: '.t10lib-group-head',
  rows: '.t10lib-list',
  pills: '.t10lib-pill',
  stars: '.t10lib-star',
  empty: '.t10lib-empty',
};

async function library(page, origin) {
  await openApp(page, origin, '?game=top10lists');
  await page.locator('.t10lib-h, .t10lib-empty').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(500);
}
// Open a club's group by the club's name as the row prints it.
async function openGroup(page, nameRe) {
  const head = page.locator('.t10lib-group-head').filter({ hasText: nameRe }).first();
  await head.waitFor({ state: 'visible', timeout: 8000 });
  await head.scrollIntoViewIfNeeded();
  await head.click();
  await page.waitForTimeout(500);
}
const base = { screen: 'top10lib', daysBack: DB, selectors: SEL, settle: 600 };

export const states = [
  // A first visit: no club starred, every club folded, the past dailies folded.
  { ...base, state: 'first-visit', run: (p, c) => library(p, c.origin) },
  // The foot of the page: the last clubs and "Past dailies".
  { ...base, state: 'first-visit-foot', run: async (p, c) => { await library(p, c.origin); await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(400); } },
  // One club opened: its lists, played and not (seeded progress), and any coming daily locked.
  { ...base, state: 'club-open', seeds: PROGRESS, run: async (p, c) => {
    await library(p, c.origin);
    await openGroup(p, new RegExp(`${CLUB_NAME.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'));
  } },
  // The club starred: its lists sit at the top, in their own card.
  { ...base, state: 'club-starred', seeds: { ...PROGRESS, biq_top10_club: CLUB }, run: (p, c) => library(p, c.origin) },
  // The past dailies opened (newest first).
  { ...base, state: 'past-open', run: async (p, c) => {
    await library(p, c.origin);
    const head = p.locator('.t10lib-group-head').filter({ has: p.locator('.t10lib-mark.is-daily') }).first();
    await head.scrollIntoViewIfNeeded(); await head.click(); await p.waitForTimeout(500);
    await head.evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await p.waitForTimeout(300);
  } },
  // A list opened from the library: the Top 10 board, by name, at its start.
  { ...base, state: 'list-opened', selectors: { head: '.t10-head', board: '.t10-board, .t10-slots, .t10-grid', entry: 'input' }, seeds: { biq_top10_club: CLUB }, run: async (p, c) => {
    await library(p, c.origin);
    // No progress is seeded in this state, so the first row is a list not yet begun.
    await p.locator('.t10lib-card.is-mine .t10lib-list').first().click();
    await p.waitForTimeout(1500);
  } },
  // Back from that list: the library again, where the player left it.
  { ...base, state: 'back-from-list', seeds: { biq_top10_club: CLUB }, run: async (p, c) => {
    await library(p, c.origin);
    await p.locator('.t10lib-card.is-mine .t10lib-list').first().click();
    await p.waitForTimeout(1200);
    await p.locator('.t10-head .back-btn, .gh-tile').first().click();
    await p.locator('.t10lib-h').first().waitFor({ state: 'visible', timeout: 8000 });
    await p.waitForTimeout(500);
  } },
  // Loading: the lists' data chunk held back.
  { ...base, state: 'loading', settle: 200, run: async (p, c) => {
    await c.context.route(/\/assets\/top10Lists-[^/]*\.js$/, async (route) => { await new Promise((r) => setTimeout(r, 25000)); try { await route.continue(); } catch { /* closed */ } });
    await openApp(p, c.origin, '?game=top10lists');
    await p.locator('.t10lib-empty').first().waitFor({ state: 'visible', timeout: 15000 });
  } },
  // The data chunk fails: the library's own failure line (reload guard spent first).
  { ...base, state: 'load-failed', settle: 300, run: async (p, c) => {
    await c.context.addInitScript(() => { try { sessionStorage.setItem('biq_chunk_reload', String(Date.now())); } catch { /* blocked */ } });
    await c.context.route(/\/assets\/top10Lists-[^/]*\.js$/, (route) => route.abort());
    await openApp(p, c.origin, '?game=top10lists');
    await p.waitForTimeout(2500);
  } },
  // Edge states.
  { ...base, state: 'club-starred-es', lang: 'es', seeds: { ...PROGRESS, biq_top10_club: CLUB }, run: (p, c) => library(p, c.origin) },
  { ...base, state: 'club-starred-large-text', textScale: 1.3, seeds: { ...PROGRESS, biq_top10_club: CLUB }, run: (p, c) => library(p, c.origin) },
];
