// The board's "searching" ripple must finish before the beat ends, or the
// answer cuts it off and the open tiles snap from half to full brightness in
// one frame (4 Dec 2026: the beat went from 380ms to 220ms, the ripple stayed
// at 400ms). Ten tiles, so the last starts at nine staggers.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../../src/screens/top10.css', import.meta.url), 'utf8');
const jsx = fs.readFileSync(new URL('../../src/screens/Top10.jsx', import.meta.url), 'utf8');

describe('Top 10 ripple and beat', () => {
  it('the last tile ends its ripple at least 30ms before the answer', () => {
    const beat = Number(jsx.match(/const BEAT_MS = (\d+);/)[1]);
    const rule = css.match(/\.t10-board\.is-wait \.t10-cell\.is-open \{([^}]*)\}/)[1];
    const dur = Number(rule.match(/t10Wait (\d+)ms/)[1]);
    const step = Number(rule.match(/var\(--t10-i, 0\) \* (\d+)ms/)[1]);
    expect(dur + 9 * step).toBeLessThanOrEqual(beat - 30);
  });
});
