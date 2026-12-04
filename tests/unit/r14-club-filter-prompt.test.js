import { it, expect } from 'vitest';
import fs from 'node:fs';

// /quiz/clubs/ filter (4 Dec 2026, round 14 website crawl): "Type to filter
// clubs: name, code or league…" needed 332px in 275px at 375, so it was cut.
// The prompt is now 168-179px; the full sentence stays the field's name.
it('the club filter prompt is short, and its full sentence is the field name', () => {
  const gen = fs.readFileSync(new URL('../../scripts/gen-seo-pages.mjs', import.meta.url), 'utf8');
  const m = gen.match(/<input id="cdq" type="search" placeholder="([^"]+)" aria-label="([^"]+)"/);
  expect(m).toBeTruthy();
  expect(m[1].length).toBeLessThanOrEqual(26);
  expect(m[2]).toMatch(/name, code or league/);
});
