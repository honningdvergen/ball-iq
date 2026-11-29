import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { mysteryDayIndex, MYSTERY_ANCHOR_DAY } from '../../src/lib/mysteryPlayer.js';

const APP = readFileSync(fileURLToPath(new URL('../../src/App.jsx', import.meta.url)), 'utf8');
const NOTIF = readFileSync(fileURLToPath(new URL('../../src/hooks/useLocalNotifications.js', import.meta.url)), 'utf8'); // the ask gate, extracted 2026-09-06 (E16 hook 6)

/**
 * A DAILY-ONLY PLAYER WAS INVISIBLE TO THE APP.
 *
 * Measured in prod on 2026-08-25: eight accounts held 20+ solved puzzles and
 * `profiles.games_played = 0`. Footle, Trail, Mystery and Stadiums each wrote
 * a `scores` row and XP; none of them touched the aggregate counters that the
 * quiz path maintains. Consequences: the friend-profile stat grid hid itself
 * entirely, the friends leaderboard sorted them last forever, and the
 * "enable daily reminders?" ask — gated on `biq_stats.gamesPlayed` — could
 * never fire for exactly the players who wanted daily reminders most.
 *
 * These are source-level guards on purpose. The defect was not a wrong value;
 * it was a MISSING CALL in four sibling branches, which is invisible to any
 * test that only exercises the branches that were already right.
 */
