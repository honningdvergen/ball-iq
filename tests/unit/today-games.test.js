// Which games are today's dailies (1 Dec 2026, src/lib/todayGames.js).
//
// Mystery Player joined Today as the fifth game. The rule was written out in six places, so it
// could have been changed in five of them; this pins the one function, the days it has to get
// right, and (below) the rule for a PAST day with no Mystery result, which must never make a day
// finished four of four look as if a game was missed.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';

const S = vi.hoisted(() => ({ preview: false }));
vi.mock('../../src/lib/ballparkPreview.js', () => ({ get BALLPARK_PREVIEW() { return S.preview; }, get BALLPARK_LIVE() { return S.preview; } }));

const { gamesOn, gamesFrom, hasMysteryOn, mysteryFinished, mysteryPhoneDay, mysteryWasDaily, MYSTERY_LANDING_DAY, MYSTERY_PHONE_DAY_KEY } = await import('../../src/lib/todayGames.js');
const { TOP10_DAYS } = await import('../../src/data/top10Meta.js');
const { TOP10_ANCHOR_DAY } = await import('../../src/lib/top10.js');
const { MYSTERY_ANCHOR_DAY } = await import('../../src/lib/mysteryPlayer.js');
const SCHEDULE = JSON.parse(readFileSync(new URL('../../src/data/mysterySchedule.json', import.meta.url), 'utf8'));

// A day number as that day's local noon, and a small storage.
const dayOf = (n, h = 12) => { const u = new Date(n * 86400000); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), h); };
const mem = (init = {}) => { const m = new Map(Object.entries(init)); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); } }; };

afterEach(() => { S.preview = false; vi.unstubAllGlobals(); });

describe("today's games", () => {
  it('all five, in the one order every screen uses', () => {
    expect(gamesFrom({ trail: true, top10: true, mystery: true })).toEqual(['footle', 'daily7', 'trail', 'top10', 'mystery']);
    expect(gamesOn(dayOf(TOP10_ANCHOR_DAY + 50))).toEqual(['footle', 'daily7', 'trail', 'top10', 'mystery']);
  });
  it('a day without a Top 10 list: Mystery Player is the fourth, as before', () => {
    // The day before Top 10 #1, and (read against a schedule that has run dry) the day after the last.
    expect(gamesOn(dayOf(TOP10_ANCHOR_DAY - 1))).toEqual(['footle', 'daily7', 'trail', 'mystery']);
    expect(gamesOn(dayOf(TOP10_ANCHOR_DAY + TOP10_DAYS))).toEqual(['footle', 'daily7', 'trail', 'mystery']);
    expect(gamesFrom({ trail: true, top10: false, mystery: true })).toEqual(['footle', 'daily7', 'trail', 'mystery']);
  });
  it('a day without a Mystery puzzle: it is not listed and not counted', () => {
    expect(hasMysteryOn(dayOf(MYSTERY_ANCHOR_DAY))).toBe(true);
    expect(hasMysteryOn(dayOf(MYSTERY_ANCHOR_DAY - 1))).toBe(false);
    expect(hasMysteryOn(dayOf(MYSTERY_ANCHOR_DAY + SCHEDULE.length - 1))).toBe(true);
    expect(hasMysteryOn(dayOf(MYSTERY_ANCHOR_DAY + SCHEDULE.length))).toBe(false);
    expect(gamesFrom({ trail: true, top10: true, mystery: false })).toEqual(['footle', 'daily7', 'trail', 'top10']);
    expect(gamesFrom({ trail: true, top10: false, mystery: false })).toEqual(['footle', 'daily7', 'trail']);
    expect(gamesFrom({})).toEqual(['footle', 'daily7']);
  });
  it('no date in the rule: the day before the landing day, the day itself and the day after list the same five', () => {
    const [y, m, d] = MYSTERY_LANDING_DAY.split('-').map(Number);
    for (const off of [-1, 0, 1]) expect(gamesOn(new Date(y, m - 1, d + off, 12)), String(off)).toEqual(['footle', 'daily7', 'trail', 'top10', 'mystery']);
  });
  it('one answer for the whole of the phone\'s own day', () => {
    for (const h of [0, 12, 23]) {
      expect(gamesOn(dayOf(TOP10_ANCHOR_DAY - 1, h)), `${h}:00`).toEqual(['footle', 'daily7', 'trail', 'mystery']);
      expect(gamesOn(dayOf(TOP10_ANCHOR_DAY, h)), `${h}:00`).toEqual(['footle', 'daily7', 'trail', 'top10', 'mystery']);
    }
  });
  it('a preview build lists the same games: Ballpark\'s row is not in Today', () => {
    const d = dayOf(TOP10_ANCHOR_DAY + 50);
    const normal = gamesOn(d);
    S.preview = true;
    expect(gamesOn(d)).toEqual(normal);
    expect(normal).not.toContain('ballpark');
  });
  it('stays small: nothing here may pull a game\'s own data onto Home', () => {
    const src = readFileSync(new URL('../../src/lib/todayGames.js', import.meta.url), 'utf8');
    expect([...src.matchAll(/^import .*from '([^']+)';$/gm)].map((m) => m[1])).toEqual(
      ['./date.js', './trailDay.js', './top10.js', './mysteryPlayer.js', '../data/mysterySchedule.json']);
  });
});

