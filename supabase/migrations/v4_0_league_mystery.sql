-- v4_0_league_mystery — Mystery Player scores in Mates' leagues, from Monday 7 Dec 2026.
--
-- APPLIED to production by HQ on 2 Dec 2026 (~19:25 Oslo), after review, PGlite tests and the gate. Written for build 208 (HQ's brief
-- ball-iq-audit/2026-12-02/league/MYSTERY-SCORING-BRIEF.md; Alex: "Yes, both").
-- HQ applies it to production after review, BEFORE the app code that sends
-- 'mystery' is pushed. The order is safe either way: the functions it replaces
-- answer null to a 'mystery' result, and the client drops a null.
--
-- What it changes, and nothing else:
--   1. league_results.game may be 'mystery'.
--   2. _league_day_index: Mystery Player's edition -> day. Mystery #1 is day
--      20668 (src/lib/mysteryPlayer.js MYSTERY_ANCHOR_DAY), so day = edition + 20667,
--      the same anchor as the Trail's.
--   3. _league_points: 'mystery' on the Footle and Trail formula. bucket = the
--      guesses a solve took: 1 -> 10 ... 6 or more -> 5; a give-up -> 1.
--   4. record_league_result: accepts 'mystery'; its bucket is capped at 30 (the
--      game has no guess limit; the client clamps a longer solve to 30, which
--      scores 5 as any solve from 6 guesses does; 30 is also the column's own
--      check). And a START GUARD: a mystery result for a puzzle before Monday
--      7 Dec 2026 (day 20794) is refused, so the week of 30 Nov stays on four
--      games for everyone. The client asks the same question of the same number
--      (src/lib/leagueResults.js MYSTERY_LEAGUE_FROM_DAY, mysteryScoresOn).
-- No new table, no change to ties, the cutoff, the whistle, or any other game.
-- Every body below is v3_0_mates_leagues.sql's (identical to
-- supabase/prod-snapshot/functions.sql) with only the mystery lines added.
--
--   5. _league_is_final (added by HQ on review, 2 Dec): the early Sunday final
--      waits for FIVE distinct games from the week whose Sunday is 13 Dec 2026
--      (day 20800, the first Sunday at or after day 20794) on. With four, a
--      member who had played four could freeze the week before their fifth and
--      lose its points. Sundays before that keep four. Body otherwise identical
--      to production's (read with pg_get_functiondef on 2 Dec).
--
-- After applying: run get_advisors (security) and report anything new; anon must
-- still hold zero table grants and no new function grant; one version of each
-- function; refresh supabase/prod-snapshot/.

-- 1. The game check. It was written inline in v3_0 (no name given), so it is
--    dropped by what it checks, not by a guessed name.
do $$
declare
  v_name text;
begin
  for v_name in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.league_results'::regclass
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) like '%game%'
      and pg_get_constraintdef(c.oid) like '%footle%'
  loop
    execute format('alter table public.league_results drop constraint %I', v_name);
  end loop;
end
$$;
alter table public.league_results
  add constraint league_results_game_check
  check (game in ('footle','daily7','trail','top10','mystery'));

-- 2. Edition -> the puzzle's day index.
create or replace function public._league_day_index(p_game text, p_edition integer)
returns integer
language sql immutable set search_path to 'public'
as $function$
  select case p_game
    when 'footle' then p_edition + 20576
    when 'trail'  then p_edition + 20667
    when 'top10'  then p_edition + 20737
    when 'mystery' then p_edition + 20667
    when 'daily7' then p_edition
    else null
  end;
$function$;

-- 3. The fixed scale. Every played daily is worth 1 to 10.
--   footle   bucket = guesses when won: 1->10 ... 6->5; missed -> 1
--   trail    bucket = clubs used when won: 1->10 ... 6 or more -> 5; missed -> 1
--   mystery  bucket = guesses when won: 1->10 ... 6 or more -> 5; given up -> 1
--   daily7   bucket = score 0..7: 0 -> 1, otherwise score + 3
--   top10    bucket = names found 0..10: the number found, minimum 1
create or replace function public._league_points(p_game text, p_bucket integer, p_won boolean)
returns smallint
language sql immutable set search_path to 'public'
as $function$
  select (case
    when p_game in ('footle','trail','mystery') then
      case when p_won is not true or p_bucket is null or p_bucket < 1 then 1
           else greatest(5, 11 - p_bucket) end
    when p_game = 'daily7' then
      case when coalesce(p_bucket, 0) <= 0 then 1 else least(7, p_bucket) + 3 end
    when p_game = 'top10' then greatest(1, least(10, coalesce(p_bucket, 0)))
    else null
  end)::smallint;
