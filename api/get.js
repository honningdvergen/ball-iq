// /get — platform-aware store redirect, with per-source attribution.
//
// WHY THIS EXISTS
// Ball IQ is now live on BOTH stores. The ~180 generated SEO pages are static
// HTML with no JS available at render time, so a "Get the app" CTA there has to
// commit to one URL — and hardcoding the App Store dead-ends every Android
// visitor (and vice versa). One redirect fixes every single-CTA call site at
// once, and doubles as the link to paste into a bio, a Reddit comment or a
// social post without picking a platform.
//
// ATTRIBUTION (added 2026-08-10, ahead of the PL-kickoff social push):
// `/get?src=tiktok-xi` tells us which post drove the install instead of
// "downloads went up".
//  - Android: the src rides the Play Install Referrer (`referrer=utm_source=…`),
//    which Play Console reports per-source under Store performance → UTM.
//  - iOS: Apple's campaign link form, `pt=<provider token>&ct=<src>`, which
//    App Store Connect reports under App Analytics > Campaigns. The provider
//    token comes from App Store Connect (App Analytics, Campaigns, "Generate a
//    campaign link"); it is not secret (it is in every campaign link), so it
//    lives in APPLE_PT below. While APPLE_PT is empty the App Store URL stays
//    as it was: never a bare `ct=`, which Apple ignores without `pt=`.
//  - Every hit logs one structured line in Vercel's function logs AND, from
//    6 Dec 2026, one funnel_events row (event 'get-click', meta src, platform,
//    country, bot), the same way api/c.js writes 'loop-hit'. Vercel's Hobby
//    logs are short-lived, and promo posts are read per post 48 hours later.
//
// ⚠️ The src is user-controlled input that ends up in a URL parameter — it is
// allow-listed to [a-z0-9-] and capped, never passed through raw.
//
// Desktop and anything unrecognised goes to the web app, which is the correct
// destination there: the game runs fine in a browser and installs as a PWA.

