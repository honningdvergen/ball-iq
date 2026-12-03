// Batch 5: the History tab (src/screens/DailyScreen.jsx, DailyTabScreenImpl,
// drawn on a phone by src/screens/history.css).
//
// The tab reads its days from localStorage only, so every state here is made
// by seeding saved results before the app boots:
//   biq_daily_<ymd>    { score }                      Daily 7
//   biq_wordle_<ymd>   { status: won|lost, guesses }  Footle
//   biq_trail_<ymd>    { status: won|lost, attempts } Transfer Trail
//   biq_mystery_<ymd>  { won, gaveUp?, guesses }      Mystery Player
//   biq_top10_<ymd>    { status: done|playing, score, picks } Top 10
//   biq_login_streak   { streak, lastDay, best }      the one streak (lastDay = days since epoch of the local date)
//   biq_xp             XP; every 200 is a shield, up to 3
// History reads only the status and the LENGTH of guesses/attempts/picks, so
// the seeds hold placeholder entries ("x"), never a word. No answer is needed,
// typed or written anywhere. No state opens a day's own game board except the
// archive Footle of the faked "yesterday" (5 days back in real time), which is
// opened and left unplayed.
//
// SPOILER RULE: the clock is moved back 4 days (DB), so the tab's "Today" is a
// past day and every seeded day is 4 or more days back in real time.

const DB = 4; // days back for the page's clock

// The page's local date (Europe/Oslo, 12:00) k days before its "today".
function ymdBack(k) {
  const base = new Date(Date.now() - DB * 86400000);
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(base).split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d - k));
  return t.toISOString().slice(0, 10);
}
// lib/streak.js localDayNow(): days since the epoch of the local date.
function dayNum(k) { const [y, m, d] = ymdBack(k).split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); }
const xs = (n) => Array.from({ length: n }, () => 'x');

// One day's results. f/tr/my: 'w' won, 'l' lost (my 'l' = gave up), 'o' begun only.
// d7: a Daily 7 score. t10: a Top 10 score when done, or 'o' begun. arc: caught up later.
function day(k, { f, d7, tr, my, t10, arc = false } = {}) {
  const ymd = ymdBack(k); const s = {}; const a = arc ? { arc: true } : {};
  if (f) s[`biq_wordle_${ymd}`] = f === 'o' ? { status: 'playing', guesses: xs(2), ...a } : { status: f === 'w' ? 'won' : 'lost', guesses: xs(f === 'w' ? 3 : 6), ...a };
  if (typeof d7 === 'number') s[`biq_daily_${ymd}`] = { score: d7 };
  if (tr) s[`biq_trail_${ymd}`] = tr === 'o' ? { status: 'playing', attempts: xs(1), ...a } : { status: tr === 'w' ? 'won' : 'lost', attempts: xs(tr === 'w' ? 2 : 5), ...a };
  if (my) s[`biq_mystery_${ymd}`] = my === 'o' ? { won: false, guesses: xs(4), ...a } : { won: my === 'w', ...(my === 'l' ? { gaveUp: true } : {}), guesses: xs(my === 'w' ? 6 : 9), ...a };
  if (t10 === 'o') s[`biq_top10_${ymd}`] = { status: 'playing', score: 3, picks: xs(3), ...a };
  else if (typeof t10 === 'number') s[`biq_top10_${ymd}`] = { status: 'done', score: t10, picks: xs(t10), ...a };
  return s;
}
const merge = (...o) => Object.assign({}, ...o);
const streakRec = (streak, lastK, best = streak) => ({ biq_login_streak: { streak, lastDay: dayNum(lastK), best } });

