// The honest "how everyone did" behind the results panel (DailyDone.jsx).
//
// Two calls, both through Supabase RPCs by plain fetch so the static islands
// (/football-wordle/, /transfer-trail/, /mystery-player/) can use them without
// bundling the Supabase client — the same posture as marketingEvent.js.
//
//   recordDailyResult({ game, edition, bucket, won })  once per visitor per edition
//   fetchDistribution({ game, edition })               → { n, won, buckets } | null
//
// bucket: guesses / clubs used when won, 0 = did not solve. Daily 7: the score.
// The panel shows the distribution only at n >= MIN_N — nothing fabricated
// before that (the fake percentile this replaces was removed for App Store 2.3).

const URL_ = 'https://blcisypmngimqkwxrrdm.supabase.co';
const KEY_ = (import.meta.env.VITE_SUPABASE_KEY || '').trim();
import { noteCompletionHour } from './playHour.js';
import { isTestDevice } from './testDevice.js';
import { t } from '../i18n/index.js';
export const MIN_N = 20;
export const DAILY_GAMES = ['footle', 'daily7', 'trail', 'mystery', 'top10'];
// Games whose bucket is a SCORE out of a fixed total, where higher is better.
// Every other game's bucket is guesses used when solved and 0 when not, where
// fewer is better. The value is the top score.
export const SCORE_GAMES = { daily7: 7, top10: 10 };

// Native shells serve from capacitor://localhost (iOS) / https://localhost
// (Android), so the plain hostname guard would treat every phone as a dev box.
function isNative() {
  try {
    if (typeof location !== 'undefined' && location.protocol === 'capacitor:') return true;
    const C = typeof window !== 'undefined' ? window.Capacitor : null;
    return !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
  } catch { return false; }
}
function synthetic() {
  try {
    // A phone or simulator a test suite drives (testDevice.js).
    if (isTestDevice()) return true;
    if (typeof navigator !== 'undefined' && navigator.webdriver === true) return true;
    if (isNative()) return false;
    const h = typeof location !== 'undefined' ? location.hostname : '';
    return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h.endsWith('.local');
  } catch { return false; }
}
// Same id marketingEvent uses, so one browser is one visitor across both tables.
export function visitorId() {
  try {
    let v = localStorage.getItem('biq_vid');
    if (!v) {
      v = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : null;
      if (!v) return null;
      localStorage.setItem('biq_vid', v);
    }
    return (v && v.length === 36) ? v : null;
  } catch { return null; }
}
const flagKey = (game, edition) => `biq_dr_${game}_${edition}`;

// ⚠️ TWO PANELS MOUNT PER RESULT. The results screen renders DailyDone twice —
// the mobile stack and the desktop card — and they are swapped by CSS
// `display`, not by a conditional, so BOTH mount and both run the record
// effect in the same tick. `hasRecorded` cannot catch that: its flag is only
// written after the network round trip, long after the second caller has
// already read it as false.
//
// The web never showed it because the server's partial unique index dedupes on
// visitor_id. Native rows carry NO visitor_id (the store listing promises no
// identifiers), so `on conflict … where visitor_id is not null` does not apply
// to them and the insert simply ran twice — two identical daily7 rows 3ms
// apart, found in prod on 2026-09-06. At n=11 that is a rounding error; the
// panel shows "how everyone did" from n >= 20, so it would have become a
// visibly wrong distribution, in the one place the product promises honesty.
//
// A synchronous claim closes the window on every platform, before any await.
// It is per-session and in-memory: the localStorage flag still carries the
// answer across reloads, and a failed send releases the claim so a retry can
// happen.
const claimed = new Set();

