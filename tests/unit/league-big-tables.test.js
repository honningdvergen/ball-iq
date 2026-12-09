// 9 Dec 2026, build 1.9.3: big leagues and joining one with a code.
// Brief: ball-iq-audit/2026-12-09/leagues/BRIEF-1.9.3-league-screens.md; the
// table as drawn in PROPOSAL-a-big-league-table.png (Alex, 9 Dec: "let us get
// those builds in both stores then").
//
// - The "Got a code?" box routes by length: 6 a room, 8 a league (the two
//   alphabets are the same 31 symbols, so the length is the only tell).
// - The table asks the server to trim (p_trim, v4_3) and, when it did, says
//   "of N" from `members`, never from the rows it got.
// - The "N more" row counts the rows left out between the 10th and the
//   player's first shown row, from `my_pos`.
// - A league of up to 50 is drawn exactly as before.
// - iPhone league links open the app (/l/* in apple-app-site-association) is
//   pinned in league-invite-landing.test.js.
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { stubGlobals, bootLang } = await import('./i18n-games.harness.js');
const { __resetI18nForTests, registerEnglish } = await import('../../src/i18n/index.js');
const en = (await import('../../src/i18n/en.js')).default;
const { codeRoute, cleanBoxCode, codeFromPaste } = await import('../../src/lib/codeRoute.js');
const { tableGap, tableSize, finalShareText, leagueInviteToken, parseLeagueInviteToken } = await import('../../src/lib/leagues.js');
const { leagueCard, plainText } = await import('../../src/lib/leagueCard.js');
const { LeagueTableView, LeagueJoinSheet } = await import('../../src/screens/LeagueScreen.jsx');

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const h = React.createElement;

let store;
beforeAll(() => { store = stubGlobals(); });
afterAll(() => { vi.unstubAllGlobals(); __resetI18nForTests(); });
beforeEach(async () => { await bootLang(store, null); registerEnglish(en); });

const WS = 20794; // Mon 7 Dec 2026
const N = null;
const row = (rank, tied, name, me, points, today = 0, labels = []) => ({ rank, tied, name, is_me: me, points, tens: 0, days: 3, joined_day: WS - 30, per_day: [points - today, N, today, N, N, N, N], labels });
const TOP = [['Kofi', 152, 30], ['Maja', 148, 29], ['Luis', 144, 28], ['Aiko', 140, 27], ['Tom', 136, 26], ['Sara', 131, 25], ['Ivan', 127, 24], ['Nora', 123, 23], ['Ravi', 119, 22], ['Elif', 115, 21]];
// The drawing's table: the first 10, then =298 Ben, =298 Alex (you), 301 Chloe; the player is 300th in the whole order.
const bigRows = (labels = {}) => [
  ...TOP.map(([n, p, td], i) => row(i + 1, false, n, false, p, td, labels[n] || [])),
  row(298, true, 'Ben', false, 61, 19, labels.Ben || []),
  row(298, true, 'Alex', true, 61, 15, labels.Alex || []),
  row(301, false, 'Chloe', false, 60, 20, labels.Chloe || []),
];
const meta = (extra = {}) => ({ id: 'L1', name: 'Stream League', code: 'K7QM2XPA', tz: 'Europe/Oslo', week_start: WS, today: WS + 2, is_final: false, is_owner: false, my_joined_day: WS - 30, my_name: 'Alex', ...extra });
const BIG = { meta: meta(), rows: bigRows(), last_week: null, members: 600, trimmed: true, my_pos: 300 };
const SMALL = (extra = {}) => ({
  meta: meta({ name: 'The Lads' }),
  rows: [row(1, false, 'Maja', false, 84, 26), row(2, false, 'Alex', true, 71, 15), row(3, false, 'Kofi', false, 52), row(4, false, 'Ben', false, 21, 9)],
  last_week: { winners: ['Maja'], points: 198, week_start: WS - 7 },
  ...extra,
});
const at = (fn) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-09T11:00:00Z')); try { return fn(); } finally { vi.useRealTimers(); } };
const draw = (data) => at(() => renderToStaticMarkup(h(LeagueTableView, { data, leagueId: 'L1' })));

