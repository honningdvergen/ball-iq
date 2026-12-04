import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mpOutcome, mpShareOutcome } from '../../src/lib/mpRoom.js';

// One rule for "did I win?", read by the XP award and by the results screen
// (round 8, 3 Dec 2026). A level race used to say "You won!" to whoever joined
// first, because the screen ranked ties by join time.
const me = 'me';
const p = (user_id, score, eliminated_at_q = null) => ({ user_id, score, eliminated_at_q });
const MP = readFileSync(fileURLToPath(new URL('../../src/screens/OnlineMultiplayer.jsx', import.meta.url)), 'utf8');

describe('mpOutcome', () => {
  it('a race won on points is a win, and only for the higher score', () => {
    expect(mpOutcome([p(me, 6240), p('k', 4180)], me, 'race')).toMatchObject({ won: true, level: false, alone: false });
    expect(mpOutcome([p(me, 3420), p('k', 5870)], me, 'race')).toMatchObject({ won: false, level: false });
  });
  it('a level race is a draw for both, whoever joined first', () => {
    expect(mpOutcome([p(me, 4800), p('k', 4800)], me, 'race')).toMatchObject({ won: false, level: true });
    expect(mpOutcome([p('k', 4800), p(me, 4800)], me, 'race')).toMatchObject({ won: false, level: true });
  });
  it('a 0 to 0 race is level too', () => {
    expect(mpOutcome([p(me, 0), p('k', 0)], me, 'race')).toMatchObject({ won: false, level: true });
  });
  it('survival ranks by how long you lasted, not points', () => {
    expect(mpOutcome([p(me, 900, null), p('k', 3000, 6)], me, 'survival')).toMatchObject({ won: true, level: false });
    expect(mpOutcome([p(me, 3000, 6), p('k', 900, 9)], me, 'survival')).toMatchObject({ won: false, level: false });
  });
  it('survival: out on the same question, or both still in, is level', () => {
    expect(mpOutcome([p(me, 900, 4), p('k', 3000, 4)], me, 'survival')).toMatchObject({ won: false, level: true });
    expect(mpOutcome([p(me, 900), p('k', 3000)], me, 'survival')).toMatchObject({ won: false, level: true });
  });
  it('alone in the room is not a win: there is nobody to beat', () => {
    expect(mpOutcome([p(me, 3150)], me, 'race')).toMatchObject({ won: false, level: false, alone: true });
  });
  it('three players with two level at the top: a draw, a win for nobody', () => {
    expect(mpOutcome([p(me, 50), p('a', 50), p('b', 10)], me, 'race')).toMatchObject({ won: false, level: true });
    expect(mpOutcome([p(me, 10), p('a', 50), p('b', 50)], me, 'race')).toMatchObject({ won: false, level: true });
  });
  it('no players, no outcome', () => {
    expect(mpOutcome(undefined, me, 'race')).toMatchObject({ won: false, level: false, alone: false });
  });
  it('the award and the screen both read it', () => {
    expect(MP.match(/mpOutcome\(/g)?.length || 0).toBeGreaterThanOrEqual(2);
    expect(MP).toMatch(/const iWon = mpOutcome\(players, myPlayer\.user_id, gameMode\)\.won/);
  });
  it('the XP the screen shows is the XP the award pays', () => {
    // The award pays getMpXP(iWon, score); the screen used to show getMpXP(first in the list, score),
    // so a draw showed +170 for 4,800 points where 120 was paid.
    const APP = readFileSync(fileURLToPath(new URL('../../src/App.jsx', import.meta.url)), 'utf8');
    expect(APP).toContain('awardXp(getMpXP(d.won === true, d.score));');
    expect(MP).toContain("getMpXP(outcome.won, myPlayer.score || 0)");
  });
});

describe('alone in the room after a game', () => {
  it('has its own headline, no win, and a new room as the play button', () => {
    expect(MP).toContain("tNow('mp.leftMid')");
    expect(MP).toMatch(/const isWinner = [^;]*&& !outcome\.alone;/);
    expect(MP).toContain('const cantReady = totalHere < 2 && !!onRematch;');
    expect(MP).toContain("tNow('mp.newRoom')");
  });
});

// Round 13 bug hunt (4 Dec 2026). `level` is about the room, so in a room of
// three the player who came last used to share "Dead level against <leader>".
describe('mpShareOutcome: the share sentence after a game', () => {
  it('a race of three, two level at the top: the leaders share a draw, the third a loss', () => {
    const room = [p('a', 500), p('b', 500), p(me, 200)];
    expect(mpShareOutcome(room, me, 'race')).toBe('lost');
    expect(mpShareOutcome(room, 'a', 'race')).toBe('draw');
    expect(mpShareOutcome(room, 'b', 'race')).toBe('draw');
  });
  it('survival of three, two still in: the one knocked out shares a loss', () => {
    const room = [p('a', 300), p('b', 200), p(me, 900, 2)];
    expect(mpShareOutcome(room, me, 'survival')).toBe('lost');
    expect(mpShareOutcome(room, 'a', 'survival')).toBe('draw');
  });
  it('a level race of two is a draw for both', () => {
    const room = [p(me, 4800), p('k', 4800)];
    expect(mpShareOutcome(room, me, 'race')).toBe('draw');
    expect(mpShareOutcome(room, 'k', 'race')).toBe('draw');
  });
  it('a win and a loss stay as they were', () => {
    const room = [p(me, 6240), p('k', 4180)];
    expect(mpShareOutcome(room, me, 'race', { isWinner: true })).toBe('won');
    expect(mpShareOutcome(room, 'k', 'race')).toBe('lost');
  });
  it('alone after a game keeps the win sentence it always had', () => {
    expect(mpShareOutcome([p(me, 100)], me, 'race')).toBe('won');
  });
  it('a game never played is not a draw', () => {
    expect(mpShareOutcome([p(me, 0), p('k', 0)], me, 'race', { played: false })).toBe('lost');
  });
  it('the results screen shares through it', () => {
    expect(MP).toContain("const shareAs = mpShareOutcome(players, myUserId, isSurvival ? 'survival' : 'race', { played: gamePlayed, isWinner });");
    expect(MP).toContain('const text = tNow(shareAs === \'draw\' ? "share.mpDraw" : shareAs === \'won\' ? "share.mpWon" : "share.mpLost", { opp: opp1, app: APP_NAME });');
  });
});