describe('every daily mode counts as a game played', () => {
  it('pairs recordPlay with awardXp in every mode that finishes a game', () => {
    // Five dailies — footle, trail, mystery, top 10, stadiums — plus online
    // multiplayer, which was the fifth branch to be missing it. Top 10 was
    // wired on the day it was built (2026-10-09).
    // 29 Nov 2026: and Ballpark, in a preview build (tests/unit/ballpark-daily.test.js).
    const calls = APP.match(/recordPlay\(/g) || [];
    expect(calls.length).toBe(7);
  });

  it('online multiplayer records a play, without inventing correct answers', () => {
    // ⚠️ THE SAME DEFECT, ONE MODE FURTHER ON. Measured 2026-09-04: six
    // accounts whose only `scores` rows are mp:race / mp:survival still read
    // games_played = 0, the most recent having played on 1 September. Online
    // was wired into XP in August and into `scores` on the 28th, and into the
    // counter never — so a player whose whole experience is rooms with friends
    // saw "0 games" on their own profile. Those are the invited players the
    // room funnel converts.
    const start = APP.indexOf('const onMpDone');
    expect(start).toBeGreaterThan(-1);
    const block = APP.slice(start, APP.indexOf("window.addEventListener('biq:mp-completed'", start));
    // null, never d.won: room_players has no per-player correct count, so this
    // must add a game and leave correct_answers alone.
    expect(block).toMatch(/recordPlay\(null\)/);
    expect(block).not.toMatch(/recordPlay\(d\.won/);
  });

  it.each(['footle', 'trail', 'mystery'])('the %s branch records a play', (game) => {
    // A mode can be tested in more than one branch (footle has a separate
    // rating-prompt branch that fires only on a win), so check EVERY branch
    // that awards XP — that is the one that owns "this puzzle is finished".
    const needle = `e?.detail?.game === '${game}'`;
    const windows = [];
    for (let i = APP.indexOf(needle); i !== -1; i = APP.indexOf(needle, i + 1)) {
      windows.push(APP.slice(i, i + 1400));
    }
    expect(windows.length).toBeGreaterThan(0);
    const xpBranches = windows.filter((w) => /awardXp\(/.test(w.slice(0, 400)));
    expect(xpBranches.length).toBeGreaterThan(0);
    for (const branch of xpBranches) expect(branch).toMatch(/recordPlay\(/);
  });

  it('the stadiums branch records a play even on a give-up', () => {
    const start = APP.indexOf('const onStadiumsDone');
    expect(start).toBeGreaterThan(-1);
    // ⚠️ BOUND THE WINDOW BY THE NEXT HANDLER, NOT BY A BYTE COUNT. This read
    // `start + 900` and broke the moment the handler grew — Stadiums started
    // feeding the card on 2026-09-10 and recordPlay simply fell out the far
    // end of the slice, failing a test whose actual claim (recordPlay sits
    // OUTSIDE the !d.gaveUp guard) was still perfectly true. A test that
    // measures in bytes fails on edits it does not care about.
    const end = APP.indexOf('const onStadiumsExit', start);
    expect(end).toBeGreaterThan(start);
    const block = APP.slice(start, end);
    // Outside the !d.gaveUp guard — played-and-stopped is still played.
    expect(block).toMatch(/recordPlay\(!d\.gaveUp/);
  });

  it('does not add a lower-is-better daily score to total_score', () => {
    // For the dailies `score` is ATTEMPTS USED: a Footle solved in 2 scores 2,
    // one solved in 6 scores 6. total_score is higher-is-better and drives the
    // leaderboard, so wiring one into the other would rank the worst players
    // top. increment_score must stay in the quiz path only.
    const rpcs = APP.match(/rpc\('increment_score'/g) || [];
    expect(rpcs.length).toBe(1);
  });

  it('reads the persisted snapshot, not React state, to increment', () => {
    // A setStats updater runs at render time, so a value computed inside it is
    // not readable on the next line — the Supabase push would silently never
    // fire. And these handlers close over whatever `stats` was when the effect
    // ran, so state goes stale. localStorage is the authority here.
    const start = APP.indexOf('const recordPlay');
    const fn = APP.slice(start, APP.indexOf('}, [user?.id]);', start));
    expect(fn).toMatch(/localStorage\.getItem\("biq_stats"\)/);
    expect(fn).toMatch(/const \{ error \} = await supabase/);   // resolves on error
  });

  it('is declared ABOVE the effect that lists it as a dependency', () => {
    // ⚠️ THIS EXACT ORDERING TOOK THE WHOLE APP DOWN ONCE.
    // recordPlay first landed just above handleComplete — ~100 lines
    // BELOW the effect that registers the daily listeners and names it in its
    // dependency array. A `const` is hoisted but sits in the temporal dead
    // zone, so the dep array threw `Cannot access 'recordPlay' before
    // initialization` on first render and every route under AppInner fell into
    // the error boundary.
    //
    // ESLint passed it. The production build passed it. All 403 tests passed
    // it. Only loading the page caught it — which is the whole reason
    // "verified" has to mean the page rendered.
    const decl = APP.indexOf('const recordPlay');
    const effect = APP.indexOf("window.addEventListener('biq:daily-completed'");
    expect(decl).toBeGreaterThan(-1);
    expect(effect).toBeGreaterThan(-1);
    expect(decl).toBeLessThan(effect);
  });

  it('makes the native notification bail visible to analytics', () => {
    // The web half already reported which gate it died at; the native half —
    // the one holding the single irreversible iOS permission prompt — returned
    // a bare false, so "never asked" and "asked and declined" looked identical.
    expect(NOTIF).toMatch(/engine: "native"/);
    const skips = NOTIF.match(/notif-prompt-skipped/g) || [];
    expect(skips.length).toBe(3);   // web bail, native bail, 24h-gap bail
  });
});

/**
 * The Mystery day index was UTC-based while every other daily rolls over at
 * LOCAL midnight. The two forms diverge in every timezone, not just western
 * ones: UTC-negative zones diverge in the local evening, UTC-positive zones in
 * the local early morning.
 */
describe('mysteryDayIndex rolls over at local midnight', () => {
  const idxFor = (y, m, d, h) => mysteryDayIndex(new Date(y, m, d, h, 0, 0));

  it('is stable across the whole of a local day', () => {
    const early = idxFor(2026, 7, 25, 1);
    const late  = idxFor(2026, 7, 25, 23);
    expect(late).toBe(early);
  });

  it('advances by exactly one at local midnight', () => {
    expect(idxFor(2026, 7, 26, 0) - idxFor(2026, 7, 25, 23)).toBe(1);
  });

  it('keeps the frozen anchor on its published date', () => {
    // MYSTERY_ANCHOR_DAY is puzzle #1 = 2026-08-03. Moving it re-dates every
    // puzzle in the archive.
    expect(idxFor(2026, 7, 3, 12)).toBe(MYSTERY_ANCHOR_DAY);
  });
});