// ⚠️ STOREFRONT, NOT JUST PLATFORM. This used to be hardcoded to /us/ — and
// the US shelf is the one storefront with ZERO ratings. Measured live
// 2026-08-23: US 0, GB 5.0 from 3, NO 5.0 from 2, FR 5.0 from 1. Apple shows
// each country its own ratings, so every British and Norwegian visitor tapping
// a "Get the app" CTA was being handed the emptiest shelf we own, complete
// with "hasn't received enough ratings or reviews to display a summary" —
// while their own storefront showed five stars. That is the single worst
// conversion detail in the funnel and it is fixed here, for every one of the
// ~180 static SEO pages at once, with no app build and no store review.
//
// The old slug went too: `ball-iq-football-trivia` is two names stale and
// 301s. Apple routes by ID, so the ID-only form is both correct and one hop
// shorter on a tap that is already asking a lot.
//
// Keep in sync with APPLE_STOREFRONTS in src/lib/links.js — an edge function
// cannot import from src/, same constraint the static HTML has.
const APPLE_STOREFRONTS = new Set(['us','gb','no','de','es','fr','it','br','tr','id','nl','se','dk','fi','ie','pt','pl','ca','au','mx','ar','in','za','be','at','ch','cz','gr','hu','ro','sa','ae']);
const APP_STORE_ID = '6775975961';
const appStoreFor = (country) => {
  const cc = String(country || '').toLowerCase();
  // Fall back to /us/ when the region is unreadable or unsupported — that is
  // exactly the old behaviour, so this can only improve on what was there.
  return `https://apps.apple.com/${APPLE_STOREFRONTS.has(cc) ? cc : 'us'}/app/id${APP_STORE_ID}`;
};
// Apple's campaign provider token (App Store Connect > App Analytics >
// Campaigns). Read from a generated campaign link, 7 Dec 2026. Empty = no
// campaign parameters on the App Store URL.
const APPLE_PT = '128975980';
const PLAY_STORE = 'https://play.google.com/store/apps/details?id=app.balliq';
const WEB_APP = 'https://balliq.app/play';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  const ua = req.headers.get('user-agent') || '';
  const url = new URL(req.url);

  // Allow-listed source tag: lowercase slug, max 40 chars, or absent.
  const rawSrc = url.searchParams.get('src') || '';
  const src = /^[a-z0-9-]{1,40}$/.test(rawSrc) ? rawSrc : '';

  // Order matters: iPadOS 13+ reports as "Macintosh", so check the iOS family
  // first and treat a touch-capable Mac UA as iPad only via the explicit
  // iPad/iPhone/iPod tokens. Windows Phone historically contained "Android"
  // in some UAs, so exclude it before the Android test.
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua) && !/Windows Phone/i.test(ua);

  const country = req.headers.get('x-vercel-ip-country') || null;
  let target = isIOS ? appStoreFor(country) : isAndroid ? PLAY_STORE : WEB_APP;
  if (src && isIOS && APPLE_PT) {
    // Apple campaign link: pt = our provider token, ct = the post's tag.
    target += `?pt=${encodeURIComponent(APPLE_PT)}&ct=${src}&mt=8`;
  } else if (src && isAndroid) {
    // Play Install Referrer: survives through install and shows up in Play
    // Console's acquisition reports, keyed by utm_source.
    target += '&referrer=' + encodeURIComponent(`utm_source=${src}&utm_medium=social`);
  } else if (src && !isIOS && !isAndroid) {
    // Web fallback keeps the tag so Clarity sessions can be segmented by it,
    // and repeats it as utm_source because the web app's first-touch record
    // (src/lib/firstTouch.js) reads utm_* only. Without it, a desktop tap on a
    // tagged bio link (balliq.app/get?src=ig-bio) dropped out of the web
    // channel read (growth sprint, 7 Dec 2026).
    target += `?src=${src}&utm_source=${src}&utm_medium=social`;
  }

  const hit = {
    src: src || null,
    platform: isIOS ? 'ios' : isAndroid ? 'android' : 'web',
    country,
    // Which shelf the visitor was actually sent to, so "are non-US installs
    // landing on their own storefront?" is answerable from the logs rather
    // than by re-reading this file.
    storefront: isIOS ? (target.split('/')[3] || null) : null,
    // A link unfurl (a chat app reading the link) is not a person tapping it.
    bot: /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegram|slack|discord|skype/i.test(ua),
  };
  // One line per hit, structured, greppable in Vercel logs during the push.
  console.log(JSON.stringify({ t: 'get-click', ...hit }));
  // And one row in funnel_events, read per post after a promo deck. The same
  // guards as api/c.js: never from a local run, an e2e or a preview deploy;
  // awaited (a waitUntil write was lost one time in four there), but capped
  // at 500ms so a slow database never holds up the store page.
  const host = (url.hostname || '').toLowerCase();
  const synthetic = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')
    || host.endsWith('.vercel.app');
  try {
    const base = process.env.VITE_SUPABASE_URL || 'https://blcisypmngimqkwxrrdm.supabase.co', key = process.env.VITE_SUPABASE_KEY;
    if (!synthetic && base && key) {
      await Promise.race([
        fetch(`${base}/rest/v1/rpc/record_funnel_event`, { // get-click: its own birthday line
          method: 'POST',
          headers: { 'content-type': 'application/json', apikey: key, authorization: `Bearer ${key}` },
          body: JSON.stringify({ p_event: 'get-click', p_meta: hit, p_visitor: null }),
        }).catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 500)),
      ]);
    }
  } catch {}

  return new Response(null, {
    status: 302,
    headers: {
      Location: target,
      // Never cache at the edge or in the browser — the same URL must be able
      // to resolve differently per visitor. A cached 302 would pin whichever
      // platform happened to ask first.
      'Cache-Control': 'no-store, must-revalidate',
      // Country joins User-Agent now that the destination depends on it too.
      Vary: 'User-Agent, X-Vercel-IP-Country',
    },
  });
}
