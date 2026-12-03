// Batch 7: mates' leagues. States for capture-batch-7.mjs (see batch-7-leagues.md).
//
// Every league here is made up: the names, the code and the points are test
// data served by routing the league RPCs (get_my_leagues, get_league_table,
// join_league, create_league). No daily puzzle is opened. The page's clock is
// moved back 5 days, as everywhere in this groundwork, and the league's "today"
// and week are worked out from that same page day (osloDay), never written in.
// The Sunday states fake `meta.today` to the week's last day instead of moving
// the clock, so the weekday the run falls on does not matter.
//
// The league page is opened the way a player opens it: Home's league card,
// tapped. A join or a create sheet is opened by its link (?league=, ?leaguenew=).
import { openApp, SKIP } from '../harness.mjs';
import { osloDay } from '../batch-2/footle.mjs';

const D = 5;
const ME = '00000000-0000-4000-8000-000000000001';
const AUTH = 'https://blcisypmngimqkwxrrdm.supabase.co/auth/v1/';
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
};

// ── Session (the batch-5 recipe; `anon` is a guest account) ─────────────────
const FAKE_USER = (anon) => (anon
  ? { id: ME, aud: 'authenticated', role: 'authenticated', is_anonymous: true, identities: [], user_metadata: {}, created_at: '2026-10-01T12:00:00Z' }
  : { id: ME, aud: 'authenticated', role: 'authenticated', email: 'test.player@example.com', identities: [{ id: 'g', provider: 'google' }], user_metadata: { username: 'Alex' }, created_at: '2026-10-01T12:00:00Z' });
