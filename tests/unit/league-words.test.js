// 9 Dec 2026, build 1.9.3: a league's word in "Got a code?".
// Brief: ball-iq-audit/2026-12-09/leagues/BRIEF-1.9.3-league-words.md (Alex, 9 Dec:
// "that would make it easier on them though if people could join their mini league by
// typing halverton or something shorter they choose").
//
// - The box takes a room's 6, a league's 8, and anything else from 3 to 16 as a word.
// - A word is looked up by league_for_word (v4_6, written, NOT YET APPLIED), signed
//   out too: a fresh install has no session when it types the word.
// - A hit opens the join sheet with the league's name ("Join Halverton"); a miss says
//   "No league has that word or code."
// - The migration: the word's shape (never 6, never 8 from the league alphabet), and
//   the grants, revoke from public last. Run as real SQL when PGlite can be imported.
import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The server, as league_for_word answers it. `session` is what the phone has stored:
// nothing, for the fresh install the word is for.
let answer = { data: { code: 'K7QM2XPA', name: 'Halverton' }, error: null };
const asked = [];
vi.mock('../../src/supabase.js', () => ({
  supabase: { rpc: async (name, args) => { asked.push({ name, args }); return answer; } },
  readStoredSession: async () => null,
}));

const { stubGlobals, bootLang } = await import('./i18n-games.harness.js');
const { __resetI18nForTests, registerEnglish } = await import('../../src/i18n/index.js');
const en = (await import('../../src/i18n/en.js')).default;
const es = (await import('../../src/i18n/es.js')).default;
const { codeRoute, cleanBoxCode, codeFromPaste } = await import('../../src/lib/codeRoute.js');
const lg = await import('../../src/lib/leagues.js');
const { LeagueJoinSheet } = await import('../../src/screens/LeagueScreen.jsx');

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const h = React.createElement;

let store;
beforeAll(() => { store = stubGlobals(); });
afterAll(() => { vi.unstubAllGlobals(); __resetI18nForTests(); });
beforeEach(async () => { await bootLang(store, null); registerEnglish(en); asked.length = 0; });

describe('"Got a code?" reads a room, a league code or a word', () => {
  it('every length and alphabet case', () => {
    expect(codeRoute('AB2CD3')).toBe('room');            // 6: a room, always
    expect(codeRoute('K7QM2XPA')).toBe('league');        // 8 from the league alphabet: a code
    expect(codeRoute('k7qm-2xpa')).toBe('league');       // cleaned as it always was
    expect(codeRoute('HALVERT')).toBe('word');           // 7
    expect(codeRoute('HALVERTO')).toBe('word');          // 8 with an L and an O: no code has them
    expect(codeRoute('HALVERTON')).toBe('word');         // 9
    expect(codeRoute('halverton')).toBe('word');
    expect(codeRoute('ABC')).toBe('word');               // 3, the shortest word
    expect(codeRoute('ABCD')).toBe('word');
    expect(codeRoute('ABCDE')).toBe('word');
    expect(codeRoute('A'.repeat(16))).toBe('word');
    expect(codeRoute('AB')).toBe('short');               // 2: the hint
    expect(codeRoute('A')).toBe('short');
    expect(codeRoute('')).toBe('short');
    expect(codeRoute('A'.repeat(17))).toBe('word');      // 17 is cut to 16 first
  });
  it('the box keeps 16 characters, capitals and digits only', () => {
    expect(cleanBoxCode('A'.repeat(17))).toBe('A'.repeat(16));
    expect(cleanBoxCode(' halverton fc! ')).toBe('HALVERTONFC');
    expect(cleanBoxCode('k7qm2xpa99')).toBe('K7QM2XPA99');
  });
  it('a pasted link still gives its code, not its first 16 characters', () => {
    expect(codeFromPaste('https://balliq.app/l/K7QM2XPA.The-Lads.Alex')).toBe('K7QM2XPA');
    expect(codeFromPaste('https://balliq.app/join/AB2CD3')).toBe('AB2CD3');
    expect(codeFromPaste('HALVERTON')).toBe(null); // a word is pasted as typed
  });
  it('the field takes 16 and keeps its 16px floor', () => {
    const hub = read('../../src/screens/OnlineHubTab.jsx');
    expect(hub).toContain('maxLength={16}');
    expect(hub).not.toContain('maxLength={8}');
    expect(read('../../src/screens/onlineHub.css')).toMatch(/\.online-hub \.oh-field input\{[^}]*font-size:16px/);
  });
});

