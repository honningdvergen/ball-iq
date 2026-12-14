// Daily-7 challenge landing (opportunity-scan #2). Mirrors api/q.js: serves
// real HTML with Open Graph tags so a balliq.app/c/SCORE.YYYYMMDD[.Name] link
// unfurls as a taunt card (challenger name + score dots) in iMessage /
// WhatsApp / X. Human visitors are redirected into the app with the token in
// QUERY form (/play?c=TOKEN — the boot parser accepts both forms), so the
// redirect can never re-enter this function. OG crawlers read the <head> and
// never run the JS redirect.
//
// Wired via vercel.json rewrite: /c/:token -> /api/c?t=:token (placed before
// the SPA catch-all). Bare /c falls through to the SPA and degrades to home.

export const config = { runtime: 'edge' };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// THE CARD'S TITLE (25 Nov 2026): one figure, and no question. The message the
// link arrives in already asks it ("Solved Footle in 3. Can you beat it?",
// src/lib/shareMessage.js), and the title sat right under that line repeating
// the dare, the puzzle's number and the score: "A mate solved Footle No. 204
// in 3. Can you beat it?". Alex on the drawings: "too many numbers".
//   `score`  guesses (Footle) or clubs (Transfer Trail) used, 0 = not solved;
//            the number right for Top 10 and the Daily 7.
//   `name`   the sender's, when the link carries one; else "A mate".
// English only: a crawler reads this page, and the link does not say which
// language the sender plays in.
const GAME_NAME = { footle: 'Footle', trail: 'Transfer Trail', top10: 'Top 10', daily7: 'Daily 7' };
function cardTitle(game, score, name) {
  const s = Math.max(0, score || 0);
  if (s === 0) return `${GAME_NAME[game]} beat ${name || 'a mate'}`;
  const who = name || 'A mate';
  if (game === 'footle') return `${who} solved Footle in ${s}`;
  if (game === 'trail') return `${who} got Transfer Trail in ${s} ${s === 1 ? 'club' : 'clubs'}`;
  if (game === 'top10') return `${who} named ${s >= 10 ? 'all 10' : s} on Top 10`;
  return `${who} got ${s >= 7 ? 'all 7' : s} right on Daily 7`;
}

