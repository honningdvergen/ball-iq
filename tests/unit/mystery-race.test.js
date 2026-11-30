// The Mystery Player race's rules (src/lib/mysteryRace.js): which secret (never
// a daily from yesterday to 30 days on, never one raced this sitting), turn
// order with two to six players, a repeated guess refused with the turn kept,
// each player's closest rank, the win and who won, giving up. The rules Alex's
// build yes covers (28 Nov 2026; ball-iq-audit/2026-11-28/
// mystery-race-build-brief.md).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  RACE_AHEAD_DAYS, barredDailyIds, raceBank, pickSecret, newRace, nextUp, judgeGuess, playGuess,
  giveUpRace, closestBy, guesserOf, raceResult,
} from '../../src/lib/mysteryRace.js';
import { mysteryDayIndex, answerIdForDay, MYSTERY_ANCHOR_DAY } from '../../src/lib/mysteryPlayer.js';
import { mysteryAnswerIds } from '../../src/lib/scheduleRemote.js';

const read = (f) => readFileSync(fileURLToPath(new URL(`../../${f}`, import.meta.url)), 'utf8');
const ANSWERS = JSON.parse(read('src/data/mysteryAnswers.json'));
const SCHEDULE = JSON.parse(read('src/data/mysterySchedule.json'));
const day = (ymd) => mysteryDayIndex(new Date(`${ymd}T12:00:00`));
// A storage with nothing kept: mysteryAnswerIds then reads the bundled schedule.
const none = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const idsFor = (d) => mysteryAnswerIds(d, none);

describe('which secret: never a daily from yesterday to a month on', () => {
  it('bars yesterday, today and the next 30 days of the schedule, at several dates', () => {
    for (const ymd of ['2026-08-01', '2026-11-28', '2026-12-31', '2027-03-15', '2027-06-30']) {
      const d = day(ymd);
      const barred = barredDailyIds(d, idsFor);
      const bank = raceBank(ANSWERS, barred);
      for (let k = -1; k <= RACE_AHEAD_DAYS; k++) {
        const id = answerIdForDay(SCHEDULE, d + k);
        if (id) expect(bank, `${ymd} day ${k}`).not.toContain(id);
      }
      // Something is always left to race (648 answers, at most 32 barred).
      expect(bank.length, ymd).toBeGreaterThan(500);
      // A daily two days back or 31 days on is not barred for that reason.
      for (const k of [-2, RACE_AHEAD_DAYS + 1]) {
        const id = answerIdForDay(SCHEDULE, d + k);
        const elsewhere = [...Array(RACE_AHEAD_DAYS + 2)].some((_, j) => answerIdForDay(SCHEDULE, d - 1 + j) === id);
        if (id && ANSWERS.includes(id) && !elsewhere) expect(bank, `${ymd} ${k}`).toContain(id);
      }
    }
  });
  it('bars the kept site copy\'s answers as well as the bundled ones', () => {
    const d = MYSTERY_ANCHOR_DAY + 100;
    const kept = { [d]: ['Q1', 'QBUNDLED'], [d + 30]: ['Q2'], [d + 31]: ['Q3'] };
    const barred = barredDailyIds(d, (x) => kept[x] || []);
    expect([...barred].sort()).toEqual(['Q1', 'Q2', 'QBUNDLED']);
  });
  it('a schedule that throws for a day bars nothing for that day and never breaks the pick', () => {
    const barred = barredDailyIds(10, (x) => { if (x === 10) throw new Error('bad'); return [`Q${x}`]; });
    expect(barred.has('Q10')).toBe(false);
    expect(barred.has('Q11')).toBe(true);
  });
  it('only players the pool holds, each once', () => {
    expect(raceBank(['Q1', 'Q2', 'Q2', 'Q3', null], new Set(['Q3']), (id) => id !== 'Q1')).toEqual(['Q2']);
  });
  it('never one already raced this sitting while another is left; never null from a bank', () => {
    const bank = ['Q1', 'Q2', 'Q3'];
    for (let i = 0; i < 40; i++) expect(pickSecret(bank, { avoid: ['Q1', 'Q2'], rand: () => i / 40 })).toBe('Q3');
    // All raced: anything but the one just played.
    for (let i = 0; i < 40; i++) expect(pickSecret(bank, { avoid: ['Q1', 'Q2', 'Q3'], rand: () => i / 40 })).not.toBe('Q3');
    expect(pickSecret(['Q9'], { avoid: ['Q9'] })).toBe('Q9');
    expect(pickSecret([])).toBe(null);
  });
});

const ids = (n) => Array.from({ length: n }, (_, i) => i);
const play = (g, picks) => picks.reduce((st, p) => playGuess(st, p).game, g);

describe('turns', () => {
  it('one guess each, in play order, round and round, with 2 to 6 players', () => {
    for (let n = 2; n <= 6; n++) {
      let g = newRace(ids(n), 'S');
      const seen = [];
      for (let k = 0; k < 2 * n + 1; k++) {
        seen.push(g.turn);
        g = playGuess(g, { id: `P${k}`, rank: 100 + k }).game;
      }
      expect(seen, `n=${n}`).toEqual([...ids(n), ...ids(n), 0]);
      expect(nextUp(g, n - 1)).toBe(0);
    }
  });
  it('a start other than the first seat', () => {
    expect(newRace(ids(4), 'S', 2).turn).toBe(2);
    expect(newRace(ids(4), 'S', 5).turn).toBe(1);
  });
  it('a player anyone has guessed is refused and the turn is kept', () => {
    let g = play(newRace(ids(3), 'S'), [{ id: 'A', rank: 50 }, { id: 'B', rank: 9 }]);
    expect(g.turn).toBe(2);
    expect(judgeGuess(g, 'A')).toBe('repeat');
    const r = playGuess(g, { id: 'A', rank: 50 });
    expect(r.kind).toBe('repeat');
    expect(r.game).toBe(g);
    expect(r.game.turn).toBe(2);
    expect(r.game.guesses).toHaveLength(2);
  });
});

