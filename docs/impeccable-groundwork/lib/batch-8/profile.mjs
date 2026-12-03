// Batch 8: the Profile tab on a phone, a refresh of batch 5 on main
// (src/screens/ProfileScreen.jsx, signedProfile.css, guestProfile.css).
// See batch-8-profile.md for what each state is and why. The wide window
// (1024 and up) is in profile-wide.mjs, which borrows the helpers exported here.
//
// Two kinds of player:
//   - Not signed in (the harness default: ballIQ_guestMode=true). The card in
//     gold "not yet unlocked", counting ten answers down; then the real card.
//   - Signed in. A real session cannot be made offline, so a made-up one is
//     stored under Supabase's own key before the app boots (never sent to a
//     real server: every request is answered here or by the harness). The
//     profile, the game state and the mates come from the `supabase` map.
//
// No daily puzzle is opened. The clock is moved back 5 days, as everywhere in
// this groundwork, so nothing renders today.

const AUTH = 'https://blcisypmngimqkwxrrdm.supabase.co/auth/v1/';
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
};
const D = 5;
const ME = '00000000-0000-4000-8000-000000000001';

// ── Test data ──────────────────────────────────────────────────────────────
// catStats in the card's own shape: { s: weighted credit, n: answers } per
// face (src/lib/ballIqCard.js). Six faces rated, one weak, so "Needs work"
// has something to name.
export function catStats(scale = 1) {
  const f = (acc, n) => ({ s: Math.round(acc * n * 1.1 * 10) / 10, n, c: Math.round(acc * n), a: n });
  return {
    PL: f(0.74 * scale, 46), UCL: f(0.68 * scale, 31), WorldCup: f(0.61 * scale, 22),
    Clubs: f(0.7 * scale, 38), Legends: f(0.66 * scale, 18), Records: f(0.42 * scale, 14),
  };
}
export const RATED_STATS = { gamesPlayed: 23, bestScore: 9, bestStreak: 11, totalAnswered: 169, totalCorrect: 112, bestSurvival: 12, catStats: catStats() };
export const NEW_STATS = { gamesPlayed: 0, bestScore: 0, bestStreak: 0, totalAnswered: 0, totalCorrect: 0 };
export const PARTWAY_STATS = { gamesPlayed: 1, bestScore: 4, bestStreak: 3, totalAnswered: 6, totalCorrect: 4, catStats: { PL: { s: 3.3, n: 4, c: 3, a: 4 }, UCL: { s: 1.1, n: 2, c: 1, a: 2 } } };

export function mate(i, name, scale, extra = {}) {
  const st = { totalAnswered: 120, gamesPlayed: 17, bestScore: 9, bestStreak: 8, catStats: catStats(scale) };
  return { id: `00000000-0000-4000-8000-00000000010${i}`, username: name, avatar: null, photo: null, avatar_id: null, avatar_url: null,
    total_score: 900 - i * 80, games_played: 17, xp: 1900 - i * 150, correct_answers: Math.round(120 * 0.66 * scale), stats: st, ...extra };
}
export const MATES = [
  mate(1, 'Ingrid S', 1.08),
  mate(2, 'Tom W', 0.93),
  mate(3, 'Sander', 1.0),
];
export const LONG_MATE = mate(4, 'Maximilian Oberhausen-W', 1.02);
export const NEW_MATE = { ...mate(5, 'Ola N', 1), stats: { totalAnswered: 3, catStats: {} }, correct_answers: 2 };
export const REQUESTER = mate(6, 'Jonas Bakke', 0.97);

export function friendship(m, status = 'accepted', incoming = false) {
  const meRow = { id: ME, username: 'TestPlayer', avatar: null, photo: null, total_score: 1200, correct_answers: 112, stats: RATED_STATS };
  return incoming
    ? { id: `f-${m.id}`, status, requester_id: m.id, addressee_id: ME, created_at: '2026-11-20T10:00:00Z', requester: m, addressee: meRow }
    : { id: `f-${m.id}`, status, requester_id: ME, addressee_id: m.id, created_at: '2026-11-20T10:00:00Z', requester: meRow, addressee: m };
}

export function profileRow({ username = 'TestPlayer', stats = RATED_STATS, xp = 2350 } = {}) {
  return {
    id: ME, username, avatar_id: null, avatar_url: null, total_score: 1200, games_played: stats.gamesPlayed || 0,
    correct_answers: stats.totalCorrect || 0, xp, stats, onboarded_at: '2026-10-01T00:00:00Z', is_anon: false,
  };
}

