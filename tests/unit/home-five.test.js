// Home with Mystery Player as the fifth of today's games (1 Dec 2026). Alex, 30 Nov, to the picture
// ball-iq-audit/2026-11-30/app-pass/home/home-mystery-today-393.png: "Yes, Mystery in Today".
//   - it is the fifth row, after Top 10, with its own colour and its own Play / Continue / done;
//   - it left More modes (tests/unit/home-lower-half.test.js holds that card);
//   - the day line counts five, and the all-done strip is three pills over two with no empty slot;
//   - a day with four or three games is exactly what it was.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const GOLDEN = JSON.parse(read('tests/unit/i18n-home-nav.golden.json'));
const CSS = read('src/app.css');
const G = (k) => GOLDEN[`home: ${k}`];
const rows = (html) => [...html.matchAll(/<button class="todays-seven-secondary is-mode (\w+)-row([^"]*)" style="([^"]*)">.*?<span class="t7s-sub">(.*?)<\/span><\/span><span class="t7s-cta">([^<]*)<\/span><\/button>/g)]
  .map((m) => ({ key: m[1], cls: m[2].trim(), style: m[3], sub: m[4].replace(/<[^>]+>/g, ''), cta: m[5] }));
const chips = (html) => [...html.matchAll(/<button type="button" class="dds-chip"[^>]*aria-label="([^"]*)">.*?<\/span>([^<]+)<\/button>/g)].map((m) => [m[2], m[1]]);

describe('the fifth row', () => {
  it('is after Top 10, in its own colour, with Play, and the day line counts five', () => {
    const g = G('guest, nothing played, Top 10 day (all five games)');
    const r = rows(g);
    expect(r.map((x) => x.key)).toEqual(['footle', 'daily', 'trail', 'top10', 'mystery']);
    expect(r[4]).toMatchObject({ style: '--mode:#B9A5FF;--mode-rgb:139,108,240', sub: 'Guess who · from clues', cta: 'Play' });
    expect(g).toContain('aria-label="0/5 today, open History">0/5 today');
    // 15 Dec 2026 (Alex: "Yes, take them off"): no puzzle number after the name on Home.
    expect(g).toContain('<span class="t7s-name">Mystery Player</span></span>');
    expect(g).not.toContain('t7s-no');
    // Once on the whole screen.
    expect(g.match(/Mystery Player/g)).toHaveLength(1);
  });
  it('has its own Continue and its own done state', () => {
    const one = rows(G('everything in progress (Footle 3 of 6, Top 10 open, Mystery 1 guess)'))[4];
    expect([one.sub, one.cta]).toEqual(['1 guess in · keep hunting', 'Continue']);
    const two = rows(G('Mystery with 2 guesses, Footle solved'))[4];
    expect([two.sub, two.cta]).toEqual(['2 guesses in · keep hunting', 'Continue']);
    const done = rows(G('Mystery done, Footle lost, Trail done'))[4];
    expect([done.sub, done.cta, done.cls]).toEqual(['Done · guess who', 'Review', 'is-done']);
    expect(G('Mystery done, Footle lost, Trail done')).toContain('3/5 today');
    // Four done and Mystery not played: four of five, and it is the next one to play.
    const left = rows(G('four of the five done, Mystery Player to play'));
    expect(G('four of the five done, Mystery Player to play')).toContain('4/5 today');
    expect([left[4].cls, left[4].cta]).toEqual(['is-next', 'Play']);
  });
  it('on a day without a Top 10 list it is the fourth, as before', () => {
    expect(rows(G('no Top 10 today — Mystery is the fourth daily, 1 guess in')).map((x) => x.key)).toEqual(['footle', 'daily', 'trail', 'mystery']);
    expect(G('no Top 10 today — Mystery is the fourth daily, 1 guess in')).toContain('0/4 today');
  });
});

describe('the all-done strip', () => {
  it('five: "Today’s five, done" over five pills, a give-up counted as done', () => {
    const g = G('all five done (the done strip, two lines)');
    expect(g).toContain('<span class="dds-title">Today’s five, done</span>');
    expect(g).toContain('aria-label="5/5 done, open History">5/5 done');
    expect(g).toContain('<div class="dds-chips is-lines">');
    expect(chips(g).map((c) => c[0])).toEqual(['Footle', 'Daily 7', 'Trail', 'Top 10', 'Mystery']);
    expect(chips(g)[4][1]).toBe('Today&#x27;s Mystery Player: done. Review');
  });
  it('four keep the one line and their own title', () => {
    const g = G('all four done (the done strip)');
    expect(g).toContain('<span class="dds-title">Today’s four, done</span>');
    expect(g).toContain('<div class="dds-chips">');
    expect(chips(g)).toHaveLength(4);
    expect(CSS).toContain('.dds-chips{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;margin-top:12px;}');
  });
  it('past four: six columns, three pills of two, and the last two of five take three each; six is three and three', () => {
    expect(CSS).toContain('.dds-chips.is-lines{grid-auto-flow:row;grid-auto-columns:auto;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;}');
    const wide = CSS.match(/([^}]*)\{grid-column:span 3;\}/)[1].trim().split(',').map((x) => x.replace('.dds-chips.is-lines > .dds-chip', ''));
    // Which children of a strip of n pills take three columns, by the rule's own two selectors.
    const span3 = (n) => Array.from({ length: n }, (_, i) => i + 1).filter((i) => wide.some((sel) => (sel === ':nth-child(4):nth-last-child(2)' ? i === 4 && n - i + 1 === 2 : sel === ':nth-child(5):last-child' && i === 5 && n === 5)));
    expect(wide).toEqual([':nth-child(4):nth-last-child(2)', ':nth-child(5):last-child']);
    expect(span3(5)).toEqual([4, 5]);
    expect(span3(6)).toEqual([]);
    // 40 to the eye; the invisible box makes the touch target 44 or more, and the 8 between lines keeps two from meeting.
    expect(CSS).toContain('.dds-chips.is-lines > .dds-chip::after{content:"";position:absolute;inset:-3px 0;}');
  });
});

describe('the league line', () => {
  it('reads "Weekly · Monday to Sunday" (Alex, 4 Dec 2026: "Yes, change it"; was "Scored Monday to Sunday" from 30 Nov), so at 320 with Larger Text it shows "Weekly" alone', () => {
    const en = read('src/i18n/en.js');
    const home = read('src/i18n/en.home.js');
    for (const src of [en, home]) expect(src).toContain("'home.league.sub': 'Weekly · Monday to Sunday',");
    // One place prints it: the way in for a player in no league. A member's own row says other things.
    expect(read('src/components/LeagueStartRow.jsx')).toContain('{rowLine(t("home.league.sub"))}');
    expect(read('src/components/LeagueHomeCard.jsx')).not.toContain('home.league.sub');
  });
});
