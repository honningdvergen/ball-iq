// What the league page's pitch card says (2 Dec 2026; drawn in ball-iq-audit
// 2026-12-01/league/set-dec2, the rules in LEAGUE-BUILD-BRIEF.md 1.3).
//
// Pure on its data: the week's rows and meta in; the headline, one or two small
// facts and the one action out. Nothing here scores, ranks or breaks a tie: the
// places, "tied", "tens" and "days" are the server's (v3_0_mates_leagues.sql,
// rank() over points, tens, days). This only says them.
//
//   play     { key: "daily7" }, the first scored game this phone has not
//            recorded today; null when none is left. Its name comes from the
//            key (LEAGUE_GAME); `game` is used only for a key not listed there
//   canSeeWeek  a finished week with a newer one after it (onThisWeek)
//   members  the whole table's length (v4_3, 9 Dec 2026) when the server sent
//            it: every "of N" and "N players" reads it, as a trimmed table's
//            rows are only some of the players. Without it the rows are counted.
//   trimmed  the rows are only some of the players (v4_3): how many share your
//            place is then not known, so the line names one of them ("Level
//            with Ben") and never counts the others.
//
// The headline is pieces: words, and { name } for a rival, so the page can let
// a very long name shorten word by word without cutting the sentence.
import { t } from '../i18n/index.js';
import '../i18n/en.js'; // the full English table: not on Home's eager path
import { ordinalText } from '../i18n/names.js';
import { ordinal, dayLabel, zoneCity, leagueTz } from './leagues.js';
import { leaguePoints } from './leagueResults.js';

/** The most each scored game can give, from the scoring itself: Footle solved first go,
 *  Transfer Trail with two clubs (the fewest a trail has), Daily 7 all right, Top 10 all ten. */
/** The most THIS play can give. Transfer Trail's depends on the day: 9 when the trail opens on two
 *  clubs, 8 on three (TRAIL_OPEN_THREE, trail.js), so its value rides on `play.max` from the day's
 *  real trail, and without it nothing is promised (never a point the player cannot get; review
 *  2 Dec 2026). The other three are fixed. */
export const LEAGUE_MAX = {
  footle: leaguePoints('footle', 1, true),
  trail: leaguePoints('trail', 2, true),
  daily7: leaguePoints('daily7', 7, true),
  top10: leaguePoints('top10', 10, true),
  // Mystery Player scores from Monday 7 Dec 2026 (leagueResults.js mysteryScoresOn); the page
  // offers it as a game to play only from then.
  mystery: leaguePoints('mystery', 1, true),
};

export function playMax(play) {
  if (!play) return null;
  if (play.key === 'trail') return Number.isInteger(play.max) ? play.max : null;
  return LEAGUE_MAX[play.key] || null;
}

/** Each scored game's own name, the product's, in every language. From the key, never from the
 *  results panel's row: a Footle already started is "Continue today's Footle" there. */
export const LEAGUE_GAME = { footle: 'Footle', daily7: 'Daily 7', trail: 'Transfer Trail', top10: 'Top 10', mystery: 'Mystery Player' };

/** A game's name: the product's own for the scored games. */
export const gameName = (play) => LEAGUE_GAME[play?.key] || play?.game || '';

// Far enough behind that the gap is no longer the news: your place leads, the gap goes small.
export const FAR_BEHIND = 40;

const NAME = '\u0001';
function withName(key, vars) {
  const s = t(key, { ...vars, name: NAME });
  const i = s.indexOf(NAME);
  if (i < 0) return [s];
  return [s.slice(0, i), { name: vars.name }, s.slice(i + 1)].filter((p) => p !== '');
}
/** The pieces as one string. */
export const plainText = (parts) => parts.map((p) => (typeof p === 'string' ? p : p.name)).join('');

const listNames = (list) => (list.length <= 1 ? list.join('') : t('lg.and', { a: list.slice(0, -1).join(', '), b: list[list.length - 1] }));
const nth = (rank) => ordinalText(rank, ordinal);
const placeOf = (r, n) => t(r.tied ? 'lg.jointOf' : 'lg.of', { place: nth(r.rank), n });
const differ = (a, b) => a != null && b != null && a !== b;

