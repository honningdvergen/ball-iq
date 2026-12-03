// Hot Streak's play screen keeps out of the History screen's class names (3 Dec 2026).
//
// The first build of the batch 3 play screen put "hs" on its wrap and called its
// score row "hs-row". Both are History's (screens/history.css: ".hs .hs-row" is a
// 52px grid of five columns), so the score was drawn in the middle of the row, and
// a global .hs-row rule in app.css would have reached History's own rows.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

describe('Hot Streak play classes', () => {
  const app = read('src/App.jsx');
  const hs = app.slice(app.indexOf('function HotStreakEngine('), app.indexOf('\nfunction ', app.indexOf('function HotStreakEngine(') + 10));
  const history = read('src/screens/history.css');
  const historyNames = new Set([...history.matchAll(/\.(hs(?:-[a-z0-9-]+)?)\b/g)].map((m) => m[1]));

  it('no class the engine draws is one of History\'s', () => {
    const drawn = new Set();
    for (const m of hs.matchAll(/className=(?:"([^"]+)"|\{`([^`]+)`\})/g)) {
      for (const c of (m[1] || m[2]).replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)) if (c) drawn.add(c);
    }
    for (const m of hs.matchAll(/"(hs-o(?: is-[a-z]+)?)"/g)) for (const c of m[1].split(' ')) drawn.add(c);
    expect(drawn.has('hot')).toBe(true);
    expect(drawn.has('hs-meta')).toBe(true);
    const clash = [...drawn].filter((c) => historyNames.has(c));
    expect(clash).toEqual([]);
  });

  it('app.css styles no History class at the top level', () => {
    const css = read('src/app.css');
    for (const name of historyNames) {
      expect(css, name).not.toMatch(new RegExp(`(^|[},\\s])\\.${name}(?![a-z0-9-])`, 'm'));
    }
  });
});
