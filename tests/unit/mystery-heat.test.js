// Mystery Player's heat bar (29 Nov 2026; the drawing mystery-heat-2, Alex:
// "Yes, build it"): where the marker sits, its colour, what is spoken, and when
// the bar is there. How it looks and slides is checked in WebKit, not here.
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';

const S = vi.hoisted(() => ({ mysteryPool: [], mysteryCareers: null, ready: true }));
vi.mock('../../src/lib/usePlayerPool.js', () => ({
  usePlayerPool: () => ({ pool: S.ready ? S.mysteryPool : [], careers: S.ready ? S.mysteryCareers : null, ready: S.ready, ensure: () => {} }),
}));
vi.mock('../../src/lib/mysteryRulesData.js', () => ({
  peekMysteryRulesData: () => null,
  loadMysteryRulesData: () => new Promise(() => {}),
}));

const React = (await import('react')).default;
const { renderToStaticMarkup } = await import('react-dom/server');
const { fillPool, stubGlobals, bootLang } = await import('./i18n-games.harness.js');
const { HEAT_STOPS, heatPosition, heatColour } = await import('../../src/lib/mysteryHeat.js');
const { bandLimits, bandFor, rankPool, puzzleYear, mysteryDayIndex, saveMysteryResult } = await import('../../src/lib/mysteryPlayer.js');
const { mysteryAnswerIds } = await import('../../src/lib/scheduleRemote.js');
const { HeatBar } = await import('../../src/screens/mysteryParts.jsx');
const { default: MysteryPlayer } = await import('../../src/screens/MysteryPlayer.jsx');
const { t, __resetI18nForTests } = await import('../../src/i18n/index.js');
const read = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');

const TODAY = new Date(2026, 10, 29, 12);
let store;
let POOL; // the real pool's size
beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(TODAY);
  fillPool(S);
  POOL = S.mysteryPool.length;
  store = stubGlobals();
  __resetI18nForTests();
  await bootLang(store, 'en');
});
afterAll(() => { vi.useRealTimers(); vi.unstubAllGlobals(); __resetI18nForTests(); });

describe('where the marker sits', () => {
  it('the player is the right end, the last rank the left', () => {
    expect(heatPosition(1, POOL)).toBe(1);
    expect(heatPosition(POOL, POOL)).toBe(0);
  });
  it('is one less the logarithm of the rank over that of the pool', () => {
    // The real pool held 9,030 on the day this was built. Fixed here, so that
    // adding a player to it does not fail the test.
    expect(heatPosition(2, 9030)).toBeCloseTo(0.9239, 4);
    expect(heatPosition(155, 9030)).toBeCloseTo(0.4463, 4);
    expect(heatPosition(849, 9030)).toBeCloseTo(0.2596, 4);
    expect(heatPosition(4873, 9030)).toBeCloseTo(0.0677, 4);
  });
  it('the band edges of the real pool: boiling starts near the middle, warm about a quarter along', () => {
    const { hot, warm } = bandLimits(POOL);
    expect(heatPosition(hot, POOL)).toBeCloseTo(0.506, 2);
    expect(heatPosition(warm, POOL)).toBeCloseTo(0.277, 2);
    expect(heatPosition(hot + 1, POOL)).toBeLessThan(heatPosition(hot, POOL));
    expect(heatPosition(warm + 1, POOL)).toBeLessThan(heatPosition(warm, POOL));
  });
  it('a closer rank is always further right', () => {
    for (let r = 2; r <= POOL; r++) expect(heatPosition(r, POOL), `rank ${r}`).toBeLessThan(heatPosition(r - 1, POOL));
  });
  it('never leaves the track, whatever it is given', () => {
    expect(heatPosition(0, POOL)).toBe(1);
    expect(heatPosition(-5, POOL)).toBe(1);
    expect(heatPosition(POOL + 1, POOL)).toBe(0);
    expect(heatPosition(50, 1)).toBe(0);
    expect(heatPosition(50, 0)).toBe(0);
  });
  it('the stylesheet keeps its centre its own radius from either end', () => {
    const css = read('screens/mystery.css');
    const [, box] = css.match(/\.mq-heat-p \{([^}]*)\}/);
    expect(box).toContain('min-width: 11px');
    expect(box).toContain('max-width: calc(100% - 11px)');
    const [, ring] = css.match(/\.mq-heat-p i \{([^}]*)\}/);
    expect(ring).toContain('right: -11px');
    expect(ring).toContain('width: 22px');
  });
});

