-- v4_5_install_rows_never_dropped: a creator's install is not lost to the
-- funnel's hourly cap (9 Dec 2026, the independent bug hunt of 1.9.3).
--
-- record_funnel_event stops writing, without an error, once 3,000 funnel rows
-- have been written in the last hour (v1_6_funnel_anon_native_and_rate_cap).
-- For page counts that is right: one missing row changes nothing. An
-- 'install-referrer' row is different. The Android app sends it once per
-- install (src/lib/installReferrer.js), the answer carries no error, so the
-- app marks the install as reported and never sends it again, and the
-- creator's page (partner_stats, v4_4) is one install short for good. The hour
-- that would reach the cap is the hour a creator's post lands, the hour the
-- installs are theirs. Busiest hour in the 30 days to 9 Dec 2026: 207 rows.
--
-- So 'install-referrer' rows get a cap of their own, and neither kind counts
-- against the other:
--   install-referrer   up to 2,000 an hour (ten times the busiest hour of ALL
--                      events so far), counted among themselves
--   everything else    up to 3,000 an hour as before, install rows left out
-- Nothing else changes: the same four arguments and defaults, the same 64 and
-- 2,000 character limits, the same columns written, p_anon as before.
--
-- This does NOT make an install row trustworthy. The function is granted to
-- anon and takes any src, so a row can be written by anyone with the public
-- key; what a creator is paid on is a decision for Alex, not for this file.
--
-- The body below is the live one (pg_get_functiondef, read 9 Dec 2026) with
-- the one `if` changed. Written, NOT applied. HQ applies it. Until then the
-- live function behaves as described in the first paragraph.

create or replace function public.record_funnel_event(
  p_event text,
  p_meta jsonb default null::jsonb,
  p_visitor uuid default null::uuid,
  p_anon boolean default false
)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if p_event is null or length(p_event) = 0 or length(p_event) > 64 then
    return;
  end if;
  if p_meta is not null and length(p_meta::text) > 2000 then
    p_meta := null;
  end if;

  if p_event = 'install-referrer' then
    if (select count(*) from public.funnel_events
          where event = 'install-referrer'
            and created_at > now() - interval '1 hour') >= 2000 then
      return;
    end if;
  elsif (select count(*) from public.funnel_events
           where event <> 'install-referrer'
             and created_at > now() - interval '1 hour') >= 3000 then
    return;
  end if;

  insert into public.funnel_events (event, meta, visitor_id, user_id)
  values (
    left(p_event, 64),
    p_meta,
    case when p_anon then null else p_visitor end,
    case when p_anon then null else auth.uid() end
  );
end;
$function$;

-- As it is live: signed-out visitors and players both record. The revoke from public last.
grant execute on function public.record_funnel_event(text, jsonb, uuid, boolean) to anon, authenticated;
revoke execute on function public.record_funnel_event(text, jsonb, uuid, boolean) from public;
