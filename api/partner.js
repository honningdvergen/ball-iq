// /partner/<token> — a creator's private stats page (9 Dec 2026).
//
// Alex: "would it be possible to have like a traceable link for them too, so
// they can also like trace or track how many downloads they have contributed
// to? Because that would make things more transparent, like for both us and
// for them, in order to like know how much we would have to compensate them".
//
// The creator's bio link is balliq.app/<slug>, a rewrite onto api/get.js with
// src=<slug>: each phone goes to its own store carrying the tag, and each tap
// writes one 'get-click' row. This page reads those taps, plus the weekly
// store install counts we copy in by hand, through partner_stats(token)
// (v4_2_partner_stats), and from v4_4_partner_installs_live the Android
// installs the 1.9.3 app counts itself (src/lib/installReferrer.js), under
// app_installs; without that key the page says the app is not counting yet.
// Counts only: nothing about any player leaves the
// database. The token is the only key, so the page is never indexed, never
// cached and never sends a referrer.
//
// Wired via vercel.json: /partner/:t -> /api/partner?t=:t (before the SPA
// catch-all).

export const config = { runtime: 'edge' };

const TOKEN = /^[A-Za-z0-9_-]{32,64}$/;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const int = (n) => (Number.isFinite(Number(n)) ? Math.max(0, Math.trunc(Number(n))) : 0);
const fmt = (n) => int(n).toLocaleString('en-GB');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// '2026-12-09' -> '9 Dec'. Anything else prints as nothing.
export function dayText(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  if (!m || +m[2] < 1 || +m[2] > 12) return '';
  return `${+m[3]} ${MONTHS[+m[2] - 1]}`;
}
const ukTime = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const STYLE = `
*{box-sizing:border-box;margin:0;padding:0}
body{background:#0B0C10;color:#F0F1F5;font:400 16px/1.45 Inter,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;-webkit-text-size-adjust:100%}
main{max-width:520px;margin:0 auto;padding:28px 18px 48px}
.k{font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#9BA0B8}
h1{font-size:24px;font-weight:800;margin:6px 0 4px;line-height:1.2}
.sub{font-size:13.5px;color:#9BA0B8}
.card{background:#13151C;border:1px solid #242730;border-radius:14px;padding:18px;margin-top:16px}
.big{font-size:48px;font-weight:800;line-height:1.05;color:#FFC107;font-variant-numeric:tabular-nums;margin:6px 0 2px}
.split{display:flex;gap:4px 18px;flex-wrap:wrap;margin-top:10px;font-size:13.5px;color:#E8EAF0}
.split span,.row span{white-space:nowrap}
.split b,.row b{font-variant-numeric:tabular-nums;font-weight:700;color:#F0F1F5}
.link{margin-top:14px;font-size:13.5px;color:#9BA0B8}
.link span{color:#F0F1F5;font-weight:600}
h2{font-size:16px;font-weight:700}
.row{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid #242730;font-size:13.5px;color:#E8EAF0}
.row:first-of-type{border-top:0}
.row .r{display:flex;gap:16px}
@media (max-width:374px){.row{flex-direction:column;gap:2px}.row .r{gap:14px}}
.none{font-size:13.5px;color:#9BA0B8;margin-top:8px}
.st{margin-top:14px}
.st+.st{border-top:1px solid #242730;padding-top:14px}
.st .row:first-of-type{border-top:0}
.mid{font-size:24px;font-weight:800;line-height:1.2;font-variant-numeric:tabular-nums;margin-top:4px}
.note{font-size:13.5px;color:#9BA0B8;margin-top:2px}
.how{margin-top:22px;font-size:13.5px;color:#9BA0B8}
.how p{margin-top:8px}
`;

function page(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">`
    + `<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta name="color-scheme" content="dark">`
    + `<title>${esc(title)}</title><style>${STYLE}</style></head><body><main>${body}</main></body></html>`;
}

