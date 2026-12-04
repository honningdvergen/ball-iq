import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * The Football Grid hub (4 Dec 2026, round 14 website crawl). The grids left
 * the club pages on 26 Oct, but /football-grid/ kept "A grid on every club":
 * 84 links to /quiz/<club>/#grid, an anchor no club page has, and copy that
 * promised a grid on every club page. Each link dropped the reader at the top
 * of a quiz page with no grid on it.
 */
const gen = fs.readFileSync(new URL('../../scripts/gen-seo-pages.mjs', import.meta.url), 'utf8');

describe('football grid hub', () => {
  it('links to no #grid anchor on a club page', () => {
    expect(gen).not.toMatch(/\/quiz\/\$\{c\.slug\}\/#grid/);
  });

  it('the club page template carries no grid section, so the hub cannot promise one', () => {
    const page = gen.slice(gen.indexOf('const GRID_PAGE = {'), gen.indexOf('function buildGamesPage()'));
    expect(page).not.toMatch(/every club page|club page carries/i);
  });
});
