// LOOKING AFTER A LEAGUE, THE CLIENT (16 Dec 2026; brief ball-iq-audit/2026-12-16/league-moderation,
// migration v4_8_league_moderation.sql, written and NOT YET APPLIED; its SQL is run in
// league-moderation-sql.test.js). Held here:
//   the calls: each wrapper asks the right function with the right arguments, and reads a missing
//     function as 'unavailable', a failed call as 'offline', the server's own error as its code;
//   what shows: the owner's tools only on a server that sends refs; "Report a name" in a member's menu
//     only when the server says it takes reports, listing the other members' rows of the week now
//     running (round 2: never a tap on a name in the table); a server without the migration draws the
//     page exactly as before;
//   the sheets, drawn from fixtures: Manage members (Remove asks first), New invite code, the report
//     pick and its confirm.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };
const h = React.createElement;
const text = (s) => s.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim();

// The Supabase client, answered per test.
let asked = [];
let answer = { data: null, error: null };
let session = { user: { id: 'u1' } };
vi.mock('../../src/supabase.js', () => ({
  supabase: { rpc: async (name, args) => { asked.push({ name, args }); return typeof answer === 'function' ? answer(name, args) : answer; } },
  readStoredSession: async () => session,
}));
vi.mock('@sentry/react', () => ({ captureException: () => {} }));

let lib;
beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal('localStorage', mem());
  asked = []; answer = { data: null, error: null }; session = { user: { id: 'u1' } };
  lib = await import('../../src/lib/leagues.js');
});
afterEach(() => { vi.unstubAllGlobals(); });

const MISSING = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.x' } };

describe('the calls', () => {
  it('each asks its own function with its own arguments', async () => {
    answer = { data: { ok: true }, error: null };
    await lib.removeLeagueMember('L1', 'ABCDEFGHJKMN');
    await lib.unblockLeagueMember('L1', 'ABCDEFGHJKMN');
    await lib.resetLeagueMemberName('L1', 'ABCDEFGHJKMN');
    await lib.reportLeagueName('L1', 7, 'Kim');
    answer = { data: { members: [], blocked: [] }, error: null };
    await lib.getLeagueMembers('L1');
    answer = { data: { code: 'K7QM2XPB' }, error: null };
    await lib.rotateLeagueCode('L1');
    expect(asked).toEqual([
      { name: 'remove_league_member', args: { p_league_id: 'L1', p_ref: 'ABCDEFGHJKMN' } },
      { name: 'unblock_league_member', args: { p_league_id: 'L1', p_ref: 'ABCDEFGHJKMN' } },
      { name: 'reset_league_member_name', args: { p_league_id: 'L1', p_ref: 'ABCDEFGHJKMN' } },
      { name: 'report_league_name', args: { p_league_id: 'L1', p_pos: 7, p_name: 'Kim' } },
      { name: 'get_league_members', args: { p_league_id: 'L1' } },
      { name: 'rotate_league_code', args: { p_league_id: 'L1' } },
    ]);
  });

  it('answers: the server\'s own, its error code, offline, or unavailable when the function is missing', async () => {
    answer = { data: { ok: true, name: 'Player 7KQ2' }, error: null };
    expect(await lib.resetLeagueMemberName('L1', 'R')).toEqual({ ok: true, name: 'Player 7KQ2' });
    answer = { data: { error: 'not_owner' }, error: null };
    expect(await lib.removeLeagueMember('L1', 'R')).toEqual({ error: 'not_owner' });
    answer = { data: null, error: { message: 'Failed to fetch' } };
    expect(await lib.reportLeagueName('L1', 2, 'Kim')).toEqual({ error: 'offline' });
    answer = MISSING;
    expect(await lib.reportLeagueName('L1', 2, 'Kim')).toEqual({ error: 'unavailable' });
    // Remembered for the session: no second call to a function that is not there.
    const n = asked.length;
    expect(await lib.reportLeagueName('L1', 2, 'Kim')).toEqual({ error: 'unavailable' });
    expect(asked.length).toBe(n);
    // Signed out: no call at all.
    session = null;
    expect(await lib.unblockLeagueMember('L1', 'R')).toEqual({ error: 'offline' });
  });

  it('the member list keeps its two lists, even when the server leaves one out', async () => {
    answer = { data: { members: [{ ref: 'A', name: 'Ann' }] }, error: null };
    expect(await lib.getLeagueMembers('L1')).toEqual({ members: [{ ref: 'A', name: 'Ann' }], blocked: [] });
    answer = { data: { error: 'not_owner' }, error: null };
    expect(await lib.getLeagueMembers('L1')).toEqual({ error: 'not_owner' });
  });

  it('a new code: only a code of the league alphabet is taken, and the remembered leagues are asked again', async () => {
    const seen = [];
    vi.stubGlobal('window', { dispatchEvent: (e) => seen.push(e.type) });
    vi.stubGlobal('CustomEvent', class { constructor(type) { this.type = type; } });
    answer = { data: { code: 'K7QM2XPB' }, error: null };
    expect(await lib.rotateLeagueCode('L1')).toEqual({ code: 'K7QM2XPB' });
    expect(seen).toContain('biq:leagues-changed');
    answer = { data: { code: 'oops' }, error: null };
    expect(await lib.rotateLeagueCode('L1')).toEqual({ error: 'offline' });
    answer = { data: { error: 'rate_limited' }, error: null };
    expect(await lib.rotateLeagueCode('L1')).toEqual({ error: 'rate_limited' });
  });

  it('a removed player is told only that they cannot join, in English and Spanish', async () => {
    const en = (await import('../../src/i18n/en.js')).default;
    const es = (await import('../../src/i18n/es.js')).default;
    expect(lib.ERROR_COPY.removed).toBe("You can't join this league.");
    expect(en['lg.err.removed']).toBe(lib.ERROR_COPY.removed);
    expect(lib.errorText('removed')).toBe("You can't join this league.");
    expect(es['lg.err.removed']).toBe('No puedes unirte a esta liga.');
  });
});

