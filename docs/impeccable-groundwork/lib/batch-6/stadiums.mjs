// Batch 6: Stadiums ("Name the Stadium", src/screens/StadiumGame.jsx).
// Not a daily: the set changes once a season (StadiumGame.jsx:21), so there is
// no day to protect. Still, no stadium name is written in this file: the ones
// the states type are read at run time from the app's own data
// (src/data/stadiums.js), and the progress seeds name clubs only.
//
// Opened by /play?game=stadiums (App.jsx: gameSlug "stadiums"), which lands on
// the league picker. Progress is per league in localStorage under
// biq_stadiums_v1_<leagueId> = { solved: [club...], clubsHidden, letters: {club: n}, gaveUp }.
import { openApp } from '../harness.mjs';

const SRC = new URL('../../../../src/', import.meta.url);
let data;
async function leagues() {
  data ||= await import(new URL('data/stadiums.js', SRC).href);
  return data.STADIUM_LEAGUES;
}
async function league(id) { return (await leagues()).find((l) => l.id === id); }
const key = (id) => `biq_stadiums_v1_${id}`;
const sorted = (l) => [...l.clubs].sort((a, b) => a.club.localeCompare(b.club));

// A state's seeds are computed at run time (they name clubs), so they go in
// through an init script, after the harness's own seeds.
async function seed(ctx, entries) {
  await ctx.addInitScript((pairs) => {
    try {
      if (!sessionStorage.getItem('__stad_seeded')) {
        for (const [k, v] of pairs) localStorage.setItem(k, JSON.stringify(v));
        sessionStorage.setItem('__stad_seeded', '1');
      }
    } catch {}
  }, entries);
}

const SEL = {
  input: 'input[aria-label]',
  rows: 'div[style*="min-height: 44px"]',
  back: '.back-btn',
};

async function openPicker(page, origin) {
  await openApp(page, origin, '?game=stadiums');
  await page.getByRole('button', { name: /Premier League|Liga|Serie A/ }).first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(300);
}
async function openLeague(page, origin, name) {
  await openPicker(page, origin);
  await page.getByRole('button', { name: new RegExp(name) }).first().click();
  await page.waitForTimeout(500);
}
// Typing a stadium solves it on the keystroke that completes it.
async function typeStadium(page, stadium) {
  const input = page.locator('input[autocomplete="off"]').first();
  await input.click();
  await input.pressSequentially(stadium, { delay: 8 });
}

const base = { screen: 'stadiums', daysBack: 0, selectors: SEL };

