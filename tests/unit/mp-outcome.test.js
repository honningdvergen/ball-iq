import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mpOutcome } from '../../src/lib/mpRoom.js';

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
