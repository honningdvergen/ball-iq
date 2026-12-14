// No count-up on the result cards (motion batch E, item 11; Alex, 14 Dec 2026: "Yes, all five").
// The big number is its final value as the card arrives (the goldens hold the numbers since
// 14 Dec); the buzz the count gave at its end comes as the card lands.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buzzOnLanding, CARD_LANDS_MS } from '../../src/lib/celebrate.js';

const src = (p) => fileURLToPath(new URL(`../../src/${p}`, import.meta.url));
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('no count-up', () => {
  it('CountUp is gone, and nothing on a result screen counts', () => {
    expect(existsSync(src('components/CountUp.jsx'))).toBe(false);
    for (const f of ['screens/ResultsScreen.jsx', 'screens/ModeResults.jsx', 'components/ResultCard.jsx', 'components/DailyDone.jsx']) {
      expect(readFileSync(src(f), 'utf8'), f).not.toMatch(/CountUp|scoreNode/);
    }
  });
  it('the buzz comes as the card lands, once, and not for nothing scored', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    const haptic = vi.fn();
    buzzOnLanding(haptic, 5, CARD_LANDS_MS);
    vi.advanceTimersByTime(CARD_LANDS_MS - 1);
    expect(haptic).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(haptic).toHaveBeenCalledWith('correct');
    expect(buzzOnLanding(haptic, 0, CARD_LANDS_MS)).toBe(undefined);
    vi.advanceTimersByTime(5000);
    expect(haptic).toHaveBeenCalledTimes(1);
  });
  it('a card that leaves before it lands does not buzz; Reduce Motion buzzes at once', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    const haptic = vi.fn();
    buzzOnLanding(haptic, 3, CARD_LANDS_MS)();
    vi.advanceTimersByTime(5000);
    expect(haptic).not.toHaveBeenCalled();
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    buzzOnLanding(haptic, 3, CARD_LANDS_MS);
    vi.advanceTimersByTime(0);
    expect(haptic).toHaveBeenCalledTimes(1);
  });
});
