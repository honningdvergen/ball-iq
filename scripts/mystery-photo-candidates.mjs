// mystery-photo-candidates.mjs — the CANDIDATE pictures for every Mystery
// Player answer that has no live photo, read politely from Wikimedia Commons
// in the cloud (2 Dec 2026). Pass 3's search without the face measuring: the
// Swift tools run only on the owner's Mac, and Alex reviews every picture.
//
//   node scripts/mystery-photo-candidates.mjs <outdir> plan
//   node scripts/mystery-photo-candidates.mjs <outdir> candidates [all|now|recent|older|<ids…>] [--check] [--fetch-thumbs]
//   node scripts/mystery-photo-candidates.mjs <outdir> summary
//   MP_PYTHON=<python with mediapipe 0.10.21> node scripts/mystery-photo-candidates.mjs <outdir> faces [ids…]
//   node scripts/mystery-photo-candidates.mjs <outdir> sheet
//   node scripts/mystery-photo-candidates.mjs <outdir> wider [ids…] [--check]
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
// "candidates" lists every file that passes the text rules, in pass 3's
// measuring order; it measures nothing and chooses nothing.
//
// "faces" (added 2 Dec 2026, so that the owner sees only sharp faces that look
// at the camera): every listed thumbnail measured with a cloud STAND-IN for the
// Mac's Apple Vision tool (scripts/facebox/portrait_mp.py, MediaPipe), through
// pass 3's own measuring, judge() and headCrop, unchanged. It adds to each
// candidate a "cloud" verdict and score and to the manifest a "faces" block.
// The numbers are MediaPipe's, not Vision's: they only put the likely-good
// frames first for the Mac's "import", which measures again with Vision. They
// never approve anything; the owner reviews every picture.
// "wider" (added 2 Dec 2026, asked for by the owner: "search the other legal
// sources for those players"): for every player whose own category gave no
// clean frame, a search of ALL of Commons for his whole name, so that photos
// filed only under a match or a photographer's series are found too. It is
// pass 3's text rules plus three more, because the file is outside his own
// category: his whole name in its file name or Commons title (not only in a
// description), a date inside his playing years (one either side), and a
// football word in its categories or text. Found files join the manifest as
// how: "commons search", after his own; "faces" then measures them.
// "sheet" draws the cloud's best frame per player as an HTML contact sheet in
// WORK (a preview only, out of git).
//
// Requests: one at a time, a User-Agent with a contact URL, every Retry-After
// honoured, slower after every 429, thumbnails only at a standard Wikimedia
// width (THUMB_W), never the original file. Every request is a line in
// <outdir>/requests.log. A rerun goes on where the last one stopped.
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync, renameSync, rmSync, readdirSync } from 'fs';
import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
import { join, resolve } from 'path';
import { withCareerFixes } from '../src/lib/mysteryCareer.js';
import { normaliseName } from '../src/lib/mysteryPlayer.js';
import { photoPass, API, ART, SCENE, FREE, NOTFREE, title, yearOf } from './lib/mystery-photo-rules.mjs';
import { wholeNames, nameIndex, subcategorySkip, identityDoubt, namesWhole, oneWordNameAlone, sameAsAny, careerYears, eraOf, ERAS, photoKey, photoNumber } from './lib/mystery-photo-identity.mjs';
import { peopleIndex, knownNames, nameSources, fileNameDoubt, otherInDescription } from './lib/mystery-photo-people.mjs';
import { politeWiki } from './lib/polite-wiki.mjs';
import { STADIUM_LEAGUES } from '../src/data/stadiums.js';
import { CLUB_NICKNAMES } from '../src/lib/clubSearch.js';
import { headCrop, HEAD_SHARE, HEAD_MID } from '../src/lib/photoCrop.js';
import { SHIRT, YAW_MAX, SHARP_MIN } from './lib/mystery-photo-rules.mjs';

const [OUT, PHASE, ...ARGS] = process.argv.slice(2);
if (!OUT || !['plan', 'candidates', 'summary', 'faces', 'sheet', 'wider', 'photographers', 'second', 'secondsheet', 'third', 'onename', 'facelook'].includes(PHASE)) { console.error('usage: node scripts/mystery-photo-candidates.mjs <outdir> plan | candidates [all|now|recent|older|ids…] [--check] [--fetch-thumbs] | summary | faces [ids…] | sheet | wider [ids…] [--check] | photographers [ids…] [--check] | second [ids…] [--check] | secondsheet | third [ids…] [--check] | onename [--check] | facelook [ids…] [--check]'); process.exit(1); }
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
// Words that may stand beside a one-word name in a file found outside his own
// category (oneWordNameAlone): nations, his own clubs, football words, months.
const words = (t) => normaliseName(String(t)).split(' ').filter(Boolean);
const SAFE_COMMON = new Set([...data('src/data/mysteryNations.json').n.flatMap(words),
  ...words('v vs versus and at in with for of the against fc cf sc ac afc club team national squad training match game friendly final semi quarter cup league world copa euro olympic olympics u17 u19 u20 u21 u23 women men portrait press conference warm up warmup camp celebrates celebration goal gol golo scores scored scoring penalty corner free kick header player football soccer futbol'),
  ...words('january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec')]);
// The file name and its title are read apart: joined, one's last word sits beside the other's first.
const aloneIn = (m, names, safe) => [title(m.file).replace(/\.[a-z]+$/i, ''), m.object || ''].some((t) => oneWordNameAlone(t, names, safe));
const safeFor = (id) => new Set([...SAFE_COMMON, ...words(byId.get(id)?.nat || ''), ...((careers.p?.[id]) || []).flatMap(([c]) => words(careers.c?.[c] || ''))]);
const byId = new Map(pool.map((p) => [p.id, p]));
const index = nameIndex(pool);
const rank = new Map([...pool].sort((a, b) => (b.fame || 0) - (a.fame || 0)).map((p, i) => [p.id, i + 1]));
const era = (id) => eraOf(byId.get(id), careers);

