import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * /#clubs from a static page (4 Dec 2026, round 14 website crawl). 650 links
 * point there, but the front door renders after the browser has looked for
 * the anchor, so a cold load stayed at the top with the clubs 845px down
 * (375x667, WebKit and Chromium). After: the section's top lands at 72px.
 */
const front = fs.readFileSync(new URL('../../src/marketing/FrontDoor.jsx', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../../src/design/front.css', import.meta.url), 'utf8');

describe('front door hash landing', () => {
  it('scrolls to the element the hash names once it has rendered', () => {
    expect(front).toMatch(/window\.location\.hash\.slice\(1\)/);
    expect(front).toMatch(/document\.getElementById\(id\)/);
    expect(front).toMatch(/el\.scrollIntoView\(\{ block: 'start' \}\)/);
  });
  it('keeps a named section clear of the sticky header', () => {
    expect(css).toMatch(/\.fd-sec\[id\]\{scroll-margin-top:72px\}/);
  });
});
