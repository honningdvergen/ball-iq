// mystery-photo-candidates.mjs — the CANDIDATE pictures for every Mystery
// Player answer that has no live photo, read politely from Wikimedia Commons
// in the cloud (2 Dec 2026). Pass 3's search without the face measuring: the
// Swift tools run only on the owner's Mac, and Alex reviews every picture.
//
//   node scripts/mystery-photo-candidates.mjs <outdir> plan
//   node scripts/mystery-photo-candidates.mjs <outdir> candidates [all|now|recent|older|<ids…>] [--check] [--fetch-thumbs]
//   node scripts/mystery-photo-candidates.mjs <outdir> summary
//
//   <outdir>   the manifests: <outdir>/players/<id>.json, <outdir>/plan.json,
//              <outdir>/candidates-summary.json and <outdir>/requests.log
//   WORK=      the cache of half-read players and the optional thumbnails
//              (default <outdir>/work, kept out of git)
//   DATA_REF=  a git ref to read src/data and scripts/_*.json from (e.g.
//              origin/main, where the owner's newest approvals are); default
//              the files on disk. Nothing under src/data is ever written.
//   EXCLUDE=   optional JSON { "<id>": [files], "*": [files] }: more files
//              never to offer (the owner's rejections, from the Mac)
//
// WHAT IT KEEPS FROM PASS 3, unchanged (the rules live in the shared files):
//   · the targets in pass 3's order: playing now, then stopped in 2015 or
//     later, then the rest; by fame in each (lib/mystery-photo-identity.mjs)
//   · his own Commons category (P373) and image (P18), fresh from Wikidata;
//     two categories on one record: his Wikidata image only
//   · subcategories two levels down, only those whose title names him
//   · the file-name rules (lib/mystery-photo-people.mjs), pass 2's art, scene,
//     licence, author, date and size rules (lib/mystery-photo-rules.mjs)
//   · his WHOLE name in the file's name or description; no relative,
//     namesake or other player in its text or categories (identityDoubt)
//   · never a file the owner rejected, nor the same photograph under another
//     name, nor one shown for another player (sameAsAny). In the cloud the
//     owner's decisions are not readable, so "rejected" is every earlier pick
//     of his that is not approved, and "another player's" is every file
//     approved or picked for anyone else. The Mac's import step checks again
//     against the decisions themselves.
// WHAT IT DOES NOT DO: measure faces, crop, rank by measures, or choose. It
// lists every file that passes the text rules, in pass 3's measuring order.
//
// Requests: one at a time, a User-Agent with a contact URL, every Retry-After
// honoured, slower after every 429, thumbnails only at a standard Wikimedia
// width (THUMB_W), never the original file. Every request is a line in
// <outdir>/requests.log. A rerun goes on where the last one stopped.
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync, renameSync, rmSync, readdirSync } from 'fs';
import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
import { join } from 'path';
import { withCareerFixes } from '../src/lib/mysteryCareer.js';
import { normaliseName } from '../src/lib/mysteryPlayer.js';
import { photoPass, API, ART, SCENE, FREE, NOTFREE, title, yearOf } from './lib/mystery-photo-rules.mjs';
import { wholeNames, nameIndex, subcategorySkip, identityDoubt, namesWhole, sameAsAny, careerYears, eraOf, ERAS, photoKey, photoNumber } from './lib/mystery-photo-identity.mjs';
import { peopleIndex, knownNames, nameSources, fileNameDoubt, otherInDescription } from './lib/mystery-photo-people.mjs';
import { politeWiki } from './lib/polite-wiki.mjs';
import { STADIUM_LEAGUES } from '../src/data/stadiums.js';
import { CLUB_NICKNAMES } from '../src/lib/clubSearch.js';

const [OUT, PHASE, ...ARGS] = process.argv.slice(2);
if (!OUT || !['plan', 'candidates', 'summary'].includes(PHASE)) { console.error('usage: node scripts/mystery-photo-candidates.mjs <outdir> plan | candidates [all|now|recent|older|ids…] [--check] [--fetch-thumbs] | summary'); process.exit(1); }
const WORK = process.env.WORK || join(OUT, 'work');
const DATA_REF = process.env.DATA_REF || null;
const CHECK = ARGS.includes('--check');
const FETCH_THUMBS = ARGS.includes('--fetch-thumbs');

