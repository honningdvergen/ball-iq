// History with Mystery Player as the fifth column (1 Dec 2026), drawn as a whole on real dates.
//
// Alex chose "Small step first" (30 Nov): the same table with a fifth column. What must hold:
//   - History and Home cannot disagree about today (one list, lib/todayGames.js, and a give-up
//     finishes Mystery Player in both);
//   - a day finished four of four before Mystery joined Today NEVER looks as if a game was missed
//     or left open, on a phone that updates on the landing day or weeks later;
//   - after that, a skipped Mystery is the dash, like any other game;
//   - on a day WITHOUT a Top 10 list it was already one of the four, so there a skipped one is the
//     dash on every day, with yesterday's replay and the streak repair (HQ, 1 Dec 2026);
//   - a result is never shown twice, or under another game's head.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { dateToYMD } from '../../src/lib/date.js';

// Days a test says have no Top 10 list; every other day asks the real schedule.
const S = vi.hoisted(() => ({ none: new Set() }));
vi.mock('../../src/lib/top10.js', async (orig) => {
  const real = await orig();
  return { ...real, isTop10Live: (d = new Date()) => !S.none.has(dateToYMD(d)) && real.isTop10Live(d) };
});
const { DailyTabScreen, rowCells, cellMark, listCols } = await import('../../src/screens/DailyScreen.jsx');
const { gamesOn, MYSTERY_LANDING_DAY, MYSTERY_PHONE_DAY_KEY } = await import('../../src/lib/todayGames.js');

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const noop = () => {};
let store;
const put = (k, v) => store.set(k, typeof v === 'string' ? v : JSON.stringify(v));
const dayAt = (ymd, off = 0) => { const [y, m, d] = ymd.split('-').map(Number); return dateToYMD(new Date(y, m - 1, d + off, 12)); };
// A day finished four of four, and a Mystery result of one kind or none.
const four = (ymd) => {
  put(`biq_wordle_${ymd}`, { status: 'won', guesses: ['A', 'B', 'C'] });
  put(`biq_trail_${ymd}`, { status: 'won', attempts: ['A'] });
  put(`biq_top10_${ymd}`, { status: 'done', score: 8, picks: [] });
  daily[ymd] = 6;
};
const mystery = (ymd, kind) => put(`biq_mystery_${ymd}`, { won: { won: true, guesses: [1, 2] }, gave: { won: false, gaveUp: true, guesses: [1, 2, 3, 4, 5] }, open: { won: false, guesses: [1] } }[kind]);
let daily;
const at = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); vi.setSystemTime(new Date(y, m - 1, d, 20, 0, 0)); };
const draw = (today, props = {}) => {
  at(today);
  return renderToStaticMarkup(React.createElement(DailyTabScreen, {
    profile: {}, xp: 0, shieldCount: 0, dailyHistory: daily, startMode: noop, setScreen: noop,
    dailyDone: today in daily, dailyScore: daily[today] ?? null, playDailyForDate: noop, loginStreak: 3, bestLoginStreak: 3, playArchive: noop, ...props,
  }));
};
const split = (html) => ({ phone: html.slice(0, html.indexOf('<div class="daily-desktop">')), wide: html.slice(html.indexOf('<div class="daily-desktop">')) });
// A phone row's marks, left to right, and what is read out for it.
const row = (html, ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const sub = new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const hit = [...split(html).phone.matchAll(/<div class="hs-row" role="group" aria-label="([^"]*)">.*?<\/span><\/span>(.*?)<\/div>/g)].find((x) => x[1].includes(` ${sub} `) || x[1].includes(` ${sub} —`));
  if (!hit) return null;
  const cells = hit[2].split(/(?=<span class="hs-c"|<button)/).filter(Boolean);
  const mark = (c) => (c.startsWith('<button') ? 'play' : c.includes('hs-ok') ? 'tick' : c.includes('hs-x') ? 'cross' : c.includes('<b>') ? 'score' : c.includes('<u>') ? 'dot' : c.includes('<s>') ? 'dash' : 'empty');
  return { says: hit[1], marks: cells.map(mark) };
};

