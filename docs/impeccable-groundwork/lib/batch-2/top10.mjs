// Batch 2, Top 10: the perfect finish (all ten found) and its edge states.
// Notes: ../../batch-2-top10.md
//
// SPOILER RULE. Every state is on a PAST day (daysBack 4 or more) or a list
// that is in the library but never scheduled as a daily. The ten names are
// never written here: they are read at run time from the app's own data file
// (src/data/top10Lists.json) and either typed into the guess box or written
// into the app's own saved state for that day. Nothing is printed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openApp, SKIP } from '../harness.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/top10Lists.json'), 'utf8'));
const META = fs.readFileSync(path.join(ROOT, 'src/data/top10Meta.js'), 'utf8');
const ANCHOR = Number(META.match(/TOP10_ANCHOR_DAY = (\d+)/)[1]);

// The day the page will be on: the Oslo date of (now - daysBack days). The
// harness pins the page clock to 12:00 local on that date.
function osloYmd(daysBack) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(Date.now() - daysBack * 86400000);
}
function listFor(daysBack) {
  const ymd = osloYmd(daysBack);
  const [y, m, d] = ymd.split('-').map(Number);
  const n = Math.floor(Date.UTC(y, m - 1, d) / 86400000) - ANCHOR + 1;
  const id = n >= 1 && n <= DATA.log.length ? DATA.log[n - 1] : null;
  return { ymd, n, id, list: id ? DATA.lists[id] : null };
}
// First past day (from 4 back) whose list is of a kind, or has a long name.
function pickDay(test, from = 4) {
  for (let b = from; b < from + 30; b++) { const x = listFor(b); if (x.list && test(x.list)) return b; }
  return from;
}
const PLAYER_DAY = pickDay((l) => l.kind === 'player');
const LONG_DAY = pickDay((l) => Math.max(...l.slots.map((s) => s.name.length)) >= 20);
// A list in the library that is never a daily: no day's answer at all.
const LIBRARY_ID = Object.keys(DATA.lists).find((id) => !DATA.log.includes(id) && DATA.lists[id].slots.length === 10);

const allPicks = (list) => list.slots.map((s) => ({ k: s.key, n: s.name }));
// A wrong pick for the "spare life" state: an entry from another list of the
// same kind that is neither in this list nor one of its near misses.
function wrongPickFor(list) {
  const mine = new Set([...list.slots.map((s) => s.key), ...list.slots.flatMap((s) => s.also || []), ...(list.near || []).map((s) => s.key)]);
  for (const other of Object.values(DATA.lists)) {
    if (other === list || other.kind !== list.kind) continue;
    const s = other.slots.find((x) => !mine.has(x.key));
    if (s) return { k: s.key, n: s.name };
  }
  return null;
}
const doneState = (list, picks, extra = {}) => ({ id: list.id, status: 'done', score: 10, picks, gaveUp: false, hints: [], ...extra });

function seededDay(daysBack, make) {
  const { ymd, list } = listFor(daysBack);
  if (!list) return {};
  return { [`biq_top10_${ymd}`]: make(list) };
}

const SEL = {
  header: '.gh, .t10-head',
  card: '.t10-result .rc, .t10-result [class*="rc-"]',
  ten: '.rc-ten',
  share: '.t10-result button',
  foot: '.t10-about',
};

async function openTop10(page, origin, q = '?game=top10') {
  await openApp(page, origin, q);
  await page.waitForSelector('.t10', { timeout: 15000 });
}
async function waitFinish(page) {
  await page.waitForSelector('.t10-result', { timeout: 10000 });
  await page.waitForTimeout(900);
}

