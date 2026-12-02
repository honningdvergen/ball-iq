import { describe, it, expect } from 'vitest';
import { noindexHtml } from '../../scripts/seo/prune.mjs';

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
