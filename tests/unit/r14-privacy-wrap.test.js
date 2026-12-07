import { it, expect } from 'vitest';
import fs from 'node:fs';

// /privacy.html at 320 wide (4 Dec 2026): the bare policies.google.com link
// ran 6px past the screen and the page scrolled sideways. Links may break.
it('privacy page links can wrap', () => {
  const html = fs.readFileSync(new URL('../../public/privacy.html', import.meta.url), 'utf8');
  expect(html).toMatch(/\ba \{[^}]*overflow-wrap: anywhere/);
});
