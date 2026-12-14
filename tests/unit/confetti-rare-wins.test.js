// Confetti only for rare wins (motion batch E, item 10; Alex, 14 Dec 2026: "Yes, all five").
// Kept: a perfect Daily 7 (7 of 7), a perfect Top 10, the streak milestones and a player's
// first ever win of a mode. Gone: ordinary wins (Footle, Trail, Mystery, Stadiums) and any
// quiz at 80%. Where it stays it starts as the card lands (lib/celebrate.js CARD_LANDS_MS).
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { wonBefore, CARD_LANDS_MS } from '../../src/lib/celebrate.js';

const read = (p) => readFileSync(fileURLToPath(new URL(`../../src/${p}`, import.meta.url)), 'utf8');
const store = (o) => {
  const keys = Object.keys(o);
  return { length: keys.length, key: (i) => keys[i] ?? null, getItem: (k) => (k in o ? o[k] : null) };
};
afterEach(() => vi.unstubAllGlobals());

describe('first ever win, read from the saves this phone already keeps', () => {
  const FOOTLE = /^biq_wordle_\d{4}-\d{2}-\d{2}$/;
  const won = (sv) => sv?.status === 'won';
  it('a win on another day is a win before; the board being played does not count', () => {
    vi.stubGlobal('localStorage', store({ 'biq_wordle_2026-11-20': '{"status":"won"}', 'biq_wordle_2026-11-21': '{"status":"won"}' }));
    expect(wonBefore(FOOTLE, 'biq_wordle_2026-11-21', won)).toBe(true);
    vi.stubGlobal('localStorage', store({ 'biq_wordle_2026-11-21': '{"status":"won"}' }));
    expect(wonBefore(FOOTLE, 'biq_wordle_2026-11-21', won)).toBe(false);
  });
  it('losses, other keys and unreadable saves are not wins', () => {
    vi.stubGlobal('localStorage', store({ 'biq_wordle_2026-11-20': '{"status":"lost"}', biq_wordle_streak: '{"status":"won"}', 'biq_wordle_2026-11-19': 'not json' }));
    expect(wonBefore(FOOTLE, 'biq_wordle_2026-11-21', won)).toBe(false);
  });
  it('no storage to read: "won before", so no confetti on a guess', () => {
    vi.stubGlobal('localStorage', { get length() { throw new Error('denied'); } });
    expect(wonBefore(FOOTLE, 'x', won)).toBe(true);
  });
  it('the card lands when its rise ends (resultCard.css rc-in)', () => {
    const rise = read('components/resultCard.css').match(/animation:rc-in \.(\d+)s/);
    expect(Number(`0.${rise[1]}`) * 1000).toBe(CARD_LANDS_MS);
  });
});

describe('each host gates its confetti', () => {
  it('quiz results: a perfect Daily 7, a perfect ten or a Survival run of 10; never 80%', () => {
    const src = read('screens/ResultsScreen.jsx');
    expect(src).toMatch(/const perfectDaily = isDaily && result\.total > 0 && result\.score === result\.total;/);
    expect(src).toMatch(/const showConfetti = perfectDaily \|\| isPerfect \|\| \(isSurvival && result\.score >= 10\);/);
    expect(src).toMatch(/\{showConfetti && <Confetti delay=\{CARD_LANDS_MS\} \/>\}/);
    expect(src).not.toMatch(/pct >= 80/);
  });
  it('True or False: a perfect run only', () => {
    const src = read('screens/ModeResults.jsx');
    expect(src).toMatch(/\{isPerfect && <Confetti/);
    expect(src).not.toMatch(/pct >= 80 && <Confetti/);
  });
  it('Footle: a fresh first win, once the card has landed', () => {
    expect(read('games/FootballWordle.jsx')).toMatch(/!wasFinishedAtMount\.current && !footleWonBefore\.current && cardLanded && Confetti && <Confetti \/>/);
  });
  it('Trail, Mystery and Stadiums: a first win made now', () => {
    expect(read('screens/TransferTrail.jsx')).toMatch(/&& Confetti && !trailWonBefore\.current \? <Confetti delay=\{CARD_LANDS_MS\} \/>/);
    expect(read('screens/MysteryPlayer.jsx')).toMatch(/\{wonNow && !mysteryWonBefore && Confetti \?/);
    expect(read('screens/StadiumGame.jsx')).toMatch(/!state\.gaveUp && finishedNow && !leagueWonBefore && Confetti \?/);
  });
  it('Top 10: a perfect list made now, as the card lands', () => {
    expect(read('screens/Top10.jsx')).toMatch(/g\.perfect && Confetti && !reopened\.current \? <Confetti delay=\{CARD_LANDS_MS\} \/>/);
  });
});
