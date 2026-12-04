import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { shellFooter } from '../../scripts/seo/shell.mjs';

/**
 * Footer (4 Dec 2026, round 14 website crawl). "Football quiz" and "Clubs by
 * league" appeared twice on every page, under both Quizzes and Discover.
 * Quizzes keeps them; the footer's Discover leaves them out. Same on the
 * React front door.
 */
const labels = (html) => [...html.matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
const repeats = (list) => list.filter((x, i) => list.indexOf(x) !== i);

describe('footer link labels', () => {
  it('no label appears twice in the static footer, in any language', () => {
    for (const lang of ['en', 'es', 'de', 'fr', 'it', 'pt', 'nl', 'tr', 'id']) {
      expect(repeats(labels(shellFooter({ base: '', appStore: '', playStore: '' }, lang))), lang).toEqual([]);
    }
  });
  it('the front door footer filters Discover the same way', () => {
    const src = fs.readFileSync(new URL('../../src/marketing/FrontDoor.jsx', import.meta.url), 'utf8');
    expect(src).toContain('DISCOVER.filter(([, h]) => !FOOT_QUIZ_LINKS.has(h))');
  });
});