export const states = [
  // ── The league picker ──
  { ...base, state: 'picker', run: (p, c) => openPicker(p, c.origin) },
  // Progress on three leagues: part way, finished, given up.
  { ...base, state: 'picker-progress', run: async (p, c) => {
    const pl = await league('premier-league'), ll = await league('la-liga'), sa = await league('serie-a');
    await seed(c.context, [
      [key(pl.id), { solved: sorted(pl).slice(0, 7).map((x) => x.club), clubsHidden: false, letters: {}, gaveUp: false }],
      [key(ll.id), { solved: ll.clubs.map((x) => x.club), clubsHidden: false, letters: {}, gaveUp: false }],
      [key(sa.id), { solved: sa.clubs.map((x) => x.club), clubsHidden: false, letters: {}, gaveUp: true }],
    ]);
    await openPicker(p, c.origin);
  } },
  { ...base, state: 'picker-es', lang: 'es', run: (p, c) => openPicker(p, c.origin) },

  // ── The board ──
  { ...base, state: 'board-start', run: (p, c) => openLeague(p, c.origin, 'Premier League') },
  // A ground named: its row turns green (the flash lasts 900 ms, StadiumGame.jsx:263).
  { ...base, state: 'right', settle: 120, run: async (p, c) => {
    const pl = await league('premier-league');
    await openLeague(p, c.origin, 'Premier League');
    await typeStadium(p, sorted(pl)[2].stadium);
  } },
  // A miss: Enter with no match shakes the input for 420 ms (StadiumGame.jsx:272).
  { ...base, state: 'wrong', settle: 60, run: async (p, c) => {
    await openLeague(p, c.origin, 'Premier League');
    await typeStadium(p, 'Zzqx Park');
    await p.keyboard.press('Enter');
  } },
  // Part way, with letter hints spent and "Start over" asked once.
  { ...base, state: 'hints-reset-confirm', run: async (p, c) => {
    const pl = await league('premier-league'); const s = sorted(pl);
    await seed(c.context, [[key(pl.id), { solved: s.slice(0, 5).map((x) => x.club), clubsHidden: false, letters: { [s[6].club]: 2, [s[7].club]: 4 }, gaveUp: false }]]);
    await openLeague(p, c.origin, 'Premier League');
    await p.getByRole('button', { name: /Start .* over/ }).first().click();
    await p.waitForTimeout(200);
  } },
  // Hard mode: the clubs hidden, nothing named yet (the dashed card).
  { ...base, state: 'hard-empty', run: async (p, c) => {
    const pl = await league('premier-league');
    await seed(c.context, [[key(pl.id), { solved: [], clubsHidden: true, letters: {}, gaveUp: false }]]);
    await openLeague(p, c.origin, 'Premier League');
  } },
  { ...base, state: 'hard-some', run: async (p, c) => {
    const pl = await league('premier-league'); const s = sorted(pl);
    await seed(c.context, [[key(pl.id), { solved: [s[1].club, s[4].club, s[9].club], clubsHidden: true, letters: {}, gaveUp: false }]]);
    await openLeague(p, c.origin, 'Premier League');
  } },
  // The longest club names (Bundesliga), clubs shown: the club column is 34% wide with an ellipsis.
  { ...base, state: 'long-names', run: (p, c) => openLeague(p, c.origin, 'Bundesliga') },

  // ── The finish ──
  // Given up: one named, then "Show me the answers" (StadiumGame.jsx:507-512).
  { ...base, state: 'given-up', run: async (p, c) => {
    const pl = await league('premier-league');
    await openLeague(p, c.origin, 'Premier League');
    await typeStadium(p, sorted(pl)[0].stadium);
    await p.waitForTimeout(950);
    await p.getByRole('button', { name: /Show me the answers|Mostrar/ }).first().click();
    await p.waitForTimeout(400);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(200);
  } },
  // Every ground, no hints: "Clean sweep" and confetti (reduced motion keeps the shot still).
  { ...base, state: 'finish-clean', reducedMotion: true, run: async (p, c) => {
    const pl = await league('premier-league');
    await seed(c.context, [[key(pl.id), { solved: pl.clubs.map((x) => x.club), clubsHidden: false, letters: {}, gaveUp: false }]]);
    await openLeague(p, c.origin, 'Premier League');
  } },
  { ...base, state: 'finish-hints', reducedMotion: true, run: async (p, c) => {
    const pl = await league('premier-league'); const s = sorted(pl);
    await seed(c.context, [[key(pl.id), { solved: pl.clubs.map((x) => x.club), clubsHidden: false, letters: { [s[3].club]: 3 }, gaveUp: false }]]);
    await openLeague(p, c.origin, 'Premier League');
  } },
  { ...base, state: 'finish-foot', reducedMotion: true, run: async (p, c) => {
    const pl = await league('premier-league');
    await seed(c.context, [[key(pl.id), { solved: pl.clubs.map((x) => x.club), clubsHidden: false, letters: {}, gaveUp: false }]]);
    await openLeague(p, c.origin, 'Premier League');
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await p.waitForTimeout(300);
  } },

  // ── Edge states ──
  { ...base, state: 'board-es', lang: 'es', run: (p, c) => openLeague(p, c.origin, 'Premier League') },
  { ...base, state: 'board-large-text', textScale: 1.3, run: (p, c) => openLeague(p, c.origin, 'Premier League') },
  // The installed app: no site header above the board.
  { ...base, state: 'board-installed', run: async (p, c) => {
    await c.context.addInitScript(() => {
      const mm = window.matchMedia.bind(window);
      window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} } : mm(q));
      try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch {}
    });
    await openLeague(p, c.origin, 'Premier League');
  } },
  // The screen's chunk held back: the app's "Loading Stadiums" (App.jsx:8586).
  { ...base, state: 'loading', settle: 300, run: async (p, c) => {
    await c.context.route(/\/assets\/StadiumGame-[^/]*\.js$/, () => { /* never answered */ });
    await p.goto(`${c.origin}/play?game=stadiums`, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(2500);
  } },
];
