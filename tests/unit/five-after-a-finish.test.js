// Five of today's games after a finish (1 Dec 2026, Mystery Player in Today): the finish panel's
// count, its dashes, the games it offers and "All 5 done today", after every game in every order;
// then the Android widget's two numbers and the streak credit, which are App.jsx's.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DailyDone } from '../../src/components/DailyDone.jsx';
import { gamesOn } from '../../src/lib/todayGames.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const APP = read('src/App.jsx').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const FIVE = gamesOn(new Date(2026, 11, 11, 12));
const NAME = { footle: 'Footle', daily7: 'Daily 7', trail: 'Transfer Trail', top10: 'Top 10', mystery: 'Mystery Player' };
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim();
// The panel after `done` was finished, its last game being the one on screen, as App.jsx feeds it.
const panel = (done, { lost = false, layout = 'one', keys = FIVE, extra = [] } = {}) => {
  const game = done[done.length - 1];
  const score = game === 'daily7' || game === 'top10';
  return renderToStaticMarkup(React.createElement(DailyDone, {
    game, edition: 200, won: score || !lost, bucket: lost ? 0 : 3, ...(layout === 'one' ? { layout } : {}),
    card: { title: NAME[game], score: lost && !score ? null : 3, outOf: 7, verdict: 'x' },
    streak: { count: 4, label: 'daily streak', keepsOnLoss: true },
    day: { keys },
    nextUp: [...keys.filter((k) => !done.includes(k)).map((key) => ({ key, name: `Today's ${NAME[key]}`, short: NAME[key], onTap: () => {} })), ...extra],
  }));
};
const orders = (xs) => (xs.length < 2 ? [xs] : xs.flatMap((x, i) => orders([...xs.slice(0, i), ...xs.slice(i + 1)]).map((r) => [x, ...r])));
const offered = (html) => [...html.matchAll(/<span class="dd-li-n">([^<]*)<\/span>/g)].map((m) => m[1].replace(/&#x27;/g, "'"));
const dashes = (html) => ((html.match(/<span class="dd-day-bar"[^>]*>(.*?)<\/span>/) || [])[1] || '').match(/<i[^>]*>/g)?.map((i) => (i.includes('is-lost') ? 'lost' : i.includes('is-done') ? 'done' : '-')) || [];

describe('the finish panel, after each of the five in every order', () => {
  it('there are five, Mystery Player last', () => {
    expect(FIVE).toEqual(['footle', 'daily7', 'trail', 'top10', 'mystery']);
    expect(orders(FIVE)).toHaveLength(120);
  });
  it('the count, the games offered, and "All 5 done today" only when all five are done', () => {
    for (const order of orders(FIVE)) for (let n = 1; n <= 5; n++) for (const lost of [false, true]) {
      const done = order.slice(0, n); const html = panel(done, { lost }); const t = text(html); const at = `${done.join(' > ')}${lost ? ' (lost)' : ''}`;
      expect(t, at).toContain(`Today ${n} of 5`);
      const left = FIVE.filter((k) => !done.includes(k));
      if (left.length) {
        // The first is the whole name, the rest the short one, in the day's order.
        expect(offered(html), at).toEqual(left.map((k, i) => (i === 0 ? `Today's ${NAME[k]}` : NAME[k])));
        expect(t, at).not.toContain('All 5 done today');
        expect(t, at).not.toContain('Clean sweep');
      } else {
        expect(t, at).toContain('All 5 done today');
        // A lost Footle, Trail or a given-up Mystery is the last dash, in grey; a score game has no loss.
        const grey = lost && !['daily7', 'top10'].includes(order[4]);
        expect(dashes(html), at).toEqual(['done', 'done', 'done', 'done', grey ? 'lost' : 'done']);
      }
    }
  });
  it('the wide panel has the same count, and one dash per game from the left', () => {
    for (const order of [FIVE, [...FIVE].reverse(), ['mystery', 'top10', 'footle', 'trail', 'daily7']]) for (let n = 1; n <= 5; n++) {
      const done = order.slice(0, n); const html = panel(done, { layout: null });
      expect(dashes(html), done.join(' > ')).toEqual(FIVE.map((_, i) => (i < n ? 'done' : '-')));
      expect(text(html).includes('All 5 done today'), done.join(' > ')).toBe(n === 5);
    }
  });
  it('a give-up as the fifth game: all done, the last dash grey', () => {
    const html = panel(['footle', 'daily7', 'trail', 'top10', 'mystery'], { lost: true });
    expect(text(html)).toContain('All 5 done today');
    expect(dashes(html)).toEqual(['done', 'done', 'done', 'done', 'lost']);
  });
  it('a day with four games counts four, as before', () => {
    for (const keys of [['footle', 'daily7', 'trail', 'top10'], ['footle', 'daily7', 'trail', 'mystery']]) {
      expect(text(panel(keys.slice(0, 3), { keys }))).toContain('Today 3 of 4');
      expect(text(panel(keys, { keys }))).toContain('All 4 done today');
    }
  });
  it('a preview build offers Ballpark after the five and counts five', () => {
    const extra = [{ key: 'ballpark', name: "Today's Ballpark", short: 'Ballpark', onTap: () => {} }];
    expect(text(panel(FIVE, { extra }))).toContain('Today 5 of 5');
    expect(offered(panel(FIVE, { extra }))).toEqual(["Today's Ballpark"]);
    expect(text(panel(FIVE.slice(0, 2), { extra }))).toContain('Today 2 of 5');
  });
});

describe('what App.jsx hands the panel, the widget and the credit', () => {
  const services = APP.slice(APP.indexOf('const dailyDoneServices = useMemo('), APP.indexOf('const footleServices = useMemo('));
  it('the panel offers and counts the one list, Mystery with its own Continue and a give-up as done', () => {
    expect(services).toContain('const games = gamesOn();');
    for (const k of ['trail', 'top10', 'mystery']) expect(services, k).toContain(`games.includes("${k}")`);
    expect(services).toContain('if (games.includes("mystery") && !mysteryFinished(m)) {');
    expect(services).toContain('open: (m?.guesses?.length || 0) > 0');
    expect(services.indexOf('today("top10", "Top 10")')).toBeLessThan(services.indexOf('today("mystery", "Mystery Player")'));
    expect(services).toContain('day: { keys: games,');
  });
  it('the widget gets the real total and counts only those games', () => {
    const w = APP.slice(APP.indexOf('const syncDailyWidget = useCallback('), APP.indexOf('useEffect(() => { syncDailyWidget(); }'));
    expect(w).toContain('const games = gamesOn();');
    expect(w).toContain('done: games.filter((k) => finished[k]).length, total: games.length,');
    expect(w).toContain('mystery: mysteryFinished(loadMysteryResult(new Date())),');
    for (const k of FIVE) expect(w, k).toMatch(new RegExp(`\\b${k}:`));
    // Nothing native changes: it reads both numbers and prints "done/total" as text.
    const java = read('android/app/src/main/java/app/balliq/DailyWidgetProvider.java');
    expect(java).toContain('int total = p.getInt("total", 4);');
    expect(java).toContain('done + "/" + total');
    expect(java).toContain('done >= total');
  });
  it('the streak credit: Mystery is one more way to have played today, and takes no other away', () => {
    const fx = APP.match(/useEffect\(\(\) => \{\n    if \(!hydratedStreak \|\| !user\?\.id\) return;[\s\S]*?\}, \[hydratedStreak, user\?\.id\]\);/)[0].replace(/\s+/g, ' ');
    expect(fx).toContain('playedToday = ws.kind === "won" || ws.kind === "lost" || trail?.status === "won" || trail?.status === "lost" || (gamesOn().includes("top10") && loadTop10Day(ymd)?.status === "done") || mysteryFinished(loadMysteryResult(new Date()));');
    // The old rule and the new one, over every state: whatever earned the credit still does.
    const was = (f, t, live, x, m) => f || t || (live ? x : m);
    const now = (f, t, live, x, m) => f || t || (live && x) || m;
    const B = [false, true];
    for (const f of B) for (const t of B) for (const live of B) for (const x of B) for (const m of B) if (was(f, t, live, x, m)) expect(now(f, t, live, x, m)).toBe(true);
    expect([was(false, false, true, false, true), now(false, false, true, false, true)]).toEqual([false, true]);
  });
});