/** The page for one partner, from partner_stats' JSON. Pure, for the tests. */
export function renderPartnerPage(s) {
  const t = s?.taps || {};
  const total = int(t.ios) + int(t.android) + int(t.other);
  const src = /^[a-z0-9-]{1,40}$/.test(String(s?.src || '')) ? s.src : '';
  const installs = Array.isArray(s?.installs) ? s.installs : [];
  const days = (Array.isArray(s?.days) ? s.days : []).slice(0, 14);

  // Installs, one source at a time and each named (1.9.3, 9 Dec 2026). No
  // total across them and nothing subtracted: each is shown as its source
  // reports it, so the creator never sees less than an honest count gives.
  const app = s?.app_installs && typeof s.app_installs === 'object' ? s.app_installs : null;
  const appSince = app && dayText(app.since) ? (String(app.since) > String(s?.since || '') ? app.since : s.since) : null;
  const appBlock = appSince
    ? `<p class="mid">${fmt(app.android)}</p><p class="note">Counted by the Ball IQ app the first time it opens, since ${esc(dayText(appSince))}.</p>`
    : `<p class="none">The Ball IQ app starts counting with its next Android update. Until then, Google's count below is the one to go by.</p>`;
  const weekRows = (key, none) => (installs.length
    ? installs.map((w) => `<div class="row"><span>Week of ${esc(dayText(w.week_start))}</span><b>${w[key] == null ? 'not in yet' : fmt(w[key])}</b></div>`).join('')
    : `<p class="none">${none}</p>`);
  const installRows = `
  <div class="st"><p class="k">Android, counted by the app</p>${appBlock}</div>
  <div class="st"><p class="k">App Store, Apple's count</p>${weekRows('ios', 'Apple reports a day or two late. We add it here every Monday.')}</div>
  <div class="st"><p class="k">Google Play, Google's count</p>${weekRows('android', 'Google reports a few days late. We add it here every Monday.')}</div>`;
  const dayRows = days.length
    ? days.map((d) => `<div class="row"><span>${esc(dayText(d.day))}</span><span class="r"><span>iPhone <b>${fmt(d.ios)}</b></span><span>Android <b>${fmt(d.android)}</b></span><span>Computer <b>${fmt(d.other)}</b></span></span></div>`).join('')
    : `<p class="none">No taps yet.</p>`;

  const body = `
<p class="k">Ball IQ partner</p>
<h1>${esc(s?.name)}</h1>
<p class="sub">Since ${esc(dayText(s?.since))}. Updated ${esc(ukTime(s?.read_at))} UK time.</p>
<section class="card">
  <p class="k">Taps on your link</p>
  <p class="big">${fmt(total)}</p>
  <div class="split"><span>iPhone <b>${fmt(t.ios)}</b></span><span>Android <b>${fmt(t.android)}</b></span><span>Computer <b>${fmt(t.other)}</b></span></div>
  ${src ? `<p class="link">Your link: <span>balliq.app/${esc(src)}</span></p>` : ''}
</section>
<section class="card"><h2>Installs from your link</h2>${installRows}</section>
<section class="card"><h2>Taps by day</h2>${dayRows}</section>
<section class="how">
  <h2>How we count</h2>
  <p>A tap is a person opening your link. The previews chat apps make of a link are not counted.</p>
  <p>iPhones go to the App Store and Android phones to Google Play, with your tag on the link. Computers go to Ball IQ in the browser.</p>
  <p>Android installs are counted by the Ball IQ app itself. The first time it opens, Google Play tells it which link it was installed from, and that counts as one install for you.</p>
  <p>Apple only reports a number once at least 5 people have installed from your link, and only counts installs made within a day of the tap, so its number can be lower than the real one.</p>
  <p>Google's own count arrives a few days late and is here to check against. Nothing is ever taken off any of these numbers.</p>
  <p>For each store we pay on whichever count is higher.</p>
  <p>Questions: hello@balliq.app</p>
</section>`;
  return page(`${s?.name || 'Partner'} · Ball IQ`, body);
}

const HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store, max-age=0',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
};
const notFound = () => new Response(page('Ball IQ', '<p class="k">Ball IQ</p><h1>This page does not exist.</h1><p class="sub">Check the link you were sent.</p>'), { status: 404, headers: HEADERS });

export default async function handler(req) {
  const token = new URL(req.url).searchParams.get('t') || '';
  if (!TOKEN.test(token)) return notFound();
  const base = process.env.VITE_SUPABASE_URL || 'https://blcisypmngimqkwxrrdm.supabase.co';
  const key = process.env.VITE_SUPABASE_KEY;
  try {
    const r = await fetch(`${base}/rest/v1/rpc/partner_stats`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: key, authorization: `Bearer ${key}` },
      body: JSON.stringify({ p_token: token }),
    });
    if (!r.ok) throw new Error(`partner_stats ${r.status}`);
    const s = await r.json();
    if (!s || typeof s !== 'object') return notFound();
    return new Response(renderPartnerPage(s), { status: 200, headers: HEADERS });
  } catch (e) {
    console.log(JSON.stringify({ t: 'partner-error', msg: String(e?.message || e).slice(0, 200) }));
    return new Response(page('Ball IQ', '<p class="k">Ball IQ</p><h1>The numbers did not load.</h1><p class="sub">Try again in a minute.</p>'), { status: 503, headers: HEADERS });
  }
}
