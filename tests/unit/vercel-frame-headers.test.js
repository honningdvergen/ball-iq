import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// 2 Dec 2026 (Alex's yes): dle.games shows each listed game inside a frame, so the
// Football Wordle page alone may be framed by dle.games. Every other page keeps
// X-Frame-Options: DENY against clickjacking.
const cfg = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));
const rule = (src) => cfg.headers.find((h) => h.source === src);
const get = (r, k) => r?.headers.find((x) => x.key === k)?.value;

describe('frame headers', () => {
  it('the site-wide rule denies framing and skips only the Football Wordle page', () => {
    const all = rule('/((?!football-wordle).*)');
    expect(get(all, 'X-Frame-Options')).toBe('DENY');
    const re = new RegExp('^' + all.source + '$');
    expect(re.test('/')).toBe(true);
    expect(re.test('/quiz/arsenal/')).toBe(true);
    expect(re.test('/football-wordle/')).toBe(false);
    expect(re.test('/football-wordle')).toBe(false);
    // The Football Wordle rule must match the page itself (2 Dec: ':path*' did not, and the
    // page went out with no safety headers at all).
    const fwre = new RegExp('^' + rule('/football-wordle(.*)').source + '$');
    expect(fwre.test('/football-wordle/')).toBe(true);
    expect(fwre.test('/football-wordle')).toBe(true);
    expect(cfg.headers.some((h) => h.source === '/(.*)')).toBe(false);
  });
  it('the Football Wordle page allows only itself and dle.games, and keeps the other safety headers', () => {
    const fw = rule('/football-wordle(.*)');
    expect(get(fw, 'X-Frame-Options')).toBeUndefined();
    expect(get(fw, 'Content-Security-Policy')).toBe("frame-ancestors 'self' https://dle.games https://www.dle.games");
    for (const k of ['Strict-Transport-Security', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) {
      expect(get(fw, k)).toBe(get(rule('/((?!football-wordle).*)'), k));
    }
  });
});