// A regular player: two weeks, mixed results, one run of days off, today half done.
const REGULAR = () => merge(
  day(0, { f: 'w', d7: 5 }),
  day(1, { f: 'w', d7: 6, tr: 'w', my: 'w', t10: 8 }),
  day(2, { f: 'l', d7: 4, tr: 'w', my: 'l', t10: 10 }),
  day(3, { f: 'w', d7: 7, tr: 'l', t10: 'o' }),
  day(4, { f: 'w', d7: 3, my: 'o' }),
  day(5, { d7: 5 }),
  // 6, 7, 8: nothing played, folded into one quiet line
  day(9, { f: 'w', d7: 6, tr: 'w', my: 'w', t10: 6 }),
  day(10, { f: 'w', tr: 'w', arc: true }),
  day(11, { f: 'l', d7: 2 }),
  day(12, { f: 'w', d7: 5, tr: 'w' }),
  day(13, { f: 'w', d7: 7, tr: 'w', my: 'w', t10: 9 }),
  streakRec(6, 0, 14),
);
// Every one of today's games finished, and won.
const ALL_TODAY = () => merge(REGULAR(), day(0, { f: 'w', d7: 6, tr: 'w', my: 'w', t10: 10 }));
// A long streak with three shields banked and today already counted.
const LONG = () => {
  const s = {};
  for (let k = 0; k < 30; k++) Object.assign(s, day(k, { f: 'w', d7: 4 + (k % 4), tr: k % 3 ? 'w' : 'l', my: 'w', t10: 5 + (k % 6) }));
  return merge(s, streakRec(128, 0, 128), { biq_xp: '640' });
};
// Yesterday not played: its cells become play arrows (and Daily 7's catch-up).
// The streak is alive (last counted 2 days ago, one shield) and today is not yet counted.
const MISSED_YDAY = () => merge(
  day(2, { f: 'w', d7: 5, tr: 'w', my: 'w', t10: 7 }),
  day(3, { f: 'w', d7: 6, tr: 'w' }),
  day(4, { f: 'l', d7: 4 }),
  streakRec(3, 2, 9), { biq_xp: '220' },
);
// A broken streak: last counted a week ago, best 21. Shows 0 and the zero line.
const BROKEN = () => merge(
  day(7, { f: 'w', d7: 5, tr: 'w' }),
  day(8, { f: 'w', d7: 6, tr: 'w', my: 'w' }),
  day(9, { f: 'w', d7: 4 }),
  streakRec(21, 7, 21),
);
// For the repair card: a 12-day streak last counted 3 days ago, no shields.
// The card shows only after a daily is finished today and the tick finds the
// break (App.jsx tickLoginStreak, lib/streak.js tickStreakLocally): the state
// sends the app's own biq:daily-completed event instead of playing a game.
const REPAIR = () => merge(
  day(3, { f: 'w', d7: 6, tr: 'w', my: 'w', t10: 8 }),
  day(4, { f: 'w', d7: 5, tr: 'w' }),
  day(5, { f: 'w', d7: 7 }),
  streakRec(12, 3, 12),
);

const SEL = {
  title: '.hs .hs-title',
  countdown: '.hs .hs-count',
  tools: '.hs .hs-tools',
  streakCard: '.hs .hs-streak',
  squares: '.hs .hs-sq',
  label: '.hs .home-section-title',
  list: '.hs .hs-list',
  heads: '.hs .hs-heads',
  todayPlay: '.hs .hs-play:not(.is-bare)',
  ydayPlay: '.hs .hs-play.is-bare',
  dayNames: '.hs .hs-day',
  gap: '.hs .hs-gap',
  shield: '.hs .gp-list .lucide-shield',
  repair: '.hs .hs-pills',
};

async function openHistory(page, origin) {
  await page.goto(`${origin}/play?tab=daily`, { waitUntil: 'domcontentloaded' });
  await page.locator('.hs .hs-list').waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(500);
}
// An installed app (the tiles on the title's row show only outside a browser
// tab: showSettings = !isWebBrowser). Same JavaScript-only fake as batch 4.
const fakeStandalone = () => {
  const real = window.matchMedia ? window.matchMedia.bind(window) : null;
  window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q)
    ? { matches: true, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } }
    : real(q));
  try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch {}
};
// A phone whose own dates are long: English UI, dates written as a Norwegian
// phone writes them (fmtLocaleEnglish leaves the locale to the device).
const norwegianDates = () => {
  const orig = Date.prototype.toLocaleDateString;
  // eslint-disable-next-line no-extend-native
  Date.prototype.toLocaleDateString = function (loc, opt) { return orig.call(this, loc === undefined ? 'nb-NO' : loc, opt); };
};
const usDates = () => {
  const orig = Date.prototype.toLocaleDateString;
  // eslint-disable-next-line no-extend-native
  Date.prototype.toLocaleDateString = function (loc, opt) { return orig.call(this, loc === undefined ? 'en-US' : loc, opt); };
};

