// The last bar fills (motion batch E, item 23; Alex, 14 Dec 2026: "Yes, all five").
// On a fresh finish that completes the day, the dash just earned on the finish panel's day bar
// grows in from the left, once. Never on a Review or a reopen (the host's `fresh`), never on a
// finish that leaves games open, never on an old puzzle. Reduce Motion: no movement.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DailyDone } from '../../src/components/DailyDone.jsx';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const KEYS = ['footle', 'daily7', 'trail', 'top10'];
const panel = (done, { fresh = true, lost = false, isArchive = false } = {}) => {
  const game = done[done.length - 1];
  return renderToStaticMarkup(React.createElement(DailyDone, {
    game, edition: 200, won: !lost, bucket: 3, layout: 'one', fresh, isArchive,
    card: { title: game, score: 3, outOf: 7, verdict: 'x' },
    streak: { count: 4, label: 'daily streak', keepsOnLoss: true },
    day: { keys: KEYS },
    nextUp: KEYS.filter((k) => !done.includes(k)).map((key) => ({ key, name: key, onTap: () => {} })),
  }));
};
const dashes = (html) => ((html.match(/<span class="dd-day-bar"[^>]*>(.*?)<\/span>/) || [])[1] || '').match(/<i[^>]*>/g) || [];

describe('the last bar fills', () => {
  it('a fresh finish that completes the day: only the dash it earned, the last one, is new', () => {
    const d = dashes(panel(KEYS));
    expect(d).toHaveLength(4);
    expect(d.map((i) => i.includes('is-new'))).toEqual([false, false, false, true]);
    expect(d[3]).toContain('is-done');
  });
  it('a lost last game fills its grey dash the same way', () => {
    const d = dashes(panel(['daily7', 'trail', 'top10', 'footle'], { lost: true }));
    expect(d[3]).toMatch(/is-lost is-new/);
  });
  it('not on a Review or a reopen, not with games left, not on an old puzzle', () => {
    expect(panel(KEYS, { fresh: false })).not.toContain('is-new');
    expect(panel(KEYS.slice(0, 3))).not.toContain('is-new');
    expect(panel(KEYS, { isArchive: true })).not.toContain('is-new');
  });
  it('300ms, from the left, the house ease-out, after its group; none under Reduce Motion; Footle holds it', () => {
    const css = read('src/components/dailyDone.css');
    expect(css).toMatch(/\.dd-li\.is-sweep \.dd-day-bar i\.is-new\{transform-origin:left center;animation:dd-dash \.3s cubic-bezier\(0\.22,1,0\.36,1\) both;animation-delay:calc\(var\(--i, 0\) \* 90ms \+ 260ms\);\}/);
    expect(css).toMatch(/@keyframes dd-dash\{from\{transform:scaleX\(0\);\}to\{transform:scaleX\(1\);\}\}/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\{\.dd-li\.is-sweep \.dd-day-bar i\.is-new\{animation:none;\}\}/);
    expect(read('src/games/footle.css')).toMatch(/\.wd-screen\[data-landing\] \.dd-day-bar i\.is-new\{animation-play-state:paused;\}|\.wd-screen\[data-landing\] \.dd-g,\.wd-screen\[data-landing\] \.dd-day-bar i\.is-new\{animation-play-state:paused;\}/);
  });
  it('each daily host says whether its finish is fresh', () => {
    expect(read('src/games/FootballWordle.jsx')).toMatch(/fresh=\{!wasFinishedAtMount\.current\}/);
    expect(read('src/screens/TransferTrail.jsx')).toMatch(/fresh=\{!finishedBefore\(savedAtMount\.current\.status\)\}/);
    expect(read('src/screens/Top10.jsx')).toMatch(/fresh=\{!reopened\.current\}/);
    expect(read('src/screens/MysteryPlayer.jsx')).toMatch(/fresh=\{!doneAtMount\}/);
    expect(read('src/screens/ResultsScreen.jsx')).toMatch(/<DailyDone game="daily7" fresh /);
  });
});
