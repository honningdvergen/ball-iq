// Mystery Player's shared result, the picture and the text (30 Nov 2026).
// Alex on the squares it sent: "I don't really know why it's yellow first, then
// red, then green ... it doesn't like intrigue me in order to try it myself";
// on the hunt that replaced them: "a clear step up", then "Yes, build it".
// Drawings: ball-iq-audit 2026-11-30/mystery-share/mystery-share-v2.png.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import en from '../../src/i18n/en.js';
import es from '../../src/i18n/es.js';
import { guessOrder, newestFirst, buildMysteryShareText, mysteryShareLine, shareWords, huntLayout } from '../../src/lib/mysteryShare.js';
import { bandLimits, bandFor } from '../../src/lib/mysteryPlayer.js';

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const POOL = 9030;
const g = (ranks) => ranks.map((rank, i) => ({ rank, band: bandFor(rank, POOL), at: i + 1 }));
const EIGHT = [7031, 2480, 4105, 610, 1320, 74, 5, 1];
// The screen hands its rows over best first, so the order has to come from `at`.
const bestFirst = (rows) => [...rows].sort((a, b) => a.rank - b.rank);

describe('the order of the guesses', () => {
  it('is the order they were made, whatever order the rows come in', () => {
    const o = guessOrder(bestFirst(g(EIGHT)));
    expect(o.ordered).toBe(true);
    expect(o.rows.map((r) => r.rank)).toEqual(EIGHT);
  });
  it('is never invented: a save with one guess unnumbered, or two with one number, has none', () => {
    const some = g(EIGHT); delete some[2].at;
    const twice = g(EIGHT); twice[3].at = 2;
    for (const rows of [some, twice]) {
      const o = guessOrder(bestFirst(rows));
      expect(o.ordered).toBe(false);
      // Coldest first, as the old text had it, so the answer still ends the row.
      expect(o.rows.at(-1).rank).toBe(1);
    }
  });
  it('leaves the rows it was given alone, and takes an empty list', () => {
    const rows = bestFirst(g(EIGHT)); const before = JSON.stringify(rows);
    guessOrder(rows);
    expect(JSON.stringify(rows)).toBe(before);
    expect(guessOrder([])).toEqual({ rows: [], ordered: true });
  });
});

describe('the text', () => {
  const text = (over = {}) => buildMysteryShareText({ number: 120, guesses: bestFirst(g(EIGHT)), won: true, ...over });
  it('asks, tells the hunt in order, and challenges', () => {
    expect(text()).toBe('⚽ Ball IQ · Mystery Player #120\nWho am I? I got it in 8 guesses\n🥶🥶🥶🌤️🥶🔥🔥✅\nCan you do it in fewer?\n\nhttps://balliq.app/mystery');
  });
  it('says the hints when the screen hands them over, on a solve only', () => {
    expect(text({ hintWords: 'no hints' })).toContain('\nWho am I? I got it in 8 guesses · no hints\n');
    expect(text({ won: false, guesses: g([6800, 12]), hintWords: '1 hint' })).not.toContain('hint');
  });
  it('one guess, a give-up and a streak each have their own words', () => {
    expect(text({ guesses: g([1]) })).toBe('⚽ Ball IQ · Mystery Player #120\nWho am I? I got it first time\n✅\nCan you match that?\n\nhttps://balliq.app/mystery');
    expect(text({ won: false, guesses: g([6800, 410, 12]) })).toBe('⚽ Ball IQ · Mystery Player #120\nWho am I? I gave up after 3 guesses\n🥶🌤️🔥❓\nCan you get it?\n\nhttps://balliq.app/mystery');
    expect(text({ streak: 3 })).toContain('✅\n3-day Mystery streak\nCan you do it in fewer?');
    expect(text({ streak: 1 })).not.toContain('streak');
  });
  it('says nothing about a miss, and gives no rank, name or club away', () => {
    const out = text({ guesses: bestFirst(g(EIGHT)).map((r) => ({ ...r, name: 'NAME', club: 'CLUB' })) });
    expect(out).not.toMatch(/rank|close|NAME|CLUB|7,?031/i);
  });
  it('the streak has no fire: fire is Boiling here', () => {
    for (const table of [en, es]) expect(table['ms.streak']).not.toContain('🔥');
    // Named, as every game's own streak is (streak-labels-name-their-source
    // sweeps the code, and cannot see a line kept in the language files).
    for (const table of [en, es]) expect(table['ms.streak']).toContain('Mystery');
  });
  it('every word is in both languages, and the squares\' words are gone', () => {
    for (const k of ['ms.wonOne', 'ms.won', 'ms.gaveUp_one', 'ms.gaveUp_other', 'ms.streak', 'ms.askFewer', 'ms.askMatch', 'ms.askGet']) {
      expect(en[k], k).toBeTruthy(); expect(es[k], k).toBeTruthy();
    }
    for (const k of Object.keys(en)) expect(k).not.toMatch(/^share\.mystery/);
  });
});