// A descriptive, generic User-Agent with a contact URL; no person's name or email.
const USER_AGENT = 'BallIQ-photo-candidates/1.0 (+https://balliq.app)';
// Wikimedia's standard thumbnail widths (mediawiki.org/wiki/Common_thumbnail_sizes,
// read 2 Dec 2026). 640 is not one; 500 is the nearest. Others are refused.
const STANDARD = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920, 3840];
const THUMB_W = Number(process.env.THUMB_W || 500);
if (!STANDARD.includes(THUMB_W)) { console.error(`THUMB_W ${THUMB_W} is not a standard Wikimedia width: ${STANDARD.join(', ')}`); process.exit(1); }
// Pass 3's limits, the same numbers.
const RULES = 2;          // pass 3's rule version these manifests answer to
const LEVELS = 2;
const FILE_CAP = 4000;
const META_CAP = 1000;
const CANDS = 60;         // what pass 3 measures; recorded, not applied here
// The shared rule files, hashed: the Mac's import step warns if its copies differ.
const RULE_FILES = ['scripts/lib/mystery-photo-rules.mjs', 'scripts/lib/mystery-photo-identity.mjs', 'scripts/lib/mystery-photo-people.mjs'];
const rulesHash = createHash('sha1').update(RULE_FILES.map((f) => readFileSync(f)).join('\n')).digest('hex').slice(0, 12);

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const write = (p, v, gap) => { writeFileSync(`${p}.tmp`, JSON.stringify(v, null, gap) + '\n'); renameSync(`${p}.tmp`, p); };
const data = (p) => (DATA_REF ? JSON.parse(execFileSync('git', ['show', `${DATA_REF}:${p}`], { encoding: 'utf8', maxBuffer: 256 << 20 })) : read(p));
const dataCommit = DATA_REF ? execFileSync('git', ['rev-parse', DATA_REF], { encoding: 'utf8' }).trim() : 'working tree';
for (const d of [OUT, `${OUT}/players`, WORK, `${WORK}/cache`]) mkdirSync(d, { recursive: true });
const stamp = () => new Date().toISOString().slice(11, 19);

const pool = data('src/data/mysteryPool.json');
const answers = data('src/data/mysteryAnswers.json');
const reviewed = data('src/data/mysteryPhotoReviewed.json').ids || {};
const lean = data('src/data/mysteryPhotoLean.json');
const picks = data('scripts/_mystery-photo-picks.json');
const careers = withCareerFixes(data('src/data/mysteryCareers.json'), data('src/data/mysteryCareerFixes.json'));
const byId = new Map(pool.map((p) => [p.id, p]));
const index = nameIndex(pool);
const rank = new Map([...pool].sort((a, b) => (b.fame || 0) - (a.fame || 0)).map((p, i) => [p.id, i + 1]));
const era = (id) => eraOf(byId.get(id), careers);

// ── Who needs a photo: an answer that is not approved AND in the lean list ──
const live = (id) => !!(reviewed[id] && lean[id]);
const targets = answers.filter((id) => byId.has(id) && !live(id)).sort((a, b) => era(a) - era(b) || rank.get(a) - rank.get(b));

// ── Files never to offer ────────────────────────────────────────────────────
const picksOf = (id) => [picks[id]?.current?.file, picks[id]?.proposed?.file].filter(Boolean);
const extra = process.env.EXCLUDE ? read(process.env.EXCLUDE) : {};
/** His own earlier picks, none approved (he is a target): treated as rejected. */
const rejectedFiles = (id) => [...new Set([...picksOf(id), ...(extra[id] || []), ...(extra['*'] || [])])];
const othersAll = [];
for (const [id, r] of Object.entries(reviewed)) othersAll.push([id, r.file]);
for (const id of Object.keys(picks)) for (const f of picksOf(id)) othersAll.push([id, f]);
/** Files approved for, or picked for, any OTHER player. */
const othersFiles = (id) => [...new Set(othersAll.filter(([o]) => o !== id).map(([, f]) => f))];

