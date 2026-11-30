// Ballpark (prototype, 20 Nov 2026): the bands, the track, the day's count and
// sentence, the keypad's number, the save and the share. The view is thin;
// these pin what a player is told about their guess. No points since 28 Nov.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  ballparkFactor, ballparkTier, ballparkSide, ballparkMiss, BALLPARK_TIER_AT,
  factorLabel, pressKey, keypadValue, keypadShown, fullNumber, roundedParts,
  ballparkSlot, ballparkDay, localDayIndex, loadBallpark, saveBallpark, ballparkSaveKey, ballparkExact, ballparkSquares,
  BALLPARK_DAYS, BALLPARK_ANCHOR_DAY, BALLPARK_PER_DAY, BALLPARK_VALUE_CAP, ballparkQuestion,
  ballparkTierColour, BALLPARK_GREEN, BALLPARK_SOFT, BALLPARK_YELLOW, BALLPARK_RED, BALLPARK_BLEND, ballparkMissKey,
  trackReach, ballparkTrackX, TRACK_HALF, TRACK_CAP, ballparkCount, ballparkShareText, keepLastTwo,
} from '../../src/lib/ballpark.js';
import DATA from '../../src/data/ballparkQuestions.json';
import en from '../../src/i18n/en.js';
import es from '../../src/i18n/es.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); } }; };

describe('how far out a guess was', () => {
  it('the factor is the same for double and for half, and never under 1', () => {
    expect(ballparkFactor(200, 100)).toBe(2);
    expect(ballparkFactor(50, 100)).toBe(2);
    expect(ballparkFactor(100, 100)).toBe(1);
  });
  it('nothing, zero or a negative is no guess at all', () => {
    for (const g of [0, -5, NaN, undefined, null, '']) {
      expect(ballparkFactor(g, 100)).toBe(Infinity);
      expect(ballparkTier(g, 100)).toBe(4);
    }
  });
  it('the scale does not care how big the number is', () => {
    expect(ballparkTier(7, 6.175)).toBe(ballparkTier(7e6, 6.175e6));
    expect(ballparkTrackX(7, 6.175)).toBeCloseTo(ballparkTrackX(7e6, 6.175e6), 9);
  });
  it('bands: within 5 percent, 25 percent, double, five times, then miles off', () => {
    expect(ballparkTier(104, 100)).toBe(0);
    expect(ballparkTier(96, 100)).toBe(0);
    expect(ballparkTier(120, 100)).toBe(1);
    expect(ballparkTier(81, 100)).toBe(1);
    expect(ballparkTier(199, 100)).toBe(2);
    expect(ballparkTier(51, 100)).toBe(2);
    expect(ballparkTier(450, 100)).toBe(3);
    expect(ballparkTier(600, 100)).toBe(4);
    expect(ballparkTier(0, 100)).toBe(4);
  });
  it('too low, too high, and spot on only when it is exactly right', () => {
    expect(ballparkSide(90, 100)).toBe(-1);
    expect(ballparkSide(110, 100)).toBe(1);
    expect(ballparkSide(100, 100)).toBe(0);
    expect(ballparkSide(6.175, 6.175)).toBe(0);
    // The first draft called these "spot on". They are not.
    expect(ballparkSide(212, 211)).toBe(1);
    expect(ballparkSide(210, 211)).toBe(-1);
    expect(ballparkSide(1505, 1500)).toBe(1);
    expect(ballparkSide(452, 450)).toBe(1);
    expect(ballparkExact(100.4, 100)).toBe(false);
    expect(ballparkExact(0, 100)).toBe(false);
  });
  it('each band edge belongs to the better band, on both sides', () => {
    // [factor, band at the edge, band just past it]
    for (const [i, f] of BALLPARK_TIER_AT.entries()) {
      expect(ballparkTier(100 * f, 100), `high ${f}`).toBe(i);
      expect(ballparkTier(100 / f, 100), `low ${f}`).toBe(i);
      expect(ballparkTier(100 * f * 1.001, 100), `past high ${f}`).toBe(i + 1);
      expect(ballparkTier(100 / f / 1.001, 100), `past low ${f}`).toBe(i + 1);
    }
    expect(BALLPARK_TIER_AT).toEqual([1.05, 1.25, 2, 5]);
  });
  it('the factor as it is read: two decimals when close, one past two times (a whole number loses its ".0"), none from ten', () => {
    expect(factorLabel(1.4234, 'en-GB')).toBe('1.42');
    expect(factorLabel(3.64, 'en-GB')).toBe('3.6');
    expect(factorLabel(8.04, 'en-GB')).toBe('8');
    expect(factorLabel(8, 'en-GB')).toBe('8');
    expect(factorLabel(36.4, 'en-GB')).toBe('36');
    expect(factorLabel(5000, 'en-GB')).toBe('1,000');
    expect(factorLabel(Infinity, 'en-GB')).toBe('1,000');
  });
  it('the miss as a person says it: a percentage when close, a factor when far', () => {
    expect(ballparkMiss(2720, 2720, 'en-GB')).toEqual({ side: 0 });
    expect(ballparkMiss(212, 211, 'en-GB')).toEqual({ side: 1, pct: 1 });
    expect(ballparkMiss(2500, 2720, 'en-GB')).toEqual({ side: -1, pct: 8 });
    expect(ballparkMiss(5000, 2720, 'en-GB')).toEqual({ side: 1, pct: 84 });
    expect(ballparkMiss(1361, 2720, 'en-GB')).toEqual({ side: -1, pct: 50 });
    expect(ballparkMiss(1000, 2720, 'en-GB')).toEqual({ side: -1, x: '2.7' });
    expect(ballparkMiss(100000, 2720, 'en-GB')).toEqual({ side: 1, x: '37' });
    expect(ballparkMiss(2735, 2720, 'en-GB')).toEqual({ side: 1, pct: 1 });
  });
  it('a factor of a thousand or more is "Over 1,000"', () => {
    expect(ballparkMiss(5000000, 2720, 'en-GB')).toEqual({ side: 1, x: '1,000', over: true });
    expect(ballparkMiss(2.72, 2720, 'en-GB')).toEqual({ side: -1, x: '1,000', over: true });
  });
});