// PostgREST: maybeSingle()/single() ask for one object; everything else a list.
const isObj = (req) => /vnd\.pgrst\.object/.test(req.headers().accept || '');
const one = (req, row) => (isObj(req) ? row : (row ? [row] : []));

// The `supabase` map for a signed-in player. `opts`:
//   username, stats, xp     the player's own row
//   friendships             rows for the mates query (or 'fail' for a 500)
//   people                  every profile a search or a mate's page can find
//   delayProfileMs          hold the player's own row back (loading state)
export function signedData(opts = {}) {
  const own = profileRow(opts);
  const people = [own, ...(opts.people || [])];
  return {
    profiles: (req) => {
      const u = new URL(req.url());
      const id = (u.searchParams.get('id') || '').replace(/^eq\./, '');
      const like = u.searchParams.get('username');
      if (id) return one(req, people.find((p) => p.id === id) || null);
      if (like) {
        const q = like.replace(/^ilike\./, '').replace(/[%*]/g, '').toLowerCase();
        return people.filter((p) => p.id !== ME && p.username.toLowerCase().includes(q));
      }
      return one(req, own);
    },
    user_game_state: (req) => one(req, { user_id: ME, daily_scores: {}, daily_wrong_answers: {}, daily_all_answers: {}, wordle_state: {}, login_streak: 4 }),
    friendships: opts.friendships === 'fail' ? undefined : (opts.friendships || []),
    user_blocks: opts.blocks || [],
    'rpc/get_block_mask': [],
  };
}

