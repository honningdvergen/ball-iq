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
    expect(css).toContain('html.biq-offbar .notice-pill:not(.over-tabs),html.biq-offbar .toast:not(.over-tabs),html.biq-offbar .streak-toast:not(.over-tabs){bottom:calc(var(--biq-offbar-h, 0px) + 10px);}');
  });
});