describe('closest so far', () => {
  it('each player\'s own best rank, null before their first guess', () => {
    const g = play(newRace(ids(3), 'S'), [{ id: 'A', rank: 970 }, { id: 'B', rank: 207 }, { id: 'C', rank: 30 }, { id: 'D', rank: 4461 }]);
    expect(closestBy(g)).toEqual({ 0: 970, 1: 207, 2: 30 });
    expect(closestBy(newRace(ids(2), 'S'))).toEqual({ 0: null, 1: null });
    expect(guesserOf(g).get('D')).toBe(0);
  });
});

describe('the end', () => {
  it('the first to name the secret wins; the number of the guess on the board', () => {
    let g = play(newRace(ids(2), 'S'), [{ id: 'A', rank: 9 }, { id: 'B', rank: 8 }, { id: 'C', rank: 7 }]);
    expect(raceResult(g)).toBe(null);
    const r = playGuess(g, { id: 'S', rank: 1 });
    expect(r.kind).toBe('win');
    expect(r.by).toBe(1);
    g = r.game;
    expect(g.over).toBe(true);
    expect(raceResult(g)).toEqual({ kind: 'win', winner: 1, at: 4 });
    expect(closestBy(g)[1]).toBe(1);
    // Nothing is played after the end.
    expect(playGuess(g, { id: 'X', rank: 3 }).kind).toBe('over');
    expect(giveUpRace(g)).toBe(g);
  });
  it('giving up: nobody wins, the board stays', () => {
    const g = giveUpRace(play(newRace(ids(4), 'S'), [{ id: 'A', rank: 9 }, { id: 'B', rank: 8 }]));
    expect(g.over && g.gaveUp).toBe(true);
    expect(raceResult(g)).toEqual({ kind: 'none', winner: null, at: 2 });
    expect(g.guesses).toHaveLength(2);
    expect(playGuess(g, { id: 'S', rank: 1 }).kind).toBe('over');
  });
});
describe('the screen holds to the rules', () => {
  const src = read('src/screens/MysteryRace.jsx');
  it('the name search asks for SUGGEST_MAX, as every guess box does', () => {
    const calls = src.match(/rank(Player|List)Suggestions\([^)]*\)/g) || [];
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) expect(c).toContain('SUGGEST_MAX');
  });
  it('never touches a daily: no save, no streak, no XP, no daily event, not the daily screen', () => {
    for (const bad of ['saveMysteryResult', 'loadMysteryResult', 'computeMysteryStreak', 'mysteryXp', 'biq:daily-completed', 'biq:archive-completed', 'localStorage', './MysteryPlayer.jsx']) {
      expect(src, bad).not.toContain(bad);
    }
    expect(src).toContain('barredDailyIds');
  });
  it('the scoreboard says what its numbers are once, above every chip (30 Nov 2026)', () => {
    // One caption for the eye (the group's name says it to a screen reader), and no "Closest" in a chip.
    expect(src).toContain('<p className="mq-label mpr-cap" aria-hidden="true">{t("race.closestSoFar")}</p>');
    expect(src).toContain('role="group" aria-label={t("race.closestSoFar")}');
    expect(src).toContain('aria-label={c == null ? t("race.noGuess") : t("race.closestAria", { r: num(c) })}');
    expect(src).not.toContain('"race.closest"');
    const css = read('src/screens/mysteryRace.css');
    // No letter is clipped: the name's box is taller than its line, and takes that room back.
    expect(css).toContain('.mpr .mpr-sc-t b { padding: 3px 0; margin: -3px 0; }');
    // The field keeps its focus between turns, so the keyboard is up for most of a race: the
    // caption gives way to it only where there is no room for both, never on every phone.
    expect(css).toContain('.mpr.is-short .mpr-cap { display: none; }');
    expect(css).not.toContain('.mpr.is-kb .mpr-cap');
    expect(src).toContain('const CAPTION_ROOM = 400;');
    expect(src).toContain('const short = compact && visibleBottom(kbInset) < CAPTION_ROOM;');
  });
  it('is its own lazy chunk, opened from LocalGameScreen', () => {
    const lp = read('src/screens/LocalPlay.jsx');
    expect(lp).toMatch(/lazy\(\(\) => import\("\.\/MysteryRace\.jsx"\)\)/);
    expect(lp).not.toMatch(/^import .*MysteryRace/m);
  });
});

// 28 Nov 2026: the first race played from the build had Sven-Göran Eriksson as
// its secret (a manager; four Swedish lower-division clubs as a player). The
// answers file holds people the daily refuses; the schedule holds only those
// who passed the fame bar.
describe('the race draws its secret from the daily schedule', () => {
  const screen = read('src/screens/MysteryRace.jsx');
  const SCHEDULE = JSON.parse(read('src/data/mysterySchedule.json'));
  it('the screen hands raceBank the schedule, not the whole answers file', () => {
    expect(screen).toContain('raceBank(DAILY_SCHEDULE,');
    expect(screen).not.toContain('raceBank(ANSWER_IDS,');
  });
  it('the schedule leaves plenty to race after the month is barred, and no one twice', () => {
    expect(new Set(SCHEDULE).size).toBe(SCHEDULE.length);
    expect(SCHEDULE.length - 32).toBeGreaterThan(300);
  });
  it('the manager who started this is not a secret', () => {
    expect(SCHEDULE).not.toContain('Q218369');
  });
});
