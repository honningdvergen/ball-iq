import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * The chunk self-heal reloaded the page mid-quiz (4 Dec 2026, round 14 bad-
 * connection hunt). A background warm-up chunk failed on a bad connection and
 * the page reloaded at question 3 of 10: the round was lost and the player
 * landed on Home. Measured after, WebKit and Chromium: one page load, the quiz
 * carries on to question 5.
 */
const main = fs.readFileSync(new URL('../../src/main.jsx', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../src/App.jsx', import.meta.url), 'utf8');

describe('chunk self-heal leaves a running round alone', () => {
  it('heal() returns while a round is on screen (in-focused-play, no loader or snag card), before the guard is spent', () => {
    const heal = main.slice(main.indexOf('const heal = (msg'), main.indexOf('window.location.reload()'));
    const skip = heal.indexOf("(b.classList.contains('in-focused-play') || b.classList.contains('biq-round-live')) && !document.querySelector('.state-area')");
    expect(skip).toBeGreaterThan(-1);
    expect(skip).toBeLessThan(heal.indexOf('sessionStorage.setItem(RELOAD_FLAG'));
  });
  it('App.jsx still sets in-focused-play from the one playing value', () => {
    expect(app).toMatch(/if \(playing\) document\.body\.classList\.add\("in-focused-play"\)/);
  });
  // Review of 7 Dec 2026: an online match, its lobby, Ballpark and Stitch-up
  // are not in `playing`, so a failed warm-up chunk still reloaded the page
  // out of a live online match.
  it('the guard also covers an online match, its lobby, Ballpark and Stitch-up (biq-round-live)', () => {
    const m = app.match(/const live = (\[[^\]]+\])\.includes\(screen\);\s*try \{ document\.body\.classList\.toggle\("biq-round-live", live\)/);
    expect(m).not.toBeNull();
    const screens = JSON.parse(m[1]);
    for (const s of ['online-stage1', 'online-stage1-lobby', 'ballpark', 'stitch']) expect(screens).toContain(s);
  });
});