// ── Someone else in a file's name or text (pass 3's own wiring) ─────────────
const squads = data('src/data/squads.json');
const people = peopleIndex(pool, squads);
const known = knownNames(nameSources({
  careers, pool, squads, nations: data('src/data/mysteryNations.json'), leagueClubs: data('scripts/_league-clubs.json'),
  clubQids: data('scripts/_club-qids.json'), stadiumLeagues: STADIUM_LEAGUES, nicknames: CLUB_NICKNAMES,
}), people);

// ── One run at a time, and a clean stop ─────────────────────────────────────
const PID = `${WORK}/run.pid`;
const LOG = `${OUT}/requests.log`;
let current = null; // { id, cache }
const cachePath = (id) => `${WORK}/cache/${id}.json`;
const saveCache = () => { if (current) write(cachePath(current.id), current.cache); };
function stop(code, why) {
  console.error(`${new Date().toISOString()} STOPPED (exit ${code}): ${why}. Finished players are kept${current ? `; ${current.id} goes on from its cache` : ''}.`);
  saveCache(); saveStats();
  process.exit(code);
}
if (PHASE !== 'summary' && !CHECK) {
  const other = existsSync(PID) ? Number(readFileSync(PID, 'utf8')) : 0;
  let alive = false; if (other) try { process.kill(other, 0); alive = other !== process.pid; } catch { /* gone */ }
  if (alive) { console.error(`process ${other} is already using ${WORK}: not starting`); process.exit(9); }
  writeFileSync(PID, String(process.pid));
  process.on('exit', () => { try { if (Number(readFileSync(PID, 'utf8')) === process.pid) rmSync(PID); } catch { /* already gone */ } });
  for (const [signal, code] of [['SIGTERM', 143], ['SIGINT', 130]]) process.on(signal, () => stop(code, `${signal} received`));
}
const net = politeWiki({ userAgent: USER_AGENT, log: LOG, stop });
const STATS = `${WORK}/stats.json`;
function saveStats() {
  try { if (!net.stats.requests) return; } catch { return; }
  const all = existsSync(STATS) ? read(STATS) : { runs: [] };
  all.runs.push({ at: new Date().toISOString(), phase: PHASE, ...net.stats });
  write(STATS, all, 1);
  net.stats.requests = 0; // once per run
}

const S = { meta: {}, m: {} };
const pass = photoPass({
  userAgent: USER_AGENT, S, save: saveCache, work: WORK, portrait: '/nonexistent/portrait-is-mac-only', pool, careers,
  cands: CANDS, descMax: 3000, followContinue: true, thumbWidth: THUMB_W, get: net.get,
});
const { get, metaFor } = pass;
const PLAN = `${OUT}/plan.json`;
let records = null;
const namesOf = (player) => { records ||= existsSync(PLAN) ? read(PLAN).records : {}; return wholeNames(player, records[player.id]?.cats[0]); };
const nameDoubt = (f, player) => fileNameDoubt(f, player, namesOf(player), people, known, pass.othersNamed);

// ── phase: plan ─────────────────────────────────────────────────────────────
if (PHASE === 'plan') {
  const plan = existsSync(PLAN) ? read(PLAN) : { records: {} };
  const need = targets.filter((id) => !(id in plan.records));
  for (let i = 0; i < need.length; i += 100) {
    const chunk = need.slice(i, i + 100);
    const q = `SELECT ?p ?cat ?img WHERE { VALUES ?p { ${chunk.map((id) => 'wd:' + id).join(' ')} } OPTIONAL { ?p wdt:P373 ?cat } OPTIONAL { ?p wdt:P18 ?img } }`;
    const r = await get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), `records ${i}`);
    if (!r) continue;
    for (const id of chunk) plan.records[id] = { cats: [], p18: [] };
    for (const b of r.results.bindings) {
      const rec = plan.records[b.p.value.split('/').pop()];
      if (b.cat && !rec.cats.includes(b.cat.value)) rec.cats.push(b.cat.value);
      const f = b.img && title(decodeURIComponent(b.img.value.split('/Special:FilePath/').pop()));
      if (f && !rec.p18.includes(f)) rec.p18.push(f);
    }
    write(PLAN, plan, 1);
  }
  Object.assign(plan, {
    generated: new Date().toISOString(), data: { ref: DATA_REF || 'working tree', commit: dataCommit },
    rule: 'a Mystery answer whose photo is not both approved (mysteryPhotoReviewed.json) and in mysteryPhotoLean.json',
    order: 'playing now, then stopped in 2015 or later, then the rest; by fame (rank over the whole pool) in each',
    targets: targets.map((id) => ({ id, name: byId.get(id).name, era: ERAS[era(id)], rank: rank.get(id) })),
  });
  write(PLAN, plan, 1);
  saveStats();
  console.log(ERAS.map((e, k) => `${e}: ${targets.filter((i) => era(i) === k).length}`).join(' · '));
  console.log(`targets ${targets.length} (answers ${answers.length}, live ${answers.filter(live).length}); no category on the Wikidata record: ${targets.filter((i) => !plan.records[i]?.cats.length).length}; more than one: ${targets.filter((i) => plan.records[i]?.cats.length > 1).length}; no image: ${targets.filter((i) => !plan.records[i]?.p18.length).length}`);
}

