// The quiz engine's phone header is the header every game has (30 Nov 2026;
// components/GameHeader.jsx). Drawn and approved: ball-iq-audit 2026-11-30/
// app-pass/header/ (quiz-before-after, "Yes, build it"; quiz-lines-320-v2,
// "Yes to all three"). The whole markup is in i18n-games.golden.json; these are
// the rules a golden cannot say.
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const React = (await import('react')).default;
const { renderToStaticMarkup } = await import('react-dom/server');
const { stubGlobals, bootLang } = await import('./i18n-games.harness.js');
const { __resetI18nForTests } = await import('../../src/i18n/index.js');
const { QuizEngine } = await import('../../src/screens/QuizEngine.jsx');

const read = (p) => readFileSync(fileURLToPath(new URL(`../../src/${p}`, import.meta.url)), 'utf8');
const noop = () => {};
const MCQ = { id: 'q1', q: 'Who won the 2005 final?', o: ['Liverpool', 'Milan', 'Chelsea', 'Barcelona'], a: 0, cat: 'UCL', diff: 'medium' };
const TF = { id: 'q4', type: 'tf', q: 'Leicester won the league in 2016.', a: true, cat: 'PL', diff: 'easy' };
const engine = (props = {}) => renderToStaticMarkup(React.createElement(QuizEngine, {
  questions: [MCQ, MCQ], mode: 'classic', diff: 'medium', timerEnabled: true, soundEnabled: false, hintsEnabled: true,
  onComplete: noop, onBack: noop, onReport: noop, ...props,
}));

beforeAll(async () => { const store = stubGlobals(); __resetI18nForTests(); await bootLang(store, null); });
afterAll(() => { vi.unstubAllGlobals(); __resetI18nForTests(); });

describe('the quiz under the shared header', () => {
  it('names the quiz that was chosen and where you are, never the question\'s own topic', () => {
    const all = engine();
    expect(all).toContain('<div class="gh-name">Quiz</div>');
    expect(all).toContain('>Everything · 1 of 2</span>');
    expect(all).not.toContain('Europe'); // the topic of a Champions League question
    expect(all).not.toContain('class="qq-cat"');
    expect(engine({ quizLabel: 'Premier League' })).toContain('>Premier League · 1 of 2</span>');
  });
  it('keeps the steps\' sentence, the back tile\'s name and the leave prompt\'s own rule', () => {
    const html = engine();
    expect(html).toContain('<div class="qq-steps is-row" role="img" aria-label="Question 1 of 2, 0 right so far">');
    expect(html).toContain('class="gh-tile" aria-label="Go back"');
    expect(read('screens/QuizEngine.jsx')).toMatch(/const back = \(\) => \{\s*if \(idx === 0 && \(!timed \|\| !armed\)\) \{ onBack\(\); return; \}\s*setShowQuit\(true\);/);
  });
  it('a round with a clock keeps the ring\'s place on a question without one; a round without a clock has none', () => {
    expect(engine()).toMatch(/<span class="qq-slot"><span class="qq-ring">/);
    expect(engine({ questions: [TF, MCQ] })).toContain('<span class="qq-slot"></span>');
    expect(engine({ timerEnabled: false })).not.toContain('qq-slot');
  });
  it('the form of the count is chosen by the last question, so it cannot change in a round', () => {
    expect(engine({ questions: Array(10).fill(MCQ) })).toContain('<span class="qq-sizer" aria-hidden="true">Everything · 10 of 10</span>');
    expect(read('screens/QuizEngine.jsx')).toMatch(/const widest = lead \+ t\("quiz\.nOf", \{ n: total, total \}\);\s*const \[box, sizer, fits\] = useFits\(widest\);/);
    // Whole or in the short form: the words for a screen reader are outside the piece that
    // clips, where WebKit cut the short form with dots for them.
    expect(read('screens/QuizEngine.jsx')).toContain('{!fits && <span className="sr-only">{t("quiz.nOf", { n, total })}</span>}');
  });
  it('the room over the question goes with the line it belonged to, and pass and play keeps both', () => {
    const css = read('screens/quizQuestion.css');
    expect(css).toContain('.qq .qq-cat + .qq-q{margin-top:18px;}');
    expect(css).toMatch(/\.qq \.qq-q\{margin:0;/);
    expect(read('screens/LocalPlay.jsx')).toMatch(/<div className="qq-cat">[\s\S]*<\/div>\s*\{?[\s\S]{0,120}<h2 className="qq-q">/);
  });
});
