// Batch 5: the Multiplayer tab (src/screens/OnlineHubTab.jsx), the doors it
// opens (join by code, the online entry screen, the lobby in
// src/screens/OnlineMultiplayer.jsx) and the pass-and-play setup
// (src/screens/LocalPlay.jsx with passPlayParts.jsx).
//
// Nothing here reaches a real server. Supabase REST and RPC calls are answered
// through the harness's `supabase` map or a page.route of this module's own;
// realtime websockets are aborted by the harness, so the lobby never receives
// a live update and, two seconds after it opens, says "Reconnecting". Every
// lobby state is photographed before that, except `lobby-reconnecting`, which
// waits for it on purpose.
//
// Signed-in states use a made-up session (the recipe from lib/batch-4/
// sign-in.mjs): a JWT-shaped token with a test user id is written where
// supabase-js keeps its session, and /auth/v1/user answers that user. It is
// never sent anywhere real.
//
// No daily puzzle is opened here. The clock is still moved back 5 days, as
// everywhere in this groundwork.

const D = 5;
const ME = '00000000-0000-4000-8000-000000000001';
const AUTH = 'https://blcisypmngimqkwxrrdm.supabase.co/auth/v1/';
const REST = 'https://blcisypmngimqkwxrrdm.supabase.co/rest/v1/';
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
};
const CODE = 'K7M4QX';
const ROOM_ID = '11111111-2222-4333-8444-555555555555';

