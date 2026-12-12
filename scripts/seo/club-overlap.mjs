#!/usr/bin/env node
// club-overlap.mjs — how alike are two built club pages, with the names masked?
//
// WHY (7 Dec 2026). On 2 Dec every templated quiz page left Google after a
// Search Central expert called them "the same template with a different club
// name". A page comes back only if it reads as its own page, so this measures
// exactly that: the visible text of each page's <main>, every club name and
// nickname masked to one token, cut into 5-word shingles, compared pairwise.
//
// Two numbers per pair:
//   whole  — all of <main>, questions included (questions differ by nature,
//            so this is always low and proves little on its own)
//   frame  — <main> WITHOUT the quiz, the answer list and the related-quiz tiles:
//            the hero, the club's own sections, the prose, the FAQ. This is the
//            "template" the expert meant; it is the number that matters.
// Reported as Jaccard (shared / union of shingles), in percent.
//
// Usage: node scripts/seo/club-overlap.mjs arsenal liverpool chelsea ...
//        (reads dist/quiz/<slug>/index.html, so run after a build)
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const slugs = process.argv.slice(2);
if (slugs.length < 2) { console.error('give two or more slugs'); process.exit(2); }

// Every name a page uses for its own club or the others in the wave.
const NAMES = [
  'Manchester City', 'Man City', 'Manchester United', 'Real Madrid', 'Los Blancos', 'Madrid',
  'Barcelona', 'Barça', 'Barca', 'Blaugrana', 'Arsenal', 'Gunners', 'Liverpool', 'Reds',
  'Chelsea', 'Blues', 'City', 'Citizens', 'Merengues',
];
const mask = (t) => NAMES.reduce((s, n) => s.split(n).join('CLUB'), t);

function textOf(html, { frame }) {
  let m = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  m = m.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ');
  if (frame) {
    // the quiz widget, the answer list and the tiles are per-club question
    // text or navigation; the frame is everything else.
    m = m.replace(/<section[^>]*id="answers"[\s\S]*?<\/section>/g, ' ');
    m = m.replace(/<ol class="bq-list"[\s\S]*?<\/ol>/g, ' ');
    m = m.replace(/<div class="tiles"[\s\S]*?<p class="tiles-all">/g, ' ');
  }
  return mask(m.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' '))
    .toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
const shingles = (t, k = 5) => {
  const w = t.split(' '); const s = new Set();
  for (let i = 0; i + k <= w.length; i++) s.add(w.slice(i, i + k).join(' '));
  return s;
};
const jac = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return (100 * n) / (a.size + b.size - n || 1); };

// The page's outline: its h2/h3 headings in order, names masked. Identical
// outlines are the visible half of "the same template".
const outline = (html) => [...html.slice(html.indexOf('<main'), html.indexOf('</main>'))
  .matchAll(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/g)]
  .map((m) => mask(m[1].replace(/<[^>]+>/g, '')).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim());
// Whole sentences (8+ words) of the frame that appear on both pages.
const sentences = (t) => new Set(t.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => x.split(' ').length >= 8));
const pages = Object.fromEntries(slugs.map((s) => {
  const html = readFileSync(resolve(ROOT, 'dist', 'quiz', s, 'index.html'), 'utf8');
  let main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  const raw = mask(main.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ')).replace(/\s+/g, ' ');
  return [s, { whole: shingles(textOf(html, { frame: false })), frame: shingles(textOf(html, { frame: true })), outline: outline(html), sent: sentences(raw) }];
}));
const rows = [];
for (let i = 0; i < slugs.length; i++) for (let j = i + 1; j < slugs.length; j++) {
  const a = pages[slugs[i]], b = pages[slugs[j]];
  const ob = new Set(b.outline);
  const sameHeads = a.outline.filter((h) => ob.has(h)).length;
  let sameSent = 0; for (const x of a.sent) if (b.sent.has(x)) sameSent++;
  rows.push({ pair: `${slugs[i]} / ${slugs[j]}`, whole: jac(a.whole, b.whole), frame: jac(a.frame, b.frame),
    heads: `${sameHeads}/${Math.max(a.outline.length, b.outline.length)}`, sameSent });
}
rows.sort((x, y) => y.frame - x.frame);
for (const r of rows) console.log(`${r.pair.padEnd(34)} whole ${r.whole.toFixed(1).padStart(5)}%   frame ${r.frame.toFixed(1).padStart(5)}%   same headings ${r.heads.padStart(5)}   shared sentences ${r.sameSent}`);
if (process.env.SHOW) for (const s of slugs) console.log(s, pages[s].outline);
const max = Math.max(...rows.map((r) => r.frame));
const mean = rows.reduce((s, r) => s + r.frame, 0) / rows.length;
console.log(`frame overlap: max ${max.toFixed(1)}%, mean ${mean.toFixed(1)}%`);
if (process.env.MAX_FRAME && max > Number(process.env.MAX_FRAME)) process.exit(1);

// ── Sample check (7 Dec 2026): the template removed, does each page still say
// something of its own? Sentences of the whole <main> (questions included),
// subject masked; sentences on 80% or more of the pages are the shared
// template and are removed. Own share = words left / all words (target 40%+).
// Then 5-word similarity of what is left, pairwise (review at 0.60, merge at 0.80).
{
  const sentOf = (s) => {
    const html = readFileSync(resolve(ROOT, 'dist', 'quiz', s, 'index.html'), 'utf8');
    const m = html.slice(html.indexOf('<main'), html.indexOf('</main>'))
      .replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ')
      .replace(/<\/(p|li|h[1-6]|dt|dd|td|th|summary|div|span|b|a)>/g, '$&. ');
    const t = mask(m.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ')).toLowerCase();
    return t.split(/(?<!\d)[.!?]+(?!\d)\s*/).map((x) => x.replace(/[^a-z0-9. ]+/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  };
  const S = Object.fromEntries(slugs.map((s) => [s, sentOf(s)]));
  const freq = new Map();
  for (const s of slugs) for (const x of new Set(S[s])) freq.set(x, (freq.get(x) || 0) + 1);
  const cut = Math.ceil(0.8 * slugs.length);
  const shared = [...freq].filter(([, n]) => n >= cut).map(([x]) => x);
  const sharedSet = new Set(shared);
  const words = (arr) => arr.join(' ').split(' ').filter(Boolean);
  const left = {};
  console.log('\nSample check: own share of each page, template sentences removed');
  for (const s of slugs) {
    const all = words(S[s]).length; const rest = S[s].filter((x) => !sharedSet.has(x)); left[s] = rest.join(' ');
    console.log(`${s.padEnd(18)} words ${String(all).padStart(6)}  own ${String(words(rest).length).padStart(6)}  own share ${(100 * words(rest).length / all).toFixed(1)}%`);
  }
  const sh = (t) => shingles(t);
  let worst = 0;
  for (let i = 0; i < slugs.length; i++) for (let j = i + 1; j < slugs.length; j++) {
    const v = jac(sh(left[slugs[i]]), sh(left[slugs[j]])) / 100; worst = Math.max(worst, v);
  }
  console.log(`highest pairwise similarity after removing the template: ${worst.toFixed(2)}`);
  console.log(`template sentences removed (${shared.length}):`);
  for (const x of shared) console.log('  - ' + x.split(' ').slice(0, 8).join(' '));
}