// A signed-in player in the installed app: the bell joins the gear. The
// session is made up (as in lib/batch-4/sign-in.mjs) and never leaves the page.
const AUTH = 'https://blcisypmngimqkwxrrdm.supabase.co/auth/v1/';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const FAKE_USER = { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'test.player@example.com', identities: [{ id: 'g', provider: 'google' }], user_metadata: { username: 'TestPlayer' }, created_at: '2026-11-01T12:00:00Z' };
function b64url(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
function fakeSession() {
  const now = Math.floor(Date.now() / 1000);
  const jwt = `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: FAKE_USER.id, aud: 'authenticated', role: 'authenticated', email: FAKE_USER.email, exp: now + 86400 * 30, iat: now, session_id: 'test' })}.test-signature`;
  return { access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: now + 86400 * 30, refresh_token: 'test-refresh', user: FAKE_USER };
}
async function signIn(page) {
  await page.route((u) => u.href.startsWith(AUTH + 'user'), (route) => (route.request().method() === 'OPTIONS'
    ? route.fulfill({ status: 204, headers: CORS })
    : route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(FAKE_USER) })));
  await page.addInitScript((session) => {
    try { if (!sessionStorage.getItem('__sess')) { localStorage.removeItem('ballIQ_guestMode'); localStorage.setItem('sb-blcisypmngimqkwxrrdm-auth-token', JSON.stringify(session)); sessionStorage.setItem('__sess', '1'); } } catch {}
  }, fakeSession());
}

const base = { screen: 'history', daysBack: DB, selectors: SEL, settle: 700 };
const open = (p, c) => openHistory(p, c.origin);

export const states = [
  // A new player: no saved days. Today's row and one quiet line.
  { ...base, state: 'new-player', run: open },
  // The usual case: two weeks, mixed results, a folded run of days off, today half done.
  { ...base, state: 'regular', seeds: REGULAR(), run: open },
  { ...base, state: 'regular-foot', seeds: REGULAR(), run: async (p, c) => { await open(p, c); await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); } },
  // Every one of today's games finished.
  { ...base, state: 'today-all-done', seeds: ALL_TODAY(), run: open },
  // A three-digit streak and three shields (the shield card under the list).
  { ...base, state: 'long-streak-shields', seeds: LONG(), run: open },
  { ...base, state: 'long-streak-foot', seeds: LONG(), run: async (p, c) => { await open(p, c); await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); } },
  // Yesterday unplayed: the bare play arrows on its row.
  { ...base, state: 'missed-yesterday', seeds: MISSED_YDAY(), run: open },
  // A streak that broke a week ago.
  { ...base, state: 'streak-broken', seeds: BROKEN(), run: open },
  // The repair card at the top, with a pill per yesterday's open game (approximate trigger, see REPAIR).
  // biq_rate_shown: the finish event would otherwise schedule the web rating ask over the card.
  { ...base, state: 'streak-repair', seeds: { ...REPAIR(), biq_rate_shown: '1' }, run: async (p, c) => {
    await open(p, c);
    await p.evaluate(() => window.dispatchEvent(new CustomEvent('biq:daily-completed', { detail: { game: 'trail', won: true } })));
    await p.waitForTimeout(1500);
    // The tick may toast; let it go before the picture.
    await p.waitForTimeout(2500);
  } },
  // Where yesterday's arrow leads: the archive Footle of that day, opened and left unplayed.
  { ...base, state: 'archive-footle-open', seeds: MISSED_YDAY(), selectors: { header: '.gh, .fw-head, header' }, run: async (p, c) => {
    await open(p, c);
    const btn = p.locator('.hs .hs-play.is-bare').first();
    await btn.waitFor({ state: 'visible', timeout: 5000 });
    await btn.click();
    await p.waitForTimeout(1500);
  } },
  // The installed app: the gear tile on the title's row.
  { ...base, state: 'app-gear', seeds: REGULAR(), run: async (p, c) => { await p.addInitScript(fakeStandalone); await open(p, c); } },
  // Signed in, in the installed app: the bell before the gear.
  { ...base, state: 'app-signed-in', seeds: REGULAR(), run: async (p, c) => { await signIn(p); await p.addInitScript(fakeStandalone); await open(p, c); } },
  // Spanish.
  { ...base, state: 'regular-es', lang: 'es', seeds: REGULAR(), run: open },
  // Long dates (a Norwegian phone's own format) and US order.
  { ...base, state: 'long-dates', seeds: REGULAR(), run: async (p, c) => { await p.addInitScript(norwegianDates); await open(p, c); } },
  { ...base, state: 'us-dates', seeds: REGULAR(), run: async (p, c) => { await p.addInitScript(usDates); await open(p, c); } },
  // Large text (harness zoom stand-in).
  { ...base, state: 'regular-large-text', textScale: 1.3, seeds: REGULAR(), run: open },
  // The tab's chunk on its way: the Suspense fallback.
  { ...base, state: 'loading', settle: 200, selectors: {}, run: async (p, c) => {
    await p.route(/\/assets\/DailyScreen-[^/]+\.js$/, async (route) => { await new Promise((r) => setTimeout(r, 20000)); try { await route.continue(); } catch {} });
    await p.goto(`${c.origin}/play?tab=daily`, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(3000);
  } },
];
