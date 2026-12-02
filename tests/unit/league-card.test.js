// 2 Dec 2026: what the league page's pitch card says, state by state
// (lib/leagueCard.js; LEAGUE-BUILD-BRIEF.md 1.3, drawn in set-dec2). Every row
// of the brief's table, plus 1 point, three winners, a tie-break win, nobody
// else scoring, Transfer Trail's 9, and Spanish. Made-up names and points.
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';

const { stubGlobals, bootLang } = await import('./i18n-games.harness.js');
const { __resetI18nForTests, registerEnglish } = await import('../../src/i18n/index.js');
const en = (await import('../../src/i18n/en.js')).default;
const { leagueCard, plainText, playLabel, headerLine, LEAGUE_MAX } = await import('../../src/lib/leagueCard.js');
const { leaguePoints } = await import('../../src/lib/leagueResults.js');

let store;
beforeAll(() => { store = stubGlobals(); });
afterAll(() => { vi.unstubAllGlobals(); __resetI18nForTests(); });
beforeEach(async () => { await bootLang(store, null); registerEnglish(en); });

const WS = 20787; // Mon 30 Nov 2026
// rows in the server's order: [rank, tied, name, points, me?, tens, days]
const R = (list) => list.map(([rank, tied, name, points, me = false, tens = 0, days = 3]) => ({ rank, tied, name, points, is_me: me, tens, days, per_day: [], labels: [] }));
const live = (rows, extra = {}) => ({ rows: R(rows), meta: { week_start: WS, today: WS + 3, is_final: false, tz: 'Europe/Oslo' }, play: { game: 'Daily 7', key: 'daily7' }, ...extra });
const final = (rows, extra = {}) => ({ rows: R(rows), meta: { week_start: WS - 7, today: WS, is_final: true, tz: 'Europe/Oslo' }, ...extra });
const say = (c) => ({ head: plainText(c.head), small: c.facts.map((f) => f.text).join(' · '), action: c.action, won: c.won });

const EIGHT = [[1, false, 'Maria', 96], [2, false, 'Jonas', 94], [3, true, 'Kristoffer Andreassen', 87], [3, true, 'Ida', 87], [5, false, 'Henrik', 66], [6, false, 'Sam', 62, true], [7, false, 'Bo', 44], [8, false, 'Leo', 12]];

describe('the maxima are the scoring\'s own', () => {
  it('10, 9 for Transfer Trail, 10, 10, and 10 for Mystery Player (it scores from 7 Dec 2026)', () => {
    expect(LEAGUE_MAX).toEqual({ footle: 10, trail: 9, daily7: 10, top10: 10, mystery: 10 });
    expect(leaguePoints('trail', 2, true)).toBe(9);
  });
});