describe('the colour at a point', () => {
  it('is the three stops, and half way between them', () => {
    expect(heatColour(0)).toBe('rgb(86, 156, 232)');
    expect(heatColour(0.25)).toBe('rgb(171, 175, 120)');
    expect(heatColour(0.5)).toBe('rgb(255, 193, 7)');
    expect(heatColour(0.75)).toBe('rgb(255, 127, 27)');
    expect(heatColour(1)).toBe('rgb(255, 61, 46)');
  });
  it('a point past either end has that end\'s colour', () => {
    expect(heatColour(-1)).toBe(heatColour(0));
    expect(heatColour(2)).toBe(heatColour(1));
  });
  it('the track is drawn with the same three stops', () => {
    const css = read('screens/mystery.css');
    const tokens = read('design/tokens.css');
    const gold = tokens.match(/--amber:(#[0-9A-F]{6})/i)[1];
    expect(tokens).toContain('--gold:var(--amber)');
    const rgb = (c) => `rgb(${c.join(', ')})`;
    const [[a, cold], [b, mid], [c, hot]] = HEAT_STOPS;
    expect([a, b, c]).toEqual([0, 0.5, 1]);
    expect(css).toContain(`linear-gradient(90deg, ${rgb(cold)} 0%, var(--gold) 50%, ${rgb(hot)} 100%)`);
    expect([1, 3, 5].map((i) => parseInt(gold.slice(i, i + 2), 16))).toEqual(mid);
  });
});

describe('what the bar prints and says', () => {
  const num = (v) => v.toLocaleString('en-GB');
  const bar = (rank, props = {}) => renderToStaticMarkup(React.createElement(HeatBar, {
    rank, band: bandFor(rank, 9030), poolSize: 9030, t, num, bandWord: (b) => t(`mp.${b}`), ...props,
  }));
  const WORDS = [[4873, '4,873', 'Cold'], [155, '155', 'Warm'], [16, '16', 'Boiling']];

  it('the row, the marker at its place in the track\'s colour there, the two ends', () => {
    const html = bar(155);
    expect(html).toContain('<span>Closest so far</span><b>rank 155</b>');
    expect(html).toContain(`style="width:44.63%"><i><b style="background-color:${heatColour(heatPosition(155, 9030))}"></b></i>`);
    expect(html).toContain('<span>cold</span><b>the player</b>');
  });
  it('is heard as "Closest so far", "rank N" and the band, each once', () => {
    for (const [rank, shown, word] of WORDS) {
      const html = bar(rank);
      expect(html).toContain(`<div class="mq-heat-t" role="img" aria-label="${word}">`);
      // What assistive tech gets: no hidden part, a picture as its label.
      const heard = html
        .replace(/<div class="mq-heat-e" aria-hidden="true">.*?<\/div>/, '')
        .replace(/ role="img" aria-label="([^"]+)">/, '>$1')
        .replace(/<[^>]+>/g, '|').split('|').filter(Boolean);
      expect(heard).toEqual(['Closest so far', `rank ${shown}`, word]);
    }
  });
  it('waits with the marker, not the track, until the pool\'s size is known', () => {
    const html = bar(155, { poolSize: 0 });
    expect(html).toContain('class="mq-heat-t"');
    expect(html).not.toContain('mq-heat-p');
  });
  it('is the row alone where there is no room', () => {
    const html = bar(155, { tight: true });
    expect(html).toContain('<b>rank 155</b>');
    expect(html).not.toContain('mq-heat-t');
    expect(html).not.toContain('mq-heat-e');
  });
  it('fades in only when told to', () => {
    expect(bar(155)).toContain('<div class="mq-heat">');
    expect(bar(155, { fade: true })).toContain('<div class="mq-heat is-in">');
    expect(read('screens/mystery.css')).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.mq \* \{ transition: none !important; \}\s*\.mq-heat\.is-in \{ animation: none; \}/);
  });
});

describe('when the bar is there', () => {
  const screen = (props = {}) => renderToStaticMarkup(React.createElement(MysteryPlayer, { onExit: () => {}, date: TODAY, ...props }));
  const game = (n, state = {}) => {
    const dayIndex = mysteryDayIndex(TODAY);
    const answer = S.mysteryPool.find((p) => p.id === mysteryAnswerIds(dayIndex)[0]);
    const ranks = rankPool(S.mysteryPool, answer, S.mysteryCareers, puzzleYear(dayIndex));
    const guesses = S.mysteryPool.filter((p) => p.id !== answer.id).slice(0, n)
      .map((p) => ({ id: p.id, name: p.name, club: p.club, rank: ranks.get(p.id), band: bandFor(ranks.get(p.id), POOL) }));
    saveMysteryResult(TODAY, { won: false, guesses, hints: [], clues: 4, hintsUsed: 0, ...state });
    return Math.min(...guesses.map((g) => g.rank));
  };

  it('not before the first guess: the rule line is there, as before', () => {
    const html = screen();
    expect(html).toContain('mq-rule');
    expect(html).not.toContain('mq-heat');
  });
  it('after it, at the closest guess, placed with the real pool (in the app and on the web page)', () => {
    const closest = game(3);
    for (const html of [screen(), screen({ embedded: true, onExit: undefined })]) {
      expect(html).toContain(`<b>rank ${closest.toLocaleString('en-GB')}</b>`);
      expect(html).toContain(`style="width:${(heatPosition(closest, POOL) * 100).toFixed(2)}%"`);
      expect(html).not.toContain('is-in'); // a game picked up again does not fade
      expect(html).not.toContain('mq-rule"');
    }
  });
  it('not once the day is given up', () => {
    game(5, { gaveUp: true });
    expect(screen()).not.toContain('mq-heat');
  });
  it('keeps off Home: the maths is its own file, not the one Home reads', () => {
    expect(read('lib/mysteryPlayer.js')).not.toContain('mysteryHeat');
    for (const f of ['App.jsx', 'screens/HomeScreen.jsx', 'screens/DailyScreen.jsx']) expect(read(f), f).not.toContain('mysteryHeat');
  });
});

// 30 Nov 2026: boiling is one orange-red on every guess row, the daily's and the race's. The others did not move.
describe('the colour of a rank and its band word', () => {
  it('boiling is orange-red; the player keeps the green, warm the yellow, cold the grey', async () => {
    const { BAND_COLOUR } = await import('../../src/screens/mysteryParts.jsx');
    expect(BAND_COLOUR).toEqual({ win: '#8AE042', hot: '#FF6A2B', warm: '#FFC107', cold: '#9BA0B8' });
  });
});