describe('a word is looked up, signed out', () => {
  it('a hit gives the join sheet\'s token with the league\'s name, marked typed', async () => {
    answer = { data: { code: 'K7QM2XPA', name: 'Halverton' }, error: null };
    const r = await lg.leagueFromBox('HALVERTON', 'word');
    expect(r).toEqual({ token: 'K7QM2XPA.Halverton', typed: true });
    expect(asked).toEqual([{ name: 'league_for_word', args: { p_word: 'HALVERTON' } }]); // no session needed
    expect(lg.parseLeagueInviteToken(r.token)).toEqual({ code: 'K7QM2XPA', name: 'Halverton', inviter: '' });
  });
  it('a league code is not looked up: its token, as before', async () => {
    expect(await lg.leagueFromBox('K7QM2XPA', 'league')).toEqual({ token: 'K7QM2XPA.', typed: false });
    expect(asked).toEqual([]);
  });
  it('a miss says the word or code opens nothing', async () => {
    answer = { data: { error: 'not_found' }, error: null };
    const r = await lg.leagueFromBox('NOSUCHWORD', 'word');
    expect(r).toEqual({ error: 'no_word' });
    expect(lg.errorText(r.error)).toBe('No league has that word or code. Check it and try again.');
  });
  it('a failed call is never told "no league has that word"', async () => {
    answer = { data: null, error: { code: 'XX000', message: 'boom' } };
    expect(await lg.leagueFromBox('HALVERTON', 'word')).toEqual({ error: 'offline' });
    answer = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.league_for_word' } };
    expect(await lg.leagueFromBox('HALVERTON', 'word')).toEqual({ error: 'unavailable' });
    answer = { data: 'nonsense', error: null };
    expect(await lg.leagueFromBox('HALVERTON', 'word')).toEqual({ error: 'offline' });
  });
  it('the tab hands the word\'s token to the sheet; anon may make the call while a player is shown', async () => {
    const hub = read('../../src/screens/OnlineHubTab.jsx');
    expect(hub).toMatch(/const r = await lg\.leagueFromBox\(joinCode, route\);/);
    expect(hub).toMatch(/if \(r\.error\) \{ setJoinError\(lg\.errorText\(r\.error\)\); return; \}/);
    expect(hub).toMatch(/onJoinLeague\(r\.token, r\.typed\);/);
    const { ANON_RPC } = await import('../../src/lib/liveSession.js');
    expect(ANON_RPC).toContain('league_for_word');
  });
});

