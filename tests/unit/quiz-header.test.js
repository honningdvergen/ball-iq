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
const { QuizEngine, SurvivalLine, isNewBest } = await import('../../src/screens/QuizEngine.jsx');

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
  it('the gaps under the header are the drawn ones: 14 to the steps, 20 to the card, 14 in Survival', () => {
    const css = read('screens/quizQuestion.css');
    expect(css).toContain('.qq .qq-steps.is-row{margin-top:14px;}');
    expect(css).toContain('.qq .qq-steps.is-row ~ .qq-card{margin-top:20px;}');
    expect(css).toContain('.qq .qq-top ~ .qq-card{margin-top:14px;}');
  });
  it('the room over the question goes with the line it belonged to, and pass and play keeps both', () => {
    const css = read('screens/quizQuestion.css');
    expect(css).toContain('.qq .qq-cat + .qq-q{margin-top:18px;}');
    expect(css).toMatch(/\.qq \.qq-q\{margin:0;/);
    expect(read('screens/LocalPlay.jsx')).toMatch(/<div className="qq-cat">[\s\S]*<\/div>\s*\{?[\s\S]{0,120}<h2 className="qq-q">/);
  });
});

describe('Survival under the shared header', () => {
  const line = (streak, best) => renderToStaticMarkup(React.createElement(SurvivalLine, { streak, best })).replace(/<svg.*?<\/svg>/g, '~');
  const words = (h) => h.replace(/<span class="sr-only">.*?<\/span>/g, '').replace(/<[^>]*>/g, '');
  it('a tie is not a new best: one below, equal, one above, and no best yet', () => {
    expect([isNewBest(11, 12), isNewBest(12, 12), isNewBest(13, 12), isNewBest(1, 0), isNewBest(0, 0)]).toEqual([false, false, true, false, false]);
    expect(isNewBest(3, undefined)).toBe(false);
    expect(words(line(11, 12))).toBe('~11 · Unstoppable! · Best 12');
    expect(words(line(12, 12))).toBe('~12 · Unstoppable! · Best 12');
    expect(words(line(13, 12))).toBe('~13 · Unstoppable! · New best');
    expect(words(line(1, 0))).toBe('~1 · First one!');
  });
  it('both copies use that rule, and it is the one the app saves by', () => {
    const src = read('screens/QuizEngine.jsx');
    expect(src).not.toMatch(/streak >= survivalBest/);
    expect(src).toContain('{isNewBest(streak, survivalBest) && <span'); // the wide window's bar
    expect(src).toContain('if (isNewBest(streak, best)) return (');
    expect(read('App.jsx')).toMatch(/mode === "survival" && res\.score && res\.score > \(stats\.bestSurvival \|\| 0\)/);
  });
  it('before a run: the rule, then the best, with no flame and no 0', () => {
    expect(line(0, 0)).toBe('<div class="gh-sub"><span class="gh-p">One miss ends the run</span></div>');
    expect(words(line(0, 8))).toBe('One miss ends the run · Best 8');
  });
  it('at a new best a screen reader still reads the old best', () => {
    expect(line(13, 12)).toContain('<span class="sr-only">Best 12</span>');
  });
  it('keeps the help tile and its card\'s own line; it has no steps and no clock', () => {
    const html = engine({ mode: 'survival', onHowToPlay: noop, survivalBest: 12 });
    expect(html).toContain('<div class="gh-name">Survival</div>');
    expect(html).toContain('class="gh-tile" aria-label="How to play" title="How to play"');
    expect(html).toMatch(/<div class="qq-cat">.*>Europe<\/span><span class="q-ctr qq-n">Q 1<\/span>/);
    expect(html).not.toMatch(/qq-steps|qq-ring|qq-slot|qq-surv/);
  });
});

describe('Daily 7 under the shared header', () => {
  const seven = (patch = {}) => engine({ mode: 'daily', questions: Array(7).fill({ ...MCQ, ...patch }), timerEnabled: true });
  it('is named once, says where you are, and has seven steps and no clock', () => {
    const html = seven();
    expect(html).toContain('<div class="gh-name">Daily 7</div><div class="gh-sub"><span class="gh-p q-ctr">1 of 7</span>');
    expect(html).toContain('aria-label="Question 1 of 7, 0 right so far"');
    expect(html).not.toMatch(/qq-ring|qq-slot|qq-cat/);
  });
  it('no longer says the question\'s topic, so it cannot answer it, and the card keeps its colour', () => {
    const html = seven({ q: 'In which country do Besiktas play?', o: ['Turkey', 'Greece', 'Italy', 'Spain'], cat: 'SuperLig' });
    expect(html).not.toMatch(/S\u00fcper Lig|flags\/turkey/);
    expect(html).toContain('class="qq-card q-fade has-k" style="--qq-k:');
  });
});
