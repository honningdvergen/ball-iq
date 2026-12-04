// Round 13 (4 Dec 2026): the related-quiz tiles on /quiz/ and every club page.
// At 393 wide they ran three columns with 56px per name, so 60 of the hub's
// 190 names were cut mid-word and tile heights ran 49 to 127px.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { tileName } from '../../scripts/seo/tileName.mjs';

const gen = readFileSync(new URL('../../scripts/gen-seo-pages.mjs', import.meta.url), 'utf8');
const rule = (sel) => {
  const m = gen.match(new RegExp('\\n\\s*' + sel.replace(/[.]/g, '\\.') + '\\{[^}]*\\}'));
  return m ? m[0] : '';
};

describe('quiz tile names', () => {
  it('moves the repeated suffix into a span the phone hides', () => {
    expect(tileName('Robert Lewandowski quiz')).toBe('Robert Lewandowski<span class="tq"> quiz</span>');
    expect(tileName('El Clásico Quiz')).toBe('El Clásico<span class="tq"> Quiz</span>');
    expect(tileName('Football Trivia Questions and Answers')).toBe('Football Trivia<span class="tq"> Questions and Answers</span>');
    expect(tileName('World Cup 2026 Quiz Questions and Answers')).toBe('World Cup 2026<span class="tq"> Quiz Questions and Answers</span>');
  });

  it('leaves a name with no suffix whole, and escapes it', () => {
    expect(tileName('Legends')).toBe('Legends');
    expect(tileName("Ballon d'Or & <b>")).toBe('Ballon d&#39;Or &amp; &lt;b&gt;');
    expect(tileName('quiz')).toBe('quiz');
  });

  it('the generator prints tiles through tileName', () => {
    expect(gen).toMatch(/<span class="tname">\$\{tileName\(p\.name\)\}<\/span>/);
  });
});

describe('quiz tile layout', () => {
  it('runs two columns on a 393 phone, not three', () => {
    // 393 leaves about 326px for the grid: two 128px columns fit, three do not.
    expect(rule('.tiles')).toContain('minmax(128px,1fr)');
  });

  it('wraps a name onto two whole lines instead of cutting it with an ellipsis', () => {
    const t = rule('.tname');
    expect(t).toContain('-webkit-line-clamp:2');
    expect(t).not.toContain('text-overflow:ellipsis');
    expect(t).not.toContain('overflow-wrap:anywhere');
  });

  it('gives every tile the same height, two lines tall', () => {
    expect(rule('.tile')).toContain('min-height:48px');
    expect(rule('.tname')).toContain('line-height:1.2');
  });

  it('hides the suffix from sight on a phone but keeps it in the link text', () => {
    expect(gen).toMatch(/@media\(max-width:720px\)\{\.tq\{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect\(0 0 0 0\)/);
    expect(gen).not.toMatch(/\.tq\{[^}]*display:none/);
  });
});
