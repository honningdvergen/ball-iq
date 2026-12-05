#!/usr/bin/env node
// mystery-photo-openverse-faces.mjs — the Openverse test's second step (3 Dec
// 2026): measure the faces in the records mystery-photo-openverse.mjs found, on
// the Mac, with Apple Vision (scripts/facebox/portrait.swift), through pass 3's
// own judge() and headCrop, unchanged, then hold each clean frame against the
// owner's bar (TOP in mystery-photo-candidates.mjs: the level of the Dembélé,
// Leão and Ferran Torres frames).
//
//   swiftc -O -o <dir>/portrait scripts/facebox/portrait.swift
//   PORTRAIT=<dir>/portrait node scripts/mystery-photo-openverse-faces.mjs [ids…]
//     KEEP=<dir>   also keep each fetched picture there (out of git), to look at
//     OUTSIDE_NAME_RULE=1  take Openverse's search match as naming him (his name
//                  is then put in the empty description), for records whose
//                  title and tags do not name him; written to faces-outside-name-rule.json,
//                  never to faces.json. A look past the rule, for the owner's eye only.
//
// What differs from a Commons candidate, and is said in the output:
//   · Openverse gives a title, tags, a creator and a licence; no description
//     and no date. The title and tags stand in for the file name, description
//     and categories, so the same name, art and scene words strike.
//   · the picture measured is the largest Openverse links to (Flickr's 1024 px
//     "_b"); the original may be larger. A face too small at 1024 px is given
//     the original width it would need (TOP.faceOrigPx), not struck.
//   · no date, so a player still playing cannot show a 2022-or-later frame:
//     "undated" is a reason he is not at the top level, until the page says when.
// One picture at a time, 1.5 s apart, each fetch a line in requests.log; the
// pictures are measured and deleted (unless KEEP). Nothing here touches the app,
// and nothing decides what goes live: the owner reviews every picture.
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync, readdirSync, mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { withCareerFixes } from '../src/lib/mysteryCareer.js';
import { headCrop } from '../src/lib/photoCrop.js';
import { photoPass, sleep } from './lib/mystery-photo-rules.mjs';

const DIR = 'scripts/_mystery-photo-candidates';
const OV = `${DIR}/openverse`;
const LOG = `${DIR}/requests.log`;
const OUTSIDE = process.env.OUTSIDE_NAME_RULE === '1';
const OUTFILE = OUTSIDE ? `${OV}/faces-outside-name-rule.json` : `${OV}/faces.json`;
const USER_AGENT = 'BallIQ-photo-candidates/1.0 (+https://balliq.app)';
const GAP_MS = 1500;
// The owner's bar, as mystery-photo-candidates.mjs states it (TOP).
const TOP = { yaw: 18, pitch: 10, sharp: 1000, faceOrigPx: 600, recentFrom: 2022 };
const PORTRAIT = process.env.PORTRAIT;
if (!PORTRAIT || !existsSync(PORTRAIT)) { console.error('set PORTRAIT to the built portrait tool (swiftc -O -o <dir>/portrait scripts/facebox/portrait.swift)'); process.exit(1); }
const KEEP = process.env.KEEP || null;
if (KEEP) mkdirSync(KEEP, { recursive: true });

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const pool = read('src/data/mysteryPool.json');
const careers = withCareerFixes(read('src/data/mysteryCareers.json'), read('src/data/mysteryCareerFixes.json'));
const byId = new Map(pool.map((p) => [p.id, p]));

const asked = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const ids = asked.length ? asked : readdirSync(OV).filter((f) => /^Q\d+\.json$/.test(f)).map((f) => f.replace('.json', ''));

let last = 0, sent = 0;
const fileOf = new Map(); // url -> record id, for KEEP
async function get(url, label, binary) {
  const wait = last + GAP_MS - Date.now(); if (wait > 0) await sleep(wait);
  last = Date.now(); sent++;
  let r = null, status = 'no-answer';
  try { r = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: binary ? '*/*' : 'application/json' }, signal: AbortSignal.timeout(60000) }); status = String(r.status); } catch { /* logged */ }
  appendFileSync(LOG, `${new Date().toISOString()} ${status} retry-after=${r?.headers.get('retry-after') || '-'} gap=${GAP_MS} try=1 openverse-faces ${label} ${url}\n`);
  if (status === '429' || status === '403') { console.log(`${url.split('/')[2]} answered ${status}; stopping, run it again later`); process.exit(3); }
  if (!r?.ok) return null;
  const b = Buffer.from(await r.arrayBuffer());
  if (KEEP && fileOf.has(url)) writeFileSync(join(KEEP, `${fileOf.get(url)}.jpg`), b);
  return b;
}