describe('the final table\'s share picture on a trimmed table', () => {
  it('prints no "Wooden spoon" and no "Didn\'t turn up": the picture shows a few of the many who share them', async () => {
    const { shareCardLabels } = await import('../../src/lib/leagues.js');
    expect(shareCardLabels(['crown'], true)).toEqual(['crown']);
    expect(shareCardLabels(['bottled'], true)).toEqual(['bottled']);
    expect(shareCardLabels(['spoon', 'ghost'], true)).toEqual([]);
    expect(shareCardLabels(['crown', 'ghost'], true)).toEqual(['crown']);
    // A league of up to 50 is whole: every label, as before.
    expect(shareCardLabels(['spoon', 'ghost', 'bottled', 'crown'], false)).toEqual(['spoon', 'ghost', 'bottled', 'crown']);
    expect(shareCardLabels(undefined, true)).toEqual([]);
    const screen = read('../../src/screens/LeagueScreen.jsx');
    expect(screen).toMatch(/tags: shareCardLabels\(r\.labels, !!data\?\.trimmed\)/);
  });
});

// Later on 9 Dec 2026 (BRIEF-1.9.3-league-words.md): anything that is neither a room's 6 nor a
// league's 8, from 3 to 16 characters, is a league's WORD; fewer than 3 get the hint. What was
// 'length' (7), 'notLeague' (8 outside the alphabet) and the room path for fewer than 6 are words
// now. Every case is pinned in league-words.test.js; these keep their intent.
describe('"Got a code?" routes a code by its length', () => {
  it('6 is a room, 8 is a league; 7 and 3 to 5 are words now, fewer than 3 the hint', () => {
    expect(codeRoute('K7QM2X')).toBe('room');
    expect(codeRoute('K7QM2XPA')).toBe('league');
    expect(codeRoute('k7qm-2xpa')).toBe('league'); // the box cleans as it always did: capitals, no punctuation
    expect(codeRoute('K7QM2XP')).toBe('word');
    expect(codeRoute('K7Q')).toBe('word');
    expect(codeRoute('')).toBe('short');
  });
  it('8 characters that no league code can have (0, O, 1, I, L) are looked up as a word', () => {
    for (const c of ['K7QM2XPL', 'K7QM2XP0', 'K7QM2XPO', 'K7QM2XP1', 'K7QM2XPI']) expect(codeRoute(c), c).toBe('word');
  });
  // 9 Dec 2026, the bug hunt of 1.9.3: the box cut a pasted link to "https://" and "HTTPS" stood in it.
  it('a pasted invite link gives its code: a league link its 8, a room link its 6, anything else nothing', () => {
    expect(codeFromPaste('https://balliq.app/l/K7QM2XPA.The-Lads.Alex')).toBe('K7QM2XPA');
    expect(codeFromPaste('Join my league: https://balliq.app/l/k7qm2xpa')).toBe('K7QM2XPA');
    expect(codeFromPaste('balliq.app/l/K7QM2XPA?utm_source=x')).toBe('K7QM2XPA');
    expect(codeFromPaste('https://balliq.app/join/AB2CD3')).toBe('AB2CD3');
    expect(codeRoute(codeFromPaste('https://balliq.app/l/K7QM2XPA.Mates-league'))).toBe('league');
    expect(codeRoute(codeFromPaste('https://balliq.app/join/AB2CD3'))).toBe('room');
    // Not a link of ours, a code on its own, a league link with a letter no code has, a longer run: pasted as typed.
    for (const t of ['K7QM2XPA', 'AB2CD3', 'https://balliq.app/l/K7QM2XPL', 'https://balliq.app/l/K7QM2XPA9', 'https://balliq.app/join/AB2CD3X', 'https://example.com/', '', null, undefined]) {
      expect(codeFromPaste(t), String(t)).toBe(null);
    }
    const hub = readFileSync(fileURLToPath(new URL('../../src/screens/OnlineHubTab.jsx', import.meta.url)), 'utf8');
    expect(hub).toMatch(/onPaste=\{/);
    expect(hub).toMatch(/codeFromPaste\(e\.clipboardData\?\.getData\("text"\)\)/);
  });
  // 9 Dec 2026: "That invite doesn't open a league. Ask for a fresh link." was said to someone who had typed a code.
  it('a code with no league behind it is told so in its own words, under the box and in the join sheet', async () => {
    const { errorText, ERROR_COPY, leagueFromBox } = await import('../../src/lib/leagues.js');
    expect(errorText('no_code')).toBe('No league has that code. Check it and try again.');
    expect(ERROR_COPY.no_code).toBe(en['lg.err.no_code']);
    expect(errorText('not_found')).toBe("That invite doesn't open a league. Ask for a fresh link."); // a named invite keeps its words
    const hub = read('../../src/screens/OnlineHubTab.jsx');
    expect(hub).toMatch(/if \(r\.error\) \{ setJoinError\(lg\.errorText\(r\.error\)\); return; \}/);
    expect(await leagueFromBox('K7QM2XPL', 'league')).toEqual({ error: 'no_code' }); // a code the alphabet refuses
    expect(hub).not.toMatch(/errorText\("not_found"\)/);
    const sheet = read('../../src/screens/LeagueScreen.jsx');
    expect(sheet).toMatch(/const said = r\.error === "not_found" && typed \? "no_word" : r\.error === "not_found" && !invite\.name && !invite\.inviter \? "no_code" : r\.error;/);
    expect(sheet).toMatch(/track\?\.\("league-join-fail", \{ reason: r\.error \}\)/);
  });
  it('the box keeps at most 16 characters (a word\'s most), and a league code makes the token its invite link carries', () => {
    expect(cleanBoxCode('k7qm2xpa99')).toBe('K7QM2XPA99');
    expect(cleanBoxCode('k7qm2xpa99abcdefgh')).toBe('K7QM2XPA99ABCDEF');
    const token = leagueInviteToken('K7QM2XPA');
    expect(token).toBe('K7QM2XPA.');
    expect(parseLeagueInviteToken(token)).toEqual({ code: 'K7QM2XPA', name: '', inviter: '' });
  });
  it('the room and league alphabets are the same 31 symbols, so the length is what tells them apart', () => {
    const sql = read('../../supabase/prod-snapshot/functions.sql');
    const room = /create_room[\s\S]*?v_alphabet text := '([A-Z0-9]+)'[\s\S]*?for i in 1\.\.(\d+) loop/.exec(sql);
    expect(room[2]).toBe('6');
    expect([...room[1]].sort().join('')).toBe([...'23456789ABCDEFGHJKMNPQRSTUVWXYZ'].sort().join(''));
    expect(read('../../src/lib/leagues.js')).toContain('LEAGUE_CODE_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/');
  });
  it('the box is wired: the tab routes by codeRoute and App opens the join sheet with the token', () => {
    const hub = read('../../src/screens/OnlineHubTab.jsx');
    expect(hub).toContain('const route = codeRoute(joinCode);');
    expect(hub).toContain('maxLength={16}');
    expect(hub).toMatch(/import\("\.\.\/lib\/leagues\.js"\)/); // lazily: the tab's chunk does not carry the league lib
    const app = read('../../src/App.jsx');
    expect(app).toContain('onJoinLeague={LEAGUES_ON ? (token, typed) => setLeagueSheet({ kind: "join", token, ...(typed ? { typed: true } : {}) }) : undefined}');
    expect(app).not.toMatch(/from ['"]\.\/lib\/codeRoute\.js['"]/); // never on Home's eager graph
  });
  it('the join sheet for a bare code says what it does, never "A mate invited you to a league"', () => {
    const bare = renderToStaticMarkup(h(LeagueJoinSheet, { token: leagueInviteToken('K7QM2XPA'), displayName: 'Dodgy Keeper' }));
    expect(bare).toContain('<h2 class="lg-join-name is-bare">Join the league</h2>');
    expect(bare).not.toContain('invited you');
    // An invite link with labels reads as it did.
    const named = renderToStaticMarkup(h(LeagueJoinSheet, { token: 'K7QM2XPA.The-Lads.Alex', displayName: 'Sam' }));
    expect(named).toContain('Alex invited you to</p><h2 class="lg-join-name">The Lads</h2>');
    const noName = renderToStaticMarkup(h(LeagueJoinSheet, { token: 'K7QM2XPA..Alex', displayName: 'Sam' }));
    expect(noName).toContain('Alex invited you to</p><h2 class="lg-join-name">a league</h2>');
  });
  it('the hint says each kind', () => {
    expect(en['oh.codeHint']).toBe('Room codes are 6 characters. For a league, type its code or its word.');
  });
});

describe('the table asks the server to trim', () => {
  it('get_league_table is called with p_trim: true', () => {
    expect(read('../../src/lib/leagues.js')).toContain("call('get_league_table', { p_league_id: id, p_week_start: weekStart, p_trim: true })");
  });
  it('how many play: members when the server sent it, else the rows', () => {
    expect(tableSize(BIG)).toBe(600);
    expect(tableSize({ rows: [1, 2, 3] })).toBe(3);
    expect(tableSize({ rows: [1, 2, 3], members: null })).toBe(3);
  });
});

describe('"of N" is the whole league, not the rows sent', () => {
  it('the drawing: Level with Ben, Joint 298th of 600', () => {
    const c = leagueCard({ rows: BIG.rows, meta: BIG.meta, members: 600, trimmed: true, play: { key: 'daily7' } });
    expect(plainText(c.head)).toBe('Level with Ben');
    expect(c.facts.map((f) => f.text)).toEqual(['Joint 298th of 600', 'Up to 10 points in Daily 7']);
  });
  it('without members (an answer from before v4_3) the rows are counted, as before', () => {
    const c = leagueCard({ rows: BIG.rows, meta: BIG.meta, play: { key: 'daily7' } });
    expect(c.facts[0].text).toBe('Joint 298th of 13');
  });
  it('a trimmed table never counts who else shares your place (they may be left out)', () => {
    const rows = [...BIG.rows.slice(0, 11), { ...BIG.rows[11] }, { ...BIG.rows[12], rank: 298, tied: true, points: 61 }];
    expect(plainText(leagueCard({ rows, meta: BIG.meta, members: 600, trimmed: true }).head)).toBe('Level with Ben');
    expect(plainText(leagueCard({ rows, meta: BIG.meta, members: 600, trimmed: false }).head)).toBe('Level with Ben and 1 other');
  });
  it('a final says the whole league too', () => {
    const c = leagueCard({ rows: bigRows({ Kofi: ['crown'] }), meta: meta({ week_start: WS - 7, is_final: true }), members: 600, trimmed: true });
    expect(plainText(c.head)).toBe('Kofi won the week');
    expect(c.facts[0].text).toBe('Joint 298th of 600');
  });
});

describe('the "N more" row', () => {
  it('counts the rows between the 10th and the player\'s first shown row, from my_pos', () => {
    expect(tableGap(BIG)).toEqual({ after: 10, count: 288 });
    expect(tableGap({ ...BIG, my_pos: 13 })).toEqual({ after: 10, count: 1 });
  });
  it('is not there when nothing is left out above the player, the table is whole, or my_pos is missing', () => {
    expect(tableGap({ ...BIG, my_pos: 12 })).toBeNull();
    expect(tableGap({ ...BIG, my_pos: 3 })).toBeNull();
    expect(tableGap({ ...BIG, trimmed: false })).toBeNull();
    expect(tableGap({ ...BIG, my_pos: null })).toBeNull();
    expect(tableGap(SMALL())).toBeNull();
  });
  it('is drawn after the 10th row, between dashed hairlines, and every row keeps its rank', () => {
    const html = draw(BIG);
    expect(html).toContain('class="lg-tb is-big"');
    expect(html).toContain('<div class="lg-gap" role="row"><span role="cell">288 more</span></div>');
    const order = [...html.matchAll(/class="lg-(?:r(?: is-me)?|gap)" role="row"><span(?: class="lg-pl")? role="cell">([^<]*)</g)].map((m) => m[1]);
    expect(order).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '288 more', '=298', '=298', '301']);
    expect(html).toContain('Joint 298th of 600');
    // 44 as drawn, unless fitTable hands over the width of the widest place (--lg-plw, below).
    expect(read('../../src/screens/league.css')).toMatch(/\.lg-pg \.lg-tb\.is-big \.lg-lab,\.lg-pg \.lg-tb\.is-big \.lg-r\{grid-template-columns:var\(--lg-plw,44px\) /);
  });
  // 9 Dec 2026, the 1.9.3 polish. Measured in WebKit on a table of 1,000 (bug-hunt-1.9.3-shots, table-*):
  // the app's own English guest names look the same before and after at 393, 360 and 320; a typed name of
  // 22 characters in three words took three lines at 320 and made every row 60 high (table 844), now 44
  // (636); the Spanish guest names keep the 16 step at 393 instead of dropping to 13.5.
  it('a big table\'s place column is tightened only when that lowers the rows or lets the names keep their line', () => {
    const screen = read('../../src/screens/LeagueScreen.jsx');
    const fit = screen.slice(screen.indexOf('function fitTable(root) {'), screen.indexOf('// Before the first paint, after every render'));
    // Cleared first on every fit, so a table that no longer needs it goes back to the drawn 44.
    expect(fit.indexOf('tb.style.removeProperty("--lg-plw")')).toBeGreaterThan(0);
    expect(fit.indexOf('tb.style.removeProperty("--lg-plw")')).toBeLessThan(fit.indexOf('let now = settle()'));
    // Only a trimmed table, and only when a name had to step down.
    expect(fit).toMatch(/if \(tb\.classList\.contains\("is-big"\) && now\.stepped\) \{/);
    // Never under a small league's 28, never wider than the drawn 44.
    expect(fit).toMatch(/Math\.ceil\(widest\) < 44/);
    expect(fit).toMatch(/`\$\{Math\.max\(28, Math\.ceil\(widest\)\)\}px`/);
    // Kept only if better; otherwise put back and fitted again as drawn.
    expect(fit).toMatch(/const better = tight\.top < now\.top - 0\.5 \|\| /);
    expect(fit).toMatch(/else \{ tb\.style\.removeProperty\("--lg-plw"\); now = settle\(\); \}/);
  });
});

describe('a league of up to 50 is drawn exactly as before', () => {
  it('the markup with v4_3\'s extra fields is the markup without them', () => {
    const before = draw(SMALL());
    const after = draw(SMALL({ members: 4, trimmed: false, my_pos: 2 }));
    expect(after).toBe(before);
    expect(after).not.toContain('is-big');
    expect(after).not.toContain('lg-gap');
    expect(after).toContain('2nd of 4');
  });
});

describe('a trimmed final names nobody wrongly', () => {
  const finalMeta = meta({ week_start: WS - 7, is_final: true });
  it('the share text: the winner from the crown row, "Bottled it" when that row is in it, no wooden spoon', () => {
    const rows = bigRows({ Kofi: ['crown'], Tom: ['bottled'], Chloe: ['spoon'] });
    expect(at(() => finalShareText(finalMeta, rows, true))).toBe('Stream League, week of 30 Nov: Kofi wins on 152. Bottled it: Tom.');
    // A whole table still names the spoon, as before.
    expect(at(() => finalShareText(finalMeta, rows, false))).toBe('Stream League, week of 30 Nov: Kofi wins on 152. Wooden spoon: Chloe. Bottled it: Tom.');
  });
  it('with no spoon and no bottled row in the set, neither is named', () => {
    expect(at(() => finalShareText(finalMeta, bigRows({ Kofi: ['crown'] }), true))).toBe('Stream League, week of 30 Nov: Kofi wins on 152.');
  });
  it('the page prints no "Wooden spoon" line under a trimmed table', () => {
    const html = draw({ ...BIG, meta: finalMeta, rows: bigRows({ Kofi: ['crown'], Chloe: ['spoon'] }) });
    expect(html).not.toContain('Wooden spoon');
    expect(html).toContain('Kofi won the week');
  });
});
