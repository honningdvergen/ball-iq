// The Mystery Player race: pass and play's fifth mode (screens/MysteryRace.jsx),
// as pure functions so the rules can be tested without rendering
// (tests/unit/mystery-race.test.js).
//
// Drawn and approved on 28 Nov 2026 (ball-iq-audit/2026-11-28/mystery-race/
// mystery-race-1.png; Alex, "Yes, build it"). The brief is ball-iq-audit/
// 2026-11-28/mystery-race-build-brief.md. THE RULES his yes covers: two to six
// players on one phone, one secret player, one guess per turn in play order,
// one shared board (everyone sees every guess, its rank and its four tiles),
// the first to name the secret player wins. No hints of any kind.
//
// What HQ settled where the drawing is silent (each is one constant or one
// function here, for Alex to overrule):
//   - the secret is one of the daily's own answers (mysterySchedule.json:
//     the players who passed the fame bar, past days and future), at
//     random, never the daily's answer for yesterday, today or the next
//     RACE_AHEAD_DAYS days, and not one already raced this sitting;
//   - a player anyone has already guessed is refused and the turn is kept;
//   - giving up ends the race with nobody winning.
// The race never reads or writes a daily's save, never counts toward a streak
// or the day's four, pays no XP and sends no daily-completed event: nothing
// here touches storage or the window.

/** The mode's id in pass and play's config (LocalPlay.jsx). */
export const RACE_MODE = 'race';
/**
 * How far ahead the daily's answers are kept out of the race. A race cannot
 * hand a player the daily they (or a mate on another phone) will meet in the
 * next month. Yesterday's is barred too, for a phone whose clock is a day out.
 */
export const RACE_AHEAD_DAYS = 30;
export const RACE_BACK_DAYS = 1;

// ── Which player ────────────────────────────────────────────────────────────
/**
 * Every daily answer id from `dayIndex - back` to `dayIndex + ahead`, both
 * ends included. `idsForDay(d)` returns the ids the daily may play on day d
 * (screens pass lib/scheduleRemote.js mysteryAnswerIds: the kept site copy's
 * and the bundled one's, so a re-planned schedule is barred under both).
 */
export function barredDailyIds(dayIndex, idsForDay, { back = RACE_BACK_DAYS, ahead = RACE_AHEAD_DAYS } = {}) {
  const barred = new Set();
  for (let d = dayIndex - back; d <= dayIndex + ahead; d++) {
    let ids = [];
    try { ids = idsForDay(d) || []; } catch { ids = []; }
    for (const id of ids) if (id) barred.add(id);
  }
  return barred;
}

/**
 * The secrets a race may play: the curated answers that are not barred and
 * that this build's pool holds (`inPool(id)`, so the board can rank them).
 * In the answers' own order.
 */
export function raceBank(answerIds, barred, inPool = () => true) {
  const seen = new Set();
  const out = [];
  for (const id of answerIds || []) {
    if (!id || seen.has(id) || barred.has(id) || !inPool(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/**
 * One secret from the bank at random, avoiding the ones raced this sitting
 * (`avoid`) while any other is left; null for an empty bank.
 */
export function pickSecret(bank, { avoid = [], rand = Math.random } = {}) {
  if (!bank || bank.length === 0) return null;
  let pool = bank.filter((id) => !avoid.includes(id));
  if (pool.length === 0) pool = bank.filter((id) => id !== avoid[avoid.length - 1]);
  if (pool.length === 0) pool = bank;
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}

// ── A race ──────────────────────────────────────────────────────────────────
/**
 * A fresh race: `order` is the player ids in play order, `start` the index of
 * who goes first, `secret` the secret player's id. guesses: [{ id, by, rank }]
 * oldest first.
 */
export function newRace(order, secret, start = 0) {
  const n = order.length;
  return {
    order: [...order],
    secret,
    turn: n ? order[((start % n) + n) % n] : null,
    guesses: [],
    over: false,
    winner: null,
    gaveUp: false,
  };
}

/** The next player in play order after `from`. */
export function nextUp(g, from) {
  const n = g.order.length;
  if (!n) return null;
  const at = g.order.indexOf(from);
  return g.order[(at + 1) % n];
}

/**
 * What a guess would do on this turn, without doing it:
 *  "win"    - the secret player;
 *  "guess"  - anyone else not guessed yet;
 *  "repeat" - a player anyone has guessed already (refused; the turn is kept);
 *  "over"   - the race has ended.
 */
export function judgeGuess(g, id) {
  if (g.over || g.turn == null || !id) return 'over';
  if (g.guesses.some((x) => x.id === id)) return 'repeat';
  return id === g.secret ? 'win' : 'guess';
}

/**
 * One guess on one turn: { id, rank } (rank from lib/mysteryPlayer.js
 * rankPool). Returns { game, kind, by }: the race after it (the same object
 * when the guess was refused), what it was and whose turn it was. A guess
 * passes the turn on; naming the secret ends the race with that player the
 * winner.
 */
export function playGuess(g, { id, rank } = {}) {
  const kind = judgeGuess(g, id);
  const by = g.turn;
  if (kind === 'over' || kind === 'repeat') return { game: g, kind, by };
  const next = { ...g, guesses: [...g.guesses, { id, by, rank: kind === 'win' ? 1 : rank }] };
  if (kind === 'win') { next.over = true; next.winner = by; next.turn = null; }
  else next.turn = nextUp(g, by);
  return { game: next, kind, by };
}

/** Giving up: the race ends, nobody wins, the board stays. */
export function giveUpRace(g) {
  if (g.over) return g;
  return { ...g, over: true, gaveUp: true, winner: null, turn: null };
}

/** Each player's best (lowest) rank so far; null before their first guess. */
export function closestBy(g) {
  const best = Object.fromEntries(g.order.map((id) => [id, null]));
  for (const x of g.guesses) {
    if (typeof x.rank !== 'number') continue;
    if (best[x.by] == null || x.rank < best[x.by]) best[x.by] = x.rank;
  }
  return best;
}

/** Who made each guess, by the guessed player's id. */
export function guesserOf(g) {
  return new Map(g.guesses.map((x) => [x.id, x.by]));
}

/**
 * The end: { kind: "win", winner, at } (at = the winning guess's number on the
 * shared board, 1 for the first guess) or { kind: "none", at: guesses made }
 * after a give-up. Null while the race is on.
 */
export function raceResult(g) {
  if (!g.over) return null;
  if (g.winner != null) return { kind: 'win', winner: g.winner, at: g.guesses.findIndex((x) => x.id === g.secret) + 1 };
  return { kind: 'none', winner: null, at: g.guesses.length };
}
