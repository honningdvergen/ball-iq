import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * LEAGUE MODERATION, AS REAL SQL (v4_8_league_moderation.sql, 16 Dec 2026;
 * written, NOT YET APPLIED; brief ball-iq-audit/2026-12-16/league-moderation).
 *
 * Two halves:
 *   1. The file's shape, read as text: what every build checks.
 *   2. The functions run in PGlite over the league migrations in their order
 *      (v3_0, v4_0, v4_3, v4_6, then v4_8), as league-sql.test.js runs them.
 *      PGlite is not a dependency of this repo, so this half runs only where it
 *      can be imported (BIQ_PGLITE, or node_modules) and is skipped otherwise.
 *      It ran on the machine that wrote it, with BIQ_PGLITE set.
 */
let PGlite = null;
try {
  ({ PGlite } = await import(/* @vite-ignore */ process.env.BIQ_PGLITE || '@electric-sql/pglite'));
} catch { PGlite = null; }

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const M48 = read('../../supabase/migrations/v4_8_league_moderation.sql');
const NEW_FNS = {
  get_league_members: 'uuid',
  remove_league_member: 'uuid, text',
  unblock_league_member: 'uuid, text',
  reset_league_member_name: 'uuid, text',
  report_league_name: 'uuid, integer, text',
  rotate_league_code: 'uuid',
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('v4_8, the file', () => {
  it('says it is written and not yet applied', () => {
    expect(M48).toMatch(/WRITTEN, NOT YET APPLIED/);
  });
  it('every new client function is security definer, pins its search_path, and is granted to authenticated with the revoke from public after it', () => {
    for (const [name, args] of Object.entries(NEW_FNS)) {
      const i = M48.indexOf(`create or replace function public.${name}(`);
      expect(i, name).toBeGreaterThan(-1);
      const body = M48.slice(i, M48.indexOf('$function$;', i));
      expect(body, name).toMatch(/security definer/);
      expect(body, name).toMatch(/set search_path to 'public'/);
      const grant = M48.indexOf(`grant execute on function public.${name}(${args}) to authenticated;`);
      const revoke = M48.indexOf(`revoke all on function public.${name}(${args}) from public;`);
      expect(grant, `${name} granted`).toBeGreaterThan(-1);
      expect(revoke, `${name} revoked from public after the grant`).toBeGreaterThan(grant);
      expect(M48, `${name} never to anon`).not.toMatch(new RegExp(`grant execute on function public\\.${name}\\([^)]*\\) to [^;]*anon`));
    }
  });
  it('the file ends with a revoke from public', () => {
    expect(M48.trim().split('\n').at(-1)).toMatch(/^revoke all on function public\.\w+\(.*\) from public;$/);
  });
  it('both new tables have RLS on and every client grant revoked', () => {
    for (const t of ['league_name_reports', 'league_code_rotations']) {
      expect(M48).toMatch(new RegExp(`alter table public\\.${t}\\s+enable row level security;`));
      expect(M48).toMatch(new RegExp(`revoke all on table public\\.${t}\\s+from anon, authenticated, public;`));
    }
  });
  it('helpers carry no grants', () => {
    for (const h of ['_league_new_ref()', '_league_is_owner(uuid, uuid)', '_league_neutral_name(text)', '_league_reset_name(uuid, uuid)']) {
      expect(M48).toMatch(new RegExp(`revoke all on function public\\.${esc(h)}\\s+from public, anon, authenticated;`));
    }
  });
  it('round 2: the automatic reset counts only signed-in reporters in the league since before today, and never resets the owner', () => {
    const i = M48.indexOf('create or replace function public.report_league_name(');
    const body = M48.slice(i, M48.indexOf('$function$;', i));
    expect(body).toMatch(/u\.is_anonymous is not true/);
    expect(body).toMatch(/v_counts := v_joined < public\._league_today\(v_league\.tz\)/);
    expect(body).toMatch(/reported_name = v_name and counts;/);
    expect(body).toMatch(/if v_count >= 3 and v_target is distinct from v_league\.owner_id then/);
    expect(M48).toMatch(/counts\s+boolean not null default false,/);
  });
  it('the word is never touched by a new code', () => {
    const i = M48.indexOf('create or replace function public.rotate_league_code(');
    const body = M48.slice(i, M48.indexOf('$function$;', i));
    expect(body).not.toMatch(/\bword\b\s*=/);
  });
});

const SNAP = read('../../supabase/prod-snapshot/functions.sql');
const PROFANE = SNAP.slice(SNAP.indexOf('CREATE OR REPLACE FUNCTION public.is_profane_username'));
const PROFANE_FN = PROFANE.slice(0, PROFANE.indexOf('$function$\n;') + '$function$\n;'.length);
const STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, is_anonymous boolean not null default false);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('test.uid', true), '')::uuid $$;
  create schema storage;
  create table storage.objects (bucket_id text, name text);
  ${PROFANE_FN}
