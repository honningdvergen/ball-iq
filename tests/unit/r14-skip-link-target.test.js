import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * Skip links (4 Dec 2026, round 14 website crawl). Every static page opens
 * with "Skip to content" pointing at #main. /football-grid/ and /partners/
 * rendered a bare <main>, and the front door's static head pointed at a #main
 * the React page never rendered, so the link went nowhere on all three.
 */
const gen = fs.readFileSync(new URL('../../scripts/gen-seo-pages.mjs', import.meta.url), 'utf8');
const front = fs.readFileSync(new URL('../../src/marketing/FrontDoor.jsx', import.meta.url), 'utf8');

describe('skip link target', () => {
  it('every page template main carries id="main"', () => {
    expect(gen.match(/^<main(?![^>]*id="main")[^>]*>/gm) || []).toEqual([]);
  });
  it('the front door main carries id="main"', () => {
    expect(front).toMatch(/<main className="fd-w" id="main">/);
  });
});
