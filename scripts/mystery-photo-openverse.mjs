#!/usr/bin/env node
// mystery-photo-openverse.mjs — the Openverse test (3 Dec 2026): does Openverse
// (which gathers openly licensed photos from Flickr and other sources) hold
// frames at the level of the Dembélé, Leão and Ferran Torres photos for players
// Wikimedia Commons cannot bring there?
//
// This step only SEARCHES: one polite request at a time, text records only (no
// image is fetched), written to scripts/_mystery-photo-candidates/openverse/<id>.json
// and logged in scripts/_mystery-photo-candidates/requests.log. Measuring faces
// and the page are a separate step. Nothing here touches src/data or anything
// the app ships, and nothing here decides what goes live: Alex reviews every photo.
//
// Openverse allows 1,000 searches a day per address without a key (100 a minute).
// On a refusal (429) the run stops and says when to try again; run it again then:
// players already searched are skipped.
//
//   node scripts/mystery-photo-openverse.mjs            the test list (9 players)
//   node scripts/mystery-photo-openverse.mjs Q1 Q2 …     these players
//   node scripts/mystery-photo-openverse.mjs --check     what it would send; sends nothing
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from 'fs';

const DIR = 'scripts/_mystery-photo-candidates';
const OUT = `${DIR}/openverse`;
const LOG = `${DIR}/requests.log`;
const USER_AGENT = 'BallIQ-photo-candidates/1.0 (+https://balliq.app)';
const GAP_MS = 2000, PAGES = 2, PAGE_SIZE = 20;
// Players without a frame at the top level on Commons (3 Dec): six playing now, three retired.
const TEST = ['Q142794', 'Q1912', 'Q26932598', 'Q94699949', 'Q108111889', 'Q13014035', 'Q1835', 'Q45901', 'Q10520'];

const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const asked = args.filter((a) => !a.startsWith('--'));
const ids = asked.length ? asked : TEST;
const players = new Map();
for (const f of ids) {
  const p = `${DIR}/players/${f}.json`;
  if (!existsSync(p)) { console.error(`no manifest for ${f} (${p})`); process.exit(1); }
  const m = JSON.parse(readFileSync(p, 'utf8'));
  players.set(f, m.name);
}
const url = (name, page) => `https://api.openverse.org/v1/images/?${new URLSearchParams({ q: `"${name}"`, license: 'by,by-sa,cc0,pdm', category: 'photograph', mature: 'false', page_size: String(PAGE_SIZE), page: String(page) })}`;
const todo = [...players].filter(([id]) => !existsSync(`${OUT}/${id}.json`));
if (CHECK) {
  console.log(`${todo.length} of ${players.size} players to search, up to ${PAGES} requests each, ${GAP_MS / 1000} s apart, User-Agent "${USER_AGENT}":`);
  for (const [id, name] of todo) console.log(`  ${id} ${name}  ${url(name, 1)}`);
  console.log('nothing was sent');
  process.exit(0);
}
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0, sent = 0;
async function get(u, label) {
  const wait = last + GAP_MS - Date.now(); if (wait > 0) await sleep(wait);
  last = Date.now(); sent++;
  let res, status = 'no-answer', retry = '-';
  try { res = await fetch(u, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } }); status = String(res.status); retry = res.headers.get('retry-after') || '-'; } catch { /* logged below */ }
  appendFileSync(LOG, `${new Date().toISOString()} ${status} retry-after=${retry} gap=${GAP_MS} try=1 ${label} ${u}\n`);
  if (status === '429') { console.log(`Openverse refused a search (429): try again in ${Math.ceil(Number(retry) / 60) || '?'} minutes; players already searched are kept`); process.exit(3); }
  if (!res || !res.ok) { console.log(`Openverse answered ${status} for ${label}; stopping, run it again later`); process.exit(4); }
  return res.json();
}
const KEEP = ['id', 'title', 'creator', 'creator_url', 'license', 'license_version', 'license_url', 'provider', 'source', 'url', 'thumbnail', 'width', 'height', 'filetype', 'foreign_landing_url', 'tags', 'attribution'];
for (const [id, name] of todo) {
  const results = [];
  let count = null;
  for (let page = 1; page <= PAGES; page++) {
    const d = await get(url(name, page), `openverse ${name} p${page}`);
    count = d.result_count;
    for (const r of d.results || []) results.push(Object.fromEntries(KEEP.map((k) => [k, k === 'tags' ? (r.tags || []).map((t) => t.name) : r[k] ?? null])));
    if (!d.page_count || page >= d.page_count) break;
  }
  writeFileSync(`${OUT}/${id}.json`, `${JSON.stringify({ id, name, query: `"${name}"`, licences: 'by,by-sa,cc0,pdm', searched: new Date().toISOString(), resultCount: count, results }, null, 1)}\n`);
  console.log(`${id} ${name}: ${results.length} records kept of ${count} found`);
}
console.log(`done: ${sent} requests sent; records in ${OUT}/`);
