import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GAMES_PAGE, TOP10_PAGE } from '../../scripts/seo/content.mjs';
import { GAMES_NAV } from '../../src/marketing/siteNav.js';
import EN from '../../src/i18n/en.js';

const read = (rel) => readFileSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url)), 'utf8');

/**
 * /football-games/ is the hub for the second head term (Alex, 2026-09-05:
 * top 5 on "football quiz" AND "football games" is queued, never parked).
 * Every page's Games link must point at it, the footer and the hub must
 * render one list, and the copy must carry no question count.
 */
describe('the /football-games/ hub', () => {
  it('is configured for the term and within the SERP limits', () => {
    expect(GAMES_PAGE.slug).toBe('football-games');
    expect(GAMES_PAGE.title).toMatch(/^Football Games/);
    expect(GAMES_PAGE.title.length).toBeLessThanOrEqual(60);
    expect(GAMES_PAGE.description.length).toBeLessThanOrEqual(160);
    const copy = [GAMES_PAGE.description, GAMES_PAGE.lede, ...GAMES_PAGE.body, ...GAMES_PAGE.faq.flatMap((f) => [f.q, f.a])].join(' ');
    expect(copy).not.toMatch(/\d{1,3},\d{3}/);
    expect(copy).not.toMatch(/\d+\s*\+?\s*questions/i);
    // One count everywhere (12 Dec 2026): the FAQ said "Four daily puzzles"
    // while the hub showed five tiles and the body named seven games.
    const dailies = GAMES_NAV.filter((g) => g.daily).length;
    const words = { 7: 'seven' };
    expect(words[dailies]).toBeTruthy();
    expect(GAMES_PAGE.description.toLowerCase()).toContain(`${words[dailies]} daily`);
    expect(GAMES_PAGE.lede.toLowerCase()).toContain(`${words[dailies]} daily`);
    expect(GAMES_PAGE.body[0].toLowerCase()).toContain(`${words[dailies]} daily`);
    expect(GAMES_PAGE.faq[0].a.toLowerCase()).toContain(`${words[dailies]} daily`);
    expect(copy.toLowerCase()).not.toMatch(/\b(four|five|six) daily\b/);
    for (const g of GAMES_NAV.filter((x) => x.daily)) expect(GAMES_PAGE.faq[0].a).toContain(g.name);
  });
  it('one games list: siteNav feeds the footer and the hub', () => {
    expect(GAMES_NAV.length).toBeGreaterThanOrEqual(14);
    // 'grid' joined 2026-09-12 — the Football Grid resolves its day in the
    // browser against a frozen schedule, so it is a daily in the same sense the
    // other four are, not a mode that happens to change.
    // 12 Dec 2026: 'top10' joined with its page, /top-10/ (it had none), and
    // 'xi' moved up from the modes: one line-up a day, the same for everyone.
    // The hub's tiles, FAQ, body and meta all say seven.
    expect(GAMES_NAV.filter((g) => g.daily).map((g) => g.key)).toEqual(['footle', 'daily', 'trail', 'top10', 'mystery', 'grid', 'xi']);
    expect(read('scripts/seo/shell.mjs')).toContain('GAMES_NAV.map((g) => [g.name, g.href])');
    expect(read('scripts/gen-seo-pages.mjs')).toContain("import { GAMES_NAV } from '../src/marketing/siteNav.js';");
  });
  it('both headers send Games to the hub, and the generator builds + sitemaps it', () => {
    expect(read('scripts/seo/shell.mjs')).toContain('href="${b}/football-games/"');
    expect(read('scripts/seo/shell.mjs')).not.toContain('href="${b}/#games"');
    // The link text is an i18n key since step 2 (en: "Games").
    expect(read('src/marketing/SiteHeader.jsx')).toContain(`href="/football-games/">{t('site.games')}`);
    expect(EN['site.games']).toBe('Games');
    const gen = read('scripts/gen-seo-pages.mjs');
    expect(gen).toContain('buildGamesPage();');
    expect(gen).toContain('loc: `${SITE.base}/${GAMES_PAGE.slug}/`');
    expect(gen).toContain('href="${SITE.base}/football-games/">daily games</a>');
  });
});