$function$;

-- 4. The only write of a result.
create or replace function public.record_league_result(
  p_game text, p_edition integer, p_bucket integer, p_won boolean
) returns smallint
language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_day integer;
  v_now double precision := extract(epoch from now());
  v_pts smallint;
begin
  if v_uid is null then return null; end if;
  if p_game is null or p_game not in ('footle','daily7','trail','top10','mystery') then return null; end if;
  if p_edition is null or p_edition < 0 or p_edition > 100000 then return null; end if;
  if p_bucket is null or p_bucket < 0 then return null; end if;
  if (p_game = 'footle' and p_bucket > 6) or (p_game = 'trail' and p_bucket > 30)
     or (p_game = 'daily7' and p_bucket > 7) or (p_game = 'top10' and p_bucket > 10)
     or (p_game = 'mystery' and p_bucket > 30) then
    return null;
  end if;
  v_day := public._league_day_index(p_game, p_edition);
  if v_day is null then return null; end if;
  -- Mystery Player scores from Monday 7 Dec 2026 (day 20794), never earlier.
  if p_game = 'mystery' and v_day < 20794 then return null; end if;
  -- Live somewhere on Earth: from UTC+14's midnight to UTC-12's end of the day.
  if v_now < v_day::double precision * 86400 - 14 * 3600
     or v_now > (v_day + 1)::double precision * 86400 + 12 * 3600 then
    return null;
  end if;
  select lr.points into v_pts from public.league_results lr
  where lr.user_id = v_uid and lr.game = p_game and lr.edition = p_edition;
  if found then return v_pts; end if;
  -- Global throttle, same posture as record_daily_result.
  if (select count(*) from public.league_results where recorded_at > now() - interval '1 hour') >= 5000 then
    return null;
  end if;
  insert into public.league_results (user_id, game, edition, day_index, bucket, won, points)
  values (v_uid, p_game, p_edition, v_day, p_bucket, coalesce(p_won, true),
          public._league_points(p_game, p_bucket, coalesce(p_won, true)))
  on conflict (user_id, game, edition) do nothing;
  select lr.points into v_pts from public.league_results lr
  where lr.user_id = v_uid and lr.game = p_game and lr.edition = p_edition;
  return v_pts;
end;
$function$;

-- 5. The early Sunday final: every member has played every scoring game today.
create or replace function public._league_is_final(p_league_id uuid, p_week_start integer)
returns boolean
language plpgsql stable set search_path to 'public'
as $function$
declare
  v_tz text;
  v_whistle timestamptz;
  v_sunday integer := p_week_start + 6;
begin
  select l.tz into v_tz from public.leagues l where l.id = p_league_id;
  if v_tz is null then return false; end if;
  v_whistle := public._league_whistle(p_league_id, p_week_start);
  if now() >= v_whistle then return true; end if;
  if public._league_today(v_tz) < v_sunday then return false; end if;
  return exists (
      select 1 from public.league_members lm
      where lm.league_id = p_league_id and lm.left_at is null and lm.joined_day <= v_sunday
    )
    and not exists (
      select 1 from public.league_members lm
      where lm.league_id = p_league_id and lm.left_at is null and lm.joined_day <= v_sunday
        and (select count(distinct lr.game) from public.league_results lr
             where lr.user_id = lm.user_id and lr.day_index = v_sunday and lr.recorded_at < v_whistle)
            < case when v_sunday >= 20794 then 5 else 4 end
    );
end;
$function$;

-- ── GRANTS, exactly as v3_0 left them ─────────────────────────────────────
-- create or replace keeps a function's grants, but they are restated so this
-- file says the whole truth. Helpers: nobody. The write: authenticated only,
-- the revoke from public last.
revoke all on function public._league_day_index(text, integer)              from public, anon, authenticated;
revoke all on function public._league_points(text, integer, boolean)        from public, anon, authenticated;
revoke all on function public._league_is_final(uuid, integer)               from public, anon, authenticated;

revoke all on function public.record_league_result(text, integer, integer, boolean) from anon;
grant execute on function public.record_league_result(text, integer, integer, boolean) to authenticated;
revoke all on function public.record_league_result(text, integer, integer, boolean) from public;