// 29 Nov 2026: plain words for a miss of two times or more, never "8.0×" and
// never the × sign. Long on the reveal, short in the end rows; the spoken
// alternatives use the long form.
describe('the miss in words, English and Spanish', () => {
  const say = (tab, guess, answer, short, locale) => {
    const { key, vars } = ballparkMissKey(ballparkMiss(guess, answer, locale), short);
    return Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, v), tab[key]);
  };
  // [factor, too low long, too high short] in English, then the same in Spanish.
  const CASES = [
    [1.99, '50% too low', '99% high', '50% por debajo', '99% más'],
    [2, '2 times too low', '2 times high', '2 veces por debajo', '2 veces más'],
    [2.6, '2.6 times too low', '2.6 times high', '2,6 veces por debajo', '2,6 veces más'],
    [8, '8 times too low', '8 times high', '8 veces por debajo', '8 veces más'],
    [8.04, '8 times too low', '8 times high', '8 veces por debajo', '8 veces más'],
    [999, '999 times too low', '999 times high', '999 veces por debajo', '999 veces más'],
    [1000, 'Over 1,000 times too low', 'Over 1,000 times high', 'Más de 1000 veces por debajo', 'Más de 1000 veces más'],
    [250000, 'Over 1,000 times too low', 'Over 1,000 times high', 'Más de 1000 veces por debajo', 'Más de 1000 veces más'],
  ];
  for (const [f, enLow, enHighShort, esLow, esHighShort] of CASES) {
    it(`${f} times out`, () => {
      expect(say(en, 1000 / f, 1000, false, 'en-GB')).toBe(enLow);
      expect(say(en, 1000 * f, 1000, true, 'en-GB')).toBe(enHighShort);
      expect(say(es, 1000 / f, 1000, false, 'es-ES')).toBe(esLow);
      expect(say(es, 1000 * f, 1000, true, 'es-ES')).toBe(esHighShort);
    });
  }
  it('the other two forms of each, so every key is read', () => {
    expect(say(en, 2600, 1000, false, 'en-GB')).toBe('2.6 times too high');
    expect(say(en, 1000 / 2.6, 1000, true, 'en-GB')).toBe('2.6 times low');
    expect(say(en, 1e7, 1000, false, 'en-GB')).toBe('Over 1,000 times too high');
    expect(say(en, 0.001, 1000, true, 'en-GB')).toBe('Over 1,000 times low');
    expect(say(es, 2600, 1000, false, 'es-ES')).toBe('2,6 veces por encima');
    expect(say(es, 0.001, 1000, true, 'es-ES')).toBe('Más de 1000 veces menos');
    expect(say(en, 1000, 1000, false, 'en-GB')).toBe('Exact');
  });
  it('no "×" is left in either language\'s Ballpark words, and the old keys are gone', () => {
    for (const tab of [en, es]) for (const [k, v] of Object.entries(tab)) if (k.startsWith('bp.')) expect(v, k).not.toContain('×');
    for (const k of ['bp.low', 'bp.high', 'bp.lowShort', 'bp.highShort']) { expect(k in en, k).toBe(false); expect(k in es, k).toBe(false); }
  });
});

