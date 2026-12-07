import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * Sample quizzes (4 Dec 2026, round 14 website crawl). /embed/quiz/ and the
 * /partners/ sample passed name 'this week', so the result card read "Your
 * this week IQ", "Share your this week IQ" and "That is every this week
 * question we have here". The last line is false on any sample: /football-quiz/
 * plays 5 questions and then said it was every question we have.
 */
const gen = fs.readFileSync(new URL('../../scripts/gen-seo-pages.mjs', import.meta.url), 'utf8');
const engine = fs.readFileSync(new URL('../../scripts/seo/club-quiz-engine.js', import.meta.url), 'utf8');

describe('quiz widget names and the all-done line', () => {
  it('no widget is named with a phrase that cannot follow "Your"', () => {
    const names = [...gen.matchAll(/renderQuizSet\([^)]*?name: '([^']+)'/g)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(0);
    for (const n of names) expect(n).not.toMatch(/^this /);
  });

  it('says "every question we have" only where the widget holds the whole pool', () => {
    const at = engine.indexOf("T('allDone'");
    expect(at).toBeGreaterThan(-1);
    const guard = engine.slice(engine.lastIndexOf('+(', at), at);
    expect(guard).toMatch(/club\|player\|nation\|category/);
    expect(guard).not.toMatch(/hub/);
  });
});
