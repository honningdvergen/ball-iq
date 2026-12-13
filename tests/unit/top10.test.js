// Top 10: the grader, the guess box for clubs and nations, and the data.
//
// The data tests run against EVERY list the builder can produce (--all), not
// only the fact-checked ones in src/data/top10Lists.json, so a list is held to these
// rules from the day it is written, not from the day it is scheduled.
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  TOP10_LIVES, TOP10_ANCHOR_DAY, getTop10Number, getTop10Id, isTop10Live,
  gradeTop10, outcomeOf, rankListSuggestions, buildTop10ShareText, formatAsOf, fitTop10Board, hasLongWord,
} from '../../src/lib/top10.js';
import { normaliseName } from '../../src/lib/mysteryPlayer.js';
import { logHash } from '../../src/lib/top10Hash.js';
import { TOP10_SPECS, TOP10_LOG } from '../../scripts/top10/specs.mjs';
import { keyboardLine } from '../../src/lib/useKeyboardAwareInput.js';
import { startsAnnounced, owesCredit, enterGuess } from '../../src/lib/trail.js';
import { DAILY_GAMES, SCORE_GAMES, summariseDistribution } from '../../src/lib/dailyResults.js';
import { MODE_ACCENT, MODE_RGB } from '../../src/lib/accents.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ALL = JSON.parse(execFileSync('node', ['scripts/gen-top10.mjs', '--all', '--stdout'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }));
const ON_DISK = JSON.parse(readFileSync(new URL('../../src/data/top10Lists.json', import.meta.url), 'utf8'));
const POOL_IDS = new Set(JSON.parse(readFileSync(new URL('../../src/data/mysteryPool.json', import.meta.url), 'utf8')).map((p) => p.id));

const LIST = {
  slots: 'abcdefghij'.split('').map((c, i) => ({ key: c, name: c.toUpperCase(), clue: String(2000 + i) })),
  near: [{ key: 'k', name: 'K', note: '11th, last in 1999' }],
};
const day = (...keys) => ({ picks: keys.map((k) => ({ k, n: k.toUpperCase() })) });

describe('gradeTop10', () => {
  it('starts with three lives and nothing found', () => {
    const g = gradeTop10(LIST, day());
    expect(g).toMatchObject({ score: 0, lives: TOP10_LIVES, done: false, perfect: false, out: false });
    expect(g.found).toEqual(new Array(10).fill(false));
  });

  it('fills the slot a right pick belongs to, wherever it sits', () => {
    const g = gradeTop10(LIST, day('j', 'a'));
    expect(g.found[9]).toBe(true);
    expect(g.found[0]).toBe(true);
    expect(g.order).toEqual([9, 0]);
    expect(g.score).toBe(2);
    expect(g.lives).toBe(3);
  });

  it('takes a life for a miss and ends the game on the third', () => {
    expect(gradeTop10(LIST, day('x')).lives).toBe(2);
    const g = gradeTop10(LIST, day('a', 'x', 'y', 'z'));
    expect(g).toMatchObject({ score: 1, lives: 0, out: true, done: true, perfect: false });
  });

  it('a near miss is shown and costs nothing', () => {
    const g = gradeTop10(LIST, day('k', 'x'));
    expect(g.close.map((c) => c.key)).toEqual(['k']);
    expect(g.close[0].near.note).toMatch(/^11th/);
    expect(g.wrong.map((w) => w.key)).toEqual(['x']);
    expect(g.lives).toBe(2);
  });

  it('ten out of ten is perfect, with the lives that are left', () => {
    const g = gradeTop10(LIST, day('x', ...'abcdefghij'.split('')));
    expect(g).toMatchObject({ score: 10, perfect: true, done: true, out: false, lives: 2 });
  });

  it('ignores a repeated pick and anything after the game has ended', () => {
    expect(gradeTop10(LIST, day('a', 'a', 'a')).score).toBe(1);
    expect(gradeTop10(LIST, day('x', 'x', 'x')).lives).toBe(2);
    const g = gradeTop10(LIST, day('x', 'y', 'z', 'a', 'b'));
    expect(g.score).toBe(0);
    expect(g.out).toBe(true);
  });

  it('giving up ends the game without being a perfect or an out', () => {
    const g = gradeTop10(LIST, { ...day('a'), gaveUp: true });
    expect(g).toMatchObject({ done: true, gaveUp: true, perfect: false, out: false, score: 1 });
    // A finished board cannot be given up afterwards.
    expect(gradeTop10(LIST, { ...day(...'abcdefghij'.split('')), gaveUp: true }).gaveUp).toBe(false);
  });

  it('outcomeOf says what a pick would be before it is made', () => {
    expect(outcomeOf(LIST, day('a'), 'a')).toBe('repeat');
    expect(outcomeOf(LIST, day(), 'a')).toBe('hit');
    expect(outcomeOf(LIST, day(), 'k')).toBe('near');
    expect(outcomeOf(LIST, day(), 'x')).toBe('miss');
  });
});

// Alex, in the simulator on launch day: "one important thing is that the
// keyboard does not block the view of the list on ANY phone". The board is
// fitted to the measured room above the keyboard; this is the arithmetic.
describe('the board is fitted to the room above the keyboard', () => {
  const GAP = { l: 8, m: 5, s: 4 };
  it('whatever room there is, five rows and four gaps never come to more than it (down to the smallest it can fit)', () => {
    for (let avail = 166; avail <= 700; avail++) {
      const f = fitTop10Board(avail);
      expect(f.fits, `avail ${avail}`).toBe(true);
      expect(5 * f.row + 4 * GAP[f.size], `avail ${avail}`).toBeLessThanOrEqual(avail);
      expect(f.row).toBeGreaterThanOrEqual(30);
      expect(f.row).toBeLessThanOrEqual(60);
    }
  });
  it('more room never makes the rows smaller', () => {
    let last = 0;
    for (let avail = 100; avail <= 700; avail++) { const r = fitTop10Board(avail).row; expect(r).toBeGreaterThanOrEqual(last); last = r; }
  });
  it('with no keyboard the rows are as roomy as they get, and the type size follows the row', () => {
    expect(fitTop10Board(600)).toMatchObject({ row: 60, size: 'l', tight: false, fits: true });
    expect(fitTop10Board(290).size).toBe('m');
    expect(fitTop10Board(200).size).toBe('s');
  });
  it('a short phone asks the header to shrink first, and once asked it stays asked', () => {
    expect(fitTop10Board(230).tight).toBe(true);     // rows would be under 44pt
    expect(fitTop10Board(300).tight).toBe(false);
    expect(fitTop10Board(300, true).tight).toBe(true); // already tight: no flipping back while typing
  });
  it('says so when even the smallest rows cannot fit, rather than pretending', () => {
    expect(fitTop10Board(150)).toMatchObject({ row: 30, fits: false, tight: true });
  });
  it('the screen measures from the keyboard line the device reports, not from one phone’s numbers', () => {
    const screen = readFileSync(new URL('../../src/screens/Top10.jsx', import.meta.url), 'utf8');
    expect(screen).toMatch(/fitTop10Board\(visibleBottom\(kbInset\) - el\.getBoundingClientRect\(\)\.top - 6, fit\.tight\)/);
    // the three sizes keep one margin above the board, or a size could change its own measurement
    const css = readFileSync(new URL('../../src/screens/top10.css', import.meta.url), 'utf8');
    expect(css).not.toMatch(/\.t10-board\.is-[lms] \{[^}]*margin-top/);
  });
});