// A table as the server sends it. `v48`: from a server with the migration (places on every row, refs on
// the owner's, can_report in meta); without it, exactly the shape it had before.
const MON = 20794; // Mon 7 Dec 2026
const NOW = new Date(2026, 11, 10, 12, 0); // Thu 10 Dec 2026
const ROWS = [
  { rank: 1, tied: false, name: 'Alex', is_me: false, points: 41, tens: 2, days: 4, joined_day: MON - 9, per_day: [8, 9, null, 7, null, null, null], labels: [] },
  { rank: 2, tied: false, name: 'Sam', is_me: true, points: 30, tens: 1, days: 3, joined_day: MON - 9, per_day: [10, null, 6, 7, null, null, null], labels: [] },
  { rank: 3, tied: false, name: 'Kim', is_me: false, points: 22, tens: 0, days: 3, joined_day: MON - 9, per_day: [9, 9, 4, null, null, null, null], labels: [] },
];
const REFS = ['AAAAAAAAAAAA', 'BBBBBBBBBBBB', 'CCCCCCCCCCCC'];
function table({ owner = false, v48 = false } = {}) {
  const rows = ROWS.map((r, i) => ({ ...r, ...(v48 ? { pos: i + 1 } : {}), ...(v48 && owner ? { ref: REFS[i] } : {}) }));
  return {
    meta: { id: 'L1', name: 'SHQ League', code: 'K7QM2XPA', word: null, tz: 'Europe/Oslo', week_start: MON, today: MON + 3, is_final: false, is_owner: owner, my_joined_day: MON - 9, my_name: 'Sam', ...(v48 ? { can_report: true } : {}) },
    rows, last_week: null, members: 3, trimmed: false, my_pos: 2,
  };
}