/**
 * { kind, head, headShort, won, facts: [{ text, worth }], action }
 *   kind     'live' | 'zero' | 'final'
 *   head     pieces (see above); headShort replaces it when it runs past two lines
 *   won      you won the week: the headline is yellow
 *   facts    one or two; `worth` is the points on offer, spoken with the button instead
 *   action   'play' | 'invite' | 'share' | 'week' | null; 'alone' for a league of one
 *            (the solid invite, and the quiet Play of `play` while a game is left)
 *   play     on 'alone', the game its quiet button plays (null: none left)
 */
export function leagueCard({ rows = [], meta = {}, play = null, canSeeWeek = false, members = null, trimmed = false }) {
  const me = rows.find((r) => r.is_me);
  const n = Number.isInteger(members) && members > 0 ? members : rows.length;
  if (!me) return null;
  const mi = rows.indexOf(me);

  // A LEAGUE OF ONE (part B, build 208; drawn in compose2/rules-table12): "Just you so far",
  // the week's points when there are some (a 0 means none recorded yet, not that nothing was
  // played), then what the next game can give or that today's are played. The invite is the
  // solid button and Play the quiet one (18 Nov 2026: 12 of the first 14 leagues never got a
  // second player). A finished week of one has nothing left to play.
  if (n === 1) {
    const solo = meta.is_final ? null : play;
    const max = playMax(solo);
    const pts = me.points > 0 ? { text: t('lg.ptsWeek', { count: me.points }) } : null;
    const next = solo ? (max ? { text: t('lg.upTo', { count: max, game: gameName(solo) }), worth: true } : null) : { text: t('lg.played') };
    return { kind: 'alone', head: [t('lg.justYou')], headShort: null, won: false, facts: [pts, next].filter(Boolean), action: 'alone', play: solo };
  }

  if (meta.is_final) {
    const winners = rows.filter((r) => r.rank === 1);
    const hi = winners[0]?.points || 0;
    if (!hi) return { kind: 'final', head: [t('lg.nobody')], headShort: null, won: false, facts: [], action: canSeeWeek ? 'week' : null };
    if (winners.includes(me)) {
      const others = winners.filter((r) => r !== me).map((r) => r.name);
      const head = others.length ? [t('lg.weWon', { names: listNames([t('lg.youName'), ...others]) })] : [t('lg.youWon')];
      const rest = rows.filter((r) => !winners.includes(r) && r.points > 0);
      const second = rest.filter((r) => r.rank === rest[0]?.rank);
      const gap = second.length ? hi - second[0].points : 0;
      let facts;
      if (others.length) facts = [t('lg.each', { count: hi })];
      else if (!second.length) facts = [t('lg.nPts', { count: hi }), t('lg.nPlayers', { n })];
      else if (gap > 0 && second.length <= 2) facts = [t('lg.aheadBy', { count: gap, name: listNames(second.map((r) => r.name)) })];
      else if (gap === 0 && second.length === 1 && differ(me.tens, second[0].tens)) facts = [t('lg.tensThan', { name: second[0].name })];
      else if (gap === 0 && second.length === 1 && differ(me.days, second[0].days)) facts = [t('lg.daysThan', { name: second[0].name })];
      else facts = [t('lg.nPts', { count: hi }), t('lg.nPlayers', { n })];
      return { kind: 'final', head, headShort: winners.length > 2 ? t('lg.youManyWon', { n: winners.length - 1 }) : null, won: true, facts: facts.map((text) => ({ text })), action: 'share' };
    }
    const names = winners.map((r) => r.name);
    const facts = me.tied
      ? [placeOf(me, n), t('lg.nPts', { count: me.points })]
      : [t('lg.finished', { place: placeOf(me, n) }), t('lg.nPts', { count: me.points })];
    return {
      kind: 'final',
      head: [t('lg.namesWon', { names: listNames(names), count: names.length })],
      headShort: names.length > 1 ? t('lg.manyWon', { n: names.length }) : null,
      won: false,
      facts: facts.map((text) => ({ text })),
      action: canSeeWeek ? 'week' : null,
    };
  }

  const max = playMax(play);
  const worth = play && max ? { text: t('lg.upTo', { count: max, game: gameName(play) }), worth: true } : null;
  const action = play ? 'play' : 'invite';

  if (rows.every((r) => !r.points)) {
    const facts = play ? [{ text: t('lg.first') }, worth] : [{ text: t('lg.played') }];
    return { kind: 'zero', head: [t('lg.zero')], headShort: null, won: false, facts: facts.filter(Boolean), action };
  }

  // Who the line is about: someone sharing your place first (the nearest in
  // the list), else the player directly above you, else (you are first) the one below.
  const level = me.tied ? rows.filter((r) => r !== me && r.tied && r.rank === me.rank) : [];
  const rival = level.length
    ? level.slice().sort((a, b) => Math.abs(rows.indexOf(a) - mi) - Math.abs(rows.indexOf(b) - mi))[0]
    : mi > 0 ? rows[mi - 1] : rows[1];
  const name = rival.name;
  const gap = Math.abs(rival.points - me.points);
  const isLevel = level.includes(rival);
  const above = !isLevel && rows.indexOf(rival) < mi;
  const tieBreak = !isLevel && gap === 0;
  let gapLine;
  if (isLevel) gapLine = level.length > 1 && !trimmed ? withName('lg.levelMore', { name, count: level.length - 1 }) : withName('lg.levelWith', { name });
  else if (tieBreak) gapLine = withName(above ? 'lg.tbBehind' : 'lg.tbAhead', { name });
  else gapLine = withName(above ? 'lg.behindBy' : 'lg.aheadBy', { name, count: gap });
  let reason = '';
  if (tieBreak) {
    if (differ(rival.tens, me.tens)) reason = above ? t('lg.theyTens', { name }) : t('lg.youTens');
    else if (differ(rival.days, me.days)) reason = above ? t('lg.theyDays', { name }) : t('lg.youDays');
  }
  const far = above && gap >= FAR_BEHIND;
  const head = far ? [placeOf(me, n)] : gapLine;
  const first = far ? plainText(gapLine) : reason || placeOf(me, n);
  const facts = [{ text: first }, play ? worth : { text: t('lg.played') }].filter(Boolean);
  return { kind: 'live', head, headShort: null, won: false, facts, action };
}