describe('the join sheet opened from a word', () => {
  it('says "Join Halverton", and nobody invited you', () => {
    const html = renderToStaticMarkup(h(LeagueJoinSheet, { token: 'K7QM2XPA.Halverton', typed: true, displayName: 'Sam' }));
    expect(html).toContain('<h2 class="lg-join-name is-bare">Join Halverton</h2>');
    expect(html).not.toContain('invited you');
  });
  it('a link with a name and no inviter reads as it did', () => {
    const html = renderToStaticMarkup(h(LeagueJoinSheet, { token: 'K7QM2XPA.Halverton', displayName: 'Sam' }));
    expect(html).toContain('invited you to</p><h2 class="lg-join-name">Halverton</h2>');
  });
  it('the flag rides with the saved step, so it survives a guest\'s sign-in remount', () => {
    const app = read('../../src/App.jsx');
    expect(app).toContain('onJoinLeague={LEAGUES_ON ? (token, typed) => setLeagueSheet({ kind: "join", token, ...(typed ? { typed: true } : {}) }) : undefined}');
    expect(app).toContain('typed={!!leagueSheet.typed}');
    const sheet = read('../../src/screens/LeagueScreen.jsx');
    expect(sheet.match(/saveLeagueUi\(\{ kind: "join"/g)).toHaveLength(1); // every save goes through step(), the one here
    expect(sheet).toContain('const step = (v) => saveLeagueUi({ kind: "join", token, ...(typed ? { typed: true } : {}), ...v });');
  });
});

describe('the words', () => {
  it('English and Spanish', () => {
    expect(en['oh.codeHint']).toBe('Room codes are 6 characters. For a league, type its code or its word.');
    expect(en['oh.codeAria']).toBe('Room code, league code or league word');
    expect(en['lg.err.no_word']).toBe('No league has that word or code. Check it and try again.');
    expect(lg.ERROR_COPY.no_word).toBe(en['lg.err.no_word']);
    for (const k of ['oh.codeHint', 'oh.codeAria', 'lg.err.no_word']) expect(es[k], k).toBeTruthy();
  });
  it('the sign-in screen\'s room-only field is named a room code', () => {
    const login = read('../../src/Login.jsx');
    expect(login).toContain("aria-label={t('mp.roomCode')}");
    expect(login).not.toContain("t('oh.codeAria')");
  });
});

// ── v4_6_league_words.sql ──────────────────────────────────────────────────
const MIG = read('../../supabase/migrations/v4_6_league_words.sql');

describe('the migration\'s shape', () => {
  it('a nullable unique word, its check, and the lookup', () => {
    expect(MIG).toContain('alter table public.leagues add column if not exists word text;');
    expect(MIG).toContain("word ~ '^[A-Z0-9]{3,16}$'");
    expect(MIG).toContain('length(word) <> 6');
    expect(MIG).toContain("not (word ~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$')");
    expect(MIG).toContain('create unique index if not exists leagues_word_key on public.leagues (word);');
    expect(MIG).toMatch(/create or replace function public\.league_for_word\(p_word text\)\s+returns jsonb\s+language sql\s+stable\s+security definer\s+set search_path to 'public'/);
    expect(MIG).toContain('upper(btrim(p_word))');
    expect(MIG).not.toMatch(/function public\.join_league/); // join_league is not touched
  });
  it('grants to anon and authenticated, revoke from public last', () => {
    const lines = MIG.trim().split('\n');
    expect(lines.at(-2)).toBe('grant execute on function public.league_for_word(text) to anon, authenticated;');
    expect(lines.at(-1)).toBe('revoke all on function public.league_for_word(text) from public;');
  });
  it('the snapshot carries the body and the ledger says it is not applied', () => {
    expect(read('../../supabase/prod-snapshot/functions.sql')).toContain('CREATE OR REPLACE FUNCTION public.league_for_word(p_word text)');
    expect(read('../../supabase/prod-snapshot/migrations-ledger.md')).toMatch(/## v4_6_league_words — WRITTEN 9 Dec 2026, NOT APPLIED/);
  });
});

let PGlite = null;
try {
  ({ PGlite } = await import(/* @vite-ignore */ process.env.BIQ_PGLITE || '@electric-sql/pglite'));
} catch { PGlite = null; }
const run = PGlite ? describe : describe.skip;

run('v4_6 run as real SQL', () => {
  let db;
  const word = async (w) => (await db.query('select public.league_for_word($1) as r', [w])).rows[0].r;
  const setWord = (w) => db.query("update public.leagues set word = $1 where code = 'K7QM2XPA'", [w]);
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      create role anon nologin;
      create role authenticated nologin;
      create table public.leagues (
        id uuid primary key default gen_random_uuid(),
        code text not null unique check (code ~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$'),
        name text not null check (char_length(name) between 1 and 32));
      insert into public.leagues (code, name) values ('K7QM2XPA', 'Halverton'), ('ABCDEFGH', 'The Lads');
    `);
    await db.exec(MIG);
    await db.exec(MIG); // twice: it can be run again
  }, 60000);

  it('every league starts with no word, and no word finds nothing', async () => {
    expect(Number((await db.query('select count(*)::int as n from public.leagues where word is not null')).rows[0].n)).toBe(0);
    expect(await word('HALVERTON')).toEqual({ error: 'not_found' });
    expect(await word(null)).toEqual({ error: 'not_found' });
  });
  it('a word finds its league, typed in any case with spaces round it', async () => {
    await setWord('HALVERTON');
    expect(await word('HALVERTON')).toEqual({ code: 'K7QM2XPA', name: 'Halverton' });
    expect(await word('  halverton ')).toEqual({ code: 'K7QM2XPA', name: 'Halverton' });
    expect(await word('HALVERTO')).toEqual({ error: 'not_found' });
  });
  it('the check refuses a 6, an 8 from the league alphabet, small letters, too short, too long, other signs', async () => {
    for (const bad of ['HALVER', 'K7QM2XPB', 'halverton', 'AB', 'A'.repeat(17), 'HALV-ERTON', 'HALVERTÖN']) {
      await expect(setWord(bad), bad).rejects.toThrow();
    }
    for (const ok of ['ABC', 'HALVERT', 'HALVERTO', 'HALVER10', 'A'.repeat(16)]) {
      await setWord(ok);
      expect(await word(ok), ok).toEqual({ code: 'K7QM2XPA', name: 'Halverton' });
    }
  });
  it('a word belongs to one league', async () => {
    await setWord('HALVERTON');
    await expect(db.query("update public.leagues set word = 'HALVERTON' where code = 'ABCDEFGH'")).rejects.toThrow();
  });
  it('anon and authenticated may call it, public may not', async () => {
    const r = await db.query(`select has_function_privilege('anon', 'public.league_for_word(text)', 'execute') as a,
      has_function_privilege('authenticated', 'public.league_for_word(text)', 'execute') as b,
      exists (select 1 from information_schema.routine_privileges where routine_name = 'league_for_word' and grantee = 'PUBLIC') as p`);
    expect(r.rows[0]).toEqual({ a: true, b: true, p: false });
  });
});