describe('a live week', () => {
  it('behind: the gap to the player above, your place, the points on offer, Play', () => {
    expect(say(leagueCard(live(EIGHT)))).toEqual({ head: '4 points behind Henrik', small: '6th of 8 · Up to 10 points in Daily 7', action: 'play', won: false });
  });
  it('the points fact is the one spoken with the button, not read twice', () => {
    const c = leagueCard(live(EIGHT));
    expect(c.facts.map((f) => !!f.worth)).toEqual([false, true]);
    expect(playLabel({ game: 'Daily 7', key: 'daily7' })).toBe('Play Daily 7, up to 10 points');
  });
  it('1 point behind, singular', () => {
    expect(say(leagueCard(live([[1, false, 'Jonas', 20], [2, false, 'Sam', 19, true]]))).head).toBe('1 point behind Jonas');
  });
  it('ahead, as leader: about the player below', () => {
    expect(say(leagueCard(live([[1, false, 'Sam', 106, true], [2, false, 'Jonas', 94], [3, false, 'Ida', 87], [4, false, 'Henrik', 66], [5, false, 'Leo', 12]]))))
      .toEqual({ head: '12 points ahead of Jonas', small: '1st of 5 · Up to 10 points in Daily 7', action: 'play', won: false });
  });
  it('far behind (40 or more): the place is the headline, the gap goes small', () => {
    expect(say(leagueCard(live([[1, false, 'Maria', 156], [2, false, 'Sam', 38, true], [3, false, 'Bo', 24]]))))
      .toEqual({ head: '2nd of 3', small: '118 points behind Maria · Up to 10 points in Daily 7', action: 'play', won: false });
    expect(say(leagueCard(live([[1, false, 'Maria', 77], [2, false, 'Sam', 38, true]]))).head).toBe('39 points behind Maria');
  });
  it('sharing a place: level with them, joint place', () => {
    const rows = [[1, false, 'Maria', 96], [2, true, 'Henrik', 62], [2, true, 'Sam', 62, true], [4, false, 'Bo', 44]];
    expect(say(leagueCard(live(rows)))).toEqual({ head: 'Level with Henrik', small: 'Joint 2nd of 4 · Up to 10 points in Daily 7', action: 'play', won: false });
    const four = [[1, false, 'Maria', 96], [2, true, 'Henrik', 62], [2, true, 'Ida', 62], [2, true, 'Sam', 62, true], [2, true, 'Bo', 62]];
    expect(say(leagueCard(live(four))).head).toBe('Level with Ida and 2 others');
    const three = [[1, true, 'Henrik', 62], [1, true, 'Sam', 62, true], [1, true, 'Ida', 62]];
    expect(say(leagueCard(live(three))).head).toBe('Level with Henrik and 1 other');
  });
  it('same points, behind on the tie-break: who has more perfect 10s, else more days', () => {
    const tens = [[1, false, 'Maria', 96], [2, false, 'Henrik', 62, false, 5, 3], [3, false, 'Sam', 62, true, 1, 3], [4, false, 'Bo', 44]];
    expect(say(leagueCard(live(tens)))).toEqual({ head: 'Behind Henrik on tie-break', small: 'Henrik has more perfect 10s · Up to 10 points in Daily 7', action: 'play', won: false });
    const days = [[1, false, 'Maria', 96], [2, false, 'Henrik', 62, false, 1, 4], [3, false, 'Sam', 62, true, 1, 3]];
    expect(say(leagueCard(live(days))).small).toBe('Henrik has scored on more days · Up to 10 points in Daily 7');
  });
  it('same points, ahead on the tie-break', () => {
    const tens = [[1, false, 'Sam', 62, true, 3, 3], [2, false, 'Henrik', 62, false, 1, 3], [3, false, 'Maria', 53]];
    expect(say(leagueCard(live(tens)))).toEqual({ head: 'Ahead of Henrik on tie-break', small: 'You have more perfect 10s · Up to 10 points in Daily 7', action: 'play', won: false });
    const days = [[1, false, 'Sam', 62, true, 1, 4], [2, false, 'Henrik', 62, false, 1, 3]];
    expect(say(leagueCard(live(days))).small).toBe('You have scored on more days · Up to 10 points in Daily 7');
  });
  it('no points yet: be the first, with the game on offer', () => {
    const c = leagueCard({ ...live([[1, true, 'Ida', 0], [1, true, 'Jonas', 0], [1, true, 'Sam', 0, true]]), play: { game: 'Footle', key: 'footle' } });
    expect(say(c)).toEqual({ head: 'No points yet this week', small: 'Be the first to score · Up to 10 points in Footle', action: 'play', won: false });
  });
  // Transfer Trail's most depends on the day: 9 on two opening clubs, 8 on three (TRAIL_OPEN_THREE).
  // The card takes the day's real value as play.max and promises nothing without it (review, 2 Dec 2026).
  it('Transfer Trail on a two-club day offers 9', () => {
    const c = leagueCard({ ...live(EIGHT), play: { game: 'Transfer Trail', key: 'trail', max: 9 } });
    expect(say(c).small).toBe('6th of 8 · Up to 9 points in Transfer Trail');
    expect(playLabel({ game: 'Transfer Trail', key: 'trail', max: 9 })).toBe('Play Transfer Trail, up to 9 points');
  });
  it('Transfer Trail on a three-club day offers 8, never 9', () => {
    const c = leagueCard({ ...live(EIGHT), play: { game: 'Transfer Trail', key: 'trail', max: 8 } });
    expect(say(c).small).toBe('6th of 8 · Up to 8 points in Transfer Trail');
    expect(playLabel({ game: 'Transfer Trail', key: 'trail', max: 8 })).toBe('Play Transfer Trail, up to 8 points');
  });
  it('Transfer Trail before the day\'s trail is known: no points are promised', () => {
    const c = leagueCard({ ...live(EIGHT), play: { game: 'Transfer Trail', key: 'trail', max: null } });
    expect(say(c).small).toBe('6th of 8');
    expect(playLabel({ game: 'Transfer Trail', key: 'trail' })).toBe('Play Transfer Trail');
  });
  it('the page asks the day\'s real trail, never a fixed 9', async () => {
    const { readFileSync } = await import('node:fs');
    const SCREEN = readFileSync(new URL('../../src/screens/LeagueScreen.jsx', import.meta.url), 'utf8');
    expect(SCREEN).toMatch(/import\("\.\.\/lib\/trail\.js"\)/);
    expect(SCREEN).toMatch(/leaguePoints\("trail", m\.openingFor\(m\.getTrailAnswer\(\)\), true\)/);
    expect(SCREEN).toMatch(/\{ key: playKey, max: trailMax \}/);
    // Static, it would pull the whole answer log into the league chunk's first load.
    expect(SCREEN).not.toMatch(/^import [^;]*from "\.\.\/lib\/trail\.js"/m);
  });
  it('a game whose most is not known: the points fact is left out', () => {
    const c = leagueCard({ ...live(EIGHT), play: { game: 'Something', key: 'other' } });
    expect(say(c).small).toBe('6th of 8');
    expect(playLabel({ game: 'Something', key: 'other' })).toBe('Play Something');
  });
  it('no games left today: the same headline, "Today\'s games played", invite', () => {
    expect(say(leagueCard({ ...live(EIGHT), play: null }))).toEqual({ head: '4 points behind Henrik', small: '6th of 8 · Today’s games played', action: 'invite', won: false });
  });
  it('the headline\'s rival is a piece of its own, so a long name can shorten without cutting the sentence', () => {
    expect(leagueCard(live(EIGHT)).head).toEqual(['4 points behind ', { name: 'Henrik' }]);
  });
  it('never promises passing anyone, and does not read the Today figures', () => {
    const c = leagueCard(live(EIGHT));
    expect(JSON.stringify(c)).not.toMatch(/pass|overtake|more points/i);
  });
  it('no "you" draws no card', () => {
    expect(leagueCard(live([[1, false, 'Maria', 22], [2, false, 'Jonas', 4]]))).toBeNull();
  });
  // Part B (build 208; compose2/rules-table12): a league of one is on the same page.
  it('a league of one: "Just you so far", the week\'s points when there are some, then the game or "Today\'s games played"', () => {
    const one = (pts, extra = {}) => leagueCard({ ...live([[1, false, 'Sam', pts, true]]), ...extra });
    expect(say(one(22))).toEqual({ head: 'Just you so far', small: '22 points this week · Up to 10 points in Daily 7', action: 'alone', won: false });
    expect(one(22).facts.map((f) => !!f.worth)).toEqual([false, true]);
    expect(one(22).play).toEqual({ game: 'Daily 7', key: 'daily7' });
    expect(say(one(1)).small).toBe('1 point this week · Up to 10 points in Daily 7');
    expect(say(one(0)).small).toBe('Up to 10 points in Daily 7');
    expect(say(one(0, { play: null })).small).toBe('Today’s games played');
    expect(say(one(22, { play: null }))).toEqual({ head: 'Just you so far', small: '22 points this week · Today’s games played', action: 'alone', won: false });
    // Transfer Trail before the day's trail is known promises nothing; on a three-club day, 8.
    expect(say(one(0, { play: { key: 'trail', max: null } })).small).toBe('');
    expect(say(one(0, { play: { key: 'trail', max: 8 } })).small).toBe('Up to 8 points in Transfer Trail');
    // A finished week of one: nothing to play.
    const fin = leagueCard({ ...final([[1, false, 'Sam', 40, true]]), play: { key: 'daily7' } });
    expect(say(fin)).toEqual({ head: 'Just you so far', small: '40 points this week · Today’s games played', action: 'alone', won: false });
    expect(fin.play).toBeNull();
  });
  it('Mystery Player, once it scores, is offered as any other game', () => {
    const c = leagueCard({ ...live(EIGHT), play: { key: 'mystery' } });
    expect(say(c).small).toBe('6th of 8 · Up to 10 points in Mystery Player');
    expect(playLabel({ key: 'mystery' })).toBe('Play Mystery Player, up to 10 points');
  });
});

