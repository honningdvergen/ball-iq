// Round 13 (4 Dec 2026): the front door's club grid at 320. Two columns left
// a name 109px, so Manchester City and United, Tottenham Hotspur, Newcastle
// United and Paris Saint-Germain were cut with an ellipsis.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../src/design/front.css', import.meta.url), 'utf8');
// The phone block is the one that sets the grid to two columns.
const phone = (() => {
  const i = css.indexOf('.fd-clubs{grid-template-columns:repeat(2,minmax(0,1fr))}');
  const start = css.lastIndexOf('@media', i);
  return css.slice(start, css.indexOf('\n}', i));
})();

describe('front door club names on a phone', () => {
  it('the phone block is a max-width block', () => {
    expect(phone).toMatch(/^@media \(max-width:\d+px\)/);
  });

  it('lets a name take two lines, broken between words, not an ellipsis', () => {
    const n = phone.match(/\.fd-club-n\{[^}]*\}/)?.[0] || '';
    expect(n).toContain('white-space:normal');
    expect(n).toContain('-webkit-line-clamp:2');
    expect(n).toContain('text-overflow:clip');
    expect(n).not.toContain('overflow-wrap:anywhere');
  });

  it('keeps every row the same height', () => {
    expect(phone).toContain('.fd-clubs{grid-auto-rows:1fr}');
  });
});
