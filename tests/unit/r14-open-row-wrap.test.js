import { it, expect } from 'vitest';
import { BQ_CSS } from '../../scripts/seo/quiz-widget.mjs';

// "Still open today" rows on a translated finish card (4 Dec 2026, round 14
// website crawl): the line under the game's name ended in "…" in de and nl at
// 375 and es, fr, it and id at 320. It wraps now; English rows stay 61px.
it('the open-row subtitle wraps instead of being cut', () => {
  const m = BQ_CSS.match(/\.bq-open-n i\{([^}]*)\}/);
  expect(m).toBeTruthy();
  expect(m[1]).not.toMatch(/nowrap|ellipsis/);
});
