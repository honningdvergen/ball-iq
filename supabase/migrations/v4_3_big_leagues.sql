-- v4_3_big_leagues — a mates' league may hold up to 1,000 players (9 Dec 2026).
--
-- WRITTEN, NOT YET APPLIED. HQ applies it after review (brief:
-- ball-iq-audit/2026-12-09/leagues/BRIEF-big-leagues.md; Alex, 9 Dec: "Yes, build both").
-- Every body below starts from the LIVE definition (pg_get_functiondef, read
-- 9 Dec 2026), which is identical to supabase/prod-snapshot/functions.sql.
--
-- What it changes, and nothing else:
--   1. _league_standings: the same rows for the same data, without the
--      per-member correlated subqueries. Points, tens, days, the Monday to
--      Thursday points and the seven day totals come from ONE grouped pass
--      (each member left-joined to the week's results, one index probe each);
--      "tied" is a window count over the rank; te and s (one row each) are
--      materialized, so they are worked out once. The old body was quadratic
--      in the members (each scanned the week's results eleven times, every
--      row counted every row for "tied") and its plan worked te out again for
--      every pair of rows. In a read-only harness on production (synthetic
--      members and results in CTEs, no indexes, nested loops off) 200 members
--      took 1.1 s with the old body and 14 ms with the new; at 1,000 the old
--      body did not finish in 30 s and the new took 73 ms. Order, ranks, ties
--      and labels unchanged, the label text word for word. Proof, same
--      harness (build report, 9 Dec 2026): old and new bodies on 71 synthetic
--      weeks of 1 to 200 members and on all 576 real league-weeks (64
--      leagues, nine weeks each), identical jsonb and text every time; at
--      1,000 members (two weeks) identical against the old body with te and s
--      marked materialized, its only change, as unhinted it does not finish.
--   2. get_league_table gains p_trim boolean default false (the old
--      two-argument function is dropped and the three-argument one made, so
--      PostgREST never sees two). A caller that leaves it out, as every client
--      up to and including 1.9.2 does, gets every row exactly as before. With
--      p_trim true, a table of more than 50 rows goes out TRIMMED: the first
--      10 rows, plus the caller's own row and the rows directly above and
--      below it, in the table's order, each with its true rank. (Untrimmed,
--      1.9.2 would print "298th of 13" and lose the spoon: the build report of
--      9 Dec 2026.) Three top-level fields are added for every call: members
--      (the full table's length), trimmed (whether rows were left out) and
--      my_pos (the caller's 1-based place in the full order, null when not in
--      it). No client passes p_trim yet: the screen that reads it waits for
--      Alex. The stored final in league_weeks, _league_standings and
--      get_my_leagues stay whole: the Home card's count, place and leader and
--      last week's winners are read from the full rows.
--   3. record_league_result: the global throttle (5,000 results an hour across
--      everyone) is replaced by a per-player one: 20 an hour. A null answer is
--      a result lost for good (the client marks it sent), so one big league's
--      players finishing together must never trip a limit meant for abuse.
--      One account can write at most 15 rows in any hour anyway: the primary
--      key allows one row per game and edition, an edition is live for 50
--      hours, so at most three editions of each of the five games are live
--      within any hour. 20 can never stop an honest player and still bounds an
--      automated one. A global backstop stays, at 50,000 an hour: ten leagues
--      of 1,000 all playing all five games inside one hour.
--   4. join_league (LAST, after the rewrite): a league holds 1,000 active
--      members, not 20. One player is still in at most 10 leagues.
-- No new table, no new index (the plans need league_members' primary key
-- (league_id, user_id) and league_results_user_day_idx (user_id, day_index),
-- both already there), no change to scoring, the week, the whistle, the early
-- final or any stored final.
--
-- After applying: run get_advisors (security) and report anything new; anon
-- must still hold zero table grants and no new function grant; one version of
-- each function; refresh supabase/prod-snapshot/ (functions.sql already
-- carries these bodies). Grants: each function's are restated straight after
-- it, exactly as they are live (has_function_privilege, read 9 Dec 2026);
-- create or replace keeps them anyway.

-- 1. The week's table, the same rows from one grouped pass.
create or replace function public._league_standings(p_league_id uuid, p_week_start integer)
returns jsonb
language plpgsql stable set search_path to 'public'
as $function$
declare
  v_whistle timestamptz := public._league_whistle(p_league_id, p_week_start);
  v_out jsonb;
begin
  if v_whistle is null then return '[]'::jsonb; end if;
  with m as (
    select lm.user_id, lm.display_name, lm.joined_at, lm.joined_day
    from public.league_members lm
    where lm.league_id = p_league_id
      and lm.joined_at < v_whistle
      and lm.joined_day <= p_week_start + 6
      and (lm.left_at is null or lm.left_at >= v_whistle)
  ),
  -- One pass: each member with the week's results that count (from the day
  -- they joined, recorded before the whistle), grouped by member. A member
  -- with none keeps one row of nulls, so 0 points, 0 tens, 0 days and seven
  -- empty days, as before. The join is one index probe per member on
  -- league_results (user_id, day_index); nothing is scanned once per member.
  agg as (
    select m.user_id, m.display_name, m.joined_at, m.joined_day,
      coalesce(sum(lr.points), 0)::int as points,
      (count(*) filter (where lr.points = 10))::int as tens,
      count(distinct lr.day_index)::int as days,
      coalesce(sum(lr.points) filter (where lr.day_index <= p_week_start + 3), 0)::int as early,
      jsonb_build_array(
        (sum(lr.points) filter (where lr.day_index = p_week_start))::int,
        (sum(lr.points) filter (where lr.day_index = p_week_start + 1))::int,
        (sum(lr.points) filter (where lr.day_index = p_week_start + 2))::int,
        (sum(lr.points) filter (where lr.day_index = p_week_start + 3))::int,
        (sum(lr.points) filter (where lr.day_index = p_week_start + 4))::int,
        (sum(lr.points) filter (where lr.day_index = p_week_start + 5))::int,
        (sum(lr.points) filter (where lr.day_index = p_week_start + 6))::int
      ) as per_day
    from m
    left join public.league_results lr
      on lr.user_id = m.user_id
     and lr.day_index between p_week_start and p_week_start + 6
     and lr.day_index >= m.joined_day
     and lr.recorded_at < v_whistle
    group by m.user_id, m.display_name, m.joined_at, m.joined_day
  ),
  ranked as (
    select agg.*,
      rank() over (order by agg.points desc, agg.tens desc, agg.days desc) as rnk
    from agg
  ),
  placed as (
    select ranked.*, count(*) over (partition by ranked.rnk) as rnk_n
    from ranked
  ),
  -- te and s are one row each, worked out once: left to the planner, a
  -- cross join could work them out again for every row (seen in the old
  -- body's plan: once per row, and te once per row of that).
  te as materialized (
    select max(ranked.early) as top_early from ranked
  ),
  s as materialized (
    select
      count(*) filter (where ranked.points > 0) as scorers,
      min(ranked.points) filter (where ranked.points > 0) as low,
      max(ranked.points) as high,
      max(te.top_early) as top_early,
      count(*) filter (where ranked.early = te.top_early) as top_early_n
    from ranked cross join te
  )
  select jsonb_agg(jsonb_build_object(
      'uid', placed.user_id,
      'rank', placed.rnk,
      'tied', placed.rnk_n > 1,
      'name', placed.display_name,
      'points', placed.points,
      'tens', placed.tens,
      'days', placed.days,
      'per_day', placed.per_day,
      'joined_day', placed.joined_day,
      'labels', to_jsonb(array_remove(array[
        case when placed.rnk = 1 and placed.points > 0 then 'crown' end,
        case when s.scorers >= 3 and placed.points > 0 and placed.points = s.low and s.low < s.high then 'spoon' end,
        case when s.scorers >= 4 and placed.rnk > 3 and s.top_early > 0 and s.top_early_n = 1
              and placed.early = s.top_early then 'bottled' end,
        case when placed.days = 0 and placed.joined_day <= p_week_start + 3 then 'ghost' end
      ]::text[], null))
    ) order by placed.rnk, placed.joined_at)
  into v_out
  from placed cross join s;
  return coalesce(v_out, '[]'::jsonb);
end;
$function$;
-- The helper is granted to nobody, as it is live.
revoke all on function public._league_standings(uuid, integer) from public, anon, authenticated;

-- 2. The table for one week; trimmed past 50 rows only when asked (p_trim).
--    Members only; never another member's user id. Unchanged otherwise. The
--    old signature goes first, so there is one get_league_table, not two.
drop function if exists public.get_league_table(uuid, integer);
create or replace function public.get_league_table(p_league_id uuid, p_week_start integer default null, p_trim boolean default false)
returns jsonb
language plpgsql security definer set search_path to 'public'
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
  -- Asked for (p_trim) and big, a table goes out trimmed (v4_3): the first 10
  -- rows, and the caller's own row with the one above and the one below, in
  -- the table's order, each with its true rank. Otherwise whole, as before.
  v_n := jsonb_array_length(v_rows);
  select x.o into v_pos
  from jsonb_array_elements(v_rows) with ordinality as x(e, o)
  where x.e ->> 'uid' = v_uid::text
  limit 1;
  v_trimmed := coalesce(p_trim, false) and v_n > 50;
  if v_trimmed then
    select coalesce(jsonb_agg(x.e order by x.o), '[]'::jsonb) into v_rows
    from jsonb_array_elements(v_rows) with ordinality as x(e, o)
    where x.o <= 10 or x.o between v_pos - 1 and v_pos + 1;
  end if;
  -- Last week's one line, from its stored final.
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
      'tz', v_league.tz,
      'seed', v_league.seed,
      'week_start', v_week,
      'today', v_today,
      'whistle', public._league_whistle(p_league_id, v_week),
      'is_final', v_final,
      'is_owner', v_league.owner_id = v_uid,
      'my_joined_day', v_member.joined_day,
      'my_name', v_member.display_name
    ),
    'rows', public._league_public_rows(v_rows, v_uid, v_final),
    'last_week', v_last,
    'members', v_n,
    'trimmed', v_trimmed,
    'my_pos', v_pos
  );
