// Home's club badges: the letters reach 4.5 to 1 on every club colour (29 Nov 2026).
//
// axe color-contrast, serious, on Home as a guest: "ARS" in white on Arsenal's #EF0107
// at 10.5px bold measured 4.48, and 4.5 is the bar for small text. The badges (the
// chips under the club finder and the finder's own result rows) take each club's own
// colour from the data. The data does not change and neither do the letters (abbrInk,
// the rule Home already had): badgeDisc() moves only the disc, and only as far as it
// must. On 29 Nov 2026 that was 24 of the 157 club colours, from 0.4% darker (Arsenal,
// Union Berlin, Sunderland) to 28.6% (Valencia's orange); of the eight chips Home
// shows, only Arsenal's moved.
// 30 Nov 2026: the finder and its chips left Home; the Quiz picker paints its club
// discs by the same two rules, on the same colours (screens/QuizScreen.jsx, discStyle).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CLUB_PACKS } from '../../src/data/clubPacks.js';
import { contrast, abbrInk, abbrDisc, badgeDisc } from '../../src/lib/colourMath.js';

const INK = (hex) => (abbrInk(hex) === '#fff' ? '#FFFFFF' : abbrInk(hex));
const colours = Object.entries(CLUB_PACKS).map(([key, p]) => [key, p.color]);

describe('every club badge the Quiz picker can draw', () => {
  it('has a colour to test (the rows and the pills draw from CLUB_PACKS)', () => {
    expect(colours.length).toBeGreaterThan(100);
    for (const [key, c] of colours) expect(c, key).toMatch(/^#[0-9a-f]{6}$/i);
  });
  it('puts its letters at 4.5 to 1 or more on the disc it paints', () => {
    const under = colours.filter(([, c]) => contrast(abbrDisc(c), INK(c)) < 4.5).map(([k]) => k);
    expect(under).toEqual([]);
  });
  it('leaves a colour that already passes exactly as it is', () => {
    for (const [key, c] of colours) if (contrast(c, INK(c)) >= 4.5) expect(abbrDisc(c), key).toBe(c);
  });
  it('moves a failing disc only as far as it must', () => {
    const moved = colours.filter(([, c]) => abbrDisc(c) !== c);
    expect(moved.length).toBe(24);
    expect(moved.map(([k]) => k)).toContain('Arsenal');
    for (const [key, c] of moved) {
      const d = abbrDisc(c);
      // Just over the bar, not past it: whole-number channels leave at most a little over.
      expect(contrast(d, INK(c)), key).toBeLessThan(4.6);
      // One unit back towards the club colour, on every channel that moved, fails again.
      const ch = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
      const back = `#${ch(d).map((v, i) => Math.min(255, v + (ch(c)[i] > v ? 1 : 0)).toString(16).padStart(2, '0')).join('')}`;
      expect(contrast(back, INK(c)), key).toBeLessThan(4.5);
      // Nothing is pushed to near black: the worst (an orange under white letters) keeps 70%.
      const share = Math.max(...ch(c).map((v, i) => (v ? (v - ch(d)[i]) / v : 0)));
      expect(share, key).toBeLessThan(0.3);
    }
  });
  it('never changes the letters: dark letters stay dark, white stay white', () => {
    expect(abbrInk('#EF0107')).toBe('#fff');
    expect(abbrInk('#FFFFFF')).toBe('#14171A');
    expect(abbrDisc('#EF0107')).toBe('#ee0107');
  });
  it('moves towards white under dark letters, and passes a missing colour through', () => {
    expect(contrast(badgeDisc('#777777', '#14171A'), '#14171A')).toBeGreaterThanOrEqual(4.5);
    expect(parseInt(badgeDisc('#777777', '#14171A').slice(1, 3), 16)).toBeGreaterThan(0x77);
    expect(badgeDisc(undefined, '#FFFFFF')).toBe(undefined);
  });
  it('is what the Quiz picker paints, in its rows and in the wide window\'s pills', () => {
    const quiz = readFileSync(fileURLToPath(new URL('../../src/screens/QuizScreen.jsx', import.meta.url)), 'utf8');
    expect(quiz).toContain('const discStyle = (c) => ({ background: abbrDisc(c), color: abbrInk(c), boxShadow: swatchEdge(c) || undefined });');
    expect(quiz.match(/style=\{discStyle\(CLUB_PACKS\[key\]\.color\)\}/g)).toHaveLength(2);
    expect(quiz).not.toMatch(/const abbrInk = /);
  });
});
