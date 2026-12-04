import { it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * Static page menu (4 Dec 2026, round 14 website crawl). iOS sends no click
 * for a tap on plain text, so a tap on a paragraph on /about/ left the open
 * menu open in WebKit. The menu now also closes on pointerup outside it, and
 * the click that may follow is still swallowed, so a tap on a link or an
 * answer under the menu only closes the menu (measured in WebKit and Chromium).
 */
it('closes the open menu on pointerup outside it', () => {
  const shell = fs.readFileSync(new URL('../../scripts/seo/shell.mjs', import.meta.url), 'utf8');
  expect(shell).toMatch(/addEventListener\('pointerup',function\(e\)\{if\(n\.classList\.contains\('is-open'\)&&outM\(e\.target\)\)\{mSw=Date\.now\(\)\+\d+;setM\(false\);\}\},true\)/);
  expect(shell).toMatch(/Date\.now\(\)<mSw\)&&outM\(e\.target\)\)\{e\.preventDefault\(\);e\.stopPropagation\(\)/);
});
