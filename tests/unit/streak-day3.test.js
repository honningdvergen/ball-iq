import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { holdFinishCelebrations, heldToastFor, readHeld } from '../../src/lib/heldToasts.js';

// Day 3 is the first streak celebration (2026-10-04). Before it the first one
// was a week away, past the point where most new players have already decided
// whether to come back. It is a toast and haptic only; confetti stays for the
// big ones, so day 3 doesn't cheapen day 7.
//
// 3 Dec 2026 (HQ): no toast over a finish. The moment is held and shown on the
// next visit to Home (lib/heldToasts.js, held-toasts.test.js); these now pin
// the same rules where they live.
const APP = readFileSync(fileURLToPath(new URL('../../src/App.jsx', import.meta.url)), 'utf8');
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };

describe('the day-3 streak moment', () => {
  it('is held on the streak tick, once', () => {
    expect(APP).toMatch(/\[3, 7, 30, 100\]\.includes\(result\.streak\)/);
    expect(APP).toContain('holdToast({ id: `streak:${result.streak}`, kind: "streak", n: result.streak })');
  });

  it('has a toast and the haptic, and no confetti; day 7 has confetti', () => {
    expect(heldToastFor({ kind: 'streak', n: 3 })).toMatchObject({ key: 'ts.streak3', big: true, confetti: false });
    expect(heldToastFor({ kind: 'streak', n: 7 })).toMatchObject({ key: 'ts.streak7', confetti: true });
  });

  it('is held from a finished game too, behind its own once-flag', () => {
    const store = mem();
    expect(holdFinishCelebrations({ games: 4, loginStreak: 3, stats: { streak3Celebrated: true } }, store)).toEqual([]);
    expect(holdFinishCelebrations({ games: 4, loginStreak: 3, stats: {} }, store).map((x) => x.id)).toEqual(['streak:3']);
    expect(readHeld(store).map((x) => x.id)).toEqual(['streak:3']);
  });
});
