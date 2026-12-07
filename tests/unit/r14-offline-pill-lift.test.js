import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * The offline pill over a screen's main button (4 Dec 2026, round 14 bad-
 * connection hunt). Offline, the pill sat on the quiz's Next, the Quiz
 * screen's Start and pass and play's Start; a tap on Next hit the pill and the
 * quiz did not move (WebKit and Chromium, 390x844 and 320x568). Measured after:
 * the pill stands 10 above Next, the tap lands on Next, the quiz moves on, and
 * neither Start button is covered.
 */
const app = fs.readFileSync(new URL('../../src/App.jsx', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../../src/app.css', import.meta.url), 'utf8');

describe('offline pill keeps clear of the control under it', () => {
  it('OfflineBanner asks the page what lies under its spot, not a class list', () => {
    const banner = app.slice(app.indexOf('const OfflineBanner = React.memo'), app.indexOf('function parseChallengeStr'));
    expect(banner).toMatch(/document\.elementsFromPoint\(x, y\)/);
    expect(banner).toMatch(/closest\('button, a\[href\], input, select, textarea, \[role="button"\]'\)/);
    expect(banner).toMatch(/root\.classList\.toggle\("biq-offbar", lift > 0\)/);
    expect(banner).toMatch(/root\.classList\.remove\("biq-offbar"\)/);
  });
  it('the stylesheet stands the pill and toasts 10 above the control', () => {
    expect(css).toContain('html.biq-offbar:not(.biq-bar) .notice-pill:not(.over-tabs),html.biq-offbar:not(.biq-bar) .toast:not(.over-tabs),html.biq-offbar:not(.biq-bar) .streak-toast:not(.over-tabs){bottom:calc(var(--biq-offbar-h, 0px) + 10px);}');
  });
  // Review of 7 Dec 2026: on Footle's keyboard (html.biq-bar) the measure found a
  // key in the bottom row, and this rule, later in the file at the same weight,
  // beat the bar's own rule and set the pill on the keyboard on small phones.
  it('on a screen with its own bottom bar the lift never applies, so the bar rule keeps the pill above the whole keyboard', () => {
    expect(css).not.toMatch(/html\.biq-offbar \.notice-pill/);
    expect(css).toContain('html.biq-bar .toast:not(.over-tabs),html.biq-bar .streak-toast:not(.over-tabs),html.biq-bar .notice-pill:not(.over-tabs){bottom:calc(var(--biq-bar-h, 0px) + 10px);}');
  });
  // WebKit check of 7 Dec 2026, 320x568, long question: the pill lifted above
  // answer D and landed on answer C. It only lifts for a control that starts
  // in its own spot (Next, Start), not one that reaches into its top edge.
  it('lifts only for a control that starts in the pill\'s own spot', () => {
    const banner = app.slice(app.indexOf('const OfflineBanner = React.memo'), app.indexOf('function parseChallengeStr'));
    expect(banner).toMatch(/if \(top > h \/ 2 && top >= bottom - ph - 16\) lift = Math\.max\(lift, Math\.round\(h - top\)\);/);
  });
});