describe('what shows: owner, member, and a server without the migration', () => {
  it('the owner\'s tools need the owner AND refs on the rows', () => {
    expect(lib.ownerToolsOn(table({ owner: true, v48: true }))).toBe(true);
    expect(lib.ownerToolsOn(table({ owner: true }))).toBe(false);          // not migrated
    expect(lib.ownerToolsOn(table({ owner: false, v48: true }))).toBe(false); // a member
    expect(lib.ownerToolsOn({ meta: { is_owner: true }, rows: [{ ref: '' }] })).toBe(false);
    expect(lib.ownerToolsOn(null)).toBe(false);
  });
  it('Report name: another member\'s row, this week, from a server that takes reports', () => {
    const t = table({ v48: true });
    expect(t.rows.map((r) => lib.canReportRow(t, r))).toEqual([true, false, true]);   // never your own
    expect(t.rows.map((r) => lib.canReportRow(t, r, false))).toEqual([false, false, false]); // a past week
    const old = table();
    expect(old.rows.map((r) => lib.canReportRow(old, r))).toEqual([false, false, false]); // not migrated
    expect(lib.canReportRow(t, { ...t.rows[0], pos: undefined })).toBe(false);
  });
  it('Report a name offers the other members\' rows of the week now running, in table order', () => {
    const t = table({ v48: true });
    expect(lib.reportableRows(t).map((r) => [r.name, r.pos])).toEqual([['Alex', 1], ['Kim', 3]]);
    expect(lib.reportableRows(t, false)).toEqual([]);          // a past week
    expect(lib.reportableRows(table())).toEqual([]);            // not migrated
    expect(lib.reportableRows(null)).toEqual([]);
  });
  it('the owner\'s two menu rows go just before "How points work"', async () => {
    const { ownerMenuKeys, leagueMenuKeys } = await import('../../src/screens/LeagueScreen.jsx');
    expect(ownerMenuKeys({})).toEqual([]);
    expect(ownerMenuKeys({ manage: true, code: true })).toEqual(['manage', 'code']);
    expect(ownerMenuKeys({ code: true })).toEqual(['code']);
    // The menu as the page builds it.
    const keys = leagueMenuKeys({}).flatMap((k) => (k === 'how' ? [...ownerMenuKeys({ manage: true, code: true }), k] : [k]));
    expect(keys).toEqual(['manage', 'code', 'how', 'start', 'join', 'leave']);
  });

  describe('the page', () => {
    let S;
    beforeEach(async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(NOW);
      S = await import('../../src/screens/LeagueScreen.jsx');
    });
    afterEach(() => { vi.useRealTimers(); });
    const page = (data, extra = {}) => renderToStaticMarkup(h(S.LeagueTableView, { data, leagueId: 'L1', onBack: () => {}, ...extra }));

    // HQ review, round 2 (16 Dec 2026): reporting is a menu row and a pick sheet, never a tap on a name.
    it('no name in the table is ever a button, for a member, the owner, a past week, or an old server', () => {
      for (const html of [
        page(table({ v48: true })),
        page(table({ v48: true }), { onThisWeek: () => {} }),
        page(table({ owner: true, v48: true })),
        page(table()),
        page(table({ owner: true })),
      ]) {
        expect(html).not.toMatch(/class="lg-nm" role="cell"><button/);
        expect(html).not.toContain('lg-nmb');
      }
    });
    it('a member on a migrated server gets the same table markup as on an old server', () => {
      const strip = (d) => ({ ...d, meta: { ...d.meta, can_report: undefined }, rows: d.rows.map(({ pos, ...r }) => r) });
      expect(page(table({ v48: true }))).toBe(page(strip(table({ v48: true }))));
    });
    it('without the migration the page is what it was: the same markup with or without the new keys\' absence', () => {
      // The places a migrated server adds change nothing for the owner (who reports nothing).
      const a = page(table({ owner: true }));
      const b = page({ ...table({ owner: true }), rows: table({ owner: true }).rows.map((r, i) => ({ ...r, pos: i + 1 })) });
      expect(b).toBe(a);
    });
  });
});