describe('one colour scale of four steps: green, soft green, yellow, red', () => {
  it('spot on and very close are green, in the ballpark soft green, well off yellow, miles off red', () => {
    expect([0, 1, 2, 3, 4].map(ballparkTierColour)).toEqual([BALLPARK_GREEN, BALLPARK_GREEN, BALLPARK_SOFT, BALLPARK_YELLOW, BALLPARK_RED]);
    expect([BALLPARK_GREEN, BALLPARK_SOFT, BALLPARK_YELLOW, BALLPARK_RED]).toEqual(['#66E61A', '#B4F08A', '#FFC107', '#FF3232']);
  });
  it('orange has left the mode: #FF9B5A is nowhere in its code or styles, in any case', () => {
    for (const f of ['src/lib/ballpark.js', 'src/lib/ballparkSave.js', 'src/lib/ballparkCrowd.js', 'src/screens/Ballpark.jsx', 'src/screens/ballpark.css']) {
      expect(readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'), f).not.toMatch(/ff9b5a/i);
    }
  });
  it('the bar is one blend: each colour at the middle of its old zone, green held flat across the centre', () => {
    expect(BALLPARK_BLEND).toEqual([[24, '#FF3232'], [53, '#FFC107'], [97, '#B4F08A'], [140, '#66E61A'], [180, '#66E61A'], [223, '#B4F08A'], [267, '#FFC107'], [296, '#FF3232']]);
    // Mirrored about the answer (x 160), and the ends are the track's own ends.
    for (const [x, c] of BALLPARK_BLEND) expect(BALLPARK_BLEND.find(([y]) => y === 320 - x)?.[1], String(x)).toBe(c);
    expect(BALLPARK_BLEND[0][0]).toBe(160 - TRACK_HALF);
    expect(BALLPARK_BLEND.at(-1)[0]).toBe(160 + TRACK_HALF);
  });
  it('the view paints the bar with one gradient rect, an id of its own per track, and the dots in flat colours', () => {
    const v = readFileSync(new URL('../../src/screens/Ballpark.jsx', import.meta.url), 'utf8');
    expect(v).toContain('const blendId = `bp-blend-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;');
    expect(v).toContain('fill={`url(#${blendId})`}');
    expect(v).toContain('<circle r="12.5" fill={ballparkTierColour(u.tier)} />');
    expect(v).not.toMatch(/ZONES|clipPath/);
  });
});

describe('the track: where a guess sits', () => {
  it('the band edges land on 40, 86 and 128 of 136, and the answer on 0', () => {
    expect(TRACK_HALF).toBe(136);
    expect(trackReach(1)).toBe(0);
    expect(trackReach(1.25)).toBeCloseTo(40, 9);
    expect(trackReach(2)).toBeCloseTo(86, 9);
    expect(trackReach(5)).toBeCloseTo(128, 9);
  });
  it('inside a band a guess is placed on a log scale (the drawing\'s own function)', () => {
    expect(trackReach(Math.sqrt(1.25))).toBeCloseTo(20, 9);
    expect(trackReach(Math.sqrt(2.5))).toBeCloseTo(63, 9);
    expect(trackReach(Math.sqrt(10))).toBeCloseTo(107, 9);
  });
  it('further out is never nearer the middle', () => {
    let last = -1;
    for (let f = 1; f < 2000; f *= 1.01) { const r = trackReach(f); expect(r >= last, String(f)).toBe(true); last = r; }
  });
  it('mirrored: too low left of the middle, too high right, the same distance for the same factor', () => {
    for (const f of [1.02, 1.1, 1.25, 1.6, 2, 3.3, 5, 9, 1e6]) {
      expect(ballparkTrackX(100 / f, 100)).toBeCloseTo(-ballparkTrackX(100 * f, 100), 9);
      expect(ballparkTrackX(100 / f, 100)).toBeLessThan(0);
    }
    expect(ballparkTrackX(100, 100)).toBe(0);
    expect(ballparkTrackX(1400, 1500)).toBeLessThan(0);
  });
  it('past five times out it sits in the red end cap and never leaves the track, however far', () => {
    for (const g of [5.01, 9, 1e3, 1e9, 1e12]) expect(ballparkTrackX(100 * g, 100)).toBe(TRACK_CAP);
    for (const g of [5.01, 1e3, 1e9]) expect(ballparkTrackX(100 / g, 100)).toBe(-TRACK_CAP);
    expect(ballparkTrackX(0, 100)).toBe(-TRACK_CAP);
    expect(TRACK_CAP > 128 && TRACK_CAP < TRACK_HALF).toBe(true);
  });
});

describe('the day: a count out of three', () => {
  const qs = [{ answer: 100 }, { answer: 100 }, { answer: 100 }];
  it('counts the guesses within double or half, a factor of exactly two included', () => {
    expect(ballparkCount([100, 200, 50], qs)).toBe(3);
    expect(ballparkCount([100, 201, 49], qs)).toBe(1);
    expect(ballparkCount([1000, 201, 49], qs)).toBe(0);
    expect(ballparkCount([100, 120, 1000], qs)).toBe(2);
    expect(ballparkCount([100], qs)).toBe(1);
    expect(ballparkCount([], qs)).toBe(0);
  });
});

describe('the keypad builds a number', () => {
  const type = (keys, start = '') => keys.reduce((cur, k) => pressKey(cur, k), start);
  it('digits append, back removes one, and back on nothing stays nothing', () => {
    expect(type(['2', '7', '2', '0'])).toBe('2720');
    expect(type(['2', '7', 'back'])).toBe('2');
    expect(type(['back'])).toBe('');
  });
  it('no leading zeros, but "0." is fine', () => {
    expect(type(['0', '0', '7'])).toBe('7');
    expect(type(['.'])).toBe('0.');
    expect(type(['0', '.', '5'])).toBe('0.5');
  });
  it('one point only, three decimals at most, twelve whole digits at most', () => {
    expect(type(['6', '.', '1', '.', '7'])).toBe('6.17');
    expect(type(['6', '.', '1', '7', '5', '9'])).toBe('6.175');
    expect(type('12345678901234'.split(''))).toBe('123456789012');
  });
  it('a key that is not a key changes nothing', () => {
    expect(pressKey('12', 'x')).toBe('12');
    expect(pressKey('12', '10')).toBe('12');
  });
  it('the value is the number as typed, in full: there is no "million" to lean on', () => {
    expect(keypadValue('2400000')).toBe(2400000);
    expect(keypadValue('2360000000')).toBe(2360000000);
    expect(keypadValue('6.175')).toBe(6.175);
    expect(keypadValue('')).toBe(0);
    expect(keypadValue('0.')).toBe(0);
    expect(keypadValue('0')).toBe(0);
    expect(keypadValue('999999999999')).toBeLessThan(BALLPARK_VALUE_CAP);
  });
  it('shown with thousands marks, keeping what was just typed', () => {
    expect(keypadShown('', 'en-GB')).toBe('');
    expect(keypadShown('2720', 'en-GB')).toBe('2,720');
    expect(keypadShown('1250.', 'en-GB')).toBe('1,250.');
    expect(keypadShown('0.50', 'en-GB')).toBe('0.50');
  });
  it('a number in full, and in words when it is big enough to need them', () => {
    expect(fullNumber(3587538, 'en-GB')).toBe('3,587,538');
    expect(fullNumber(6.175, 'en-GB')).toBe('6.175');
    expect(roundedParts(2720, 'en-GB')).toBeNull();
    expect(roundedParts(107, 'en-GB')).toBeNull();
    expect(roundedParts(91648, 'en-GB')).toEqual({ n: '91.6', scale: 1e3, exact: false });
    expect(roundedParts(3587538, 'en-GB')).toEqual({ n: '3.59', scale: 1e6, exact: false });
    expect(roundedParts(265000000, 'en-GB')).toEqual({ n: '265', scale: 1e6, exact: true });
    expect(roundedParts(2360000000, 'en-GB')).toEqual({ n: '2.36', scale: 1e9, exact: true });
    // Rounding past a boundary moves up a word: never "1,000 thousand".
    expect(roundedParts(999999, 'en-GB')).toEqual({ n: '1', scale: 1e6, exact: false });
    expect(roundedParts(999999999, 'en-GB')).toEqual({ n: '1', scale: 1e9, exact: false });
    expect(roundedParts(999999999999, 'en-GB').n).toBe('1,000');
  });
});

describe('the day', () => {
  const at = (dayIndex) => new Date(dayIndex * 86400000 + 12 * 3600000 + new Date(dayIndex * 86400000).getTimezoneOffset() * 60000);
  it('the anchor day is Ballpark #1, and the short list comes round again', () => {
    const n = BALLPARK_DAYS.length;
    expect(localDayIndex(at(BALLPARK_ANCHOR_DAY))).toBe(BALLPARK_ANCHOR_DAY);
    expect(ballparkSlot(at(BALLPARK_ANCHOR_DAY))).toBe(1);
    expect(ballparkSlot(at(BALLPARK_ANCHOR_DAY + 1))).toBe(2);
    expect(ballparkSlot(at(BALLPARK_ANCHOR_DAY + n))).toBe(1);
    expect(ballparkSlot(at(BALLPARK_ANCHOR_DAY - 1))).toBe(n);
  });
  it('?day=N opens that day when it exists, and is ignored when it does not', () => {
    const today = ballparkSlot(at(BALLPARK_ANCHOR_DAY));
    expect(ballparkSlot(at(BALLPARK_ANCHOR_DAY), 2)).toBe(2);
    for (const junk of [0, -1, 99, 1.5, NaN, 'x', null]) expect(ballparkSlot(at(BALLPARK_ANCHOR_DAY), junk)).toBe(today);
  });
});

describe('the data', () => {
  it('every day has three questions that exist, and no question is used twice', () => {
    const seen = new Set();
    for (const ids of DATA.days) {
      expect(ids.length).toBe(BALLPARK_PER_DAY);
      for (const id of ids) {
        expect(ballparkQuestion(id), id).toBeTruthy();
        expect(seen.has(id), `${id} twice`).toBe(false);
        seen.add(id);
      }
    }
    expect(ballparkDay(1).length).toBe(BALLPARK_PER_DAY);
  });
  it('every question has a positive number, a unit, a how line and a named https source', () => {
    for (const q of DATA.questions) {
      expect(typeof q.q === 'string' && q.q.trim().endsWith('?'), q.id).toBe(true);
      expect(Number.isFinite(q.answer) && q.answer > 0, q.id).toBe(true);
      expect(typeof q.unit === 'string' && q.unit.length > 0, q.id).toBe(true);
      expect(typeof q.how === 'string' && q.how.length > 10, q.id).toBe(true);
      expect(typeof q.source?.name === 'string' && q.source.name.length > 1, q.id).toBe(true);
      expect(/^https:\/\//.test(q.source?.url || ''), q.id).toBe(true);
    }
  });
  it('nothing unverified ships: no provisional marker, no placeholder source', () => {
    expect(DATA._provisional).toBeUndefined();
    for (const q of DATA.questions) {
      expect(q.source.name).not.toMatch(/unverified/i);
      expect(q.source.url).not.toMatch(/example\.com/);
    }
  });
  it('the question never gives its own answer away', () => {
    for (const q of DATA.questions) {
      const digits = String(q.answer).replace(/\D/g, '');
      if (digits.length >= 3) expect(q.q.replace(/\D/g, '').includes(digits), q.id).toBe(false);
    }
  });
});

describe('the save', () => {
  it('nothing saved reads as no guesses and nothing seen', () => {
    expect(loadBallpark('d1', mem())).toEqual({ g: [], seen: 0 });
  });
  it('a locked guess comes back, per key, with how many reveals were moved on from', () => {
    const s = mem();
    expect(saveBallpark('d20778', [2500], 0, s)).toBe(true);
    saveBallpark('p2', [5, 6, 7], 3, s);
    expect(loadBallpark('d20778', s)).toEqual({ g: [2500], seen: 0 });
    expect(loadBallpark('p2', s)).toEqual({ g: [5, 6, 7], seen: 3 });
    expect(loadBallpark('p3', s)).toEqual({ g: [], seen: 0 });
  });
  it('a reload in the middle of a reveal comes back to that reveal: seen stays behind the guess', () => {
    const s = mem();
    saveBallpark('p1', [10, 20], 1, s);
    expect(loadBallpark('p1', s)).toEqual({ g: [10, 20], seen: 1 });
  });
  it('seen can never run ahead of the guesses, and an old row without it counts every guess as seen', () => {
    const s = mem();
    saveBallpark('p1', [10], 5, s);
    expect(loadBallpark('p1', s).seen).toBe(1);
    s.setItem('biq_ballpark', JSON.stringify({ p2: { g: [1, 2] }, p3: { g: [1, 2], s: -4 }, p4: { g: [1], s: 'x' } }));
    expect(loadBallpark('p2', s).seen).toBe(2);
    expect(loadBallpark('p3', s).seen).toBe(2);
    expect(loadBallpark('p4', s).seen).toBe(1);
  });
  it('a real day is keyed by the calendar, a day opened on purpose by its slot', () => {
    const noon = new Date(20778 * 86400000 + 12 * 3600000 + new Date(20778 * 86400000).getTimezoneOffset() * 60000);
    expect(ballparkSaveKey(3, false, noon)).toBe('d20778');
    expect(ballparkSaveKey(3, true, noon)).toBe('p3');
    // Five days on the same slot comes round again, under a new key: playable.
    const later = new Date(noon.getTime() + 5 * 86400000);
    expect(ballparkSaveKey(3, false, later)).toBe('d20783');
  });
  it('real days older than a month are dropped on save; prototype days are kept', () => {
    const s = mem();
    const today = localDayIndex();
    s.setItem('biq_ballpark', JSON.stringify({ [`d${today - 40}`]: { g: [1], s: 1 }, [`d${today - 2}`]: { g: [2], s: 1 }, p1: { g: [3], s: 1 } }));
    saveBallpark(`d${today}`, [9], 0, s);
    const all = JSON.parse(s.getItem('biq_ballpark'));
    expect(Object.keys(all).sort()).toEqual([`d${today - 2}`, `d${today}`, 'p1'].sort());
  });
  it('rubbish in storage reads as no guesses, and never more than three', () => {
    const s = mem();
    s.setItem('biq_ballpark', '{not json');
    expect(loadBallpark('d1', s)).toEqual({ g: [], seen: 0 });
    s.setItem('biq_ballpark', '[1,2]');
    expect(loadBallpark('d1', s)).toEqual({ g: [], seen: 0 });
    s.setItem('biq_ballpark', JSON.stringify({ d1: { g: [1, 'x', -2, 3, 4, 5, 6] } }));
    expect(loadBallpark('d1', s).g).toEqual([1, 3, 4]);
  });
  it('storage that throws does not break the game', () => {
    const bad = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(loadBallpark('d1', bad)).toEqual({ g: [], seen: 0 });
    expect(saveBallpark('d1', [1], 0, bad)).toBe(false);
  });
  it('a browser that throws on the very mention of localStorage does not break it either', () => {
    const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
    try {
      expect(loadBallpark('d1')).toEqual({ g: [], seen: 0 });
      expect(saveBallpark('d1', [1], 0)).toBe(false);
    } finally {
      if (real) Object.defineProperty(globalThis, 'localStorage', real); else delete globalThis.localStorage;
    }
  });
});

describe('a day saved before the points went still opens', () => {
  it('the old shape held only guesses (and how many were seen): the day reads, counts and shares from it', () => {
    const s = mem();
    // Exactly what the points version wrote: { key: { g: [...], s } }, no points anywhere.
    s.setItem('biq_ballpark', JSON.stringify({ p3: { g: [96.01, 1400, 2000000], s: 3 }, d20790: { g: [7], s: 0 } }));
    const day = loadBallpark('p3', s);
    expect(day).toEqual({ g: [96.01, 1400, 2000000], seen: 3 });
    const qs = ballparkDay(3);
    expect(qs.length).toBe(3);
    expect(ballparkCount(day.g, qs)).toBe(qs.filter((q, i) => ballparkFactor(day.g[i], q.answer) <= 2).length);
    expect(loadBallpark('d20790', s)).toEqual({ g: [7], seen: 0 });
  });
  // 29 Nov 2026: the colours changed, and nothing stored was ever a colour, so a
  // day saved before paints in the new scale from its guesses alone.
  it('a day saved before the new colours paints in them: the save holds guesses, never a colour', () => {
    const s = mem();
    s.setItem('biq_ballpark', JSON.stringify({ p3: { g: [96.01, 1400, 2000000], s: 3, c: 1 } }));
    const day = loadBallpark('p3', s);
    expect(JSON.stringify(day)).not.toMatch(/#|rgb/i);
    const qs = ballparkDay(3);
    const colours = qs.map((q, i) => ballparkTierColour(ballparkTier(day.g[i], q.answer)));
    for (const c of colours) expect(['#66E61A', '#B4F08A', '#FFC107', '#FF3232']).toContain(c);
  });
});

describe('the share text', () => {
  const qs = [{ answer: 100 }, { answer: 1000 }, { answer: 5 }];
  const URL = 'https://balliq.app/play?ballpark=1';
  const head = (n, count) => en['bp.shareHead'].replace('{n}', n).replace('{count}', count).replace('{m}', 3);
  it('a mixed day: the count, a square for each guess with its arrow, the link; no points, no "Out by"', () => {
    const g = [100, 1100, 50];
    const text = ballparkShareText(head(3, ballparkCount(g, qs)), g, qs, URL);
    expect(text).toBe(`Ballpark #3 · 2/3\n🟩 🟩⬆️ 🟥⬆️\n${URL}`);
    expect(text).not.toMatch(/out by|points|\/300|of 100/i);
  });
  // 29 Nov 2026 (HQ's choice): every guess that scores is 🟩, so the green squares are the count.
  it('a square for each band: 🟩 for all three that score, 🟨 well off, 🟥 miles off, never 🟧', () => {
    const one = (g) => ballparkSquares([g], [{ answer: 100 }]);
    expect(one(100)).toBe('🟩');
    expect(one(103)).toBe('🟩⬆️');
    expect(one(120)).toBe('🟩⬆️');
    expect(one(150)).toBe('🟩⬆️');
    expect(one(300)).toBe('🟨⬆️');
    expect(one(10)).toBe('🟥⬇️');
    for (let g = 0.5; g < 1e6; g *= 1.7) expect(one(g)).not.toContain('🟧');
  });
  it('3/3 with one of each green band: three green squares', () => {
    const g = [100, 1200, 8];
    expect([0, 1, 2].map((i) => ballparkTier(g[i], qs[i].answer))).toEqual([0, 1, 2]);
    expect(ballparkShareText(head(5, ballparkCount(g, qs)), g, qs, URL)).toBe(`Ballpark #5 · 3/3\n🟩 🟩⬆️ 🟩⬆️\n${URL}`);
  });
  it('the green squares are the count, on any day', () => {
    for (const g of [[100, 1100, 50], [70, 1000, 9], [400, 100, 0.5], [1, 1, 1], [100, 1000, 5]]) {
      expect((ballparkSquares(g, qs).match(/🟩/gu) || []).length, String(g)).toBe(ballparkCount(g, qs));
    }
  });
  it('0/3', () => {
    const g = [400, 100, 0.5];
    expect(ballparkShareText(head(1, ballparkCount(g, qs)), g, qs, URL)).toBe(`Ballpark #1 · 0/3\n🟨⬆️ 🟥⬇️ 🟥⬇️\n${URL}`);
  });
  it('one square a question', () => {
    expect(ballparkSquares([100, 2000, 50], qs).split(' ').length).toBe(3);
  });
  // 29 Nov 2026: the day's standing, when it has arrived by the moment of sharing.
  it('with the day\'s standing: one more line after the squares, the card\'s own words', () => {
    const g = [100, 1100, 50];
    const line = en['bp.dayCrowd.pct'].replace('{p}', 71);
    expect(ballparkShareText(head(3, ballparkCount(g, qs)), g, qs, URL, line)).toBe(`Ballpark #3 · 2/3\n🟩 🟩⬆️ 🟥⬆️\nCloser than 71% of players today.\n${URL}`);
  });
  it('without one (not arrived, failed, a test play): no line at all, not an empty one', () => {
    const g = [100, 1100, 50];
    for (const none of [undefined, '', null]) expect(ballparkShareText(head(3, 2), g, qs, URL, none)).toBe(`Ballpark #3 · 2/3\n🟩 🟩⬆️ 🟥⬆️\n${URL}`);
  });
  it('the day\'s sentence has left the lib with the card (nothing prints it)', async () => {
    const lib = await import('../../src/lib/ballpark.js');
    expect('ballparkDaySentence' in lib).toBe(false);
    for (const k of ['bp.inPark', 'bp.day.one', 'bp.day.and', 'bp.day.band.0', 'bp.day.bands.4', 'bp.share']) { expect(k in en, k).toBe(false); expect(k in es, k).toBe(false); }
  });
});

// 25 Nov 2026, Alex on the typing screen in the app: "perhaps the number here you write
// should be centered?". The figure and its unit stood at the left edge, above a keypad that
// spans the screen. They share the pad's centre now; the question above stays left, and the
// reveal card's own number stays where the card has it.
describe('the typing screen: the number sits in the middle, above the keys', () => {
  const css = readFileSync(new URL('../../src/screens/ballpark.css', import.meta.url), 'utf8');
  const rule = (sel) => { const i = css.indexOf(`${sel}{`); return i < 0 ? '' : css.slice(i, css.indexOf('}', i)); };
  it('the figure and its unit are centred, as one column', () => {
    expect(rule('.bp-fig')).toContain('display:flex;flex-direction:column;align-items:center;text-align:center');
  });
  it('the number is still one line, and steps down at twelve characters', () => {
    expect(rule('.bp-fig-n')).toContain('white-space:nowrap');
    expect(rule('.bp-fig-n.is-long')).toContain('font-size:clamp(25px,7.4vw,33px)');
  });
  it('nothing else on the screen was centred with it', () => {
    expect(rule('.bp-q')).not.toMatch(/text-align:center/);
    expect(rule('.bp-truth')).not.toMatch(/align-items:center|text-align:center/);
    expect(rule('.bp-card')).not.toMatch(/text-align:center/);
  });
  it('the screen adds no side margin to the app\'s gutter; its top, bottom and 480 stay (30 Nov 2026)', () => {
    expect(rule('.bp-screen')).toContain('max-width:480px;margin:0 auto;padding:6px 0 calc(24px + env(safe-area-inset-bottom, 0px));');
  });
});

// 28 Nov 2026: the scale's red fails contrast as a headline on the pitch card.
describe('the headline on the pitch card can be read', async () => {
  const { ballparkTierInk, ballparkTierColour, BALLPARK_RED, BALLPARK_RED_ON_PITCH } = await import('../../src/lib/ballpark.js');
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  it('every band clears 3:1 on both of the card\'s greens', () => {
    for (let tier = 0; tier <= 4; tier++) for (const green of ['#0F4A2C', '#125231']) expect(ratio(ballparkTierInk(tier), green)).toBeGreaterThanOrEqual(3);
  });
  it('only the red band is lightened, and only as text on the card', () => {
    for (let tier = 0; tier <= 3; tier++) expect(ballparkTierInk(tier)).toBe(ballparkTierColour(tier));
    expect(ballparkTierColour(4)).toBe(BALLPARK_RED);
    expect(ballparkTierInk(4)).toBe(BALLPARK_RED_ON_PITCH);
  });
});

describe('a miss that wraps in the end rows', () => {
  it('keeps its last two words together, and changes nothing else', () => {
    expect(keepLastTwo('7.3 times high')).toBe('7.3 times\u00a0high');
    expect(keepLastTwo('Over 1,000 times low')).toBe('Over 1,000 times\u00a0low');
    expect(keepLastTwo('44% low')).toBe('44%\u00a0low');
    expect(keepLastTwo('8 veces menos')).toBe('8 veces\u00a0menos');
    expect(keepLastTwo('Exact')).toBe('Exact');
  });
  it('is used only where the rows print it: the words in the keys stay plain', () => {
    const src = readFileSync(new URL('../../src/screens/Ballpark.jsx', import.meta.url), 'utf8');
    expect(src.split('keepLastTwo(').length - 1).toBe(1);
    expect(src).toContain('keepLastTwo(missText(guesses[i], q.answer, locale, true))');
  });
});
