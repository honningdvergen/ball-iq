// Hot Streak counts every answer (3 Dec 2026, HQ).
//
// The finish counted the questions moved past (`total: idx`), which left out the
// question answered as the run ended: a miss that spends the last seconds, or the
// clock running out during a right answer's reveal. Five right then a run-ending
// miss read "5 of 5" and counted as perfect. These run four whole runs through
// the engine's own recorder (lib/hotStreakRun.js, the only thing the engine hands
// the finish) and read the finish they produce.
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { newHotStreakRun, hotStreakAnswer, hotStreakFinish } from '../../src/lib/hotStreakRun.js';
import '../../src/i18n/en.js';

const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim();
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

const Q = (n) => ({ id: `q${n}`, q: `Question text ${n}?`, o: ['Right one', 'Wrong one', 'Other', 'Last'], a: 0, cat: 'Legends', hint: `Because ${n}.` });
// A run as the player plays it: R is a right answer, X a miss. The run ends after
// the last letter, however it ended (a miss that spent the last seconds, or the
// clock during a reveal): the recorder is told about every answer, and only those.
const play = (moves) => {
  let run = newHotStreakRun();
  [...moves].forEach((m, i) => { run = hotStreakAnswer(run, Q(i + 1), m === 'R' ? 0 : 1); });
  return hotStreakFinish(run);
};
const render = async (res) => {
  vi.resetModules();
  vi.stubGlobal('localStorage', mem());
  const { HotStreakResults } = await import('../../src/screens/ModeResults.jsx');
  return text(renderToStaticMarkup(React.createElement(HotStreakResults, {
    result: res, wrongAnswers: res.wrongAnswers, prevBest: 20, onRetry() {}, onHome() {}, onShare() {}, onReport() {},
  })));
};
const numbers = (t) => [...t.matchAll(/Question (\d+)/g)].map((m) => Number(m[1]));

describe('Hot Streak counts every answer', () => {
  it('a run that ends on a miss counts the miss and lists it by its number', async () => {
    const res = play('RRXRX');
    expect(res).toMatchObject({ score: 3, total: 5, bestStreak: 3 });
    expect(res.wrongAnswers.map((w) => w.at)).toEqual([3, 5]);
    const t = await render(res);
    expect(t).toContain('3 of 5 right in 60 seconds');
    expect(numbers(t)).toEqual([3, 5]);
  });

  it('a right answer whose reveal the clock cuts is counted', async () => {
    const res = play('RXRRR');
    expect(res).toMatchObject({ score: 4, total: 5 });
    const t = await render(res);
    expect(t).toContain('4 of 5 right in 60 seconds');
    expect(numbers(t)).toEqual([2]);
  });

  it('five right then a run-ending miss reads 5 of 6, is not perfect, and lists 1 missed', async () => {
    const res = play('RRRRRX');
    expect(res).toMatchObject({ score: 5, total: 6 });
    // handleComplete's "perfect" tests (the rating ask's great moment) read score === total.
    expect(res.score === res.total).toBe(false);
    const t = await render(res);
    expect(t).toContain('5 of 6 right in 60 seconds');
    expect(t).not.toMatch(/perfect/i);
    expect(t).toContain('1 you missed');
    expect(numbers(t)).toEqual([6]);
  });

  it('a normal run: the count, the list and the numbers agree', async () => {
    const moves = 'RRRXRRRRXRRRRRXRR';
    const res = play(moves);
    expect(res.total).toBe(moves.length);
    expect(res.score).toBe(moves.replace(/X/g, '').length);
    expect(res.total).toBe(res.score + res.wrongAnswers.length);
    const t = await render(res);
    expect(t).toContain(`${res.score} of ${res.total} right in 60 seconds`);
    expect(numbers(t)).toEqual([4, 9, 15]);
    // Every number in the list is an answer the count includes.
    expect(Math.max(...numbers(t))).toBeLessThanOrEqual(res.total);
  });
});
