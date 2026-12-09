import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * A CREATOR'S INSTALL IS NOT LOST TO THE FUNNEL'S HOURLY CAP
 * (supabase/migrations/v4_5_install_rows_never_dropped.sql, 9 Dec 2026).
 *
 * record_funnel_event stops writing, with no error, at 3,000 rows an hour. The
 * Android app sends an 'install-referrer' row once and takes "no error" as
 * "counted" (src/lib/installReferrer.js), so an install reported in a busy hour
 * was gone for good. v4_5 gives those rows a cap of their own.
 *
 * Run as real SQL in PGlite, like tests/unit/league-sql.test.js: skipped when
 * PGlite cannot be imported (it is not a dependency), run with BIQ_PGLITE set
 * to its entry file. The source checks below run everywhere.
 */
let PGlite = null;
try {
  ({ PGlite } = await import(/* @vite-ignore */ process.env.BIQ_PGLITE || '@electric-sql/pglite'));
} catch { PGlite = null; }

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const MIG = read('../../supabase/migrations/v4_5_install_rows_never_dropped.sql');

describe('v4_5 as written', () => {
  it('keeps the live signature and ends with the revoke from public', () => {
    expect(MIG).toMatch(/create or replace function public\.record_funnel_event\(\s*p_event text,\s*p_meta jsonb default null::jsonb,\s*p_visitor uuid default null::uuid,\s*p_anon boolean default false\s*\)/);
    expect(MIG).toMatch(/security definer\s+set search_path to 'public'/);
    const tail = MIG.trim().split('\n').filter((l) => l && !l.startsWith('--')).slice(-2);
    expect(tail[0]).toBe('grant execute on function public.record_funnel_event(text, jsonb, uuid, boolean) to anon, authenticated;');
    expect(tail[1]).toBe('revoke execute on function public.record_funnel_event(text, jsonb, uuid, boolean) from public;');
  });
  it('the app still reads "no error" as sent, which is why the server must not drop the row', () => {
    const app = read('../../src/lib/installReferrer.js');
    expect(app).toMatch(/p_event: 'install-referrer'/);
    expect(app).toMatch(/return !error;/);
  });
});

const STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
  create table public.funnel_events (
    id uuid primary key default gen_random_uuid(), event text not null, meta jsonb,
    visitor_id uuid, user_id uuid, created_at timestamptz not null default now());
`;
const run = PGlite ? describe : describe.skip;

run('v4_5 run as real SQL', () => {
  let db;
  const count = async (where) => Number((await db.query(`select count(*)::int as n from public.funnel_events where ${where}`)).rows[0].n);
  const send = (event, meta = null) => db.query('select public.record_funnel_event($1, $2::jsonb, null, true)', [event, meta && JSON.stringify(meta)]);
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(STUB);
    await db.exec(MIG);
  }, 60000);

  it('writes a row as before, anonymous when asked', async () => {
    await send('get-click', { src: 'halverton', platform: 'android' });
    expect(await count(`event = 'get-click' and meta ->> 'src' = 'halverton' and visitor_id is null and user_id is null`)).toBe(1);
  });
  it('an install row is written in an hour that has reached the cap for everything else', async () => {
    await db.exec(`insert into public.funnel_events (event) select 'page-view' from generate_series(1, 3000)`);
    await send('page-view');
    expect(await count(`event = 'page-view'`)).toBe(3000);           // the cap holds for the rest
    await send('install-referrer', { src: 'halverton', platform: 'android' });
    expect(await count(`event = 'install-referrer'`)).toBe(1);       // the install is counted
  });
  it('install rows do not use up the others\' hour, and have a cap of their own', async () => {
    await db.exec(`delete from public.funnel_events`);
    await db.exec(`insert into public.funnel_events (event, meta) select 'install-referrer', '{"src":"x","platform":"android"}'::jsonb from generate_series(1, 1999)`);
    await db.exec(`insert into public.funnel_events (event) select 'page-view' from generate_series(1, 2999)`);
    await send('page-view');
    expect(await count(`event = 'page-view'`)).toBe(3000);           // 1,999 install rows did not count against it
    await send('install-referrer', { src: 'halverton', platform: 'android' });
    expect(await count(`event = 'install-referrer'`)).toBe(2000);
    await send('install-referrer', { src: 'halverton', platform: 'android' });
    expect(await count(`event = 'install-referrer'`)).toBe(2000);    // its own cap
  });
  it('rows older than an hour count against nothing', async () => {
    await db.exec(`update public.funnel_events set created_at = now() - interval '61 minutes'`);
    await send('install-referrer', { src: 'halverton', platform: 'android' });
    await send('page-view');
    expect(await count(`created_at > now() - interval '1 minute'`)).toBe(2);
  });
  it('the old limits stand: no name, a name over 64, a meta over 2,000 characters', async () => {
    const before = await count('true');
    await send('');
    await send('x'.repeat(65));
    expect(await count('true')).toBe(before);
    await send('big-meta', { blob: 'y'.repeat(2100) });
    expect(await count(`event = 'big-meta' and meta is null`)).toBe(1);
  });
  it('anon and authenticated may call it', async () => {
    const r = await db.query(`select has_function_privilege('anon', 'public.record_funnel_event(text, jsonb, uuid, boolean)', 'execute') as a, has_function_privilege('authenticated', 'public.record_funnel_event(text, jsonb, uuid, boolean)', 'execute') as b`);
    expect(r.rows[0]).toEqual({ a: true, b: true });
  });
});