// The session and the auth answers. Called inside run(), before the page loads.
function b64url(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
function fakeJwt() {
  const now = Math.floor(Date.now() / 1000);
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: ME, aud: 'authenticated', role: 'authenticated', email: 'test.player@example.com', exp: now + 86400 * 30, iat: now, session_id: 'test' })}.test-signature`;
}
const FAKE_USER = {
  id: ME, aud: 'authenticated', role: 'authenticated', email: 'test.player@example.com',
  identities: [{ id: 'g', provider: 'google' }], app_metadata: { provider: 'google', providers: ['google'] },
  user_metadata: { username: 'TestPlayer' }, created_at: '2026-10-01T12:00:00Z',
};
export async function signIn(page, opts = {}) {
  await page.route((u) => u.href.startsWith(AUTH), async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const path = new URL(route.request().url()).pathname;
    if (/\/user$/.test(path)) return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(FAKE_USER) });
    return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: '{}' });
  });
  // A mates load that fails: a 500 from PostgREST.
  if (opts.friendships === 'fail') {
    await page.route((u) => /\/rest\/v1\/friendships/.test(u.href), (route) => route.fulfill({ status: 500, contentType: 'application/json', headers: CORS, body: JSON.stringify({ message: 'test: mates load failed', code: 'XX000' }) }));
  }
  // The player's own row held back: the card's loading look.
  if (opts.delayProfileMs) {
    await page.route((u) => /\/rest\/v1\/profiles\?.*id=eq\.0+-0+-4000-8000-0+1\b/.test(u.href), async (route) => {
      await new Promise((r) => setTimeout(r, opts.delayProfileMs));
      try { await route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(profileRow(opts)) }); } catch { /* page closed */ }
    });
  }
  const now = Math.floor(Date.now() / 1000);
  await page.addInitScript((session) => {
    try { if (!sessionStorage.getItem('__sess')) { localStorage.setItem('sb-blcisypmngimqkwxrrdm-auth-token', JSON.stringify(session)); sessionStorage.setItem('__sess', '1'); } } catch { /* storage off */ }
  }, { access_token: fakeJwt(), token_type: 'bearer', expires_in: 3600, expires_at: now + 86400 * 30, refresh_token: 'test-refresh', user: FAKE_USER });
}

// ── Seeds ──────────────────────────────────────────────────────────────────
export const stats = (s) => ({ biq_stats: JSON.stringify(s) });
export const SIGNED = { ballIQ_guestMode: null, biq_sample_card_dismissed: '1', biq_card_recal_2026_09_10: '1' };
// The day streak in the app's own record shape { streak, lastDay, best }
// (src/lib/streak.js:43). Batch 5 seeded a bare '4', which the app reads as no
// streak, so its pictures drew a dash. lastDay is the moved clock's day number
// (a day ahead or behind still counts as live, streak.js:50).
const STREAK = JSON.stringify({ streak: 4, lastDay: Math.floor(Date.now() / 86400000) - D, best: 9 });
export const RATED_SEEDS = { ...stats(RATED_STATS), biq_xp: '2350', biq_login_streak: STREAK };

const SEL = {
  card: '.bqc, .gp-card',
  face: '.sp-face, .gp-face',
  share: '.sp-share',
  mates: '.sp-mates',
  mateRows: '.sp-mate',
  invite: '.sp-invite',
  sections: '.home-section-title',
  kitRows: '.gp-list .todays-seven-secondary',
  cta: '.gp-cta',
  alt: '.gp-alt',
  tabbar: '.tab-bar, .fd-appbar',
};

export async function openProfile(page, origin) {
  await page.goto(`${origin}/play?tab=profile`, { waitUntil: 'domcontentloaded' });
  await page.locator('.profile-screen').waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(1200);
}
async function openSigned(page, origin, opts) {
  await signIn(page, opts);
  await openProfile(page, origin);
  await page.locator('.sp').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(800);
}
async function openSub(page, which) {
  if (which === 'ladder') await page.locator('.sp .gp-list .todays-seven-secondary').first().click();
  if (which === 'badges') await page.locator('.sp .gp-list.sp-gap .todays-seven-secondary').last().click();
  if (which === 'mates') await page.locator('.sp-seat-open').click();
  await page.locator('.sp-sub').waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForTimeout(500);
}

const base = { screen: 'profile', daysBack: D, settle: 700, selectors: SEL };
const signedBase = (opts, seeds = RATED_SEEDS) => ({ ...base, seeds: { ...SIGNED, ...seeds }, supabase: signedData(opts) });

export const states = [
  // ── Not signed in ────────────────────────────────────────────────────────
  { ...base, state: 'guest-new', seeds: stats(NEW_STATS), run: (p, c) => openProfile(p, c.origin) },
  { ...base, state: 'guest-partway', seeds: stats(PARTWAY_STATS), run: (p, c) => openProfile(p, c.origin) },
  { ...base, state: 'guest-rated', seeds: RATED_SEEDS, run: (p, c) => openProfile(p, c.origin) },
  { ...base, state: 'guest-rated-foot', seeds: RATED_SEEDS, run: async (p, c) => { await openProfile(p, c.origin); await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); } },
  { ...base, state: 'guest-new-es', lang: 'es', seeds: stats(NEW_STATS), run: (p, c) => openProfile(p, c.origin) },
  { ...base, state: 'guest-new-large-text', textScale: 1.3, seeds: stats(NEW_STATS), run: (p, c) => openProfile(p, c.origin) },

  // ── Signed in, the first page ────────────────────────────────────────────
  { ...signedBase({ friendships: [...MATES.map((m) => friendship(m)), friendship(REQUESTER, 'pending', true)] }), state: 'signed-rated',
    run: (p, c) => openSigned(p, c.origin, {}) },
  { ...signedBase({ friendships: [...MATES.map((m) => friendship(m)), friendship(REQUESTER, 'pending', true)] }), state: 'signed-rated-foot',
    run: async (p, c) => { await openSigned(p, c.origin, {}); await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); } },
  { ...signedBase({ friendships: [] }), state: 'signed-no-mates', run: (p, c) => openSigned(p, c.origin, {}) },
  { ...signedBase({ stats: NEW_STATS, xp: 0, friendships: [] }, { ...stats(NEW_STATS) }), state: 'signed-new',
    run: (p, c) => openSigned(p, c.origin, {}) },
  // The example card, a pop-up over the first visit of an account with no games.
  { ...signedBase({ stats: NEW_STATS, xp: 0, friendships: [] }, { ...stats(NEW_STATS), biq_sample_card_dismissed: null }), state: 'signed-example-card',
    run: async (p, c) => { await openSigned(p, c.origin, {}); await p.locator('.modal-overlay[role="dialog"]').waitFor({ state: 'visible', timeout: 5000 }); } },
  { ...signedBase({ username: 'Kristoffer Haugland-Joh', friendships: [friendship(LONG_MATE), friendship(NEW_MATE), ...MATES.map((m) => friendship(m))] }), state: 'signed-long-names',
    run: (p, c) => openSigned(p, c.origin, {}) },
  { ...signedBase({ friendships: 'fail' }), state: 'signed-mates-failed', run: (p, c) => openSigned(p, c.origin, { friendships: 'fail' }) },
  // Offline: the page loads, the mates load fails, then the phone goes
  // offline (the harness's `offline` flag, set after run and before the
  // picture). The app's online listener re-renders the seat's note.
  { ...signedBase({ friendships: 'fail' }), state: 'signed-offline', offline: true, settle: 1200,
    run: (p, c) => openSigned(p, c.origin, { friendships: 'fail' }) },
  // The player's own row held back 20 s. This does NOT draw the card's
  // "Loading" look: useAuth sets a stand-in profile at once (useAuth.jsx:531),
  // so authProfile is never empty. The picture shows what the player sees.
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)) }), state: 'signed-own-row-pending', settle: 100,
    run: async (p, c) => { await signIn(p, { delayProfileMs: 20000 }); await openProfile(p, c.origin); } },
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)) }), state: 'signed-rated-es', lang: 'es', run: (p, c) => openSigned(p, c.origin, {}) },
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)) }), state: 'signed-rated-large-text', textScale: 1.3, run: (p, c) => openSigned(p, c.origin, {}) },
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)) }), state: 'signed-name-edit',
    run: async (p, c) => { await openSigned(p, c.origin, {}); await p.locator('.sp .gp-name').first().click(); await p.waitForTimeout(400); } },

  // ── The screens behind the rows ──────────────────────────────────────────
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)) }), state: 'sub-ladder',
    run: async (p, c) => { await openSigned(p, c.origin, {}); await openSub(p, 'ladder'); } },
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)) }), state: 'sub-badges',
    run: async (p, c) => { await openSigned(p, c.origin, {}); await openSub(p, 'badges'); } },
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)) }), state: 'sub-badge-open',
    run: async (p, c) => { await openSigned(p, c.origin, {}); await openSub(p, 'badges'); await p.locator('.sp-badge:not(.is-earned)').first().click(); await p.waitForTimeout(500); } },
  { ...signedBase({ friendships: [...MATES.map((m) => friendship(m)), friendship(REQUESTER, 'pending', true)] }), state: 'sub-mates',
    run: async (p, c) => { await openSigned(p, c.origin, {}); await openSub(p, 'mates'); } },
  { ...signedBase({ friendships: [], people: [REQUESTER, LONG_MATE, mate(7, 'Jonas Lie', 0.9)] }), state: 'sub-mates-search',
    run: async (p, c) => { await openSigned(p, c.origin, {}); await openSub(p, 'mates'); await p.locator('.sp-sub input').first().fill('jon'); await p.waitForTimeout(1200); } },
  { ...signedBase({ friendships: [], people: [] }), state: 'sub-mates-no-results',
    run: async (p, c) => { await openSigned(p, c.origin, {}); await openSub(p, 'mates'); await p.locator('.sp-sub input').first().fill('zzq'); await p.waitForTimeout(1200); } },
  { ...signedBase({ friendships: 'fail' }), state: 'sub-mates-failed',
    run: async (p, c) => { await openSigned(p, c.origin, { friendships: 'fail' }); await openSub(p, 'mates'); } },

  // ── A mate's page ────────────────────────────────────────────────────────
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)), people: MATES }), state: 'friend-profile',
    run: async (p, c) => { await openSigned(p, c.origin, {}); await p.locator('button.sp-mate').first().click(); await p.waitForTimeout(1500); } },
  // The five-tile grid under a mate's card (new in batch 8: at 320 its third
  // tile was measured past the right edge).
  { ...signedBase({ friendships: MATES.map((m) => friendship(m)), people: MATES }), state: 'friend-profile-stats',
    run: async (p, c) => {
      await openSigned(p, c.origin, {}); await p.locator('button.sp-mate').first().click(); await p.waitForTimeout(1500);
      await p.locator('.stat-tile').first().evaluate((n) => window.scrollTo(0, n.getBoundingClientRect().top + window.scrollY - 120));
    } },
  { ...signedBase({ friendships: [friendship(LONG_MATE)], people: [LONG_MATE] }), state: 'friend-profile-long-name',
    run: async (p, c) => { await openSigned(p, c.origin, {}); await p.locator('button.sp-mate').first().click(); await p.waitForTimeout(1500); } },
];
