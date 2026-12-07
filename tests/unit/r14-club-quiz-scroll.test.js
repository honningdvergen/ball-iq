import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { BQ_CSS } from '../../scripts/seo/quiz-widget.mjs';

/**
 * Club quiz scrolling (4 Dec 2026, round 14 website crawl). Measured at
 * 375x667 on /quiz/arsenal/ in WebKit and Chromium:
 *  - After Next, the question card's top sat at 0, under the 57px sticky site
 *    header, so the meter and "Question 3 of 10" were hidden.
 *  - At the finish, the Next handler scrolled the first .bq-card, which is the
 *    question card that finish() has just hidden. Nothing moved, and the
 *    result card's top (the score) was 166-225px above the screen.
 */
const engine = fs.readFileSync(new URL('../../scripts/seo/club-quiz-engine.js', import.meta.url), 'utf8');

function depthAt(css, idx) {
  let d = 0;
  for (let i = 0; i < idx; i++) { const ch = css[i]; if (ch === '{') d++; else if (ch === '}') d--; }
  return d;
}

describe('club quiz Next scroll', () => {
  it('scrolls the result card when it is shown, not the hidden question card', () => {
    const at = engine.indexOf("ev.target.closest('.bq-next')");
    expect(at).toBeGreaterThan(-1);
    const handler = engine.slice(at, engine.indexOf('});', engine.indexOf('scrollIntoView', at)) + 3);
    expect(handler).toMatch(/res&&!res\.hidden\?res:/);
    expect(handler).not.toMatch(/var c=root\.querySelector\('\.bq-card'\)/);
  });

  it('gives .bq-card a top-level scroll margin that clears the 57px header', () => {
    const m = BQ_CSS.match(/\.bq-card\{scroll-margin-top:(\d+)px\}/);
    expect(m, '.bq-card scroll-margin-top missing').toBeTruthy();
    expect(Number(m[1])).toBeGreaterThanOrEqual(64);
    expect(depthAt(BQ_CSS, BQ_CSS.indexOf(m[0]))).toBe(0);
  });
});
