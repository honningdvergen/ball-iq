// Mates' leagues: the invite link, the words on the table, and the calls.
//
// A league is a name and an invite link. Mates join from the link (as guests
// if they like), points come from the four dailies (leagueResults.js sends
// them, SQL scores them), the week runs Monday to Sunday and goes final at
// Monday 00:00 in the league's own zone. Spec: ball-iq-audit/2026-10-16/leagues.
//
//   balliq.app/l/K7QM2XPA.The-Lads.Alex
//     code: 8 characters from a 31-symbol alphabet (no 0/O, 1/I/L)
//     name, inviter: LABELS ONLY, URI-encoded, for the preview card and the
//     join screen. The real name comes from the server after joining.
//
// api/l.js unfurls it (no database read) and sends a person to
// /play?league=TOKEN; the app's boot hands the token to the join screen.
//
// Phase 2 (29 Oct 2026): the calls run in the native shell too; the first
// build after that date carries the league screens. Without the migration
// applied the calls come back empty and the UI shows nothing: no league card,
// no crash.

import { isNativeShell, leagueWeekStart, flushLeagueOutbox, setLeagueTokenSource } from './leagueResults.js';
import '../i18n/en.js'; // the full English table: not on Home's eager path
import { t, getLang, fmtLocale } from '../i18n/index.js';
import { ordinalText } from '../i18n/names.js';
import { dayIndexForDate } from './date.js';

// Re-exported so the app reaches the results lib through this lazy chunk: a
// dynamic import of leagueResults.js from App.jsx pulled it into Home's eager
// graph (measured: +4 KB in the shared chunk).
export { isNativeShell, flushLeagueOutbox, setLeagueTokenSource };
export const LEAGUE_CODE_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/;
const MEMBER_KEY = 'biq_league_member';
const HOME_KEY = 'biq_league_home';
const INVITE_KEY = 'biq_league_invite';
const CLAIM_KEY = 'biq_league_claim';
const SEEN_FINAL_PREFIX = 'biq_league_seen_';