/**
 * ⚠️ THE GRID SHIPPED WITH NO FRONT DOOR (2026-09-12): 76 club pages carried it
 * and not one page title, H1 or sitemap entry contained the word "grid", so the
 * query it answers could not reach it. This locks the door open.
 */
describe('the /top-10/ page (12 Dec 2026)', () => {
  it('is in the games list, built, and in the sitemap', () => {
    expect(GAMES_NAV.find((g) => g.key === 'top10')?.href).toBe('/top-10/');
    const gen = read('scripts/gen-seo-pages.mjs');
    expect(gen).toContain('buildTop10Page(TOP10_PAGE);');
    expect(gen).toContain('loc: `${SITE.base}/${TOP10_PAGE.slug}/`');
    expect(gen).toContain('/play?game=top10');
  });
  it('fits the SERP, carries no question count and no dash as punctuation', () => {
    expect(TOP10_PAGE.slug).toBe('top-10');
    expect(TOP10_PAGE.title.length).toBeLessThanOrEqual(60);
    expect(TOP10_PAGE.description.length).toBeLessThanOrEqual(160);
    const copy = [TOP10_PAGE.title, TOP10_PAGE.h1, TOP10_PAGE.description, TOP10_PAGE.lede, ...TOP10_PAGE.how.flat(), ...TOP10_PAGE.body, ...TOP10_PAGE.faq.flatMap((f) => [f.q, f.a])].join(' ');
    expect(copy).not.toMatch(/\d+\s*\+?\s*questions/i);
    expect(copy).not.toMatch(/\s[—–-]\s/);
  });
  it('names past lists only, as the generator enforces', () => {
    const gen = read('scripts/gen-seo-pages.mjs');
    expect(gen).toContain('not yet past everywhere');
    expect(TOP10_PAGE.examples.length).toBeGreaterThan(0);
  });
});

describe('the /football-grid/ hub', () => {
  it('exists, is built, and is in the sitemap', () => {
    const gen = read('scripts/gen-seo-pages.mjs');
    expect(gen).toContain('buildFootballGridPage();');
    expect(gen).toContain('loc: `${SITE.base}/${GRID_PAGE.slug}/`');
  });
  it('carries the term in the title, within SERP limits', () => {
    const gen = read('scripts/gen-seo-pages.mjs');
    const title = gen.match(/slug: 'football-grid',\s*\n\s*title: '([^']+)'/)?.[1];
    expect(title).toBeTruthy();
    expect(title).toMatch(/Football Grid/);
    expect(title.length).toBeLessThanOrEqual(60);
  });
  it('names the format people search, and not a competitor\'s brand', () => {
    const gen = read('scripts/gen-seo-pages.mjs');
    const block = gen.slice(gen.indexOf('const GRID_PAGE'), gen.indexOf('function buildFootballGridPage'));
    // "tiki-taka-toe" is a format name used independently by several sites.
    expect(block.toLowerCase()).toContain('tiki-taka-toe');
    // "Immaculate Grid" is Sports Reference's product brand. Keeping it out is a
    // decision, not an oversight — do not add it to catch their traffic.
    expect(block.toLowerCase()).not.toContain('immaculate');
  });
  it('claims no grid on the club pages, which have carried none since 26 Oct 2026', () => {
    const gen = read('scripts/gen-seo-pages.mjs');
    const block = gen.slice(gen.indexOf('const GRID_PAGE'), gen.indexOf('function buildGamesPage'));
    expect(block).not.toMatch(/every club page|each club page|own grid/i);
    expect(block).not.toContain('/#grid');
  });
  it('is reachable: the grid is in the one games list', () => {
    expect(GAMES_NAV.some((g) => g.href === '/football-grid/')).toBe(true);
  });
});
