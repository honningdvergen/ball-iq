-- v4_8_league_moderation: a league's owner can look after it (16 Dec 2026).
--
-- APPLIED 19 Dec 2026 ~11:10 Oslo (HQ, on Alex's yes of 16 Dec: "Yes, after the 19th"). Was:
-- WRITTEN, NOT YET APPLIED. HQ applies it after review, on Alex's yes
-- (brief: ball-iq-audit/2026-12-16/league-moderation/BRIEF.md). Prepared for
-- the SHQ community league, where strangers share one table.
--
-- Every `create or replace` below starts from production's own body, read
-- with pg_get_functiondef on 16 Dec 2026 ~22:30 Oslo (project
-- blcisypmngimqkwxrrdm), not from the repo's older files.
--
-- WHAT IT CHANGES
--   1. league_members.ref: 12 characters from the league code's alphabet,
--      random, unique within a league, filled for every existing row by the
--      column's default. It is the handle an owner acts on; the user id never
--      leaves the server. Random rather than derived from the user id, so
--      nothing about the account can be worked back from it, and an owner of
--      two leagues sees two unrelated handles for the same player.
--      league_members.removed_at / removed_by: set when the owner removes a
--      player. The row stays, so finished weeks keep that player's results.
--   2. Two tables, RLS on, every client grant revoked:
--      league_name_reports   one row per (league, member, reporter, name)
--      league_code_rotations one row per new invite code (the daily limit)
--   3. New client functions (authenticated only, revoke from public last):
--      get_league_members(league)               owner: current members and the blocked
--      remove_league_member(league, ref)        owner: off the table, and blocked
--      unblock_league_member(league, ref)       owner: may join again
--      reset_league_member_name(league, ref)    owner: name to "Player 7KQ2"
--      report_league_name(league, pos, name)    any member, about another member's name
--      rotate_league_code(league)               owner: a new code; the old one stops working
--   4. Replaced, additively (old clients see only extra keys and one new error):
--      get_league_table  every row gains `pos` (its 1-based place in the whole
--                        table); the owner's rows also gain `ref`; meta gains
--                        `can_report: true` (members' sign that this file is in).
--      join_league       a removed player gets {error:'removed'} until unblocked.
--                        Clients up to 1.9.5 do not know that code and show their
--                        "couldn't reach Ball IQ" line for it (lib/leagues.js
--                        errorText falls back to offline). New clients say
--                        "You can't join this league."
--      league_claim      carries removed_at / removed_by across a guest's sign-in,
--                        so signing in to an existing account does not lift a block.
--
-- WHAT IT DOES NOT DO
--   - A block follows the ACCOUNT, not the person. A guest who reinstalls, or
--     clears the app's data, gets a new anonymous id and can join again with
--     the code. A new invite code (rotate_league_code) is the backstop.
--   - A league's WORD (v4_6, set by HQ in SQL) is not changed by a new code:
--     league_for_word looks the league up by its word and answers the current
--     code, so a league with a word stays joinable through the word.
--   - A league whose owner deleted their account has owner_id null: nobody can
--     moderate it until HQ sets an owner in SQL.
--   - Name reports are read by HQ in SQL (league_name_reports); nothing emails
--     anyone. Three different members reporting the same name resets it at once,
--     but only members who count (HQ review, round 2, 16 Dec ~23:05): signed in
--     (not an anonymous guest) and in the league since before the day of the
--     report. Other reports are kept and shown to the owner; they never reset.
--     The owner's own name is never reset by reports.
--
-- ROLLBACK (if ever needed): drop the six new functions and four helpers, put
-- back get_league_table, join_league and league_claim from
-- v4_7_league_word_in_table.sql / v4_3_big_leagues.sql / production's body as
-- quoted in this file's header comments, then drop the two tables and the
-- three columns. No existing data is rewritten by this file except the new
-- column's default filling `ref`.

-- ── HELPERS (no grants) ─────────────────────────────────────────────────────

-- 12 characters from the league alphabet out of a fresh UUID's 16 bytes,
-- skipping the version and variant bytes (6 and 8), as create_league does.
-- 31^12 is about 7.9e17, so two refs in one league of 1,000 never collide in
-- practice; the unique index below would refuse the insert if they did.
create or replace function public._league_new_ref()
returns text
language plpgsql
volatile
set search_path to 'public'
as $function$
declare
  v_alpha constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  v_bytes bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  v_out text := '';
  i integer;
begin
  foreach i in array array[0,1,2,3,4,5,7,9,10,11,12,13] loop
    v_out := v_out || substr(v_alpha, (get_byte(v_bytes, i) % 31) + 1, 1);
  end loop;
  return v_out;
end;
$function$;

-- ── COLUMNS ─────────────────────────────────────────────────────────────────

-- A volatile default is evaluated per row when the column is added, so every
-- existing member gets their own ref, and every insert path (create_league,
-- join_league, league_claim) gets one without being rewritten.
alter table public.league_members add column if not exists ref text default public._league_new_ref();
update public.league_members set ref = public._league_new_ref() where ref is null;
alter table public.league_members alter column ref set not null;
alter table public.league_members drop constraint if exists league_members_ref_shape;
alter table public.league_members add constraint league_members_ref_shape
  check (ref ~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{12}$');
create unique index if not exists league_members_ref_key on public.league_members (league_id, ref);

alter table public.league_members add column if not exists removed_at timestamptz;
alter table public.league_members add column if not exists removed_by uuid references auth.users(id) on delete set null;

-- ── TABLES ──────────────────────────────────────────────────────────────────

-- A report is about a NAME: one per reporter, per member, per name shown. A
-- member who renames to dodge two reports can be reported again under the new
-- name; a reset deletes the member's reports in that league, so the count
-- starts again from nothing. Both user ids cascade from auth.users, so
-- delete_user_account needs no change.
-- `counts` is decided when the report is made and never changes: true only for
-- a reporter who is signed in (not anonymous) and joined the league before the
-- day of the report, in the league's own day. Only those count toward the
-- automatic reset; every report is shown to the owner.
create table if not exists public.league_name_reports (
  league_id     uuid not null references public.leagues(id) on delete cascade,
  reported_id   uuid not null references auth.users(id) on delete cascade,
  reporter_id   uuid not null references auth.users(id) on delete cascade,
  reported_name text not null check (char_length(reported_name) between 1 and 22),
  counts        boolean not null default false,
  created_at    timestamptz not null default now()
);
create unique index if not exists league_name_reports_once
  on public.league_name_reports (league_id, reported_id, reporter_id, reported_name);
create index if not exists league_name_reports_reporter_idx
  on public.league_name_reports (reporter_id, created_at);

-- Each new invite code, for the limit of five a day per league (and for HQ:
-- which codes a league has had).
create table if not exists public.league_code_rotations (
  league_id  uuid not null references public.leagues(id) on delete cascade,
  old_code   text not null,
  rotated_by uuid references auth.users(id) on delete set null,
  rotated_at timestamptz not null default now()
);
create index if not exists league_code_rotations_league_idx
  on public.league_code_rotations (league_id, rotated_at);

alter table public.league_name_reports   enable row level security;
alter table public.league_code_rotations enable row level security;
-- No policies. Defaults grant client roles privileges on a new public table,
-- so revoke explicitly (standing rule).
revoke all on table public.league_name_reports   from anon, authenticated, public;
revoke all on table public.league_code_rotations from anon, authenticated, public;

-- ── MORE HELPERS (no grants) ────────────────────────────────────────────────

-- The caller owns the league and is still in it (an owner who left cannot
-- see the table, so cannot moderate it either).
create or replace function public._league_is_owner(p_league_id uuid, p_uid uuid)
returns boolean
language sql
stable
set search_path to 'public'
as $function$
  select p_uid is not null and exists (
    select 1 from public.leagues l
    join public.league_members lm on lm.league_id = l.id and lm.user_id = p_uid and lm.left_at is null
    where l.id = p_league_id and l.owner_id = p_uid
  );
$function$;

-- "Player " and four characters of the ref, screened as every name is; the
-- next four if those happen to spell something, and plain "Player" at worst.
create or replace function public._league_neutral_name(p_ref text)
returns text
language plpgsql
stable
set search_path to 'public'
as $function$
declare
  v text;
  i integer;
begin
  for i in 0..8 loop
    if char_length(substr(coalesce(p_ref, ''), i + 1, 4)) = 4 then
      v := 'Player ' || substr(p_ref, i + 1, 4);
      if not public.is_profane_username(v) then return v; end if;
    end if;
  end loop;
  return 'Player';
end;
$function$;

-- Resets one member's name in one league and deletes the reports about them
-- there. Returns the new name, or null when they are not a current member.
create or replace function public._league_reset_name(p_league_id uuid, p_user uuid)
returns text
language plpgsql
set search_path to 'public'
as $function$
declare
  v_name text;
begin
  update public.league_members
     set display_name = public._league_neutral_name(ref)
   where league_id = p_league_id and user_id = p_user and left_at is null
  returning display_name into v_name;
  if v_name is null then return null; end if;
  delete from public.league_name_reports where league_id = p_league_id and reported_id = p_user;
  return v_name;
end;
$function$;

-- ── REPLACED: get_league_table ──────────────────────────────────────────────
-- Production's body, unchanged but for three things, each marked v4_8:
--   every row gains `pos`, its 1-based place in the WHOLE table (before any
--   trim), so a member can point at a row without a handle;
--   the owner's rows gain `ref` (a row whose player deleted their account has
--   none); _league_public_rows still strips `uid` and keeps every other key;
--   meta gains can_report: true.
create or replace function public.get_league_table(p_league_id uuid, p_week_start integer default null, p_trim boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_league public.leagues%rowtype;
  v_member public.league_members%rowtype;
  v_today integer;
  v_current integer;
  v_week integer;
  v_final boolean;
  v_rows jsonb;
  v_prev jsonb;
  v_last jsonb := null;
  v_winners text[];
  v_top integer;
  v_n integer;
  v_pos integer;
  v_trimmed boolean;
begin
  if v_uid is null then return null; end if;
  select * into v_member from public.league_members
  where league_id = p_league_id and user_id = v_uid and left_at is null;
  if not found then return null; end if;
  select * into v_league from public.leagues where id = p_league_id;
  if not found then return null; end if;
  v_today := public._league_today(v_league.tz);
  v_current := public._league_week_start(v_today);
  v_week := coalesce(p_week_start, v_current);
  if v_week > v_current or v_week <> public._league_week_start(v_week) then return null; end if;
  v_final := public._league_is_final(p_league_id, v_week);
  if v_final then
    v_rows := public._league_final_rows(p_league_id, v_week);
    update public.league_members set seen_week = greatest(coalesce(seen_week, -1), v_week)
    where league_id = p_league_id and user_id = v_uid;
  else
    v_rows := public._league_standings(p_league_id, v_week);
  end if;
  v_rows := coalesce(v_rows, '[]'::jsonb);
  v_n := jsonb_array_length(v_rows);
  select x.o into v_pos
  from jsonb_array_elements(v_rows) with ordinality as x(e, o)
  where x.e ->> 'uid' = v_uid::text
  limit 1;
  -- v4_8: each row's place in the whole table, before the trim.
  select coalesce(jsonb_agg(x.e || jsonb_build_object('pos', x.o) order by x.o), '[]'::jsonb) into v_rows
  from jsonb_array_elements(v_rows) with ordinality as x(e, o);
  v_trimmed := coalesce(p_trim, false) and v_n > 50;
  if v_trimmed then
    select coalesce(jsonb_agg(x.e order by x.o), '[]'::jsonb) into v_rows
    from jsonb_array_elements(v_rows) with ordinality as x(e, o)
    where x.o <= 10 or x.o between v_pos - 1 and v_pos + 1;
  end if;
  -- v4_8: the owner's rows carry each player's ref (never the user id).
  if v_league.owner_id = v_uid then
    select coalesce(jsonb_agg(x.e || coalesce(
        (select jsonb_build_object('ref', lm.ref) from public.league_members lm
          where lm.league_id = p_league_id and lm.user_id::text = x.e ->> 'uid'),
        '{}'::jsonb) order by x.o), '[]'::jsonb) into v_rows
    from jsonb_array_elements(v_rows) with ordinality as x(e, o);
  end if;
  if v_league.created_at < public._league_whistle(p_league_id, v_week - 7) then
    v_prev := public._league_final_rows(p_league_id, v_week - 7);
    if v_prev is not null and jsonb_array_length(v_prev) > 0 then
      select max((e ->> 'points')::int) into v_top from jsonb_array_elements(v_prev) e;
      if v_top > 0 then
        select array_agg(e ->> 'name' order by o) into v_winners
        from jsonb_array_elements(v_prev) with ordinality as x(e, o)
        where (e ->> 'points')::int = v_top and (e ->> 'rank')::int = 1;
        v_last := jsonb_build_object('winners', to_jsonb(v_winners), 'points', v_top, 'week_start', v_week - 7);
      end if;
    end if;
  end if;
  return jsonb_build_object(
    'meta', jsonb_build_object(
      'id', v_league.id,
      'name', v_league.name,
      'code', v_league.code,
      'word', v_league.word,
      'tz', v_league.tz,
      'seed', v_league.seed,
      'week_start', v_week,
      'today', v_today,
      'whistle', public._league_whistle(p_league_id, v_week),
      'is_final', v_final,
      'is_owner', v_league.owner_id = v_uid,
      'my_joined_day', v_member.joined_day,
      'my_name', v_member.display_name,
      'can_report', true  -- v4_8
    ),
    'rows', public._league_public_rows(v_rows, v_uid, v_final),
    'last_week', v_last,
    'members', v_n,
    'trimmed', v_trimmed,
    'my_pos', v_pos
  );
end;
$function$;

-- ── REPLACED: join_league ───────────────────────────────────────────────────
-- Production's body, unchanged but for the one v4_8 check: a removed player
-- is refused before anything else is looked at (their name, whether the
-- league is full), so they are told the one true reason.
create or replace function public.join_league(p_code text, p_display_name text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_member text;
  v_league public.leagues%rowtype;
  v_existing public.league_members%rowtype;
  v_had boolean;
begin
  if v_uid is null then return null; end if;
  delete from public.league_join_tries where user_id = v_uid and tried_at < now() - interval '1 hour';
  if (select count(*) from public.league_join_tries where user_id = v_uid) >= 30 then
    return jsonb_build_object('error', 'rate_limited');
  end if;
  insert into public.league_join_tries (user_id) values (v_uid);
  if v_code !~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$' then
    return jsonb_build_object('error', 'not_found');
  end if;
  select * into v_league from public.leagues where code = v_code;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  -- v4_8: removed by the owner, and not let back in yet.
  if exists (select 1 from public.league_members lm
             where lm.league_id = v_league.id and lm.user_id = v_uid and lm.removed_at is not null) then
    return jsonb_build_object('error', 'removed');
  end if;
  v_member := public._league_clean_name(p_display_name, 22);
  if v_member is null then return jsonb_build_object('error', 'bad_display_name'); end if;
  select * into v_existing from public.league_members
  where league_id = v_league.id and user_id = v_uid;
  v_had := found;
  if v_had and v_existing.left_at is null then
    return jsonb_build_object('id', v_league.id, 'code', v_league.code, 'name', v_league.name, 'seed', v_league.seed);
  end if;
  if (select count(*) from public.league_members lm where lm.league_id = v_league.id and lm.left_at is null) >= 1000 then
    return jsonb_build_object('error', 'full');
  end if;
  if (select count(*) from public.league_members lm where lm.user_id = v_uid and lm.left_at is null) >= 10 then
    return jsonb_build_object('error', 'too_many');
  end if;
  if v_had then
    update public.league_members set left_at = null, display_name = v_member
    where league_id = v_league.id and user_id = v_uid;
  else
    insert into public.league_members (league_id, user_id, display_name, joined_day)
    values (v_league.id, v_uid, v_member, public._league_today(v_league.tz));
  end if;
  return jsonb_build_object('id', v_league.id, 'code', v_league.code, 'name', v_league.name, 'seed', v_league.seed);
end;
$function$;

-- ── REPLACED: league_claim ──────────────────────────────────────────────────
-- Production's body, unchanged but for the column list of the membership
-- copy: removed_at and removed_by travel with the rows (v4_8). `ref` is NOT
-- copied: both rows exist for a moment and the ref is unique per league, so
-- the account's row takes a fresh one from the column's default.
create or replace function public.league_claim(p_token text)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_from uuid;
  v_n1 integer := 0;
  v_n2 integer := 0;
begin
  if v_uid is null or p_token is null or char_length(p_token) <> 64 then return 0; end if;
  delete from public.league_claims
  where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') and expires_at > now()
  returning from_user into v_from;
  if v_from is null or v_from = v_uid then return 0; end if;
  if not exists (select 1 from auth.users u where u.id = v_from and u.is_anonymous is true) then
    return 0;
  end if;
  insert into public.league_members (league_id, user_id, display_name, joined_at, joined_day, left_at, seen_week, removed_at, removed_by)
  select lm.league_id, v_uid, lm.display_name, lm.joined_at, lm.joined_day, lm.left_at, lm.seen_week, lm.removed_at, lm.removed_by
  from public.league_members lm where lm.user_id = v_from
  on conflict (league_id, user_id) do nothing;
  get diagnostics v_n1 = row_count;
  delete from public.league_members where user_id = v_from;
  insert into public.league_results (user_id, game, edition, day_index, bucket, won, points, recorded_at)
  select v_uid, lr.game, lr.edition, lr.day_index, lr.bucket, lr.won, lr.points, lr.recorded_at
  from public.league_results lr where lr.user_id = v_from
  on conflict (user_id, game, edition) do nothing;
  get diagnostics v_n2 = row_count;
  delete from public.league_results where user_id = v_from;
  update public.leagues set owner_id = v_uid where owner_id = v_from;
  update public.league_weeks
     set standings = replace(standings::text, v_from::text, v_uid::text)::jsonb
   where standings::text like '%' || v_from::text || '%';
  return v_n1 + v_n2;
end;
$function$;

-- ── NEW: get_league_members (owner) ─────────────────────────────────────────
-- Every current member (a big table is trimmed, so the owner's list cannot be
-- built from it) and every blocked player.
--   { members: [{ ref, name, is_owner, is_me, reports }], blocked: [{ ref, name, removed_at }] }
--   | { error: 'not_owner' } | null (signed out)
-- reports: how many members have reported the name the player has now.
create or replace function public.get_league_members(p_league_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return null; end if;
  if not public._league_is_owner(p_league_id, v_uid) then return jsonb_build_object('error', 'not_owner'); end if;
  return jsonb_build_object(
    'members', coalesce((
      select jsonb_agg(jsonb_build_object(
          'ref', lm.ref,
          'name', lm.display_name,
          'is_owner', lm.user_id = l.owner_id,
          'is_me', lm.user_id = v_uid,
          'reports', (select count(distinct r.reporter_id)::int from public.league_name_reports r
                       where r.league_id = lm.league_id and r.reported_id = lm.user_id
                         and r.reported_name = lm.display_name)
        ) order by lower(lm.display_name), lm.joined_at)
      from public.league_members lm
      join public.leagues l on l.id = lm.league_id
      where lm.league_id = p_league_id and lm.left_at is null), '[]'::jsonb),
    'blocked', coalesce((
      select jsonb_agg(jsonb_build_object('ref', lm.ref, 'name', lm.display_name, 'removed_at', lm.removed_at)
        order by lm.removed_at desc)
      from public.league_members lm
      where lm.league_id = p_league_id and lm.removed_at is not null), '[]'::jsonb)
  );
end;
$function$;

-- ── NEW: remove_league_member (owner) ───────────────────────────────────────
-- Off this week's table (left_at, as leaving does) and blocked from joining
-- again (removed_at) until unblock_league_member. The row stays, and a week
-- already final keeps its stored table, so past weeks keep the player.
--   { ok: true } | { error: 'not_owner' | 'not_found' | 'owner' } | null
create or replace function public.remove_league_member(p_league_id uuid, p_ref text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_target public.league_members%rowtype;
begin
  if v_uid is null then return null; end if;
  if not public._league_is_owner(p_league_id, v_uid) then return jsonb_build_object('error', 'not_owner'); end if;
  select * into v_target from public.league_members
  where league_id = p_league_id and ref = upper(btrim(coalesce(p_ref, '')));
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  if v_target.user_id = v_uid then return jsonb_build_object('error', 'owner'); end if;
  if v_target.removed_at is not null then return jsonb_build_object('ok', true); end if;
  update public.league_members
     set left_at = coalesce(left_at, now()), removed_at = now(), removed_by = v_uid
   where league_id = p_league_id and user_id = v_target.user_id;
  return jsonb_build_object('ok', true);
end;
$function$;

-- ── NEW: unblock_league_member (owner) ──────────────────────────────────────
-- Lets a removed player join again with the code. It does not put them back.
--   { ok: true } | { error: 'not_owner' | 'not_found' } | null
create or replace function public.unblock_league_member(p_league_id uuid, p_ref text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return null; end if;
  if not public._league_is_owner(p_league_id, v_uid) then return jsonb_build_object('error', 'not_owner'); end if;
  perform 1 from public.league_members
  where league_id = p_league_id and ref = upper(btrim(coalesce(p_ref, '')));
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  update public.league_members set removed_at = null, removed_by = null
  where league_id = p_league_id and ref = upper(btrim(coalesce(p_ref, '')));
  return jsonb_build_object('ok', true);
end;
$function$;

-- ── NEW: reset_league_member_name (owner) ───────────────────────────────────
-- The name becomes "Player 7KQ2" at once; the player can pick a new one, which
-- passes the same profanity screen as every name (set_league_display_name).
--   { ok: true, name } | { error: 'not_owner' | 'not_found' } | null
create or replace function public.reset_league_member_name(p_league_id uuid, p_ref text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_user uuid;
  v_name text;
begin
  if v_uid is null then return null; end if;
  if not public._league_is_owner(p_league_id, v_uid) then return jsonb_build_object('error', 'not_owner'); end if;
  select user_id into v_user from public.league_members
  where league_id = p_league_id and ref = upper(btrim(coalesce(p_ref, ''))) and left_at is null;
  if v_user is null then return jsonb_build_object('error', 'not_found'); end if;
  v_name := public._league_reset_name(p_league_id, v_user);
  if v_name is null then return jsonb_build_object('error', 'not_found'); end if;
  return jsonb_build_object('ok', true, 'name', v_name);
end;
$function$;

-- ── NEW: report_league_name (any member) ────────────────────────────────────
-- Members never see refs, so a row is pointed at by what they see: its place
-- in this week's table (`pos` from get_league_table) and the name it shows.
-- The server re-reads this week's table: the player at that place must still
-- show that name and still be in the league. If the table has moved since, the
-- one current member showing that name is taken instead; two or more, or none:
-- not_found. Nobody can report themselves.
-- At most one report per reporter per member per name (a repeat is a quiet ok),
-- and 10 a day per reporter across all leagues. When 3 different members WHO
-- COUNT have reported the name a player has now, it is reset as the owner's
-- reset does. A member counts when signed in (auth.users.is_anonymous is not
-- true) and in the league since before today (joined_day < the league's today);
-- anyone else's report is kept, and shown to the owner, but resets nothing.
-- The league owner's name is never reset by reports (round 2).
--   { ok: true } | { error: 'not_member' | 'not_found' | 'self' | 'rate_limited' } | null
create or replace function public.report_league_name(p_league_id uuid, p_pos integer, p_name text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_league public.leagues%rowtype;
  v_week integer;
  v_rows jsonb;
  v_target uuid;
  v_n integer;
  v_count integer;
  v_joined integer;
  v_counts boolean;
begin
  if v_uid is null then return null; end if;
  select joined_day into v_joined from public.league_members
  where league_id = p_league_id and user_id = v_uid and left_at is null;
  if not found then
    return jsonb_build_object('error', 'not_member');
  end if;
  if v_name = '' or char_length(v_name) > 22 then return jsonb_build_object('error', 'not_found'); end if;
  if (select count(*) from public.league_name_reports
      where reporter_id = v_uid and created_at > now() - interval '24 hours') >= 10 then
    return jsonb_build_object('error', 'rate_limited');
  end if;
  select * into v_league from public.leagues where id = p_league_id;
  v_week := public._league_week_start(public._league_today(v_league.tz));
  -- Round 2: does this reporter count toward the automatic reset?
  v_counts := v_joined < public._league_today(v_league.tz)
    and exists (select 1 from auth.users u where u.id = v_uid and u.is_anonymous is not true);
  v_rows := case when public._league_is_final(p_league_id, v_week)
                 then public._league_final_rows(p_league_id, v_week)
                 else public._league_standings(p_league_id, v_week) end;
  select (x.e ->> 'uid')::uuid into v_target
  from jsonb_array_elements(coalesce(v_rows, '[]'::jsonb)) with ordinality as x(e, o)
  where x.o = p_pos and x.e ->> 'name' = v_name
  limit 1;
  if v_target is not null and not exists (
       select 1 from public.league_members
        where league_id = p_league_id and user_id = v_target and left_at is null and display_name = v_name) then
    v_target := null;
  end if;
  if v_target is null then
    select count(*), min(user_id::text)::uuid into v_n, v_target
    from public.league_members
    where league_id = p_league_id and left_at is null and display_name = v_name and user_id <> v_uid;
    if v_n <> 1 then return jsonb_build_object('error', 'not_found'); end if;
  end if;
  if v_target = v_uid then return jsonb_build_object('error', 'self'); end if;
  insert into public.league_name_reports (league_id, reported_id, reporter_id, reported_name, counts)
  values (p_league_id, v_target, v_uid, v_name, v_counts)
  on conflict (league_id, reported_id, reporter_id, reported_name) do nothing;
  select count(distinct reporter_id) into v_count from public.league_name_reports
  where league_id = p_league_id and reported_id = v_target and reported_name = v_name and counts;
  -- Round 2: never the owner's name, and only reporters who count.
  if v_count >= 3 and v_target is distinct from v_league.owner_id then
    perform public._league_reset_name(p_league_id, v_target);
  end if;
  return jsonb_build_object('ok', true);
end;
$function$;

-- ── NEW: rotate_league_code (owner) ─────────────────────────────────────────
-- A new random code, made exactly as create_league makes one (same alphabet,
-- same bytes, same retry on a clash), so every old link and the old code stop
-- opening the league. Members already in stay in. At most 5 a day per league.
-- The league's WORD, if it has one, is NOT changed: words are set by HQ in SQL,
-- and league_for_word answers whatever the code is now.
--   { code } | { error: 'not_owner' | 'rate_limited' } | null
create or replace function public.rotate_league_code(p_league_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_alpha constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  v_old text;
  v_bytes bytea;
  v_code text;
  v_try integer := 0;
  v_idx integer[] := array[0,1,2,3,4,5,7,9];
  i integer;
begin
  if v_uid is null then return null; end if;
  if not public._league_is_owner(p_league_id, v_uid) then return jsonb_build_object('error', 'not_owner'); end if;
  select code into v_old from public.leagues where id = p_league_id for update;
  if (select count(*) from public.league_code_rotations
      where league_id = p_league_id and rotated_at > now() - interval '24 hours') >= 5 then
    return jsonb_build_object('error', 'rate_limited');
  end if;
  loop
    v_try := v_try + 1;
    v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    v_code := '';
    foreach i in array v_idx loop
      v_code := v_code || substr(v_alpha, (get_byte(v_bytes, i) % 31) + 1, 1);
    end loop;
    begin
      update public.leagues set code = v_code where id = p_league_id;
      exit;
    exception when unique_violation then
      if v_try >= 8 then raise; end if;
    end;
  end loop;
  insert into public.league_code_rotations (league_id, old_code, rotated_by) values (p_league_id, v_old, v_uid);
  return jsonb_build_object('code', v_code);
end;
$function$;

-- ── GRANTS ──────────────────────────────────────────────────────────────────

-- Helpers: no grants at all.
revoke all on function public._league_new_ref()                  from public, anon, authenticated;
revoke all on function public._league_is_owner(uuid, uuid)        from public, anon, authenticated;
revoke all on function public._league_neutral_name(text)          from public, anon, authenticated;
revoke all on function public._league_reset_name(uuid, uuid)      from public, anon, authenticated;

-- Replaced client functions: authenticated only, as they are live.
revoke all on function public.get_league_table(uuid, integer, boolean) from anon;
grant execute on function public.get_league_table(uuid, integer, boolean) to authenticated;
revoke all on function public.get_league_table(uuid, integer, boolean) from public;

revoke all on function public.join_league(text, text) from anon;
grant execute on function public.join_league(text, text) to authenticated;
revoke all on function public.join_league(text, text) from public;

revoke all on function public.league_claim(text) from anon;
grant execute on function public.league_claim(text) to authenticated;
revoke all on function public.league_claim(text) from public;

-- New client functions: authenticated only, and the revoke from public last.
revoke all on function public.get_league_members(uuid) from anon;
grant execute on function public.get_league_members(uuid) to authenticated;
revoke all on function public.get_league_members(uuid) from public;

revoke all on function public.remove_league_member(uuid, text) from anon;
grant execute on function public.remove_league_member(uuid, text) to authenticated;
revoke all on function public.remove_league_member(uuid, text) from public;

revoke all on function public.unblock_league_member(uuid, text) from anon;
grant execute on function public.unblock_league_member(uuid, text) to authenticated;
revoke all on function public.unblock_league_member(uuid, text) from public;

revoke all on function public.reset_league_member_name(uuid, text) from anon;
grant execute on function public.reset_league_member_name(uuid, text) to authenticated;
revoke all on function public.reset_league_member_name(uuid, text) from public;

revoke all on function public.report_league_name(uuid, integer, text) from anon;
grant execute on function public.report_league_name(uuid, integer, text) to authenticated;
revoke all on function public.report_league_name(uuid, integer, text) from public;

revoke all on function public.rotate_league_code(uuid) from anon;
grant execute on function public.rotate_league_code(uuid) to authenticated;
revoke all on function public.rotate_league_code(uuid) from public;
