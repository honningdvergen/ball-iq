// The Draft: the season model, the squads it spins, and a game in progress.
//
// What must never break without someone noticing:
//   - the day's board and the day's luck come from the date alone, so two
//     players on the same day are playing the same game
//   - a change to the data moves only the boards it touches (it is NOT true
//     that two different data files deal the same boards: see draftModel.js)
//   - an eleven better at both ends never finishes below a weaker one that day
//   - the model has no opinions in it: a club's own first eleven, put through
//     it, lands near that club's real season. Recomputed HERE, not read from
//     the number the generator wrote, so a constant changed without
//     regenerating fails
//   - a saved game is restored whole or not at all (the first version crashed
//     on a half-restored one, on every open)
//   - the game is off Home's path and not linked from it
//
// The screen itself has no test (the repo has no DOM environment). That is why
// every rule the screen follows lives in draftModel.js and is tested here.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  POS, FORMATION, SPINS, BENCH, GAMES, HOME, AWAY,
  prepare, value, strength, firstEleven, chances, rng, dayLuck, playSeason, board, tierOf,
  freshGame, restoreGame, squadKeyAt, picksOf, openIn, settleSpin, respin, takePick, standing, ordinal, SAVE_V,
  shortSeason, shortClub, DRAFT_SHORT_CLUBS,
} from '../../src/lib/draftModel.js';
import { CLUB_SHORT_NAMES } from '../../src/lib/clubCard.js';

const RAW = JSON.parse(readFileSync(new URL('../../src/data/draftSquads.json', import.meta.url), 'utf8'));
const D = prepare(RAW);
const find = (club, y) => D.byKey.get(`${y}|${club}`);
const DAY = 20740;
const copy = (x) => JSON.parse(JSON.stringify(x));
// Plays a whole game by always taking the first man who fits.
const playOut = (g) => { let cur = settleSpin({ ...g, started: true }, D); while (cur.picks.length < SPINS) { const sq = D.byKey.get(squadKeyAt(cur, cur.picks.length)); const p = sq.players.find(openIn(picksOf(cur, D)).can); cur = settleSpin(takePick(cur, D, p.id), D); } return cur; };

describe('the squads', () => {
  it('there are enough of them, from 1995-96 on, 38 games each', () => {
    expect(D.squads.length).toBeGreaterThanOrEqual(330);
    expect(D.byKey.size).toBe(D.squads.length);
    for (const s of D.squads) { expect(s.y).toBeGreaterThanOrEqual(1995); expect(s.w + s.d + s.l).toBe(GAMES); }
  });

  it('every squad can fill any place: a man for every line, nobody twice, every share between 0 and 1', () => {
    for (const s of D.squads) {
      for (const pos of POS) expect(s.players.some((p) => p.p === pos), `${s.k} has no ${pos}`).toBe(true);
      expect(new Set(s.players.map((p) => p.id)).size, s.k).toBe(s.players.length);
      for (const p of s.players) { expect(p.on, `${s.k} ${p.n}`).toBeGreaterThan(0); expect(p.on).toBeLessThanOrEqual(1); }
    }
  });

  it('where starts are known they add up to eleven a game, and one keeper a game', () => {
    for (const s of D.squads.filter((x) => x.split)) {
      expect(s.players.reduce((a, p) => a + p.st, 0), s.k).toBe(11 * GAMES);
      expect(s.players.filter((p) => p.p === 'GK').reduce((a, p) => a + p.st, 0), s.k).toBe(GAMES);
    }
  });

  it('where only totals are known they are possible for 38 games, and no man has more than 38', () => {
    const totals = D.squads.filter((x) => !x.split);
    expect(totals.length).toBeGreaterThan(0);
    for (const s of totals) {
      const apps = s.players.reduce((a, p) => a + p.st, 0), gk = s.players.filter((p) => p.p === 'GK').reduce((a, p) => a + p.st, 0);
      expect(apps, s.k).toBeGreaterThanOrEqual(11 * GAMES);
      expect(apps, s.k).toBeLessThanOrEqual(16 * GAMES);
      expect(gk, s.k).toBeGreaterThanOrEqual(GAMES);
      expect(gk, s.k).toBeLessThanOrEqual(GAMES + 6);
      for (const p of s.players) { expect(p.st, `${s.k} ${p.n}`).toBeLessThanOrEqual(GAMES); expect(p.su).toBe(0); }
    }
  });

  it('goals never exceed the club’s goals for, and fall short by a few own goals at most', () => {
    for (const s of D.squads) {
      const g = s.players.reduce((a, p) => a + p.g, 0);
      expect(g, s.k).toBeLessThanOrEqual(s.gf);
      expect(s.gf - g, s.k).toBeLessThanOrEqual(11); // Manchester United 2009-10 were given eleven
    }
  });

  it('the season that broke the first attempt is right: Thierry Henry, Arsenal 2003-04, 37 starts and 30 goals', () => {
    expect(find('Arsenal', 2003).players.find((p) => p.n === 'Thierry Henry')).toMatchObject({ p: 'FW', st: 37, su: 0, g: 30 });
  });

  it('a substitute appearance is three tenths of a game; a totals-only squad shares out ten outfield starts a game', () => {
    const sq = find('Arsenal', 2003), sub = sq.players.find((p) => p.su > 3 && p.st + p.su < 30);
    expect(sub.on).toBeCloseTo((sub.st + 0.3 * sub.su) / GAMES, 10);
    const city = D.squads.find((s) => !s.split), out = city.players.filter((p) => p.p !== 'GK');
    const apps = out.reduce((a, p) => a + p.st, 0), want = 10 * GAMES + 0.3 * (apps - 10 * GAMES);
    // No man is capped at a whole season here, so the shares add back up exactly.
    expect(out.reduce((a, p) => a + p.on * GAMES, 0)).toBeCloseTo(want, 6);
  });
});

