// What Mystery Player sends when a result is shared (30 Nov 2026): the order of
// the guesses, the text, and where the picture's points go. shareCardV2.js
// draws the picture from huntLayout().
//
// It tells the hunt: the guesses IN THE ORDER THEY WERE MADE, climbing from
// cold to the player. The squares it replaces were sorted coldest first with
// nothing to say so, and no key to their colours. Alex: "I don't really know
// why it's yellow first, then red, then green."
// Nothing here may give the player away: no name, no club, no rank.
//
// ⚠️ ITS OWN FILE, NOT lib/mysteryPlayer.js, which Home loads eagerly. Only the
// game and the share picture import this.
import { heatPosition } from './mysteryHeat.js';
import { t } from '../i18n/index.js';
import '../i18n/en.js'; // ms.*: the full English table, not on Home's eager path

/**
 * The guesses in the order they were made, by the number each was saved with
 * (`at`, since 26 Nov 2026). ⚠️ THE ORDER IS NEVER INVENTED: a save from before
 * that, or one that spans it, has guesses without a number. Then `ordered` is
 * false and the rows come coldest first, as the old text had them.
 */
export function guessOrder(rows) {
  const numbers = new Set(rows.map((r) => r.at).filter((n) => n > 0));
  const ordered = numbers.size === rows.length;
  return { rows: [...rows].sort(ordered ? (a, b) => a.at - b.at : (a, b) => b.rank - a.rank), ordered };
}

/**
 * The order the screen lists the guesses in: the newest on top (30 Nov 2026;
 * Alex: "Van Basten is supposed to push Buffon down"). It was closest first.
 * Here because it reads the same `at`. A guess saved without a number keeps
 * its place under the numbered ones: its order is not known.
 */
export function newestFirst(rows) {
  return [...rows].sort((a, b) => (b.at || 0) - (a.at || 0));
}

// A face for cold, the sun behind a cloud for warm, fire for boiling: no key
// needed. The sun needs U+FE0F, or some phones draw it as a plain black sign.
const SIGN = { win: '✅', hot: '🔥', warm: '🌤️', cold: '🥶' };

const resultWords = (won, n) => (!won ? t('ms.gaveUp', { count: n }) : n === 1 ? t('ms.wonOne') : t('ms.won', { n }));
const askWords = (won, n) => t(!won ? 'ms.askGet' : n === 1 ? 'ms.askMatch' : 'ms.askFewer');

/** The line that goes under the picture, in the sharer's language; shareCard (App.jsx) adds the link. */
export function mysteryShareLine({ won, count }) {
  return `${resultWords(won, count)}. ${askWords(won, count)}`;
}

/** `hintWords`: the screen's words for the hints a solve took ("no hints"). */
export function buildMysteryShareText({ number, guesses = [], won, streak = 0, hintWords = '' } = {}) {
  const { rows } = guessOrder(guesses);
  const n = rows.length;
  const result = resultWords(won, n);
  return [
    `⚽ Ball IQ · Mystery Player${number > 0 ? ` #${number}` : ''}`,
    won && hintWords ? `${result} · ${hintWords}` : result,
    rows.map((r) => SIGN[r.band] || SIGN.cold).join('') + (won ? '' : '❓'),
    won && streak > 1 ? t('ms.streak', { n: streak }) : '',
    askWords(won, n),
  ].filter(Boolean).join('\n') + '\n\nhttps://balliq.app/mystery';
}

/** The picture's words. English, as every share picture is. */
export function shareWords({ won, count, streak = 0 }) {
  return {
    result: !won ? `Gave up after ${count} guess${count === 1 ? '' : 'es'}` : count === 1 ? 'Got it first time' : `Got it in ${count} guesses`,
    // No line about a near miss under the answer (Alex: "after you have
    // already answered correctly? that looks weird").
    // Its own name, as on the finish: Home's "N-day streak" counts every game.
    streak: won && streak > 1 ? `${streak}-day Mystery streak` : '',
    ask: !won ? 'Can you get it?' : count === 1 ? 'Can you match that?' : 'Can you do it in fewer?',
  };
}

/**
 * The picture's points: across by the order, up by how close, on the heat
 * bar's own scale (lib/mysteryHeat.js). A solve ends at the box's top right; a
 * give-up stops one step short of it. The line and the numbers say "in this
 * order", so they are only for an order that is known, and past twelve guesses
 * the numbers would not fit.
 */
export function huntLayout({ rows, pool, limits, won, ordered, box: { x0, x1, top, foot } }) {
  const y = (rank) => foot - (foot - top) * heatPosition(rank, pool);
  const n = rows.length, steps = won ? n - 1 : n;
  return {
    points: rows.map((r, i) => ({ x: steps > 0 ? x0 + (x1 - x0) * (i / steps) : x1, y: y(r.rank), band: r.band })),
    yHot: y(limits.hot),
    yWarm: y(limits.warm),
    line: ordered && n > 1,
    numbers: ordered && n <= 12,
  };
}
