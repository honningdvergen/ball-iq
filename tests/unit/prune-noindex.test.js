import { describe, it, expect } from 'vitest';
import { noindexHtml, PRUNED, prunedOn } from '../../scripts/seo/prune.mjs';

// 2 Dec 2026: pruned pages are noindex for Google only, so Bing and Copilot keep citing them.
describe('noindexHtml (Google-only noindex for pruned pages)', () => {
  const page = '<html><head><meta name="robots" content="max-image-preview:large" />\n<title>x</title></head><body></body></html>';
  it('adds a googlebot noindex and keeps the robots meta', () => {
    const out = noindexHtml(page);
    expect(out).toContain('<meta name="googlebot" content="noindex, follow" />');
    expect(out).toContain('<meta name="robots" content="max-image-preview:large" />');
    expect(out).not.toMatch(/name="robots" content="[^"]*noindex/);
  });
  it('removes a robots noindex so it cannot hide the page from Bing', () => {
    const out = noindexHtml('<head><meta name="robots" content="noindex, follow" />\n</head>');
    expect(out).not.toMatch(/name="robots"[^>]*noindex/);
    expect(out.match(/name="googlebot"/g)).toHaveLength(1);
  });
  it('is idempotent', () => {
    const once = noindexHtml(page);
    expect(noindexHtml(once)).toBe(once);
  });
});

// 10 Dec 2026: /football-quiz/ canonicals to /quiz/ (pruned 2 Dec) and lists the same club links.
describe('the football quiz hub is pruned with its own date', () => {
  it('is in PRUNED and carries 10 Dec, while the 2 Dec and older sections keep theirs', () => {
    expect(PRUNED.has('/football-quiz/')).toBe(true);
    expect(prunedOn('/football-quiz/')).toBe('2026-12-10');
    expect(prunedOn('/quiz/')).toBe('2026-12-02');
    expect(prunedOn('/nl/quiz/feyenoord/')).toBe('2026-12-02');
    expect(prunedOn('/xi/')).not.toBe('2026-12-10');
  });
});