describe('a finished Mystery Player', () => {
  it('solved or given up; not a board begun and left, and not nothing', () => {
    expect(mysteryFinished({ won: true, guesses: [{}] })).toBe(true);
    expect(mysteryFinished({ won: false, gaveUp: true, guesses: [{}] })).toBe(true);
    expect(mysteryFinished({ won: false, guesses: [{}] })).toBe(false);
    expect(mysteryFinished(null)).toBe(false);
    expect(mysteryFinished(undefined)).toBe(false);
  });
});

// The days a blank cell covers: up to and including the LATER of the landing day and the first day
// this version was opened on the phone. `missed` is a day whose empty Mystery cell is the dash.
const LAND = '2026-12-01';
// These are days WITH a Top 10 list; the days without one are in the next block.
const missed = (day, phoneDay) => mysteryWasDaily(day, true, phoneDay, LAND);

// HQ, 1 Dec 2026: on a day without a Top 10 list Mystery Player was already the fourth of the
// day's games, so a missing one really was missed, whatever the landing day or the phone's day.
describe('a past day with no Mystery result and no Top 10 list: always the dash', () => {
  const noTop10 = (day, phoneDay) => mysteryWasDaily(day, false, phoneDay, LAND);
  it('before the landing day, and on it; the same days with a Top 10 list are blank', () => {
    for (const d of ['2026-10-05', '2026-11-30', LAND]) expect([noTop10(d, LAND), missed(d, LAND)], d).toEqual([true, false]);
  });
  it('after the landing day and up to the phone\'s first day; the same days with a Top 10 list are blank', () => {
    for (const d of ['2026-12-02', '2026-12-14', '2026-12-15']) expect([noTop10(d, '2026-12-15'), missed(d, '2026-12-15')], d).toEqual([true, false]);
  });
  it('after both: the dash on every day', () => {
    expect([noTop10('2026-12-16', '2026-12-15'), missed('2026-12-16', '2026-12-15')]).toEqual([true, true]);
  });
  it('blocked storage changes nothing here: today stands in for the phone\'s day, and it is not asked', () => {
    expect([noTop10('2026-12-19', '2026-12-20'), missed('2026-12-19', '2026-12-20')]).toEqual([true, false]);
  });
});