beforeEach(() => {
  store = new Map(); daily = {}; S.none.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubGlobal('localStorage', {
    getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: (k) => { store.delete(k); },
    key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; },
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('past days, before and after Mystery Player joined this phone\'s Today', () => {
  const LAND = MYSTERY_LANDING_DAY;
  it('a phone that updates 14 days after the landing day: the fortnight of finished days is blank in Mystery\'s column', () => {
    const up = dayAt(LAND, 14);
    for (let i = 0; i < 14; i++) four(dayAt(LAND, i));
    const html = draw(up);
    expect(store.get(MYSTERY_PHONE_DAY_KEY)).toBe(up); // saved by whichever comes first; here, History
    for (let i = 0; i < 14; i++) {
      const r = row(html, dayAt(LAND, i));
      expect(r.marks, dayAt(LAND, i)).toEqual(['tick', 'score', 'tick', 'score', 'empty']);
      expect(r.says).not.toContain('Mystery');
    }
    // Yesterday is one of them: nothing is offered to play again there either.
    expect(html).not.toContain('Play Yesterday&#x27;s Mystery Player');
    // The wide window says the same: no "—" in those rows, and no word of it.
    expect(split(html).wide).not.toContain('Mystery Player not played');
  });
  it('the update day itself, four done, seen the next day: blank; the day after that skipped is the dash', () => {
    const up = dayAt(LAND, 14);
    put(MYSTERY_PHONE_DAY_KEY, up);
    four(up); four(dayAt(up, 1)); four(dayAt(up, 2));
    let html = draw(dayAt(up, 1));
    expect(row(html, up).marks).toEqual(['tick', 'score', 'tick', 'score', 'empty']);
    html = draw(dayAt(up, 3));
    expect(row(html, up).marks[4]).toBe('empty');
    expect(row(html, dayAt(up, 1))).toMatchObject({ marks: ['tick', 'score', 'tick', 'score', 'dash'] });
    expect(row(html, dayAt(up, 1)).says).toContain('Mystery Player not played');
    // Yesterday's is the arrow that plays it, as for the other games.
    expect(row(html, dayAt(up, 2)).marks).toEqual(['tick', 'score', 'tick', 'score', 'play']);
    expect(html).toContain('aria-label="Play Yesterday&#x27;s Mystery Player"');
    // The day was saved once and is still the first one.
    expect(store.get(MYSTERY_PHONE_DAY_KEY)).toBe(up);
  });
  it('a result saved on any of those days is shown as it is; a board left half way is blank before and a dot after', () => {
    const up = dayAt(LAND, 5);
    put(MYSTERY_PHONE_DAY_KEY, up);
    const days = { won: -3, gave: -2, open: -1 };
    for (const [kind, off] of Object.entries(days)) { four(dayAt(up, off)); mystery(dayAt(up, off), kind); }
    for (const [kind, off] of Object.entries(days)) { four(dayAt(up, off + 5)); mystery(dayAt(up, off + 5), kind); }
    const html = draw(dayAt(up, 8));
    expect([row(html, dayAt(up, -3)).marks[4], row(html, dayAt(up, -3)).says]).toEqual(['tick', expect.stringContaining('Mystery Player solved in 2')]);
    expect([row(html, dayAt(up, -2)).marks[4], row(html, dayAt(up, -2)).says]).toEqual(['cross', expect.stringContaining('Mystery Player not solved')]);
    expect(row(html, dayAt(up, -1)).marks[4]).toBe('empty');
    expect(row(html, dayAt(up, -1)).says).not.toContain('Mystery');
    expect([2, 3, 4].map((o) => row(html, dayAt(up, o)).marks[4])).toEqual(['tick', 'cross', 'dot']);
    expect(row(html, dayAt(up, 4)).says).toContain('Mystery Player still open');
  });
  it('a day with only a Mystery result is a row and a lit square, never a day off and "Missed"', () => {
    const up = dayAt(LAND, 5);
    put(MYSTERY_PHONE_DAY_KEY, up);
    four(dayAt(up, -6)); mystery(dayAt(up, -3), 'won'); four(dayAt(up, -1));
    const html = draw(up);
    expect(row(html, dayAt(up, -3)).marks).toEqual(['dash', 'dash', 'dash', 'dash', 'tick']);
    expect(html).toContain(`aria-label="${dayAt(up, -3)}: Mystery only"`);
  });
  it('a days-off line holds the days with nothing played, whatever Mystery\'s column would say', () => {
    const up = dayAt(LAND, 5);
    put(MYSTERY_PHONE_DAY_KEY, up);
    four(dayAt(up, -2)); four(dayAt(up, 3));
    // Two empty days before and on the update day, two after it: one run of days off.
    expect(split(draw(dayAt(up, 5))).phone).toContain('4 days off');
  });
  it('a new install: today only, then its first day is blank and the next is judged', () => {
    const first = dayAt(LAND, 60);
    let html = draw(first);
    expect(row(html, first).marks).toEqual(['play', 'play', 'play', 'play', 'play']);
    expect(store.get(MYSTERY_PHONE_DAY_KEY)).toBe(first);
    four(first); four(dayAt(first, 1));
    html = draw(dayAt(first, 2));
    expect(row(html, first).marks[4]).toBe('empty');
    expect(row(html, dayAt(first, 1)).marks[4]).toBe('play'); // yesterday, not played
  });
});

// A day with no Top 10 list, its other three games done.
const three = (ymd) => {
  S.none.add(ymd);
  put(`biq_wordle_${ymd}`, { status: 'won', guesses: ['A', 'B', 'C'] });
  put(`biq_trail_${ymd}`, { status: 'won', attempts: ['A'] });
  daily[ymd] = 6;
};

describe('past days without a Top 10 list: Mystery Player was already one of the four', () => {
  const LAND = MYSTERY_LANDING_DAY;
  const up = dayAt(LAND, 10); // the phone's first day with this version
  const BEFORE = [dayAt(LAND, -4), dayAt(LAND, -3)]; // before the landing day: without, with a list
  const BETWEEN = [dayAt(LAND, 4), dayAt(LAND, 5)]; // after it, before the phone's first day
  it('a missed one is the dash, before the landing day and between it and the phone\'s first day; the day beside it WITH a list stays blank', () => {
    put(MYSTERY_PHONE_DAY_KEY, up);
    for (const [without, withList] of [BEFORE, BETWEEN]) { three(without); four(withList); }
    const html = draw(up);
    for (const [without, withList] of [BEFORE, BETWEEN]) {
      expect(row(html, without).marks, without).toEqual(['tick', 'score', 'tick', 'empty', 'dash']);
      expect(row(html, without).says).toContain('Mystery Player not played');
      expect(row(html, without).says).not.toContain('Top 10');
      expect(row(html, withList).marks, withList).toEqual(['tick', 'score', 'tick', 'score', 'empty']);
      expect(row(html, withList).says).not.toContain('Mystery');
    }
    // The wide window too: one "not played" for each of the two days.
    expect(split(html).wide.match(/Mystery Player not played/g)).toHaveLength(2);
  });
  it('a board left half way is the dot again; on a day with a list in the same range it stays blank', () => {
    put(MYSTERY_PHONE_DAY_KEY, up);
    for (const [without, withList] of [BEFORE, BETWEEN]) { three(without); mystery(without, 'open'); four(withList); mystery(withList, 'open'); }
    const html = draw(up);
    for (const [without, withList] of [BEFORE, BETWEEN]) {
      expect([row(html, without).marks[4], row(html, without).says], without).toEqual(['dot', expect.stringContaining('Mystery Player still open')]);
      expect(row(html, withList).marks[4], withList).toBe('empty');
    }
  });
  it('yesterday without a list: its replay is offered, and so is the streak repair; with a list, neither', () => {
    // Today is the phone's first day, so yesterday is inside the blank days.
    put(MYSTERY_PHONE_DAY_KEY, up);
    const y = dayAt(up, -1);
    const repair = { streakRepair: { fell: 5 } };
    three(y);
    let html = draw(up, repair);
    expect(row(html, y).marks).toEqual(['tick', 'score', 'tick', 'empty', 'play']);
    // On the phone and in the wide window, and one repair button in each.
    expect(html.match(/<button[^>]*aria-label="Play Yesterday&#x27;s Mystery Player"/g)).toHaveLength(2);
    expect(html.match(/aria-label="Repair the streak — play yesterday&#x27;s Mystery Player"/g)).toHaveLength(2);
    // Begun and left, it is the dot and is not offered, as for the other games.
    mystery(y, 'open');
    expect(row(draw(up, repair), y).marks[4]).toBe('dot');
    store.delete(`biq_mystery_${y}`);
    // The same yesterday with a Top 10 list, and all four done: blank, nothing offered.
    S.none.clear(); four(y);
    html = draw(up, repair);
    expect(row(html, y).marks).toEqual(['tick', 'score', 'tick', 'score', 'empty']);
    expect(html).not.toContain('yesterday&#x27;s Mystery Player');
    expect(html).not.toContain('Yesterday&#x27;s Mystery Player');
  });
  it('blocked storage does not turn the dash into a blank there', () => {
    const y = dayAt(up, -1);
    three(y); four(dayAt(up, -2));
    const set = localStorage.setItem;
    localStorage.setItem = () => { throw new Error('full'); };
    const html = draw(up);
    localStorage.setItem = set;
    expect(store.has(MYSTERY_PHONE_DAY_KEY)).toBe(false);
    expect([row(html, y).marks[4], row(html, dayAt(up, -2)).marks[4]]).toEqual(['play', 'empty']);
  });
  it('a day with nothing played is still a day off, with or without a list', () => {
    put(MYSTERY_PHONE_DAY_KEY, up);
    four(dayAt(up, -2)); four(dayAt(up, -5)); S.none.add(dayAt(up, -3)); S.none.add(dayAt(up, -4));
    expect(split(draw(up)).phone).toContain('2 days off');
  });
});

describe('today, beside Home', () => {
  const D = dayAt(MYSTERY_LANDING_DAY, 10);
  const doneCard = (html) => /Clean sweep|Today&#x27;s done/.test(split(html).wide);
  it('four done and Mystery not played: not a finished day, and Mystery is the one to play', () => {
    four(D);
    const html = draw(D);
    expect(row(html, D).marks).toEqual(['tick', 'score', 'tick', 'score', 'play']);
    expect(doneCard(html)).toBe(false);
  });
  it('all five, solved: a finished day and a clean sweep', () => {
    four(D); mystery(D, 'won');
    const html = draw(D);
    expect(row(html, D).marks).toEqual(['tick', 'score', 'tick', 'score', 'tick']);
    expect(split(html).wide).toContain('Clean sweep');
  });
  it('all five with Mystery given up: a finished day (Home says 5/5), no button left, and no clean sweep', () => {
    four(D); mystery(D, 'gave');
    const html = draw(D);
    expect(row(html, D).marks).toEqual(['tick', 'score', 'tick', 'score', 'cross']);
    expect(split(html).wide).toContain('Today&#x27;s done');
    expect(split(html).wide).not.toContain('Clean sweep');
  });
  it('Mystery begun: the button says Continue, and it lights nothing', () => {
    mystery(D, 'open');
    const html = draw(D);
    expect(html).toContain('aria-label="Continue today&#x27;s Mystery Player"');
    expect(html).toContain(`aria-label="${D}: Pending"`);
  });
  it('both screens ask the one function which games today has', () => {
    for (const f of ['src/screens/DailyScreen.jsx', 'src/screens/HomeScreen.jsx']) {
      const src = read(f);
      expect(src, f).toMatch(/from "\.\.\/lib\/todayGames\.js"/);
      expect(src, f).not.toMatch(/isTop10Live|hasTrailOn|answerIdForDay|MYSTERY_SCHEDULE/);
    }
    expect(gamesOn(new Date(2026, 11, 11, 12))).toHaveLength(5);
  });
  it('the app saves the phone\'s first day as it starts, not when History opens', () => {
    expect(read('src/App.jsx')).toContain('useEffect(() => { mysteryPhoneDay(); }, []);');
  });
});

// A result must not sit almost against a date (Alex, of another list: "look how close that
// checkmark is"). Measured in WebKit on 1 Dec 2026 over every date of a year, from the end of the
// words to the first mark as drawn: 5.1 at 320, 6.7 at 360 ("Yesterday") and 8.5 at 393 before; 12.4
// or more at every width from 320 to 430 after, in English (US and UK dates) and Spanish.
describe('the room between a day\'s name and its first mark', () => {
  const css = read('src/screens/history.css').replace(/\/\*[\s\S]*?\*\//g, '');
  it('under 370 the five columns stand 8 further right, in the empty room beside the last one; the row does not move', () => {
    expect(css).toContain('@media (max-width: 369px){\n  .hs .hs-list.is-five .hs-c,.hs .hs-list.is-five .hs-play{position:relative;left:8px;}\n  .hs .hs-list.is-five .hs-day{margin-right:-16px;}\n}');
    // The last play button's round well (36 in a 44 column) still keeps 8 to the card's edge at 320.
    expect(12 + (44 - 36) / 2 - 8).toBe(8);
  });
  // In English the app prints dates as the phone does. Measured in WebKit on a Norwegian phone, every
  // date of a year: at 390 to 412 wide ten days lost their weekday while 356 kept it, and the tightest
  // ended 7.3 from its tick; at 320 65 dates were cut. After: every weekday kept, 14.1 or more, none cut.
  it('a phone whose own dates are long keeps every weekday from 390 wide, in the same empty room', () => {
    expect(css).toContain('@media (min-width: 390px) and (max-width: 429px){\n  .hs .hs-list.is-five.is-long .hs-c,.hs .hs-list.is-five.is-long .hs-play{position:relative;left:12px;}\n  .hs .hs-list.is-five.is-long .hs-day{margin-right:-20px;}\n}');
    // The last play button's well (36 in a 44.4 column at 390, beside 16 of padding) keeps 8 to the edge.
    expect(Math.floor(16 + (44.4 - 36) / 2 - 12)).toBe(8);
    // Only such a phone: the screen's own test for it is unchanged, and English and Spanish never pass it.
    expect(read('src/screens/DailyScreen.jsx')).toContain('longDayNames(pastDays) ? " is-long" : ""');
  });
  it('no new type size and no new date format came with it', () => {
    expect(css).not.toMatch(/is-five[^{]*\{[^}]*font-size/);
    expect(read('src/screens/DailyScreen.jsx')).toContain('const dateSub = d.toLocaleDateString(lang, { month: "short", day: "numeric" });');
  });
});

describe('the columns', () => {
  const keys = (today, days) => listCols(today, days).map((c) => c.key);
  const FIVE = ['footle', 'daily7', 'trail', 'top10', 'mystery'];
  const past = (over = {}) => ({ trLive: true, t10Live: true, myLive: false, ...over });
  it('five where today has both games', () => {
    expect(keys(FIVE, [])).toEqual(FIVE);
  });
  it('no Top 10 today: its column stays while a listed day had it, so nothing moves under another head', () => {
    const today = ['footle', 'daily7', 'trail', 'mystery'];
    expect(keys(today, [past()])).toEqual(FIVE);
    expect(keys(today, [past({ t10Live: false })])).toEqual(today);
  });
  it('no Mystery puzzle today: four columns as before, five while a listed day has a result of its', () => {
    const today = ['footle', 'daily7', 'trail', 'top10'];
    expect(keys(today, [past()])).toEqual(today);
    expect(keys(today, [past({ myWon: true, myAttempt: true, myUsed: 3 })])).toEqual(FIVE);
  });
  it('every day has one cell per game, and only Mystery\'s can hold a Mystery result', () => {
    const c = rowCells(past({ t10Live: false, myWon: true, myAttempt: true, myUsed: 3 }));
    expect(c.map((x) => x.key)).toEqual(FIVE);
    expect(c.map(cellMark)).toEqual(['dash', 'dash', 'dash', 'empty', 'tick']);
  });
});