end;
$function$;
-- Authenticated only, as the two-argument one was live; the revoke from public last.
revoke all on function public.get_league_table(uuid, integer, boolean) from anon;
grant execute on function public.get_league_table(uuid, integer, boolean) to authenticated;
revoke all on function public.get_league_table(uuid, integer, boolean) from public;

-- 3. The only write of a result: a per-player limit in place of the global one.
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
  -- Per player (v4_3): 20 an hour. One account can write at most 15 rows in
  -- any hour (one per game and edition, three editions of each game live
  -- within an hour), so this never stops an honest player.
  if (select count(*) from public.league_results lr
      where lr.user_id = v_uid and lr.recorded_at > now() - interval '1 hour') >= 20 then
    return null;
  end if;
  -- Backstop for many accounts at once: ten leagues of 1,000 playing all five
  -- games inside one hour.
  if (select count(*) from public.league_results where recorded_at > now() - interval '1 hour') >= 50000 then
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
-- Authenticated only, as it is live; the revoke from public last.
revoke all on function public.record_league_result(text, integer, integer, boolean) from anon;
grant execute on function public.record_league_result(text, integer, integer, boolean) to authenticated;
revoke all on function public.record_league_result(text, integer, integer, boolean) from public;

-- 4. LAST: join by code, up to 1,000 active members (was 20). Unchanged otherwise.
-- Returns {id, code, name, seed} or {error: rate_limited | not_found | bad_display_name | full | too_many}.
create or replace function public.join_league(p_code text, p_display_name text)
returns jsonb
language plpgsql security definer set search_path to 'public'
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
    -- Rejoining clears left_at; the original join day stands.
    update public.league_members set left_at = null, display_name = v_member
    where league_id = v_league.id and user_id = v_uid;
  else
    insert into public.league_members (league_id, user_id, display_name, joined_day)
    values (v_league.id, v_uid, v_member, public._league_today(v_league.tz));
  end if;
  return jsonb_build_object('id', v_league.id, 'code', v_league.code, 'name', v_league.name, 'seed', v_league.seed);
end;
$function$;
-- Authenticated only, as it is live; the revoke from public last.
revoke all on function public.join_league(text, text) from anon;
grant execute on function public.join_league(text, text) to authenticated;
revoke all on function public.join_league(text, text) from public;