// Plays the whole list through the guess box: types each name, taps its row
// in the suggestions. Reads the ten from the data file at run time.
async function playPerfect(page, daysBack) {
  const { list } = listFor(daysBack);
  if (!list) SKIP('no list scheduled for that past day');
  const input = page.locator('.t10-input');
  await input.click();
  for (const s of list.slots) {
    await input.fill(s.name);
    const opt = page.locator('.t10-opt').filter({ has: page.locator('.t10-opt-name', { hasText: new RegExp(`^${s.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) }).first();
    try { await opt.waitFor({ state: 'visible', timeout: 8000 }); } catch { SKIP('a name did not come up in the suggestions'); }
    await opt.click();
    await page.waitForTimeout(520); // the 380 ms beat, and the board's answer
  }
}

const base = { screen: 'top10', selectors: SEL, settle: 900 };

export const states = [
  // The real moment: ten typed, the finish just drawn (confetti running).
  { ...base, state: 'perfect-just-won', daysBack: PLAYER_DAY,
    run: async (page, { origin }) => { await openTop10(page, origin); await playPerfect(page, PLAYER_DAY); await waitFinish(page); } },
  // The same finish scrolled to its foot: ResultFoot, the as-of line, Report.
  { ...base, state: 'perfect-foot', daysBack: PLAYER_DAY, seeds: seededDay(PLAYER_DAY, (l) => doneState(l, allPicks(l))),
    run: async (page, { origin }) => { await openTop10(page, origin); await waitFinish(page); await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); } },
  // Opened again later the same day: the saved finish, no new event.
  { ...base, state: 'perfect-already-played', daysBack: PLAYER_DAY, seeds: seededDay(PLAYER_DAY, (l) => doneState(l, allPicks(l))),
    run: async (page, { origin }) => { await openTop10(page, origin); await waitFinish(page); } },
  // Perfect with a life spent: the note says how many were spare, the card shows the struck name.
  { ...base, state: 'perfect-spare-life', daysBack: PLAYER_DAY,
    seeds: seededDay(PLAYER_DAY, (l) => { const w = wrongPickFor(l); const p = allPicks(l); return doneState(l, w ? [p[0], w, ...p.slice(1)] : p); }),
    run: async (page, { origin }) => { await openTop10(page, origin); await waitFinish(page); } },
  // Perfect after two hints: the note says so.
  { ...base, state: 'perfect-with-hints', daysBack: PLAYER_DAY, seeds: seededDay(PLAYER_DAY, (l) => doneState(l, allPicks(l), { hints: [8, 9] })),
    run: async (page, { origin }) => { await openTop10(page, origin); await waitFinish(page); } },
  // The past day with the longest names on the card.
  { ...base, state: 'perfect-long-names', daysBack: LONG_DAY, seeds: seededDay(LONG_DAY, (l) => doneState(l, allPicks(l))),
    run: async (page, { origin }) => { await openTop10(page, origin); await waitFinish(page); } },
  // Spanish.
  { ...base, state: 'perfect-es', daysBack: PLAYER_DAY, lang: 'es', seeds: seededDay(PLAYER_DAY, (l) => doneState(l, allPicks(l))),
    run: async (page, { origin }) => { await openTop10(page, origin); await waitFinish(page); } },
  // Large text: the root font size at 130 percent (a stand-in for iOS Larger Text,
  // which a web view only partly follows; see the notes).
  { ...base, state: 'perfect-large-text', daysBack: PLAYER_DAY, textScale: 1.3, seeds: seededDay(PLAYER_DAY, (l) => doneState(l, allPicks(l))),
    run: async (page, { origin }) => { await openTop10(page, origin); await waitFinish(page); } },
  // A list opened by name from the library (?list=), never a daily: no number,
  // no XP, saved under list_<id>. Same DailyDone finish.
  { ...base, state: 'perfect-archive-list', daysBack: 4,
    seeds: LIBRARY_ID ? { [`biq_top10_list_${LIBRARY_ID}`]: doneState(DATA.lists[LIBRARY_ID], allPicks(DATA.lists[LIBRARY_ID]), { arc: 1 }) } : {},
    run: async (page, { origin }) => { if (!LIBRARY_ID) SKIP('every list is on the schedule'); await openTop10(page, origin, `?game=top10&list=${LIBRARY_ID}`); await waitFinish(page); } },
  // The skeleton board while the lists load (the lists chunk held back 6 s).
  { ...base, state: 'loading', daysBack: PLAYER_DAY, settle: 200,
    run: async (page, { origin, context }) => {
      await context.route(/\/assets\/top10Lists-[^/]+\.js$/, async (r) => { await new Promise((ok) => setTimeout(ok, 6000)); try { await r.continue(); } catch {} });
      await openApp(page, origin, '?game=top10');
      await page.waitForSelector('.t10-cell.is-skeleton', { timeout: 8000 });
    } },
  // The lists fail to load (chunk aborted): "top10.loadFail". main.jsx answers a
  // failed chunk with ONE reload per ten minutes, and that reload lands on bare
  // /play, which a browser sends to the front door. The guard is pre-spent here
  // (sessionStorage biq_chunk_reload) so the screen's own failure text shows.
  // Without it the player sees the website's home page instead.
  { ...base, state: 'load-failed', daysBack: PLAYER_DAY,
    run: async (page, { origin, context }) => {
      await context.addInitScript(() => { try { sessionStorage.setItem('biq_chunk_reload', String(Date.now())); } catch {} });
      await context.route(/\/assets\/top10Lists-[^/]+\.js$/, (r) => r.abort());
      await openApp(page, origin, '?game=top10');
      await page.waitForTimeout(2500);
    } },
  // Before the first list existed: "top10.soon" (clock moved back before Top 10 No. 1).
  { ...base, state: 'not-yet', daysBack: Math.max(4, Math.floor(Date.now() / 86400000) - ANCHOR + 5),
    run: async (page, { origin }) => { await openApp(page, origin, '?game=top10'); await page.waitForTimeout(1500); } },
];