const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function fakeJwt(anon) {
  const now = Math.floor(Date.now() / 1000);
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: ME, aud: 'authenticated', role: 'authenticated', is_anonymous: !!anon, exp: now + 86400 * 30, iat: now, session_id: 'test' })}.test-signature`;
}
const fakeSession = (anon) => ({
  access_token: fakeJwt(anon), token_type: 'bearer', expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 86400 * 30, refresh_token: 'test-refresh', user: FAKE_USER(anon),
});
async function signIn(page, { anon = false } = {}) {
  await page.route((u) => u.href.startsWith(AUTH), async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const url = route.request().url();
    const body = /\/user/.test(url) ? FAKE_USER(anon) : /\/token/.test(url) ? fakeSession(anon) : {};
    return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });
  });
  await page.addInitScript((session) => {
    try {
      if (!sessionStorage.getItem('__sess')) {
        localStorage.setItem('sb-blcisypmngimqkwxrrdm-auth-token', JSON.stringify(session));
        localStorage.removeItem('ballIQ_guestMode');
        sessionStorage.setItem('__sess', '1');
      }
    } catch {}
  }, fakeSession(anon));
}
const isObj = (req) => /vnd\.pgrst\.object/.test(req.headers().accept || '');
const one = (obj) => (req) => (isObj(req) ? obj : [obj]);
const myProfile = () => ({ id: ME, username: 'Alex', avatar: '', avatar_url: null, onboarded_at: '2026-10-01T00:00:00Z', xp: 2400, created_at: '2026-10-01T00:00:00Z' });
const body = (req) => { try { return req.postDataJSON() || {}; } catch { return {}; } };

// ── The league's week, from the page's own day ──────────────────────────────
const DAY = osloDay(D).dayNo;                       // the page's today (days since 1970)
const WS = DAY - ((((DAY + 3) % 7) + 7) % 7);       // its Monday (lib/leagueResults.js leagueWeekStart)
const LG = 'lg-1';
const CODE = 'K7QM2XPA';                             // a valid code shape (lib/leagues.js LEAGUE_CODE_RE)
const NAME = 'The Thursday Five-a-Side Lot FC';      // 31 of the 32 characters a name may have

// Made-up players. Long names on purpose: the table must shorten, not spill.
const PEOPLE = [
  ['Kristoffer Haugland-Johansen', 97], ['Alex', 84, true], ['Maximiliano Fernández-Ortega', 84], ['Sam', 61],
  ['Ingrid Bjørnstad', 47], ['Tobias Waldemarsen', 22], ['Priya Ramaswamy-Clarke', 9], ['Jo', 0],
];
// Ranks as the server gives them (rank() over points): ties share a place.
function rank(list) {
  return list.map((r, i) => {
    const first = list.findIndex((x) => x.points === r.points);
    const tied = list.filter((x) => x.points === r.points).length > 1;
    return { ...r, rank: first + 1, tied, _i: i };
  }).map(({ _i, ...r }) => r);
}
const perDay = (pts, upto) => Array.from({ length: 7 }, (_, i) => (i <= upto ? Math.round(pts / (upto + 1)) : null));
function rowsFor(people, { todayAt, labels = {} } = {}) {
  return rank(people.map(([name, points, me]) => ({
    name, points, is_me: !!me, per_day: perDay(points, todayAt), tens: Math.floor(points / 30), days: Math.min(todayAt + 1, points ? 3 : 0),
    labels: labels[name] || [],
  })));
}
const meta = (extra = {}) => ({
  id: LG, name: NAME, code: CODE, tz: 'Europe/Oslo', week_start: WS, today: DAY, is_final: false,
  my_joined_day: WS - 30, my_name: 'Alex', members: PEOPLE.length, ...extra,
});

// This week, mid-week: the page's own day.
const TODAY_AT = DAY - WS;
const WEEK = { meta: meta(), rows: rowsFor(PEOPLE, { todayAt: TODAY_AT }), last_week: { winners: ['Ingrid Bjørnstad'], points: 131 } };
// A Monday nobody has scored on yet.
const ZERO = { meta: meta({ today: WS }), rows: rowsFor(PEOPLE.map(([n, , me]) => [n, 0, me]), { todayAt: 0 }), last_week: null };
// A league of one: the maker alone, a few points in.
const SOLO = { meta: meta({ members: 1 }), rows: rowsFor([['Alex', 23, true]], { todayAt: TODAY_AT }), last_week: null };
// Last week's final, won by this player, seen at the start of the next week.
const LAST_FINAL = {
  meta: meta({ week_start: WS - 7, today: DAY, is_final: true }),
  rows: rowsFor([['Alex', 139, true], ['Kristoffer Haugland-Johansen', 131], ['Maximiliano Fernández-Ortega', 118], ['Sam', 97], ['Ingrid Bjørnstad', 64], ['Jo', 0]],
    { todayAt: 6, labels: { Alex: ['crown'], Jo: ['spoon', 'ghost'] } }),
  last_week: null,
};
// This week ended early on Sunday: every game is in, the final is out, the next week not begun.
const EARLY_FINAL = {
  meta: meta({ today: WS + 6, is_final: true }),
  rows: rowsFor(PEOPLE.map(([n, p, me]) => [n, p + 30, me]), { todayAt: 6, labels: { 'Kristoffer Haugland-Johansen': ['crown'], Jo: ['spoon'] } }),
  last_week: null,
};

// get_league_table: `now` for this week; `past` only for p_week_start = last week.
const table = (now, past = null) => (req) => {
  const ws = body(req).p_week_start;
  if (ws == null) return now;
  return past && ws === past.meta.week_start ? past : { ...now, meta: { ...now.meta } };
};
// get_my_leagues (Home's card): one row per league.
const homeRow = (t, extra = {}) => ({
  id: LG, name: t.meta.name, code: CODE, members: t.rows.length, is_final: !!t.meta.is_final, week_start: t.meta.week_start, today: t.meta.today,
  my_days: Array.from({ length: 7 }, (_, i) => (i <= TODAY_AT ? 1 : null)),
  my_rank: t.rows.find((r) => r.is_me)?.rank, my_tied: !!t.rows.find((r) => r.is_me)?.tied, my_points: t.rows.find((r) => r.is_me)?.points,
  leader_points: t.rows[0]?.points, leader_name: t.rows[0]?.is_me ? null : t.rows[0]?.name, gap: (t.rows[0]?.points || 0) - (t.rows.find((r) => r.is_me)?.points || 0),
  ...extra,
});
const data = (t, past = null, extra = {}) => ({
  profiles: one(myProfile()), friendships: [],
  'rpc/get_my_leagues': [homeRow(t)], 'rpc/get_league_table': table(t, past),
  ...extra,
});
const memberSeeds = { ballIQ_guestMode: null, biq_league_member: '1' };

// ── Getting there ───────────────────────────────────────────────────────────
async function home(page, origin, opts) {
  await signIn(page, opts);
  await page.goto(`${origin}/play?tab=home`, { waitUntil: 'domcontentloaded' });
  await page.locator('.lg-home, .lg-solo').first().waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(400);
}
async function openTable(page, origin, opts) {
  await home(page, origin, opts);
  await page.locator('.lg-home, .lg-solo-open').first().click();
  await page.locator('.lg-pg, .lg-miss').first().waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(700);
}
const scrollEnd = (page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

const S = {
  header: '.gh', title: '.lg-h1', week: '.lg-week', pitch: '.lg-pitch', head: '.lg-hd', small: '.lg-small',
  go: '.lg-go', quiet: '.lg-qt', tile: '.gh-tile', table: '.lg-tb', label: '.lg-lab', rows: '.lg-r', names: '.lg-nm', place: '.lg-pl', you: '.lg-yo',
  caps: '.lg-cap', pills: '.lg-pl2', leave: '.lg-lv', confirm: '.lg-confirm', pill: '.lg-pill', save: '.lg-save',
  sheet: '.lg-rs-h, .lg-sheet', sheetTitle: '.lg-rs-t, .lg-sheet-title', sheetClose: '.lg-rs-x', sheetBody: '.lg-rs-b', more: '.lg-rs-more',
  scoring: '.lg-st', scoreRow: '.lg-sr', fig: '.lg-fig', solo: '.lg-rc', intro: '.lg-intro',
  input: '.lg-input', err: '.lg-err', solid: '.lg-solid', link: '.lg-link', facts: '.lg-facts li', missing: '.lg-miss', skeleton: '.lg-sk',
  homeCard: '.lg-home, .lg-solo', homeLine: '.lg-home-line', soloInvite: '.lg-solo-invite', wait: '.lg-home-wait',
};
const base = { screen: 'leagues', daysBack: D, selectors: S, seeds: memberSeeds };

export const states = [
  // ── The page, this week ──
  { ...base, state: 'table-mid-week', supabase: data(WEEK), run: (p, c) => openTable(p, c.origin) },
  { ...base, state: 'table-foot', supabase: data(WEEK), run: async (p, c) => { await openTable(p, c.origin); await scrollEnd(p); } },
  { ...base, state: 'rules-sheet', supabase: data(WEEK), run: async (p, c) => {
    await openTable(p, c.origin);
    await p.locator('.lg-pl2', { hasText: /How points work/i }).click();
    await p.locator('.lg-rs-b').waitFor({ state: 'visible', timeout: 5000 });
    await p.waitForTimeout(700);
  } },
  { ...base, state: 'rules-sheet-end', supabase: data(WEEK), run: async (p, c) => {
    await openTable(p, c.origin);
    await p.locator('.lg-pl2', { hasText: /How points work/i }).click();
    await p.locator('.lg-rs-b').waitFor({ state: 'visible', timeout: 5000 });
    await p.waitForTimeout(500);
    await p.locator('.lg-rs-b').evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await p.waitForTimeout(400);
  } },
  { ...base, state: 'leave-confirm', supabase: data(WEEK), run: async (p, c) => {
    await openTable(p, c.origin);
    await p.locator('.lg-lv').click();
    await p.locator('.lg-confirm').waitFor({ state: 'visible', timeout: 5000 });
    await p.locator('.lg-confirm').scrollIntoViewIfNeeded();
    await p.waitForTimeout(300);
  } },
  { ...base, state: 'week-zero', supabase: data(ZERO), run: (p, c) => openTable(p, c.origin) },
  // ── A league of one ──
  { ...base, state: 'solo', supabase: data(SOLO), run: (p, c) => openTable(p, c.origin) },
  { ...base, state: 'solo-scoring', supabase: data(SOLO), run: async (p, c) => {
    await openTable(p, c.origin);
    await p.locator('.lg-rc').scrollIntoViewIfNeeded();
    await p.waitForTimeout(300);
  } },
  // ── Finals ──
  { ...base, state: 'final-last-week-won', supabase: data(WEEK, LAST_FINAL), run: async (p, c) => {
    await openTable(p, c.origin);
    if (!(await p.locator('.lg-week', { hasText: /final/i }).count())) SKIP('last week\'s final did not open first');
  } },
  { ...base, state: 'final-early-sunday', supabase: data(EARLY_FINAL), run: async (p, c) => { await openTable(p, c.origin); } },
  { ...base, state: 'final-early-sunday-foot', supabase: data(EARLY_FINAL), run: async (p, c) => { await openTable(p, c.origin); await scrollEnd(p); } },
  // ── Waiting and failing ──
  { ...base, state: 'loading', settle: 300, supabase: data(WEEK), run: async (p, c) => {
    await p.route('**/rest/v1/rpc/get_league_table*', async (route) => {
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
      await new Promise((r) => setTimeout(r, 9000));
      try { await route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(WEEK) }); } catch {}
    });
    await home(p, c.origin);
    await p.locator('.lg-home').first().click();
    await p.locator('.lg-sk, .lg-tb-sk').first().waitFor({ state: 'visible', timeout: 8000 });
    await p.waitForTimeout(400);
  } },
  { ...base, state: 'missing', supabase: data(WEEK), run: async (p, c) => {
    await p.route('**/rest/v1/rpc/get_league_table*', (route) => (route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers: CORS })
      : route.fulfill({ status: 500, contentType: 'application/json', headers: CORS, body: JSON.stringify({ message: 'test harness: failed' }) })));
    await openTable(p, c.origin);
    await p.locator('.lg-miss').waitFor({ state: 'visible', timeout: 10000 });
  } },
  // ── A guest account: the save row ──
  { ...base, state: 'guest-save-row', supabase: data(WEEK), run: async (p, c) => { await openTable(p, c.origin, { anon: true }); await scrollEnd(p); } },
  // ── Spanish and large text ──
  { ...base, state: 'table-es', lang: 'es', supabase: data(WEEK), run: (p, c) => openTable(p, c.origin) },
  { ...base, state: 'rules-sheet-es', lang: 'es', supabase: data(WEEK), run: async (p, c) => {
    await openTable(p, c.origin);
    await p.locator('.lg-pills .lg-pl2').last().click();
    await p.locator('.lg-rs-b').waitFor({ state: 'visible', timeout: 5000 });
    await p.waitForTimeout(700);
  } },
  { ...base, state: 'table-large-text', textScale: 1.3, supabase: data(WEEK), run: (p, c) => openTable(p, c.origin) },
  { ...base, state: 'solo-large-text', textScale: 1.3, supabase: data(SOLO), run: (p, c) => openTable(p, c.origin) },
  // ── Home's card ──
  { ...base, state: 'home-solo-card', supabase: data(SOLO), run: async (p, c) => {
    await home(p, c.origin);
    await p.locator('.lg-solo').first().scrollIntoViewIfNeeded();
    await p.waitForTimeout(300);
  } },
  // A member's league row on Home (round 6, 3 Dec 2026): the long name beside the week's dots.
  { ...base, state: 'home-league-row', supabase: data(WEEK), run: async (p, c) => {
    await home(p, c.origin);
    await p.locator('.lg-home').first().scrollIntoViewIfNeeded();
    await p.waitForTimeout(300);
  } },
  { ...base, state: 'home-wait', settle: 200,
    seeds: { ...memberSeeds, biq_league_home: JSON.stringify([homeRow(WEEK)]) }, supabase: data(WEEK), run: async (p, c) => {
      // The card's own chunk held back: Home keeps its place with the empty box.
      await p.route(/\/assets\/LeagueHomeCard-[^/]*\.js/, async (route) => { await new Promise((r) => setTimeout(r, 9000)); try { await route.continue(); } catch {} });
      await signIn(p);
      await p.goto(`${c.origin}/play?tab=home`, { waitUntil: 'domcontentloaded' });
      await p.locator('.lg-home-wait').first().waitFor({ state: 'visible', timeout: 8000 });
      await p.locator('.lg-home-wait').first().scrollIntoViewIfNeeded();
    } },
  // ── Join ──
  { ...base, state: 'join-sheet', seeds: { ballIQ_guestMode: null }, supabase: data(WEEK), run: async (p, c) => {
    await signIn(p);
    await openApp(p, c.origin, `?league=${CODE}.The-Lads.Kristoffer`);
    await p.locator('.lg-join-name').waitFor({ state: 'visible', timeout: 15000 });
    await p.waitForTimeout(500);
  } },
  { ...base, state: 'join-error-full', seeds: { ballIQ_guestMode: null }, supabase: data(WEEK, null, { 'rpc/join_league': { error: 'full' } }), run: async (p, c) => {
    await signIn(p);
    await openApp(p, c.origin, `?league=${CODE}.The-Lads.Kristoffer`);
    await p.locator('.lg-join-name').waitFor({ state: 'visible', timeout: 15000 });
    await p.locator('.lg-solid').click();
    await p.locator('.lg-err').waitFor({ state: 'visible', timeout: 8000 });
    await p.evaluate(() => document.activeElement?.blur?.());
    await p.waitForTimeout(300);
  } },
  { ...base, state: 'join-bad-link', seeds: { ballIQ_guestMode: null }, supabase: data(WEEK), run: async (p, c) => {
    await signIn(p);
    await openApp(p, c.origin, '?league=NOPE');
    await p.locator('.lg-sheet-title').waitFor({ state: 'visible', timeout: 15000 });
    await p.waitForTimeout(400);
  } },
  { ...base, state: 'join-sheet-es', lang: 'es', seeds: { ballIQ_guestMode: null }, supabase: data(WEEK), run: async (p, c) => {
    await signIn(p);
    await openApp(p, c.origin, `?league=${CODE}.The-Lads.Kristoffer`);
    await p.locator('.lg-join-name').waitFor({ state: 'visible', timeout: 15000 });
    await p.waitForTimeout(500);
  } },
  // ── Create ──
  { ...base, state: 'create-sheet', seeds: { ballIQ_guestMode: null }, supabase: data(WEEK), run: async (p, c) => {
    await signIn(p);
    await openApp(p, c.origin, '?leaguenew=manual');
    await p.locator('.lg-sheet-title').waitFor({ state: 'visible', timeout: 15000 });
    await p.waitForTimeout(500);
  } },
  { ...base, state: 'create-error', seeds: { ballIQ_guestMode: null }, supabase: data(WEEK, null, { 'rpc/create_league': { error: 'rate_limited' } }), run: async (p, c) => {
    await signIn(p);
    await openApp(p, c.origin, '?leaguenew=manual');
    await p.locator('.lg-sheet-title').waitFor({ state: 'visible', timeout: 15000 });
    await p.locator('.lg-solid').click();
    await p.locator('.lg-err').waitFor({ state: 'visible', timeout: 8000 });
    await p.waitForTimeout(300);
  } },
  { ...base, state: 'create-made', seeds: { ballIQ_guestMode: null },
    supabase: data(SOLO, null, { 'rpc/create_league': { id: LG, code: CODE, name: NAME } }), run: async (p, c) => {
      await signIn(p);
      await openApp(p, c.origin, '?leaguenew=manual');
      await p.locator('.lg-input').fill(NAME);
      await p.locator('.lg-solid').click();
      await p.locator('.lg-linkbox').waitFor({ state: 'visible', timeout: 8000 });
      await p.evaluate(() => document.activeElement?.blur?.());
      await p.waitForTimeout(400);
    } },
];