// ── phase: candidates ───────────────────────────────────────────────────────
const isPicture = (f) => /\.(jpe?g|png|tiff?)$/i.test(f);
const manifestPath = (id) => `${OUT}/players/${id}.json`;
const isDone = (id) => existsSync(manifestPath(id)) && (() => { const d = read(manifestPath(id)); return d.done === true && d.rules === RULES && d.thumbWidth === THUMB_W; })();

/** A player's category and its subcategories, every page of every list (pass 3's walk). */
async function walk(player, category, names) {
  const out = { categories: [], files: {}, capped: false, broken: null };
  const queue = [[category]]; const seen = new Set();
  let listed = 0;
  while (queue.length) {
    const path = queue.shift(); const cat = path[path.length - 1];
    if (seen.has(cat)) continue;
    seen.add(cat);
    const entry = { path, files: 0, skipped: [] };
    out.categories.push(entry);
    let next = '';
    do {
      const j = await get(`${API}?action=query&format=json&list=categorymembers&cmtype=file|subcat&cmlimit=200&cmtitle=${encodeURIComponent('Category:' + cat)}${next}`, `category ${cat}`);
      if (!j) { out.broken = cat; return out; }
      for (const mem of j.query?.categorymembers || []) {
        if (mem.ns === 14) {
          const sub = mem.title.replace(/^Category:/, '');
          const why = path.length > LEVELS ? 'deeper than two levels' : subcategorySkip(sub, player, category, names, index);
          if (why) entry.skipped.push([sub, why]); else if (!seen.has(sub)) queue.push([...path, sub]);
        } else {
          const f = mem.title.replace(/^File:/, '');
          (out.files[f] ||= []).push(path); entry.files++; listed++;
        }
      }
      next = j.continue ? `&cmcontinue=${encodeURIComponent(j.continue.cmcontinue)}` : '';
      if (listed >= FILE_CAP) { out.capped = true; return out; }
    } while (next);
  }
  return out;
}

/** Pass 3's measuring order, from the records alone (a copy; the Mac reorders with its own). */
function measureOrder(metas, player) {
  const mine = new Set(normaliseName(player.name).split(' '));
  const years = careerYears(player, careers);
  const remainder = (m) => normaliseName(m.file.replace(/\.[a-z]+$/i, '')).split(' ').filter((w) => w && !mine.has(w) && !/^\d+$/.test(w) && !/^(cropped|jpg|img|dsc|photo|foto)$/.test(w)).length;
  const points = (m) => {
    const y = yearOf(m.date); const words = `${m.file} ${m.desc} ${(m.cats || []).join(' ')}`;
    return (/portrait|headshot|head shot|close.?up|retrato|porträt|ritratto/i.test(words) ? 8 : 0)
      + (/cropped/i.test(m.file) ? 5 : 0)
      + (m.h >= m.w * 0.9 ? 4 : 0)
      + (Math.min(m.w, m.h) >= 1000 ? 5 : Math.min(m.w, m.h) >= 600 ? 3 : 0)
      + (years && y && y >= years.from && y <= years.to + 1 ? 6 : 0)
      + (m.direct ? 2 : 0)
      - 3 * Math.min(6, remainder(m));
  };
  const series = (m) => m.file.replace(/\.[a-z]+$/i, '').replace(/[\d\s\-_()]+/g, ' ').trim().toLowerCase();
  const sorted = [...metas].sort((a, b) => points(b) - points(a) || Math.min(b.w * b.h, 1.5e6) - Math.min(a.w * a.h, 1.5e6) || (a.file < b.file ? -1 : 1));
  const n = new Map();
  const out = sorted.map((m, i) => { const k = series(m); const c = n.get(k) || 0; n.set(k, c + 1); return { m, i, round: c < 2 ? 0 : c - 1 }; })
    .sort((a, b) => a.round - b.round || a.i - b.i).map((x) => x.m);
  return out.sort((a, b) => (b.isP18 === true) - (a.isP18 === true));
}

