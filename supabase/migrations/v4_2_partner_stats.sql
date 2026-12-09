-- v4_2_partner_stats: a private stats page for a creator who promotes Ball IQ
-- (9 Dec 2026, Alex: "would it be possible to have like a traceable link for
-- them too, so they can also like trace or track how many downloads they have
-- contributed to? … more transparent, like for both us and for them").
--
-- A partner gets two links:
--   balliq.app/<their slug>        the bio link: api/get.js with src=<slug>,
--                                  which sends each phone to its own store with
--                                  a campaign tag and writes one 'get-click'
--                                  row to funnel_events (already live).
--   balliq.app/partner/<token>     their private page (api/partner.js), which
--                                  calls partner_stats(token) below.
--
-- The token is random (32 bytes, base64url) and only its sha256 is stored, the
-- same way league claim tokens are (v3_0). Store install counts come from App
-- Store Connect and Play Console by hand, one row a week in partner_installs,
-- because neither store gives them to us live.
--
-- Counts only, never people: no row, name or id of any player leaves here.

create table public.partners (
  id         uuid primary key default gen_random_uuid(),
  src        text not null unique check (src ~ '^[a-z0-9-]{1,40}$'),
  name       text not null check (char_length(name) between 1 and 80),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  starts_at  timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.partners enable row level security;
revoke all on table public.partners from public, anon, authenticated;

create table public.partner_installs (
  partner_id uuid not null references public.partners (id) on delete cascade,
  week_start date not null,
  ios        integer check (ios >= 0),
  android    integer check (android >= 0),
  read_at    timestamptz not null default now(),
  primary key (partner_id, week_start)
);
alter table public.partner_installs enable row level security;
revoke all on table public.partner_installs from public, anon, authenticated;

-- What the partner page shows. Null for an unknown token (the page answers
-- 404). Taps are people tapping the link: link previews by chat apps and bots
-- (meta.bot = true) are left out, as are taps before the partner's start.
-- Days are London days (the creator's audience is mostly UK).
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
      ), '[]'::jsonb)
    )
  );
end;
$function$;

grant execute on function public.partner_stats(text) to anon, authenticated;
revoke all on function public.partner_stats(text) from public;
