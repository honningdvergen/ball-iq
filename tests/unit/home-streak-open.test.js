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
    // 13 Dec 2026 (motion batch D, items 7 and 19): on the first Home view after a finish that kept
    // the streak, the pill is also drawn unlit for its first frame (pillUnlit) and lights at 120ms.
    expect(home).toContain("className={`hst-streak${pillUnlit ? ' is-open' : ''}${pillPress ? ' is-pulsing' : ''}${pillFresh ? ' is-fresh' : ''}`}");
    expect(home).toContain('const pillUnlit = streakOpen || (freshPill && fresh.phase === "pre");');
    expect(home).toContain('const freshPill = !!fresh?.pill && !streakOpen && loginStreak > 0;');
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

describe('the day line says what playing does', () => {
  // First built on the Footle row, as drawn. Alex, the same evening: "is it not weird to have it on
  // the footle card that reminder?" Any daily keeps the streak, and at 320 the row cut the line off.
  it('in place of the count, only while a streak is open and the day is not done, in the pill\'s yellow', () => {
    expect(home).toContain('${streakOpen && !allDone ? " is-keep" : ""}');
    expect(home).toContain(': streakOpen ? t("home.makeIt", { n: loginStreak + 1 })');
    expect(home).toContain(': streakOpen ? t("home.makeItAria", { n: loginStreak + 1 })');
    expect(css).toContain('.daily-zone-status.is-keep, .home-screen .daily-zone-status.is-keep{color:var(--gold) !important;-webkit-text-fill-color:var(--gold);}');
  });
  it('under 360px the date falls back to its short form while the line is up', () => {
    expect(home).toContain('<span className="hg-d-full">');
    expect(home).toContain('<span className="hg-d-short">{new Date().toLocaleDateString(fmtLocale(), { weekday: "short", day: "numeric", month: "short" })}</span>');
    expect(css).toContain('.hg-d-short{display:none;}\n@media (max-width:359px){.hg-d-full{display:none;}.hg-d-short{display:inline;}}');
  });
  it('no daily row is rewritten for it', () => {
    expect(home).not.toContain('first.keep');
    expect(home).toContain('<span className="t7s-sub">{r.sub}</span>');
  });
  it('the spoken name starts with the words on screen', () => {
    const en = readFileSync('src/i18n/en.home.js', 'utf8');
    expect(en).toContain("'home.makeIt': 'Make it {n} today',");
    expect(en).toContain("'home.makeItAria': 'Make it {n} today. ");
  });
  it('no shield is drawn on Home', () => {
    expect(home).not.toMatch(/<Shield\b/);
    expect(home).not.toMatch(/shieldsAvailable|hi\.shields/);
  });
});

// 13 Dec 2026 (motion batch D, items 7 and 19; EMIL-ADD-REMOVE A1). The first Home view after a
// finish shows the change: the pill lights and the done tick settles, at 120ms; the held toast
// stays at 900ms. The old pulse fires only while Home is on screen, as one 360ms press, no glow.
describe('the first Home view after a finish', () => {
  const app = readFileSync('src/App.jsx', 'utf8');
  it('the finish writes the key before the tick rewrites the record, and Home reads it once, before paint', () => {
    const w = app.indexOf('localStorage.setItem(HOME_FRESH_KEY,');
    expect(w).toBeGreaterThan(-1);
    expect(w).toBeLessThan(app.indexOf('tickLoginStreak({ onPanel: true });'));
    expect(app).toContain('const wasOpen = Number(rec?.streak) > 0 && Number(rec?.lastDay) > 0 && Number(rec?.lastDay) < day;');
    const r = app.indexOf('useLayoutEffect(() => {\n    if (!homeInFront) return;');
    expect(r).toBeGreaterThan(-1);
    expect(app.slice(r, r + 400)).toContain('localStorage.removeItem(HOME_FRESH_KEY)');
    expect(app).toContain('const t = reduce ? null : setTimeout(go, 120);');
  });
  it('the old pulse needs Home on screen', () => {
    expect(app).toContain('if (!pulsedRef.current && homeInFrontRef.current && loginStreak > initialStreakRef.current && loginStreak > 0) {');
  });
  it('one press, no glow; the colour and the tick move by transition; Reduce Motion keeps only colour and fade', () => {
    expect(css).toContain('.hst-streak.is-pulsing{animation:streakPulse 360ms var(--ease-out);}');
    expect(css).toContain('@keyframes streakPulse{0%{transform:scale(1)}40%{transform:scale(1.06)}100%{transform:scale(1)}}');
    expect(css).not.toMatch(/@keyframes streakPulse\{[^}]*box-shadow/);
    expect(css).toContain('-webkit-text-fill-color 300ms var(--ease-out)');
    expect(css).toContain('.t7s-done.is-pre{opacity:0;transform:scale(0.9);}');
    expect(css).toContain('.hst-streak.is-pulsing{animation:none !important;}');
    expect(home).toContain('className={`t7s-done${freshTick(r.key)}`}');
  });
});
