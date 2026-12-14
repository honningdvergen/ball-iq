// True or False's result like Hot Streak's (motion batch E, item 32; Alex, 14 Dec 2026: "Yes, all
// five"). One entrance (the card and its perfect line fade and rise, 300ms, the house ease-out); no
// emoji; no boxes repeating the score; no iconPop. The score, the verdict, the line and the buttons stay.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TrueFalseResults } from '../../src/screens/ModeResults.jsx';

const css = readFileSync(new URL('../../src/app.css', import.meta.url), 'utf8');
const render = (score, total) => renderToStaticMarkup(React.createElement(TrueFalseResults, { result: { score, total }, onRetry() {}, onHome() {}, onShare() {} }));

describe('the True or False result', () => {
  it('the number, the verdict and the buttons; no emoji and no boxes', () => {
    const html = render(7, 10);
    expect(html).toMatch(/<div class="tf-fin"><div class="tf-rc"><div class="rc-title">[^<]+<\/div><div class="score-big is-strong">7<span/);
    expect(html).not.toMatch(/class="rc-icon|class="s-row|class="sbox|Accuracy|🧠|✅|⚽|🤔|❌/u);
    expect(html).toContain('Another round');
  });
  it('a perfect run keeps its line, inside the one entrance', () => {
    expect(render(10, 10)).toMatch(/<\/div><div class="new-best">[^<]+<\/div><\/div><div class="results-actions"/);
  });
  it('one entrance, and the old pops and boxes are gone from the stylesheet', () => {
    expect(css).toMatch(/\.tf-fin\{animation:tf-in \.3s var\(--ease-out\) both;\}/);
    expect(css).toMatch(/\.tf-rc ~ \.new-best\{animation:none;\}/);
    expect(css).not.toMatch(/@keyframes (iconPop|scoreReveal|sboxIn|bestPopTf)\{|animation:(iconPop|scoreReveal|sboxIn)|\.(sbox|s-row|rc-icon)[\w-]*[{,]/);
    expect(css).not.toMatch(/\.rc-title\{animation/);
  });
});
