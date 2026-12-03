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
const { CLUB_PACKS, CLUB_ABBR, discLetters } = await import('../../src/data/clubPacks.js');
const { CLUB_SHORT_NAMES, clubCardColour } = await import('../../src/lib/clubCard.js');
const { abbrDisc, abbrInk, contrast } = await import('../../src/lib/colourMath.js');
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
  it('the streak message stands over the steps, not words, and its own animation does not rise', () => {
    const css = read('screens/quizQuestion.css'), app = read('app.css');
    expect(css).toContain('.qq .qq-top .streak-beat{top:calc(100% + 20px);animation-name:qqStreakBeat;}'); // half of 14 + 6 + 20
    expect(css).toContain('@media (prefers-reduced-motion: reduce){.qq .qq-top .streak-beat{animation:none;}}');
    // The same animation as app.css's, with one thing gone: the 6 it rose by.
    const frames = (src, name) => src.slice(src.indexOf(`@keyframes ${name}{`) + `@keyframes ${name}{`.length).split('\n}')[0];
    expect(frames(app, 'streakBeatPop')).toContain('translateY(-6px) ');
    expect(frames(css, 'qqStreakBeat')).toBe(frames(app, 'streakBeatPop').replace('translateY(-6px) ', ''));
    // app.css's own rule, which the wide window has alone, is as it was.
    expect(app).toMatch(/\.streak-beat\{\s*display:inline-flex;align-items:center;gap:6px;\s*position:absolute; top:50%; margin-top:-17px; height:34px;/);
    expect(app).toContain('animation:streakBeatPop 1.6s cubic-bezier(.2,.9,.3,1) both;');
    expect(read('screens/QuizEngine.jsx').match(/className="streak-beat" role="status"/g)).toHaveLength(2);
  });
  // The floating badge and its confetti went on 3 Dec 2026 (Alex: "Yes, build both"): a hard one got
  // is now one amber line under "Correct!" in the verdict panel, for the whole reveal.
  it('a hard question got says so in the verdict panel; no floating badge, no confetti', () => {
    const css = read('screens/quizQuestion.css'), app = read('app.css'), qe = read('screens/QuizEngine.jsx');
    expect(qe).toContain('{gotIt && q?.diff === "hard" && <span className="qq-v-hard">{t("quiz.hardNailedLine")}</span>}');
    expect(css).toMatch(/\.qq \.qq-v-hard\{display:block;margin-top:2px;font:600 13\.5px\/18px var\(--font\);color:#FFD34D;\}/);
    expect(qe).not.toMatch(/HardRightBurst|hardRightBurst|qq-hard|quiz\.hardNailed"/);
    expect(css).not.toMatch(/qq-hard\{|qqHardBadge/);
    expect(app).not.toMatch(/@keyframes hardRightBadge/);
  });
  it('the room over the question goes with the line it belonged to, and pass and play keeps both', () => {
    const css = read('screens/quizQuestion.css');
    expect(css).toContain('.qq .qq-cat + .qq-q{margin-top:18px;}');
    expect(css).toMatch(/\.qq \.qq-q\{margin:0;/);
    expect(read('screens/LocalPlay.jsx')).toMatch(/<div className="qq-cat">[\s\S]*<\/div>\s*\{?[\s\S]{0,120}<h2 className="qq-q">/);
  });
});

// 2 Dec 2026: the solo quiz's foot is the verdict panel now (the answer reveal; brief and moving
// prototype in ball-iq-audit/2026-12-02/answer-reveal/, Alex: "yes build it"). The rule this
// block pinned until then, ".quiz-wrap.qq:not(.pp) .qq-foot{background:...}" (a solid fade
// over "Report a problem"), dressed a foot the phone no longer draws, so it is gone with it.
// Pass and play keeps the old foot and app.css's fade, which the last lines still pin.
describe('the verdict panel after an answer', () => {
  const css = read('screens/quizQuestion.css'), src = read('screens/QuizEngine.jsx');
  it('is the solo quiz\'s alone: pass and play keeps its foot, its "Why?" and its tiles', () => {
    expect(css).not.toContain('.quiz-wrap.qq:not(.pp) .qq-foot');
    expect(src).not.toContain('qq-foot'); // the wide window never had it
    const lp = read('screens/LocalPlay.jsx');
    expect(lp).toContain('className="quiz-wrap qq pp"');
    expect(lp).toContain('className="q-sticky-foot qq-foot"');
    expect(lp).not.toMatch(/qq-panel|is-rev/);
    // Every new tile rule says :not(.pp); the old ones, which pass and play wears, are as they were.
    expect(css).toContain('.quiz-wrap.qq .qq-o.correct,.quiz-wrap.qq .qq-o.is-ok{background:linear-gradient(180deg,#3C9A1E,#2E7C15);color:#fff;}');
    expect(css).toContain('.quiz-wrap.qq:not(.pp) .qq-o.correct,.quiz-wrap.qq:not(.pp) .qq-o.is-ok{background:#2C7A14;color:#fff;}');
    expect(css).toContain('.quiz-wrap.qq:not(.pp) .qq-o{min-height:50px;padding:8px 14px;}');
    const foot = read('app.css').split('\n').find((l) => l.startsWith('.q-sticky-foot{'));
    expect(foot).toContain('padding:22px 4px max(14px, env(safe-area-inset-bottom,0px));');
    expect(foot).toContain('background:linear-gradient(to bottom, rgba(11,12,16,0) 0%, var(--bg) 40%);');
  });
  it('says the verdict in the app\'s own words, as a status, and has no "Why?" label', () => {
    expect(src).toContain('<b className="qq-v-t">{t(gotIt ? "quiz.rightWord" : timedOut ? "quiz.timesUp" : "quiz.wrongWord")}</b>');
    expect(src).toMatch(/<div role="status" className="qq-v">/);
    const phone = src.slice(src.indexOf('<div ref={wrapRef} className={`quiz-wrap qq'));
    expect(phone).not.toContain('quiz.why');
    expect(phone).not.toMatch(/qq-fb|qq-why/);
  });
  it('a timeout is not a right answer, though it puts the right index in `selected`', () => {
    expect(src).toMatch(/const gotIt = answered && !timedOut && \(isTF/);
    expect(src).toContain('const verdict = !answered ? "" : gotIt ? "right" : timedOut ? "out" : "miss";');
  });
  it('moves only for a player who has not asked for less motion (the app\'s switch keeps delays)', () => {
    const q = css.indexOf('@media (prefers-reduced-motion: no-preference){');
    expect(q).toBeGreaterThan(-1);
    const outside = css.slice(0, q).replace(/\/\*[\s\S]*?\*\//g, '');
    // Outside the query no rule runs one of the reveal's animations, and the "+1" is not drawn.
    expect(outside).not.toMatch(/animation:[^;}]*\bqq(Lift|Glow|Step|Rise|In|Fly)\b/);
    expect(outside).toContain('.qq .qq-fly{display:none;');
    expect(src).toContain('if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;');
    // Next keeps its own press after it has arrived.
    expect(css).toContain('.quiz-wrap.qq .qq-panel .qq-next{animation:qqIn 220ms ease-out 520ms backwards;}');
  });
  it('only the step just answered waits for the "+1"', () => {
    expect(src).toContain('(answered && i === marks.length - 1 ? "ok is-new" : "ok")');
    expect(css).toContain('.qq.is-right .qq-steps i.is-new{animation:qqStep 300ms ease-out 1000ms both;}');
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

describe('club quizzes, Legends and Chaos under the shared header', () => {
  const ARS = { name: 'Arsenal', color: '#EF0107', abbr: 'ARS' };
  const hex = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  it('a club quiz is its badge and its name over "Club quiz · 1 of 10", and its card wears its colour', () => {
    const html = engine({ club: ARS, quizLabel: 'Arsenal', questions: Array(10).fill({ ...MCQ, cat: 'ClubQuiz' }) });
    expect(html).toContain('aria-hidden="true" style="background:#ee0107;color:#fff">ARS</span>');
    expect(html).toContain('<span>Arsenal</span>');
    expect(html).toContain('>Club quiz · 1 of 10</span>');
    expect(html).toContain('class="qq-card q-fade has-k is-club" style="--qq-k:#ef0107;--qq-kr:239,1,7"');
    expect(html).not.toMatch(/qq-cat|EE8707|<img/); // no topic line, not the Clubs rating's orange, no crest
  });
  it('the three colours the owner was shown', () => {
    expect([clubCardColour('#EF0107'), clubCardColour('#003399'), clubCardColour('#000000')]).toEqual([[239, 1, 7], [0, 82, 245], [226, 228, 236]]);
  });
  it('every club: 3 to 1 on the card, the badge 4.5 to 1, and the question 4.5 to 1 on its tint', () => {
    const clubs = Object.values(CLUB_PACKS);
    expect(clubs.length).toBeGreaterThanOrEqual(157);
    for (const c of clubs) {
      const k = clubCardColour(c.color);
      expect(contrast(hex(k), '#13151C'), c.name).toBeGreaterThanOrEqual(3);
      expect(contrast(abbrDisc(c.color), abbrInk(c.color) === '#fff' ? '#FFFFFF' : abbrInk(c.color)), c.name).toBeGreaterThanOrEqual(4.5);
      const tint = [19, 21, 28].map((v, i) => Math.round(v * 0.76 + k[i] * 0.24)); // its strongest, at the bar
      expect(contrast(hex(tint), '#FFFFFF'), c.name).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('every short name belongs to a club, and App hands the engine the club with its own letters', () => {
    const names = Object.values(CLUB_PACKS).map((c) => c.name);
    expect(Object.keys(CLUB_SHORT_NAMES)).toHaveLength(28);
    for (const [full, short] of Object.entries(CLUB_SHORT_NAMES)) { expect(names).toContain(full); expect(short.length).toBeLessThan(full.length); }
    // The picker's own rule, shared: ten clubs have no code, and the header shows what was tapped.
    expect([discLetters('Arsenal'), discLetters('Birmingham'), discLetters('Anderlecht')]).toEqual(['ARS', 'BIR', 'RSCA']);
    expect(Object.keys(CLUB_PACKS).filter((k) => !CLUB_ABBR[k])).toHaveLength(10);
    expect(read('App.jsx')).toContain('abbr: clubs.discLetters(activeClub), wideAbbr: clubs.CLUB_ABBR[activeClub] || clubInitials(activePack.name) }');
    expect(read('screens/QuizScreen.jsx')).toMatch(/import \{ CLUB_ABBR, CLUB_PACKS, discLetters \} from/);
    expect(read('screens/QuizScreen.jsx')).not.toMatch(/const discLetters/);
    expect(read('screens/QuizEngine.jsx')).toContain('{short && <span className="sr-only">{club.name}</span>}');
  });
  it('Legends (both ways in) and Chaos are "Quiz" over their own name; the banners are the wide window\'s', () => {
    for (const [props, topic] of [[{ mode: 'legends' }, 'Legends'], [{ mode: 'classic', quizLabel: 'Legends' }, 'Legends'], [{ mode: 'chaos' }, 'Chaos']]) {
      const html = engine(props);
      expect(html).toContain('<div class="gh-name">Quiz</div>');
      expect(html).toContain(`>${topic} · 1 of 2</span>`);
      expect(html).not.toMatch(/pre-2000|stories that made|take a beat/);
    }
    expect(engine({ mode: 'legends' })).not.toContain('qq-slot');
    expect(engine({ mode: 'classic', quizLabel: 'Legends' })).toContain('qq-slot');
    expect(read('App.jsx')).not.toContain('t("qb.legends")');
    expect(read('screens/QuizEngine.jsx')).toMatch(/const wideBanner = wide && \(/);
  });
});

// The answer reveal's fixes from the design review (3 Dec 2026).
describe('the answer reveal after its design review', () => {
  const qe = read('screens/QuizEngine.jsx'), css = read('screens/quizQuestion.css');
  it('the page moves so the LAST tile clears the panel, not only the marked ones', () => {
    expect(qe).toMatch(/wrap\.querySelectorAll\("\.qq-o"\)\.forEach/);
    expect(qe).not.toMatch(/querySelectorAll\("\.qq-o\.correct, \.qq-o\.wrong/);
  });
  it('a capped explanation fades at its fold while there is more, and is two lines under 600 tall', () => {
    expect(css).toMatch(/\.qq \.qq-v-why\.is-more\{-webkit-mask-image:linear-gradient\(#000 calc\(100% - 10px\),transparent\)/);
    expect(css).toMatch(/@media \(max-height: 599px\)\{\s*\.qq \.qq-v-why\{max-height:calc\(1\.45em \* 2\);\}/);
  });
  it('the "+1" does not fly to a step that is off screen; it pops in place', () => {
    expect(qe).toMatch(/g\.bottom < 0 \|\| g\.top > window\.innerHeight\) \{ setFly\(\{ stay: true/);
    expect(css).toMatch(/\.qq \.qq-fly\.is-stay\{animation:qqPop/);
  });
  it('the clock holds while the leave sheet is open and gives the same time back', () => {
    expect(qe).toMatch(/if \(c\.held != null\) return; \/\/ the leave sheet is open/);
    expect(qe).toMatch(/if \(showQuit && c\.held == null\) c\.held = Math\.max\(0, c\.at - Date\.now\(\)\)/);
    expect(qe).toMatch(/else if \(!showQuit && c\.held != null\) \{ c\.at = Date\.now\(\) \+ c\.held; c\.held = null; \}/);
    expect(qe).toMatch(/const wait = c\.at \+ 100 - Date\.now\(\);/);
  });
});

describe('the question steps down on a small screen (3 Dec 2026)', () => {
  const qe = read('screens/QuizEngine.jsx');
  it('under 700 tall the question goes 20, 18, 17 until it and every answer fit above the panel, decided before the answer', () => {
    expect(qe).toMatch(/if \(vh >= 700\) return;/);
    expect(qe).toMatch(/const room = vh - \(vh < 600 \? 182 : 202\) - 12;/);
    expect(qe).toMatch(/for \(const px of \[18, 17\]\) \{ if \(fits\(\)\) break; h\.style\.fontSize = `\$\{px\}px`; \}/);
    expect(qe).toContain('<h2 ref={qRef} className="qq-q">');
  });
});

describe('true or false on the phone (3 Dec 2026)', () => {
  const qe = read('screens/QuizEngine.jsx'), css = read('screens/quizQuestion.css');
  it('sentence case, an empty ringed well, and an answered tile advances on a tap', () => {
    expect(qe).toContain('<span className="qq-ot">{t(val ? "quiz.trueWord" : "quiz.falseWord")}</span>');
    expect(qe).toMatch(/className=\{`qq-o is-tf\$\{st\}`\} aria-disabled=\{isAnswered \|\| undefined\}/);
    expect(qe).toMatch(/if \(!isAnswered\) \{ haptic\("select"\); handleMCQ\(val \? 1 : 0\); return; \}\s*if \(showNext\) doAdvance/);
    expect(css).toMatch(/\.quiz-wrap\.qq \.qq-o\.is-tf\{font:700 16px\/1\.3 var\(--font\);\}/);
    expect(css).toMatch(/\.qq-o\.is-tf:not\(\.is-ok\):not\(\.is-no\) \.qq-w\{background:transparent;box-shadow:inset 0 0 0 1\.5px var\(--bd2\);\}/);
  });
});

describe('the "+1" is placed after the reveal scroll (3 Dec 2026)', () => {
  it('waits for the panel, whose effect may scroll the page, before measuring the tile and the step', () => {
    const qe = read('screens/QuizEngine.jsx');
    expect(qe).toMatch(/if \(!gotIt \|\| wide\) \{ setFly\(null\); return; \}[\s\S]{0,300}if \(!panelUp\) return;/);
    expect(qe).toContain('}, [gotIt, idx, wide, panelUp]);');
  });
});

describe('a "+1" that does not fly sits inside its tile (3 Dec 2026)', () => {
  it('is drawn in the right tile, absolutely placed, so any later scroll carries it', () => {
    const qe = read('screens/QuizEngine.jsx'), css = read('screens/quizQuestion.css');
    expect(qe.match(/\{fly\?\.stay && gotIt && isCorrect && <span key=\{`fly-\$\{idx\}`\} className="qq-fly is-stay"/g)).toHaveLength(2);
    expect(qe).toContain('{fly && gotIt && !fly.stay && <span key={`fly-${idx}`} className="qq-fly"');
    expect(css).toContain('.quiz-wrap.qq .qq-o .qq-fly.is-stay{position:absolute;left:auto;top:50%;right:16px;margin-top:-14px;}');
  });
});
