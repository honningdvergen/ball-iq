import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * "Ball IQ" may not stand over a screen that has its own title.
 *
 * The app's own strip (App.jsx, className="logo") is drawn on every screen that
 * is NOT in a list, so a new screen gets it by default. Stadiums (August),
 * Ballpark (25 Nov 2026) and Stitch-up (30 Nov 2026) were each forgotten, and
 * each was found by a person looking at the screen. So: every screen the app
 * knows is in that list, or is a game in play, where the strip is not drawn.
 * A new screen that really wants the strip is named in WANTS_IT, on purpose.
 */
const APP = readFileSync(fileURLToPath(new URL('../../src/App.jsx', import.meta.url)), 'utf8');
const names = (text) => [...text.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]);
const WANTS_IT = [];

describe('the "Ball IQ" strip', () => {
  const list = names(APP.match(/\{!\[("settings", "home", [^\]]+)\]\.includes\(screen\) && \(\s*<button\s+className="logo"/)?.[1] || '');
  const inGame = names(APP.match(/const inGame = \[([^\]]+)\]\.includes\(screen\)/)?.[1] || '');
  const screens = [...new Set([
    ...[...APP.matchAll(/\bscreen === "([a-z0-9-]+)"/g)].map((m) => m[1]),
    ...[...APP.matchAll(/\bsetScreen\("([a-z0-9-]+)"\)/g)].map((m) => m[1]),
  ])];

  it('the sweep reads the real lists', () => {
    expect(list.length).toBeGreaterThan(20);
    expect(inGame).toContain('quiz');
    expect(screens.length).toBeGreaterThan(20);
    expect(screens).toContain('stitch');
  });

  it('no screen gets it by being forgotten', () => {
    expect(screens.filter((s) => !list.includes(s) && !inGame.includes(s) && !WANTS_IT.includes(s))).toEqual([]);
  });
});