describe('the schedule', () => {
  it('the anchor is pinned: every share and every recorded result carries its number', () => {
    expect(TOP10_ANCHOR_DAY).toBe(20738);
    expect(getTop10Number(new Date(2026, 9, 12))).toBe(1);
    expect(getTop10Number(new Date(2026, 9, 13))).toBe(2);
  });

  // Launched Monday 12 October 2026 (Alex's word, 9 Oct). A released native
  // build carries the schedule, so the days already written may never be
  // reordered or replaced: two players on the same day would be arguing about
  // different lists, and yesterday's shared scores would point at another one.
  it('the first thirteen days are frozen: the schedule is append only', () => {
    expect(ON_DISK.log.slice(0, 13)).toEqual([
      'premier-league-goals', 'english-league-titles', 'england-caps', 'world-cup-matches-won',
      'liverpool-top-scorers', 'premier-league-appearances', 'manchester-united-top-scorers',
      'premier-league-points', 'arsenal-top-scorers', 'premier-league-clean-sheets',
      'chelsea-top-scorers', 'english-top-flight-seasons', 'tottenham-top-scorers',
    ]);
    expect(new Date(2026, 9, 12).getDay()).toBe(1);
    expect(isTop10Live(new Date(2026, 9, 11))).toBe(false);
    expect(isTop10Live(new Date(2026, 9, 12))).toBe(true);
    expect(getTop10Id(new Date(2026, 9, 12), ON_DISK.log)).toBe('premier-league-goals');
  });

  // The third batch, 25 to 30 October. The keepers' list has a one-game cut
  // that Jordan Pickford closes on 5 December, so it may never slide later.
  it('days fourteen to nineteen follow, and the keepers run before December', () => {
    expect(ON_DISK.log.slice(13, 19)).toEqual([
      'champions-league-goals', 'premier-league-assists', 'spain-caps',
      'real-madrid-top-scorers', 'premier-league-goalkeeper-appearances', 'la-liga-goals',
    ]);
    expect(getTop10Id(new Date(2026, 9, 25), ON_DISK.log)).toBe('champions-league-goals');
    expect(getTop10Id(new Date(2026, 9, 29), ON_DISK.log)).toBe('premier-league-goalkeeper-appearances');
    expect(ON_DISK.lists['premier-league-goalkeeper-appearances'].near[0].note).toBe('375 games, 1 short');
  });

  // The fourth batch, 31 October to 7 November.
  it('days twenty to twenty-seven follow', () => {
    expect(ON_DISK.log.slice(19, 27)).toEqual([
      'manchester-united-appearances', 'france-top-scorers', 'liverpool-appearances', 'germany-top-scorers',
      'arsenal-appearances', 'italy-caps', 'chelsea-appearances', 'france-caps',
    ]);
    expect(getTop10Id(new Date(2026, 9, 31), ON_DISK.log)).toBe('manchester-united-appearances');
    expect(getTop10Id(new Date(2026, 10, 7), ON_DISK.log)).toBe('france-caps');
  });

  // 25 Nov 2026: January 2027 appended (31 lists, #82 to #112). Before this the
  // schedule ended on 31 December 2026, day 81, and nothing pinned its length;
  // from here the end of the log, the frozen 81 days before it, and the rule
  // that no list is played on or after the day it can change are all pinned.
  // When February is appended, move the last-day lines and keep the rest.
  describe('January 2027 (appended 25 Nov 2026)', () => {
    const ymd = (i) => new Date((TOP10_ANCHOR_DAY + i) * 86400000).toISOString().slice(0, 10);

    // 14 Dec 2026: the last-day lines moved to the February block below.
    it('January ends on 31 January 2027, #112', () => {
      expect(ON_DISK.log).toEqual(TOP10_LOG);
      expect(ymd(111)).toBe('2027-01-31');
      expect(getTop10Number(new Date(2027, 0, 31))).toBe(112);
      expect(getTop10Id(new Date(2027, 0, 31), ON_DISK.log)).toBe('premier-league-belgian-scorers');
    });

    it('the month opens on ten famous names, a day after the year’s list', () => {
      expect(getTop10Id(new Date(2026, 11, 31), ON_DISK.log)).toBe('world-cup-2026-top-scorers');
      expect(getTop10Number(new Date(2027, 0, 1))).toBe(82);
      expect(getTop10Id(new Date(2027, 0, 1), ON_DISK.log)).toBe('ballon-dor-wins');
    });

    // The hash a build made on the 81-day schedule carries (top10Meta.js at
    // 121c0f38). An installed app accepts the longer file only if its first 81
    // days still hash to this, so it must never change.
    it('the 81 days to 31 December 2026 are exactly the days already served', () => {
      expect(logHash(TOP10_LOG.slice(0, 81))).toBe('28efadb9');
      expect(TOP10_LOG[80]).toBe('world-cup-2026-top-scorers');
      expect(ymd(80)).toBe('2026-12-31');
    });

    it('no list is scheduled twice', () => {
      expect(new Set(TOP10_LOG).size).toBe(TOP10_LOG.length);
    });

    it('no list is scheduled on or after the day it can change (its `until`)', () => {
      const until = new Map(TOP10_SPECS.map((s) => [s.id, s.until]));
      TOP10_LOG.forEach((id, i) => {
        expect(until.get(id), `${id} has an until date`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(ymd(i) < until.get(id), `#${i + 1} ${id} plays ${ymd(i)}, can change ${until.get(id)}`).toBe(true);
      });
      // Japan are at the Asian Cup from 7 January 2027 and Nagatomo may play.
      expect(until.get('japan-caps')).toBe('2027-01-07');
      expect(ymd(TOP10_LOG.indexOf('japan-caps')) <= '2027-01-06').toBe(true);
      // The League Cup final is on 21 March 2027.
      expect(until.get('league-cup-finals-played')).toBe('2027-03-21');
    });

    it('every January list was checked on the day it was added, and none is one of the old 81', () => {
      const jan = TOP10_LOG.slice(81, 112);
      expect(jan).toHaveLength(31);
      for (const id of jan) {
        // Checked on the day it was added, or re-checked since (live lists are
        // re-read when their counts move: Alex, 9 Dec 2026). Never earlier.
        expect(ON_DISK.lists[id].checked >= '2026-11-25', id).toBe(true);
        expect(TOP10_LOG.slice(0, 81)).not.toContain(id);
      }
    });

    // The guess box cannot tell two men of one name apart, so the slot says
    // which. Read from the birth years the builder prints (--print).
    it('the two Ronaldos, and the Luis Suárez who won it in 1960', () => {
      const born = new Map(JSON.parse(readFileSync(new URL('../../src/data/mysteryPool.json', import.meta.url), 'utf8')).map((p) => [p.id, p.born]));
      const l = ON_DISK.lists['ballon-dor-wins'];
      expect(l.slots.map((s) => [s.name, born.get(s.key)]).filter(([n]) => /Ronaldo/.test(n))).toEqual([['Cristiano Ronaldo', 1985], ['Ronaldo', 1976]]);
      const suarez = l.near.find((n) => n.name === 'Luis Suárez');
      expect(born.get(suarez.key)).toBe(1935);
    });
  });

  // 14 Dec 2026: February 2027 appended (28 lists, #113 to #140), checked on
  // 13 Dec 2026 (~/ball-iq-audit/2026-12-13/top10-february/). The last-day lines
  // moved here from the January block; the first 112 days are now frozen too.
  // When March is appended, move the last-day lines again and keep the rest.
  describe('February 2027 (appended 14 Dec 2026)', () => {
    const ymd = (i) => new Date((TOP10_ANCHOR_DAY + i) * 86400000).toISOString().slice(0, 10);
    const FEB = [
      'champions-league-2025-26-league-phase', 'wolves-premier-league-goals', 'ac-milan-serie-a-goals',
      'portugal-caps', 'schalke-bundesliga-goals', 'eredivisie-2025-26-table', 'blackburn-premier-league-goals',
      'czech-republic-caps', 'lazio-serie-a-goals', 'la-liga-2025-26-club-goals', 'ballon-dor-2026-ranking',
      'norway-caps', 'psv-eredivisie-goals', 'swansea-premier-league-goals', 'real-betis-la-liga-goals',
      'colombia-caps', 'ac-milan-serie-a-appearances', 'werder-bremen-bundesliga-goals', 'brasileirao-2026-table',
      'southampton-premier-league-goals', 'greece-caps', 'parma-serie-a-goals', 'feyenoord-eredivisie-goals',
      'primeira-liga-2025-26-club-goals', 'norway-top-scorers', 'inter-serie-a-appearances',
      'gladbach-bundesliga-goals', 'norwich-premier-league-goals',
    ];

    it('the log runs to 28 February 2027, and stops there', () => {
      expect(TOP10_LOG).toHaveLength(140);
      expect(ON_DISK.log).toEqual(TOP10_LOG);
      expect(ymd(TOP10_LOG.length - 1)).toBe('2027-02-28');
      expect(getTop10Number(new Date(2027, 1, 1))).toBe(113);
      expect(getTop10Number(new Date(2027, 1, 28))).toBe(140);
      expect(getTop10Id(new Date(2027, 1, 1), ON_DISK.log)).toBe('champions-league-2025-26-league-phase');
      expect(getTop10Id(new Date(2027, 1, 28), ON_DISK.log)).toBe('norwich-premier-league-goals');
      expect(getTop10Id(new Date(2027, 2, 1), ON_DISK.log)).toBe(null);
      expect(isTop10Live(new Date(2027, 1, 28), ON_DISK.log.length)).toBe(true);
      expect(isTop10Live(new Date(2027, 2, 1), ON_DISK.log.length)).toBe(false);
    });

    it('the month is the owner’s order, one list a day', () => {
      expect(TOP10_LOG.slice(112)).toEqual(FEB);
    });

    // The hash a build made on the 112-day schedule carries (top10Meta.js at
    // aa38615b). An installed app accepts the longer file only if its first
    // 112 days still hash to this, so it must never change.
    it('the 112 days to 31 January 2027 are exactly the days already shipped', () => {
      expect(logHash(TOP10_LOG.slice(0, 112))).toBe('32549f13');
      expect(logHash(TOP10_LOG.slice(0, 81))).toBe('28efadb9');
      expect(TOP10_LOG[111]).toBe('premier-league-belgian-scorers');
    });

    it('every February list was checked on 13 Dec 2026, and none is one of the first 112', () => {
      for (const id of FEB) {
        expect(ON_DISK.lists[id].checked, id).toBe('2026-12-13');
        expect(TOP10_LOG.slice(0, 112)).not.toContain(id);
      }
    });

    // The national lists can change only in the next window, from 22 March.
    it('the caps and scorer lists stop before the March window', () => {
      const until = new Map(TOP10_SPECS.map((s) => [s.id, s.until]));
      for (const id of ['portugal-caps', 'czech-republic-caps', 'norway-caps', 'colombia-caps', 'greece-caps', 'norway-top-scorers']) {
        expect(until.get(id), id).toBe('2027-03-22');
      }
    });

    // Names the guess box would otherwise split in two, read from --print:
    // a man the pool spells another way is pinned to the pool's entry; the
    // Kremers twins are two entries; Betis' Edu (born 1979) is his own entry
    // and the pool's Edu (born 1978) is accepted for his slot.
    it('the pinned and doubled names resolve to the right entries', () => {
      const greece = ON_DISK.lists['greece-caps'];
      expect(greece.slots[8].key).toBe('Q109417');
      expect(greece.near.map((n) => n.key)).toContain('Q202404');
      expect(ON_DISK.lists['werder-bremen-bundesliga-goals'].slots[4].key).toBe('Q160363');
      const twins = ON_DISK.lists['schalke-bundesliga-goals'].slots.filter((s) => /Kremers/.test(s.name)).map((s) => s.key);
      expect(twins).toEqual(['x:erwin kremers', 'Q698071']);
      const edu = ON_DISK.lists['real-betis-la-liga-goals'].slots[9];
      expect([edu.key, edu.also]).toEqual(['x:edu:1979', ['Q314750']]);
    });

    // AZ '67 and AZ Alkmaar are one club in the guess box (the checker's fold,
    // 13 Dec 2026): "AZ" leads to one entry, never two.
    it('AZ is one club', () => {
      const az = ON_DISK.pools.club.filter((c) => [c.key, ...(c.aka || []).map(normaliseName)].includes('az'));
      expect(az.map((c) => c.name)).toEqual(['AZ Alkmaar']);
    });
  });

  // ⚠️ A NAME THAT IS IN THE POOL ONCE IS NOT THEREBY THE RIGHT MAN. Liverpool's
  // Tommy Smith (born 1945) is not in the player pool; a New Zealand defender
  // of the same name (born 1990) is, and the list was first built with him in
  // eighth place. The slot now says which Tommy Smith, he is his own entry in
  // the guess box, and the namesake is accepted too, since the box cannot show
  // a player which is which.
  it('Liverpool’s Tommy Smith is the one born in 1945, and his namesake in the pool still counts', () => {
    const l = ON_DISK.lists['liverpool-appearances'], slot = l.slots[7];
    const pool = JSON.parse(readFileSync(new URL('../../src/data/mysteryPool.json', import.meta.url), 'utf8'));
    const namesake = pool.filter((p) => p.name === 'Tommy Smith');
    expect(namesake.map((p) => p.born)).toEqual([1990]);
    expect(slot).toMatchObject({ name: 'Tommy Smith', key: 'x:tommy smith:1945', clue: '638 games' });
    expect(slot.also).toEqual([namesake[0].id]);
    expect(ON_DISK.extras.find((e) => e.key === slot.key)).toEqual({ key: slot.key, name: 'Tommy Smith' });
    const day = { picks: [{ k: namesake[0].id, n: 'Tommy Smith' }], gaveUp: false };
    expect(gradeTop10(l, day).found[7]).toBeTruthy();
    expect(gradeTop10(l, { picks: [{ k: slot.key, n: 'Tommy Smith' }], gaveUp: false }).found[7]).toBeTruthy();
  });

  // Nobody on a scheduled list was a child, or unborn, in the last year the
  // list covers, and nobody on a list of a club's or a country's all-time
  // records was born after 2010. A crude net for the same mistake: it would
  // not have caught Tommy Smith (a 1990 birth is plausible for Liverpool), but
  // it catches a father for a son and a namesake two generations out.
  it('no scheduled list holds a player too young to have done it', () => {
    const born = new Map(JSON.parse(readFileSync(new URL('../../src/data/mysteryPool.json', import.meta.url), 'utf8')).map((p) => [p.id, p.born]));
    for (const id of ON_DISK.log) {
      const l = ON_DISK.lists[id];
      if (l.kind !== 'player') continue;
      const year = +l.asOf.slice(0, 4);
      for (const e of [...l.slots, ...(l.near || [])]) {
        const b = born.get(e.key);
        if (b) expect(year - b, `${id}: ${e.name}, born ${b}`).toBeGreaterThanOrEqual(17);
      }
    }
  });

  it('every scheduled day is a ranked list, never a "last ten different winners" one', () => {
    for (const id of ON_DISK.log) {
      const l = ON_DISK.lists[id];
      expect(l, id).toBeTruthy();
      expect(String(l.source).startsWith('lists:'), `${id} is derived from a winners table`).toBe(false);
      expect(l.note, `${id} says what counts`).toBeTruthy();
    }
  });

  it('Home shows the row only on a day the schedule covers', () => {
    expect(isTop10Live(new Date(2026, 9, 11), 3)).toBe(false);
    expect(isTop10Live(new Date(2026, 9, 12), 3)).toBe(true);
    expect(isTop10Live(new Date(2026, 9, 14), 3)).toBe(true);
    expect(isTop10Live(new Date(2026, 9, 15), 3)).toBe(false);
    // Nothing scheduled, nothing shown: how the game ships before launch.
    expect(isTop10Live(new Date(2026, 9, 12), 0)).toBe(false);
  });

  it('serves nothing before launch or past the end of the log', () => {
    const log = ['one', 'two'];
    expect(getTop10Id(new Date(2026, 9, 11), log)).toBe(null);
    expect(getTop10Id(new Date(2026, 9, 12), log)).toBe('one');
    expect(getTop10Id(new Date(2026, 9, 13), log)).toBe('two');
    expect(getTop10Id(new Date(2026, 9, 14), log)).toBe(null);
  });
});

describe('share text', () => {
  const found = [true, true, false, true, false, false, true, false, false, false];
  const text = buildTop10ShareText({ number: 7, title: 'The last 10 different clubs to win the FA Cup', found, lives: 1, streak: 3 });

  it('shows the shape of the result and the list it was', () => {
    expect(text).toContain('Top 10 #7');
    expect(text).toContain('The last 10 different clubs to win the FA Cup');
    expect(text).toContain('🟩🟩⬛🟩⬛⬛🟩⬛⬛⬛ 4/10');
    expect(text).toContain('3-day Top 10 streak');
    expect(text.trim().endsWith('https://balliq.app/top10')).toBe(true);
  });

  it('names no answer', () => {
    for (const l of Object.values(ALL.lists)) {
      const t = buildTop10ShareText({ number: 1, title: l.title, found: new Array(10).fill(true), lives: 3 });
      // A title may say "Champions League" without naming a winner of it.
      for (const s of l.slots) if (!l.title.includes(s.name)) expect(t).not.toContain(s.name);
    }
  });

  it('formats the as-of date the way the board prints it', () => {
    expect(formatAsOf('2026-07-20')).toBe('20 Jul 2026');
    expect(formatAsOf('nonsense')).toBe('');
  });
});

describe('the guess box for clubs and nations', () => {
  const clubs = ALL.pools.club;
  const nations = ALL.pools.nation;
  const top = (pool, q) => rankListSuggestions(pool, q, { limit: 1 })[0]?.name;

  it('answers to the names people actually type', () => {
    expect(top(clubs, 'psg')).toBe('Paris Saint-Germain');
    expect(top(clubs, 'spurs')).toBe('Tottenham Hotspur');
    expect(top(clubs, 'man utd')).toBe('Manchester United');
    expect(top(clubs, 'inter')).toBe('Inter Milan');
    expect(top(clubs, 'gladbach')).toBe('Borussia Mönchengladbach');
    expect(top(clubs, 'atletico madrid')).toBe('Atlético Madrid');
    expect(top(nations, 'holland')).toBe('Netherlands');
    expect(top(nations, 'west germany')).toBe('Germany');
    expect(top(nations, 'usa')).toBe('United States');
  });

  it('puts the whole name first, then the start of a word', () => {
    expect(rankListSuggestions(clubs, 'man', { limit: 2 }).map((c) => c.name).sort()).toEqual(['Manchester City', 'Manchester United']);
    expect(top(clubs, 'milan')).toBe('AC Milan');
  });

  it('offers the bigger club first when the match is equal', () => {
    // Seen in the simulator on 2026-10-09: "liv" listed Livorno above Liverpool,
    // because equal matches were ordered by name length.
    expect(top(clubs, 'liv')).toBe('Liverpool');
    expect(top(clubs, 'real')).toBe('Real Madrid');
    expect(top(clubs, 'bar')).toBe('Barcelona');
    expect(top(clubs, 'ath')).toBe('Athletic Bilbao');
  });

  it('needs two letters, and never offers what was already picked', () => {
    expect(rankListSuggestions(clubs, 'a')).toEqual([]);
    const picked = new Set([normaliseName('Manchester City')]);
    expect(rankListSuggestions(clubs, 'man', { limit: 1, exclude: picked })[0].name).toBe('Manchester United');
  });
});

describe('the data', () => {
  const lists = Object.values(ALL.lists);

  it('has lists to check', () => {
    expect(lists.length).toBeGreaterThan(10);
  });

  it.each(lists.map((l) => [l.id, l]))('%s: ten slots, one name each, dated and sourced', (_, l) => {
    expect(l.slots).toHaveLength(10);
    expect(new Set(l.slots.map((s) => s.key)).size).toBe(10);
    expect(new Set(l.slots.map((s) => s.name)).size).toBe(10);
    expect(l.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(l.source).toBeTruthy();
    expect(['player', 'club', 'nation']).toContain(l.kind);
    expect(l.title.length).toBeLessThanOrEqual(64);
    for (const s of l.slots) expect(String(s.clue).length).toBeGreaterThan(0);
    // A list derived from a winners table says where the name stands ("11th,
    // last in 2007-08"); a ranked list says the number that kept it out.
    const derived = String(l.source).startsWith('lists:');
    for (const n of l.near || []) {
      expect(l.slots.some((s) => s.key === n.key)).toBe(false);
      expect(n.note).toMatch(derived ? /^1[1-3]th/ : /^\d/);
    }
  });

  // Alex, 9 Oct 2026: "the list is called top 10, so it should, like,
  // mathematically be something that is top 10."
  const num = (t) => Number(/^(\d[\d,.]*)/.exec(String(t))[1].replace(/,/g, ''));
  const ranked = lists.filter((l) => !String(l.source).startsWith('lists:'));
  it('there are ranked lists, and each is ranked by its number with a clean cut at ten', () => {
    expect(ranked.length).toBeGreaterThan(0);
    for (const l of ranked) {
      const nums = l.slots.map((s) => num(s.clue));
      for (let i = 1; i < 10; i++) expect(nums[i], `${l.id} rank ${i + 1}`).toBeLessThanOrEqual(nums[i - 1]);
      expect((l.near || []).length, `${l.id} records who is just outside`).toBeGreaterThan(0);
      for (const n of l.near) expect(num(n.note), `${l.id}: ${n.name} against tenth`).toBeLessThan(nums[9]);
      // What counts and how level entries are ordered is said on the screen.
      expect(l.note, `${l.id} says what counts`).toBeTruthy();
      expect(l.title.length).toBeLessThanOrEqual(34);
    }
  });

  it('the builder refuses a ranked list with a tie at the cut', () => {
    const GEN = readFileSync(new URL('../../scripts/gen-top10.mjs', import.meta.url), 'utf8');
    expect(GEN).toMatch(/else if \(v >= nums\[9\]\) fail\(/);
    expect(GEN).toMatch(/if \(nums\[i\] > nums\[i - 1\]\) fail\(/);
  });

  it('every answer can be picked from the guess box, under exactly one entry', () => {
    const extra = new Set(ALL.extras.map((e) => e.key));
    for (const l of lists) {
      const pool = l.kind === 'player' ? null : new Map(ALL.pools[l.kind].map((e) => [e.key, e]));
      for (const s of [...l.slots, ...(l.near || [])]) {
        if (l.kind === 'player') {
          expect(POOL_IDS.has(s.key) || extra.has(s.key), `${l.id}: ${s.name}`).toBe(true);
        } else {
          expect(pool.get(s.key)?.name, `${l.id}: ${s.name}`).toBe(s.name);
        }
      }
    }
  });

  it('a list can accept a second name for one slot, and only there', () => {
    const euros = ALL.lists['euro-winning-nations'];
    const russia = normaliseName('Russia');
    const g = gradeTop10(euros, { picks: [{ k: russia, n: 'Russia' }, { k: normaliseName('Czech Republic'), n: 'Czech Republic' }] });
    expect(g.score).toBe(2);
    expect(g.lives).toBe(TOP10_LIVES);
    expect(euros.slots[g.order[0]].name).toBe('Soviet Union');
    expect(euros.slots[g.order[1]].name).toBe('Czechoslovakia');
    // The same name is an ordinary wrong answer on a list that does not say so.
    const cups = ALL.lists['champions-league-last-ten'];
    expect(gradeTop10(cups, { picks: [{ k: russia, n: 'Russia' }] }).lives).toBe(TOP10_LIVES - 1);
    for (const l of lists) {
      const pool = l.kind === 'player' ? null : new Set(ALL.pools[l.kind].map((e) => e.key));
      const own = new Set([...l.slots, ...(l.near || [])].map((s) => s.key));
      for (const s of l.slots) for (const k of s.also || []) {
        expect(own.has(k), `${l.id}: ${k} is already on the list`).toBe(false);
        if (pool) expect(pool.has(k), `${l.id}: ${k} cannot be picked`).toBe(true);
      }
    }
  });

  it('club and nation keys are the app\'s own fold of the name', () => {
    for (const kind of ['club', 'nation']) {
      for (const e of ALL.pools[kind]) expect(e.key).toBe(normaliseName(e.name));
    }
  });

  it('no spelling leads to two different entries', () => {
    for (const kind of ['club', 'nation']) {
      const seen = new Map();
      for (const e of ALL.pools[kind]) {
        for (const k of [e.key, ...(e.aka || []).map(normaliseName)]) {
          expect(seen.has(k) && seen.get(k) !== e.name, `"${k}" -> ${seen.get(k)} and ${e.name}`).toBe(false);
          seen.set(k, e.name);
        }
      }
    }
  });

  it('the file on disk holds fact-checked lists only, and every scheduled one', () => {
    for (const l of Object.values(ON_DISK.lists)) expect(l.checked, l.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const id of ON_DISK.log) expect(ON_DISK.lists[id], id).toBeTruthy();
    expect(new Set(ON_DISK.log).size).toBe(ON_DISK.log.length);
  });
});

describe('what only a phone shows (pinned after the simulator pass of 2026-10-09)', () => {
  const SCREEN = readFileSync(new URL('../../src/screens/Top10.jsx', import.meta.url), 'utf8');
  const CSS = readFileSync(new URL('../../src/screens/top10.css', import.meta.url), 'utf8');

  it('a tap on a suggestion does not take focus from the guess box', () => {
    // Without this iOS drops the keyboard after every pick.
    expect(SCREEN).toMatch(/className="t10-opt"[\s\S]{0,700}onPointerDown=\{\(e\) => e\.preventDefault\(\)\}/);
    expect(SCREEN).toMatch(/if \(!willEnd\) \{ try \{ inputRef\.current\?\.focus\(/);
  });

  it('a pick is held for a beat, one at a time, and never outlives the screen', () => {
    // The held moment is the game (Alex, 9 Oct: the relief of seeing a name
    // land). Three things keep it honest: a second pick cannot stack on a held
    // one, a pick still in the air when the screen closes is dropped rather
    // than recorded unseen, and reduced motion skips the wait entirely.
    expect(SCREEN).toMatch(/if \(g\.done \|\| !s \|\| judging\) return;/);
    // 13 Dec 2026 (motion audit item 26): a pick tapped during the beat is no longer refused.
    // It waits in a ref (the latest one) and is played when the held pick settles, against
    // the board with that pick on it; it still never stacks on the held one.
    expect(SCREEN).toMatch(/if \(judging && s && !g\.done\) \{ queued\.current = s; return; \}/);
    expect(SCREEN).toMatch(/if \(judging \|\| !queued\.current\) return;\n    const s = queued\.current;\n    queued\.current = null;\n    pick\(s\);/);
    expect(SCREEN).toMatch(/useEffect\(\(\) => \(\) => clearTimeout\(beat\.current\), \[\]\)/);
    expect(SCREEN).toMatch(/if \(isCalm\(\)\) \{ settle\(\); return; \}/);
    // The pick is written only when it settles, never at the tap.
    const settle = /const settle = \(\) => \{([\s\S]*?)\n    \};/.exec(SCREEN);
    expect(settle, 'settle() exists').toBeTruthy();
    expect(settle[1]).toMatch(/setDay\(/);
    expect(SCREEN.replace(settle[0], '')).not.toMatch(/picks: \[\.\.\.d\.picks/);
  });

  it('a row is a fixed height only while a keyboard is up; otherwise a card grows with its name', () => {
    // Fixed at 60pt always, a two-line name stood outside its card and
    // "Manchester United" broke inside a word at 360pt (review, 12 Oct 2026).
    expect(CSS).toMatch(/\.t10-board\[style\*="--t10-row"\] \.t10-cell \{ min-height: var\(--t10-row\); \}/);
    expect(CSS).toMatch(/\.t10-board\.is-fit \.t10-cell \{ height: var\(--t10-row\); \}/);
    expect(CSS).not.toMatch(/\[style\*="--t10-row"\] \.t10-cell \{[^}]*[^-]height: var/);
    // while fitting, a name is one line: the card cannot grow without pushing rank five under the keyboard
    expect(CSS).toMatch(/\.t10-board\.is-fit \.t10-name, \.t10-board\.is-fit \.t10-clue \{[^}]*white-space: nowrap;[^}]*text-overflow: ellipsis/);
    // and only with a keyboard that has reported a height: a focused box with none keeps full names
    expect(SCREEN).toMatch(/\$\{fitting && kbInset > 0 \? " is-fit" : ""\}/);
  });

  it('a name with one very long word is set smaller, so it is not broken inside the word', () => {
    expect(hasLongWord('Borussia Mönchengladbach')).toBe(true);
    expect(hasLongWord('1. FC Kaiserslautern')).toBe(true);
    expect(hasLongWord('Czechoslovakia')).toBe(true);
    // a hyphen is a place to break, and ordinary names are left alone
    expect(hasLongWord('Pierre-Emerick Aubameyang')).toBe(false);
    expect(hasLongWord('Manchester United')).toBe(false);
    expect(hasLongWord('Wayne Rooney')).toBe(false);
    expect(hasLongWord('')).toBe(false);
    expect(hasLongWord(undefined)).toBe(false);
    expect(SCREEN).toMatch(/hasLongWord\(s\.name\) \? " is-long" : ""/);
    expect(CSS).toMatch(/\.t10-board\.is-l \.t10-name\.is-long \{ font-size: 12\.5px; \}/);
  });

  it('the fit follows the keyboard, the page scroll and a keyboard that leaves with the box still focused', () => {
    // a reported keyboard counts whatever the pointer says
    expect(SCREEN).toMatch(/const fitting = typing && !g\.done && \(touch \|\| kbInset > 0\);/);
    // the page scrolling back after a pick moves the board, and nothing re-renders for it
    expect(SCREEN).toMatch(/window\.addEventListener\("scroll", run, \{ passive: true \}\)/);
    expect(SCREEN).toMatch(/window\.removeEventListener\("scroll", run\)/);
    // the sticky tight header is let go once, on the edge where the keyboard goes away
    expect(SCREEN).toMatch(/if \(kbWas\.current > 0 && kbInset === 0\) setFit\(\(f\) => \(f\.tight \? \{ \.\.\.f, tight: false \} : f\)\);/);
  });
});

describe('The keyboard line is right on both phones (review, 12 Oct 2026)', () => {
  it('iOS: the window is never resized, so the line is the full height less the keyboard', () => {
    expect(keyboardLine(874, 874, 302)).toBe(572);
    expect(keyboardLine(874, 874, 0)).toBe(874);
  });
  it('Android: the window has already lost the keyboard, and it is not taken off twice', () => {
    // 915 tall, a 330 keyboard: the plugin has shrunk the WebView to 585.
    // The old formula, inner - kb, gave 255 here.
    expect(keyboardLine(585, 915, 330)).toBe(585);
    expect(585 - 330).toBe(255);
  });
  it('Android: the same line whichever arrives first, the keyboard height or the smaller window', () => {
    expect(keyboardLine(915, 915, 330)).toBe(585); // height reported, window not yet shrunk
    expect(keyboardLine(585, 915, 330)).toBe(585); // window shrunk
  });
  it('the remembered height is used on Android only: iOS keeps the plain subtraction', () => {
    const hook = readFileSync(new URL('../../src/lib/useKeyboardAwareInput.js', import.meta.url), 'utf8');
    expect(hook).toMatch(/if \(!IS_ANDROID\) return window\.innerHeight - kbInset;/);
  });
});

describe('Opening a finished daily to review it pays nothing again (simulator, 12 Oct 2026)', () => {
  const read = (rel) => readFileSync(new URL(`../../src/${rel}`, import.meta.url), 'utf8');
  it('Transfer Trail: the guard starts from the saved status, which survives a new mount', () => {
    const trail = read('screens/TransferTrail.jsx');
    expect(trail).toMatch(/const announced = useRef\(startsAnnounced\(savedAtMount\.current\)\);/);
    expect(trail).not.toMatch(/const announced = useRef\(false\)/);
    // the rule itself, run and not read
    expect(startsAnnounced({ status: 'won' })).toBe(true);
    expect(startsAnnounced({ status: 'lost' })).toBe(true);
    expect(startsAnnounced({ status: 'playing' })).toBe(false);
    expect(startsAnnounced({})).toBe(false);
    expect(startsAnnounced(null)).toBe(false);
  });
  it('Transfer Trail: a finish on the static page, where nothing listens, is owed and credited once in the app', () => {
    // finished now on the static page: owed
    expect(owesCredit(true, { status: 'playing' }, true)).toBe(true);
    expect(owesCredit(true, {}, true)).toBe(true);
    // the app then opens it: not announced yet, so it announces; and the app never marks a day owed
    expect(startsAnnounced({ status: 'won', owed: 1 })).toBe(false);
    expect(owesCredit(false, { status: 'won', owed: 1 }, true)).toBe(false);
    // finished in the app, then looked at on the static page: not owed again
    expect(owesCredit(true, { status: 'won' }, true)).toBe(false);
    // still owed if the static page is opened again before the app
    expect(owesCredit(true, { status: 'won', owed: 1 }, true)).toBe(true);
    // not finished: nothing is owed
    expect(owesCredit(true, { status: 'playing' }, false)).toBe(false);
  });
  it('a review says so, so the app does not log it as an abandoned game', () => {
    const app = read('App.jsx');
    expect(app).toMatch(/window\.addEventListener\('biq:daily-reviewed', onDone\);/);
    expect(app).toMatch(/window\.removeEventListener\('biq:daily-reviewed', onDone\);/);
    for (const f of ['screens/TransferTrail.jsx', 'screens/Top10.jsx']) expect(read(f), f).toMatch(/new CustomEvent\("biq:daily-reviewed"/);
    // and nothing pays out on it
    expect(app).not.toMatch(/biq:daily-reviewed', onDaily/);
  });
  it('Top 10: the same, and only for the list that was saved', () => {
    const SCREEN = read('screens/Top10.jsx');
    expect(SCREEN).toMatch(/const announced = useRef\(\(\(\) => \{ const saved = loadTop10Day\(ymd\); return !!saved && saved\.id === list\.id && saved\.status === "done"; \}\)\(\)\);/);
    expect(SCREEN).not.toMatch(/const announced = useRef\(false\)/);
  });
  it('the games that announce at the tap, not on opening, stay that way', () => {
    // Mystery Player and Stadiums dispatch inside the action that ends the game.
    expect(read('screens/MysteryPlayer.jsx')).not.toMatch(/announced\.current/);
    expect(read('screens/StadiumGame.jsx')).not.toMatch(/announced\.current/);
  });
});

describe('The four Today cards on the front door are one size (Alex, 12 Oct 2026)', () => {
  const door = readFileSync(new URL('../../src/marketing/FrontDoor.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../../src/design/front.css', import.meta.url), 'utf8');
  it('no card line is long enough to wrap on a phone', () => {
    // EVERY card, the Games grid included: it has no more room than the Today
    // cards. At 320 wide nine of its fifteen lines wrapped, and on a desktop
    // "Name the line-up from a famous match" made its whole row taller (Alex, 1 Dec 2026).
    const lines = [...door.matchAll(/\{ k: '[a-z0-9]+', n: '[^']+',[^}]*?line: '([^']+)'/g)].map((m) => m[1]);
    expect(lines.length).toBeGreaterThanOrEqual(20);
    for (const l of lines) expect(l.length, l).toBeLessThanOrEqual(24);
  });
  it('equal columns and equal rows, not the lead-card grid that was left behind', () => {
    expect(css).toMatch(/\.fd-today\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);grid-auto-rows:1fr;/);
    expect(css).not.toMatch(/\.fd-today\{[^}]*1\.25fr/);
  });
});

describe('The question screen can be read (Alex\'s recording, 12 Oct 2026)', () => {
  it('every category chip is set in a colour with 4.5 to 1 contrast on the card', async () => {
    const { inkOn, contrast, lift } = await import('../../src/lib/clubColour.js');
    // the Champions League blue was 1.8 to 1 as lift() left it
    expect(contrast(lift('#123A8F'), '#13151C')).toBeLessThan(2);
    for (const c of ['#123A8F', '#3D195B', '#8A6D1B', '#EE8707', '#B03A2E', '#1B7F79', '#111111', '#000000', '#58CC02', '#FFFFFF']) {
      expect(contrast(inkOn(c), '#13151C'), c).toBeGreaterThanOrEqual(4.5);
    }
    // a colour that already reads is left alone, and the hue is kept: the blue stays blue
    expect(inkOn('#EE8707')).toBe('#EE8707');
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(inkOn('#123A8F').slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(r); expect(b).toBeGreaterThan(g);
    // not a colour: handed back untouched, never thrown on
    expect(inkOn(undefined)).toBe(undefined); expect(inkOn('red')).toBe('red');
    const card = readFileSync(new URL('../../src/lib/ballIqCard.js', import.meta.url), 'utf8');
    expect(card).toMatch(/return \{ color: inkOn\(c, over\(c, 0\.10\)\),/);
  });
  it('the right-or-wrong banner is for the ear when an answer row already shows it', () => {
    const quiz = readFileSync(new URL('../../src/screens/QuizEngine.jsx', import.meta.url), 'utf8');
    expect(quiz).toMatch(/\$\{!timedOut && !isTyped \? " sr-only" : ""\}/);
    expect(quiz).toMatch(/role="status" className=\{`feedback /);
  });
});

describe('Transfer Trail keeps the keyboard up between guesses (Alex\'s recording, 12 Oct 2026)', () => {
  const read = (rel) => readFileSync(new URL(`../../src/${rel}`, import.meta.url), 'utf8');
  const trail = read('screens/TransferTrail.jsx');
  it('a suggestion and Skip all refuse the focus change, as Top 10 does', () => {
    const keep = /onPointerDown=\{\(e\) => e\.preventDefault\(\)\} onMouseDown=\{\(e\) => e\.preventDefault\(\)\}/g;
    expect((trail.match(keep) || []).length).toBe(3); // the Guess button is gone (13 Oct); Give up joined Skip (4 Dec)
    for (const who of [/submit\(false, p\.name\)\}\s*onPointerDown/, /submit\(true\)\}\s*onPointerDown/]) expect(trail).toMatch(who);
  });
  it('a guess is a player, never loose text: "zzz" costs nothing', () => {
    // nonsense, list loaded, nothing suggested: nothing is sent
    expect(enterGuess({ text: 'zzz', isAnswer: false, top: undefined, poolReady: true })).toBe(null);
    // Enter takes the top suggestion
    expect(enterGuess({ text: 'olm', isAnswer: false, top: 'Dani Olmo', poolReady: true })).toBe('Dani Olmo');
    // the answer is always reachable, listed or not
    expect(enterGuess({ text: 'ter Stegen', isAnswer: true, top: undefined, poolReady: true })).toBe('ter Stegen');
    expect(enterGuess({ text: 'ter Stegen', isAnswer: true, top: 'Someone Else', poolReady: true })).toBe('ter Stegen');
    // the list has not loaded (slow or offline): typed text still plays
    expect(enterGuess({ text: 'Kane', isAnswer: false, top: undefined, poolReady: false })).toBe('Kane');
    // nothing typed: nothing sent
    expect(enterGuess({ text: '  ', isAnswer: false, top: 'X', poolReady: true })).toBe(null);
    expect(trail).not.toMatch(/>Guess<\/button>/);
    expect(read('screens/MysteryPlayer.jsx')).toMatch(/onClick=\{\(\) => submit\(p\)\}\s*\/\/[^\n]*\n[^\n]*\n\s*onPointerDown=\{\(e\) => e\.preventDefault\(\)\}/);
  });
  it('confetti is for a solve made now, not for every review of one', () => {
    expect(trail).toMatch(/won && !finishedBefore\(savedAtMount\.current\.status\) && Confetti/);
  });
  it('the guesses left are drawn and named', () => {
    // Named through i18n since step 3: game.left_one / _other, "{count} guess(es) left".
    // The static page: a named picture. The app's header (30 Nov 2026): the dots, hidden from a
    // screen reader, beside a live line that says the new count after each guess.
    expect(trail).toMatch(/aria-label=\{t\("game\.left", \{ count: left \}\)\}/);
    expect(trail).toMatch(/<span role="status" className="sr-only">\{t\("game\.left", \{ count: left \}\)\}<\/span>/);
    expect(trail).toMatch(/Array\.from\(\{ length: TRAIL_MAX_ATTEMPTS \}/);
  });
});

describe('One footer for a finished daily (13 Oct 2026)', () => {
  const read = (rel) => readFileSync(new URL(`../../src/${rel}`, import.meta.url), 'utf8');
  it('one sentence shape for the report link', async () => {
    const { reportLabel } = await import('../../src/components/ResultFoot.jsx');
    expect(reportLabel('Career')).toBe('Career looks wrong? Tell us');
    expect(reportLabel('List')).toBe('List looks wrong? Tell us');
    expect(reportLabel('Answer')).toBe('Answer looks wrong? Tell us');
  });
  it('Footle, Transfer Trail and Top 10 all use it, and none keeps a footer of its own', () => {
    // Since 25 Nov 2026 Transfer Trail and Top 10 end as Footle does: the way out as the quiet filled
    // pill, then the same report link under it.
    expect(read('screens/TransferTrail.jsx')).toMatch(/<ResultFoot onHome=\{onBack\} pill \/>[\s\S]{0,700}<ReportLink thing="Career" onReport=\{onReport\} info=\{reportInfo\}/);
    expect(read('screens/Top10.jsx')).toMatch(/<ResultFoot onHome=\{onBack\} pill\s+more=\{onMoreLists \? \{ label: t\("top10\.more"\), onClick: onMoreLists \} : null\} \/>[\s\S]{0,900}<ReportLink thing="List" onReport=\{onReport\}/);
    const footle = read('games/FootballWordle.jsx');
    expect(footle).toMatch(/<ReportLink\s+thing="Answer"/);
    // Since 24 Nov 2026 Footle asks for the way out as the quiet filled pill (round two of its finish).
    expect(footle).toMatch(/<ResultFoot onHome=\{onBack\} pill \/>/);
    for (const f of ['screens/TransferTrail.jsx', 'screens/Top10.jsx', 'games/FootballWordle.jsx']) {
      const src = read(f);
      expect(src, f).not.toMatch(/⚑/);
      expect(src, f).not.toMatch(/>Back to Home<\/button>/);
    }
  });
});

describe('The player-facing faults of 13 Oct', () => {
  const read = (rel) => readFileSync(new URL(`../../src/${rel}`, import.meta.url), 'utf8');
  // 13 Oct 2026: the finished board's row was 60, 52 or 46pt by the height of the screen, so Share
  // under it was on screen on a short phone. 25 Nov 2026: a finished Top 10 has no board (the ten are
  // on the result card, with Share on the card), so the row rule went with it.
  it('a finished Top 10 draws no board: the ten are on the result card, and the short-phone row rule is gone', async () => {
    const lib = await import('../../src/lib/top10.js');
    expect(lib.doneRowFor).toBeUndefined();
    expect(lib.T10_SHORT_UNDER).toBeUndefined();
    const screen = read('screens/Top10.jsx');
    expect(screen).toMatch(/\{!g\.done && \(\s*<div ref=\{boardRef\} className=\{`t10-board/);
    expect(screen).not.toMatch(/is-missed|is-short|doneRowFor/);
    expect(read('screens/top10.css')).not.toMatch(/is-missed|is-short/);
  });
  it('a timed question holds a full clock for a moment before it drains, on one deadline', () => {
    const quiz = read('screens/QuizEngine.jsx');
    expect(quiz).toMatch(/export const READ_GRACE_MS = \d+;/);
    // One deadline still, held in clockRef since 3 Dec 2026 so the leave sheet can pause it.
    expect(quiz).toMatch(/clockRef\.current = \{ at: Date\.now\(\) \+ READ_GRACE_MS \+ timerDuration \* 1000, held: null \};/);
    expect(quiz).toMatch(/const timeoutMs = READ_GRACE_MS \+ \(timerDuration \* 1000\) \+ 100;/);
    expect(quiz).toMatch(/Math\.min\(timerDuration, Math\.max\(0, Math\.ceil\(\(c\.at - Date\.now\(\)\) \/ 1000\)\)\)/);
  });
  it('Transfer Trail is a new screen on a new day, and History shows today to a player with no past days', () => {
    // (16 Nov 2026: the key also counts game challenge links opened in a native shell.)
    expect(read('App.jsx')).toContain('<TransferTrail key={`${dateToYMD(day)}:${challengeSeen}`}');
    // 26 Nov 2026: on a phone Today is the first row of the list for EVERY player (Alex approved the
    // drawing), so there is no rule left for when to show it; a player with no past days gets the
    // row and one line under it. (It was: past days, or today alone once something was played.)
    const history = read('screens/DailyScreen.jsx');
    expect(history).not.toMatch(/const historyRows\b/);
    expect(history).toMatch(/\{todayRow && \(\s*<div className="hs-row" role="group" aria-label=\{rowAria\(todayRow\)\}>/);
    expect(history).toMatch(/\{pastDays\.length === 0 \? \(\s*(?:\/\/[^\n]*\n\s*)*<div className="hs-gap hs-first">\{t\("hi\.firstRow"\)\}<\/div>/);
  });
});

describe('A finish screen ends above the home indicator (simulator, 12 Oct 2026)', () => {
  const read = (rel) => readFileSync(new URL(`../../src/${rel}`, import.meta.url), 'utf8');
  it('one clearance, with a floor for Android, where the WebView reports no inset', () => {
    expect(read('app.css')).toMatch(/:root\{--foot-clear:calc\(16px \+ max\(env\(safe-area-inset-bottom,34px\),34px\)\);\}/);
    expect(read('app.css')).toMatch(/\.screen\.foot-clear\{padding-bottom:var\(--foot-clear\);\}/);
  });
  it('the results screen, Transfer Trail, Top 10 and the Draft all use it', () => {
    expect(read('screens/ResultsScreen.jsx')).toMatch(/className="screen foot-clear"/);
    for (const f of ['screens/TransferTrail.jsx', 'screens/Top10.jsx']) {
      // with a fallback: the static /transfer-trail/ page does not load app.css, where the variable lives
      expect(read(f), f).toMatch(/paddingBottom: kbInset \? 20 \+ kbInset : "var\(--foot-clear, 20px\)"/);
    }
    expect(read('screens/draft.css')).toMatch(/\.dr\.is-done \{ padding-bottom: var\(--foot-clear\); \}/);
    expect(read('screens/draft.css')).toMatch(/html\.is-android \.dr-take \{ padding-bottom: var\(--foot-clear\); \}/);
    for (const f of ['screens/ModeResults.jsx', 'screens/LocalPlay.jsx']) expect(read(f), f).toMatch(/className="screen foot-clear"/);
    expect(read('screens/Draft.jsx')).toMatch(/className=\{`screen dr\$\{done \? " is-done" : ""\}`\}/);
  });
  it('a new question starts at the top, so the header is not left half under the status bar', () => {
    const quiz = read('screens/QuizEngine.jsx');
    expect(quiz).toMatch(/window\.scrollTo\(\{ top: 0, left: 0, behavior: 'instant' \}\); \}\s*catch \{[^\n]*\}\s*\}, \[idx\]\);/);
  });
});

// 1 Dec 2026: Mystery Player is in Today again, AFTER Top 10, as the fifth game (Alex, 30 Nov:
// "Yes, Mystery in Today"). Top 10 keeps its place; which games a day has is lib/todayGames.js
// (tests/unit/today-games.test.js), and the website's front door still makes the old swap.
describe('Top 10 is the fourth daily, with Mystery Player after it', () => {
  const read = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');
  const HOME = read('src/screens/HomeScreen.jsx');
  const APP = read('src/App.jsx');
  const HISTORY = read('src/screens/DailyScreen.jsx');
  const DOOR = read('src/marketing/FrontDoor.jsx');

  it('Home takes its rows and its count from the one list, Mystery after Top 10, and has no second row for it', () => {
    expect(HOME).toContain('const games = gamesOn();');
    expect(HOME).toContain('const total = games.length;');
    expect(HOME).toContain('const doneCount = games.filter((k) => finished[k]).length;');
    expect(HOME.indexOf('...(top10Live ? [{')).toBeLessThan(HOME.indexOf('...(mysteryLive ? [{'));
    expect(HOME.match(/Mystery Player"/g).length).toBe(2); // the row's name and its done strip name
    expect(HOME).not.toMatch(/isTop10Live|hasTrailOn|MYSTERY_SCHEDULE|mysteryDaily/);
  });

  it('the widget, the next-up rows and their count follow the one list (tests/unit/five-after-a-finish.test.js)', () => {
    expect(APP).toContain('done: games.filter((k) => finished[k]).length, total: games.length,');
    expect(APP).toContain('day: { keys: games, who: resolveChallengerName },');
    expect(APP).not.toMatch(/isTop10Live|fourthDone|dayKeys/);
  });

  it('History has a column for each, so no result stands under the other game\'s head', () => {
    expect(HISTORY).toContain('const had = gamesOn(noon(ms));');
    expect(HISTORY).toContain('{ key: "top10", theme: MODE_THEME.top10, text:');
    expect(HISTORY).toContain('{ key: "mystery", theme: MODE_THEME.mystery, text:');
    expect(HISTORY).not.toMatch(/glyph=|headKeys|hs-of/);
    // A list opened by name (biq_top10_list_<id>) is not a day and must not become a row.
    expect(HISTORY).toMatch(/k\.startsWith\(XP\) && \/\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$\/\.test\(k\.slice\(XP\.length\)\)/);
  });

  it('the web front door: Top 10 joins on its days, and Mystery Player stays a daily (five, as in the app, 2 Dec 2026)', () => {
    expect(DOOR).toMatch(/\.\.\.\(top10Live\s*\? \[\{ k: 'top10'/);
    expect(DOOR).toMatch(/\{ k: 'mystery', n: 'Mystery Player', line: '[^']+', href: '\/mystery-player\/', daily: true \}/);
    expect(DOOR).not.toMatch(/daily: !top10Live/);
  });
});

describe('the database knows the game', () => {
  const MIG = readFileSync(new URL('../../supabase/migrations/v2_6_daily_results_top10.sql', import.meta.url), 'utf8');

  it('in BOTH places the id is hard-coded: the table check and the function', () => {
    const lists = MIG.match(/\('footle','daily7','trail','mystery','top10'\)/g) || [];
    expect(lists.length).toBe(2);
    for (const g of DAILY_GAMES) expect(MIG).toContain(`'${g}'`);
  });

  it('refuses a score above the total, like the client does', () => {
    expect(MIG).toMatch(/p_game = 'top10' and p_bucket > 10/);
    expect(MIG).toMatch(/p_game = 'daily7' and p_bucket > 7/);
    expect(MIG).toMatch(/security definer/i);
    expect(MIG).toMatch(/revoke all on function public\.record_daily_result/);
  });
});

describe('where the result goes', () => {
  it('is a recorded daily, scored out of ten, higher is better', () => {
    expect(DAILY_GAMES).toContain('top10');
    expect(SCORE_GAMES.top10).toBe(10);
    const dist = { n: 40, won: 40, buckets: { 3: 10, 5: 10, 7: 10, 10: 10 } };
    const s = summariseDistribution(dist, { game: 'top10', mine: 7, won: true });
    expect(s.beatPct).toBe(50);
    expect(s.avg).toBeCloseTo(6.25);
    expect(s.outOf).toBe(10);
    expect(s.solvedPct).toBe(null);
  });

  it('has its own colour, readable on the dark surface', () => {
    expect(MODE_ACCENT.top10).toMatch(/^#[0-9A-F]{6}$/i);
    expect(MODE_RGB.top10).toMatch(/^\d+,\d+,\d+$/);
  });
});