describe('a final table', () => {
  const EIGHTF = [[1, false, 'Sam', 214, true], [2, false, 'Jonas', 201], [3, false, 'Ida', 188], [4, false, 'Kristoffer Andreassen', 170], [5, false, 'Maria', 163], [6, false, 'Henrik', 121], [7, false, 'Bo', 74], [8, false, 'Leo', 12]];
  it('you won alone: yellow, the real gap to second, Share', () => {
    expect(say(leagueCard(final(EIGHTF)))).toEqual({ head: 'You won the week', small: '13 points ahead of Jonas', action: 'share', won: true });
  });
  it('won by 1 point', () => {
    expect(say(leagueCard(final([[1, false, 'Sam', 214, true], [2, false, 'Jonas', 213]]))).small).toBe('1 point ahead of Jonas');
  });
  it('two level in second are both named; three or more fall back to the points line', () => {
    expect(say(leagueCard(final([[1, false, 'Sam', 214, true], [2, true, 'Jonas', 201], [2, true, 'Ida', 201], [4, false, 'Bo', 4]]))).small).toBe('13 points ahead of Jonas and Ida');
    expect(say(leagueCard(final([[1, false, 'Sam', 214, true], [2, true, 'Jonas', 201], [2, true, 'Ida', 201], [2, true, 'Bo', 201]]))).small).toBe('214 points · 4 players');
  });
  it('won on the tie-break: the reason', () => {
    expect(say(leagueCard(final([[1, false, 'Sam', 214, true, 5, 7], [2, false, 'Jonas', 214, false, 3, 7], [3, false, 'Ida', 188]]))).small).toBe('More perfect 10s than Jonas');
    expect(say(leagueCard(final([[1, false, 'Sam', 214, true, 3, 7], [2, false, 'Jonas', 214, false, 3, 6]]))).small).toBe('Scored on more days than Jonas');
  });
  it('nobody else scored', () => {
    expect(say(leagueCard(final([[1, false, 'Sam', 214, true], [2, true, 'Jonas', 0], [2, true, 'Ida', 0]])))).toEqual({ head: 'You won the week', small: '214 points · 3 players', action: 'share', won: true });
  });
  it('shared first: you and them, points each; three winners shorten when needed', () => {
    const two = leagueCard(final([[1, true, 'Maria', 214], [1, true, 'Sam', 214, true], [3, false, 'Jonas', 201]]));
    expect(say(two)).toEqual({ head: 'You and Maria won the week', small: '214 points each', action: 'share', won: true });
    expect(two.headShort).toBeNull();
    const three = leagueCard(final([[1, true, 'Maria', 214], [1, true, 'Jonas', 214], [1, true, 'Sam', 214, true], [4, false, 'Bo', 1]]));
    expect(plainText(three.head)).toBe('You, Maria and Jonas won the week');
    expect(three.headShort).toBe('You and 2 others won the week');
  });
  it('you did not win: the winner, where you finished, "See this week" only when there is a newer week', () => {
    const rows = [[1, false, 'Maria', 214], [2, false, 'Jonas', 201], [3, false, 'Ida', 188], [4, false, 'Kristoffer Andreassen', 170], [5, false, 'Sam', 163, true], [6, false, 'Henrik', 121], [7, false, 'Bo', 74], [8, false, 'Leo', 12]];
    expect(say(leagueCard(final(rows, { canSeeWeek: true })))).toEqual({ head: 'Maria won the week', small: 'You finished 5th of 8 · 163 points', action: 'week', won: false });
    // Seen early on Sunday: no newer week yet, so no button; the card ends in text.
    expect(leagueCard(final(rows)).action).toBeNull();
    const joint = [[1, false, 'Maria', 214], [2, false, 'Jonas', 201], [3, false, 'Ida', 188], [4, true, 'Kristoffer Andreassen', 170], [4, true, 'Sam', 170, true]];
    expect(say(leagueCard(final(joint))).small).toBe('Joint 4th of 5 · 170 points');
  });
  it('more than one winner, not you: named, with a short form', () => {
    const c = leagueCard(final([[1, true, 'Maria', 214], [1, true, 'Jonas', 214], [1, true, 'Ida', 214], [4, false, 'Sam', 1, true]]));
    expect(plainText(c.head)).toBe('Maria, Jonas and Ida won the week');
    expect(c.headShort).toBe('3 players won the week');
    expect(say(c).small).toBe('You finished 4th of 4 · 1 point');
  });
});