const S = { meta: {}, m: {} };
const WORK = mkdtempSync(join(tmpdir(), 'ov-faces-'));
const pass = photoPass({ userAgent: USER_AGENT, S, save: () => {}, work: WORK, portrait: PORTRAIT, pool, careers, get, cropFor: (f, img) => headCrop(f, img, f.yaw) });

const LICENCE = { by: 'CC BY', 'by-sa': 'CC BY-SA', cc0: 'CC0', pdm: 'Public domain' };
const out = existsSync(OUTFILE) ? read(OUTFILE) : { players: {} };
Object.assign(out, { outsideNameRule: OUTSIDE, tool: 'Apple Vision (scripts/facebox/portrait.swift) through pass 3 judge() and headCrop', top: TOP, measuredAt: 'Openverse\'s largest linked size (Flickr _b, 1024 px)' });

for (const id of ids) {
  const ov = read(`${OV}/${id}.json`);
  const player = byId.get(id);
  const man = read(`${DIR}/players/${id}.json`);
  const now = man.era === 'playing now';
  const recs = ov.results.map((r) => {
    // The record id keeps two equal titles apart; it names no one.
    const file = `${(r.title || 'untitled').replace(/[\\/]/g, ' ')} (openverse ${r.id}).jpg`;
    fileOf.set(r.url, r.id);
    S.meta[file] = { file, w: r.width, h: r.height, mime: 'image/jpeg', url: r.url, thumb600: r.url, page: r.foreign_landing_url,
      licence: `${LICENCE[r.license] || r.license}${r.license_version && !/cc0|pdm/.test(r.license) ? ` ${r.license_version}` : ''}`,
      author: r.creator || '', desc: OUTSIDE ? `${player.name} (Openverse search match, not his name in the title or tags)` : '', object: '', date: '', cats: r.tags || [] };
    return { r, file };
  });
  // Text first, as the pipeline does: only records that pass it are fetched.
  const toMeasure = recs.filter(({ file }) => pass.judge(file, player, 'category').strike === 'not measured').map((x) => x.file);
  for (let i = 0; i < toMeasure.length; i += 10) await pass.measureBatch(toMeasure.slice(i, i + 10));
  const rows = recs.map(({ r, file }) => {
    const v = pass.judge(file, player, 'category');
    const f = S.m[file];
    const row = { id: r.id, title: r.title, creator: r.creator, licence: S.meta[file].licence, page: r.foreign_landing_url, url: r.url, w: r.width, h: r.height };
    if (!v.ok) return { ...row, strike: v.strike };
    const flags = Object.entries(v.flags).filter(([, b]) => b).map(([k]) => k);
    if ((f.pitch ?? 0) > 15) flags.push('lookingDown');
    const facePx = Math.round(f.w * r.width);
    const needOrigW = Math.ceil(TOP.faceOrigPx / f.w);
    const below = [];
    if (flags.length) below.push(`flags: ${flags.join(', ')}`);
    if (!(Math.abs(f.yaw) <= TOP.yaw)) below.push(`turned ${Math.round(f.yaw)}°`);
    if (!(Math.abs(f.pitch ?? 0) <= TOP.pitch)) below.push(`tilted ${Math.round(f.pitch)}°`);
    if (!(f.sharp >= TOP.sharp)) below.push(`sharpness ${f.sharp}`);
    const sizeOk = facePx >= TOP.faceOrigPx;
    if (now) below.push('undated (Openverse gives no date)');
    return { ...row, measures: { ...v.measures, pitch: f.pitch != null ? Math.round(f.pitch) : null, facePx }, flags,
      top: !below.length && sizeOk, topIfOriginalAtLeast: !below.length && !sizeOk ? needOrigW : null, below, score: v.score };
  });
  const passed = rows.filter((x) => !x.strike);
  out.players[id] = { name: ov.name, era: man.era, found: ov.resultCount, records: rows.length, measured: toMeasure.length, passRules: passed.length,
    top: passed.filter((x) => x.top).length, topIfLarger: passed.filter((x) => x.topIfOriginalAtLeast).length, rows };
  console.log(`${id} ${ov.name}: ${rows.length} records, ${toMeasure.length} measured, ${passed.length} pass pass 3's rules, ${out.players[id].top} at the top level, ${out.players[id].topIfLarger} only if the original is larger`);
  writeFileSync(OUTFILE, JSON.stringify(out, null, 1) + '\n');
}
console.log(`done: ${sent} pictures fetched; ${OUTFILE}`);