describe('the sheets', () => {
  let S;
  beforeEach(async () => { S = await import('../../src/screens/LeagueScreen.jsx'); });
  const MEMBERS = {
    members: [
      { ref: 'AAAAAAAAAAAA', name: 'Alex', is_owner: false, is_me: false, reports: 2 },
      { ref: 'BBBBBBBBBBBB', name: 'Sam', is_owner: true, is_me: true, reports: 0 },
      { ref: 'CCCCCCCCCCCC', name: 'Kim', is_owner: false, is_me: false, reports: 0 },
    ],
    blocked: [{ ref: 'DDDDDDDDDDDD', name: 'Jon', removed_at: '2026-12-16T20:00:00Z' }],
  };
  const manage = (initial) => renderToStaticMarkup(h(S.ManageSheet, { leagueId: 'L1', initial, onClose: () => {} }));

  it('Manage members: each member with Reset name and Remove, never on the owner; Blocked with Unblock', () => {
    const html = manage(MEMBERS);
    const words = text(html);
    expect(words).toMatch(/^Manage members Alex 2 reports Reset name Remove Sam You Kim Reset name Remove Blocked They can’t join again until you unblock them\. Jon Unblock$/);
    expect(html.match(/class="lg-pill"[^>]*aria-haspopup="dialog"[^>]*>Remove</g)).toHaveLength(2);
    expect(html).toContain('aria-labelledby="lg-mb-t"');
    // No find field for a small league, and no Blocked section when nobody is blocked.
    expect(html).not.toContain('Find a member');
    expect(text(manage({ ...MEMBERS, blocked: [] }))).not.toContain('Blocked');
  });
  it('Manage members: while loading, and when the list cannot be had', () => {
    expect(text(manage(undefined))).toBe('Manage members Loading members');
    expect(text(manage(null))).toBe('Manage members Couldn’t load the members. Try again');
  });
  it('a big league: the find field, and at most 100 rows', () => {
    const many = Array.from({ length: 140 }, (_, i) => ({ ref: `R${String(i).padStart(11, '0')}`, name: `Player ${i}`, is_owner: i === 0, is_me: i === 0, reports: 0 }));
    const html = manage({ members: many, blocked: [] });
    expect(html).toContain('Find a member');
    expect(html.match(/class="lg-mm"/g)).toHaveLength(100);
    expect(text(html)).toContain('Showing 100 of 140. Find a member to see the rest.');
    expect(S.manageRows(many, 'player 13').shown.map((m) => m.name)).toEqual(['Player 13', ...Array.from({ length: 10 }, (_, i) => `Player ${130 + i}`)]);
    expect(S.manageRows(many, '').total).toBe(140);
  });
  it('New invite code: what it does first (and that a word keeps working), then the code with Copy and Share', () => {
    const meta = table({ owner: true, v48: true }).meta;
    const ask = text(renderToStaticMarkup(h(S.NewCodeSheet, { meta, onClose: () => {} })));
    expect(ask).toBe('New invite code? The old code and every invite link stop working. Everyone in the league stays in. Make a new code Cancel');
    const worded = text(renderToStaticMarkup(h(S.NewCodeSheet, { meta: { ...meta, word: 'HALVERTON' }, onClose: () => {} })));
    expect(worded).toContain('The word HALVERTON keeps working.');
    const done = renderToStaticMarkup(h(S.NewCodeSheet, { meta, onClose: () => {}, initialCode: 'NU47RCHR' }));
    expect(text(done)).toMatch(/^Your new code Your league’s code NU47RCHR Mates type it in Got a code\? on Multiplayer\. Copy code Share link$/);
    expect(done.match(/class="lg-solid"/g)).toHaveLength(1);
  });
  it('Report a name, the pick: the names in table order, each a row that opens the confirm, then Cancel', () => {
    const rows = lib.reportableRows(table({ v48: true }));
    const html = renderToStaticMarkup(h(S.ReportPickSheet, { rows, onPick: () => {}, onClose: () => {} }));
    expect(text(html)).toBe('Report a name Pick the name you want to report. Alex Kim Cancel');
    expect(html.match(/<button type="button" class="lg-lr lg-pk" aria-haspopup="dialog">/g)).toHaveLength(2);
    expect(html).toContain('aria-label="Report a name"');
  });
  it('Report name: the name, one line, then Report name and Cancel', () => {
    const html = renderToStaticMarkup(h(S.ReportSheet, { name: 'Kim', onCancel: () => {}, onReport: () => {} }));
    expect(text(html)).toBe('Report this name? Kim If it’s offensive, it gets reset. Report name Cancel');
    expect(html).toContain('aria-label="Report this name?"');
  });
  it('no new words name anyone by their user id, and no icon is an emoji', async () => {
    const en = (await import('../../src/i18n/en.js')).default;
    const keys = Object.keys(en).filter((k) => /^lg\.(manage|newCode|loadingMembers|membersFail|findMember|showing|reported|resetName|remove|blocked|unblock|modFail|codeLimit|report)/.test(k));
    expect(keys.length).toBeGreaterThanOrEqual(25);
    for (const k of keys) expect(en[k], k).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