describe('the line under the picture', () => {
  it('is the text\'s own question, result and challenge, not "Can you beat it?"', () => {
    expect(mysteryShareLine({ won: true, count: 8 })).toBe('Who am I? I got it in 8 guesses. Can you do it in fewer?');
    expect(mysteryShareLine({ won: true, count: 1 })).toBe('Who am I? I got it first time. Can you match that?');
    expect(mysteryShareLine({ won: false, count: 10 })).toBe('Who am I? I gave up after 10 guesses. Can you get it?');
  });
  it('is handed to shareCard, which adds the link; a card without one keeps the general line', () => {
    expect(read('src/screens/MysteryPlayer.jsx')).toContain('line: mysteryShareLine({ won: w, count: rows.length }),');
    const app = read('src/App.jsx');
    expect(app).toContain('if (data?.line) return `${data.line} ${link}`;');
    expect(app).toContain('return tl("share.lineAny", { link });');
  });
});

describe('the picture', () => {
  const limits = bandLimits(POOL);
  const L = (ranks, over = {}) => huntLayout({ rows: g(ranks), pool: POOL, limits, won: true, ordered: true, box: { x0: 0, x1: 100, top: 0, foot: 100 }, ...over });
  it('is English, as every share picture is, and says what the text says', () => {
    expect(shareWords({ won: true, count: 8, streak: 3 })).toEqual({ result: 'Got it in 8 guesses', streak: '3-day Mystery streak', ask: 'Can you do it in fewer?' });
    expect(shareWords({ won: true, count: 1, streak: 0 })).toEqual({ result: 'Got it first time', streak: '', ask: 'Can you match that?' });
    expect(shareWords({ won: false, count: 10, streak: 9 })).toEqual({ result: 'Gave up after 10 guesses', streak: '', ask: 'Can you get it?' });
    expect(shareWords({ won: false, count: 1 }).result).toBe('Gave up after 1 guess');
  });
  it('goes left to right in the order guessed, higher is closer, and the answer is at the top right', () => {
    const { points, yHot, yWarm } = L(EIGHT);
    expect(points.map((p) => p.band)).toEqual(['cold', 'cold', 'cold', 'warm', 'cold', 'hot', 'hot', 'win']);
    for (let i = 1; i < points.length; i++) expect(points[i].x).toBeGreaterThan(points[i - 1].x);
    expect(points.at(-1)).toMatchObject({ x: 100, y: 0 });
    for (const p of points) {
      if (p.band === 'hot') expect(p.y).toBeLessThanOrEqual(yHot);
      if (p.band === 'warm') { expect(p.y).toBeGreaterThan(yHot); expect(p.y).toBeLessThanOrEqual(yWarm); }
      if (p.band === 'cold') expect(p.y).toBeGreaterThan(yWarm);
    }
  });
  it('a give-up stops short of the answer, one guess is the answer alone, and 200 guesses stay in the box', () => {
    const up = L([6800, 410, 12], { won: false });
    expect(up.points.at(-1).x).toBeLessThan(100);
    expect(L([1]).points).toEqual([{ x: 100, y: 0, band: 'win' }]);
    const many = L([...Array.from({ length: 199 }, (_, i) => 9030 - i * 40), 1]).points;
    for (const p of many) { expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(100); expect(p.y).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThanOrEqual(100); }
  });
  it('numbers and joins the guesses only when their order is known', () => {
    expect(L(EIGHT)).toMatchObject({ line: true, numbers: true });
    expect(L(EIGHT, { ordered: false })).toMatchObject({ line: false, numbers: false });
    expect(L(Array.from({ length: 13 }, (_, i) => 900 - i))).toMatchObject({ line: true, numbers: false });
  });
});

