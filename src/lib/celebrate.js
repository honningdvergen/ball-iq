// CONFETTI ONLY FOR RARE WINS (motion batch E, item 10; Alex, 14 Dec 2026: "Yes, all five").
//
// Confetti fell over the finish on most daily wins, for up to about 14 seconds.
// It is kept for a perfect Daily 7 (7 of 7), a perfect Top 10, the streak
// milestones (Home, lib/heldToasts.js) and a player's FIRST EVER win of a mode
// (Footle, Transfer Trail, Mystery Player, a Stadiums league). An ordinary win
// gets none. Where it stays it starts as the card lands, not before (motion
// audit C3): the result card's rise (resultCard.css rc-in) is CARD_LANDS_MS long.
//
// "First ever" is read from what this phone already keeps, one save per board
// (biq_wordle_<day>, biq_trail_<day>, biq_mystery_<day>, biq_stadiums_v1_<league>):
// nothing new is saved. The board being played is left out, so the answer is the
// same before and after its own result is written. With no storage to read, the
// answer is "won before": no confetti on a guess.

/** How long the result card takes to rise into place (resultCard.css, rc-in .42s). */
export const CARD_LANDS_MS = 420;

/**
 * Has this phone a win saved on any board but `ownKey`?
 * @param {RegExp} pattern   the mode's save keys
 * @param {string} ownKey    the board being played now (not counted)
 * @param {(save: any, key: string) => boolean} isWin
 */
export function wonBefore(pattern, ownKey, isWin) {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k === ownKey || !pattern.test(k)) continue;
      try { if (isWin(JSON.parse(localStorage.getItem(k)), k)) return true; } catch { /* an unreadable save is not a win */ }
    }
    return false;
  } catch {
    return true;
  }
}

/** Reduce Motion: confetti is skipped (Confetti.jsx), and nothing waits for a card that does not rise. */
export const isCalm = () => {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
};

/**
 * The score's buzz, as the result lands (motion batch E, item 11, 14 Dec 2026). The big number
 * counted up from 0 and buzzed when the count ended; the number is now simply there, and the
 * buzz comes when its card has landed. Nothing scored, no buzz, as before. Reduce Motion: at once.
 */
export function buzzOnLanding(haptic, score, ms) {
  if (!(Number(score) > 0) || typeof haptic !== "function") return undefined;
  const id = setTimeout(() => haptic("correct"), isCalm() ? 0 : ms);
  return () => clearTimeout(id);
}