describe('the model has no opinions', () => {
  // Expected points with no luck in it: the chances of each of the 38 matches.
  const xPts = (st) => { let x = 0; for (const home of [true, false]) for (let k = 2; k <= 20; k++) { const [ogf, oga] = D.league.place[k - 1]; const c = chances(st.lf * (oga / D.league.avg) * (home ? HOME : AWAY), st.la * (ogf / D.league.avg) * (home ? AWAY : HOME)); x += 3 * c.w + c.d; } return x; };

  it('a club’s own first eleven lands near that club’s real season (recomputed from the model as it stands)', () => {
    let pts = 0, gf = 0, ga = 0;
    for (const sq of D.squads) { const st = strength(firstEleven(sq), D); pts += Math.abs(xPts(st) - sq.pts); gf += Math.abs(st.lf * GAMES - sq.gf); ga += Math.abs(st.la * GAMES - sq.ga); }
    const n = D.squads.length;
    expect(pts / n).toBeLessThan(5);
    expect(gf / n).toBeLessThan(3.2);
    expect(ga / n).toBeLessThan(1.6);
    // and the generator's own figure is the same sum, so the file is not stale against the model
    expect(RAW.check.squads).toBe(n);
    expect(RAW.check.points).toBeCloseTo(pts / n, 1);
  });

  it('the Invincibles’ eleven comes out near the Invincibles’ goals', () => {
    const ars = find('Arsenal', 2003), st = strength(firstEleven(ars), D);
    expect(Math.abs(st.lf * GAMES - ars.gf)).toBeLessThan(8);
    expect(Math.abs(st.la * GAMES - ars.ga)).toBeLessThan(5);
  });

  // The weights, pinned through what they produce. Henry 2003-04: half of his
  // 30 goals are his, plus a forward's share of the other half of Arsenal's 73
  // for the 37 games he played, plus one game of a stand-in.
  it('a pick is worth exactly what the rules say', () => {
    const sq = find('Arsenal', 2003), L = D.league;
    const henry = sq.players.find((p) => p.n === 'Thierry Henry'), on = 37 / 38;
    const standIn = 0.5 * (L.repl[0] * 38 * L.share[3] / 3) + (0.43 / 3) * 0.5 * L.repl[0] * 38;
    const v = value(henry, sq, L);
    expect(v.att).toBeCloseTo(0.5 * 30 + (0.43 / 3) * 0.5 * 73 * on + (1 - on) * standIn, 9);
    expect(v.ga).toBeCloseTo(on * (26 / 38) + (1 - on) * L.repl[1], 9);
    // Goals against, weighted: keeper a fifth, each defender .13, each midfielder .07, the forwards .07 between them.
    const xi = firstEleven(sq), w = { GK: 0.20, DF: 0.13, MF: 0.07, FW: 0.07 / 3 };
    expect(strength(xi, D).raw.la).toBeCloseTo(xi.reduce((a, { p }) => a + w[p.p] * value(p, sq, L).ga, 0), 9);
    expect(strength(xi, D).raw.lf).toBeCloseTo(xi.reduce((a, { p }) => a + value(p, sq, L).att, 0) / 38, 9);
  });

  it('a man who missed half the season, with half the goals, is worth less at both ends', () => {
    const sq = find('Arsenal', 2003), henry = sq.players.find((p) => p.n === 'Thierry Henry');
    const full = value(henry, sq, D.league), half = value({ ...henry, on: 0.5, g: henry.g / 2 }, sq, D.league);
    expect(half.att).toBeLessThan(full.att);
    expect(half.ga).toBeGreaterThan(full.ga);
  });

  it('nothing in it rolls dice or reads the clock', () => {
    const src = readFileSync(new URL('../../src/lib/draftModel.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Math\.random|Date\.now|new Date/);
  });
});

describe('the day’s board', () => {
  it('the same day deals the same board and the same luck; another day does not', () => {
    const a = board(D, DAY), b = board(D, DAY), c = board(D, DAY + 1);
    expect(a.spins.map((s) => s.k)).toEqual(b.spins.map((s) => s.k));
    expect(a.spins.map((s) => s.k)).not.toEqual(c.spins.map((s) => s.k));
    expect(dayLuck(DAY)).toEqual(dayLuck(DAY));
    expect(dayLuck(DAY).rolls).not.toEqual(dayLuck(DAY + 1).rolls);
  });

  it('every board for a year: eleven squads, five top, four middle, two lower, no club more than twice, a bench of eight', () => {
    for (let day = 20738; day < 20738 + 365; day++) {
      const { spins, bench } = board(D, day);
      const all = [...spins, ...bench];
      expect(spins.length).toBe(SPINS);
      expect(bench.length).toBe(BENCH);
      expect(new Set(all.map((s) => s.k)).size).toBe(all.length);
      const tiers = { top: 0, mid: 0, low: 0 }; for (const s of spins) tiers[tierOf(s)]++;
      expect(tiers).toEqual({ top: 5, mid: 4, low: 2 });
      const clubs = {}; for (const s of all) clubs[s.club] = (clubs[s.club] || 0) + 1;
      expect(Math.max(...Object.values(clubs))).toBeLessThanOrEqual(2);
    }
  });

  // The reason the board is dealt by a number per squad and not by position.
  it('taking a squad out of the data changes only the days that squad was on', () => {
    for (const drop of [5, 120, 301]) {
      const gone = `${RAW.squads[drop][0]}|${RAW.clubs[RAW.squads[drop][1]]}`;
      const Dless = prepare({ ...RAW, squads: RAW.squads.filter((_, i) => i !== drop) });
      let touched = 0;
      for (let day = 20738; day < 20738 + 365; day++) {
        const a = board(D, day), b = board(Dless, day);
        const keys = (x) => [...x.spins, ...x.bench].map((s) => s.k);
        if (keys(a).includes(gone)) { touched++; continue; }
        expect(keys(b), `day ${day} without ${gone}`).toEqual(keys(a));
      }
      expect(touched).toBeLessThan(80); // it was only ever on a fraction of the year's boards
    }
  });

  it('the first spin is always a side that finished in the top four', () => {
    for (let day = 20738; day < 20738 + 365; day++) expect(tierOf(board(D, day).spins[0]), `day ${day}`).toBe('top');
  });

  it('the spin order does not depend on how the data file is ordered', () => {
    const Drev = prepare({ ...RAW, squads: [...RAW.squads].reverse() });
    for (const day of [20738, 20800, 21000]) {
      expect(board(Drev, day).spins.map((s) => s.k)).toEqual(board(D, day).spins.map((s) => s.k));
      expect(board(Drev, day).bench.map((s) => s.k)).toEqual(board(D, day).bench.map((s) => s.k));
    }
  });

  it('a tier too small to deal from says so rather than dealing a broken board', () => {
    const tiny = prepare({ ...RAW, squads: RAW.squads.filter((s) => s[2] > 4) });
    expect(() => board(tiny, DAY)).toThrow(/no top squads/);
  });
});

describe('a game in progress', () => {
  it('a fresh game holds the day’s board by name and nothing else', () => {
    const g = freshGame(D, DAY);
    expect(g).toMatchObject({ v: SAVE_V, started: false, hard: false, picks: [], swaps: {}, used: 0, respun: false, seen: false });
    expect(g.deal.spins).toEqual(board(D, DAY).spins.map((s) => s.k));
    expect(restoreGame(copy(g), D)).toEqual(g);
  });

  it('taking a man fills a place, and he cannot be taken again or put in a full line', () => {
    let g = { ...freshGame(D, DAY), started: true };
    const sq = D.byKey.get(squadKeyAt(g, 0)), keeper = sq.players.find((p) => p.p === 'GK');
    g = takePick(g, D, keeper.id);
    expect(g.picks).toEqual([[sq.k, keeper.id]]);
    expect(openIn(picksOf(g, D)).left).toEqual({ GK: 0, DF: 4, MF: 3, FW: 3 });
    const next = D.byKey.get(squadKeyAt(g, 1)), nextKeeper = next.players.find((p) => p.p === 'GK');
    expect(takePick(g, D, nextKeeper.id)).toBe(g);   // no keeper's place left
    expect(takePick(g, D, -1)).toBe(g);              // nobody of that id here
  });

  it('a whole game can always be played out, for a year of boards', () => {
    for (let day = 20738; day < 20738 + 365; day += 3) {
      const g = playOut(freshGame(D, day));
      expect(g.picks.length).toBe(SPINS);
      const have = picksOf(g, D);
      expect(new Set(have.map((x) => x.p.id)).size).toBe(SPINS);
      for (const pos of POS) expect(have.filter((x) => x.p.p === pos).length).toBe(FORMATION[pos]);
    }
  });

  it('the one re-spin swaps the squad once, and only once', () => {
    const g = { ...freshGame(D, DAY), started: true };
    const r = respin(g);
    expect(squadKeyAt(r, 0)).toBe(g.deal.bench[0]);
    expect(r).toMatchObject({ respun: true, used: 1 });
    expect(respin(r)).toBe(r);
  });

  it('a spin nobody fits is swapped for free and leaves the re-spin unspent', () => {
    // Built by hand, since it almost never happens: ten places filled, one
    // forward's place open, and the last squad's only forward already in the
    // eleven from another season.
    const U = find('Arsenal', 2003), henry = U.players.find((p) => p.n === 'Thierry Henry');
    const T = D.squads.find((x) => x.k !== U.k && x.players.some((p) => p.id === henry.id));
    expect(T, 'another season with Henry in it').toBeTruthy();
    // the same data, with that other season left with one forward: Henry
    const Ds = prepare({ ...RAW, squads: RAW.squads.map((sq) => (`${sq[0]}|${RAW.clubs[sq[1]]}` === T.k ? [...sq.slice(0, 10), sq[10].filter((row) => row[2] !== 3 || row[0] === henry.id)] : sq)) });
    const others = Ds.squads.filter((x) => x.club !== 'Arsenal').slice(0, 17);
    const want = ['GK', 'DF', 'DF', 'DF', 'DF', 'MF', 'MF', 'MF', 'FW'];
    const picks = [[U.k, henry.id]], have = new Set([henry.id]);
    want.forEach((pos, i) => { const p = others[i].players.find((x) => x.p === pos && !have.has(x.id)); have.add(p.id); picks.push([others[i].k, p.id]); });
    const g = { v: SAVE_V, started: true, hard: false, picks, swaps: {}, used: 0, respun: false, seen: false,
      deal: { spins: [U.k, ...others.slice(0, 9).map((x) => x.k), T.k], bench: others.slice(9, 17).map((x) => x.k) } };
    expect(restoreGame(copy(g), Ds)).toEqual(g);                       // a legal game
    expect(openIn(picksOf(g, Ds)).left).toEqual({ GK: 0, DF: 0, MF: 0, FW: 1 });
    expect(Ds.byKey.get(T.k).players.some(openIn(picksOf(g, Ds)).can)).toBe(false); // nobody fits
    const settled = settleSpin(g, Ds);
    expect(settled.used).toBe(1);
    expect(settled.respun).toBe(false);
    expect(squadKeyAt(settled, 10)).toBe(g.deal.bench[0]);
    expect(Ds.byKey.get(squadKeyAt(settled, 10)).players.some(openIn(picksOf(settled, Ds)).can)).toBe(true);
    expect(respin(settled)).toMatchObject({ respun: true, used: 2 });  // the player's own re-spin is still there
    expect(restoreGame(copy(settled), Ds)).toEqual(settled);
  });

  it('a spent bench stops the swapping instead of looping', () => {
    const g = { ...freshGame(D, DAY), started: true, used: BENCH };
    expect(settleSpin(g, D)).toBe(g);
    expect(respin(g)).toBe(g);
  });

  describe('what is saved is restored whole or not at all', () => {
    const played = playOut(freshGame(D, DAY));
    const half = { ...played, picks: played.picks.slice(0, 5) };
    it('a game half played and a game finished both come back as they were', () => {
      expect(restoreGame(copy(half), D)).toEqual(half);
      expect(restoreGame(copy({ ...played, seen: true }), D)).toEqual({ ...played, seen: true });
    });
    it('anything that is not a game is refused', () => {
      for (const bad of [null, undefined, 7, 'x', [], {}, { deal: {} }, { v: SAVE_V }, { ...half, v: 0 }, { ...half, deal: null },
        { ...half, deal: { spins: half.deal.spins.slice(0, 4), bench: half.deal.bench } },
        { ...half, deal: { spins: half.deal.spins, bench: half.deal.bench.slice(0, 4) } },
        { ...half, picks: undefined }, { ...half, picks: [null] }, { ...half, swaps: undefined }, { ...half, swaps: [] },
        { ...half, used: -1 }, { ...half, used: 99 }, { ...half, used: 'two' }, { ...half, swaps: { 3: 5 } }, { ...half, swaps: { 40: 1 }, used: 1 }]) {
        expect(restoreGame(bad === undefined ? bad : copy(bad ?? null), D), JSON.stringify(bad)?.slice(0, 60)).toBe(null);
      }
    });
    it('a pick whose squad or player the data no longer has is refused, not half-restored', () => {
      const gone = copy(half); gone.picks[2][1] = -5;
      expect(restoreGame(gone, D)).toBe(null);
      const moved = copy(half); moved.picks[1][0] = moved.deal.spins[7];
      expect(restoreGame(moved, D)).toBe(null);
      const unknown = copy(half); unknown.deal.spins[9] = '1901|Nobody';
      expect(restoreGame(unknown, D)).toBe(null);
      const twice = copy(half); twice.picks[4] = [twice.picks[4][0], twice.picks[0][1]];
      expect(restoreGame(twice, D)).toBe(null);
    });
    it('"seen" only survives on a finished game, so a result is never shown for ten men', () => {
      expect(restoreGame(copy({ ...half, seen: true }), D).seen).toBe(false);
    });
  });
});

describe('the season', () => {
  it('chances add up to one', () => {
    const c = chances(1.9, 0.7);
    expect(c.w + c.d + c.l).toBeCloseTo(1, 9);
    expect(c.w).toBeGreaterThan(c.l);
  });

  it('the day’s luck: 38 rolls, 38 score rolls, and a fixture list that goes home, away, home, away', () => {
    const luck = dayLuck(DAY);
    expect(luck.rolls.length).toBe(GAMES);
    expect(luck.scores.length).toBe(GAMES);
    expect([...luck.order].sort((a, b) => a - b)).toEqual(Array.from({ length: GAMES }, (_, i) => i));
    luck.order.forEach((n, i) => expect(n < 19, `match ${i + 1}`).toBe(i % 2 === 0));
  });

  it('38 matches against places 2 to 20, each at home and away, three points a win', () => {
    const se = playSeason({ lf: 1.5, la: 1.2 }, D.league, dayLuck(DAY));
    expect(se.matches.length).toBe(GAMES);
    expect(se.w + se.d + se.l).toBe(GAMES);
    expect(se.pts).toBe(3 * se.w + se.d);
    for (const home of [true, false]) expect(se.matches.filter((m) => m.home === home).map((m) => m.place).sort((a, b) => a - b)).toEqual(Array.from({ length: 19 }, (_, i) => i + 2));
  });

  it('the goals shown are the goals of those 38 matches, and every score matches its result', () => {
    for (let day = 20738; day < 20738 + 40; day++) {
      for (const st of [{ lf: 0.9, la: 1.9 }, { lf: 1.4, la: 1.3 }, { lf: 2.6, la: 0.7 }]) {
        const se = playSeason(st, D.league, dayLuck(day));
        expect(se.gf).toBe(se.matches.reduce((a, m) => a + m.f, 0));
        expect(se.ga).toBe(se.matches.reduce((a, m) => a + m.a, 0));
        for (const m of se.matches) expect(m.r, `${m.f}-${m.a}`).toBe(m.f > m.a ? 'w' : m.f === m.a ? 'd' : 'l');
      }
    }
  });

  it('the fixture list is the day’s, not the team’s: two different elevens play the same opponents in the same order', () => {
    const a = playSeason({ lf: 0.9, la: 1.9 }, D.league, dayLuck(DAY)), b = playSeason({ lf: 2.8, la: 0.6 }, D.league, dayLuck(DAY));
    expect(a.matches.map((m) => [m.place, m.home])).toEqual(b.matches.map((m) => [m.place, m.home]));
  });

  // The promise the comparison between players rests on. It is a promise about
  // elevens better AT BOTH ENDS; see the note at the top of draftModel.js.
  it('on the same day an eleven better at both ends never loses a match the weaker one did not, and never has fewer points', () => {
    for (let day = 20738; day < 20738 + 60; day++) {
      const luck = dayLuck(day);
      let last = null;
      for (const [lf, la] of [[0.8, 2.0], [1.0, 1.7], [1.2, 1.4], [1.5, 1.2], [1.9, 1.0], [2.4, 0.8], [3.0, 0.6], [4.0, 0.4]]) {
        const se = playSeason({ lf, la }, D.league, luck);
        if (last) {
          expect(se.pts).toBeGreaterThanOrEqual(last.pts);
          const rank = { l: 0, d: 1, w: 2 };
          se.matches.forEach((m, i) => expect(rank[m.r]).toBeGreaterThanOrEqual(rank[last.matches[i].r]));
        }
        last = se;
      }
    }
  });

  it('an average side draws about as often as the real league does', () => {
    let d = 0;
    for (let day = 20738; day < 20738 + 200; day++) d += playSeason({ lf: D.league.avg, la: D.league.avg }, D.league, dayLuck(day)).d;
    expect(d / 200).toBeGreaterThan(8);
    expect(d / 200).toBeLessThan(11);
  });

  it('points are held against every real table since 1995-96; level with the champions wins it', () => {
    const seasons = Object.keys(D.table).length;
    expect(seasons).toBeGreaterThanOrEqual(31);
    for (const y of Object.keys(D.table)) { expect(D.table[y].length, y).toBe(20); expect([...D.table[y]].sort((a, b) => b - a), y).toEqual(D.table[y]); }
    expect(standing(101, D.table)).toMatchObject({ titles: seasons, place: 1 });
    expect(standing(10, D.table)).toMatchObject({ titles: 0, down: seasons, place: 20 });
    // Leicester's 81 in 2015-16 won it that year and would not have in most.
    const s81 = standing(81, D.table);
    expect(D.table[2015][0]).toBe(81);
    expect(s81.titles).toBeGreaterThan(0);
    expect(s81.titles).toBeLessThan(seasons / 2);
    expect(standing(80, D.table).titles).toBeLessThan(s81.titles);
  });

  it('the seeded generator is the same everywhere', () => {
    const r = rng(12345);
    expect([r(), r(), r()].map((x) => +x.toFixed(6))).toEqual([0.979728, 0.306752, 0.484205]);
  });

  it('ordinals read as English', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 20].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '20th']);
  });
});

