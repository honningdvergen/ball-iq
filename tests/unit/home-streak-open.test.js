// Home, a streak alive but not yet kept today (28 Nov 2026; Alex: "Yes, build
// it" on ball-iq-audit/2026-11-29/streak/streak-3.png). The pill is drawn
// unlit and the first open daily carries the line. Nothing is added to Home,
// and no shields are shown there (his ruling the same day).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const home = readFileSync('src/screens/HomeScreen.jsx', 'utf8');
const css = readFileSync('src/app.css', 'utf8');

describe('the unlit streak pill', () => {
  it('is the same pill with one more class, and says so to a screen reader', () => {
    expect(home).toContain("className={`hst-streak${streakOpen ? ' is-open' : ''}${streakPulsing ? ' is-pulsing' : ''}`}");
    expect(home).toContain('aria-label={t(streakOpen ? "home.streakOpen" : "home.streak", { count: loginStreak })}');
  });
  it('reads the stored record: open means its last day is before today', () => {
    expect(home).toContain('return Number.isFinite(last) && last > 0 && last < todayNum;');
    expect(home).toContain('}, [loginStreak, todayNum]);');
  });
  it('is drawn as approved: dark fill, grey flame, light grey number', () => {
    // --s2 is #1B1E27, the drawn fill, by its token
    expect(css).toContain('.hst-streak.is-open, .home-col-main .hst-streak.is-open{background:var(--s2);border-color:rgba(255,255,255,0.10);color:#C9CDD9;-webkit-text-fill-color:#C9CDD9;}');
    expect(css).toContain('.hst-streak.is-open .hst-flame{color:#8A90A3;}');
    // the number has its own gold rule, so it is named too (HQ's first build left it yellow)
    expect(css).toContain('.hst-streak.is-open .hst-num{color:#C9CDD9;-webkit-text-fill-color:#C9CDD9;}');
    expect(css.indexOf('.hst-streak.is-open .hst-num{')).toBeLessThan(css.indexOf('\n.hst-num{'));
  });
});

describe('the first open daily says what playing it does', () => {
  it('only when a streak is open, on the first row not done, in the pill\'s yellow', () => {
    expect(home).toContain('const first = rows.find((r) => !r.done);');
    expect(home).toContain('first.sub = t("home.keepStreak", { count: loginStreak }); first.keep = true;');
    // the pill's own yellow, by its token (tests/unit/no-inlined-palette-hex.test.js)
    expect(css).toContain('.t7s-sub.is-keep{color:var(--gold);-webkit-text-fill-color:var(--gold);font-weight:600;}');
  });
  it('no shield is drawn on Home', () => {
    expect(home).not.toMatch(/<Shield\b/);
    expect(home).not.toMatch(/shieldsAvailable|hi\.shields/);
  });
});
