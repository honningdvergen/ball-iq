// Hot Streak's finish lists every miss (3 Dec 2026, design batch 3; Alex: "Yes, build them").
//
// 3 Dec 2026, later (HQ): the run's answers moved into lib/hotStreakRun.js and the
// count became right plus missed (was `total: idx`, which left out the question
// answered as the run ended). The engine assertions below follow the move; the
// four runs are pinned in hot-streak-count.test.js.
//
// The "Why?" box left play by Alex's choice, so the explanations moved to the
// finish: the Quiz's own WrongAnswersReview, under the buttons. These pin that
// the engine hands its misses over in the Quiz's shape (and nothing that would
// feed the rating), that each is numbered by its place in the run, and that a
// run with no miss shows no list.
import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import '../../src/i18n/en.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim();
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
const render = async (props) => {
  vi.resetModules();
  vi.stubGlobal('localStorage', mem());
  const { HotStreakResults } = await import('../../src/screens/ModeResults.jsx');
  return renderToStaticMarkup(React.createElement(HotStreakResults, { onRetry() {}, onHome() {}, onShare() {}, onReport() {}, prevBest: 20, ...props }));
};

const MISS = (at, n) => ({ id: `q${n}`, q: `Question text ${n}?`, correct: 'Right one', user: 'Wrong one', cat: 'Legends', hint: `Because ${n}.`, at });

describe('the Hot Streak finish', () => {
  it('lists each miss under the buttons, numbered by its place in the run, with the explanation', async () => {
    const html = await render({ result: { score: 9, total: 11 }, wrongAnswers: [MISS(3, 1), MISS(7, 2)] });
    const after = html.slice(html.indexOf('class="results-exit"'));
    expect(after).toContain('<h3 class="wr-head">2 you missed</h3>');
    const t = text(after);
    expect(t).toMatch(/Question 3 .*Question text 1\? Right one Your answer: Wrong one Because 1\./);
    expect(t).toMatch(/Question 7 .*Question text 2\? Right one Your answer: Wrong one Because 2\./);
  });
  it('a miss that ended the run still has its own number', async () => {
    // The last miss spends the last seconds: it is counted, so it is question 5 of 5.
    const html = await render({ result: { score: 4, total: 5 }, wrongAnswers: [MISS(5, 1)] });
    expect(text(html)).toContain('Question 5');
  });
  it('shows no list when there was no miss', async () => {
    const html = await render({ result: { score: 9, total: 9 }, wrongAnswers: [] });
    expect(html).not.toContain('wr-head');
    expect(html).not.toContain('wm-card');
  });
  it('the engine keeps its misses in the Quiz\'s shape and hands over only those', () => {
    const app = read('src/App.jsx');
    const hs = app.slice(app.indexOf('function HotStreakEngine('), app.indexOf('\nfunction ', app.indexOf('function HotStreakEngine(') + 10));
    expect(hs).toContain('runRef.current = hotStreakAnswer(runRef.current, q, i);');
    expect(hs).toContain('if (done) onComplete(hotStreakFinish(runRef.current));');
    expect(hs).not.toMatch(/total:\s*idx/);
    // allAnswers would feed the rating's category counts (saveStats): not from this mode.
    expect(hs).not.toMatch(/allAnswers\s*:/);
    expect(read('src/lib/hotStreakRun.js')).not.toMatch(/allAnswers\s*:/);
    // The run's end is not an answer: only a tap records one.
    expect((hs.match(/runRef\.current = /g) || []).length).toBe(1);
    expect(app).toContain('wrongAnswers={wrongAnswers}\n            onReport={reportQuestion}\n            onRetry={() => startMode("hotstreak")}');
  });
  it('no toast on a new Hot Streak best: the finish says it', () => {
    const app = read('src/App.jsx');
    expect(app).not.toMatch(/ts\.hot(First|Best)/);
  });
});