describe('a past day with no Mystery result, on a day with a Top 10 list', () => {
  it('a phone that updates 14 days after the landing day: none of those days looks missed', () => {
    const store = mem();
    const updated = new Date(2026, 11, 15, 9);
    const phone = mysteryPhoneDay(updated, store);
    expect(phone).toBe('2026-12-15');
    // Seen that same evening, and a week later: the fortnight of four-game days stays blank.
    for (const seen of [updated, new Date(2026, 11, 22, 20)]) {
      const p = mysteryPhoneDay(seen, store);
      for (let d = 1; d <= 15; d++) expect(missed(`2026-12-${String(d).padStart(2, '0')}`, p), String(d)).toBe(false);
    }
  });
  it('the update day itself, four done, seen the next day: blank', () => {
    const store = mem();
    mysteryPhoneDay(new Date(2026, 11, 15, 8), store);
    expect(missed('2026-12-15', mysteryPhoneDay(new Date(2026, 11, 16, 8), store))).toBe(false);
  });
  it('a phone already on the new version that skips Mystery: the dash, from the next day on', () => {
    const store = mem();
    mysteryPhoneDay(new Date(2026, 11, 15), store);
    const later = mysteryPhoneDay(new Date(2026, 11, 20), store);
    expect(later).toBe('2026-12-15');
    for (const d of ['2026-12-16', '2026-12-17', '2026-12-19']) expect(missed(d, later), d).toBe(true);
  });
  it('a phone that had it before the landing day (a test build): blank to the landing day, the dash after', () => {
    expect(missed('2026-11-29', '2026-11-28')).toBe(false);
    expect(missed('2026-12-01', '2026-11-28')).toBe(false);
    expect(missed('2026-12-02', '2026-11-28')).toBe(true);
  });
  it('a new install, months later: its first day is blank, the next is judged', () => {
    const store = mem();
    expect(mysteryPhoneDay(new Date(2027, 2, 3, 22), store)).toBe('2027-03-03');
    const p = mysteryPhoneDay(new Date(2027, 2, 5), store);
    expect(missed('2027-03-03', p)).toBe(false);
    expect(missed('2027-03-04', p)).toBe(true);
  });
  it('blocked storage: today is that day, so every past day is blank', () => {
    const no = () => { throw new Error('SecurityError'); };
    expect(mysteryPhoneDay(new Date(2026, 11, 20), { getItem: no, setItem: no })).toBe('2026-12-20');
    // It can be read and not written (a full phone): the same.
    expect(mysteryPhoneDay(new Date(2026, 11, 20), { getItem: () => null, setItem: no })).toBe('2026-12-20');
    expect(missed('2026-12-19', '2026-12-20')).toBe(false);
    // And where the mention of localStorage itself throws.
    vi.stubGlobal('localStorage', undefined);
    expect(mysteryPhoneDay(new Date(2026, 11, 20))).toBe('2026-12-20');
  });
  it('a value that is not a day is not believed, and not overwritten either', () => {
    const store = mem({ [MYSTERY_PHONE_DAY_KEY]: 'x' });
    expect(mysteryPhoneDay(new Date(2026, 11, 20), store)).toBe('2026-12-20');
    expect(store.m.get(MYSTERY_PHONE_DAY_KEY)).toBe('x');
  });
  it('a clock set back: the day first saved stays, and nothing before it is called missed', () => {
    const store = mem();
    mysteryPhoneDay(new Date(2026, 11, 15), store);
    const back = mysteryPhoneDay(new Date(2026, 11, 5), store);
    expect(back).toBe('2026-12-15');
    expect(store.m.get(MYSTERY_PHONE_DAY_KEY)).toBe('2026-12-15');
    for (const d of ['2026-12-02', '2026-12-04']) expect(missed(d, back), d).toBe(false);
  });
  it('a second phone on the same account has its own day: more blanks there, never a miss the first one lacks', () => {
    const first = mysteryPhoneDay(new Date(2026, 11, 3), mem());
    const second = mysteryPhoneDay(new Date(2026, 11, 20), mem());
    expect([missed('2026-12-10', first), missed('2026-12-10', second)]).toEqual([true, false]);
    for (let d = 1; d <= 31; d++) { const day = `2026-12-${String(d).padStart(2, '0')}`; if (missed(day, second)) expect(missed(day, first), day).toBe(true); }
    // Nothing sends it, syncs it or clears it on sign-out.
    const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
    expect(read('src/useAuth.jsx')).not.toContain(MYSTERY_PHONE_DAY_KEY);
  });
  it('one fixed date, in one place', () => {
    expect(MYSTERY_LANDING_DAY).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(mysteryWasDaily(MYSTERY_LANDING_DAY, true, '2026-11-01')).toBe(false);
    for (const f of ['src/App.jsx', 'src/screens/HomeScreen.jsx', 'src/screens/DailyScreen.jsx']) {
      const src = readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
      expect(src, f).not.toContain('MYSTERY_LANDING_DAY');
      expect(src, f).not.toContain(`'${MYSTERY_LANDING_DAY}'`);
    }
  });
});