// ── Session ────────────────────────────────────────────────────────────────
const FAKE_USER = () => ({
  id: ME, aud: 'authenticated', role: 'authenticated', email: 'test.player@example.com',
  identities: [{ id: 'g', provider: 'google' }], user_metadata: { username: 'Alex' },
  created_at: '2026-10-01T12:00:00Z',
});
function b64url(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
function fakeJwt() {
  const now = Math.floor(Date.now() / 1000);
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: ME, aud: 'authenticated', role: 'authenticated', email: 'test.player@example.com', exp: now + 86400 * 30, iat: now, session_id: 'test' })}.test-signature`;
}
function fakeSession() {
  return {
    access_token: fakeJwt(), token_type: 'bearer', expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 86400 * 30, refresh_token: 'test-refresh', user: FAKE_USER(),
  };
}
async function signIn(page) {
  await page.route((u) => u.href.startsWith(AUTH), async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const url = route.request().url();
    const body = /\/user/.test(url) ? FAKE_USER() : /\/token/.test(url) ? fakeSession() : {};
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
  }, fakeSession());
}

// ── Test data ──────────────────────────────────────────────────────────────
const isObj = (req) => /vnd\.pgrst\.object/.test(req.headers().accept || '');
const one = (obj) => (req) => (isObj(req) ? obj : [obj]);
const myProfile = (username = 'Alex') => ({ id: ME, username, avatar: '', avatar_url: null, onboarded_at: '2026-10-01T00:00:00Z', xp: 2400, created_at: '2026-10-01T00:00:00Z' });

const NAMES = ['Kristoffer Haugland-Johansen', 'Sam', 'Maximiliano Fernández-Ortega', 'Jo', 'Ingrid Bjørnstad', 'Tobias Waldemarsen', 'Priya Ramaswamy-Clarke'];
const uid = (i) => `00000000-0000-4000-8000-0000000000${String(10 + i).padStart(2, '0')}`;

// The tab's record comes from local storage (biq_mp_history, newest first).
function history({ games = 7, winsFirst = 3, rival = NAMES[0] } = {}) {
  const out = [];
  for (let i = 0; i < games; i++) {
    const won = i < winsFirst || i % 3 === 0;
    const opp = i === 0 ? rival : NAMES[1 + (i % (NAMES.length - 1))];
    const mine = won ? 8 - (i % 3) : 4 + (i % 2);
    const theirs = won ? 5 - (i % 2) : 7 + (i % 2);
    out.push({ roomId: `room-${i}`, at: Date.now() - (i + 1) * 86400000, mode: 'race', won, myScore: mine, myMetric: mine,
      opponents: [{ id: uid(i), name: opp, avatar: '', score: theirs, m: theirs }] });
  }
  return JSON.stringify(out);
}

const friendsRows = (n) => Array.from({ length: n }, (_, i) => ({
  requester_id: ME, addressee_id: uid(i), status: 'accepted',
  requester: { id: ME, username: 'Alex', avatar: '' },
  addressee: { id: uid(i), username: NAMES[i], avatar: '' },
}));

const LEAGUE = [{ id: 'lg-1', name: 'The Thursday Five-a-Side Lot', code: 'LG4K2P', members: 6, is_final: false, week_start: 0, today: undefined,
  my_days: [1, 1, null, 1], my_rank: 2, my_tied: false, my_points: 84, leader_points: 97, leader_name: 'Kristoffer', gap: 13 }];

// A room row and its players, as game_rooms and room_players return them.
const room = (o = {}) => ({ id: ROOM_ID, code: CODE, host_id: ME, state: 'lobby', mode: 'race', capacity: 8, current_question: 0,
  questions: null, started_at: null, created_at: new Date(Date.now() - 60000).toISOString(), ...o });
const player = (i, o = {}) => ({ room_id: ROOM_ID, user_id: i === 0 ? ME : uid(i), name: i === 0 ? 'Alex' : NAMES[i - 1],
  avatar: '', score: 0, streak: 0, best_streak: 0, ready: false, eliminated_at_q: null, answered_question: -1,
  joined_at: new Date(Date.now() - 60000 + i * 1000).toISOString(), ...o });
const players = (n, f = () => ({})) => Array.from({ length: n }, (_, i) => player(i, f(i)));

// Made-up questions for a room in play. Not from the bank, not a daily.
const QUESTIONS = [
  { id: 'test-1', prompt: 'Which club has played its home games at a ground called Hillsborough?', options: ['Sheffield Wednesday', 'Leeds United', 'Hull City', 'Derby County'], correct: 0 },
  { id: 'test-2', prompt: 'How many players does each side have on the pitch at kick-off?', options: ['Nine', 'Ten', 'Eleven', 'Twelve'], correct: 2 },
];

// Answer the room tables. `roomRow` null means "no such room".
const roomTables = ({ roomRow = room(), playerRows = players(1), extra = {} } = {}) => ({
  game_rooms: (req) => (isObj(req) ? roomRow : (roomRow ? [roomRow] : [])),
  room_players: playerRows,
  profiles: (req) => (isObj(req) ? myProfile() : [myProfile()]),
  ...extra,
});

// ── Helpers ────────────────────────────────────────────────────────────────
async function openTab(page, origin) {
  await page.goto(`${origin}/play?tab=online`, { waitUntil: 'domcontentloaded' });
  await page.locator('.online-hub').waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(700);
}
async function typeCode(page, code = CODE) {
  const f = page.locator('.oh-field input');
  await f.scrollIntoViewIfNeeded();
  await f.click();
  await f.fill(code);
}
async function scrollBottom(page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(300);
}
// Enter the lobby the way a host does: "Create room" on the pitch card.
async function createRoom(page, origin) {
  await openTab(page, origin);
  await page.locator('.oh-go').click();
}
async function waitLobby(page) {
  await page.getByText(/Room code|Código de sala|Código/i).first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(250);
}
// Hold one REST table's answer back so a loading state can be photographed.
async function holdTable(page, table) {
  await page.route((u) => u.href.startsWith(REST + table), () => new Promise(() => {}));
}

const HUB = { title: '.oh-h1', pitch: '.oh-pitch', go: '.oh-go', field: '.oh-field', join: '.oh-join-btn', note: '.oh-join-note', lists: '.oh-list', rows: '.oh-list > *', sections: '.home-section-title' };
const LOBBY = { header: '.page-hdr', title: '.page-title', start: '.btn-3d', leave: '.btn' };
const PASS = { header: '.pp-top', seg: '.pp-seg', cards: '.pp-card', rows: '.pp-row', go: '.pp-go', labels: '.pp-label', sheet: '.pp-sheet' };

const signedSeeds = { ballIQ_guestMode: null };
const hubData = (extra = {}) => ({ profiles: one(myProfile()), friendships: [], 'rpc/get_my_leagues': [], ...extra });

export const states = [
  // ── The tab, as a guest ──────────────────────────────────────────────────
  { screen: 'mp-hub', state: 'guest', daysBack: D, selectors: HUB, run: async (p, c) => { await openTab(p, c.origin); } },
  { screen: 'mp-hub', state: 'guest-foot', daysBack: D, selectors: HUB, run: async (p, c) => { await openTab(p, c.origin); await scrollBottom(p); } },
  { screen: 'mp-hub', state: 'guest-code-typed', daysBack: D, selectors: HUB,
    run: async (p, c) => { await openTab(p, c.origin); await typeCode(p); } },
  { screen: 'mp-hub', state: 'guest-code-no-room', daysBack: D, selectors: HUB, supabase: { 'rpc/room_lookup': { found: false } },
    run: async (p, c) => { await openTab(p, c.origin); await typeCode(p); await p.locator('.oh-join-btn').click(); await p.locator('.oh-join-note.is-error').waitFor({ timeout: 8000 }); await p.locator('.oh-field input').blur(); } },
  { screen: 'mp-hub', state: 'guest-code-full', daysBack: D, selectors: HUB, supabase: { 'rpc/room_lookup': { found: true, state: 'lobby', players: 8, capacity: 8 } },
    run: async (p, c) => { await openTab(p, c.origin); await typeCode(p); await p.locator('.oh-join-btn').click(); await p.locator('.oh-join-note.is-error').waitFor({ timeout: 8000 }); await p.locator('.oh-field input').blur(); } },
  { screen: 'mp-hub', state: 'guest-join-gate', daysBack: D, supabase: { 'rpc/room_lookup': { found: true, state: 'lobby', players: 2, capacity: 8 } },
    run: async (p, c) => { await openTab(p, c.origin); await typeCode(p); await p.locator('.oh-join-btn').click(); await p.waitForTimeout(1200); } },
  { screen: 'mp-hub', state: 'guest-es', daysBack: D, lang: 'es', selectors: HUB, run: async (p, c) => { await openTab(p, c.origin); } },

  // ── The tab, signed in ───────────────────────────────────────────────────
  { screen: 'mp-hub', state: 'signed-empty', daysBack: D, seeds: signedSeeds, selectors: HUB, supabase: hubData(),
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); } },
  { screen: 'mp-hub', state: 'signed-empty-foot', daysBack: D, seeds: signedSeeds, selectors: HUB, supabase: hubData(),
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); await scrollBottom(p); } },
  { screen: 'mp-hub', state: 'signed-record', daysBack: D, seeds: { ...signedSeeds, biq_mp_history: history() }, selectors: HUB, supabase: hubData(),
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); } },
  { screen: 'mp-hub', state: 'signed-record-foot', daysBack: D, seeds: { ...signedSeeds, biq_mp_history: history() }, selectors: HUB, supabase: hubData(),
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); await scrollBottom(p); } },
  { screen: 'mp-hub', state: 'signed-long-names', daysBack: D, seeds: { ...signedSeeds, biq_mp_history: history({ rival: NAMES[6] }) }, selectors: HUB,
    supabase: hubData({ profiles: one(myProfile('Kristoffer Haugland-Johansen')) }),
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); } },
  { screen: 'mp-hub', state: 'signed-friends', daysBack: D, seeds: signedSeeds, selectors: HUB, supabase: hubData({ friendships: friendsRows(4) }),
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); await p.locator('.mp-friend-list').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); } },
  { screen: 'mp-hub', state: 'signed-league', daysBack: D, seeds: { ...signedSeeds, biq_league_member: '1', biq_mp_history: history() }, selectors: HUB,
    supabase: hubData({ 'rpc/get_my_leagues': LEAGUE }),
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); await scrollBottom(p); } },
  { screen: 'mp-hub', state: 'signed-join-error', daysBack: D, seeds: signedSeeds, selectors: HUB, supabase: hubData(),
    run: async (p, c) => {
      await signIn(p);
      await p.route((u) => u.href.startsWith(REST + 'rpc/join_room'), (r) => r.fulfill({ status: 404, contentType: 'application/json', headers: CORS, body: JSON.stringify({ code: 'P0002', message: 'Room not found', details: null, hint: null }) }));
      await openTab(p, c.origin); await typeCode(p); await p.locator('.oh-join-btn').click();
      await p.locator('.oh-join-note.is-error').waitFor({ timeout: 8000 }); await p.locator('.oh-field input').blur();
    } },
  { screen: 'mp-hub', state: 'signed-record-es', daysBack: D, lang: 'es', seeds: { ...signedSeeds, biq_mp_history: history() }, selectors: HUB, supabase: hubData(),
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); } },
  { screen: 'mp-hub', state: 'signed-record-large-text', daysBack: D, textScale: 1.3, seeds: { ...signedSeeds, biq_mp_history: history() }, selectors: HUB, supabase: hubData(),
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); } },

  // ── The lobby ────────────────────────────────────────────────────────────
  { screen: 'mp-lobby', state: 'creating', daysBack: D, seeds: signedSeeds, selectors: LOBBY, settle: 200, supabase: hubData(),
    run: async (p, c) => { await signIn(p); await holdTable(p, 'rpc/create_room'); await createRoom(p, c.origin); await p.waitForTimeout(700); } },
  { screen: 'mp-lobby', state: 'create-failed', daysBack: D, seeds: signedSeeds, selectors: LOBBY, supabase: hubData(),
    run: async (p, c) => {
      await signIn(p);
      await p.route((u) => u.href.startsWith(REST + 'rpc/create_room'), (r) => r.fulfill({ status: 400, contentType: 'application/json', headers: CORS, body: JSON.stringify({ code: '22023', message: 'test: could not create', details: null, hint: null }) }));
      await createRoom(p, c.origin); await p.waitForTimeout(1500);
    } },
  { screen: 'mp-lobby', state: 'host-alone', daysBack: D, seeds: signedSeeds, selectors: LOBBY, settle: 200,
    supabase: { ...hubData(), 'rpc/create_room': { code: CODE, room_id: ROOM_ID }, ...roomTables() },
    run: async (p, c) => { await signIn(p); await createRoom(p, c.origin); await waitLobby(p); } },
  { screen: 'mp-lobby', state: 'host-alone-foot', daysBack: D, seeds: signedSeeds, selectors: LOBBY, settle: 200,
    supabase: { ...hubData(), 'rpc/create_room': { code: CODE, room_id: ROOM_ID }, ...roomTables() },
    run: async (p, c) => { await signIn(p); await createRoom(p, c.origin); await waitLobby(p); await scrollBottom(p); } },
  { screen: 'mp-lobby', state: 'host-two', daysBack: D, seeds: signedSeeds, selectors: LOBBY, settle: 200,
    supabase: { ...hubData(), 'rpc/create_room': { code: CODE, room_id: ROOM_ID }, ...roomTables({ playerRows: players(2) }) },
    run: async (p, c) => { await signIn(p); await createRoom(p, c.origin); await waitLobby(p); } },
  { screen: 'mp-lobby', state: 'host-two-foot', daysBack: D, seeds: signedSeeds, selectors: LOBBY, settle: 200,
    supabase: { ...hubData(), 'rpc/create_room': { code: CODE, room_id: ROOM_ID }, ...roomTables({ playerRows: players(2) }) },
    run: async (p, c) => { await signIn(p); await createRoom(p, c.origin); await waitLobby(p); await scrollBottom(p); } },
  { screen: 'mp-lobby', state: 'host-full-long-names', daysBack: D, seeds: signedSeeds, selectors: LOBBY, settle: 200,
    supabase: { ...hubData(), 'rpc/create_room': { code: CODE, room_id: ROOM_ID }, ...roomTables({ playerRows: players(8) }) },
    run: async (p, c) => { await signIn(p); await createRoom(p, c.origin); await waitLobby(p); await p.evaluate(() => window.scrollTo(0, 260)); await p.waitForTimeout(200); } },
  { screen: 'mp-lobby', state: 'member', daysBack: D, seeds: signedSeeds, selectors: LOBBY, settle: 200,
    supabase: { ...hubData(), 'rpc/join_room': { room_id: ROOM_ID, code: CODE }, ...roomTables({ roomRow: room({ host_id: uid(1) }), playerRows: [player(1), player(2), player(0, { joined_at: new Date().toISOString() })] }) },
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); await typeCode(p); await p.locator('.oh-join-btn').click(); await waitLobby(p); } },
  { screen: 'mp-lobby', state: 'loading', daysBack: D, seeds: signedSeeds, selectors: LOBBY, settle: 200,
    supabase: { ...hubData(), 'rpc/create_room': { code: CODE, room_id: ROOM_ID } },
    run: async (p, c) => { await signIn(p); await holdTable(p, 'game_rooms'); await createRoom(p, c.origin); await p.waitForTimeout(1200); } },
  { screen: 'mp-lobby', state: 'room-gone', daysBack: D, seeds: signedSeeds, selectors: LOBBY,
    supabase: { ...hubData(), 'rpc/join_room': { room_id: ROOM_ID, code: CODE }, ...roomTables({ roomRow: null }) },
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); await typeCode(p); await p.locator('.oh-join-btn').click(); await p.waitForTimeout(1500); } },
  { screen: 'mp-lobby', state: 'load-failed', daysBack: D, seeds: signedSeeds, selectors: LOBBY,
    supabase: { ...hubData(), 'rpc/join_room': { room_id: ROOM_ID, code: CODE } },
    run: async (p, c) => {
      await signIn(p);
      await p.route((u) => u.href.startsWith(REST + 'game_rooms'), (r) => r.fulfill({ status: 500, contentType: 'application/json', headers: CORS, body: JSON.stringify({ code: 'XX000', message: 'test: server error', details: null, hint: null }) }));
      await openTab(p, c.origin); await typeCode(p); await p.locator('.oh-join-btn').click(); await p.waitForTimeout(1500);
    } },
  { screen: 'mp-lobby', state: 'reconnecting', daysBack: D, seeds: signedSeeds, selectors: LOBBY,
    supabase: { ...hubData(), 'rpc/create_room': { code: CODE, room_id: ROOM_ID }, ...roomTables({ playerRows: players(2) }) },
    run: async (p, c) => { await signIn(p); await createRoom(p, c.origin); await waitLobby(p); await p.waitForTimeout(3500); } },
  { screen: 'mp-lobby', state: 'host-two-es', daysBack: D, lang: 'es', seeds: signedSeeds, selectors: LOBBY, settle: 200,
    supabase: { ...hubData(), 'rpc/create_room': { code: CODE, room_id: ROOM_ID }, ...roomTables({ playerRows: players(2) }) },
    run: async (p, c) => { await signIn(p); await createRoom(p, c.origin); await waitLobby(p); } },
  { screen: 'mp-lobby', state: 'host-two-large-text', daysBack: D, textScale: 1.3, seeds: signedSeeds, selectors: LOBBY, settle: 200,
    supabase: { ...hubData(), 'rpc/create_room': { code: CODE, room_id: ROOM_ID }, ...roomTables({ playerRows: players(2) }) },
    run: async (p, c) => { await signIn(p); await createRoom(p, c.origin); await waitLobby(p); } },

  // ── A room in play and a finished room, from a mocked row (no realtime) ──
  { screen: 'mp-room', state: 'question', daysBack: D, seeds: signedSeeds, settle: 400,
    supabase: { ...hubData(), 'rpc/join_room': { room_id: ROOM_ID, code: CODE },
      ...roomTables({ roomRow: room({ state: 'playing', questions: QUESTIONS, started_at: new Date().toISOString() }), playerRows: players(3) }) },
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); await typeCode(p); await p.locator('.oh-join-btn').click(); await p.getByText(QUESTIONS[0].prompt).waitFor({ timeout: 15000 }); } },
  { screen: 'mp-room', state: 'ended-won', daysBack: D, seeds: signedSeeds, settle: 1600,
    supabase: { ...hubData(), 'rpc/join_room': { room_id: ROOM_ID, code: CODE },
      ...roomTables({ roomRow: room({ state: 'ended', questions: QUESTIONS, started_at: new Date(Date.now() - 300000).toISOString(), current_question: 9 }), playerRows: players(4, (i) => ({ score: [9, 7, 7, 3][i] })) }) },
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); await typeCode(p); await p.locator('.oh-join-btn').click(); await p.waitForTimeout(1500); } },
  { screen: 'mp-room', state: 'ended-lost-long-names', daysBack: D, seeds: signedSeeds, settle: 1600,
    supabase: { ...hubData(), 'rpc/join_room': { room_id: ROOM_ID, code: CODE },
      ...roomTables({ roomRow: room({ state: 'ended', host_id: uid(1), questions: QUESTIONS, started_at: new Date(Date.now() - 300000).toISOString(), current_question: 9 }), playerRows: players(3, (i) => ({ score: [4, 9, 8][i] })) }) },
    run: async (p, c) => { await signIn(p); await openTab(p, c.origin); await typeCode(p); await p.locator('.oh-join-btn').click(); await p.waitForTimeout(1500); } },

  // ── Pass and play setup ──────────────────────────────────────────────────
  ...passStates(),
];

function passStates() {
  const open = async (p, origin) => {
    await openTab(p, origin);
    await p.locator('.online-hub .is-pass .mp-row-open').click();
    await p.locator('.pp-page').waitFor({ state: 'visible', timeout: 15000 });
    await p.waitForTimeout(400);
  };
  const nameSeat = async (p, i, name) => {
    await p.locator('.pp-row.is-name').nth(i).click();
    await p.locator('.pp-sh-in').fill(name);
    await p.locator('.pp-sh-done').click();
    await p.waitForTimeout(150);
  };
  return [
    { screen: 'mp-pass', state: 'setup', daysBack: D, selectors: PASS, run: async (p, c) => { await open(p, c.origin); } },
    { screen: 'mp-pass', state: 'setup-foot', daysBack: D, selectors: PASS, run: async (p, c) => { await open(p, c.origin); await scrollBottom(p); } },
    { screen: 'mp-pass', state: 'six-long-names', daysBack: D, selectors: PASS,
      run: async (p, c) => {
        await open(p, c.origin);
        await p.locator('.pp-seg button', { hasText: '6' }).click();
        await nameSeat(p, 0, 'Maximiliano Fer'); await nameSeat(p, 1, 'Kristoffer Haug'); await nameSeat(p, 2, 'Jo');
        await p.evaluate(() => window.scrollTo(0, 120)); await p.waitForTimeout(200);
      } },
    { screen: 'mp-pass', state: 'name-sheet', daysBack: D, selectors: PASS,
      run: async (p, c) => { await open(p, c.origin); await p.locator('.pp-seg button', { hasText: '4' }).click(); await p.locator('.pp-row.is-name').nth(1).click(); await p.locator('.pp-sh-in').fill('Ingrid'); await p.waitForTimeout(300); } },
    { screen: 'mp-pass', state: 'topic-sheet', daysBack: D,
      run: async (p, c) => { await open(p, c.origin); await p.locator('.pp-row.is-tall').first().click(); await p.waitForTimeout(700); } },
    { screen: 'mp-pass', state: 'mode-top10', daysBack: D, selectors: PASS,
      run: async (p, c) => { await open(p, c.origin); await p.locator('.pp-row.is-tall', { hasText: /Top 10/ }).click(); await p.waitForTimeout(200); await p.locator('.pp-label').nth(2).scrollIntoViewIfNeeded(); } },
    { screen: 'mp-pass', state: 'handover', daysBack: D, settle: 800,
      run: async (p, c) => { await open(p, c.origin); await p.locator('.pp-go').click(); await p.locator('.pp-ho').waitFor({ timeout: 15000 }); } },
    { screen: 'mp-pass', state: 'setup-es', daysBack: D, lang: 'es', selectors: PASS, run: async (p, c) => { await open(p, c.origin); } },
    { screen: 'mp-pass', state: 'setup-large-text', daysBack: D, textScale: 1.3, selectors: PASS, run: async (p, c) => { await open(p, c.origin); } },
  ];
}
