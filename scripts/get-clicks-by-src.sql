-- ────────────────────────────────────────────────────────────────────────────
-- /get TAPS BY TAG, PER OSLO WEEK (the weekly attribution read)
--
-- What it answers: which bio link, story sticker or campaign sent people to
-- the store this week, and from which kind of phone. One row per tap is written
-- by api/get.js (event 'get-click', meta: src, platform, country, storefront,
-- bot) since 6 Dec 2026.
--
-- Tag scheme (growth sprint, 7 Dec 2026; HQ: links in bios and story stickers
-- only, never in posts):
--   <p>-bio            ig-bio tt-bio th-bio fb-bio x-bio yt-bio bs-bio
--   igs-<mmdd>-<slug>  one per Instagram Story link sticker
--   <campaign>-<p>     a campaign across platforms, e.g. boxing-ig
--   <x>-inapp          the in-app browser strip (src/components, inAppBrowser)
--
-- ⚠️ A TAP IS NOT AN INSTALL. Installs are read elsewhere: Play Console by
--   utm_source (Android), App Analytics > Campaigns by ct (iPhone; Apple hides
--   a campaign below 5 first-time downloads in the range, so per-story tags
--   rarely show there), and new native app-day rows (age bucket 0) for the
--   total. Bots (link unfurls) are excluded below.
-- ────────────────────────────────────────────────────────────────────────────

-- 1. Taps per tag per Oslo week, by platform.
select
  date_trunc('week', created_at at time zone 'Europe/Oslo')::date as week_from,
  coalesce(meta->>'src', '(none)')                                as src,
  count(*)                                                        as taps,
  count(*) filter (where meta->>'platform' = 'ios')               as ios,
  count(*) filter (where meta->>'platform' = 'android')            as android,
  count(*) filter (where meta->>'platform' = 'web')                as web
from funnel_events
where event = 'get-click'
  and coalesce((meta->>'bot')::boolean, false) = false
  and coalesce(meta->>'src', '') not like 'hq-test%'
  and created_at >= now() - interval '8 weeks'
group by 1, 2
order by 1 desc, 3 desc;

-- 2. The same, rolled up by family (bio / story / in-app / campaign / none).
select
  date_trunc('week', created_at at time zone 'Europe/Oslo')::date as week_from,
  case
    when meta->>'src' like '%-bio'   then 'bio'
    when meta->>'src' like 'igs-%'   then 'ig-story'
    when meta->>'src' like '%-inapp' then 'in-app strip'
    when meta->>'src' like 'header%' then 'site header'
    when meta->>'src' is null        then '(none)'
    else 'other'
  end                                                             as family,
  count(*)                                                        as taps
from funnel_events
where event = 'get-click'
  and coalesce((meta->>'bot')::boolean, false) = false
  and coalesce(meta->>'src', '') not like 'hq-test%'
  and created_at >= now() - interval '8 weeks'
group by 1, 2
order by 1 desc, 3 desc;