`;
const U = {
  owner: '00000000-0000-4000-8000-0000000000a1',
  ann: '00000000-0000-4000-8000-0000000000a2',
  bob: '00000000-0000-4000-8000-0000000000a3',
  cat: '00000000-0000-4000-8000-0000000000a4',
  dan: '00000000-0000-4000-8000-0000000000a5',
  eve: '00000000-0000-4000-8000-0000000000a6',
  guest: '00000000-0000-4000-8000-0000000000a7',
  outsider: '00000000-0000-4000-8000-0000000000a8',
};
const FAY = '00000000-0000-4000-8000-0000000000a9';

(PGlite ? describe : describe.skip)('v4_8, run in PGlite', () => {
  let db;
  const as = async (uid) => db.query(`select set_config('test.uid', $1, false)`, [uid || '']);
  const val = async (sql, params) => Object.values((await db.query(sql, params)).rows[0])[0];
  let L; // the league
  let code;

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(STUB);
    for (const f of ['v3_0_mates_leagues', 'v4_0_league_mystery', 'v4_3_big_leagues', 'v4_6_league_words']) {
      await db.exec(read(`../../supabase/migrations/${f}.sql`));
    }
    // A member who joined BEFORE v4_8 has no ref until the migration gives one.
    for (const uid of Object.values(U)) await db.query('insert into auth.users (id, is_anonymous) values ($1, $2)', [uid, uid === U.guest]);
    await as(U.owner);
    const made = await val(`select public.create_league('SHQ League', 'UTC', 'Owner', 'manual')`);
    L = made.id; code = made.code;
    await as(U.ann); await val('select public.join_league($1, $2)', [code, 'Ann']);
    await db.exec(M48);
    for (const [u, n] of [[U.bob, 'Bob'], [U.cat, 'Cat'], [U.dan, 'Dan'], [U.eve, 'Eve'], [U.guest, 'Guesty']]) {
      await as(u); await val('select public.join_league($1, $2)', [code, n]);
    }
  }, 60000);

  it('every member, old and new, has a ref of 12 from the league alphabet, unique in the league', async () => {
    const refs = (await db.query('select ref from public.league_members where league_id = $1', [L])).rows.map((r) => r.ref);
    expect(refs).toHaveLength(7);
    for (const r of refs) expect(r).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{12}$/);
    expect(new Set(refs).size).toBe(7);
  });

  it('the owner\'s table rows carry refs and places; a member\'s carry places and no refs; nobody gets a user id', async () => {
    await as(U.owner);
    const mine = await val('select public.get_league_table($1, null, true)', [L]);
    expect(mine.meta.can_report).toBe(true);
    expect(mine.rows.every((r) => /^[2-9A-Z]{12}$/.test(r.ref) && Number.isInteger(r.pos))).toBe(true);
    expect(mine.rows.map((r) => r.pos)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    await as(U.ann);
    const theirs = await val('select public.get_league_table($1, null, true)', [L]);
    expect(theirs.meta.can_report).toBe(true);
    expect(theirs.rows.some((r) => 'ref' in r)).toBe(false);
    expect(theirs.rows.every((r) => Number.isInteger(r.pos))).toBe(true);
    for (const t of [mine, theirs]) for (const uid of Object.values(U)) expect(JSON.stringify(t)).not.toContain(uid);
  });

  it('only the owner gets the member list', async () => {
    await as(U.ann);
    expect(await val('select public.get_league_members($1)', [L])).toEqual({ error: 'not_owner' });
    await as(U.outsider);
    expect(await val('select public.get_league_members($1)', [L])).toEqual({ error: 'not_owner' });
    await as(U.owner);
    const m = await val('select public.get_league_members($1)', [L]);
    expect(m.members.map((x) => x.name)).toEqual(['Ann', 'Bob', 'Cat', 'Dan', 'Eve', 'Guesty', 'Owner']);
    expect(m.members.find((x) => x.name === 'Owner')).toMatchObject({ is_owner: true, is_me: true, reports: 0 });
    expect(m.blocked).toEqual([]);
  });

  const refOf = async (uid) => val('select ref from public.league_members where league_id = $1 and user_id = $2', [L, uid]);

  it('remove: owner only, never the owner; the player is off the table and cannot rejoin until unblocked', async () => {
    const bob = await refOf(U.bob);
    await as(U.ann);
    expect(await val('select public.remove_league_member($1, $2)', [L, bob])).toEqual({ error: 'not_owner' });
    await as(U.owner);
    expect(await val('select public.remove_league_member($1, $2)', [L, await refOf(U.owner)])).toEqual({ error: 'owner' });
    expect(await val('select public.remove_league_member($1, $2)', [L, 'ZZZZZZZZZZZZ'])).toEqual({ error: 'not_found' });
    expect(await val('select public.remove_league_member($1, $2)', [L, bob.toLowerCase()])).toEqual({ ok: true });
    expect(await val('select public.remove_league_member($1, $2)', [L, bob]), 'twice is fine').toEqual({ ok: true });
    const t = await val('select public.get_league_table($1, null, true)', [L]);
    expect(t.rows.map((r) => r.name)).not.toContain('Bob');
    const row = (await db.query('select left_at, removed_at, removed_by from public.league_members where league_id = $1 and user_id = $2', [L, U.bob])).rows[0];
    expect(row.left_at && row.removed_at && row.removed_by).toBeTruthy();

    await as(U.bob);
    expect(await val('select public.join_league($1, $2)', [code, 'Bob'])).toEqual({ error: 'removed' });
    expect(await val('select public.join_league($1, $2)', [code, 'a name that is far too long to pass'])).toEqual({ error: 'removed' });
    expect(await val('select public.get_league_table($1)', [L]), 'a removed player cannot read the table').toBeNull();

    await as(U.owner);
    const m = await val('select public.get_league_members($1)', [L]);
    expect(m.blocked.map((x) => [x.name, x.ref])).toEqual([['Bob', bob]]);
    expect(m.members.map((x) => x.name)).not.toContain('Bob');

    await as(U.ann);
    expect(await val('select public.unblock_league_member($1, $2)', [L, bob])).toEqual({ error: 'not_owner' });
    await as(U.owner);
    expect(await val('select public.unblock_league_member($1, $2)', [L, bob])).toEqual({ ok: true });
    expect((await val('select public.get_league_members($1)', [L])).blocked).toEqual([]);
    await as(U.bob);
    expect(await val('select public.join_league($1, $2)', [code, 'Bob'])).toMatchObject({ id: L });
    expect(await refOf(U.bob), 'the same row, the same ref').toBe(bob);
  });

  it('reset name: owner only; "Player" and four of the ref; the reports on them go', async () => {
    const cat = await refOf(U.cat);
    await as(U.ann);
    expect(await val('select public.reset_league_member_name($1, $2)', [L, cat])).toEqual({ error: 'not_owner' });
    await as(U.owner);
    const r = await val('select public.reset_league_member_name($1, $2)', [L, cat]);
    expect(r).toEqual({ ok: true, name: `Player ${cat.slice(0, 4)}` });
    await as(U.cat);
    expect(await val('select public.set_league_display_name($1, $2)', [L, 'Cat Again'])).toBe(true);
  });

  it('report: by place and shown name; never yourself; once per name; the third different reporter who counts resets it', async () => {
    // Everyone has been in the league since before today (round 2: only they count).
    await db.query('update public.league_members set joined_day = joined_day - 2 where league_id = $1', [L]);
    await as(U.owner);
    const t = await val('select public.get_league_table($1, null, true)', [L]);
    const eve = t.rows.find((x) => x.name === 'Eve');
    await as(U.outsider);
    expect(await val('select public.report_league_name($1, $2, $3)', [L, eve.pos, 'Eve'])).toEqual({ error: 'not_member' });
    await as(U.eve);
    expect(await val('select public.report_league_name($1, $2, $3)', [L, eve.pos, 'Eve'])).toEqual({ error: 'self' });
    await as(U.ann);
    expect(await val('select public.report_league_name($1, $2, $3)', [L, eve.pos, 'Nobody'])).toEqual({ error: 'not_found' });
    expect(await val('select public.report_league_name($1, $2, $3)', [L, eve.pos, 'Eve'])).toEqual({ ok: true });
    expect(await val('select public.report_league_name($1, $2, $3)', [L, eve.pos, 'Eve']), 'a repeat is a quiet ok').toEqual({ ok: true });
    // A stale place: the name still finds the one member showing it.
    await as(U.dan);
    expect(await val('select public.report_league_name($1, $2, $3)', [L, 99, 'Eve'])).toEqual({ ok: true });
    await as(U.owner);
    expect((await val('select public.get_league_members($1)', [L])).members.find((x) => x.name === 'Eve').reports).toBe(2);
    await as(U.cat);
    expect(await val('select public.report_league_name($1, $2, $3)', [L, eve.pos, 'Eve'])).toEqual({ ok: true });
    const name = await val('select display_name from public.league_members where league_id = $1 and user_id = $2', [L, U.eve]);
    expect(name).toMatch(/^Player [2-9A-Z]{4}$/);
    expect(await val('select count(*)::int from public.league_name_reports where reported_id = $1', [U.eve]), 'the count starts again').toBe(0);
  });

  // HQ review, round 2 (16 Dec 2026 ~23:05): who counts toward the automatic reset.
  it('round 2: a guest\'s report and a brand-new member\'s are kept and shown, but reset nothing', async () => {
    await db.query('insert into auth.users (id) values ($1)', [FAY]);
    await as(FAY); await val('select public.join_league($1, $2)', [await val('select code from public.leagues where id = $1', [L]), 'Fay']);
    const fayCounts = async () => val('select counts from public.league_name_reports where reporter_id = $1 and reported_id = $2', [FAY, U.ann]);
    const annName = async () => val('select display_name from public.league_members where league_id = $1 and user_id = $2', [L, U.ann]);
    await as(U.guest);   // anonymous, in the league since before today
    expect(await val('select public.report_league_name($1, $2, $3)', [L, 99, 'Ann'])).toEqual({ ok: true });
    await as(FAY);       // signed in, joined today
    expect(await val('select public.report_league_name($1, $2, $3)', [L, 99, 'Ann'])).toEqual({ ok: true });
    expect(await fayCounts()).toBe(false);
    await as(U.dan);
    expect(await val('select public.report_league_name($1, $2, $3)', [L, 99, 'Ann'])).toEqual({ ok: true });
    await as(U.cat);
    expect(await val('select public.report_league_name($1, $2, $3)', [L, 99, 'Ann'])).toEqual({ ok: true });
    expect(await annName(), 'four reports, two that count: no reset').toBe('Ann');
    await as(U.owner);
    expect((await val('select public.get_league_members($1)', [L])).members.find((x) => x.name === 'Ann').reports, 'the owner sees all four').toBe(4);
    await as(U.bob);     // the third that counts
    expect(await val('select public.report_league_name($1, $2, $3)', [L, 99, 'Ann'])).toEqual({ ok: true });
    expect(await annName()).toMatch(/^Player [2-9A-Z]{4}$/);
  });

  it('round 2: the owner\'s name is never reset by reports, however many count', async () => {
    for (const u of [U.ann, U.bob, U.dan, U.cat]) {
      await as(u);
      expect(await val('select public.report_league_name($1, $2, $3)', [L, 99, 'Owner'])).toEqual({ ok: true });
    }
    expect(await val('select count(*)::int from public.league_name_reports where reported_id = $1 and counts', [U.owner])).toBe(4);
    expect(await val('select display_name from public.league_members where league_id = $1 and user_id = $2', [L, U.owner])).toBe('Owner');
    await as(U.owner);
    expect((await val('select public.get_league_members($1)', [L])).members.find((x) => x.is_me).reports).toBe(4);
    // The owner's own Reset name still works on anyone else; reports never touch the owner.
    await db.query('delete from public.league_name_reports where reported_id = $1', [U.owner]);
  });

  it('report: two members showing the same name and a stale place is not_found; ten a day per reporter', async () => {
    await as(U.dan); await val('select public.set_league_display_name($1, $2)', [L, 'Twin']);
    await as(U.cat); await val('select public.set_league_display_name($1, $2)', [L, 'Twin']);
    await as(U.ann);
    expect(await val('select public.report_league_name($1, $2, $3)', [L, 99, 'Twin'])).toEqual({ error: 'not_found' });
    await db.query(`insert into public.league_name_reports (league_id, reported_id, reporter_id, reported_name, created_at)
      select $1, $2, $3, 'x' || g, now() - interval '1 hour' from generate_series(1, 10) g`, [L, U.owner, U.ann]);
    expect(await val('select public.report_league_name($1, $2, $3)', [L, 1, 'Owner'])).toEqual({ error: 'rate_limited' });
  });

  it('rotate code: owner only; the old code stops working, the word does not change; five a day', async () => {
    await db.query(`update public.leagues set word = 'SHQLEAGUE' where id = $1`, [L]);
    await as(U.ann);
    expect(await val('select public.rotate_league_code($1)', [L])).toEqual({ error: 'not_owner' });
    await as(U.owner);
    const r = await val('select public.rotate_league_code($1)', [L]);
    expect(r.code).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/);
    expect(r.code).not.toBe(code);
    expect(await val('select word from public.leagues where id = $1', [L])).toBe('SHQLEAGUE');
    expect(await val('select public.league_for_word($1)', ['shqleague'])).toEqual({ code: r.code, name: 'SHQ League' });
    await as(U.outsider);
    expect(await val('select public.join_league($1, $2)', [code, 'Outsider'])).toEqual({ error: 'not_found' });
    expect(await val('select public.join_league($1, $2)', [r.code, 'Outsider'])).toMatchObject({ id: L });
    await as(U.owner);
    for (let i = 0; i < 4; i++) expect((await val('select public.rotate_league_code($1)', [L])).code).toBeTruthy();
    expect(await val('select public.rotate_league_code($1)', [L])).toEqual({ error: 'rate_limited' });
    expect(await val('select count(*)::int from public.league_code_rotations where league_id = $1', [L])).toBe(5);
  });

  it('a removed guest who signs in to an existing account stays blocked', async () => {
    const ref = await refOf(U.guest);
    await as(U.owner);
    expect(await val('select public.remove_league_member($1, $2)', [L, ref])).toEqual({ ok: true });
    await as(U.guest);
    const token = await val('select public.league_issue_claim()');
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    const acct = '00000000-0000-4000-8000-0000000000b9';
    await db.query('insert into auth.users (id) values ($1)', [acct]);
    await as(acct);
    expect(await val('select public.league_claim($1)', [token])).toBeGreaterThanOrEqual(1);
    const row = (await db.query('select ref, removed_at from public.league_members where league_id = $1 and user_id = $2', [L, acct])).rows[0];
    expect(row.removed_at).toBeTruthy();
    expect(row.ref).toMatch(/^[2-9A-Z]{12}$/);
    const cur = await val('select code from public.leagues where id = $1', [L]);
    expect(await val('select public.join_league($1, $2)', [cur, 'Guesty'])).toEqual({ error: 'removed' });
  });

  it('signed out: every new function answers null', async () => {
    await as(null);
    expect(await val('select public.get_league_members($1)', [L])).toBeNull();
    expect(await val('select public.remove_league_member($1, $2)', [L, 'X'])).toBeNull();
    expect(await val('select public.unblock_league_member($1, $2)', [L, 'X'])).toBeNull();
    expect(await val('select public.reset_league_member_name($1, $2)', [L, 'X'])).toBeNull();
    expect(await val('select public.report_league_name($1, $2, $3)', [L, 1, 'X'])).toBeNull();
    expect(await val('select public.rotate_league_code($1)', [L])).toBeNull();
  });

  it('grants: anon executes none of them, authenticated all six, helpers nobody', async () => {
    for (const [name, args] of Object.entries(NEW_FNS)) {
      const sig = `public.${name}(${args})`;
      expect(await val(`select has_function_privilege('anon', '${sig}', 'EXECUTE')`), `${name} anon`).toBe(false);
      expect(await val(`select has_function_privilege('authenticated', '${sig}', 'EXECUTE')`), `${name} authenticated`).toBe(true);
    }
    for (const h of ['public._league_new_ref()', 'public._league_is_owner(uuid, uuid)', 'public._league_neutral_name(text)', 'public._league_reset_name(uuid, uuid)']) {
      expect(await val(`select has_function_privilege('authenticated', '${h}', 'EXECUTE')`), h).toBe(false);
      expect(await val(`select has_function_privilege('anon', '${h}', 'EXECUTE')`), h).toBe(false);
    }
    for (const tb of ['league_name_reports', 'league_code_rotations']) {
      for (const role of ['anon', 'authenticated']) {
        expect(await val(`select has_table_privilege('${role}', 'public.${tb}', 'SELECT')`), `${role} ${tb}`).toBe(false);
      }
    }
  });
});