async function candidatesOf(id) {
  const player = byId.get(id); const rec = read(PLAN).records[id];
  if (!rec) return console.log(`  ! ${id}: run "plan" first`);
  const category = rec.cats[0] || null;
  const names = wholeNames(player, category);
  const usable = rec.cats.length === 1;
  const cache = existsSync(cachePath(id)) ? read(cachePath(id)) : {};
  current = { id, cache };
  S.meta = cache.meta || {}; cache.meta = S.meta;
  const out = { id, name: player.name, era: ERAS[era(id)], rank: rank.get(id), category, categoriesOnRecord: rec.cats, p18: rec.p18, removed: {}, done: false, rules: RULES, rulesHash, thumbWidth: THUMB_W };
  const bump = (k, n = 1) => { if (n) out.removed[k] = (out.removed[k] || 0) + n; };

  let w = cache.walk;
  if (!w) {
    w = usable ? await walk(player, category, names) : { categories: [], files: {}, capped: false, broken: null };
    if (w.broken) { console.log(`  ! ${id}: could not finish reading "${w.broken}", left for the next run`); saveCache(); current = null; return; }
    cache.walk = w; saveCache();
  }
  for (const f of rec.p18) w.files[f] ||= [];
  out.categoriesRead = w.categories; out.capped = w.capped;
  out.listed = Object.keys(w.files).length;
  if (!usable && rec.cats.length > 1) out.note = 'two categories on his Wikidata record: his Wikidata image only';
  const direct = (f) => rec.p18.includes(f) || (w.files[f] || []).some((p) => p.length === 1);

  // 1. The file's name alone, in pass 3's order.
  const no = rejectedFiles(id), theirs = othersFiles(id);
  let files = [];
  for (const f of Object.keys(w.files)) {
    if (!isPicture(f)) bump('not a picture');
    else if (sameAsAny(f, no)) bump('the owner rejected this photograph (an earlier pick of his, not approved)');
    else if (sameAsAny(f, theirs)) bump('shown for another player');
    else if (ART.test(f)) bump('art, by its name');
    else if (SCENE.test(f)) bump('a scene, by its name');
    else {
      const x = nameDoubt(f, player);
      if (!x) { files.push(f); continue; }
      bump(`file name: ${x.how}`);
      (out.someoneElse ||= []).push([f, x.how, x.word]);
    }
  }
  files.sort((a, b) => namesWhole(b, names) - namesWhole(a, names));
  bump('past the limit of records read', Math.max(0, files.length - META_CAP));
  files = files.slice(0, META_CAP);

  // 2. Its record: licence, author, text, categories, date, size, thumbnail.
  await metaFor(files);
  saveCache();
  if (files.some((f) => !(title(f) in S.meta))) { console.log(`  ! ${id}: some file records could not be read, left for the next run`); current = null; return; }
  const metas = [];
  for (const f of files) {
    const m = S.meta[title(f)];
    if (!m) { bump('no record on Commons'); continue; }
    if (sameAsAny(m.file, no)) { bump('the owner rejected this photograph (an earlier pick of his, not approved)'); continue; }
    if (sameAsAny(m.file, theirs)) { bump('shown for another player'); continue; }
    const y = yearOf(m.date);
    if (!/jpe?g|png|tiff?/i.test(m.mime || '') || !FREE.test(m.licence) || NOTFREE.test(m.licence) || !m.author || /unknown/i.test(m.author)) { bump('licence or author'); continue; }
    if (ART.test(`${m.file} ${m.desc} ${m.object} ${m.author} ${(m.cats || []).join(' ')}`)) { bump('art, by its text or categories'); continue; }
    if (SCENE.test(`${m.file} ${m.desc} ${m.object}`)) { bump('a scene, by its text'); continue; }
    if (y && !(y >= player.born + 15)) { bump('dated before he was 15'); continue; }
    if (!(m.w >= 400 && m.h >= 400 && m.w / m.h <= 1.6)) { bump('under 400 px, or very wide'); continue; }
    // 3. Whose picture it is, from its records.
    const paths = w.files[f] || [];
    const isP18 = rec.p18.includes(f);
    const d = identityDoubt(m, { player, category, names, index, byId, careers, paths, direct: direct(f), isP18 });
    if (d) { bump(d.step); if (d.step !== 'his whole name is not in its name or description') (out.doubts ||= []).push([m.file, d.step, d.why]); continue; }
    const x = otherInDescription(`${m.object || ''}. ${m.desc || ''}`, player, people, known);
    if (x) { bump(`description: ${x.how}`); (out.doubts ||= []).push([m.file, `description: ${x.how}`, x.word]); continue; }
    if (!metas.some((x2) => x2.file === m.file)) metas.push({ ...m, paths, direct: direct(f), isP18 });
  }

  // 4. The list, in pass 3's measuring order. Nothing is measured or chosen.
  const order = measureOrder(metas, player);
  out.candidates = order.map((m, i) => candidate(m, i, player, names));
  out.measuredOnMac = Math.min(CANDS, order.length);
  if (FETCH_THUMBS) {
    mkdirSync(`${WORK}/thumbs/${id}`, { recursive: true });
    for (const c of out.candidates) {
      const p = `${WORK}/thumbs/${id}/${String(c.order).padStart(3, '0')}.jpg`;
      if (existsSync(p)) continue;
      const b = await get(c.thumb.url, `thumb ${c.file}`, true);
      if (b) writeFileSync(p, b); else c.thumbFetchFailed = true;
    }
  }
  out.done = true; out.at = new Date().toISOString();
  write(manifestPath(id), out, 1);
  rmSync(cachePath(id), { force: true });
  current = null;
  console.log(`${stamp()} ${out.era}, ${String(out.rank).padStart(4)} ${id} ${player.name}: ${w.categories.length} categories, ${out.listed} files, ${out.candidates.length} candidates · ${net.stats.s429} 429s so far, one request every ${(net.gapNow() / 1000).toFixed(1)} s`);
}

