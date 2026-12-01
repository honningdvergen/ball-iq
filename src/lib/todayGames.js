// WHICH GAMES ARE TODAY'S DAILIES (1 Dec 2026). The app's one answer.
//
// Mystery Player joined Today as the fifth game, after Top 10 (Alex, 30 Nov
// 2026: "Yes, Mystery in Today"). Until then the rule was written out again in
// Home, in History, and four times in App.jsx (the "still open today" list, the
// day's keys, the Android widget and the streak credit). Now Home's rows and
// count, History's Today row, its "all done" and its columns, the finish panel,
// the widget and the credit all ask this file, so no two of them can disagree.
//
// THE RULE FOR TODAY HAS NO DATE IN IT. Footle and the Daily 7 are there every
// day; Transfer Trail, Top 10 and Mystery Player on a day they have a puzzle.
// "Today" is the phone's own calendar day, as for every daily.
//
// Not here, on purpose:
//   - Ballpark (preview builds): its row is in More modes, not in Today, so it
//     is not counted. It keeps its own save, XP and streak event.
//   - the mates' league, which scores Footle, the Daily 7, Transfer Trail and
//     Top 10 only (LEAGUE_GAMES in components/DailyDone.jsx).
//   - the website's front door (marketing/FrontDoor.jsx), which has its own list.
//
// CAREFUL: this is on Home's eager path (scripts/audit-home-budget.mjs). It
// imports only what Home already loads; never lib/trail.js.
import { dateToYMD } from './date.js';
import { hasTrailOn } from './trailDay.js';
import { isTop10Live } from './top10.js';
import { answerIdForDay, mysteryDayIndex, MYSTERY_ENABLED } from './mysteryPlayer.js';
import MYSTERY_SCHEDULE from '../data/mysterySchedule.json';

const safely = (f) => { try { return !!f(); } catch { return false; } };

/** Is there a Mystery Player puzzle on this day? */
export function hasMysteryOn(date = new Date()) {
  return MYSTERY_ENABLED && safely(() => answerIdForDay(MYSTERY_SCHEDULE, mysteryDayIndex(date)));
}

/** The rule itself: which of the three conditional games have a puzzle, in; the day's games in order, out. */
export function gamesFrom({ trail, top10, mystery }) {
  return ['footle', 'daily7', trail && 'trail', top10 && 'top10', mystery && 'mystery'].filter(Boolean);
}

/** The games of a day's Today, in the order every screen lists them. */
export function gamesOn(date = new Date()) {
  return gamesFrom({ trail: safely(() => hasTrailOn(date)), top10: safely(() => isTop10Live(date)), mystery: hasMysteryOn(date) });
}

/**
 * Is a saved Mystery Player board finished? Solved OR given up: a give-up
 * closes the day's puzzle and counts for the streak, as a lost Footle does.
 * History used to read only `won`, so after a give-up its Today row would
 * still have offered a game Home called done.
 */
export function mysteryFinished(save) {
  return !!(save && (save.won || save.gaveUp));
}

// ── PAST DAYS: WHEN IS A MISSING MYSTERY RESULT "NOT PLAYED"? ────────────────
//
// Only History asks this, for its rows and for the replay of yesterday they
// offer. A past day with a finished Mystery shows its result. Without one:
//
//   - A DAY WITH NO TOP 10 LIST: the dash, "not played", on every such day
//     Mystery had a puzzle. It was already the fourth of that day's games, so
//     a missing one really was missed. Neither of the two days below matters.
//   - A DAY WITH A TOP 10 LIST: blank, as for a game that did not exist that
//     day, on every day before Mystery was one of THIS PHONE's daily games;
//     after that, the dash, as for the other games.
//
// For the second kind, one fixed date cannot say when that was. The web gets
// the change the day it lands, testers with the next build, and store players
// whenever they update, perhaps weeks later; with a fixed date alone, every
// four-game day finished in between would read as a day with a game missed. So
// the blank runs up to AND INCLUDING the later of two days: the day the change
// landed, and the first day this version was opened on this phone.

/** The day Mystery Player in Today landed. The one fixed date; set when it lands. */
export const MYSTERY_LANDING_DAY = '2026-12-01';

/**
 * The first day this version was opened on this phone, as YYYY-MM-DD in the
 * phone's own calendar. Saved once, never overwritten, never sent or synced,
 * and not cleared by signing out: it is about the phone, not the player. A
 * second phone or a reinstall starts its own, which only turns a few dashes
 * into blanks.
 */
export const MYSTERY_PHONE_DAY_KEY = 'biq_mystery_today_since';
const YMD = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Read that day, saving `today` as it the first time. The app calls this as it
 * starts and History calls it as it draws, so whichever comes first saves it.
 * Where storage cannot be read or written, today is that day.
 */
export function mysteryPhoneDay(today = new Date(), storage) {
  const now = dateToYMD(today);
  try {
    // Touching localStorage can itself throw, so it is never a default argument.
    const ls = storage || globalThis.localStorage;
    const kept = ls.getItem(MYSTERY_PHONE_DAY_KEY);
    if (kept) return YMD.test(kept) ? kept : now;
    ls.setItem(MYSTERY_PHONE_DAY_KEY, now);
  } catch { /* blocked or full: today is that day */ }
  return now;
}

/**
 * On this PAST day, which had a Mystery puzzle, was it one of the day's games,
 * so that "no result" means it was not played? `hadTop10`: the day had a Top
 * 10 list. `landingDay` is an argument for the tests only; the app never
 * passes it.
 */
export function mysteryWasDaily(ymd, hadTop10, phoneDay, landingDay = MYSTERY_LANDING_DAY) {
  return !hadTop10 || ymd > (phoneDay > landingDay ? phoneDay : landingDay);
}