// ── Who needs a photo: an answer that is not approved AND in the lean list ──
const live = (id) => !!(reviewed[id] && lean[id]);
// SCOPE=bank (3 Dec 2026, Alex: "all current premier league players … la liga
// … bundesliga … all legends of stature … get the big names in first"): every
// pool player with no live photo who plays now at a 2026–27 club of the big
// five leagues (an open career spell begun 2016 or later, or any open spell
// for a player born 1988 or later, e.g. Luke Shaw at United since 2014; at a club in
// <outdir>/leagues-2026-27.json, read from each league's season article), or
// whose fame is at least FAME_MIN (default 55), any era. Most famous first.
// Without SCOPE the targets are the answers, in pass 3's order, as before.
const SCOPE = process.env.SCOPE || 'answers';
const FAME_MIN = Number(process.env.FAME_MIN || 55);
const LEAGUES = existsSync(`${OUT}/leagues-2026-27.json`) ? read(`${OUT}/leagues-2026-27.json`) : {};
const clubLeague = new Map(Object.entries(LEAGUES).flatMap(([lg, cs]) => cs.flatMap((c) => [c.article, ...c.labels].map((n) => [n, lg]))));
/** The big-five league he plays in now, by his career's open spells; null if none. */
const leagueNow = (id) => {
  for (const [c, from, to] of careers.p?.[id] || []) if (to == null && (from >= 2016 || (byId.get(id)?.born || 0) >= 1988) && clubLeague.has(careers.c[c])) return clubLeague.get(careers.c[c]);
  return null;
};
// In the pool but famous for something else (their Wikidata description, read
// 3 Dec 2026): nobody guesses them, and their Commons categories are huge.
const NOT_FOOTBALL = new Set(['Q7085', 'Q57641', 'Q122003', 'Q57775', 'Q152274', 'Q202693']); // Bohr, Orbán, Iglesias, Borissov, Beneš, Nesbø
if (!['answers', 'bank'].includes(SCOPE)) { console.error(`SCOPE must be answers or bank, not ${SCOPE}`); process.exit(1); }
const targets = SCOPE === 'bank'
  ? pool.map((p) => p.id).filter((id) => !live(id) && !NOT_FOOTBALL.has(id) && (leagueNow(id) || (byId.get(id).fame || 0) >= FAME_MIN)).sort((a, b) => rank.get(a) - rank.get(b))
  : answers.filter((id) => byId.has(id) && !live(id)).sort((a, b) => era(a) - era(b) || rank.get(a) - rank.get(b));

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
if (!['summary', 'sheet', 'secondsheet'].includes(PHASE) && !CHECK) {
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
// "faces": the cloud stand-in for the Mac's portrait tool, behind a small wrapper.
let PORTRAIT = '/nonexistent/portrait-is-mac-only';
if (['faces', 'second', 'third', 'facelook'].includes(PHASE) || (PHASE === 'sheet' && process.env.MP_PYTHON)) {
  const py = process.env.MP_PYTHON;
  if (!py || !existsSync(py)) { console.error('faces: set MP_PYTHON to a python with mediapipe 0.10.21 (e.g. uv venv -p 3.12; uv pip install mediapipe==0.10.21 opencv-python-headless)'); process.exit(1); }
  PORTRAIT = resolve(WORK, 'portrait-mp.sh');
  writeFileSync(PORTRAIT, `#!/bin/sh\nexec "${py}" "${resolve('scripts/facebox/portrait_mp.py')}" "$@" 2>/dev/null\n`, { mode: 0o755 });
}
// Every thumbnail fetched is also kept in WORK/thumbs (out of git), for "sheet".
const keepThumb = async (url, label, binary) => {
  // A thumbnail already kept is read from disk, not asked for again.
  const kept = binary && current?.id && label.startsWith('img ') && `${WORK}/thumbs/${current.id}/${thumbName(label.slice(4))}`;
  if (kept && existsSync(kept)) return readFileSync(kept);
  const b = await net.get(url, label, binary);
  if (binary && b && current?.id && label.startsWith('img ')) { mkdirSync(`${WORK}/thumbs/${current.id}`, { recursive: true }); writeFileSync(`${WORK}/thumbs/${current.id}/${thumbName(label.slice(4))}`, b); }
  return b;
};
const thumbName = (file) => `${createHash('sha1').update(file).digest('hex').slice(0, 16)}.jpg`;
const pass = photoPass({
  userAgent: USER_AGENT, S, save: saveCache, work: WORK, portrait: PORTRAIT, pool, careers,
  cands: CANDS, descMax: 3000, followContinue: true, thumbWidth: THUMB_W, get: keepThumb,
  // As pass 3: its file-name rule, and its crop that centres a turned head.
  othersNamedRule: (f, player) => !!nameDoubt(f, player),
  cropFor: (f, img) => headCrop(f, img, f.yaw, { headTop: f.headTop }),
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
    scope: SCOPE,
    rule: SCOPE === 'bank'
      ? `a pool player whose photo is not both approved and in mysteryPhotoLean.json, who plays now in the Premier League, La Liga, Bundesliga, Serie A or Ligue 1 (2026–27 clubs), or whose fame is ${FAME_MIN} or more`
      : 'a Mystery answer whose photo is not both approved (mysteryPhotoReviewed.json) and in mysteryPhotoLean.json',
    order: SCOPE === 'bank' ? 'by fame (rank over the whole pool), most famous first' : 'playing now, then stopped in 2015 or later, then the rest; by fame (rank over the whole pool) in each',
    targets: targets.map((id) => ({ id, name: byId.get(id).name, era: ERAS[era(id)], rank: rank.get(id), ...(SCOPE === 'bank' ? { league: leagueNow(id), fame: byId.get(id).fame } : {}) })),
  });
  write(PLAN, plan, 1);
  saveStats();
  console.log(ERAS.map((e, k) => `${e}: ${targets.filter((i) => era(i) === k).length}`).join(' · '));
  if (SCOPE === 'bank') console.log(`bank: ${targets.length} players; playing now in the big five: ${targets.filter(leagueNow).length} (${Object.keys(LEAGUES).map((lg) => `${lg} ${targets.filter((i) => leagueNow(i) === lg).length}`).join(', ')}); others with fame ≥ ${FAME_MIN}: ${targets.filter((i) => !leagueNow(i)).length}; with a manifest already: ${targets.filter((i) => existsSync(`${OUT}/players/${i}.json`)).length}`);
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
  // Forty long titles can make an address Commons refuses (414): the missing
  // ones again, eight at a time.
  const missing = files.filter((f) => !(title(f) in S.meta));
  for (let i = 0; i < missing.length; i += 8) await metaFor(missing.slice(i, i + 8));
  saveCache();
  if (files.some((f) => !(title(f) in S.meta))) { console.log(`  ! ${id}: some file records could not be read, left for the next run`); current = null; return false; }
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
  const how = m.how || (m.isP18 ? 'P18' : m.direct ? 'category' : 'subcategory');
  const y = yearOf(m.date);
  return {
    order: i + 1, file: m.file, page: m.page,
    thumb: { url: m.thumb600, w: thumbW, h: Math.round((m.h * thumbW) / m.w), original: !(m.w > THUMB_W) },
    // The original's address is recorded, never fetched: the Mac's choose step asks Commons for a thumbnail of it.
    original: { w: m.w, h: m.h, mime: m.mime, url: m.url },
    licence: m.licence, author: m.author, date: m.date || null, object: m.object || '', desc: m.desc || '', cats: m.cats,
    how, paths: m.paths, photoKey: photoKey(m.file), photoNumber: photoNumber(m.file), ...(m.query && { query: m.query }), ...(m.uploader && { uploader: m.uploader }),
    passed: [
      how === 'photographer' ? `found among the uploads of Commons user "${m.uploader}", whose pictures already gave clean frames for other players, outside his own category; his whole name in its file name or title, its date inside his playing years, a football word in its categories or text` : how === 'commons search' ? `found by a search of all of Commons for "${m.query}", outside his own category; his whole name in its file name or title, its date inside his playing years, a football word in its categories or text` : how === 'P18' ? 'his own Wikidata image (P18)' : how === 'category' ? `in his own category "${m.paths.find((p) => p.length === 1)?.[0]}"` : `in "${m.paths[0].join(' > ')}", a subcategory whose title names him`,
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

// ── phase: faces ────────────────────────────────────────────────────────────
const FACES_VERSION = 1;
const isStandardThumb = (c) => !c.thumb?.original && /\/commons\/thumb\//.test(c.thumb?.url || '') && c.thumb.url.includes(`/${THUMB_W}px-`);
const facesDone = (id) => isDone(id) && read(manifestPath(id)).faces?.version === FACES_VERSION;
/** The record as metaFor() keeps it, rebuilt from a manifest's candidate. */
const metaOf = (c) => ({ file: c.file, w: c.original.w, h: c.original.h, mime: c.original.mime, url: c.original.url, thumb600: c.thumb.url, page: c.page,
  licence: c.licence, author: c.author, desc: c.desc, object: c.object, date: c.date || '', cats: c.cats });
/**
 * The cloud's order among frames that pass: pass 3's learned weights without
 * Vision's quality score (MediaPipe has none), so the turn counts for more.
 * Looking down past 15 degrees, a dark face or a small one is a flag, and a
 * flagged frame comes after every clean one.
 */
function cloudScore(f, v, player) {
  const y = yearOf(v.date), years = careerYears(player, careers), pitch = f.pitch ?? 0;
  return 25 * Math.min(1, Math.max(0, (f.sharp - SHARP_MIN) / 870))
    + 25 * Math.min(1, (v.face.h * v.h) / 710)
    + 25 * (1 - Math.min(1, Math.abs(f.yaw || 0) / YAW_MAX))
    + 10 * (1 - Math.min(1, (f.noseOffset || 0) / 0.2))
    - (pitch > 5 ? Math.min(20, pitch - 5) : pitch < -15 ? Math.min(8, (-15 - pitch) / 2) : 0)
    + (f.lum == null ? 0 : f.lum < 70 ? -15 : f.lum <= 200 ? 5 : 0)
    + (SHIRT.test((v.cats || []).join(' | ')) ? 5 : 0)
    + (years && y && y >= years.from - 1 && y <= years.to + 1 ? 5 : 0);
}
async function facesOf(id) {
  const man = read(manifestPath(id)); const player = byId.get(id);
  const cache = existsSync(cachePath(id)) ? read(cachePath(id)) : {};
  current = { id, cache };
  S.m = cache.m || {}; cache.m = S.m; S.meta = {};
  const list = man.candidates.filter(isStandardThumb);
  for (const c of list) S.meta[c.file] = metaOf(c);
  // Ten at a time: one start of the face tool per ten pictures.
  const todo = list.filter((c) => !(c.file in S.m)).map((c) => c.file);
  for (let i = 0; i < todo.length; i += 10) { await pass.measureBatch(todo.slice(i, i + 10)); saveCache(); }
  for (const f of todo) if (!(f in S.m)) S.m[f] = { faces: 0, err: 'not fetched' };
  for (const c of man.candidates) {
    if (!isStandardThumb(c)) { c.cloud = { ok: false, strike: 'no standard-width thumbnail (only the original file)' }; continue; }
    const v = pass.judge(c.file, player, 'category'); const f = S.m[c.file];
    const flags = v.ok ? Object.entries(v.flags).filter(([, b]) => b).map(([k]) => k) : [];
    if (v.ok && (f.pitch ?? 0) > 15) flags.push('lookingDown');
    c.cloud = {
      ok: v.ok, strike: v.strike, flags, clean: v.ok && !flags.length,
      measures: v.measures ? { ...v.measures, pitch: f.pitch != null ? Math.round(f.pitch) : null, faces: f.faces, facePx: f.facePx ?? null } : (f ? { faces: f.faces ?? 0 } : null),
      face: v.face || null, crop: v.crop ? { x: v.crop.x, y: v.crop.y, s: v.crop.s, side: v.crop.side, serves: v.crop.serves } : null,
      score: v.ok ? Math.round(cloudScore(f, v, player)) : null,
    };
  }
  const ranked = man.candidates.filter((c) => c.cloud.ok).sort((a, b) => (a.cloud.clean === b.cloud.clean ? 0 : a.cloud.clean ? -1 : 1) || b.cloud.score - a.cloud.score);
  ranked.forEach((c, i) => { c.cloud.rank = i + 1; });
  man.faces = {
    version: FACES_VERSION, at: new Date().toISOString(), by: 'MediaPipe 0.10.21 stand-in for Apple Vision (scripts/facebox/portrait_mp.py), pass 3 judge() and headCrop',
    measured: list.length, pass: ranked.length, clean: ranked.filter((c) => c.cloud.clean).length, best: ranked[0]?.file || null,
    note: 'Cloud numbers only order the frames; the Mac measures again with Vision and the owner reviews every picture.',
  };
  write(manifestPath(id), man, 1);
  rmSync(cachePath(id), { force: true });
  current = null;
  console.log(`${stamp()} ${man.era}, ${String(man.rank).padStart(4)} ${id} ${man.name}: ${list.length} measured, ${man.faces.pass} pass pass 3's rules, ${man.faces.clean} clean · ${net.stats.s429} 429s so far`);
}
if (PHASE === 'faces') {
  const ids = ARGS.filter((a) => !a.startsWith('--'));
  const list = (ids.length ? targets.filter((i) => ids.includes(i)) : targets).filter(isDone);
  const left = list.filter((id) => !facesDone(id));
  console.log(`${stamp()} ${list.length} listed players, ${list.length - left.length} already measured; one request at a time`);
  for (const id of left) await facesOf(id);
  saveStats();
  writeSummary();
  const open = targets.filter((id) => !facesDone(id));
  console.log(`${stamp()} ${open.length ? `${open.length} not measured yet (not listed, or stopped): run the same command again` : 'every target measured'}`);
  if (open.length) process.exitCode = 8;
}

// ── The owner's bar (3 Dec 2026) ────────────────────────────────────────────
// "We can not have blurry photos, especially for current players", and a
// current player's photo should be recent (Giroud's 2012 frame was "not good
// enough and it is old"). A frame is good only if it is clean on the cloud's
// measures and sharp enough; for a player playing now, also dated RECENT_FROM or later.
const RECENT_FROM = 2022, SHARP_GOOD = 300, SHARP_GOOD_NOW = 600;
// A player 25 or older this season (by birth year) has changed less: photos from
// 2020 on count as recent for him (Alex, 3 Dec 2026). Younger players keep 2022.
const SENIOR_FROM = 2020, SENIOR_AGE = 25, SEASON_YEAR = 2026;
const recentFrom = (man) => ((SEASON_YEAR - (byId.get(man.id)?.born || SEASON_YEAR)) >= SENIOR_AGE ? SENIOR_FROM : RECENT_FROM);
const isNow = (man) => man.era === ERAS[0];
function shortOf(c, man) {
  if (!c.cloud?.clean) return c.cloud?.ok ? `flagged: ${c.cloud.flags.join(', ')}` : 'does not pass';
  const why = [];
  if (!(c.cloud.measures.sharp >= (isNow(man) ? SHARP_GOOD_NOW : SHARP_GOOD))) why.push(`soft (sharpness ${c.cloud.measures.sharp})`);
  const y = yearOf(c.date);
  if (isNow(man) && !(y >= recentFrom(man))) why.push(y ? `old (${y})` : 'undated');
  return why.join(', ');
}
const isGood = (c, man) => !shortOf(c, man);
const hasGood = (man) => man.candidates.some((c) => isGood(c, man)) || (man.secondLook?.list || []).some((c) => isGood(c, man));

// ── phase: wider ────────────────────────────────────────────────────────────
const WIDER_VERSION = 1;
let widerSearched = false;
const FOOTBALL = /football|soccer|f[uú]tbol|futebol|calcio|fu(ß|ss)ball|voetbal|fotball|fotboll|piłka|futbol|\bF\.?C\.?\b|\bC\.?F\.?\b|\bU\.?E\.?F\.?A\b|\bFIFA\b|world cup|copa|liga|league|serie a|bundesliga|eredivisie|ligue|premier|national team|seleção|selección|match|stadium|stadion|estadio/i;
/** Players whose own category gave no clean cloud frame (or nothing at all). */
const needsWider = (id) => { if (!isDone(id)) return false; const d = read(manifestPath(id)); return !d.wider && d.faces && !hasGood(d); };
async function widerOf(id) {
  const man = read(manifestPath(id)); const player = byId.get(id);
  const names = wholeNames(player, man.category);
  const cache = existsSync(cachePath(id)) ? read(cachePath(id)) : {};
  current = { id, cache };
  S.meta = cache.meta || {}; cache.meta = S.meta;
  const w = { version: WIDER_VERSION, queries: [], found: 0, removed: {}, added: 0 };
  // 1. The search: his whole name as a phrase, pictures only, at least 500 px wide; two pages of 100.
  const hits = new Map();
  if (!cache.hits) {
    for (const n of names) {
      const q = `"${n}" filetype:bitmap filew:>499`;
      w.queries.push(q);
      let offset = 0;
      for (let page = 0; page < 2; page++) {
        const j = await get(`${API}?action=query&format=json&list=search&srnamespace=6&srlimit=100&srinfo=&srprop=&sroffset=${offset}&srsearch=${encodeURIComponent(q)}`, `search ${n}`);
        if (!j) { console.log(`  ! ${id}: the search did not answer, left for the next run`); saveCache(); current = null; return; }
        for (const r of j.query?.search || []) if (!hits.has(r.title)) hits.set(r.title.replace(/^File:/, ''), n);
        if (!j.continue) break;
        offset = j.continue.sroffset;
      }
    }
    // A famous footballer's whole name finds something; nothing at all on the first player means the query is wrong.
    if (!hits.size && !widerSearched) stop(5, `the search for ${player.name} found nothing: check the query (${w.queries.join(' ; ')})`);
    widerSearched = true;
    cache.hits = [...hits]; cache.queries = w.queries; saveCache();
  } else { for (const [f, n] of cache.hits) hits.set(f, n); w.queries = cache.queries; }
  w.found = hits.size;
  if (!(await addFrom(id, man, player, names, hits, w, 'commons search', 'query'))) return;
  man.wider = w;
  finishAdd(id, man, w);
  console.log(`${stamp()} ${man.era}, ${String(man.rank).padStart(4)} ${id} ${man.name}: ${w.found} found, ${w.added} new candidates · ${net.stats.s429} 429s so far`);
}

/**
 * Steps 2 and 3 for files found outside his own category (the wider search and
 * the photographers' uploads): the file-name rules, the record, pass 3's rules
 * and the three for a file outside his category. hits: Map(file -> what found it).
 * Returns false when some records could not be read (left for the next run).
 */
async function addFrom(id, man, player, names, hits, w, how, foundKey) {
  const years = careerYears(player, careers);
  const seen = new Set([...man.candidates.map((c) => c.file), ...(man.someoneElse || []).map((x) => x[0]), ...(man.doubts || []).map((x) => x[0])]);
  const own = new Set(man.candidates.map((c) => photoKey(c.file)));
  const bump = (k, n = 1) => { if (n) w.removed[k] = (w.removed[k] || 0) + n; };
  // 2. The file name, as "candidates" does, and nothing he already has.
  const no = rejectedFiles(id), theirs = othersFiles(id);
  const files = [];
  for (const f of hits.keys()) {
    if (seen.has(f) || own.has(photoKey(f))) bump('already in his list, or already set aside there');
    else if (!isPicture(f)) bump('not a picture');
    else if (sameAsAny(f, no)) bump('the owner rejected this photograph (an earlier pick of his, not approved)');
    else if (sameAsAny(f, theirs)) bump('shown for another player');
    else if (ART.test(f)) bump('art, by its name');
    else if (SCENE.test(f)) bump('a scene, by its name');
    else { const x = nameDoubt(f, player); if (x) bump(`file name: ${x.how}`); else files.push(f); }
  }
  for (let i = 0; i < files.length; i += 8) await metaFor(files.slice(i, i + 8));
  saveCache();
  if (files.some((f) => !(title(f) in S.meta))) { console.log(`  ! ${id}: some file records could not be read, left for the next run`); current = null; return false; }
  // 3. Its record, with pass 3's rules and the three for a file outside his category.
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
    if (!(m.w >= 400 && m.h >= 400 && m.w / m.h <= 1.6)) { bump('under 400 px, or very wide'); continue; }
    if (!namesWhole(`${title(m.file).replace(/\.[a-z]+$/i, '')} | ${m.object || ''}`, names)) { bump('outside his category: his whole name not in its file name or title'); continue; }
    if (!aloneIn(m, names, safeFor(id))) { bump('outside his category: a one-word name with another name beside it (e.g. "Oscar Verhoeven")'); continue; }
    if (!y || !years || y < years.from - 1 || y > years.to + 1) { bump('outside his category: no date, or a date outside his playing years'); continue; }
    if (!FOOTBALL.test(`${(m.cats || []).join(' | ')} | ${m.desc || ''} | ${m.object || ''}`)) { bump('outside his category: no football word in its categories or text'); continue; }
    const d = identityDoubt(m, { player, category: man.category, names, index, byId, careers, paths: [], direct: false, isP18: false });
    if (d) { bump(d.step); (man.doubts ||= []).push([m.file, d.step, d.why]); continue; }
    const x = otherInDescription(`${m.object || ''}. ${m.desc || ''}`, player, people, known);
    if (x) { bump(`description: ${x.how}`); (man.doubts ||= []).push([m.file, `description: ${x.how}`, x.word]); continue; }
    if (metas.some((x2) => photoKey(x2.file) === photoKey(m.file))) { bump('the same photograph twice'); continue; }
    metas.push({ ...m, paths: [], direct: false, isP18: false, how, [foundKey]: hits.get(f) });
  }
  const start = man.candidates.length;
  for (const [i, m] of measureOrder(metas, player).entries()) man.candidates.push(candidate(m, start + i, player, names));
  w.added = metas.length; w.at = new Date().toISOString();
  return true;
}
function finishAdd(id, man, w) {
  // The faces are measured again, his own frames from the kept thumbnails.
  if (w.added) delete man.faces;
  write(manifestPath(id), man, 1);
  rmSync(cachePath(id), { force: true });
  current = null;
}
if (PHASE === 'wider') {
  const ids = ARGS.filter((a) => !a.startsWith('--'));
  const list = (ids.length ? targets.filter((i) => ids.includes(i)) : targets).filter(needsWider);
  if (CHECK) { console.log(`${list.length} players need the wider search: ${list.map((i) => byId.get(i).name).join(', ')}`); process.exit(0); }
  console.log(`${stamp()} ${list.length} players without a clean frame from their own category; one request at a time`);
  for (const id of list) await widerOf(id);
  saveStats();
  writeSummary();
}

// ── phase: photographers ────────────────────────────────────────────────────
// The owner's best frames so far (Dembélé, Leão, Jordi Alba, 3 Dec 2026) are all
// one photographer's match series. So: who uploaded the clean frames the cloud
// found; every upload of those whose clean frames cover two players or more;
// each file whose name carries a target's whole name goes through exactly the
// rules of the wider search (addFrom). Only names and records are read here;
// "faces" then measures the new candidates.
const PHOTOG_VERSION = 1;
const PHOTOG_MIN_PLAYERS = 2;
const PHOTOG_MAX_PAGES = 60; // 500 files a page: the latest 30,000 uploads per uploader
// Bots move other people's files in bulk (Flickr transfers, crops): not a photographer's series.
const BOT = /bot\b|bot \(|flickrevie/i;
const UPLOADERS = `${WORK}/uploaders.json`;
const uploadsPath = (u) => `${WORK}/uploads-${u.replace(/[^\w.-]+/g, '_')}.json`;
async function uploadersOfCleanFrames() {
  if (existsSync(UPLOADERS)) return read(UPLOADERS);
  const byFile = new Map();
  for (const id of targets.filter(isDone)) for (const c of read(manifestPath(id)).candidates) if (c.cloud?.clean) byFile.set(c.file, [...(byFile.get(c.file) || []), id]);
  const files = [...byFile.keys()], who = {};
  for (let i = 0; i < files.length; i += 20) {
    const batch = files.slice(i, i + 20);
    const j = await get(`${API}?action=query&format=json&prop=imageinfo&iiprop=user&iilimit=1&titles=${encodeURIComponent(batch.map((f) => 'File:' + f).join('|'))}`, `uploaders ${i}`);
    if (!j) { console.log(`  ! the uploaders of batch ${i} could not be read; run again`); process.exit(8); }
    for (const pg of Object.values(j.query?.pages || {})) { const u = pg.imageinfo?.[0]?.user; const f = title((pg.title || '').replace(/^File:/, '')); if (u && byFile.has(f)) for (const id of byFile.get(f)) (who[u] ||= new Set()).add(id); }
  }
  const out = Object.entries(who).map(([user, s]) => ({ user, players: s.size })).sort((a, b) => b.players - a.players);
  write(UPLOADERS, { at: new Date().toISOString(), cleanFrames: files.length, uploaders: out }, 1);
  return read(UPLOADERS);
}
async function uploadsOf(user) {
  const p = uploadsPath(user);
  const had = existsSync(p) ? read(p) : { user, files: [], next: null, done: false, pages: 0 };
  while (!had.done && had.pages < PHOTOG_MAX_PAGES) {
    const j = await get(`${API}?action=query&format=json&list=allimages&aiuser=${encodeURIComponent(user)}&aisort=timestamp&aidir=descending&ailimit=500&aiprop=timestamp${had.next ? `&aicontinue=${encodeURIComponent(had.next)}` : ''}`, `uploads ${user} ${had.pages}`);
    if (!j) { console.log(`  ! the uploads of ${user} stopped at page ${had.pages}; run again`); write(p, had, 0); return null; }
    for (const a of j.query?.allimages || []) had.files.push(title(a.title.replace(/^File:/, '')));
    had.pages++; had.next = j.continue?.aicontinue || null; had.done = !had.next;
    write(p, had, 0);
  }
  if (!had.done) console.log(`  ${user}: stopped at ${PHOTOG_MAX_PAGES} pages (${had.files.length} files)`);
  return had.files;
}
if (PHASE === 'photographers') {
  const ids = ARGS.filter((a) => !a.startsWith('--'));
  const list = (ids.length ? targets.filter((i) => ids.includes(i)) : targets).filter((id) => isDone(id) && !read(manifestPath(id)).photographers);
  if (CHECK && !existsSync(UPLOADERS)) { console.log(`${list.length} players to look for; the uploaders of the clean frames are not read yet (that is the first step); nothing was sent`); process.exit(0); }
  const up = await uploadersOfCleanFrames();
  const users = [...new Set([...up.uploaders.filter((u) => u.players >= PHOTOG_MIN_PLAYERS && !BOT.test(u.user)).map((u) => u.user), ...(process.env.PHOTOGRAPHERS || '').split(',').map((x) => x.trim()).filter(Boolean)])];
  console.log(`${stamp()} ${up.cleanFrames} clean frames from ${up.uploaders.length} uploaders; reading the uploads of ${users.length} with clean frames for ${PHOTOG_MIN_PLAYERS}+ players: ${users.join(', ')}`);
  if (CHECK) { console.log(`${list.length} players to look for; nothing else sent`); process.exit(0); }
  const uploads = new Map();
  for (const u of users) { const f = await uploadsOf(u); if (!f) process.exit(8); uploads.set(u, f); console.log(`${stamp()} ${u}: ${f.length} uploads · ${net.stats.s429} 429s so far`); }
  let added = 0, withNew = 0;
  for (const id of list) {
    const man = read(manifestPath(id)); const player = byId.get(id);
    const names = wholeNames(player, man.category);
    const cache = existsSync(cachePath(id)) ? read(cachePath(id)) : {};
    current = { id, cache }; S.meta = cache.meta || {}; cache.meta = S.meta;
    const hits = new Map();
    for (const [u, files] of uploads) for (const f of files) if (!hits.has(f) && namesWhole(f.replace(/\.[a-z]+$/i, ''), names)) hits.set(f, u);
    const w = { version: PHOTOG_VERSION, uploaders: users, found: hits.size, removed: {}, added: 0 };
    if (hits.size && !(await addFrom(id, man, player, names, hits, w, 'photographer', 'uploader'))) continue;
    w.at ||= new Date().toISOString();
    man.photographers = w;
    finishAdd(id, man, w);
    added += w.added; if (w.added) withNew++;
    if (hits.size) console.log(`${stamp()} ${man.era}, ${String(man.rank).padStart(4)} ${id} ${man.name}: ${w.found} named in the uploads, ${w.added} new candidates · ${net.stats.s429} 429s so far`);
  }
  saveStats();
  writeSummary();
  console.log(`${stamp()} photographers: ${list.length} players looked for, ${withNew} with new candidates, ${added} added`);
}

// ── phase: second ───────────────────────────────────────────────────────────
// A second look the owner asked for (3 Dec 2026): files directly in the player's
// own Commons category that pass every rule but one, his whole name in the
// file's name or description. They are NOT candidates: they go to a separate
// list, man.secondLook, which pass 3's import does not read, and onto their own
// page for the owner to judge by eye. Stricter than the main list:
//   · in his own category or its year folders ("<category> in 2017"), where its
//     date must agree with the folder's year; never in any other subcategory
//   · every other identity rule passes, with his name taken from the category
//   · a date, if it has one, inside his playing years ±1
//   · exactly one face in the picture, and a clean frame on the cloud's measures
//   · sharp: at least SECOND_SHARP, and SECOND_SHARP_NOW for players playing now
const SECOND_VERSION = 1;
const SECOND_SHARP = 300, SECOND_SHARP_NOW = 600; // pass 3's own floor is SHARP_MIN (150)
const WHOLE = 'his whole name is not in its name or description';
const needsSecond = (id) => { if (!isDone(id)) return false; const d = read(manifestPath(id)); return !d.secondLook && d.faces && !hasGood(d) && (d.removed?.[WHOLE] || 0) > 0; };
async function secondOf(id) {
  const man = read(manifestPath(id)); const player = byId.get(id); const category = man.category;
  const names = wholeNames(player, category);
  const cache = existsSync(cachePath(id)) ? read(cachePath(id)) : {};
  current = { id, cache };
  S.meta = cache.meta || {}; cache.meta = S.meta;
  const out = { version: SECOND_VERSION, rule: 'own category only, his name from the category; one face, clean, sharp', listed: 0, removed: {}, measured: 0, kept: 0, list: [] };
  const bump = (k, n = 1) => { if (n) out.removed[k] = (out.removed[k] || 0) + n; };
  // 1. His own category and its year folders ("<his category> in 2017", under
  // "… by year" or not); pass 3's own walk, nothing deeper or named otherwise.
  if (!cache.walk) {
    const w = await walk(player, category, names);
    if (w.broken) { console.log(`  ! ${id}: could not finish reading "${w.broken}", left for the next run`); saveCache(); current = null; return; }
    cache.walk = w; saveCache();
  }
  const esc = category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const yearFolder = new RegExp(`^${esc} in (\\d{4})$`);
  const own = (paths) => paths.filter((p) => p.length === 1 || (yearFolder.test(p[p.length - 1]) && p.slice(1, -1).every((q) => q === `${category} by year`)));
  cache.own = Object.keys(cache.walk.files).filter((f) => own(cache.walk.files[f]).length);
  out.listed = cache.own.length;
  // 2. The file-name rules, and nothing already in his lists.
  const seen = new Set([...man.candidates.map((c) => c.file), ...(man.someoneElse || []).map((x) => x[0]), ...(man.doubts || []).map((x) => x[0])]);
  const keys = new Set(man.candidates.map((c) => photoKey(c.file)));
  const no = rejectedFiles(id), theirs = othersFiles(id);
  const files = [];
  for (const f of cache.own) {
    if (seen.has(f) || keys.has(photoKey(f))) bump('already in his lists');
    else if (!isPicture(f)) bump('not a picture');
    else if (sameAsAny(f, no)) bump('the owner rejected this photograph (an earlier pick of his, not approved)');
    else if (sameAsAny(f, theirs)) bump('shown for another player');
    else if (ART.test(f)) bump('art, by its name');
    else if (SCENE.test(f)) bump('a scene, by its name');
    else { const x = nameDoubt(f, player); if (x) bump(`file name: ${x.how}`); else files.push(f); }
  }
  for (let i = 0; i < files.length; i += 8) await metaFor(files.slice(i, i + 8));
  saveCache();
  if (files.some((f) => !(title(f) in S.meta))) { console.log(`  ! ${id}: some file records could not be read, left for the next run`); current = null; return; }
  // 3. Every record rule, and every identity rule but the one.
  const years = careerYears(player, careers);
  const metas = [];
  for (const f of files) {
    const m = S.meta[title(f)];
    if (!m) { bump('no record on Commons'); continue; }
    if (sameAsAny(m.file, no) || sameAsAny(m.file, theirs)) { bump('rejected, or shown for another player'); continue; }
    const y = yearOf(m.date);
    if (!/jpe?g|png|tiff?/i.test(m.mime || '') || !FREE.test(m.licence) || NOTFREE.test(m.licence) || !m.author || /unknown/i.test(m.author)) { bump('licence or author'); continue; }
    if (ART.test(`${m.file} ${m.desc} ${m.object} ${m.author} ${(m.cats || []).join(' ')}`)) { bump('art, by its text or categories'); continue; }
    if (SCENE.test(`${m.file} ${m.desc} ${m.object}`)) { bump('a scene, by its text'); continue; }
    if (y && !(y >= player.born + 15)) { bump('dated before he was 15'); continue; }
    if (y && years && (y < years.from - 1 || y > years.to + 1)) { bump('dated outside his playing years ±1'); continue; }
    if (!(m.w >= 400 && m.h >= 400 && m.w / m.h <= 1.6)) { bump('under 400 px, or very wide'); continue; }
    const paths = own(cache.walk.files[f] || []); const direct = paths.some((p) => p.length === 1);
    // A year folder: pass 3's rule for a subcategory, a date that agrees with its year, still holds.
    const ctx = { player, category, names, index, byId, careers, paths, direct, isP18: false };
    const first = identityDoubt(m, ctx);
    if (!first) { bump('passes everything: belongs in the main list, left for "candidates"'); continue; }
    if (first.step !== WHOLE) { bump(first.step); continue; }
    // His name from his own category: every later identity rule still runs.
    const d = identityDoubt({ ...m, object: `${names[0]} | ${m.object || ''}` }, ctx);
    if (d) { bump(d.step); continue; }
    const x = otherInDescription(`${m.object || ''}. ${m.desc || ''}`, player, people, known);
    if (x) { bump(`description: ${x.how}`); continue; }
    if (metas.some((x2) => photoKey(x2.file) === photoKey(m.file))) { bump('the same photograph twice'); continue; }
    metas.push({ ...m, paths, direct, isP18: false, how: 'second look' });
  }
  // 4. Faces, as "faces" measures them; only one clean, sharp face stays.
  const list = measureOrder(metas, player).map((m, i) => candidate(m, i, player, names)).filter(isStandardThumb);
  bump('no standard-width thumbnail', metas.length - list.length);
  S.m = cache.m || {}; cache.m = S.m;
  // judge() also asks that the file name him; here his name comes from his own category, as above.
  for (const c of list) { const m = metaOf(c); S.meta[c.file] = { ...m, object: `${names[0]} | ${m.object || ''}` }; }
  const todo = list.filter((c) => !(c.file in S.m)).map((c) => c.file);
  for (let i = 0; i < todo.length; i += 10) { await pass.measureBatch(todo.slice(i, i + 10)); saveCache(); }
  const floor = man.era === ERAS[0] ? SECOND_SHARP_NOW : SECOND_SHARP;
  for (const c of list) {
    const f = S.m[c.file];
    if (!f) { bump('thumbnail not fetched'); continue; }
    const v = pass.judge(c.file, player, 'category');
    const flags = v.ok ? Object.entries(v.flags).filter(([, b]) => b).map(([k]) => k) : [];
    if (v.ok && (f.pitch ?? 0) > 15) flags.push('lookingDown');
    out.measured++;
    if (!v.ok) { bump(`face: ${v.strike}`); continue; }
    if (f.faces !== 1) { bump('more than one face in the picture'); continue; }
    if (flags.length) { bump(`face: ${flags.join(', ')}`); continue; }
    if (!(v.measures.sharp >= floor)) { bump(`not sharp enough (under ${floor})`); continue; }
    c.cloud = { ok: true, clean: true, flags: [], measures: { ...v.measures, pitch: f.pitch != null ? Math.round(f.pitch) : null, faces: f.faces, facePx: f.facePx ?? null },
      face: v.face, crop: { x: v.crop.x, y: v.crop.y, s: v.crop.s, side: v.crop.side, serves: v.crop.serves }, score: Math.round(cloudScore(f, v, player)) };
    c.passed[0] = `${c.paths.some((p) => p.length === 1) ? `directly in his own category "${category}"` : `in his own year folder "${c.paths[0][c.paths[0].length - 1]}", its date agreeing`}; his whole name is NOT in its file name or description (a second look, for the owner's eye)`;
    out.list.push(c);
  }
  out.list.sort((a, b) => b.cloud.score - a.cloud.score);
  out.list.forEach((c, i) => { c.cloud.rank = i + 1; });
  out.kept = out.list.length; out.at = new Date().toISOString(); out.sharpFloor = floor;
  man.secondLook = out;
  write(manifestPath(id), man, 1);
  rmSync(cachePath(id), { force: true });
  current = null;
  console.log(`${stamp()} ${man.era}, ${String(man.rank).padStart(4)} ${id} ${man.name}: ${out.listed} in his category, ${metas.length} pass the rules, ${out.measured} measured, ${out.kept} kept · ${net.stats.s429} 429s so far`);
}
if (PHASE === 'second') {
  const ids = ARGS.filter((a) => !a.startsWith('--'));
  const list = (ids.length ? targets.filter((i) => ids.includes(i)) : targets).filter(needsSecond);
  if (CHECK) { console.log(`${list.length} players for a second look: ${list.map((i) => byId.get(i).name).join(', ')}; nothing was sent`); process.exit(0); }
  console.log(`${stamp()} ${list.length} players for a second look; one request at a time`);
  for (const id of list) await secondOf(id);
  saveStats();
  writeSummary();
}

// ── phase: onename ──────────────────────────────────────────────────────────
// 3 Dec 2026: the photographers' search took "Oscar Verhoeven Red Bulls v San
// Diego" for Oscar (Q19497), whose whole name is one word. The search steps now
// apply oneWordNameAlone; this phase applies it to what they found before, with
// no request: files found outside his category (wider search, photographers,
// third look) that fail it leave his lists and are kept in man.doubts.
if (PHASE === 'onename') {
  const OUTSIDE = new Set(['photographer', 'commons search']);
  const WHY = 'outside his category: a one-word name with another name beside it (e.g. "Oscar Verhoeven")';
  let n = 0;
  for (const id of targets.filter(isDone)) {
    const man = read(manifestPath(id)); const names = wholeNames(byId.get(id), man.category); const safe = safeFor(id);
    const bad = (c) => !aloneIn(c, names, safe);
    const out = [...man.candidates.filter((c) => OUTSIDE.has(c.how) && bad(c)), ...(man.thirdLook?.list || []).filter(bad)];
    if (!out.length) continue;
    n += out.length;
    console.log(`${man.name}: ${out.map((c) => c.file).join(' · ')}`);
    if (CHECK) continue;
    const gone = new Set(out.map((c) => c.file));
    man.candidates = man.candidates.filter((c) => !gone.has(c.file));
    if (man.thirdLook) { man.thirdLook.list = man.thirdLook.list.filter((c) => !gone.has(c.file)); man.thirdLook.kept = man.thirdLook.list.length; }
    man.removed[WHY] = (man.removed[WHY] || 0) + out.length;
    for (const c of out) (man.doubts ||= []).push([c.file, WHY, '']);
    write(manifestPath(id), man, 1);
  }
  console.log(`${n} files found outside a player's category fail the one-word name check${CHECK ? '; nothing was changed' : ' and left his lists'}`);
  if (!CHECK) writeSummary();
}

// ── phase: third ────────────────────────────────────────────────────────────
// The owner's bar (3 Dec 2026): every player at the level of the Dembélé, Leão
// and Ferran Torres frames (Bryan Berlin's 2026 match photos). TOP says what
// that level is, on the cloud's measures. A third look, for players without such
// a frame: files pass 3 set aside on a name check (man.doubts) that often
// misfires on match photos: a word in the description that is also some
// player's last name ("arena", "march", "trafford"), the file also being filed
// under a teammate, or its text naming another player. Only files whose own
// NAME carries his whole name are looked at, and only one clean face at the top
// level is kept. Pass 3's rules are not changed: like the second look, this is
// a separate list (man.thirdLook) that pass 3's import does not read, for the
// owner to check by eye that it is him.
const THIRD_VERSION = 2; // 2: 2020 on for current players 25 or older
// Playing now: a photo from recentFrom on, or seniorFrom for a player 25 or older (recentFrom(man), above).
// Alex's bar (3 Dec 2026), set by the photos he approved on the first-batch page
// (Laporte turned 20°, Maldini sharpness 547 and a 345 px face, Ginter 2019,
// Akinfeev 2009). Was 18°, 10°, 1000, 600 px and a recent photo. For a player
// playing now an older photo still counts, marked with its year for him to judge.
const TOP = { yaw: 22, pitch: 12, sharp: 500, faceOrigPx: 150, recentFrom: 2022 };
// Alex, later the same day: "slightly lower resolution standards for players who
// retired a while ago as cameras were not as good back then, but current players
// and recently retired players should have excellent photos". Playing now or
// stopped in 2015 or later (ERAS[0], ERAS[1]): sharpness 1000 and a 600 px face.
// Alex's verdicts that evening: "baresi is not top level, akinfeev one is top
// level". Akinfeev's photo (2009, in CSKA kit, face 155 px in a 565 px original,
// sharpness 823) is top level for a current player, so the floor is sharpness
// 800 and a 150 px face for everyone, 500 sharpness for an older retiree.
// Baresi's (2012, in a suit at a microphone, 15 years after he stopped) is not:
// a retired player's photo must be from his playing days (PLAYING_SLACK below).
const TOP_RECENT = { sharp: 800, faceOrigPx: 150 };
const PLAYING_SLACK = 2;
// Alex, the same evening: "manager photos are fine for managers". People known
// chiefly as managers (OUT/managers.json, kept by hand) may be shown from their
// managing years.
const MANAGERS = existsSync(join(OUT, 'managers.json')) ? JSON.parse(readFileSync(join(OUT, 'managers.json'), 'utf8')).managers || {} : {};
const inPlayingDays = (c, man) => {
  if (isNow(man) || MANAGERS[man.id]) return true;
  const y = yearOf(c.date), years = careerYears(byId.get(man.id), careers);
  return !!(y && years && y <= years.to + PLAYING_SLACK);
};
// A legend with no career on file can land in ERAS[1] (Maldini, retired 2009;
// van der Sar, 2011): anyone born before 1971 takes the older cameras' bar.
const topBar = (man) => (man.era === ERAS[0] || (man.era === ERAS[1] && (byId.get(man.id)?.born || 0) >= 1971) ? { ...TOP, ...TOP_RECENT } : TOP);
const facePxOrig = (c) => (c.cloud?.measures?.facePx || 0) * (c.original?.w || 0) / (c.thumb?.w || THUMB_W);
const isTop = (c, man) => {
  const x = c.cloud?.measures;
  if (!c.cloud?.ok || (c.cloud.flags || []).length || !x || x.faces !== 1) return false;
  const b = topBar(man);
  if (!(Math.abs(x.yaw) <= b.yaw && Math.abs(x.pitch ?? 0) <= b.pitch && x.sharp >= b.sharp && facePxOrig(c) >= b.faceOrigPx)) return false;
  return inPlayingDays(c, man);
};
const topOld = (c, man) => isNow(man) && !((yearOf(c.date) || 0) >= recentFrom(man));
const topShort = (c, man) => {
  const x = c.cloud.measures, out = [], b = topBar(man);
  if (Math.abs(x.yaw) > b.yaw) out.push(`turned ${x.yaw}°`);
  if (Math.abs(x.pitch ?? 0) > b.pitch) out.push(`tilted ${x.pitch}°`);
  if (x.sharp < b.sharp) out.push(`sharpness ${x.sharp}`);
  if (facePxOrig(c) < b.faceOrigPx) out.push(`face ${Math.round(facePxOrig(c))} px in the original`);
  if (x.faces !== 1) out.push('more than one face');
  if (!inPlayingDays(c, man)) out.push(`from ${yearOf(c.date) || 'no date'}, after his playing days`);
  return out.length ? `short of the top level: ${out.join(', ')}` : 'short of the top level';
};
const hasTop = (man) => [...man.candidates, ...(man.secondLook?.list || []), ...(man.thirdLook?.list || [])].some((c) => isTop(c, man));
const THIRD_REASONS = [/^description: another player's last name$/, /^also in another person's category$/, /^its text names another player$/];
const needsThird = (id) => { if (!isDone(id)) return false; const d = read(manifestPath(id)); return (d.thirdLook?.version || 0) < THIRD_VERSION && d.faces && !hasTop(d) && (d.doubts || []).some(([, r]) => THIRD_REASONS.some((x) => x.test(r))); };
async function thirdOf(id) {
  const man = read(manifestPath(id)); const player = byId.get(id); const category = man.category;
  const names = wholeNames(player, category);
  const cache = existsSync(cachePath(id)) ? read(cachePath(id)) : {};
  current = { id, cache };
  S.meta = cache.meta || {}; cache.meta = S.meta;
  const out = { version: THIRD_VERSION, rule: 'set aside by a name check; his whole name in the file name; one clean face at the top level', top: TOP, looked: 0, removed: {}, measured: 0, kept: 0, list: [] };
  const bump = (k, n = 1) => { if (n) out.removed[k] = (out.removed[k] || 0) + n; };
  const seen = new Set(man.candidates.map((c) => c.file)); const keys = new Set(man.candidates.map((c) => photoKey(c.file)));
  const no = rejectedFiles(id), theirs = othersFiles(id);
  const why = new Map();
  for (const [f, r, d] of man.doubts || []) {
    if (!THIRD_REASONS.some((x) => x.test(r))) continue;
    out.looked++;
    if (seen.has(f) || keys.has(photoKey(f))) bump('already in his lists');
    else if (!namesWhole(f.replace(/\.[a-z]+$/i, '').replace(/[_()-]/g, ' '), names)) bump('his whole name is not in its file name');
    else if (!oneWordNameAlone(f.replace(/\.[a-z]+$/i, ''), names, safeFor(id))) bump('a one-word name with another name beside it in its file name');
    else if (sameAsAny(f, no)) bump('the owner rejected this photograph (an earlier pick of his, not approved)');
    else if (sameAsAny(f, theirs)) bump('shown for another player');
    else why.set(f, `${r}${d ? ` (${d})` : ''}`);
  }
  const files = [...why.keys()];
  for (let i = 0; i < files.length; i += 8) await metaFor(files.slice(i, i + 8));
  saveCache();
  if (files.some((f) => !(title(f) in S.meta))) { console.log(`  ! ${id}: some file records could not be read, left for the next run`); current = null; return; }
  const years = careerYears(player, careers);
  const metas = [];
  for (const f of files) {
    const m = S.meta[title(f)];
    if (!m) { bump('no record on Commons'); continue; }
    const y = yearOf(m.date);
    if (y && years && (y < years.from - 1 || y > years.to + 1)) { bump('dated outside his playing years ±1'); continue; }
    if (isNow(man) && !(y >= recentFrom(man))) { bump(`playing now, and not dated ${recentFrom(man)} or later`); continue; }
    if (metas.some((x2) => photoKey(x2.file) === photoKey(m.file))) { bump('the same photograph twice'); continue; }
    metas.push({ ...m, paths: [['set aside by a name check']], direct: false, isP18: false, how: 'third look' });
  }
  const list = measureOrder(metas, player).map((m, i) => candidate(m, i, player, names)).filter(isStandardThumb);
  bump('no standard-width thumbnail', metas.length - list.length);
  S.m = cache.m || {}; cache.m = S.m;
  for (const c of list) S.meta[c.file] = metaOf(c);
  const todo = list.filter((c) => !(c.file in S.m)).map((c) => c.file);
  for (let i = 0; i < todo.length; i += 10) { await pass.measureBatch(todo.slice(i, i + 10)); saveCache(); }
  for (const c of list) {
    const f = S.m[c.file];
    if (!f) { bump('thumbnail not fetched'); continue; }
    const v = pass.judge(c.file, player, 'category');
    const flags = v.ok ? Object.entries(v.flags).filter(([, b]) => b).map(([k]) => k) : [];
    if (v.ok && (f.pitch ?? 0) > 15) flags.push('lookingDown');
    out.measured++;
    if (!v.ok) { bump(`face: ${v.strike}`); continue; }
    if (f.faces !== 1) { bump('more than one face in the picture'); continue; }
    if (flags.length) { bump(`face: ${flags.join(', ')}`); continue; }
    c.cloud = { ok: true, clean: true, flags: [], measures: { ...v.measures, pitch: f.pitch != null ? Math.round(f.pitch) : null, faces: f.faces, facePx: f.facePx ?? null },
      face: v.face, crop: { x: v.crop.x, y: v.crop.y, s: v.crop.s, side: v.crop.side, serves: v.crop.serves }, score: Math.round(cloudScore(f, v, player)) };
    if (!isTop(c, man)) { bump('below the top level (turn, tilt, sharpness or face size)'); continue; }
    c.passed[0] = `set aside by pass 3's name check: ${why.get(c.file)}; his whole name IS in its file name (a third look, for the owner's eye: check it is him)`;
    c.setAside = why.get(c.file);
    out.list.push(c);
  }
  out.list.sort((a, b) => b.cloud.score - a.cloud.score);
  out.list.forEach((c, i) => { c.cloud.rank = i + 1; });
  out.kept = out.list.length; out.at = new Date().toISOString();
  man.thirdLook = out;
  write(manifestPath(id), man, 1);
  rmSync(cachePath(id), { force: true });
  current = null;
  console.log(`${stamp()} ${man.era}, ${String(man.rank).padStart(4)} ${id} ${man.name}: ${out.looked} set aside, ${files.length} with his whole name in the file name, ${out.measured} measured, ${out.kept} at the top level · ${net.stats.s429} 429s so far`);
}
if (PHASE === 'third') {
  const ids = ARGS.filter((a) => !a.startsWith('--'));
  const all = (ids.length ? targets.filter((i) => ids.includes(i)) : targets).filter(isDone).map((i) => read(manifestPath(i)));
  console.log(`${stamp()} at the top level now: ${all.filter(hasTop).length} of ${all.length} players`);
  const list = (ids.length ? targets.filter((i) => ids.includes(i)) : targets).filter(needsThird);
  if (CHECK) { console.log(`${list.length} players for a third look: ${list.map((i) => byId.get(i).name).join(', ')}; nothing was sent`); process.exit(0); }
  console.log(`${stamp()} ${list.length} players for a third look; one request at a time`);
  for (const id of list) await thirdOf(id);
  saveStats();
  writeSummary();
  const after = targets.filter(isDone).map((i) => read(manifestPath(i)));
  console.log(`${stamp()} at the top level after the third look: ${after.filter(hasTop).length} of ${after.length} players`);
}

// ── phase: secondsheet ──────────────────────────────────────────────────────
if (PHASE === 'secondsheet') {
  const { default: sharp } = await import('sharp');
  const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rows = []; const none = [];
  for (const id of targets.filter(isDone)) {
    const man = read(manifestPath(id)); if (!man.secondLook) continue;
    const shown = [];
    for (const c of man.secondLook.list.slice(0, 4)) {
      const path = `${WORK}/thumbs/${id}/${thumbName(c.file)}`; if (!existsSync(path)) continue;
      const md = await sharp(path).metadata(); const k = c.cloud.crop; const side = Math.round(k.s * md.width);
      const left = Math.round(k.x * md.width), top = Math.round(k.y * md.height);
      const buf = await sharp(path).rotate().extract({ left, top, width: Math.min(side, md.width - left), height: Math.min(side, md.height - top) }).resize(220, 220).jpeg({ quality: 82 }).toBuffer();
      shown.push({ c, src: `data:image/jpeg;base64,${buf.toString('base64')}` });
    }
    if (shown.length) rows.push({ man, shown }); else none.push(man);
  }
  const eraOrder = (m) => ERAS.indexOf(m.era) * 1000 + (m.rank || 0);
  rows.sort((a, b) => eraOrder(a.man) - eraOrder(b.man));
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mystery photo second look</title>
<style>:root{--bg:#e7e4df;--ink:#121110;--panel:#fff;--mute:#5b5650;--line:#d3cec7;--brick:#c8371e}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#171513;--ink:#eeeae4;--panel:#221f1c;--mute:#a9a39b;--line:#3a3531}}
:root[data-theme=dark]{--bg:#171513;--ink:#eeeae4;--panel:#221f1c;--mute:#a9a39b;--line:#3a3531}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,sans-serif;padding:24px max(4vw,16px)}
h1{font-size:30px;line-height:1.1;margin:0 0 8px}h2{font-size:18px;margin:0 0 2px}p{max-width:75ch;color:var(--mute);margin:0 0 16px}
.p{background:var(--panel);border:1px solid var(--line);padding:12px;margin:0 0 12px}.p small{color:var(--mute)}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-top:10px}
.g figure{margin:0}.g img{width:100%;aspect-ratio:1;border-radius:50%;display:block}.g figcaption{font-size:12px;color:var(--mute);margin-top:4px;overflow-wrap:anywhere}
.g a{color:inherit}.tag{display:inline-block;font-size:11px;padding:1px 6px;border:1px solid var(--brick);color:var(--brick);border-radius:9px;margin-left:6px;vertical-align:middle}</style></head><body>
<h1>Second look: pictures in his own category, not named in the file</h1>
<p>${rows.length} players with at least one picture kept, ${none.length} with none. Each picture is filed in the player's own Commons category or its year folders (where its date must agree with the year) and passes every rule except one: the file's name or description does not spell out his whole name. Kept only with exactly one face, no flags, and sharpness at least ${SECOND_SHARP} (${SECOND_SHARP_NOW} for players playing now). Round crop as pass 3 cuts it; measured with MediaPipe, not Apple Vision. None of these is a candidate yet: nothing here is approved, and the Mac's import does not read this list.</p>
${rows.map(({ man, shown }) => `<div class="p"><h2>${esc(man.name)}${man.era === ERAS[0] ? '<span class="tag">playing now</span>' : ''}</h2><small>${esc(man.era)} · rank ${man.rank} · ${man.secondLook.kept} kept of ${man.secondLook.measured} measured</small>
<div class="g">${shown.map(({ c, src }) => `<figure><a href="${esc(c.page)}" target="_blank" rel="noopener"><img alt="${esc(man.name)}" src="${src}"></a><figcaption>${yearOf(c.date) || 'undated'} · sharp ${c.cloud.measures.sharp} · turn ${c.cloud.measures.yaw}° · tilt ${c.cloud.measures.pitch}°${shortOf(c, man) ? `<br><b style="color:var(--brick)">${esc(shortOf(c, man))}</b>` : ''}<br>${esc(c.file)}</figcaption></figure>`).join('')}</div></div>`).join('\n')}
<h1 style="font-size:22px;margin-top:24px">Nothing kept (${none.length})</h1><p>${none.map((m) => esc(m.name)).join(' · ')}</p></body></html>`;
  writeFileSync(`${WORK}/second-look.html`, html);
  console.log(`${WORK}/second-look.html: ${rows.length} players with a picture, ${none.length} without`);
}

// ── phase: sheet ────────────────────────────────────────────────────────────
if (PHASE === 'sheet') {
  const { default: sharp } = await import('sharp');
  const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // The circle is cut as the app will cut it: sized on the whole head when
  // the face tool measures the head top (MP_PYTHON set), and from a
  // thumbnail big enough that the circle has at least SHEET_PX pixels across.
  // A 500 px thumbnail leaves 250-350, which makes sharp photos look soft.
  // Bigger thumbnails go through the same polite reader and request log,
  // kept in WORK/thumbs-big; never an original.
  const SHEET_PX = Number(process.env.SHEET_PX || 480), STEPS = [960, 1280, 1920];
  const thumbPath = (id, c) => `${WORK}/thumbs/${id}/${thumbName(c.file)}`;
  const heads = new Map();
  const measureHeads = (paths) => {
    if (!process.env.MP_PYTHON) return;
    for (let i = 0; i < paths.length; i += 40) {
      let out = ''; try { out = execFileSync(PORTRAIT, paths.slice(i, i + 40), { encoding: 'utf8', maxBuffer: 64 << 20 }); } catch (e) { console.error('face tool failed', e.message); }
      for (const l of out.split('\n').filter(Boolean)) { const r = JSON.parse(l); heads.set(r.file, r); }
    }
  };
  const crop = async (id, c, px) => {
    const path = thumbPath(id, c); if (!existsSync(path)) return null;
    const md = await sharp(path).metadata();
    const r = heads.get(path);
    const whole = r?.ok && Number.isFinite(r.headTop) ? headCrop(r, { w: md.width, h: md.height }, r.yaw, { headTop: r.headTop }) : null;
    const k = whole?.ok ? whole : c.cloud.crop;
    if (!k) return null;
    let src = path;
    const need = SHEET_PX / k.s, step = STEPS.find((w) => w >= need) || STEPS[STEPS.length - 1];
    const below = STEPS.filter((x) => x < (c.original?.w || 0)), w = below.length ? Math.min(step, below[below.length - 1]) : 0;
    if (need > md.width && w > md.width && c.thumb?.url?.includes(`/${md.width}px-`)) {
      const big = `${WORK}/thumbs-big/${id}/${thumbName(c.file).replace('.jpg', `-${w}.jpg`)}`;
      if (!existsSync(big)) { const b = await net.get(c.thumb.url.replace(`/${md.width}px-`, `/${w}px-`), `big ${c.file}`, true); if (b) { mkdirSync(`${WORK}/thumbs-big/${id}`, { recursive: true }); writeFileSync(big, Buffer.from(b)); } }
      if (existsSync(big)) src = big;
    }
    const bm = src === path ? md : await sharp(src).metadata();
    const side = Math.round(k.s * bm.width), left = Math.round(k.x * bm.width), top = Math.round(k.y * bm.height);
    const buf = await sharp(src).rotate().extract({ left, top, width: Math.min(side, bm.width - left), height: Math.min(side, bm.height - top) }).resize(px, px).jpeg({ quality: 86 }).toBuffer();
    return { src: `data:image/jpeg;base64,${buf.toString('base64')}`, whole: !!whole?.ok, px: Math.min(side, bm.width - left), k, face: whole?.ok ? { x: r.x, y: r.y, w: r.w, h: r.h } : c.cloud.face };
  };
  // SHEET_IDS (space or comma separated): only these players, e.g. one club's
  // squad; SHEET_OUT: the page's file name in WORK; SHEET_TITLE: its heading.
  const only = (process.env.SHEET_IDS || '').split(/[\s,]+/).filter(Boolean);
  const picks = [], none = [];
  for (const id of targets.filter(facesDone).filter((i) => !only.length || only.includes(i))) {
    const man = read(manifestPath(id));
    // His own list, then the second and third looks (separate lists the Mac
    // import does not read): the best frame of all three, marked where it came from.
    const from = (list, how) => (list || []).filter((c) => c.cloud?.ok && existsSync(thumbPath(id, c))).map((c) => ({ c, how }));
    const pool = [...from(man.candidates, ''), ...from(man.secondLook?.list, 'second look'), ...from(man.thirdLook?.list, 'third look: a name check set this aside; check it is him'), ...from(man.faceLook?.list, '').map((x) => ({ ...x, how: x.c.faceMatch?.alsoFiledUnder ? `filed under ${x.c.faceMatch.alsoFiledUnder.map((t) => t.name).join(', ')} too: its face is his, not theirs; check it is him` : 'identity by face, not by name: its name and description do not name him; check it is him' }))];
    // REJECTED (a decisions dir): leave out the frames Alex rejected, to show the next best.
    if (process.env.REJECTED) { const f = join(process.env.REJECTED, `${id}.json`); if (existsSync(f)) { const d = JSON.parse(readFileSync(f, 'utf8')); if (d.s === 'reject') for (let i = pool.length - 1; i >= 0; i--) if (pool[i].c.file === d.img) pool.splice(i, 1); } }
    const best = (a, b) => (isNow(man) ? (yearOf(b.c.date) || 0) - (yearOf(a.c.date) || 0) : 0) || b.c.cloud.score - a.c.cloud.score;
    const t = pool.filter((x) => isTop(x.c, man)).sort((a, b) => topOld(a.c, man) - topOld(b.c, man) || facePxOrig(b.c) * b.c.cloud.measures.sharp - facePxOrig(a.c) * a.c.cloud.measures.sharp)[0];
    const g = t || pool.filter((x) => isGood(x.c, man)).sort(best)[0];
    const pick = g || pool.filter((x) => !x.how).sort((a, b) => a.c.cloud.rank - b.c.cloud.rank)[0];
    // REVIEW=weak: for a player with nothing at the top level or the earlier bar, his
    // least-turned clear one-face frame, struck or not, for Alex's eye (4 Dec 2026).
    if (process.env.REVIEW === 'weak') {
      if (t || g) continue;
      const all = [...(man.candidates || []).map((c) => ({ c, how: '' })), ...(man.secondLook?.list || []).map((c) => ({ c, how: 'second look' }))]
        .filter((x) => x.c.cloud?.measures?.faces === 1 && existsSync(thumbPath(id, x.c)) && facePxOrig(x.c) >= 120 && (x.c.cloud.measures.sharp || 0) >= 300 && inPlayingDays(x.c, man));
      const w = all.sort((a, b) => Math.abs(a.c.cloud.measures.yaw) + Math.abs(a.c.cloud.measures.pitch ?? 0) - Math.abs(b.c.cloud.measures.yaw) - Math.abs(b.c.cloud.measures.pitch ?? 0) || b.c.cloud.measures.sharp - a.c.cloud.measures.sharp)[0];
      if (w) picks.push({ id, man, c: w.c, how: w.how, top: false, good: false }); else none.push(man);
      continue;
    }
    if (pick) picks.push({ id, man, c: pick.c, how: pick.how, top: !!t, good: !!g }); else none.push(man);
  }
  // REVIEW=1: only the top-level frames, as Alex's approve/reject page.
  if (process.env.REVIEW) { const kept = picks.filter((x) => (process.env.REVIEW === 'weak' ? true : process.env.REVIEW === 'good' ? !x.top && x.good : x.top)); none.length = 0; picks.length = 0; picks.push(...kept); }
  measureHeads(picks.map((x) => thumbPath(x.id, x.c)));
  const tops = [], good = [], short = [];
  for (const x of picks) {
    const cut = await crop(x.id, x.c, 320);
    if (!cut) { none.push(x.man); continue; }
    if (x.top) tops.push({ ...x, ...cut }); else if (x.good) good.push({ ...x, ...cut, why: topShort(x.c, x.man) }); else short.push({ ...x, ...cut, why: x.c.cloud?.strike ? `${x.c.cloud.strike} (turn ${x.c.cloud.measures.yaw}°, tilt ${x.c.cloud.measures.pitch}°, sharp ${x.c.cloud.measures.sharp})` : shortOf(x.c, x.man) || 'no thumbnail' });
  }
  const order = (x, y) => ERAS.indexOf(x.man.era) - ERAS.indexOf(y.man.era) || x.man.rank - y.man.rank;
  tops.sort(order); good.sort(order); short.sort(order);
  const m = (c) => c.cloud.measures;
  const card = (x, warn) => `<div class="c${x.how ? ' look' : ''}"><a href="${esc(x.c.page)}" target="_blank" rel="noopener"><img alt="${esc(x.man.name)}" src="${x.src}"></a><b>${esc(x.man.name)}${isNow(x.man) ? '<span class="tag">now</span>' : ''}</b><span>${yearOf(x.c.date) || 'undated'} · circle ${x.px} px${x.whole ? '' : ' (face crop)'} · turn ${m(x.c).yaw}° · tilt ${m(x.c).pitch}° · sharp ${m(x.c).sharp} · face ${Math.round(facePxOrig(x.c))} px in the original${x.how ? `<br><i class="f">${esc(x.how)}</i>` : ''}${x.c.faceMatch ? `<br><i class="f">face ${x.c.faceMatch.his[0]} from his ${x.c.faceMatch.of === 1 ? 'Wikidata image' : `${x.c.faceMatch.of} reference photos`}; nearest other player ${esc(x.c.faceMatch.nearestOther.name)} ${x.c.faceMatch.nearestOther.d}</i>` : ''}${warn ? `<br><i class="f">${esc(warn)}</i>` : ''}</span></div>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mystery photo cloud picks</title>
<style>:root{--bg:#e7e4df;--ink:#121110;--panel:#fff;--mute:#5b5650;--line:#d3cec7;--brick:#c8371e}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#171513;--ink:#eeeae4;--panel:#221f1c;--mute:#a9a39b;--line:#3a3531}}
:root[data-theme=dark]{--bg:#171513;--ink:#eeeae4;--panel:#221f1c;--mute:#a9a39b;--line:#3a3531}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,sans-serif;padding:24px max(4vw,16px)}
h1{font-size:30px;line-height:1.1;margin:0 0 8px}h2{font-size:22px;margin:28px 0 6px}p{max-width:75ch;color:var(--mute);margin:0 0 16px}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.c{background:var(--panel);border:1px solid var(--line);padding:8px}.c img{width:100%;aspect-ratio:1;border-radius:50%;display:block}
.c.look{border-color:var(--brick)}.c b{display:block;font-size:14px;margin-top:6px}.c span{font-size:12px;color:var(--mute)}.f{color:var(--brick)}a{color:inherit}
.tag{display:inline-block;font-size:10px;padding:0 5px;border:1px solid var(--brick);color:var(--brick);border-radius:8px;margin-left:5px;vertical-align:middle;font-weight:400}</style></head><body>
<h1>${esc(process.env.SHEET_TITLE || "The cloud's best frame per player")}</h1>${process.env.SHEET_NOTE ? `<p>${esc(process.env.SHEET_NOTE)}</p>` : ''}
<p>Good means: one clean, frontal face on the cloud's measures, sharpness at least ${SHARP_GOOD}, and for a player playing now, sharpness at least ${SHARP_GOOD_NOW} and a photo from ${RECENT_FROM} or later (${SENIOR_FROM} or later for a player ${SENIOR_AGE} or older). Each circle is cut as the app will cut it (the whole head ${Math.round(100 * HEAD_SHARE)}% of the circle, its middle ${Math.round(100 * HEAD_MID)}% of the way down), from a copy big enough to show it sharp; "circle N px" is how many pixels of the photo it holds. Measured with MediaPipe, not Apple Vision: the Mac measures again, and Alex reviews every one. Nothing here is approved. Tap a face for its Commons page.</p>
<h2>Top level (${tops.length})</h2><p>One clean face, turned at most ${TOP.yaw}° and tilted at most ${TOP.pitch}°, the face at least ${TOP.faceOrigPx} px wide in the original photo, and sharpness at least ${TOP_RECENT.sharp} for a player playing now or retired since 2015, ${TOP.sharp} for one who retired before (older cameras). A retired player's photo must be from his playing days (up to ${PLAYING_SLACK} years after his last season), except for the ${Object.keys(MANAGERS).length} people known chiefly as managers, who may be shown as managers. Alex's bar, set by his verdicts on 3 Dec 2026 (Akinfeev in, Baresi out). For a player playing now, a photo from before ${TOP.recentFrom} (${SENIOR_FROM} for a player ${SENIOR_AGE} or older) still counts, marked with its year in red: does he still look like this? A red border means it comes from a second or third look, which the Mac import does not read.</p><div class="g">${tops.map((x) => card(x, topOld(x.c, x.man) ? `from ${yearOf(x.c.date) || 'no date'}: does he still look like this?` : '')).join('')}</div>
<h2>Good, but below the top level (${good.length})</h2><p>These pass the earlier bar; the red line says where each falls short of the top level.</p><div class="g">${good.map((x) => card(x, x.why)).join('')}</div>
<h2>Best we have, but not good enough (${short.length})</h2><p>Each player's best frame, and why it falls short. These need a better photo.</p><div class="g">${short.map((x) => card(x, x.why)).join('')}</div>
<h2>No frame passes at all (${none.length})</h2><p>${none.map((x) => esc(x.name)).join(' · ')}</p></body></html>`;
  const sheetOut = `${WORK}/${process.env.SHEET_OUT || 'cloud-picks.html'}`;
  const shown = process.env.REVIEW === 'weak' ? short : process.env.REVIEW === 'good' ? good : tops;
  writeFileSync(sheetOut, process.env.REVIEW ? reviewPage(shown, { esc, m, card, near: process.env.REVIEW === 'weak' ? 'weak' : process.env.REVIEW === 'good' }) : html);
  // With REVIEW, the review set beside it: per player the exact picture and
  // crop the page shows, in the shape apply-mystery-photo-approvals.mjs reads.
  if (process.env.REVIEW) {
    const r4 = (v) => Math.round(v * 1e4) / 1e4;
    const set = shown.map((x) => { const y = yearOf(x.c.date), born = byId.get(x.id)?.born; return { id: x.id, name: x.man.name, file: x.c.file, page: x.c.page, crop: { x: r4(x.k.x), y: r4(x.k.y), s: r4(x.k.s) }, face: { x: x.face.x, y: x.face.y, w: x.face.w, h: x.face.h }, how: x.c.how, names: !x.how, look: x.how || null, date: x.c.date || null, dateFits: y == null || !born ? null : y >= born + 15 && y <= 2026, wholeHead: x.whole }; });
    writeFileSync(sheetOut.replace(/\.html$/, '-set.json'), JSON.stringify(set, null, 1) + '\n');
  }
  console.log(`${sheetOut}: ${tops.length} at the top level, ${good.length} good, ${short.length} short of the bar, ${none.length} with nothing`);
}

// ── phase: facelook ─────────────────────────────────────────────────────────
// The face pilot (3 Dec 2026, the owner: "yes start the face pilot on united").
// Match photos are often filed under a player without his name in the file's
// name or description ("FC Salzburg gegen SV Ried 82.jpg"), and pass 3's
// identity rule drops them. Here, and only here, that ONE rule is replaced by
// his face: every file anywhere in his own category tree (pass 3's walk) that
// passes every other rule, measured, and at the top level (TOP), is kept only
// if its face is his. "His" face is the faces in his photos that ARE his by
// name (his measured one-face candidates), cleaned: references that do not
// agree with the others are dropped, and two that agree are needed. A frame is
// his when it is close to his references (FACE_SAME, 1 - cosine similarity,
// OpenCV SFace) AND clearly closer to them than to anyone else's references
// (FACE_MARGIN): every player of the same squad file, or all done players.
// Like the second and third looks, a separate list (man.faceLook) that pass 3's
// import does not read, for the owner to check by eye. FACE_MODELS: the folder
// with OpenCV's YuNet and SFace files (huggingface.co/opencv, Apache 2.0).
const FACE_VERSION = 2; // 2: 2020 on for current players 25 or older; pass 3's description rule
const FACE_SAME = 0.45, FACE_AGREE = 0.5, FACE_MARGIN = 0.15;
const faceTool = () => { const py = process.env.MP_PYTHON; return (paths) => {
  const res = new Map();
  for (let i = 0; i < paths.length; i += 40) {
    let out = ''; try { out = execFileSync(py, [resolve('scripts/facebox/face_embed.py'), ...paths.slice(i, i + 40)], { encoding: 'utf8', maxBuffer: 64 << 20, env: { ...process.env } }); } catch (e) { console.error('face_embed failed', e.message); }
    for (const l of out.split('\n').filter(Boolean)) { const r = JSON.parse(l); res.set(r.file, r); }
  }
  return res;
}; };
const cosd = (a, b) => 1 - a.reduce((s, x, i) => s + x * b[i], 0);
/** A player's reference faces: photos that are his BY NAME — his Wikidata image
 *  and every file in his list (pass 3's name rules passed), whatever their
 *  quality — one face each, and only those that agree with another of them. */
async function referencesOf(id, embed) {
  const keep = `${WORK}/faces/refs-${id}.json`;
  if (existsSync(keep)) return read(keep).refs;
  if (!existsSync(manifestPath(id))) return [];
  const man = read(manifestPath(id));
  const files = [...new Set([...(read(PLAN).records[id]?.p18 || []), ...(man.candidates || []).map((c) => c.file)])].slice(0, 24);
  const pathOf = (f) => `${WORK}/thumbs/${id}/${thumbName(f)}`;
  const missing = files.filter((f) => !existsSync(pathOf(f)));
  if (missing.length) {
    S.meta = {};
    for (let i = 0; i < missing.length; i += 8) await metaFor(missing.slice(i, i + 8));
    for (const f of missing) {
      const u = S.meta[title(f)]?.thumb600; if (!u) continue;
      const b = await net.get(u, `img ${f}`, true);
      if (b) { mkdirSync(`${WORK}/thumbs/${id}`, { recursive: true }); writeFileSync(pathOf(f), Buffer.from(b)); }
    }
  }
  const paths = files.map(pathOf).filter((p) => existsSync(p));
  const got = embed(paths);
  const ds = paths.map((p) => got.get(p)).filter((r) => r?.faces?.length === 1).map((r) => ({ p: r.file, d: r.faces[0].d }));
  // Keep the references that agree with at least one other; drop the odd ones out.
  let refs = ds.filter((a) => ds.some((b) => b !== a && cosd(a.d, b.d) <= FACE_AGREE));
  // Fewer than two that agree: his Wikidata image alone (chosen by Wikidata's
  // editors as his picture), else his only by-name face, marked single — then
  // a frame also needs another new frame that agrees (faceLookOf). Two faces
  // that disagree and no Wikidata image to settle it: none.
  let single = false;
  if (refs.length < 2) {
    const p18 = new Set((read(PLAN).records[id]?.p18 || []).map(pathOf));
    const fromP18 = ds.filter((x) => p18.has(x.p));
    refs = fromP18.length === 1 ? fromP18 : ds.length === 1 ? ds : [];
    single = refs.length === 1;
  }
  refs = refs.map((x) => ({ ...x, single }));
  mkdirSync(`${WORK}/faces`, { recursive: true });
  write(keep, { version: FACE_VERSION, files: files.length, oneFace: ds.length, single, refs }, 0);
  return refs;
}
async function faceLookOf(id, refs, embed) {
  const man = read(manifestPath(id)); const player = byId.get(id); const category = man.category;
  const names = wholeNames(player, category);
  const mine = refs.get(id) || [];
  const out = { version: FACE_VERSION, rule: `anywhere in his own category tree; every rule but "his whole name in its name or description", which his face replaces (within ${FACE_SAME} of his references, ${FACE_MARGIN} closer than anyone else's); one face, at the top level`, references: mine.length, listed: 0, removed: {}, measured: 0, kept: 0, list: [] };
  const bump = (k, n = 1) => { if (n) out.removed[k] = (out.removed[k] || 0) + n; };
  const single = mine.length === 1 && mine[0].single;
  out.single = single;
  if (mine.length < 2 && !single) { out.at = new Date().toISOString(); out.none = 'no reference photo of his face to match (none by name, or two that disagree with no Wikidata image to settle it)'; man.faceLook = out; write(manifestPath(id), man, 1); console.log(`${stamp()} ${man.name}: ${out.none}`); return; }
  const cache = existsSync(cachePath(id)) ? read(cachePath(id)) : {};
  current = { id, cache };
  S.meta = cache.meta || {}; cache.meta = S.meta;
  if (!cache.walk) {
    const w = await walk(player, category, names);
    if (w.broken) { console.log(`  ! ${id}: could not finish reading "${w.broken}", left for the next run`); saveCache(); current = null; return; }
    cache.walk = w; saveCache();
  }
  const all = Object.keys(cache.walk.files); out.listed = all.length;
  const inLists = [...man.candidates, ...(man.secondLook?.list || []), ...(man.thirdLook?.list || [])];
  const seen = new Set(inLists.map((c) => c.file)); const keys = new Set(inLists.map((c) => photoKey(c.file)));
  const no = rejectedFiles(id), theirs = othersFiles(id);
  const files = [];
  for (const f of all) {
    if (seen.has(f) || keys.has(photoKey(f))) bump('already in his lists');
    else if (!isPicture(f)) bump('not a picture');
    else if (sameAsAny(f, no)) bump('the owner rejected this photograph (an earlier pick of his, not approved)');
    else if (sameAsAny(f, theirs)) bump('shown for another player');
    else if (ART.test(f)) bump('art, by its name');
    else if (SCENE.test(f)) bump('a scene, by its name');
    else { const x = nameDoubt(f, player); if (x) bump(`file name: ${x.how}`); else files.push(f); }
  }
  for (let i = 0; i < files.length; i += 8) await metaFor(files.slice(i, i + 8));
  saveCache();
  if (files.some((f) => !(title(f) in S.meta))) { console.log(`  ! ${id}: some file records could not be read, left for the next run`); current = null; return; }
  const years = careerYears(player, careers);
  const metas = [];
  for (const f of files) {
    const m = S.meta[title(f)];
    if (!m) { bump('no record on Commons'); continue; }
    if (sameAsAny(m.file, no) || sameAsAny(m.file, theirs)) { bump('rejected, or shown for another player'); continue; }
    const y = yearOf(m.date);
    if (!/jpe?g|png|tiff?/i.test(m.mime || '') || !FREE.test(m.licence) || NOTFREE.test(m.licence) || !m.author || /unknown/i.test(m.author)) { bump('licence or author'); continue; }
    if (ART.test(`${m.file} ${m.desc} ${m.object} ${m.author} ${(m.cats || []).join(' ')}`)) { bump('art, by its text or categories'); continue; }
    if (SCENE.test(`${m.file} ${m.desc} ${m.object}`)) { bump('a scene, by its text'); continue; }
    if (y && !(y >= player.born + 15)) { bump('dated before he was 15'); continue; }
    if (y && years && (y < years.from - 1 || y > years.to + 1)) { bump('dated outside his playing years ±1'); continue; }
    if (isNow(man) && !(y >= recentFrom(man))) { bump(`playing now: not dated ${recentFrom(man)} or later`); continue; }
    if (!(m.w >= 400 && m.h >= 400 && m.w / m.h <= 1.6)) { bump('under 400 px, or very wide'); continue; }
    const paths = cache.walk.files[f] || []; const direct = paths.some((p) => p.length === 1);
    const ctx = { player, category, names, index, byId, careers, paths, direct, isP18: false };
    const first = identityDoubt(m, ctx);
    if (!first) { bump('passes everything: belongs in the main list, left for "candidates"'); continue; }
    if (first.step !== WHOLE) { bump(first.step); continue; }
    const d = identityDoubt({ ...m, object: `${names[0]} | ${m.object || ''}` }, ctx);
    if (d) { bump(d.step); continue; }
    if (metas.some((x2) => photoKey(x2.file) === photoKey(m.file))) { bump('the same photograph twice'); continue; }
    metas.push({ ...m, paths, direct, isP18: false, how: 'face match' });
  }
  const list = measureOrder(metas, player).map((m, i) => candidate(m, i, player, names)).filter(isStandardThumb);
  bump('no standard-width thumbnail', metas.length - list.length);
  S.m = cache.m || {}; cache.m = S.m;
  for (const c of list) { const m = metaOf(c); S.meta[c.file] = { ...m, object: `${names[0]} | ${m.object || ''}` }; }
  const todo = list.filter((c) => !(c.file in S.m)).map((c) => c.file);
  for (let i = 0; i < todo.length; i += 10) { await pass.measureBatch(todo.slice(i, i + 10)); saveCache(); }
  const top = [];
  for (const c of list) {
    const f = S.m[c.file];
    if (!f) { bump('thumbnail not fetched'); continue; }
    const v = pass.judge(c.file, player, 'category');
    const flags = v.ok ? Object.entries(v.flags).filter(([, b]) => b).map(([k]) => k) : [];
    if (v.ok && (f.pitch ?? 0) > 15) flags.push('lookingDown');
    out.measured++;
    if (!v.ok) { bump(`face: ${v.strike}`); continue; }
    if (f.faces !== 1) { bump('more than one face in the picture'); continue; }
    if (flags.length) { bump(`face: ${flags.join(', ')}`); continue; }
    c.cloud = { ok: true, clean: true, flags: [], measures: { ...v.measures, pitch: f.pitch != null ? Math.round(f.pitch) : null, faces: f.faces, facePx: f.facePx ?? null },
      face: v.face, crop: { x: v.crop.x, y: v.crop.y, s: v.crop.s, side: v.crop.side, serves: v.crop.serves }, score: Math.round(cloudScore(f, v, player)) };
    if (!isTop(c, man)) { bump('below the top level'); continue; }
    top.push(c);
  }
  // Whose face is it? Only the top-level frames are asked.
  const got = embed(top.map((c) => `${WORK}/thumbs/${id}/${thumbName(c.file)}`));
  for (const c of top) {
    const r = got.get(`${WORK}/thumbs/${id}/${thumbName(c.file)}`);
    if (r?.faces?.length !== 1) { bump('face match: not exactly one face found by the matcher'); continue; }
    const d = r.faces[0].d;
    const near = (rs) => rs.map((x) => cosd(d, x.d)).sort((a, b) => a - b);
    const his = near(mine);
    let other = { id: null, d: 2 };
    for (const [oid, rs] of refs) if (oid !== id && rs.length) { const n = near(rs)[0]; if (n < other.d) other = { id: oid, d: n }; }
    const close = his.filter((x) => x <= FACE_SAME).length;
    if (close < Math.min(2, mine.length) || close === 0) { bump(`face match: not his face (nearest of his references ${his[0].toFixed(2)})`); continue; }
    if (!(other.d - his[0] >= FACE_MARGIN)) { bump(`face match: too close to ${byId.get(other.id)?.name || other.id} (${other.d.toFixed(2)} against his ${his[0].toFixed(2)})`); continue; }
    c.faceMatch = { his: his.slice(0, 3).map((x) => Number(x.toFixed(3))), close, of: mine.length, nearestOther: { id: other.id, name: byId.get(other.id)?.name || null, d: Number(other.d.toFixed(3)) } };
    c.passed[0] = `in his own category tree; his whole name is NOT in its file name or description, but its face is his: within ${FACE_SAME} of ${close} of his ${mine.length} reference photos, nearest other player ${c.faceMatch.nearestOther.name} at ${c.faceMatch.nearestOther.d}`;
    out.list.push(c);
  }
  // One reference only: a frame also needs another kept frame that agrees with it.
  if (single) {
    const dOf = new Map(out.list.map((c) => [c, got.get(`${WORK}/thumbs/${id}/${thumbName(c.file)}`).faces[0].d]));
    const alone = out.list.filter((c) => !out.list.some((o) => o !== c && cosd(dOf.get(c), dOf.get(o)) <= FACE_AGREE));
    bump('face match: one reference only, and no other frame agrees with it', alone.length);
    out.list = out.list.filter((c) => !alone.includes(c));
  }
  out.list.sort((a, b) => facePxOrig(b) * b.cloud.measures.sharp - facePxOrig(a) * a.cloud.measures.sharp);
  out.list.forEach((c, i) => { c.cloud.rank = i + 1; });
  out.kept = out.list.length; out.at = new Date().toISOString();
  man.faceLook = out;
  write(manifestPath(id), man, 1);
  rmSync(cachePath(id), { force: true });
  current = null;
  console.log(`${stamp()} ${man.name}: ${out.listed} in his category tree, ${metas.length} pass the other rules, ${out.measured} measured, ${top.length} at the top level, ${out.kept} his face · ${net.stats.s429} 429s so far\n    ${Object.entries(out.removed).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${v} ${k}`).join(' · ')}`);
}
if (PHASE === 'facelook') {
  const ids = ARGS.filter((a) => !a.startsWith('--'));
  const list = (ids.length ? targets.filter((i) => ids.includes(i)) : targets).filter((id) => facesDone(id) && !read(manifestPath(id)).faceLook && !hasTop(read(manifestPath(id))));
  // Whose faces to tell him apart from: the squad named (FACE_SQUAD=<squads/<name>.txt>, plus its top players), else every player asked for.
  const others = process.env.FACE_SQUAD ? readFileSync(`${OUT}/squads/${process.env.FACE_SQUAD}.txt`, 'utf8').split(/\s+/).filter(Boolean) : [];
  const pool2 = [...new Set([...ids, ...others, ...(process.env.FACE_ALSO || '').split(/[\s,]+/).filter(Boolean)])].filter((i) => byId.has(i));
  if (CHECK) { console.log(`${list.length} players for the face look: ${list.map((i) => byId.get(i).name).join(', ')}; references from ${pool2.length} players; nothing was sent`); process.exit(0); }
  const embed = faceTool();
  const refs = new Map();
  for (const i of pool2) refs.set(i, await referencesOf(i, embed));
  console.log(`${stamp()} references: ${[...refs].map(([i, r]) => `${byId.get(i).name} ${r.length}`).join(', ')}`);
  for (const id of list) await faceLookOf(id, refs, embed);
  saveStats();
  writeSummary();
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
    cloudFaces: done.some((d) => d.faces) ? {
      note: 'MediaPipe stand-in, not Apple Vision: an order for the Mac, not a verdict',
      measuredPlayers: done.filter((d) => d.faces).length,
      withCleanFrame: done.filter((d) => d.faces?.clean > 0).length,
      withPassingFrame: done.filter((d) => d.faces?.pass > 0).length,
      noPassingFrame: done.filter((d) => d.faces && !d.faces.pass).map((d) => ({ id: d.id, name: d.name, candidates: d.candidates.length })),
    } : undefined,
    secondLook: done.some((d) => d.secondLook) ? { note: 'a separate list the Mac import does not read; for the owner to judge by eye', looked: done.filter((d) => d.secondLook).length, withKept: done.filter((d) => d.secondLook?.kept).length, kept: done.reduce((a, d) => a + (d.secondLook?.kept || 0), 0) } : undefined,
    photographers: done.some((d) => d.photographers) ? { looked: done.filter((d) => d.photographers).length, withNew: done.filter((d) => d.photographers?.added).length, added: done.reduce((a, d) => a + (d.photographers?.added || 0), 0), uploaders: done.find((d) => d.photographers)?.photographers.uploaders } : undefined,
    wider: done.some((d) => d.wider) ? { searched: done.filter((d) => d.wider).length, withNew: done.filter((d) => d.wider?.added).length, added: done.reduce((a, d) => a + (d.wider?.added || 0), 0) } : undefined,
    players: done.map((d) => ({ id: d.id, name: d.name, era: d.era, rank: d.rank, category: d.category, listed: d.listed, candidates: d.candidates.length, measuredOnMac: d.measuredOnMac, capped: d.capped || undefined, cloudPass: d.faces?.pass, cloudClean: d.faces?.clean })),
  };
  write(`${OUT}/candidates-summary.json`, summary, 1);
  return summary;
}
if (PHASE === 'summary') {
  const s = writeSummary();
  console.log(`done ${s.done} of ${s.targets}; candidates min ${s.candidates.min} median ${s.candidates.median} max ${s.candidates.max} (total ${s.candidates.total}); with none: ${s.zero.length}; requests ${s.requests.lines}, 429s ${s.requests.s429}`);
}

// ── the approve/reject page (REVIEW=1 on the sheet phase) ───────────────────
// Alex's verdicts are kept in the published page's shared store (collection
// "verdicts", one document per player id: { v: 'yes' | 'no', file, why, at }),
// which the session reads back; nothing here goes live by itself.
function reviewPage(tops, { esc, m, near = false }) {
  const groups = ERAS.map((e) => ({ e, xs: tops.filter((x) => x.man.era === e) })).filter((g) => g.xs.length);
  const card = (x) => {
    const notes = [near ? x.why : '', x.how, topOld(x.c, x.man) ? `from ${yearOf(x.c.date) || 'no date'}: does he still look like this?` : ''].filter(Boolean);
    return `<article class="c${x.how ? ' look' : ''}" data-id="${esc(x.id)}" data-file="${esc(x.c.file)}" data-name="${esc(x.man.name)}"><a href="${esc(x.c.page)}" target="_blank" rel="noopener" title="Open on Commons"><img loading="lazy" alt="${esc(x.man.name)}" src="${x.src}"></a><h3>${esc(x.man.name)}${isNow(x.man) ? '<span class="tag">now</span>' : ''}</h3><p class="meta">${yearOf(x.c.date) || 'undated'} · circle ${x.px} px · turn ${m(x.c).yaw}° · tilt ${m(x.c).pitch}° · sharp ${m(x.c).sharp} · face ${Math.round(facePxOrig(x.c))} px</p>${notes.map((n) => `<p class="f">${esc(n)}</p>`).join('')}<div class="b"><button class="yes" data-v="yes" type="button">Approve</button><button class="no" data-v="no" type="button">Reject</button></div><div class="why" hidden>${['not him', 'bad crop', 'looks too old', 'not top level', 'other'].map((w) => `<button type="button" data-why="${w}">${w}</button>`).join('')}</div></article>`;
  };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${near === 'weak' ? 'Mystery photo best we have' : near ? 'Mystery photo near-misses' : 'Mystery photo review'}</title>
<style>:root{--bg:#e7e4df;--ink:#121110;--panel:#fff;--mute:#5b5650;--line:#d3cec7;--brick:#c8371e;--ok:#1f7a3f;--okbg:#e3f1e7;--nobg:#f6e3df}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#171513;--ink:#eeeae4;--panel:#221f1c;--mute:#a9a39b;--line:#3a3531;--ok:#5cc985;--okbg:#18301f;--nobg:#3a1d17;--brick:#ee6a50}}
:root[data-theme=dark]{--bg:#171513;--ink:#eeeae4;--panel:#221f1c;--mute:#a9a39b;--line:#3a3531;--ok:#5cc985;--okbg:#18301f;--nobg:#3a1d17;--brick:#ee6a50}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,sans-serif;padding:0 max(4vw,16px,env(safe-area-inset-right,0px)) 48px max(4vw,16px,env(safe-area-inset-left,0px));overflow-x:clip}
h1{font-size:28px;line-height:1.1;margin:24px 0 8px}h2{font-size:20px;margin:28px 0 10px}p.lead{max-width:72ch;color:var(--mute);margin:0 0 12px}
.bar{position:sticky;top:env(safe-area-inset-top,0px);z-index:2;background:var(--bg);border-bottom:1px solid var(--line);padding:10px 0;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}
.bar .n{font-variant-numeric:tabular-nums;font-weight:600}.bar .s{color:var(--mute);font-size:13px}.flt{display:flex;gap:6px;flex-wrap:wrap}
.flt button,.why button{font:inherit;font-size:13px;padding:4px 10px;border-radius:14px;border:1px solid var(--line);background:var(--panel);color:var(--ink);cursor:pointer}
.flt button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}
.c{background:var(--panel);border:2px solid var(--line);border-radius:6px;padding:8px;display:flex;flex-direction:column}.c.look{border-style:dashed;border-color:var(--brick)}
.c img{width:100%;aspect-ratio:1;border-radius:50%;display:block}.c h3{font-size:14px;margin:6px 0 2px}.c .meta{font-size:11.5px;color:var(--mute);margin:0}.f{color:var(--brick);font-size:12px;margin:4px 0 0}
.b{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:auto;padding-top:8px}.b button{font:inherit;font-size:14px;font-weight:600;min-height:40px;border-radius:6px;border:1px solid var(--line);background:transparent;color:var(--ink);cursor:pointer}
.c[data-v=yes]{border-color:var(--ok);background:var(--okbg)}.c[data-v=yes] .yes{background:var(--ok);color:#fff;border-color:var(--ok)}
.c[data-v=no]{border-color:var(--brick);border-style:solid;background:var(--nobg)}.c[data-v=no] .no{background:var(--brick);color:#fff;border-color:var(--brick)}
.why{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.why button{font-size:11.5px;padding:2px 8px}.why button[aria-pressed=true]{background:var(--brick);color:#fff;border-color:var(--brick)}
.tag{display:inline-block;font-size:10px;padding:0 5px;border:1px solid var(--brick);color:var(--brick);border-radius:8px;margin-left:5px;vertical-align:middle;font-weight:400}
.warn{color:var(--brick);font-weight:600}a{color:inherit}.hide{display:none}[hidden]{display:none!important}</style></head><body>
<h1>${near === 'weak' ? 'Mystery photo: best we have' : near ? 'Mystery photo near-misses' : 'Mystery photo review'}</h1>
<p class="lead">${near === 'weak' ? `${tops.length} well-known players with nothing at your bar: each one's best frame on Commons, the least turned clear face, with the red line saying what is wrong. Approve only what you would be happy to show; for many of these there is nothing better on Commons.` : near ? `${tops.length} players whose best photo narrowly misses your top-level numbers (the red line says which check it misses). Your verdicts showed the numbers do not decide it: your eye does.` : `${tops.length} players have a photo at your top level.`} Approve or reject each one; your choices save as you tap, and I read them back from here. Tap a face to open it on Commons. A dashed red border means the photo came from a second look (its file name does not spell out his name), so check it is him. A red year line on a current player means an older photo: does he still look like this? Nothing goes live until you approve it, and approved photos still go to the Mac's import with the exact crop you see.</p>
<div class="bar"><span class="n" id="count">0 of ${tops.length} decided</span><span class="s" id="split"></span><span class="s" id="state">Connecting…</span><div class="flt" role="group" aria-label="Show"><button type="button" data-f="all" aria-pressed="true">All</button><button type="button" data-f="open" aria-pressed="false">Undecided</button><button type="button" data-f="yes" aria-pressed="false">Approved</button><button type="button" data-f="no" aria-pressed="false">Rejected</button></div></div>
${groups.map((g) => `<section><h2>${esc(g.e)} (${g.xs.length})</h2><div class="g">${g.xs.map(card).join('')}</div></section>`).join('')}
<script>
(() => {
  const cards = [...document.querySelectorAll('.c')], byId = new Map(cards.map((c) => [c.dataset.id, c]));
  const state = document.getElementById('state'), count = document.getElementById('count'), split = document.getElementById('split');
  let col = null, filter = 'all';
  const paint = (c, d) => { const v = d && d.file === c.dataset.file ? d.v : ''; if (v) c.dataset.v = v; else delete c.dataset.v; const w = c.querySelector('.why'); w.hidden = v !== 'no'; w.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(!!d && v === 'no' && d.why === b.dataset.why))); };
  const tally = () => { const y = cards.filter((c) => c.dataset.v === 'yes').length, n = cards.filter((c) => c.dataset.v === 'no').length; count.textContent = (y + n) + ' of ' + cards.length + ' decided'; split.textContent = y + ' approved · ' + n + ' rejected'; cards.forEach((c) => c.classList.toggle('hide', filter !== 'all' && (filter === 'open' ? !!c.dataset.v : c.dataset.v !== filter))); };
  document.querySelector('.flt').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; filter = b.dataset.f; document.querySelectorAll('.flt button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); tally(); });
  const save = async (c, data) => { const prev = { v: c.dataset.v }; try { await col.doc(c.dataset.id).set(data); state.textContent = 'Saved'; } catch (e) { state.textContent = 'Not saved: ' + ((e && e.code) || 'error'); state.className = 's warn'; if (prev.v) c.dataset.v = prev.v; else delete c.dataset.v; tally(); } };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.b button, .why button'); if (!b) return; const c = b.closest('.c');
    if (!col) { state.textContent = 'Not connected: choices cannot be saved here'; state.className = 's warn'; return; }
    const now = new Date().toISOString();
    if (b.dataset.why) { paint(c, { v: 'no', file: c.dataset.file, why: b.dataset.why }); save(c, { v: 'no', file: c.dataset.file, name: c.dataset.name, why: b.dataset.why, at: now }); return; }
    const v = c.dataset.v === b.dataset.v ? null : b.dataset.v;
    if (!v) { delete c.dataset.v; paint(c, null); tally(); col.doc(c.dataset.id).delete().then(() => { state.textContent = 'Saved'; }, () => { state.textContent = 'Not saved'; state.className = 's warn'; }); return; }
    paint(c, { v, file: c.dataset.file }); tally(); save(c, { v, file: c.dataset.file, name: c.dataset.name, at: now });
  });
  const timer = setTimeout(() => { if (!col) { state.textContent = 'Could not connect: choices will not save'; state.className = 's warn'; } }, 10000);
  (async () => {
    const db = await window.claude?.use?.('db').catch(() => null);
    if (!db) { clearTimeout(timer); state.textContent = 'Open this page signed in to claude.ai to save choices'; state.className = 's warn'; return; }
    col = db.collection('verdicts');
    col.onSnapshot((snap) => { clearTimeout(timer); state.textContent = 'Connected'; state.className = 's'; const seen = new Map(snap.docs.map((d) => [d.id, d.data()])); cards.forEach((c) => paint(c, seen.get(c.dataset.id))); tally(); }, (e) => { clearTimeout(timer); state.textContent = 'Connection lost: reload to keep saving'; state.className = 's warn'; });
  })();
  tally();
})();
</script></body></html>`;
}