export default async function handler(req) {
  const url = new URL(req.url);
  // Loop instrumentation (opportunity scan 2026-08-10 P0): one line per hit.
  // bot=true means an OG crawler unfurled the link somewhere — i.e. a share
  // LANDED in a chat; bot=false is a human click-through.
  //
  // 2026-09-04: this used to go to Vercel's log stream only, which nobody
  // reads — so 153 share taps a month stood against 4 challenge opens with
  // the middle of the loop invisible. The same line now also lands in
  // funnel_events (event 'loop-hit', meta {loop, bot, country}) through the
  // RPC the client uses, fire-and-forget behind ctx.waitUntil so the
  // redirect is never slowed. No visitor id: a crawler has none, and a
  // human's is minted by the app a moment later.
  const hit = {
    loop: 'c',
    bot: /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegram|slack|discord|skype/i
      .test(req.headers.get('user-agent') || ''),
    country: req.headers.get('x-vercel-ip-country') || null,
  };
  console.log(JSON.stringify({ t: 'loop-hit', ...hit }));
  // PHONES WITHOUT THE APP GO TO THEIR STORE (Alex, 14 Dec 2026: "A link that
  // gets you directly into the App Store or play store if you do not have the
  // app or directly into the daily mode that is shared [if] the person getting
  // the link ... already [has] the app"). With the app installed the phone never
  // asks this page: /c/* is a universal link (public/.well-known) and an Android
  // App Link (AndroidManifest), and the app opens the shared daily itself. So a
  // person on an iPhone, iPad or Android phone who lands HERE has no app, or is
  // in a chat app's own browser that does not hand links over; both go to the
  // store via /get (right storefront, Play referrer, Apple campaign, one
  // get-click row with src share-<game>). Computers keep the puzzle in the
  // browser. Crawlers keep the card: they read the <head> and follow nothing.
  const phone = !hit.bot && /iPhone|iPad|iPod|Android/i.test(req.headers.get('user-agent') || '');
  const storeUrl = (game) => `${origin}/get?src=share-${game}`;
  // ⚠️ THE GATE THIS SHIPPED WITHOUT (2026-09-07, found by the instrument
  // register). Every OTHER writer in the repo passes a synthetic-traffic
  // check; this one wrote a prod row from every local run and every e2e that
  // touched /c/. It cannot use navigator.webdriver — it is an edge function,
  // there is no navigator — so it gates on the only equivalent it has: where
  // the request was actually served from.
  //
  // NOT gated on `bot`. Bot hits are the point: bot=true is a share landing in
  // a chat app's unfurler, bot=false is a human click-through, and the ratio
  // between them is the loop measurement this event exists for. Excluding
  // crawlers would delete the finding, not the noise.
  //
  // Preview deployments are excluded too. A vercel.app host is a branch build,
  // not production traffic, and mixing the two is how a dashboard starts
  // counting our own testing as reach.
  const host = (url.hostname || '').toLowerCase();
  const synthetic = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')
    || host.endsWith('.vercel.app');
  try {
    // VITE_SUPABASE_URL is a build-time name and is NOT set on Vercel's
    // functions (found the hard way: the first deploy of this wrote nothing).
    // Same fallback api/p.js uses; the key IS set.
    // AWAITED, with an 800ms ceiling: fire-and-forget behind ctx.waitUntil
    // landed one probe in four (2026-09-04) — the runtime does not reliably
    // keep the write alive past the response. A share landing can afford
    // the wait; a lost row cannot be recovered.
    const base = process.env.VITE_SUPABASE_URL || 'https://blcisypmngimqkwxrrdm.supabase.co', key = process.env.VITE_SUPABASE_KEY;
    if (!synthetic && base && key) {
      await Promise.race([
        fetch(`${base}/rest/v1/rpc/record_funnel_event`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', apikey: key, authorization: `Bearer ${key}` },
          body: JSON.stringify({ p_event: 'loop-hit', p_meta: hit, p_visitor: null }),
        }).catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);
    }
  } catch {}
  const origin = url.origin;
  const token = (url.searchParams.get('t') || '').trim();

  // ── FOOTLE / TRAIL / TOP 10 CHALLENGES (16 Oct 2026) ────────────────────
  // f.166.3.Name, t.75.2.Name, x.5.7.Name. Kept in step with
  // src/lib/gameChallenge.js by hand: an edge function cannot import from src/.
  const g = token.match(/^([ftx])\.(\d{1,5})\.(\d{1,2})(?:\.(.+))?$/);
  if (g) {
    const game = { f: 'footle', t: 'trail', x: 'top10' }[g[1]];
    const no = parseInt(g[2], 10), s = parseInt(g[3], 10);
    let gName = '';
    try { gName = decodeURIComponent(g[4] || '').replace(/[^\p{L}\p{N} '._-]/gu, '').slice(0, 22); } catch { gName = ''; }
    const gTitle = cardTitle(game, s, gName);
    const gDesc = 'Same puzzle, one go. Free, no sign-up.';
    const ogQ = new URLSearchParams({ t: 'gch', g: g[1], s: String(s), no: String(no) });
    if (gName) ogQ.set('n', gName);
    // What the picture may show beyond the score (25 Nov 2026; api/og.js says
    // what each means and checks it against the score): which Top 10 places
    // were named (m), the Footle grid with no letters (p), how many clubs the
    // Trail career has (k). Shapes only are checked here; a link without them
    // gets the plain picture.
    const dm = (url.searchParams.get('m') || '').trim(), dp = (url.searchParams.get('p') || '').trim(), dk = (url.searchParams.get('k') || '').trim();
    if (g[1] === 'x' && /^[0-9a-z]{1,3}$/.test(dm)) ogQ.set('m', dm);
    if (g[1] === 'f' && /^\d{1,2}(\.[0-9a-z]{1,5}){1,6}$/.test(dp)) ogQ.set('p', dp);
    if (g[1] === 't' && /^\d{1,2}$/.test(dk)) ogQ.set('k', dk);
    const gImage = `${origin}/api/og?${ogQ.toString()}`;
    // The sender's reply id (?r=…, src/lib/challengeReplies.js) rides through
    // to the app as gr, so the mate's device can report its result back.
    const rid = (url.searchParams.get('r') || '').trim();
    const gUrl = `${origin}/play?game=${game}&gc=${encodeURIComponent(token)}${/^[A-Z2-7]{12}$/.test(rid) ? `&gr=${rid}` : ''}`;
    const gGo = phone ? storeUrl(game) : gUrl;
    const gHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="googlebot" content="noindex">
<title>${esc(gTitle)}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ball IQ">
<meta property="og:title" content="${esc(gTitle)}">
<meta property="og:description" content="${esc(gDesc)}">
<meta property="og:image" content="${esc(gImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(gTitle)}">
<meta name="twitter:description" content="${esc(gDesc)}">
<meta name="twitter:image" content="${esc(gImage)}">
<meta http-equiv="refresh" content="0; url=${esc(gGo)}">
<style>body{margin:0;background:#0B0C10;color:#fff;font-family:-apple-system,system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center}a{color:#58CC02}</style>
</head>
<body>
<p>Opening <a href="${esc(gGo)}">Ball IQ</a>…</p>
<script>location.replace(${JSON.stringify(gGo)});</script>
</body>
</html>`;
    return new Response(gHtml, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' } });
  }

  // SCORE.YYYYMMDD[.Name] — score 0-7, name optional (URI-encoded by the
  // sharer; literal dots ride as %2E). The DATE range check is part of token
  // VALIDITY (fresh-code audit): an absurd date like 99999999 must degrade to
  // the generic card + bare /play, not ship a personalized card + raw token.
  const m = token.match(/^([0-7])\.(\d{8})(?:\.(.+))?$/);
  let valid = false, score = 0, name = '', dateLabel = '';
  if (m) {
    const y = +m[2].slice(0, 4), mo = +m[2].slice(4, 6), d = +m[2].slice(6, 8);
    if (y > 2020 && y < 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      valid = true;
      score = parseInt(m[1], 10);
      try { name = decodeURIComponent(m[3] || '').slice(0, 22); } catch { name = ''; }
      const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      dateLabel = `${d} ${MONTHS[mo - 1]}`;
    }
  }

  const ogParams = new URLSearchParams({ t: 'challenge', s: String(score) });
  if (name) ogParams.set('n', name);
  if (dateLabel) ogParams.set('d', dateLabel);
  // Which of the seven were right (m, a bit mask; api/og.js checks it against the score).
  const d7m = (url.searchParams.get('m') || '').trim();
  if (valid && /^[0-9a-z]{1,2}$/.test(d7m)) ogParams.set('m', d7m);
  const ogImage = `${origin}/api/og?${ogParams.toString()}`;

  const title = valid ? cardTitle('daily7', score, name) : 'Daily 7 challenge ⚽';
  const description = valid
    ? `Same 7 questions, one try — beat ${name ? 'them' : 'it'} before midnight. Free, no sign-up.`
    : "Today's 7 football questions are waiting. Free, no sign-up.";
  // Invalid/missing token falls back to the app home rather than a dead screen.
  // Re-canonicalize rather than pass the raw token through: searchParams.get
  // percent-DECODED it (%2E -> "."), and encodeURIComponent won't re-encode
  // dots (unreserved) — so a dotted name like "J.Doe" would reach the app's
  // dot-splitting parser corrupted. Rebuild with the sharer's own encoding
  // (dots in names ride as %2E), keeping even old cached clients correct.
  // ?f=<uuid> is the challenger's id (2026-08-29) — it closes the loop by
  // letting the friend's play notify the challenger. Forwarded only if it
  // looks like a uuid; anything else is dropped rather than reflected.
  const fRaw = (url.searchParams.get('f') || '').trim();
  const fQ = /^[0-9a-f-]{36}$/i.test(fRaw) ? `&f=${fRaw}` : '';
  const appUrl = valid
    ? `${origin}/play?c=${m[1]}.${m[2]}${name ? '.' + encodeURIComponent(name).replace(/\./g, '%2E') : ''}${fQ}`
    : `${origin}/play`;

  const go = phone ? storeUrl('daily7') : appUrl;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- googlebot-only noindex: keeps this share page out of search while leaving it
     readable to card crawlers. See public/robots.txt for why this lives here. -->
<meta name="googlebot" content="noindex">
<title>${esc(title)}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ball IQ">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(ogImage)}">
<meta http-equiv="refresh" content="0; url=${esc(go)}">
<style>body{margin:0;background:#0B0C10;color:#fff;font-family:-apple-system,system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center}a{color:#58CC02}</style>
</head>
<body>
<p>Opening <a href="${esc(go)}">Ball IQ</a>…</p>
<script>location.replace(${JSON.stringify(go)});</script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // private, no-store (14 Dec 2026): a phone gets the store and a computer
      // the puzzle, so a shared edge copy would send one to the other's place.
      'cache-control': 'private, no-store',
    },
  });
}
