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
    const skip = heal.indexOf("b.classList.contains('in-focused-play') && !document.querySelector('.state-area')");
    expect(skip).toBeGreaterThan(-1);
    expect(skip).toBeLessThan(heal.indexOf('sessionStorage.setItem(RELOAD_FLAG'));
  });
  it('App.jsx still sets in-focused-play from the one playing value', () => {
    expect(app).toMatch(/if \(playing\) document\.body\.classList\.add\("in-focused-play"\)/);
  });
});