describe('the line under the league\'s name', () => {
  const meta = { week_start: WS, today: WS + 3, is_final: false, tz: 'Europe/Oslo', whistle: '2026-12-06T23:00:00Z' };
  it('days left and the whistle, with a short form that drops a whole piece', () => {
    expect(headerLine(meta, 'Europe/Oslo')).toEqual({ long: '3 days left · ends Sun 23:59', short: '3 days left' });
    expect(headerLine({ ...meta, today: WS + 5 }, 'Europe/Oslo').short).toBe('1 day left');
    expect(headerLine({ ...meta, today: WS + 6 }, 'Europe/Oslo')).toEqual({ long: 'Ends tonight 23:59', short: 'Ends tonight' });
  });
  it('the league\'s city when its clock is not the phone\'s, and none when it is', () => {
    expect(headerLine(meta, 'America/New_York').long).toBe('3 days left · ends Sun 23:59 (Oslo)');
    expect(headerLine({ ...meta, today: WS + 6 }, 'America/New_York').long).toBe('Ends tonight 23:59 (Oslo)');
    expect(headerLine(meta, 'Europe/Berlin').long).toBe('3 days left · ends Sun 23:59');
  });
  it('a final: its week', () => {
    expect(headerLine({ ...meta, week_start: WS - 7, is_final: true })).toEqual({ long: 'Final table · week of 23 Nov', short: 'Final · week of 23 Nov' });
  });
});