async function rpc(name, body) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
    method: 'POST', keepalive: true,
    headers: { 'content-type': 'application/json', apikey: KEY_, authorization: `Bearer ${KEY_}` },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${name} ${r.status}`);
  const text = await r.text();
  return text ? JSON.parse(text) : null;
}

export function hasRecorded(game, edition) {
  try { return localStorage.getItem(flagKey(game, edition)) === '1'; } catch { return false; }
}

// Fire-and-forget; resolves true when a row was sent (or already had been).
export async function recordDailyResult({ game, edition, bucket, won = true }) {
  if (!DAILY_GAMES.includes(game) || !Number.isInteger(edition) || edition < 0) return false;
  if (!Number.isInteger(bucket) || bucket < 0 || bucket > 30) return false;
  // A Daily 7 score above 7 is another game's result leaking in (2026-10-04).
  // The same holds for any game scored out of a fixed total.
  if (SCORE_GAMES[game] != null && bucket > SCORE_GAMES[game]) return false;
  if (hasRecorded(game, edition)) return true;
  if (synthetic() || !URL_ || !KEY_) return false;
  // ⚠️ NO IDENTIFIER FROM NATIVE. The store listing promises no analytics on the
  // native apps, so a phone's result counts toward "how everyone did" with
  // visitor_id null — deduped only by the per-edition flag below. Web keeps the
  // visitor id (and the server's unique index).
  const vid = isNative() ? null : visitorId();
  if (!isNative() && !vid) return false;
  const key = flagKey(game, edition);
  if (claimed.has(key)) return true;   // the sibling panel already has this one
  claimed.add(key);
  // The play hour is a LOCAL fact and belongs to the same one-shot: noting it
  // from both panels put the same hour into the median twice and skewed the
  // reminder toward whichever hour they happened to finish.
  try { noteCompletionHour(); } catch { /* clock unavailable */ }
  try {
    await rpc('record_daily_result', { p_game: game, p_edition: edition, p_bucket: bucket, p_won: !!won, p_visitor: vid });
    try { localStorage.setItem(flagKey(game, edition), '1'); } catch { /* private mode */ }
    return true;
  } catch { claimed.delete(key); return false; }
}

export async function fetchDistribution({ game, edition }) {
  if (!DAILY_GAMES.includes(game) || !Number.isInteger(edition)) return null;
  if (!URL_ || !KEY_) return null;
  try {
    const d = await rpc('get_daily_distribution', { p_game: game, p_edition: edition });
    if (!d || typeof d !== 'object') return null;
    const buckets = {};
    for (const [k, v] of Object.entries(d.buckets || {})) buckets[Number(k)] = Number(v) || 0;
    return { n: Number(d.n) || 0, won: Number(d.won) || 0, buckets };
  } catch { return null; }
}

// Pure helpers the panel renders from. `mine` is the player's own bucket.
// Percentile = share of finishers you did BETTER than: fewer guesses wins;
// solving beats not solving; for Daily 7 a higher score wins.
export function summariseDistribution(dist, { game, mine, won }) {
  if (!dist || dist.n < MIN_N) return null;
  const entries = Object.entries(dist.buckets).map(([b, c]) => [Number(b), c]);
  const total = entries.reduce((s, [, c]) => s + c, 0) || 1;
  const outOf = SCORE_GAMES[game] ?? null;
  let beaten = 0;
  if (outOf != null) {
    for (const [b, c] of entries) if (b < mine) beaten += c;
  } else if (won) {
    for (const [b, c] of entries) if (b === 0 || b > mine) beaten += c;
  } else {
    beaten = 0;
  }
  const solvedPct = outOf != null ? null : Math.round((dist.won / total) * 100);
  const beatPct = Math.round((beaten / total) * 100);
  const avg = outOf != null
    ? (entries.reduce((s, [b, c]) => s + b * c, 0) / total)
    : null;
  return { n: dist.n, total, solvedPct, beatPct, avg, outOf, line: comparisonLine(entries, total, { outOf, mine, won }) };
}

// ── THE ONE SENTENCE ABOUT EVERYONE ELSE (daily design pass, 16 Oct 2026) ──
// "You beat 6%" on a Trail solved like 61% of players read as failure for a
// normal result: TIES WERE COUNTED AS LOSSES. The line now speaks about the
// player's own place, and a tie is a tie.
//   nobody better         "Only 9% matched you"   (or "Nobody did better" when alone)
//   in the biggest bucket "Same as 41% of players" (35%+ share it)
//   otherwise             "Top 12%"               (the share who did as well or better)
//   a score game, low     "Better than 18%"       (only when it is true and above 0)
//   a loss                null: the solved share says it, nothing rubs it in
export function comparisonLine(entries, total, { outOf, mine, won }) {
  if (!total) return null;
  const isScore = outOf != null;
  if (!isScore && !won) return null;
  const better = (b) => (isScore ? b > mine : b > 0 && b < mine);
  let nBetter = 0, nSame = 0, biggest = 0;
  for (const [b, c] of entries) {
    if (better(b)) nBetter += c;
    else if (b === mine) nSame += c;
    if (!isScore && b === 0) continue;
    biggest = Math.max(biggest, c);
  }
  const pct = (x) => Math.round((x / total) * 100);
  if (nBetter === 0) {
    if (isScore && mine === 0) return null;
    return nSame <= 1 ? t('dd.cmp.none') : t('dd.cmp.only', { p: Math.max(1, pct(nSame)) });
  }
  if (nSame === biggest && pct(nSame) >= 35) return t('dd.cmp.same', { p: pct(nSame) });
  const top = pct(nBetter + nSame);
  if (top <= 50) return t('dd.cmp.top', { p: Math.max(1, top) });
  if (isScore) {
    const worse = total - nBetter - nSame;
    return worse > 0 ? t('dd.cmp.better', { p: pct(worse) }) : null;
  }
  return null;
}

// Ballpark's "closer than N others" (lib/ballparkCrowd.js) follows the same
// rules as the results above, so it uses the same two pieces rather than a copy
// that could drift: what counts as a test browser, and how the RPC is called.
export { rpc, synthetic };
export const hasBackend = () => !!(URL_ && KEY_);
