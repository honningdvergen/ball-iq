-- v4_4_partner_installs_live: the partner page counts Android installs live
-- (9 Dec 2026, brief ball-iq-audit/2026-12-09/outreach/BRIEF-1.9.3-install-counting.md).
--
-- Alex: "that we don't show them less than they are actually getting".
-- Apple's campaign count needs at least 5 installs and only counts within a
-- day of the tap; Play Console folds small sources into "Other" and is days
-- late. From 1.9.3 the Android app reads the Play Install Referrer the first
-- time it opens and, when the install came from a creator's link, writes one
-- 'install-referrer' row to funnel_events with meta { src, platform } through
-- record_funnel_event (anonymous: p_anon, no visitor id, no account id).
--
-- partner_stats(text) gains app_installs:
--   android  rows with this partner's src since the partner's start
--   days     the same per London day, newest first
--   since    the London day of the first 'install-referrer' row from ANY
--            partner, or null while no phone has sent one: the page says
--            "not counting yet" rather than print a 0 that only means the
--            update is not out.
-- Everything else in the answer is unchanged.
--
-- record_funnel_event needs no change: it takes any event name of 1 to 64
-- characters (live definition read 9 Dec 2026, no allow-list).
--
-- Written, NOT applied. HQ applies it. Until then api/partner.js finds no
-- app_installs key and says the app's count is not in yet.

create or replace function public.partner_stats(p_token text)
returns jsonb
language plpgsql stable security definer set search_path to 'public'
as $function$
declare
  v_p public.partners;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{32,64}$' then return null; end if;
  select * into v_p from public.partners
  where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  if not found then return null; end if;

  return (
    with taps as (
      select (fe.created_at at time zone 'Europe/London')::date as day,
             coalesce(fe.meta ->> 'platform', 'web') as platform
      from public.funnel_events fe
      where fe.event = 'get-click'
        and fe.meta ->> 'src' = v_p.src
        and coalesce(fe.meta ->> 'bot', 'false') <> 'true'
        and fe.created_at >= v_p.starts_at
    ),
    days as (
      select day,
             count(*) filter (where platform = 'ios')::int as ios,
             count(*) filter (where platform = 'android')::int as android,
             count(*) filter (where platform not in ('ios', 'android'))::int as other
      from taps group by day
    ),
    app as (
      select (fe.created_at at time zone 'Europe/London')::date as day
      from public.funnel_events fe
      where fe.event = 'install-referrer'
        and fe.meta ->> 'src' = v_p.src
        and fe.meta ->> 'platform' = 'android'
        and fe.created_at >= v_p.starts_at
    )
    select jsonb_build_object(
      'name', v_p.name,
      'src', v_p.src,
      'since', (v_p.starts_at at time zone 'Europe/London')::date,
      'read_at', now(),
      'taps', jsonb_build_object(
        'ios', (select count(*) from taps where platform = 'ios'),
        'android', (select count(*) from taps where platform = 'android'),
        'other', (select count(*) from taps where platform not in ('ios', 'android'))
      ),
      'days', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'ios', ios, 'android', android, 'other', other) order by day desc) from days), '[]'::jsonb),
      'installs', coalesce((
        select jsonb_agg(jsonb_build_object('week_start', pi.week_start, 'ios', pi.ios, 'android', pi.android, 'read_at', pi.read_at) order by pi.week_start desc)
        from public.partner_installs pi where pi.partner_id = v_p.id
      ), '[]'::jsonb),
      'app_installs', jsonb_build_object(
        'android', (select count(*) from app),
        'days', coalesce((select jsonb_agg(jsonb_build_object('day', d.day, 'android', d.n) order by d.day desc)
                          from (select day, count(*)::int as n from app group by day) d), '[]'::jsonb),
        'since', (select (min(fe.created_at) at time zone 'Europe/London')::date
                  from public.funnel_events fe where fe.event = 'install-referrer')
      )
    )
  );
end;
$function$;

grant execute on function public.partner_stats(text) to anon, authenticated;
revoke all on function public.partner_stats(text) from public;