describe('where it lives', () => {
  it('off Home: the share code is in its own file, which lib/mysteryPlayer.js does not import', () => {
    expect(read('src/lib/mysteryPlayer.js')).not.toMatch(/buildMysteryShareText|mysteryShare/);
    expect(read('src/i18n/en.home.js')).not.toMatch(/'ms\.|share\.mystery/);
  });
  it('the screen sends the same ordered rows to the picture and the text', () => {
    const src = read('src/screens/MysteryPlayer.jsx');
    expect(src).toContain("from '../lib/mysteryShare.js'");
    expect(src).not.toContain('sort((a, b) => b.rank - a.rank).map((g) => g.band)');
    expect(src).toMatch(/shareCard\('mystery', \{[\s\S]{0,220}ordered: order\.ordered, pool, limits: bandLimits\(pool\)/);
  });
  it('a finished game opened again waits for the player list before it draws', () => {
    // Its list may still be loading: at a size of 0 every guess would sit on the foot of the chart.
    const src = read('src/screens/MysteryPlayer.jsx');
    expect(src).toContain('const pool = POOL.length || (await ensurePool())?.pool?.length || 0;');
    // Offline with no list: the picture refuses, and shareCard (App.jsx) sends the text instead.
    expect(read('src/lib/shareCardV2.js')).toContain("if (!(pool > 1) || !limits) throw new Error('no player list');");
  });
  it('hands the picture no names: only how close each guess was', () => {
    expect(read('src/screens/MysteryPlayer.jsx')).toContain('rows: order.rows.map(({ rank, band }) => ({ rank, band })),');
  });
});

// Alex, 30 Nov 2026, on a screenshot of their second guess: "Van Basten is
// supposed to push Buffon down". The screen's rows come closest first.
describe('the guess list on screen: newest first', () => {
  const rows = [{ id: 'buffon', rank: 6490, at: 1 }, { id: 'vanbasten', rank: 7958, at: 2 }];
  const ids = (r) => newestFirst(r).map((g) => g.id);

  it('puts a newer, colder guess above an older, closer one', () => {
    expect(ids(rows)).toEqual(['vanbasten', 'buffon']);
  });
  it('leaves the rows it was given alone: the first is still the closest', () => {
    newestFirst(rows);
    expect(rows[0].id).toBe('buffon');
  });
  it('never invents an order: guesses saved without a number keep theirs, under the numbered ones', () => {
    expect(ids([{ id: 'a', rank: 10 }, { id: 'new', rank: 500, at: 1 }, { id: 'b', rank: 900 }, { id: 'newer', rank: 950, at: 2 }]))
      .toEqual(['newer', 'new', 'a', 'b']);
    expect(ids([{ id: 'a', rank: 10 }, { id: 'b', rank: 900 }])).toEqual(['a', 'b']);
    expect(newestFirst([])).toEqual([]);
  });
  it('is what the screen lists, while the bar still reads the closest', () => {
    const src = readFileSync(new URL('../../src/screens/MysteryPlayer.jsx', import.meta.url), 'utf8');
    expect(src).toMatch(/\{newestFirst\(rows\)\.map\(\(g\) =>/);
    expect(src).toContain('<HeatBar rank={rows[0].rank} band={rows[0].band}');
  });
});