describe('in Spanish', () => {
  beforeEach(async () => { await bootLang(store, 'es'); });
  it('the same states, in Spanish words', () => {
    expect(say(leagueCard(live(EIGHT)))).toEqual({ head: 'A 4 puntos de Henrik', small: '6.º de 8 · Hasta 10 puntos en Daily 7', action: 'play', won: false });
    expect(say(leagueCard({ ...live(EIGHT), play: null })).small).toBe('6.º de 8 · Juegos de hoy completados');
    expect(playLabel({ game: 'Daily 7', key: 'daily7' })).toBe('Juega Daily 7, hasta 10 puntos');
    const rows = [[1, false, 'Maria', 214], [2, false, 'Sam', 163, true]];
    expect(say(leagueCard(final(rows, { canSeeWeek: true })))).toEqual({ head: 'Maria ha ganado la semana', small: 'Has quedado 2.º de 2 · 163 puntos', action: 'week', won: false });
    expect(plainText(leagueCard(final([[1, true, 'Maria', 214], [1, true, 'Sam', 214, true]])).head)).toBe('Tú y Maria habéis ganado la semana');
    expect(headerLine({ week_start: WS, today: WS + 3, is_final: false, tz: 'Europe/Oslo' }, 'Europe/Oslo')).toEqual({ long: 'Quedan 3 días · acaba el dom 23:59', short: 'Quedan 3 días' });
  });
});
