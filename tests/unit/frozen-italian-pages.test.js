// The two Italian club pages that still win in Google are frozen (19 Dec 2026,
// Alex + ChatGPT): scripts/gen-seo-pages.mjs copies these files over its own
// output, so shared shell or quiz-engine changes cannot touch them.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';

const PAGES = ['juventus', 'ac-milan'];

describe('frozen Italian club pages', () => {
  const gen = readFileSync('scripts/gen-seo-pages.mjs', 'utf8');
  it('the generator lists both and copies them before the sitemap is built', () => {
    expect(gen).toMatch(/const FROZEN_PAGES = \['it\/quiz\/juventus', 'it\/quiz\/ac-milan'\]/);
    expect(gen.indexOf('for (const rel of FROZEN_PAGES)')).toBeLessThan(gen.indexOf('const sitemapUrls = buildSitemap('));
  });
  for (const slug of PAGES) {
    it(`${slug}: a whole, indexable Italian page with its own canonical`, () => {
      const html = readFileSync(`scripts/seo/frozen/it/quiz/${slug}/index.html`, 'utf8');
      expect(html.length).toBeGreaterThan(100_000);
      expect(html).toMatch(/<html lang="it"/);
      expect(html).toContain(`<link rel="canonical" href="https://balliq.app/it/quiz/${slug}/"`);
      expect(html).not.toMatch(/<meta name="robots" content="[^"]*noindex/);
      expect(html.trimEnd().endsWith('</html>')).toBe(true);
    });
  }
});
