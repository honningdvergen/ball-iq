#!/usr/bin/env node
// mystery-photo-flickr.mjs — Flickr searched directly (3 Dec 2026), one squad at
// a time, for players Wikimedia Commons cannot bring to the level of the
// Dembélé, Leão and Ferran Torres frames. Openverse holds only a thin slice of
// Flickr; this asks Flickr itself.
//
// This step only SEARCHES: text records, no image. One polite request at a time,
// each logged in scripts/_mystery-photo-candidates/requests.log WITH THE KEY
// REMOVED, records written to scripts/_mystery-photo-candidates/flickr/<id>.json
// in the shape mystery-photo-openverse-measure.mjs reads (SOURCE=flickr), which
// then applies the identity rules, measures the faces and makes the page.
// Only licences that allow use in the app: CC BY and CC BY-SA (2.0 and 4.0),
// CC0 and the public domain mark. Never non-commercial or no-derivatives.
//
// The key is Flickr's own (https://www.flickr.com/services/apps/create/), read
// from FLICKR_API_KEY. It is never written to any file or log.
//
//   FLICKR_API_KEY=… node scripts/mystery-photo-flickr.mjs squad manutd
//   FLICKR_API_KEY=… node scripts/mystery-photo-flickr.mjs Q1 Q2 …
//   node scripts/mystery-photo-flickr.mjs squad manutd --check     what it would send; sends nothing
//
// Players already searched are skipped. On a refusal (429) or an error the run
// stops; run it again later. Nothing here touches src/data or anything the app
// ships, and nothing here decides what goes live: Alex reviews every photo.
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from 'fs';

const DIR = 'scripts/_mystery-photo-candidates';
const OUT = `${DIR}/flickr`;
const LOG = `${DIR}/requests.log`;
const USER_AGENT = 'BallIQ-photo-candidates/1.0 (+https://balliq.app)';
const GAP_MS = 1500, PAGES = 2, PER_PAGE = 100;
// Flickr licence ids → the names the measuring step knows.
const LICENCE = { 4: ['by', '2.0'], 5: ['by-sa', '2.0'], 9: ['cc0', '1.0'], 10: ['pdm', '1.0'], 11: ['by', '4.0'], 12: ['by-sa', '4.0'] };

const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const rest = args.filter((a) => !a.startsWith('--'));
const ids = rest[0] === 'squad'
  ? readFileSync(`${DIR}/squads/${rest[1]}.txt`, 'utf8').split(/\s+/).filter(Boolean)
  : rest;
if (!ids.length) { console.error('usage: node scripts/mystery-photo-flickr.mjs squad <name> | <ids…> [--check]'); process.exit(1); }
const players = ids.map((id) => {
  const p = `${DIR}/players/${id}.json`;
  if (!existsSync(p)) { console.error(`no manifest for ${id} (${p})`); process.exit(1); }
  return [id, JSON.parse(readFileSync(p, 'utf8')).name];
});
const KEY = process.env.FLICKR_API_KEY || '';
const url = (name, page, key) => `https://api.flickr.com/services/rest/?${new URLSearchParams({
  method: 'flickr.photos.search', api_key: key, text: `"${name}"`, license: Object.keys(LICENCE).join(','),
  content_types: '0', media: 'photos', safe_search: '1', sort: 'relevance', per_page: String(PER_PAGE), page: String(page),
  extras: 'description,license,date_taken,owner_name,tags,o_dims,url_c,url_l,url_h,url_k', format: 'json', nojsoncallback: '1',
})}`;
const shown = (u) => u.replace(/api_key=[^&]*/, 'api_key=REMOVED');
const todo = players.filter(([id]) => !existsSync(`${OUT}/${id}.json`));
if (CHECK) {
  console.log(`${todo.length} of ${players.length} players to search, up to ${PAGES} requests each, ${GAP_MS / 1000} s apart, User-Agent "${USER_AGENT}"; key ${KEY ? 'set' : 'NOT set'}:`);
  for (const [id, name] of todo) console.log(`  ${id} ${name}  ${shown(url(name, 1, 'KEY'))}`);
  console.log('nothing was sent');
  process.exit(0);
}
if (!KEY) { console.error('set FLICKR_API_KEY (from https://www.flickr.com/services/apps/create/)'); process.exit(1); }
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0, sent = 0;
async function get(u, label) {
  const wait = last + GAP_MS - Date.now(); if (wait > 0) await sleep(wait);
  last = Date.now(); sent++;
  let res, status = 'no-answer', retry = '-';
  try { res = await fetch(u, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } }); status = String(res.status); retry = res.headers.get('retry-after') || '-'; } catch { /* logged below */ }
  appendFileSync(LOG, `${new Date().toISOString()} ${status} retry-after=${retry} gap=${GAP_MS} try=1 ${label} ${shown(u)}\n`);
  if (status === '429') { console.log(`Flickr refused a search (429): try again in ${Math.ceil(Number(retry) / 60) || '?'} minutes; players already searched are kept`); process.exit(3); }
  if (!res || !res.ok) { console.log(`Flickr answered ${status} for ${label}; stopping, run it again later`); process.exit(4); }
  const j = await res.json();
  if (j.stat !== 'ok') { console.log(`Flickr said "${j.message}" (code ${j.code}) for ${label}; stopping`); process.exit(5); }
  return j;
}
// The widest copy Flickr lists stands for the original's size (the original
// itself is never fetched; o_dims is there only when the owner allows it).
const dims = (r) => {
  if (r.o_width && r.o_height) return [Number(r.o_width), Number(r.o_height)];
  for (const s of ['k', 'h', 'l', 'c']) if (r[`width_${s}`]) return [Number(r[`width_${s}`]), Number(r[`height_${s}`])];
  return [null, null];
};
for (const [id, name] of todo) {
  const results = [];
  let total = null;
  for (let page = 1; page <= PAGES; page++) {
    const d = await get(url(name, page, KEY), `flickr ${name} p${page}`);
    total = Number(d.photos.total);
    for (const r of d.photos.photo || []) {
      const [lic, ver] = LICENCE[r.license] || [];
      if (!lic || !r.url_c) continue;
      const [w, h] = dims(r);
      results.push({
        id: r.id, title: r.title, description: r.description?._content || '', creator: r.ownername || null,
        creator_url: `https://www.flickr.com/people/${r.owner}/`, license: lic, license_version: ver,
        provider: 'flickr', source: 'flickr', url: r.url_c, width: w, height: h, date_taken: r.datetaken || null,
        foreign_landing_url: `https://www.flickr.com/photos/${r.owner}/${r.id}`, tags: (r.tags || '').split(' ').filter(Boolean),
      });
    }
    if (page >= Number(d.photos.pages)) break;
  }
  writeFileSync(`${OUT}/${id}.json`, `${JSON.stringify({ id, name, query: `"${name}"`, licences: 'CC BY, CC BY-SA (2.0, 4.0), CC0, public domain mark', searched: new Date().toISOString(), resultCount: total, results }, null, 1)}\n`);
  console.log(`${id} ${name}: ${results.length} records kept of ${total} found`);
}
console.log(`done: ${sent} requests sent; records in ${OUT}/`);
