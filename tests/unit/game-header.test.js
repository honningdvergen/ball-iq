// 30 Nov 2026: the one header of a game (components/GameHeader.jsx; drawings in
// ball-iq-audit 2026-11-30/app-pass/header/). What each game puts in it is held
// by the goldens and the game's own tests; here is the shape itself.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import GameHeader, { GameLine } from '../../src/components/GameHeader.jsx';

const h = React.createElement;
const read = (f) => readFileSync(fileURLToPath(new URL(`../../src/${f}`, import.meta.url)), 'utf8');
const html = (el) => renderToStaticMarkup(el);
const css = read('app.css');

describe('the shared game header', () => {
  it('a named back tile with the app\'s arrow, the name, the line, the slot, in that order', () => {
    const out = html(h(GameHeader, { title: 'Top 10', onBack: () => {}, slot: h('i', null, 'slot') }, h(GameLine, { no: 50, text: 'Name all ten' })));
    expect(out).toMatch(/^<div class="gh"><button type="button" class="gh-tile" aria-label="Back"><svg[^>]*width="18"[^>]*stroke-width="2\.25"[^>]*lucide-arrow-left"[^>]*aria-hidden="true">.*?<\/svg><\/button><div class="gh-t"><div class="gh-name">Top 10<\/div><div class="gh-sub">.*<\/div><\/div><i>slot<\/i><\/div>$/);
  });
  it('no back behaviour, no tile; a finished game says so with one class', () => {
    expect(html(h(GameHeader, { title: 'Draft' }))).toBe('<div class="gh"><div class="gh-t"><div class="gh-name">Draft</div></div></div>');
    expect(html(h(GameHeader, { title: 'Draft', over: true }))).toContain('<div class="gh is-over">');
  });
  it('the name is never a heading: the app has the screen\'s one h1, and Ballpark\'s is its question', () => {
    expect(read('components/GameHeader.jsx').replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/<h\d/);
  });
  it('the line: the number first, and the dot rides with the piece that can go', () => {
    expect(html(h(GameLine, { no: 50, text: 'Name all ten' }))).toBe('<div class="gh-sub"><span class="gh-p">No. 50</span><span class="gh-p"> · Name all ten</span></div>');
    expect(html(h(GameLine, { no: 46, text: 'Spin 1 of 11', keepText: true }))).toBe('<div class="gh-sub is-text"><span class="gh-p">No. 46 · </span><span class="gh-p">Spin 1 of 11</span></div>');
    // one piece alone never carries a dot
    expect(html(h(GameLine, { no: 1204 }))).toBe('<div class="gh-sub"><span class="gh-p">No. 1204</span></div>');
    expect(html(h(GameLine, { text: 'Name all ten' }))).toBe('<div class="gh-sub"><span class="gh-p">Name all ten</span></div>');
    expect(html(h(GameLine, { no: 0, text: 'Practice board', keepText: true }))).toBe('<div class="gh-sub is-text"><span class="gh-p">Practice board</span></div>');
    expect(html(h(GameLine, { no: 120, sr: 'Whose career is this?' }))).toBe('<div class="gh-sub"><span class="gh-p">No. 120</span><span class="sr-only">Whose career is this?</span></div>');
  });
  it('a Stitch-up\'s line is a sentence with a name in it: it wraps, is never cut, and moves nothing beside it', () => {
    expect(html(h(GameHeader, { title: 'Stitch-up', tall: true }))).toContain('<div class="gh is-tall">');
    expect(css).toContain('.gh.is-tall{align-items:flex-start;padding-bottom:0;}');
    expect(css).toContain('.gh.is-tall .gh-t{box-sizing:border-box;min-height:52px;padding-bottom:6px;}');
    expect(css).toContain('.gh.is-tall .gh-t + *{display:flex;align-items:center;height:44px;}');
    expect(css).toContain('.gh.is-tall .gh-p{white-space:normal;overflow:visible;overflow-wrap:break-word;}');
    const users = ['MysteryPlayer', 'Top10', 'Ballpark', 'TransferTrail', 'Draft'].filter((f) => / tall=\{/.test(read(`screens/${f}.jsx`)));
    expect(users).toEqual(['TransferTrail']);
    expect(read('screens/TransferTrail.jsx')).toContain('tall={!!stitch}');
  });
  it('44 high: 24 + 3 + 17 beside the 44 tile, and the line is one line', () => {
    expect(css).toMatch(/\.gh\{display:flex;align-items:center;gap:12px;padding:8px 0;\}/);
    expect(css).toMatch(/\.gh-tile\{[^}]*width:44px;height:44px;[^}]*border:0;border-radius:14px;background:var\(--s1\);color:var\(--t2\);/);
    expect(css).toMatch(/\.gh-name\{font-size:20px;line-height:24px;font-weight:800;/);
    // 17 at 100%, one line (1lh) at any text size: Larger Text, 2 Dec 2026.
    expect(css).toMatch(/\.gh-sub\{display:flex;flex-wrap:wrap;align-content:flex-start;[^}]*height:17px;height:1lh;margin-top:3px;font-size:13\.5px;line-height:17px;font-weight:500;[^}]*overflow:hidden;\}/);
    expect(css).toContain('.gh-sub.is-text{align-content:flex-end;}');
  });
  it('a mate\'s score to beat stands 6 under the name, and what is beside the name does not move', () => {
    expect(css).toContain('.gh .ch-line{margin-top:6px;}');
    expect(css).toContain('.gh > .gh-tile{align-self:flex-start;}');
    expect(css).toContain('.gh-mid{flex:none;align-self:flex-start;display:flex;align-items:center;height:44px;}');
    expect(read('screens/TransferTrail.jsx')).toMatch(/<div className="gh-mid">\s*<span role="status" className="sr-only">/);
    // No :has() for it (old Android WebViews), and nothing on the chip itself: Footle draws the same one.
    expect(css.slice(css.indexOf('THE SHARED GAME HEADER')).replace(/\/\*[\s\S]*?\*\//g, '')).not.toContain(':has(');
    expect(read('components/ChallengeBanner.jsx').replace(/^\/\/.*$/gm, '')).not.toMatch(/margin/);
  });
  it('the arrow is the app\'s one back arrow', () => {
    expect(read('components/GameHeader.jsx')).toContain('<BackArrow />');
  });
});