// Labels ride in a dot-separated token, so a label may not carry a dot (a
// decoded %2E in a query string would split it in the wrong place). Letters,
// numbers, spaces, apostrophes, hyphens and underscores.
const cleanLabel = (s, max) => String(s || '').replace(/\./g, ' ').replace(/[^\p{L}\p{N} '_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max);
// A label in the link reads as words: spaces travel as hyphens and an
// apostrophe is dropped, so "Mates' league" is Mates-league, not
// Mates'%20league (a chat app can also end a link at the apostrophe). The
// label is only the preview; the real name comes from the server.
// A hyphen in the name travels as an underscore (10 Dec 2026): it used to
// travel as itself and came back as a space, so "Five-a-Side" opened as
// "Five a Side". Not a percent code: the app decodes the token once before it
// is parsed (App.jsx), so %2D would arrive as "-". Not "~": a build from
// before this change strips it ("FiveaSide"), where "_" still reads
// "Five_a_Side". A real underscore travels as a space.
const enc = (s) => encodeURIComponent(String(s).replace(/'/g, '').replace(/_/g, ' ').replace(/-/g, '_').replace(/ /g, '-')).replace(/\./g, '%2E');

/** "K7QM2XPA.The-Lads.Alex"; the inviter is optional. Null for a bad code. */
export function leagueInviteToken(code, name = '', inviter = '') {
  const c = String(code || '').toUpperCase();
  if (!LEAGUE_CODE_RE.test(c)) return null;
  const n = cleanLabel(name, 32);
  const w = cleanLabel(inviter, 22);
  return `${c}.${enc(n)}${w ? '.' + enc(w) : ''}`;
}

export function leagueInviteUrl(code, name, inviter) {
  const t = leagueInviteToken(code, name, inviter);
  return t ? `https://balliq.app/l/${t}` : null;
}

/** { code, name, inviter } or null. Accepts the token encoded or already decoded. */
export function parseLeagueInviteToken(token) {
  const raw = String(token || '').trim();
  const m = /^([23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8})(?:\.([^.]*))?(?:\.([^.]*))?$/i.exec(raw);
  if (!m) return null;
  const dec = (s) => { let v; try { v = decodeURIComponent(s || ''); } catch { v = s || ''; } return v.replace(/-/g, ' ').replace(/_/g, '-'); };
  return { code: m[1].toUpperCase(), name: cleanLabel(dec(m[2]), 32), inviter: cleanLabel(dec(m[3]), 22) };
}

// ── local markers ──
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private mode */ } };
/** Whether this browser is in a league: gates the Home card's fetch for guests. */
export const isLeagueMember = () => get(MEMBER_KEY) === '1';
export const setLeagueMember = (on) => set(MEMBER_KEY, on ? '1' : null);
/**
 * The last answer of getMyLeagues that had a league in it, or null. The Home
 * card draws it at once and the network corrects it a moment later, so a
 * member's card is there with the rest of Home and stays when the phone is
 * offline (17 Nov 2026). Written and cleared by getMyLeagues only; an explicit
 * sign-out clears it too (useAuth, USER_SCOPED_STATIC_KEYS).
 */
export function cachedLeagues() {
  // Only real rows: one null in the stored list threw in LeagueHomeCard's
  // render on every launch, before the fetch that would have repaired it.
  try { const v = JSON.parse(get(HOME_KEY) || 'null'); const rows = Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []; return rows.length ? rows : null; } catch { return null; }
}
// Making or leaving a league changes what Home should draw before any fetch
// has answered (Alex's recording of build 182, 18 Nov 2026): after Create the
// league row vanished for a moment behind the sheet, and after Leave the old
// card stood on Home until the network said otherwise. So the remembered
// answer is edited on the spot: a league just made goes in as a league of one
// (all the solo card reads is its id, code and name), a league just left
// comes out, and the member flag follows when it was the last.
function rememberMade(l) {
  if (!l || !l.id || !l.code) return;
  const was = (cachedLeagues() || []).filter((x) => x.id !== l.id);
  set(HOME_KEY, JSON.stringify([{ id: l.id, code: l.code, name: l.name || '', members: 1, is_final: false }, ...was]));
}
function forgetLeft(id) {
  const had = cachedLeagues();
  if (!had) return;
  const left = had.filter((x) => x.id !== id);
  if (left.length === had.length) return;
  set(HOME_KEY, left.length ? JSON.stringify(left) : null);
  if (!left.length) setLeagueMember(false);
}
export function storeLeagueInvite(token) { if (parseLeagueInviteToken(token)) set(INVITE_KEY, JSON.stringify({ token, at: Date.now() })); }
export function readLeagueInvite() {
  try {
    const v = JSON.parse(get(INVITE_KEY) || 'null');
    if (!v || Date.now() - v.at > 7 * 86400000) return null;
    return parseLeagueInviteToken(v.token);
  } catch { return null; }
}
export const clearLeagueInvite = () => set(INVITE_KEY, null);

// ⚠️ THE APP REMOUNTS WHEN A GUEST SIGNS IN. AppGate unmounts AppInner while a
// new anonymous session's profile loads (App.jsx), so a sheet held in React
// state would vanish mid-join. The sheet's step lives here instead, the way
// /join/CODE keeps biq_pending_join: App reads it back on mount (inline, under
// the same key, to keep this file out of Home's eager graph).
//   { kind: 'join', token } | { kind: 'create', seed, vs, h2h, made? } | { kind: 'open', id }
export const LEAGUE_UI_KEY = 'biq_league_ui';
export function saveLeagueUi(v) {
  set(LEAGUE_UI_KEY, v ? JSON.stringify({ ...v, at: Date.now() }) : null);
  // A sheet mounted after a remount follows the step the unmounted one reached.
  try { window.dispatchEvent(new CustomEvent('biq:league-ui')); } catch { /* old WebView */ }
}
export function readLeagueUi() {
  try {
    const v = JSON.parse(get(LEAGUE_UI_KEY) || 'null');
    return v && Date.now() - v.at < 15 * 60000 ? v : null;
  } catch { return null; }
}
/** After a join or a create: tell the app to open the table (now, or on its next mount). */
export function announceLeagueOpen(id) {
  saveLeagueUi({ kind: 'open', id });
  try { window.dispatchEvent(new CustomEvent('biq:league-open', { detail: { id } })); } catch { /* old WebView */ }
}

// ── words ──
// In the player's language since i18n step 7 (the lg.* keys). The share card
// image stays English by design, so LeagueScreen hands it the English ones
// (LABEL_COPY, weekOfLabelEnglish).
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
/** The day letters Monday to Sunday in the player's language. */
export const dayLetters = () => t('lg.dayLetters').split(' ');
const dayDate = (day) => new Date(day * 86400000);
const dayLabelEnglish = (day) => { const d = dayDate(day); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
/** "13 Oct" for a day index ("13 oct" in Spanish). */
export function dayLabel(day) {
  return getLang() === 'en' ? dayLabelEnglish(day) : dayDate(day).toLocaleDateString(fmtLocale(), { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('.', '');
}
export const weekOfLabel = (weekStart) => t('lg.weekOf', { d: dayLabel(weekStart) });
export const weekOfLabelEnglish = (weekStart) => `Week of ${dayLabelEnglish(weekStart)}`;
/** "Oslo" for Europe/Oslo, "New York" for America/New_York. */
export function zoneCity(tz) { const s = String(tz || 'UTC').split('/').pop().replace(/_/g, ' '); return s || 'UTC'; }
export function whistleLine(meta) {
  if (!meta) return '';
  if (meta.is_final) return t('lg.finalLine', { week: weekOfLabel(meta.week_start) });
  return t('lg.whistle', { week: weekOfLabel(meta.week_start), city: zoneCity(meta.tz) });
}
export function ordinal(n) {
  const v = n % 100;
  const s = v >= 11 && v <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  return `${n}${s}`;
}
/** "=2" when shared, else "2". */
export const rankText = (rank, tied) => (tied ? `=${rank}` : String(rank));

// The Home card's "Final table is in" also clears on this device once opened,
// so it does not wait for the next fetch.
export const markFinalSeen = (id, weekStart) => set(SEEN_FINAL_PREFIX + id, String(weekStart));
export const seenFinal = (id, weekStart) => Number(get(SEEN_FINAL_PREFIX + id)) >= weekStart;

/** Line 2 of the Home card. */
export function homeCardLine(l) {
  if (!l) return '';
  if (l.last_final_unseen && !seenFinal(l.id, l.week_start - 7)) return t('lg.finalIn');
  const pts = l.my_points || 0;
  if (!l.my_rank || (pts === 0 && !l.leader_points)) return t('lg.pointsFrom');
  const place = `${l.my_tied ? '=' : ''}${ordinalText(l.my_rank, ordinal)}`;
  if (l.leader_name) return l.gap > 0 ? t('lg.behind', { place, gap: l.gap, name: l.leader_name }) : t('lg.level', { place, name: l.leader_name });
  return t('lg.pts', { count: pts, place, n: pts });
}

// English, for the share card image (English by design); labelText is the player's language.
export const LABEL_COPY = { crown: 'Winner', spoon: 'Wooden spoon', bottled: 'Bottled it', ghost: "Didn't turn up" };
export const labelText = (label) => (LABEL_COPY[label] ? t(`lg.lab.${label}`) : undefined);

/**
 * "The Lads, week of 13 Oct: Alex wins on 214. Wooden spoon: Sam. Bottled it: Jon."
 * A trimmed table (v4_3) names no wooden spoon: everyone on the lowest score
 * shares it and most of them are left out, so any name here could be one of
 * many. "Bottled it" is one player at most (the SQL's top_early_n = 1), so it
 * is named when that row is in the table and left out when it is not. The
 * winners are the crown rows (rank 1), in the first 10 unless more than ten
 * share first place, which this does not try to say.
 */
export function finalShareText(meta, rows, trimmed = false) {
  const winners = rows.filter((r) => r.labels?.includes('crown')).map((r) => r.name);
  const names = (lab) => rows.filter((r) => r.labels?.includes(lab)).map((r) => r.name);
  const and = (a) => (a.length <= 1 ? a.join('') : t('lg.and', { a: a.slice(0, -1).join(', '), b: a[a.length - 1] }));
  const top = rows[0]?.points || 0;
  const parts = [t('lg.fsHead', { name: meta.name, d: dayLabel(meta.week_start) })];
  if (winners.length === 1) parts.push(t('lg.fsWins', { name: winners[0], n: top }));
  else if (winners.length > 1) parts.push(t('lg.fsShare', { names: and(winners), n: top }));
  else parts.push(t('lg.fsNobody'));
  if (!trimmed && names('spoon').length) parts.push(t('lg.fsSpoon', { names: and(names('spoon')) }));
  if (names('bottled').length) parts.push(t('lg.fsBottled', { names: and(names('bottled')) }));
  return parts.join(' ');
}
// The two invites are in the sharer's language (i18n step 6; English pinned
// in tests/unit/i18n-last-english.test.js), and since step 7 the rest of this
// file's words too.
export const inviteShareText = (name, url) => t('share.leagueInvite', { name, url });

const GAME_NAME = { footle: 'Footle', trail: 'Transfer Trail', top10: 'Top 10', daily7: 'Daily 7' };
const h2hScore = (game, s) => (game === 'top10' ? `${s}/10` : game === 'daily7' ? `${s}/7` : s > 0 ? String(s) : 'X');
/** "Footle No. 166: 3 v your 5. Make it a week? {link}" */
export function h2hShareText(h, url) {
  if (!h || !GAME_NAME[h.game]) return null;
  const what = h.game === 'daily7' ? 'Daily 7' : t('share.h2hWhat', { game: GAME_NAME[h.game], edition: h.edition });
  return t('share.h2h', { what, mine: h2hScore(h.game, h.mine), theirs: h2hScore(h.game, h.theirs), url });
}
/** The name a head-to-head league starts with: "Alex v Sam". */
export function h2hLeagueName(rival, me) {
  const a = cleanLabel(me, 14), b = cleanLabel(rival, 14);
  return a && b ? t('lg.vs', { a, b }) : b ? t('lg.vsMe', { b }) : t('lg.matesLeague');
}

// English, as it always was; errorText is the player's language (lg.err.*).
export const ERROR_COPY = {
  bad_name: 'Pick another name for the league.',
  bad_display_name: 'Pick another name to play under.',
  rate_limited: 'Too many tries for now. Have another go in a bit.',
  too_many: "You're in ten leagues already. Leave one to join this.",
  full: 'This league is full: 1,000 players.',
  not_found: "That invite doesn't open a league. Ask for a fresh link.",
  // A code with no league behind it (9 Dec 2026): typed in "Got a code?", or a bare /l/CODE link.
  // "That invite… Ask for a fresh link" was said to someone who had typed a code and held no link.
  no_code: 'No league has that code. Check it and try again.',
  // A word typed in "Got a code?" that no league has (v4_6, 9 Dec 2026). "Or code": the box takes both.
  no_word: 'Nothing has that code or word. Check it and try again.',
  offline: "Couldn't reach Ball IQ. Check your connection and try again.",
  unavailable: "Leagues aren't open yet. Try again soon.",
};
/** An error code's words in the player's language; an unknown code reads as offline. */
export const errorText = (code) => t(`lg.err.${ERROR_COPY[code] ? code : 'offline'}`);
export const membersBucket =(n) => (n <= 2 ? '2' : n <= 5 ? '3-5' : '6+');
/**
 * Which day the week on screen calls today. A league keeps the time zone of
 * the phone that made it, so its day (`today`, from the server) can be a day
 * ahead of or behind the phone's, and the dailies run on the phone's. On
 * Alex's, 30 Nov 2026, a Monday still open was drawn as missed and Tuesday was
 * outlined: it was already Tuesday in the league's zone.
 *   mine  the day outlined: the phone's
 *   open  no day from this one on is a miss: it is still open in one of the two
 *   last  no day after this one is drawn
 * More than a day apart is no time zone (an old saved table, a wrong clock):
 * then the league's own day is all three, as it was. Points, the deadline and
 * who won are the server's and do not change.
 */
export function leagueDays(today, now = new Date()) {
  const phone = dayIndexForDate(now);
  if (!Number.isInteger(today) || Math.abs(phone - today) > 1) return { mine: today, open: today, last: today };
  return { mine: phone, open: Math.min(phone, today), last: Math.max(phone, today) };
}
export const leagueTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };
export const leagueThisWeek = (today) => leagueWeekStart(today);

/**
 * The labels the final table's share PICTURE prints beside a name (9 Dec 2026,
 * bug hunt of 1.9.3). On a trimmed table (v4_3) the picture shows the first 8
 * of the first 10 rows, so "Wooden spoon" and "Didn't turn up" would name a
 * few of the many who share them: in a league of 300 where six played, two
 * strangers were singled out as not turning up while 292 others were not.
 * The words beside the picture already leave the spoon out (finalShareText).
 * The crown is always whole (rank 1), and "Bottled it" is one player at most.
 */
export const shareCardLabels = (labels, trimmed = false) => (labels || []).filter((l) => !trimmed || l === 'crown' || l === 'bottled');

// ── calls ──
// Through the app's Supabase client, loaded on demand so this file stays light
// for the screens that import it. A missing function (migration not applied)
// is remembered for the session: one quiet miss, then no more calls TO THAT
// FUNCTION. It was one switch for all of them, so a single not-found answer
// (one function behind on a deploy) turned every league call off until the
// app was restarted. Any other failure is reported; the player being offline
// is dropped by the Sentry filter (lib/sentryNormalize.js).
const missing = new Set();
const report = (error, area) => {
  import('@sentry/react').then((S) => S.captureException(error, { tags: { area } })).catch(() => { /* reporting must not throw */ });
};
async function call(name, args) {
  if (missing.has(name)) return { error: { code: 'unavailable' } };
  try {
    const { supabase, readStoredSession } = await import('../supabase.js');
    // NO SESSION ON THIS PHONE, NO CALL (25 Nov 2026). Every league function
    // is for a signed-in player (a guest in a league has an anonymous
    // session). The "in a league" flag outlives a sign-out, so Home's league
    // row kept asking get_my_leagues as nobody on every visit, and the server
    // answered "permission denied" each time (BALL-IQ-3Y). Nothing is cleared
    // here on purpose: a storage read that fails once must never read as
    // "left the league" (the false-logout rule in supabase.js).
    if (!(await readStoredSession())) return { error: { code: 'signed-out' } };
    const { data, error } = await supabase.rpc(name, args || {});
    if (error) {
      if (error.code === 'PGRST202' || error.code === '42883' || /could not find the function/i.test(error.message || '')) {
        missing.add(name);
        report(error, `league-missing-${name}`);
        return { error: { code: 'unavailable' } };
      }
      report(error, `league-${name}`);
      return { error };
    }
    return { data };
  } catch (e) { return { error: e }; }
}
// A LEAGUE'S WORD (v4_6_league_words, 9 Dec 2026): HALVERTON for a creator's
// league, typed in "Got a code?" instead of its 8 characters. Not through call():
// a fresh install types the word before it has any session, and the lookup is
// granted to anon for exactly that (as room_lookup is). It answers only the
// league's code and name. A failed call is never told "no league has that
// word": offline, or unavailable while the function is not in the database.
//   { code, name } | { error: 'not_found' | 'offline' | 'unavailable' }
export async function leagueForWord(word) {
  try {
    const { supabase } = await import('../supabase.js');
    const { data, error } = await supabase.rpc('league_for_word', { p_word: String(word || '').toUpperCase().trim() });
    if (error) {
      if (error.code === 'PGRST202' || error.code === '42883' || /could not find the function/i.test(error.message || '')) return { error: 'unavailable' };
      report(error, 'league-league_for_word');
      return { error: 'offline' };
    }
    if (data && typeof data === 'object' && data.error === 'not_found') return { error: 'not_found' };
    if (!data || typeof data !== 'object' || !LEAGUE_CODE_RE.test(String(data.code || ''))) return { error: 'offline' };
    return { code: data.code, name: String(data.name || '') };
  } catch { return { error: 'offline' }; }
}
/**
 * What "Got a code?" opens for a league's code or word (lib/codeRoute.js):
 * the join sheet's token, as its invite link carries it, or an error code.
 * A word's token carries the league's name, and `typed` tells the sheet it
 * was typed, not sent by a mate ("Join Halverton", no "invited you").
 *   { token, typed } | { error }
 */
export async function leagueFromBox(code, route) {
  if (route === 'league') {
    const token = leagueInviteToken(code);
    return token ? { token, typed: false } : { error: 'no_code' };
  }
  const r = await leagueForWord(code);
  if (r.error) return { error: r.error === 'not_found' ? 'no_word' : r.error };
  const token = leagueInviteToken(r.code, r.name);
  return token ? { token, typed: true } : { error: 'no_word' };
}
const errCode = (r) => (r?.error ? (r.error.code === 'unavailable' ? 'unavailable' : 'offline') : r?.data?.error || null);

// Home's league card fetched once when it mounted, so a league made, joined or
// left in the same session did not show until the app restarted (found on the
// 1.8.7 Android walk: the "Invite a mate" pill could never appear for the
// league a player had just made). HomeScreen and LeagueHomeCard listen for
// this by its literal name, to keep this file out of Home's eager graph.
function announceLeaguesChanged() {
  try { window.dispatchEvent(new CustomEvent('biq:leagues-changed')); } catch { /* old WebView */ }
}

export async function createLeague({ name, displayName, seed = 'manual' }) {
  const r = await call('create_league', { p_name: name, p_tz: leagueTz(), p_display_name: displayName, p_seed: seed });
  const err = errCode(r) || (!r.data ? 'unavailable' : null);
  if (err) return { error: err };
  setLeagueMember(true);
  rememberMade(r.data);
  announceLeaguesChanged();
  flushLeagueOutbox().catch(() => {});
  return r.data;
}
export async function joinLeague({ code, displayName }) {
  const r = await call('join_league', { p_code: code, p_display_name: displayName });
  const err = errCode(r) || (!r.data ? 'unavailable' : null);
  if (err) return { error: err };
  setLeagueMember(true);
  announceLeaguesChanged();
  // Home is not on screen while a league is joined: fetch now, so the card is
  // remembered and stands there with the rest when the player gets back.
  getMyLeagues().catch(() => {});
  // Results finished before joining were waiting for a session.
  flushLeagueOutbox().catch(() => {});
  return r.data;
}
export async function leaveLeague(id) {
  const r = await call('leave_league', { p_league_id: id });
  if (!r.error) { forgetLeft(id); announceLeaguesChanged(); }
  return !r.error;
}
/** [] when not in any, null when the call failed or leagues are not live. */
export async function getMyLeagues() {
  const r = await call('get_my_leagues');
  if (r.error || !Array.isArray(r.data)) return null;
  setLeagueMember(r.data.length > 0);
  set(HOME_KEY, r.data.length ? JSON.stringify(r.data) : null);
  return r.data;
}
/** A new name on the profile is the name in every league table too. */
export async function renameInMyLeagues(name) {
  if (!isLeagueMember()) return false;
  const mine = await getMyLeagues();
  if (!mine?.length) return false;
  const done = await Promise.all(mine.map((l) => call('set_league_display_name', { p_league_id: l.id, p_name: name })));
  return done.some((r) => r.data === true);
}
// p_trim (v4_3, 9 Dec 2026): a table of more than 50 rows comes back as the
// first 10, then the player's own row with the one above and the one below,
// each with its true rank, plus `members` (the whole table's length),
// `trimmed` and `my_pos` (the player's 1-based place in the whole order).
// Clients up to 1.9.2 leave it out and get every row, as before.
export async function getLeagueTable(id, weekStart = null) {
  const r = await call('get_league_table', { p_league_id: id, p_week_start: weekStart, p_trim: true });
  return r.error ? null : r.data || null;
}
/** How many players the table holds: the server's `members`, else the rows (an answer from before v4_3). */
export const tableSize = (data) => (Number.isInteger(data?.members) && data.members > 0 ? data.members : (data?.rows || []).length);
/**
 * The rows a trimmed table leaves out between its 10th row and the player's
 * first shown row (the one above them): { after: 10, count }, or null when
 * nothing is left out there. From `my_pos`, never from ranks: a rank is
 * shared by everyone tied, a position is not. The rows left out after the
 * player's own (down to the bottom) are not counted or drawn (as drawn,
 * PROPOSAL-a-big-league-table.png).
 */
export function tableGap(data) {
  const rows = data?.rows || [];
  const pos = data?.my_pos;
  if (!data?.trimmed || !Number.isInteger(pos) || rows.length <= 10) return null;
  const count = pos - 12;
  return count > 0 ? { after: 10, count } : null;
}

// ── keeping a guest's league across a sign-in ──
// An anonymous player who signs in to an EXISTING account gets a new user id.
// Before the sign-in, a single-use token is issued for the anonymous id; after
// it, the account redeems it and the server moves the memberships and results.
// An email upgrade keeps the id and needs none of this.
export async function prepareLeagueClaim(fromUserId) {
  if (!fromUserId || !isLeagueMember()) return;
  const r = await call('league_issue_claim');
  if (typeof r.data === 'string' && r.data) set(CLAIM_KEY, JSON.stringify({ t: r.data, from: fromUserId, at: Date.now() }));
  else if (r.error) report(r.error, 'league-issue-claim');
}
/** The number of rows moved, or null when there was nothing to redeem. */
export async function redeemLeagueClaim(userId) {
  let c = null;
  try { c = JSON.parse(get(CLAIM_KEY) || 'null'); } catch { c = null; }
  if (!c || !c.t) return null;
  if (Date.now() - c.at > 30 * 60000) { set(CLAIM_KEY, null); return null; }
  if (!userId || c.from === userId) return null;
  // ⚠️ THE TOKEN IS ONLY THROWN AWAY ONCE THE SERVER HAS ANSWERED (23 Nov
  // 2026). It was cleared whatever came back, so one failed call at sign-in
  // lost a guest's league memberships and results for good. Three tries; a
  // token still unredeemed is kept and tried again at the next sign-in event
  // inside its thirty minutes.
  let r = null;
  for (const wait of [0, 1500, 5000]) {
    if (wait) await new Promise((res) => setTimeout(res, wait));
    r = await call('league_claim', { p_token: c.t });
    if (!r.error) break;
  }
  if (r.error) return null;   // each failed call was reported by call()
  set(CLAIM_KEY, null);
  const moved = Number(r.data) || 0;
  if (moved > 0) { setLeagueMember(true); announceLeaguesChanged(); }
  return moved;
}
export const hasPendingLeagueClaim = () => !!get(CLAIM_KEY);