/** The Play button's printed words. */
export const playText = (play) => t('lg.playGame', { game: gameName(play) });
/** Its spoken name: the printed words, then the points once. */
export function playLabel(play) {
  const max = playMax(play);
  return max ? t('lg.playAria', { game: gameName(play), count: max }) : playText(play);
}

// The league's whistle and this phone's clock read the same?
function sameClock(meta, phoneTz) {
  if (!meta.tz || meta.tz === phoneTz) return true;
  try {
    const at = new Date(meta.whistle ? Date.parse(meta.whistle) - 60000 : Date.now());
    const f = (timeZone) => new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(at);
    return f(meta.tz) === f(phoneTz);
  } catch { return false; }
}

/**
 * The line under the league's name, long and short. The short one is shown
 * when the long one would not fit on one line; it drops a whole piece, never
 * cuts one. The league's city follows the time when its clock is not the phone's.
 */
export function headerLine(meta, phoneTz = leagueTz()) {
  if (!meta) return { long: '', short: '' };
  if (meta.is_final) return { long: t('lg.finalOf', { d: dayLabel(meta.week_start) }), short: t('lg.finalOfS', { d: dayLabel(meta.week_start) }) };
  const city = sameClock(meta, phoneTz) ? null : zoneCity(meta.tz);
  const left = Number.isInteger(meta.today) ? meta.week_start + 6 - meta.today : 6;
  if (left <= 0) return { long: city ? t('lg.tonightCity', { city }) : t('lg.tonight'), short: t('lg.tonightS') };
  const days = t('lg.daysLeft', { count: left });
  return { long: `${days} · ${city ? t('lg.endsSunCity', { city }) : t('lg.endsSun')}`, short: days };
}