describe('where it lives', () => {
  const app = readFileSync(new URL('../../src/App.jsx', import.meta.url), 'utf8');
  const screen = readFileSync(new URL('../../src/screens/Draft.jsx', import.meta.url), 'utf8');
  it('the screen is loaded on demand, opens by address, and has a title', () => {
    expect(app).toMatch(/const Draft = React\.lazy\(\(\) => import\('\.\/screens\/Draft\.jsx'\)\)/);
    expect(app).toMatch(/gameSlug === "draft"/);
    // The title is a key since i18n step 7: tt.draft, "Draft".
    expect(app).toMatch(/draft: "tt\.draft"/);
    expect(readFileSync(new URL('../../src/i18n/en.js', import.meta.url), 'utf8')).toContain("'tt.draft': 'Draft',");
  });
  // The rule moved to src/lib/draftNames.js (shortName) on 3 Dec 2026, with a table of team-sheet exceptions.
  it('the pitch shows a surname, and for a Korean name that is the first word', async () => {
    const { shortName } = await import('../../src/lib/draftNames.js');
    expect(screen).not.toMatch(/const surname = /);
    expect(['Thierry Henry', 'Son Heung-min', 'Park Ji-sung', 'Ki Sung-yueng', 'Trent Alexander-Arnold', 'Ruud van Nistelrooy', 'Pelé', 'Emile Smith-Rowe'].map((n) => shortName(0, n)))
      .toEqual(['Henry', 'Son', 'Park', 'Ki', 'Alexander-Arnold', 'van Nistelrooy', 'Pelé', 'Smith-Rowe']);
  });
  it('a finished game is not logged as one that was walked away from', () => {
    expect(screen).toMatch(/CustomEvent\("biq:draft-completed"/);
    expect(app).toMatch(/addEventListener\('biq:draft-completed', onDone\)/);
  });
  it('Home lists it under More modes, and nowhere in Today: it is not a daily and must not look like one', () => {
    const home = readFileSync(new URL('../../src/screens/HomeScreen.jsx', import.meta.url), 'utf8');
    // The heading is an i18n key since step 2 (en: "More modes").
    const door = home.indexOf('setScreen("draft")'), more = home.indexOf('{t("home.moreModes")}</div>');
    expect(more).toBeGreaterThan(0);
    expect(door).toBeGreaterThan(more);                       // after the More modes heading
    expect((home.match(/setScreen\("draft"\)/g) || []).length).toBe(1);
    expect(home).not.toMatch(/key: "draft"/);                // not one of the Today rows
    expect(home).not.toMatch(/draftSquads|draftModel/);       // and Home loads none of it
    expect(screen).not.toMatch(/CustomEvent\("biq:daily-completed"/);
    expect(screen).toMatch(/import\("\.\.\/data\/draftSquads\.json"\)/);
  });
  it('the squads file is on the budget gate’s ban list, so Home can never import it', () => {
    expect(readFileSync(new URL('../../scripts/audit-home-budget.mjs', import.meta.url), 'utf8')).toMatch(/const HEAVY = [^\n]*draftSquads/);
  });
  // The crash found in review: with Reduce Motion on, every match counted as
  // shown before a pick was made, and the screen read a result that was null.
  it('the season only counts as played once there is a season', () => {
    expect(screen).toMatch(/const played = done && shown >= GAMES;/);
    expect(screen).toMatch(/if \(!played \|\| !result \|\| g\.seen\) return;/);
  });
});

// The list of eleven on the finish (approved 30 Nov 2026, built 2 Dec). That
// every line FITS is held in WebKit (the build's report), not here: the repo
// has no layout engine. What is held here is everything that can go wrong
// without one.
describe('the finished eleven', () => {
  const screen = readFileSync(new URL('../../src/screens/Draft.jsx', import.meta.url), 'utf8');
  const clubs = RAW.clubs;
  it('the season is the chips\' two digits: "2018–19" is "18–19", for every season in the data', () => {
    expect(shortSeason('2018–19')).toBe('18–19');
    expect(shortSeason('1999–00')).toBe('99–00');
    for (const sq of D.squads) expect(shortSeason(sq.season)).toMatch(/^\d\d–\d\d$/);
    // The pitch prints the same two digits.
    expect(screen).toContain('<i>{x.sq.season.slice(2)}</i>');
  });
  it('every short name is for a club in the data, none is empty, and no two clubs print the same name', () => {
    for (const [club, short] of Object.entries(DRAFT_SHORT_CLUBS)) {
      expect(clubs, club).toContain(club);
      expect(short.trim().length, club).toBeGreaterThan(1);
      expect(short.length, club).toBeLessThan(club.length);
    }
    const printed = clubs.map(shortClub);
    expect(new Set(printed.map((s) => s.toLowerCase())).size).toBe(clubs.length);
    // Nor one that is a word of another club's whole name (the Manchesters, the Uniteds).
    for (const club of clubs) {
      const s = shortClub(club);
      if (s === club) continue;
      for (const other of clubs) if (other !== club) expect(other.split(' ').join(' ') === s || other.startsWith(s + ' '), `${s} (${club}) ~ ${other}`).toBe(false);
    }
  });
  it('where the club quiz\'s checked list has a club, the Draft prints the same short name', () => {
    for (const [club, short] of Object.entries(DRAFT_SHORT_CLUBS)) if (CLUB_SHORT_NAMES[club]) expect(short, club).toBe(CLUB_SHORT_NAMES[club]);
  });
  it('the clubs the approved drawing prints whole stay whole, and its five short names are the ones printed', () => {
    for (const club of ['Crystal Palace', 'Aston Villa', 'Chelsea', 'Watford', 'Liverpool', 'Arsenal']) expect(shortClub(club)).toBe(club);
    expect(['Wolverhampton Wanderers', 'Stoke City', 'Tottenham Hotspur', 'Birmingham City', 'Manchester City'].map(shortClub))
      .toEqual(['Wolves', 'Stoke', 'Tottenham', 'Birmingham', 'Man City']);
  });
  it('"34 played" is the number the list always showed, starts and games off the bench, and the note\'s starts are never more', () => {
    const src = screen.slice(screen.indexOf('const games = '), screen.indexOf('\n', screen.indexOf('const games = ')));
    const games = new Function(`${src}; return games;`)();
    for (const sq of D.squads) for (const p of sq.players) {
      const n = +games(p, sq);
      expect(n).toBe(p.st + (sq.split ? p.su : 0));
      expect(n).toBeGreaterThanOrEqual(p.st);
      expect(n).toBeLessThanOrEqual(GAMES);
    }
  });
  it('the screen: Share once, after the verdict and before the list; "played" where it said "of 38"; the screen reader hears the whole line', () => {
    const fin = screen.slice(screen.indexOf('<p className="dr-why">'));
    const share = fin.indexOf('onClick={share}'), list = fin.indexOf('<h3 className="dr-xi-h">');
    expect(share).toBeGreaterThan(0);
    expect(list).toBeGreaterThan(share);
    expect((screen.match(/onClick=\{share\}/g) || []).length).toBe(1);
    expect(screen).toContain('t("dr.playedSmall", { count: +games(p, sq) })');
    expect(screen).not.toContain('dr.ofSmall');
    expect(screen).toContain('<i aria-hidden="true">{t("dr.xiFinished", { season: shortSeason(sq.season)');
    expect(screen).toContain('<span className="sr-only">{t("dr.xiFinished", { season: sq.season, club: sq.club, pos: ord(sq.pos) })}</span>');
  });
});

// The live "on course for" line (14 Oct 2026): an eleven of stand-ins sits low,
// a real champion's first eleven lands near its real total, and adding a
// regular to an empty eleven can only raise it.
describe('expectedPoints', () => {
  it('is low for stand-ins, near the real total for a champion, and grows with a pick', async () => {
    const { readFileSync } = await import('node:fs');
    const m = await import('../../src/lib/draftModel.js');
    const D = m.prepare(JSON.parse(readFileSync(new URL('../../src/data/draftSquads.json', import.meta.url), 'utf8')));
    const empty = m.expectedPoints([], D);
    expect(empty).toBeGreaterThan(15); expect(empty).toBeLessThan(50);
    const all = Array.isArray(D.squads) ? D.squads : Object.values(D.squads || {});
    const champ = all.find((s) => s.pos === 1);
    const xi = m.firstEleven(champ);
    expect(Math.abs(m.expectedPoints(xi, D) - champ.pts)).toBeLessThan(15);
    expect(m.expectedPoints(xi.slice(0, 1), D)).toBeGreaterThanOrEqual(empty);
  });
});

// The numbered day (16 Oct 2026): Draft No. N, a par played from the board, a
// spoiler-free share, and a start and a finish in the funnel. Still not one of
// the four dailies: no daily-completed event (pinned above).
describe('Draft No. N, par and the share', () => {
  it('No. 1 is 16 Oct 2026, counted from the local date like Footle and the Top 10', async () => {
    const m = await import('../../src/lib/draftModel.js');
    const { dayIndexForDate } = await import('../../src/lib/date.js');
    expect(m.draftNumber(dayIndexForDate(new Date(2026, 9, 16)))).toBe(1);
    expect(m.draftNumber(dayIndexForDate(new Date(2026, 9, 17)))).toBe(2);
    expect(m.draftNumber(dayIndexForDate(new Date(2026, 9, 15)))).toBe(0);
  });
  it('par is played from the day’s board with the day’s luck: the same every time, and every board has one', async () => {
    const m = await import('../../src/lib/draftModel.js');
    const pars = [];
    for (let day = m.DRAFT_ANCHOR_DAY; day < m.DRAFT_ANCHOR_DAY + 365; day += 5) {
      const p = m.parPoints(D, day);
      expect(Number.isInteger(p)).toBe(true);
      expect(m.parPoints(D, day)).toBe(p);
      pars.push(p);
    }
    const mean = pars.reduce((a, b) => a + b, 0) / pars.length;
    expect(mean).toBeGreaterThan(62); expect(mean).toBeLessThan(86);   // "knows the regulars", not perfect play
    expect(new Set(pars).size).toBeGreaterThan(10);                     // it moves with the board and the luck
  });
  it('the par pick is the man who played most, then scored most', async () => {
    const { parPick } = await import('../../src/lib/draftModel.js');
    expect(parPick([{ id: 1, on: 0.5, g: 9 }, { id: 2, on: 0.9, g: 0 }, { id: 3, on: 0.9, g: 4 }]).id).toBe(3);
  });
  it('the share names the number, the points, the record and par, and no club, season or man', async () => {
    const m = await import('../../src/lib/draftModel.js');
    const day = m.DRAFT_ANCHOR_DAY;
    const g = playOut(freshGame(D, day));
    const se = playSeason(strength(picksOf(g, D), D), D.league, dayLuck(day));
    const text = m.buildDraftShareText({ number: 1, se, par: 74 });
    const lines = text.split('\n');
    expect(lines[0]).toBe('⚽ Ball IQ · Draft #1');
    expect(lines[1]).toBe(`${se.pts} points · ${se.w}-${se.d}-${se.l} · par 74`);
    // Ten squares to a row so a phone chat never wraps one mid-row: 10, 10, 10, 8.
    expect(lines.slice(2, 6).map((l) => [...l].length)).toEqual([10, 10, 10, GAMES - 30]);
    expect(lines[6]).toBe('');
    expect(lines[lines.length - 1]).toBe('https://balliq.app/play?game=draft');
    for (const { p, sq } of picksOf(g, D)) { expect(text).not.toContain(p.n); expect(text).not.toContain(sq.club); }
    expect(m.buildDraftShareText({ number: 0, se }).split('\n')[0]).toBe('⚽ Ball IQ · Draft');
  });
  it('the screen shows the number and par, and its start and finish reach the funnel', () => {
    const app = readFileSync(new URL('../../src/App.jsx', import.meta.url), 'utf8');
    const screen = readFileSync(new URL('../../src/screens/Draft.jsx', import.meta.url), 'utf8');
    // Since 30 Nov 2026 in the shared game header, where the spin is the part that always shows.
    expect(screen).toContain('<GameHeader title="Draft" onBack={onBack}');
    expect(screen).toContain('<GameLine no={no} text={sub} keepText={!intro} />');
    expect(screen.match(/<Head /g)).toHaveLength(2);
    expect(screen).toContain('sub={t(isPractice ? "dr.practice" : "dr.introSub")} intro onBack={onBack}');
    // Re-spin is its icon: its name is the words it used to print, and once used it is disabled.
    expect(screen).toMatch(/disabled=\{g\.respun\}\s+aria-label=\{t\(g\.respun \? "dr\.respun" : "dr\.respin"\)\}/);
    expect(screen).toMatch(/const number = isPractice \? 0 : draftNumber\(day\);/);
    // The words are a key since i18n step 7 (en: "Par today: {par} points").
    expect(screen).toMatch(/"dr\.parToday"/);
    expect(readFileSync(new URL('../../src/i18n/en.js', import.meta.url), 'utf8')).toMatch(/'dr\.parToday': 'Par today: \{par\} points'/);
    expect(screen).toMatch(/CustomEvent\("biq:draft-started"/);
    expect(app).toMatch(/addEventListener\('biq:draft-started', onDraftStart\)/);
    expect(app).toMatch(/addEventListener\('biq:draft-completed', onDraftFinish\)/);
    expect(app).toMatch(/loopEvent\('draft-start'/);
    expect(app).toMatch(/loopEvent\('draft-finish'/);
  });
});

describe('where a man stands on the pitch', async () => {
  const { lineUp, prepare: prep } = await import('../../src/lib/draftModel.js');
  const LANES = JSON.parse(readFileSync(new URL('../../src/data/draftLanes.json', import.meta.url), 'utf8'));
  const Dl = prep(RAW, LANES);
  const man = (name) => Dl.squads.flatMap((s) => s.players).find((p) => p.n === name);
  const names = (at) => at.map((m) => m?.n ?? null);
  it('reads each man’s side: Salah right wing, Rio Ferdinand centre-back, Robertson left-back', () => {
    expect(man('Mohamed Salah').lane).toBe('R');
    expect(man('Rio Ferdinand').lane).toBe('C');
    expect(man('Andy Robertson').lane).toBe('L');
  });
  // Alex, 22 Oct 2026: his first pick, Salah, stood on the left wing, and Rio
  // Ferdinand at left-back, because a line used to fill from the left.
  it('a first pick goes to his own side, not the left-most place', () => {
    expect(names(lineUp('FW', [man('Mohamed Salah')]))).toEqual([null, null, 'Mohamed Salah']);
    expect(names(lineUp('DF', [man('Rio Ferdinand')]))).toEqual([null, 'Rio Ferdinand', null, null]);
    expect(names(lineUp('DF', [man('Andy Robertson')]))).toEqual(['Andy Robertson', null, null, null]);
  });
  it('two for one side: the second takes the nearest free place, and nobody is dropped', () => {
    const at = lineUp('DF', [{ n: 'a', lane: 'R' }, { n: 'b', lane: 'R' }, { n: 'c', lane: null }, { n: 'd', lane: 'C' }]);
    expect(at.every(Boolean)).toBe(true);
    expect(names(at)[3]).toBe('a');
    expect(new Set(names(at)).size).toBe(4);
  });
  it('a man with no lane takes the middle first, and the lanes file covers only real players', () => {
    expect(names(lineUp('FW', [{ n: 'x', lane: null }]))).toEqual([null, 'x', null]);
    const ids = new Set(RAW.squads.flatMap((q) => q[10].map((r) => r[0])));
    for (const list of Object.values(LANES)) for (const id of list) expect(ids.has(id)).toBe(true);
  });
  it('without the lanes file every man is laned nowhere and the line still fills', () => {
    const p = D.squads[0].players.filter((x) => x.p === 'DF').slice(0, 4);
    expect(p.every((x) => x.lane === null)).toBe(true);
    expect(lineUp('DF', p).every(Boolean)).toBe(true);
  });
});

// 28 Nov 2026, the sweep of end screens: "On course for 34 points" stood over
// eleven empty places before anything was picked.
describe('the projection waits for a first pick', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync('src/screens/Draft.jsx', 'utf8');
  it('is printed only once a player is in the eleven', () => {
    expect(src).toContain('{!done && onCourse != null && picks.length > 0 && (');
  });
});