/** One candidate as the manifest records it: what it is, and why it passed. */
function candidate(m, i, player, names) {
  const thumbW = Math.min(THUMB_W, m.w);
  const where = namesWhole(title(m.file).replace(/\.[a-z]+$/i, ''), names) ? 'file name' : namesWhole(m.object || '', names) ? 'title on Commons' : 'description';
  const how = m.isP18 ? 'P18' : m.direct ? 'category' : 'subcategory';
  const y = yearOf(m.date);
  return {
    order: i + 1, file: m.file, page: m.page,
    thumb: { url: m.thumb600, w: thumbW, h: Math.round((m.h * thumbW) / m.w), original: !(m.w > THUMB_W) },
    // The original's address is recorded, never fetched: the Mac's choose step asks Commons for a thumbnail of it.
    original: { w: m.w, h: m.h, mime: m.mime, url: m.url },
    licence: m.licence, author: m.author, date: m.date || null, object: m.object || '', desc: m.desc || '', cats: m.cats,
    how, paths: m.paths, photoKey: photoKey(m.file), photoNumber: photoNumber(m.file),
    passed: [
      how === 'P18' ? 'his own Wikidata image (P18)' : how === 'category' ? `in his own category "${m.paths.find((p) => p.length === 1)?.[0]}"` : `in "${m.paths[0].join(' > ')}", a subcategory whose title names him`,
      `his whole name in its ${where}`,
      'free licence and a named author',
      'no art or scene word in its name, text or categories',
      y ? `dated ${y}, after he was 15${how === 'subcategory' ? ", agreeing with its subcategory's year" : ''}` : 'undated',
      `${m.w} x ${m.h}: at least 400 px, not very wide`,
      'no other player, relative or namesake in its name, text or categories',
      'not a file the owner rejected, nor one shown for another player, under any name',
    ],
  };
}

