// One back arrow (30 Nov 2026). About thirty back buttons printed a typed "←",
// which each phone drew in its own system font, beside screens that drew
// lucide's icon. They all use components/BackArrow.jsx now, and each button
// keeps the accessible name it had, because the icon has none.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import BackArrow from '../../src/components/BackArrow.jsx';

const SRC = fileURLToPath(new URL('../../src', import.meta.url));
const files = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : p.endsWith('.jsx') ? [p] : [];
});
const ALL = files(SRC).map((p) => [p.slice(SRC.length + 1), readFileSync(p, 'utf8')]);

describe('one back arrow', () => {
  it('is the quiz picker\'s: lucide\'s arrow-left, 18, stroke 2.25, hidden from screen readers', () => {
    const html = renderToStaticMarkup(React.createElement(BackArrow));
    expect(html).toMatch(/^<svg[^>]*width="18" height="18"[^>]*stroke="currentColor" stroke-width="2\.25"[^>]*class="lucide lucide-arrow-left" aria-hidden="true">/);
    const picker = ALL.find(([f]) => f === 'screens/QuizScreen.jsx')[1];
    expect(picker.match(/<ArrowLeft size=\{18\} strokeWidth=\{2\.25\} aria-hidden="true" \/><\/button>/g)).toHaveLength(2);
  });
  it('no button holds a typed arrow alone, on one line or on its own', () => {
    for (const [f, s] of ALL) expect(s, f).not.toMatch(/>\s*←\s*<\/button>/);
  });
  it('every button that draws it has an accessible name', () => {
    let n = 0;
    for (const [f, s] of ALL) {
      for (const m of s.matchAll(/<BackArrow \/>\s*<\/button>/g)) {
        const tag = s.slice(s.lastIndexOf('<button', m.index), m.index);
        expect(tag, f).toMatch(/aria-label=(\{|")/);
        n++;
      }
    }
    // the shared game header's is one more and Draft's own one less (30 Nov 2026); the lobby's
    // connecting screen one more, the Daily 7 review's own one less, now on the shared header, and
    // the Top 10 library's own one less: it draws the shared header (2 Dec 2026)
    // INTENDED CHANGE, 3 Dec 2026 (errors kit, design batch 5p): Top 10's failure screen is its own
    // branch now (the state card), apart from the "soon" screen, so its back arrow is one more
    expect(n).toBe(33);
  });
});
