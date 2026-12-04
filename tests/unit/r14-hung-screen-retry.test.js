import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * A screen's file that hangs (4 Dec 2026, round 14 bad-connection hunt). With
 * the club tables hung, the Quiz screen sat on "Loading quiz" with only Back to
 * Home, and coming back joined the same hung load for the rest of the session.
 * Measured after, WebKit and Chromium: Try again reloads once the site answers
 * and the Quiz screen then opens; with the line still dead the card stays.
 */
const app = fs.readFileSync(new URL('../../src/App.jsx', import.meta.url), 'utf8');

describe('a hung lazy screen offers Try again on the web', () => {
  it('withSuspense passes a reload-if-the-site-answers retry, web only', () => {
    expect(app).toMatch(/onRetry=\{canReloadScreen\(\) \? reloadIfSiteAnswers : undefined\}/);
    expect(app).toMatch(/const canReloadScreen = \(\) => \{ try \{ return !window\.Capacitor\?\.isNativePlatform\?\.\(\); \}/);
  });
  it('reloads only after /version.json answers, and leaves the heal note', () => {
    const fn = app.slice(app.indexOf('async function reloadIfSiteAnswers'), app.indexOf('const canReloadScreen'));
    const probe = fn.indexOf('/version.json');
    expect(probe).toBeGreaterThan(-1);
    expect(fn).toMatch(/if \(!res\.ok\) return;/);
    expect(fn.indexOf('window.location.reload()')).toBeGreaterThan(probe);
    expect(fn).toContain('sessionStorage.setItem("biq_heal_note"');
  });
});