if (PHASE === 'candidates') {
  if (!existsSync(PLAN)) { console.error('run "plan" first'); process.exit(1); }
  const what = ARGS.filter((a) => !a.startsWith('--'));
  if (!what.length) what.push('all');
  const list = what[0] === 'all' ? targets : ['now', 'recent', 'older'].includes(what[0]) ? targets.filter((i) => era(i) === ['now', 'recent', 'older'].indexOf(what[0])) : targets.filter((i) => what.includes(i));
  const left = list.filter((id) => !isDone(id));
  if (CHECK) {
    console.log(`targets ${targets.length} (${ERAS.map((e, k) => `${e} ${targets.filter((i) => era(i) === k).length}`).join(', ')}); this list ${list.length}, done ${list.length - left.length}, left ${left.length}; next: ${left.slice(0, 3).map((i) => byId.get(i).name).join(', ') || 'none'}`);
    console.log(`data from ${DATA_REF || 'the working tree'} (${dataCommit}); thumbnails at ${THUMB_W} px; User-Agent: ${USER_AGENT}; rules ${rulesHash}; nothing was sent`);
    process.exit(0);
  }
  console.log(`${stamp()} ${list.length} players, ${list.length - left.length} already done; one request at a time, every ${(net.gapNow() / 1000).toFixed(1)} s or slower`);
  let n = list.length - left.length;
  for (const id of left) { await candidatesOf(id); if (isDone(id)) { n++; if (n % 10 === 0) console.log(`${stamp()} ${n} of ${list.length} done`); } }
  saveStats();
  const open = list.filter((id) => !isDone(id));
  console.log(`${stamp()} ${open.length ? `${open.length} not finished, run the same command again: ${open.join(', ')}` : 'finished this list'}`);
  writeSummary();
  if (open.length) process.exitCode = 8;
}

// ── phase: summary ──────────────────────────────────────────────────────────
function writeSummary() {
  const done = targets.filter(isDone).map((id) => read(manifestPath(id)));
  const counts = done.map((d) => d.candidates.length).sort((a, b) => a - b);
  const median = counts.length ? (counts.length % 2 ? counts[(counts.length - 1) / 2] : (counts[counts.length / 2 - 1] + counts[counts.length / 2]) / 2) : null;
  const log = existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').filter(Boolean) : [];
  const status = (s) => log.filter((l) => l.split(' ')[1] === s).length;
  const removed = {}; for (const d of done) for (const [k, v] of Object.entries(d.removed)) removed[k] = (removed[k] || 0) + v;
  const summary = {
    generated: new Date().toISOString(), data: read(PLAN).data, thumbWidth: THUMB_W, userAgent: USER_AGENT, rules: RULES, rulesHash,
    targets: targets.length, done: done.length, notDone: targets.filter((id) => !isDone(id)),
    candidates: { total: counts.reduce((a, b) => a + b, 0), min: counts[0] ?? null, median, max: counts[counts.length - 1] ?? null },
    zero: done.filter((d) => !d.candidates.length).map((d) => ({ id: d.id, name: d.name, era: d.era, rank: d.rank, why: !d.category && !d.p18.length ? 'no Commons category and no Wikidata image' : !d.listed ? 'no files in his category' : 'no file passes the text rules' })),
    requests: { lines: log.length, ok: status('200'), s429: status('429'), s503: status('503'), noAnswer: status('no-answer') },
    removedBeforeMeasuring: Object.fromEntries(Object.entries(removed).sort((a, b) => b[1] - a[1])),
    players: done.map((d) => ({ id: d.id, name: d.name, era: d.era, rank: d.rank, category: d.category, listed: d.listed, candidates: d.candidates.length, measuredOnMac: d.measuredOnMac, capped: d.capped || undefined })),
  };
  write(`${OUT}/candidates-summary.json`, summary, 1);
  return summary;
}
if (PHASE === 'summary') {
  const s = writeSummary();
  console.log(`done ${s.done} of ${s.targets}; candidates min ${s.candidates.min} median ${s.candidates.median} max ${s.candidates.max} (total ${s.candidates.total}); with none: ${s.zero.length}; requests ${s.requests.lines}, 429s ${s.requests.s429}`);
}
