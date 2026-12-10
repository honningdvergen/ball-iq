-- v4_7_league_word_in_table (10 Dec 2026, Alex: "Yes, add it").
-- get_league_table's meta now carries the league's word (v4_6), so the invite
-- sheet a member opens prints HALVERTON big with the code under it. Read-only.
-- The body is production's own (pg_proc.prosrc read 10 Dec 2026 ~22:00 Oslo,
-- which differs from the repo snapshot), unchanged but for the one 'word'
-- line. A league with no word sends null and the sheet prints the code.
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

grant execute on function public.get_league_table(uuid, integer, boolean) to authenticated;
revoke all on function public.get_league_table(uuid, integer, boolean) from public, anon;
