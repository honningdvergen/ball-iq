// mystery-photo-pass3.mjs — the third photo pass: a better picture for every
// possible answer whose photo the owner rejected or our checks struck
// (1 Dec 2026, ball-iq-audit/2026-12-01/photos-brief.md and its UPDATE).
//
//   swiftc -O -o <workdir>/portrait scripts/facebox/portrait.swift
//   swiftc -O -o <workdir>/headspan scripts/facebox/headspan.swift
//   PORTRAIT=<workdir>/portrait node scripts/mystery-photo-pass3.mjs <workdir> <phase>
//     plan                  the targets (playing now, then stopped in 2015 or
//                           later, then the rest; by fame in each) and each one's own
//                           Commons category (P373) and image (P18), read
//                           fresh from his own Wikidata record
//     search [top300|rest|all|<ids…>] [--check]
//                           (--check: say what would be searched; sends nothing)
//                           (also now | recent | older: the three groups
//                           below) per player: his category and its subcategories,
//                           the files' records, up to CANDS pictures measured
//     import <dir> [ids…] [--check]
//                           instead of "search": the candidate lists made in
//                           the cloud by scripts/mystery-photo-candidates.mjs
//                           (<dir>/players/<id>.json), checked again against
//                           the owner's own decisions here, then measured as
//                           "search" measures (up to CANDS each, the same
//                           order). No category is read again: only each
//                           candidate's thumbnail, at the standard width the
//                           cloud recorded, never the original file; a file
//                           too small to have one is left out and counted
//                           (IMPORT_PAUSE= ms between pictures, 3000). When
//                           the cloud measured faces too, its clean frames
//                           are measured first
//     choose                the best picture per player, the crops, sheets and
//                           lists in <outdir> (OUT=, default <workdir>/../review-set-3)
//     report                the numbers, again, from the saved state
//
// WHAT IS NEW against pass 2 (its rules and limits are imported, unchanged:
// lib/mystery-photo-rules.mjs):
//   · SUBCATEGORIES, two levels down, only those whose own title names him
//     (lib/mystery-photo-identity.mjs); every list read to its end
//   · his WHOLE name in the file's name or description, for every candidate,
//     and no relative, namesake or other player in its text or categories
//   · a file he rejected is never offered again, nor the same photograph under
//     another name, nor one shown for another player
//   · up to 60 pictures measured, in an order chosen before any is fetched
//   · headCrop: a turned head is centred on the head (lib/photoCrop.js)
//   · the order of what passes learns from his choices: face quality,
//     sharpness and face size first. They only RANK, and no measurement
//     replaces looking: he reviews every one of these pictures himself.
//   · someone else in a file name or description: lib/mystery-photo-people.mjs
// Nothing here goes into the app, and nothing writes pass 2's files.
// Every request is a line in <workdir>/requests.log. The exit codes are in
// lib/polite-net.mjs. SIGTERM saves and stops; the same command goes on.
//
// One process, one picture at a time, deleted once measured. It waits for the
// Mac before every request (lib/mac-pause.mjs), and each player is one file
// in <workdir>/players/, so it can be stopped and started at any time.
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync, renameSync, readdirSync, rmSync } from 'fs';
import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
import { homedir } from 'os';
import { dirname, join } from 'path';
import sharp from 'sharp';
import { headCrop, commonsThumb, thumbWidthFor, HERO_PX } from '../src/lib/photoCrop.js';
import { withCareerFixes } from '../src/lib/mysteryCareer.js';
import { normaliseName } from '../src/lib/mysteryPlayer.js';
import { photoPass, API, ART, SCENE, SHIRT, FREE, NOTFREE, YAW_MAX, SHARP_MIN, sleep, title, yearOf } from './lib/mystery-photo-rules.mjs';
import { wholeNames, nameIndex, subcategorySkip, identityDoubt, namesWhole, sameAsAny, careerYears, eraOf, ERAS } from './lib/mystery-photo-identity.mjs';
import { peopleIndex, knownNames, nameSources, fileNameDoubt, otherInDescription } from './lib/mystery-photo-people.mjs';
import { EXIT, politeHooks } from './lib/polite-net.mjs';
import { waitForMac, pauses, macState, pauseReason } from './lib/mac-pause.mjs';
import { STADIUM_LEAGUES } from '../src/data/stadiums.js';
import { CLUB_NICKNAMES } from '../src/lib/clubSearch.js';
import { cutCrop, sheet } from './lib/mystery-photo-draw.mjs';

const [WORK, PHASE, ...ARGS] = process.argv.slice(2);
if (!WORK || !['plan', 'search', 'import', 'choose', 'report'].includes(PHASE)) { console.error('usage: node scripts/mystery-photo-pass3.mjs <workdir> plan | search [top300|rest|all|ids…] | import <candidates dir> [ids…] | choose | report'); process.exit(1); }
const PORTRAIT = process.env.PORTRAIT || `${WORK}/portrait`;
const HEADSPAN = process.env.HEADSPAN || `${WORK}/headspan`;
const OUT = process.env.OUT || join(dirname(WORK.replace(/\/$/, '')), 'review-set-3');
const AUDIT = join(homedir(), 'ball-iq-audit');
// Read only. The pass-two folders are copied into the work folder, never used.
const SHOWN = join(AUDIT, '2026-11-26/mystery/review-set');
const CHOICES = join(AUDIT, '2026-12-01/photo-decisions-d/decisions2');
const PASS2_STATE = join(AUDIT, '2026-11-26/mystery/photo-work-2/state.json');

// Every phase (2 Dec 2026, asked for by Ball IQ HQ for the owner): an
// identifying User-Agent with a contact URL, the same as the cloud candidate
// list, as Wikimedia's rules ask (a compliant one is allowed 200 requests a
// minute, an unidentified client 10). It names no person and no email.
// Refused? Stop and say so. Never swap it for another.
const USER_AGENT = 'BallIQ-photo-candidates/1.0 (+https://balliq.app)';
const UA = USER_AGENT;
// Goes up when a rule changes: a player searched under older rules is searched
// again. The pictures he still has as candidates keep their measures.
// 2: someone else in a file name or description (mystery-photo-people.mjs).
const RULES = 2;
const CANDS = 60;        // pictures measured per player
const LEVELS = 2;        // how far down the subcategories go
const FILE_CAP = 4000;   // files listed per player before it stops, and says so
const META_CAP = 1000;   // file records read per player, best names first
const REVIEW_PX = 624;
const LOOK = 3;          // the best few are cut and looked at for fine detail
// After each crop. A crop needs a big thumbnail or the original (several MB);
// Commons answered 429 to about twenty-five of those at 0.4 s apart (1 Dec 2026).
const CROP_PAUSE = 4000;

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const write = (p, v, gap) => { writeFileSync(`${p}.tmp`, JSON.stringify(v, null, gap)); renameSync(`${p}.tmp`, p); };
mkdirSync(`${WORK}/players`, { recursive: true });
const stamp = () => new Date().toISOString().slice(11, 19);

const pool = read('src/data/mysteryPool.json');
const answers = new Set(read('src/data/mysteryAnswers.json'));
const lean = read('src/data/mysteryPhotoLean.json');
const careers = withCareerFixes(read('src/data/mysteryCareers.json'), read('src/data/mysteryCareerFixes.json'));
const byId = new Map(pool.map((p) => [p.id, p]));
const index = nameIndex(pool);
// Rank over the whole pool, as the brief counts "top 100" and "101 to 300".
const rank = new Map([...pool].sort((a, b) => (b.fame || 0) - (a.fame || 0)).map((p, i) => [p.id, i + 1]));

const era = (id) => eraOf(byId.get(id), careers);

// ── What the owner has said ─────────────────────────────────────────────────
// Every choice was made on the page's one set of 468 pictures (checked: the
// page's pictures are these crops, pixel for pixel), so a choice by id is a
// choice on that id's file and crop in players.json.
const shown = read(`${SHOWN}/answers/players.json`);
const shownById = new Map(shown.map((p) => [p.id, p]));
const struckBefore = new Map(read(`${SHOWN}/struck.json`).map((s) => [s.id, s]));
const choice = new Map(readdirSync(CHOICES).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), read(`${CHOICES}/${f}`)]));
// Said in the HQ chat on 1 Dec, after the choices above.
const APPROVED_IN_CHAT = new Set(['Q107365', 'Q1439915', 'Q483837', 'Q194149', 'Q616664']); // five new crops, approved as shown
const NEVER_AGAIN = new Map([
  ['Q514427', 'rejected for good: "blurry and low resolution as well"'],
  ['Q10520', 'rejected for good: "looks a bit blurry"'],
]);
const rejected = (id) => !APPROVED_IN_CHAT.has(id) && choice.has(id) && choice.get(id).s !== 'approve';
const targets = [...new Set([...[...choice.keys()].filter(rejected), ...struckBefore.keys()])]
  .filter((id) => answers.has(id) && !lean[id] && !APPROVED_IN_CHAT.has(id))
  // Players young fans know first, by fame within each group. Never by date.
  .sort((a, b) => era(a) - era(b) || rank.get(a) - rank.get(b));
const recentre = targets.filter((id) => choice.get(id)?.why === 'not centred' && !NEVER_AGAIN.has(id));
/** Files this player may never be offered: his rejected one. */
const rejectedFiles = (id) => (rejected(id) ? [shownById.get(id).file] : []);
/** Files shown for (or approved for) any OTHER player. */
const othersFiles = (id) => shown.filter((p) => p.id !== id).map((p) => p.file);
const replacesOf = (id) => (rejected(id)
  ? { rejected: shownById.get(id).file, why: NEVER_AGAIN.get(id) || choice.get(id).why || null, at: choice.get(id).at }
  : { struck: struckBefore.get(id).reason, file: struckBefore.get(id).file || null });

const PLAN = `${WORK}/plan.json`;
const playerPath = (id) => `${WORK}/players/${id}.json`;
const S = { meta: {}, m: {} };
let current = null; // the player being worked on, saved with his measures
// Nothing is written before his candidates are known, so a stop while his
// lists are being read leaves what was saved for him before as it was.
const save = () => { if (current?.candidates) { current.m = S.m; write(playerPath(current.id), current); } };
const isDone = (id) => { if (!existsSync(playerPath(id))) return false; const d = read(playerPath(id)); return d.done === true && d.rules === RULES; };

// ── One run at a time, and a clean stop ─────────────────────────────────────
const PID = `${WORK}/run.pid`;
const CHECK = ARGS.includes('--check');
if (['plan', 'search', 'import', 'choose'].includes(PHASE) && !CHECK) {
  const other = existsSync(PID) ? Number(readFileSync(PID, 'utf8')) : 0;
  let command = '';
  if (other) try { command = execFileSync('/bin/ps', ['-p', String(other), '-o', 'command='], { encoding: 'utf8' }); } catch { /* not running */ }
  if (command.includes('mystery-photo-pass3')) { console.error(`process ${other} is already using this work folder: not starting`); process.exit(EXIT.running); }
  writeFileSync(PID, String(process.pid));
  process.on('exit', () => { try { if (Number(readFileSync(PID, 'utf8')) === process.pid) rmSync(PID); } catch { /* already gone */ } });
  for (const [signal, code] of [['SIGTERM', EXIT.stopped], ['SIGINT', EXIT.interrupted]]) process.on(signal, () => stop(code, `${signal} received`));
}
/** Save the player being worked on, delete the picture being measured, and end. */
function stop(code, why) {
  console.error(`${new Date().toISOString()} STOPPED (exit ${code}): ${why}. Finished players are kept${current ? `; ${current.id} goes on from what is saved` : ''}.`);
  save();
  rmSync(`${WORK}/tmp`, { recursive: true, force: true });
  process.exit(code);
}
const macReady = () => waitForMac({ giveUp: (why) => stop(EXIT.macBusy, why) });

// ── Someone else in a file's name or text ───────────────────────────────────
const squads = read('src/data/squads.json');
const people = peopleIndex(pool, squads);
const known = knownNames(nameSources({
  careers, pool, squads, nations: read('src/data/mysteryNations.json'), leagueClubs: read('scripts/_league-clubs.json'),
  clubQids: read('scripts/_club-qids.json'), stadiumLeagues: STADIUM_LEAGUES, nicknames: CLUB_NICKNAMES,
}), people);
let records = null;
const namesOf = (player) => { records ||= existsSync(PLAN) ? read(PLAN).records : {}; return wholeNames(player, records[player.id]?.cats[0]); };
const nameDoubt = (f, player) => fileNameDoubt(f, player, namesOf(player), people, known, pass.othersNamed);
const pass = photoPass({
  userAgent: UA, S, save, work: WORK, portrait: PORTRAIT, pool, careers, cands: CANDS, descMax: 3000, followContinue: true, pause: macReady,
  ...politeHooks({ line: (l) => appendFileSync(`${WORK}/requests.log`, l + '\n'), stop }), exits: { blocked: EXIT.blocked, limited: EXIT.limited },
  othersNamedRule: (f, player) => !!nameDoubt(f, player),
  // judge() hands the crop rule a measured face, which carries its yaw.
  cropFor: (f, img) => headCrop(f, img, f.yaw, { headTop: f.headTop }),
});
const { get, metaFor, measureBatch, judge } = pass;

// ── phase: plan ─────────────────────────────────────────────────────────────
if (PHASE === 'plan') {
  const plan = existsSync(PLAN) ? read(PLAN) : { records: {} };
  // Pass 1's own question to Wikidata, P373 and P18 together, 100 ids a time.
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
    await sleep(900);
  }
  plan.targets = targets; plan.recentre = recentre;
  write(PLAN, plan, 1);
  const part = (ids) => [ids.filter((i) => rank.get(i) <= 100).length, ids.filter((i) => rank.get(i) > 100 && rank.get(i) <= 300).length, ids.filter((i) => rank.get(i) > 300).length].join(' + ');
  console.log(ERAS.map((e, k) => `${e}: ${targets.filter((i) => era(i) === k).length} (${part(targets.filter((i) => era(i) === k))})`).join(' · '));
  console.log(`targets ${targets.length} (top 100 + 101-300 + rest: ${part(targets)}): rejected ${targets.filter(rejected).length}, struck ${targets.filter((i) => !rejected(i)).length}`);
  console.log(`to be offered again, newly centred: ${recentre.length}`);
  console.log(`no category on the Wikidata record: ${targets.filter((i) => !plan.records[i]?.cats.length).join(', ') || 'none'}; more than one: ${targets.filter((i) => plan.records[i]?.cats.length > 1).join(', ') || 'none'}; no image: ${targets.filter((i) => !plan.records[i]?.p18.length).length}`);
}

// ── phase: search ───────────────────────────────────────────────────────────
const isPicture = (f) => /\.(jpe?g|png|tiff?)$/i.test(f);

/** A player's category and its subcategories, every page of every list. */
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
      await sleep(500);
      // A list we could not finish is not a finished search: try again later.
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

/** The order pictures are measured in, from their records alone. */
function measureOrder(metas, player, direct) {
  const mine = new Set(normaliseName(player.name).split(' '));
  const years = careerYears(player, careers);
  const remainder = (m) => normaliseName(m.file.replace(/\.[a-z]+$/i, '')).split(' ').filter((w) => w && !mine.has(w) && !/^\d+$/.test(w) && !/^(cropped|jpg|img|dsc|photo|foto)$/.test(w)).length;
  const points = (m) => {
    const y = yearOf(m.date); const words = `${m.file} ${m.desc} ${(m.cats || []).join(' ')}`;
    return (/portrait|headshot|head shot|close.?up|retrato|porträt|ritratto/i.test(words) ? 8 : 0)   // a portrait says so
      + (/cropped/i.test(m.file) ? 5 : 0)                                                          // cut down to one person
      + (m.h >= m.w * 0.9 ? 4 : 0)                                                                 // portrait or squarish
      + (Math.min(m.w, m.h) >= 1000 ? 5 : Math.min(m.w, m.h) >= 600 ? 3 : 0)                      // room for 312 real pixels
      + (years && y && y >= years.from && y <= years.to + 1 ? 6 : 0)                              // his club years
      + (direct(m.file) ? 2 : 0)                                                                   // the stronger proof
      - 3 * Math.min(6, remainder(m));                                                             // little but his name
  };
  const series = (m) => m.file.replace(/\.[a-z]+$/i, '').replace(/[\d\s\-_()]+/g, ' ').trim().toLowerCase();
  const sorted = [...metas].sort((a, b) => points(b) - points(a) || Math.min(b.w * b.h, 1.5e6) - Math.min(a.w * a.h, 1.5e6) || (a.file < b.file ? -1 : 1));
  // Two from each shoot first (pass 2's limit), then the third frames, the
  // fourth …: sixty looks may reach the one frame where he faces the camera.
  const n = new Map();
  return sorted.map((m, i) => { const k = series(m); const c = n.get(k) || 0; n.set(k, c + 1); return { m, i, round: c < 2 ? 0 : c - 1 }; })
    .sort((a, b) => a.round - b.round || a.i - b.i).map((x) => x.m);
}

async function searchOne(id, pass2) {
  const player = byId.get(id); const rec = read(PLAN).records[id];
  if (!rec) return console.log(`  ! ${id}: run "plan" first`);
  const old = existsSync(playerPath(id)) ? read(playerPath(id)) : null;
  if (isDone(id)) return;
  S.meta = {}; S.m = old?.m || {};
  const category = rec.cats[0] || null;
  const names = wholeNames(player, category);
  // Two categories on one record: we cannot tell which is his. Wikidata image only.
  const usable = rec.cats.length === 1;
  current = { id, name: player.name, rank: rank.get(id), category, p18: rec.p18, removed: {}, done: false, rules: RULES, m: S.m };
  const bump = (k, n = 1) => { if (n) current.removed[k] = (current.removed[k] || 0) + n; };

  const w = usable ? await walk(player, category, names) : { categories: [], files: {}, capped: false, broken: null };
  if (w.broken) { console.log(`  ! ${id}: could not finish reading "${w.broken}", left for the next run`); current = null; return; }
  for (const f of rec.p18) w.files[f] ||= [];
  current.categories = w.categories; current.capped = w.capped;
  current.listed = Object.keys(w.files).length;
  const direct = (f) => rec.p18.includes(f) || (w.files[f] || []).some((p) => p.length === 1);

  // 1. The file's name alone, in pass 2's order of cheap checks.
  const no = rejectedFiles(id), theirs = othersFiles(id);
  let files = [];
  for (const f of Object.keys(w.files)) {
    if (!isPicture(f)) bump('not a picture');
    else if (sameAsAny(f, no)) bump('the owner rejected this photograph');
    else if (sameAsAny(f, theirs)) bump('shown for another player');
    else if (ART.test(f)) bump('art, by its name');
    else if (SCENE.test(f)) bump('a scene, by its name');
    else {
      const x = nameDoubt(f, player);
      if (!x) { files.push(f); continue; }
      bump(`file name: ${x.how}`);
      // For the report only: the rule, the word and the file.
      (current.someoneElse ||= []).push([f, x.how, x.word]);
    }
  }
  // Files named after him first, if there are more than we read records for.
  files.sort((a, b) => namesWhole(b, names) - namesWhole(a, names));
  bump('past the limit of records read', Math.max(0, files.length - META_CAP));
  files = files.slice(0, META_CAP);

  // 2. Its record: licence, author, text, categories, date, size.
  await metaFor(files);
  if (files.some((f) => !(title(f) in S.meta))) { console.log(`  ! ${id}: some file records could not be read, left for the next run`); current = null; return; }
  const metas = [];
  for (const f of files) {
    const m = S.meta[title(f)];
    if (!m) { bump('no record on Commons'); continue; }
    if (sameAsAny(m.file, no)) { bump('the owner rejected this photograph'); continue; }
    if (sameAsAny(m.file, theirs)) { bump('shown for another player'); continue; }
    const y = yearOf(m.date);
    if (!/jpe?g|png|tiff?/i.test(m.mime || '') || !FREE.test(m.licence) || NOTFREE.test(m.licence) || !m.author || /unknown/i.test(m.author)) { bump('licence or author'); continue; }
    if (ART.test(`${m.file} ${m.desc} ${m.object} ${m.author} ${(m.cats || []).join(' ')}`)) { bump('art, by its text or categories'); continue; }
    if (SCENE.test(`${m.file} ${m.desc} ${m.object}`)) { bump('a scene, by its text'); continue; }
    if (y && !(y >= player.born + 15)) { bump('dated before he was 15'); continue; }
    if (!(m.w >= 400 && m.h >= 400 && m.w / m.h <= 1.6)) { bump('under 400 px, or very wide'); continue; }
    // 3. Whose picture it is, from its records.
    const paths = w.files[f] || [];
    const d = identityDoubt(m, { player, category, names, index, byId, careers, paths, direct: direct(f), isP18: rec.p18.includes(f) });
    if (d) { bump(d.step); if (d.step !== 'his whole name is not in its name or description') (current.doubts ||= []).push([m.file, d.step, d.why]); continue; }
    const x = otherInDescription(`${m.object || ''}. ${m.desc || ''}`, player, people, known);
    if (x) { bump(`description: ${x.how}`); (current.doubts ||= []).push([m.file, `description: ${x.how}`, x.word]); continue; }
    if (!metas.some((x2) => x2.file === m.file)) metas.push(Object.assign(m, { paths, direct: direct(f), isP18: rec.p18.includes(f) }));
  }

  // 4. Measured, best first. A picture pass 2 measured is not fetched again
  // if it is still the same size on Commons.
  const order = measureOrder(metas, player, (f) => metas.find((x) => x.file === f)?.direct);
  // His own Wikidata image is always measured.
  order.sort((a, b) => (b.isP18 === true) - (a.isP18 === true));
  bump(`past the ${CANDS} measured`, Math.max(0, order.length - CANDS));
  const chosen = order.slice(0, CANDS);
  current.candidates = chosen;
  current.passedRecords = order.length;
  for (const m of chosen) {
    const was = pass2.meta[m.file];
    if (!(m.file in S.m) && pass2.m[m.file] && was?.w === m.w && was?.h === m.h) { S.m[m.file] = pass2.m[m.file]; current.reused = (current.reused || 0) + 1; }
  }
  save();
  for (const m of chosen) if (!(m.file in S.m)) await measureBatch([m.file]);
  // A picture that would not load is asked for once more, then noted.
  for (const m of chosen) if (!(m.file in S.m)) { await measureBatch([m.file]); if (!(m.file in S.m)) S.m[m.file] = { faces: 0, err: 'not fetched' }; }
  current.done = true;
  save();
  const clean = chosen.filter((m) => isClean(judge(m.file, player, 'category'))).length;
  console.log(`${stamp()} ${ERAS[era(id)]}, ${String(current.rank).padStart(4)} ${id} ${player.name}: ${w.categories.length} categories, ${current.listed} files, ${order.length} pass the records, ${chosen.length} measured (${current.reused || 0} from pass 2), ${clean} pass everything`);
  current = null;
}

/** Passes every rule with no flag (pass 2's bar for a replacement). */
function isClean(v) { return v.ok && !Object.values(v.flags).some(Boolean); }

if (PHASE === 'search') {
  const what = ARGS.filter((a) => a !== '--check');
  if (!what.length) what.push('all');
  const list = what[0] === 'all' ? targets : what[0] === 'top300' ? targets.filter((i) => rank.get(i) <= 300) : what[0] === 'rest' ? targets.filter((i) => rank.get(i) > 300)
    : ['now', 'recent', 'older'].includes(what[0]) ? targets.filter((i) => era(i) === ['now', 'recent', 'older'].indexOf(what[0])) : targets.filter((i) => what.includes(i));
  const left = list.filter((id) => !isDone(id));
  if (CHECK) {
    const plan = existsSync(PLAN) ? read(PLAN) : { records: {} };
    const reasons = {}; for (const c of choice.values()) if (c.s !== 'approve') reasons[c.why || 'no reason'] = (reasons[c.why || 'no reason'] || 0) + 1;
    console.log(`choices: ${CHOICES}\n  ${choice.size} read, ${[...choice.values()].filter((c) => c.s === 'approve').length} approved, rejected ${JSON.stringify(reasons)}`);
    console.log(`approved in chat, so never a target: ${[...APPROVED_IN_CHAT].map((id) => `${id}${targets.includes(id) ? ' (PROBLEM: still a target)' : ''}`).join(', ')}`);
    console.log(`rejected for good: ${[...NEVER_AGAIN.keys()].map((id) => `${id} (${targets.includes(id) ? 'a target for a better file' : 'PROBLEM: not a target'}; ${recentre.includes(id) ? 'PROBLEM: would be offered again' : 'its old file is never offered'}: ${rejectedFiles(id).join('')})`).join(', ')}`);
    console.log(`targets: ${targets.length} (${ERAS.map((e, k) => `${e} ${targets.filter((i) => era(i) === k).length}`).join(', ')}) · newly centred: ${recentre.length} · without a saved Wikidata record: ${targets.filter((i) => !plan.records[i]).length}`);
    console.log(`this list: ${list.length}, done ${list.length - left.length}, left ${left.length}, next: ${left.slice(0, 3).map((i) => byId.get(i).name).join(', ') || 'none'}`);
    console.log(`searched under older rules, so again: ${list.filter((i) => existsSync(playerPath(i)) && read(playerPath(i)).done && !isDone(i)).map((i) => byId.get(i).name).join(', ') || 'none'}`);
    console.log(`User-Agent: ${USER_AGENT} · the Mac now: ${pauseReason(macState()) || 'free'} · nothing was sent`);
    process.exit(EXIT.done);
  }
  // A copy in the work folder, never the original.
  if (!existsSync(`${WORK}/pass2-state-copy.json`)) writeFileSync(`${WORK}/pass2-state-copy.json`, readFileSync(PASS2_STATE));
  const p2 = read(`${WORK}/pass2-state-copy.json`);
  const pass2 = { m: p2.m, meta: Object.fromEntries(Object.entries(p2.meta).filter(([, v]) => v).map(([k, v]) => [k, { w: v.w, h: v.h }])) };
  console.log(`${stamp()} ${list.length} players, ${list.length - left.length} already done`);
  let n = list.length - left.length;
  for (const id of left) { await searchOne(id, pass2); if (isDone(id)) console.log(`${stamp()} ${++n} of ${list.length} done`); }
  const open = list.filter((id) => !isDone(id));
  console.log(`${stamp()} ${open.length ? `${open.length} not finished, run the same command again: ${open.join(', ')}` : 'finished this list'}; paused ${pauses.count} times, ${Math.round(pauses.seconds / 60)} minutes`);
  if (open.length) process.exitCode = EXIT.unfinished;
}

// ── phase: import ───────────────────────────────────────────────────────────
// The cloud read every category and record with pass 3's own rule files and
// wrote what passed (scripts/mystery-photo-candidates.mjs). Here the owner's
// decisions, which only this Mac has, are applied again, and the pictures are
// measured exactly as searchOne() measures them. A player done here is done
// for "choose", as if "search" had done him.
const RULE_FILES = ['scripts/lib/mystery-photo-rules.mjs', 'scripts/lib/mystery-photo-identity.mjs', 'scripts/lib/mystery-photo-people.mjs'];
const IMPORT_PAUSE = Number(process.env.IMPORT_PAUSE || 3000);

/** Is the candidate's thumbnail a Commons thumbnail at this standard width, not the original? */
const isStandardThumb = (c, w) => !c.thumb?.original && /^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/thumb\//.test(c.thumb?.url || '') && (c.thumb.url.includes(`/${w}px-`));

async function importOne(id, man, dir, pass2) {
  const player = byId.get(id);
  const old = existsSync(playerPath(id)) ? read(playerPath(id)) : null;
  S.meta = {}; S.m = old?.m || {};
  current = { id, name: player.name, rank: rank.get(id), category: man.category, p18: man.p18, removed: { ...man.removed }, done: false, rules: RULES, m: S.m,
    from: { candidates: dir, at: man.at, thumbWidth: man.thumbWidth, rulesHash: man.rulesHash } };
  const bump = (k, n = 1) => { if (n) current.removed[k] = (current.removed[k] || 0) + n; };
  current.categories = man.categoriesRead; current.capped = man.capped; current.listed = man.listed;
  if (man.someoneElse) current.someoneElse = man.someoneElse;
  if (man.doubts) current.doubts = man.doubts;
  const no = rejectedFiles(id), theirs = othersFiles(id);
  const metas = [];
  for (const c of man.candidates) {
    // Only a real thumbnail at the manifest's standard width: never the original file.
    if (!isStandardThumb(c, man.thumbWidth)) { bump('no standard-width thumbnail (only the original file, 500 px or less)'); continue; }
    if (sameAsAny(c.file, no)) { bump('the owner rejected this photograph'); continue; }
    if (sameAsAny(c.file, theirs)) { bump('shown for another player'); continue; }
    // The record as metaFor() keeps it; the thumbnail is the cloud's standard width.
    const m = { file: c.file, w: c.original.w, h: c.original.h, mime: c.original.mime, url: c.original.url, thumb600: c.thumb.url, page: c.page,
      licence: c.licence, author: c.author, desc: c.desc, object: c.object, date: c.date || '', cats: c.cats };
    S.meta[c.file] = m;
    metas.push(Object.assign({ ...m }, { paths: c.paths, direct: c.how !== 'subcategory', isP18: c.how === 'P18' }));
  }
  // With the cloud's face measures (candidates "faces" phase), the frames it
  // found clean go first, best first, then those that passed with a flag, then
  // the rest in pass 3's own order: Vision still measures every one it reaches.
  const cloud = new Map(man.faces ? man.candidates.map((c) => [c.file, c.cloud]) : []);
  const tier = (m) => { const c = cloud.get(m.file); return !c ? 2 : c.clean ? 0 : c.ok ? 1 : 2; };
  const own = measureOrder(metas, player, (f) => metas.find((x) => x.file === f)?.direct);
  const order = cloud.size ? own.map((m, i) => ({ m, i })).sort((a, b) => tier(a.m) - tier(b.m) || (cloud.get(b.m.file)?.score ?? 0) - (cloud.get(a.m.file)?.score ?? 0) || a.i - b.i).map((x) => x.m) : own;
  order.sort((a, b) => (b.isP18 === true) - (a.isP18 === true));
  if (cloud.size) current.cloudOrder = true;
  bump(`past the ${CANDS} measured`, Math.max(0, order.length - CANDS));
  const chosen = order.slice(0, CANDS);
  current.candidates = chosen;
  current.passedRecords = order.length;
  for (const m of chosen) {
    const was = pass2.meta[m.file];
    if (!(m.file in S.m) && pass2.m[m.file] && was?.w === m.w && was?.h === m.h) { S.m[m.file] = pass2.m[m.file]; current.reused = (current.reused || 0) + 1; }
  }
  save();
  for (const m of chosen) if (!(m.file in S.m)) { await measureBatch([m.file]); await sleep(IMPORT_PAUSE); }
  for (const m of chosen) if (!(m.file in S.m)) { await measureBatch([m.file]); await sleep(IMPORT_PAUSE); if (!(m.file in S.m)) S.m[m.file] = { faces: 0, err: 'not fetched' }; }
  current.done = true;
  save();
  const clean = chosen.filter((m) => isClean(judge(m.file, player, 'category'))).length;
  console.log(`${stamp()} ${ERAS[era(id)]}, ${String(current.rank).padStart(4)} ${id} ${player.name}: from the cloud ${man.candidates.length}, ${order.length} after the owner's decisions, ${chosen.length} measured (${current.reused || 0} from pass 2), ${clean} pass everything`);
  current = null;
}

if (PHASE === 'import') {
  const [dir, ...ids] = ARGS.filter((a) => !a.startsWith('--'));
  if (!dir || !existsSync(`${dir}/players`)) { console.error('usage: node scripts/mystery-photo-pass3.mjs <workdir> import <candidates dir> [ids…] [--check]'); process.exit(1); }
  const hash = createHash('sha1').update(RULE_FILES.map((f) => readFileSync(f)).join('\n')).digest('hex').slice(0, 12);
  const list = ids.length ? targets.filter((i) => ids.includes(i)) : targets;
  const manOf = (id) => { const p = `${dir}/players/${id}.json`; if (!existsSync(p)) return null; const m = read(p); return m.done ? m : null; };
  const has = list.filter((id) => manOf(id));
  const otherHash = has.filter((id) => manOf(id).rulesHash !== hash);
  const cloudOnly = readdirSync(`${dir}/players`).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).filter((id) => !targets.includes(id));
  console.log(`${stamp()} targets ${list.length}: a cloud list for ${has.length}, none for ${list.length - has.length}, already done here ${list.filter(isDone).length}`);
  if (otherHash.length) console.log(`  ⚠️ ${otherHash.length} lists were made with rule files that differ from these (${hash}): ${otherHash.slice(0, 5).join(', ')}…; their rules are older or newer than this branch`);
  if (cloudOnly.length) console.log(`  the cloud listed ${cloudOnly.length} players that are not targets here (approved since, or another target list): ${cloudOnly.slice(0, 8).join(', ')}${cloudOnly.length > 8 ? '…' : ''}`);
  const small = has.reduce((n, id) => n + manOf(id).candidates.filter((c) => !isStandardThumb(c, manOf(id).thumbWidth)).length, 0);
  console.log(`  candidates with no standard-width thumbnail, left out: ${small}`);
  if (CHECK) { console.log(`User-Agent: ${UA} · the Mac now: ${pauseReason(macState()) || 'free'} · nothing was sent`); process.exit(EXIT.done); }
  if (!existsSync(`${WORK}/pass2-state-copy.json`)) writeFileSync(`${WORK}/pass2-state-copy.json`, readFileSync(PASS2_STATE));
  const p2 = read(`${WORK}/pass2-state-copy.json`);
  const pass2 = { m: p2.m, meta: Object.fromEntries(Object.entries(p2.meta).filter(([, v]) => v).map(([k, v]) => [k, { w: v.w, h: v.h }])) };
  let n = 0;
  for (const id of list) { if (isDone(id)) continue; const man = manOf(id); if (!man) continue; await importOne(id, man, dir, pass2); if (isDone(id)) n++; }
  const open = list.filter((id) => !isDone(id));
  console.log(`${stamp()} measured ${n} players; ${open.length ? `not done ${open.length} (no cloud list yet, or stopped): ${open.join(', ')}` : 'every target is done'}; paused ${pauses.count} times, ${Math.round(pauses.seconds / 60)} minutes`);
  if (open.length) process.exitCode = EXIT.unfinished;
}

// ── Ranking what passes ─────────────────────────────────────────────────────
/**
 * From the owner's first 429 choices. Quality, sharpness and the size of the face
 * lead. On the 43 newest of them, which none of this had seen, "lower when rejected"
 * came to 0.67, 0.64 and 0.67 (0.5 says nothing); level 0.64; turned 0.55, so
 * a turned head counts for little now that headCrop centres it. Pitch is
 * positive DOWN (read on a sheet of thirty). Weights chosen by hand, not fitted
 * to so few pictures. It only orders pictures that passed every rule.
 */
function learnedScore(f, v, player) {
  const y = yearOf(v.date), years = careerYears(player, careers), pitch = f.pitch ?? 0;
  return 40 * Math.min(1, (f.quality ?? 0) / 0.6)
    // The third of approved photos that measure best: sharpness 1,020 and a
    // face 710 px tall at the middle; the weakest third, 469 and 211.
    + 20 * Math.min(1, Math.max(0, (f.sharp - SHARP_MIN) / 870))
    + 20 * Math.min(1, (v.face.h * v.h) / 710)
    + 5 * (1 - Math.min(1, Math.abs(f.yaw || 0) / YAW_MAX))
    - (pitch > 5 ? Math.min(20, pitch - 5) : pitch < -15 ? Math.min(8, (-15 - pitch) / 2) : 0)
    + (f.lum == null ? 0 : f.lum < 70 ? -15 : f.lum <= 200 ? 5 : 0)
    // Pass 2's preference, at its own weight: a shirt, and his playing days.
    + (SHIRT.test((v.cats || []).join(' | ')) ? 10 : 0)
    + (years && y && y >= years.from - 1 && y <= years.to + 1 ? 8 : 0);
}
// Never one under 0.2 when a better file exists; under 0.3 after the rest.
const qualityTier = (q) => (q >= 0.3 ? 0 : q >= 0.2 ? 1 : 2);
/**
 * Fine detail on the face at 416 px, the size the owner sees: the share of the
 * face's contrast that a light blur removes. On his first 386 choices it told
 * "blurry" from approved as well as quality did (0.85) and caught one that
 * quality missed. On the 43 made since it did much less (0.65, four blurry
 * ones; 0.63 for all rejects). So it only settles close calls. No cut-off.
 */
async function fineDetail(buf, v) {
  const N = 416, n = 160;
  const raw = await sharp(buf).greyscale().resize(N, N).raw().toBuffer({ resolveWithObject: true });
  const k = N / (v.crop.s * v.w);
  const left = Math.max(0, Math.round((v.face.x - v.crop.x) * v.w * k)), top = Math.max(0, Math.round((v.face.y * v.h - v.crop.y * v.h) * k));
  const box = { left, top, width: Math.min(N - left, Math.round(v.face.w * v.w * k)), height: Math.min(N - top, Math.round(v.face.h * v.h * k)) };
  const face = () => sharp(raw.data, { raw: raw.info }).extract(box).resize(n, n, { fit: 'fill' });
  const a = await face().extractChannel(0).raw().toBuffer(), b = await face().blur(1.5).extractChannel(0).raw().toBuffer();
  let s = 0, q = 0, d = 0;
  for (let i = 0; i < a.length; i++) { s += a[i]; q += a[i] * a[i]; d += (a[i] - b[i]) ** 2; }
  return d / Math.max(1, q - (s * s) / a.length);
}
const fineScore = (x) => 10 * Math.min(1, Math.max(0, (x - 0.01) / 0.018));
/** The face of a cut crop as a small grey picture, to tell one photograph from another. */
async function facePrint(buf, p) {
  const raw = await sharp(buf).greyscale().raw().toBuffer({ resolveWithObject: true });
  const W = raw.info.width, k = W / (p.crop.s * p.w);
  const left = Math.max(0, Math.round((p.face.x - p.crop.x) * p.w * k)), top = Math.max(0, Math.round((p.face.y - p.crop.y) * p.h * k));
  return sharp(raw.data, { raw: raw.info }).extract({ left, top, width: Math.min(W - left, Math.round(p.face.w * p.w * k)), height: Math.min(W - top, Math.round(p.face.h * p.h * k)) })
    .resize(48, 48, { fit: 'fill' }).blur(1).extractChannel(0).raw().toBuffer();
}
/** Do two prints show the very same exposure? 1 = pixel for pixel. This compares photographs, never people. */
function samePixels(a, b) {
  const mean = (x) => x.reduce((s, v) => s + v, 0) / x.length;
  const ma = mean(a), mb = mean(b); let s = 0, x = 0, y = 0;
  for (let i = 0; i < a.length; i++) { const p = a[i] - ma, q = b[i] - mb; s += p * q; x += p * p; y += q * q; }
  return s / Math.sqrt(x * y || 1);
}
const SAME_PHOTO = 0.97;

const SLOT = { GK: 'Goalkeeper', DF: 'Defender', MF: 'Midfielder', FW: 'Forward' };

/** The crop of one pick, cut from the Commons thumbnail the app would ask for; kept in the work folder. */
async function cropOf(v) {
  mkdirSync(`${WORK}/crops`, { recursive: true });
  const path = `${WORK}/crops/${v.file.replace(/[^a-z0-9]/gi, '_').slice(0, 80)}-${v.crop.x}-${v.crop.y}-${v.crop.s}.jpg`;
  if (existsSync(path)) return { buf: readFileSync(path), px: (await sharp(path).metadata()).width };
  const raw = await get(commonsThumb(v.url, thumbWidthFor(v.crop.side, v.w, REVIEW_PX) || v.w, v.w), `crop ${v.file}`, true);
  await sleep(CROP_PAUSE);
  if (!raw) return null;
  const c = await cutCrop(raw, v, REVIEW_PX);
  writeFileSync(path, c.buf);
  return c;
}

// ── phase: choose ───────────────────────────────────────────────────────────
if (PHASE === 'choose') {
  const nations = read('src/data/mysteryNations.json');
  const readings = existsSync(`${WORK}/readings.json`) ? read(`${WORK}/readings.json`) : {}; // { id: { file: reason } }, struck by eye
  const p2 = read(`${WORK}/pass2-state-copy.json`), p2m = p2.m;
  const picks = {}, strikes = [], used = new Map();
  const readOut = (id, file) => readings[id]?.[file] || null;

  const entry = (id, v, c, extra) => {
    const p = byId.get(id); const f = v.measuresRaw;
    const flags = Object.entries(v.flags).filter(([, b]) => b).map(([k]) => k);
    if ((f.quality ?? 0) < 0.3) flags.push('lowQuality');
    if ((f.pitch ?? 0) > 15) flags.push('lookingDown');
    return {
      id, name: p.name, born: p.born, pos: SLOT[p.slot] || null, nat: (nations.p[id] || []).map((i) => nations.n[i])[0] || null,
      licence: v.licence, author: v.author, page: v.page, file: v.file, how: v.how, names: v.names, date: v.date, dateFits: v.dateFits,
      crop: { x: v.crop.x, y: v.crop.y, s: v.crop.s, side: v.crop.side, offCentre: v.crop.offCentre },
      face: v.face, picture: { w: v.w, h: v.h },
      serves: v.crop.serves.hero ? 'both' : v.crop.serves.list ? 'list only' : 'neither', srcW: v.crop.srcW, reviewPx: c.px, flags,
      frontal: v.frontal ?? null, measures: v.measures, img: `${id}.jpg`, ...extra,
    };
  };

  // Newly centred: the files he called "not centred", with the new crop.
  const again = {}, againNot = [];
  for (const id of recentre) {
    const was = shownById.get(id), p = byId.get(id), f = p2m[was.file];
    const src = [read('scripts/_mystery-photo-picks.json')[id]].flatMap((x) => [x.proposed, x.current]).find((x) => x?.file === was.file);
    const crop = headCrop(f, was.picture, f.yaw);
    const no = (why) => againNot.push({ id, name: p.name, file: was.file, why });
    if (!crop.ok) { no(`the new crop does not fit: ${crop.reason}`); continue; }
    crop.by = 'headCrop, pass 3, 1 Dec 2026';
    const place = (k) => (was.face.x + was.face.w / 2 - k.x) / k.s;
    const moved = Math.abs(place(crop) - place(was.crop));
    if (moved < 0.03) { no(`the new crop hardly moves (${(moved * 100).toFixed(1)}% of its width): the picture ends there`); continue; }
    if (readOut(id, was.file)) { no(readOut(id, was.file)); continue; }
    const v = { ...src, crop, cats: p2.meta[was.file]?.cats || [], how: was.how, names: was.names, measuresRaw: f, measures: { ...src.measures, faceShare: +(f.w * was.picture.w / crop.side).toFixed(3) }, flags: { ...src.flags, smallFace: !crop.serves.hero, offCentre: crop.offCentre > 0.1 } };
    const c = await cropOf(v);
    if (!c) { no('could not be fetched'); continue; }
    v.fine = await fineDetail(c.buf, v);
    v.score = learnedScore(f, v, p) + fineScore(v.fine);
    again[id] = { v, c, moved };
  }

  for (const id of targets) {
    const p = byId.get(id);
    const strike = (reason, extra = {}) => strikes.push({ id, name: p.name, reason, ...extra, replaces: replacesOf(id), category: existsSync(playerPath(id)) ? read(playerPath(id)).category : null });
    let best = null, why = null, perRule = {};
    if (!isDone(id)) why = 'not searched yet';
    else {
      const d = read(playerPath(id));
      S.meta = Object.fromEntries(d.candidates.map((m) => [m.file, m])); S.m = d.m;
      const judged = d.candidates.map((m) => ({ m, v: judge(m.file, p, 'category') }));
      for (const { m, v } of judged) {
        v.how = m.isP18 ? 'P18' : m.direct ? 'category' : 'subcategory';
        v.measuresRaw = d.m[m.file]; v.paths = m.paths; v.cats = m.cats;
        const step = !v.ok ? v.strike.replace(/\(.*\)/, '').trim() : Object.entries(v.flags).filter(([, b]) => b).map(([k]) => `flag: ${k}`)[0] || null;
        if (step) perRule[step] = (perRule[step] || 0) + 1;
        if (v.ok) v.crop.by = 'headCrop, pass 3, 1 Dec 2026';
      }
      const good = judged.map((x) => x.v).filter((v) => isClean(v) && !used.has(v.file) && !readOut(id, v.file))
        .map((v) => Object.assign(v, { base: learnedScore(v.measuresRaw, v, p), tier: qualityTier(v.measuresRaw.quality ?? 0) }))
        .sort((a, b) => a.tier - b.tier || b.base - a.base);
      const rejPrint = rejected(id) ? await facePrint(readFileSync(`${SHOWN}/answers/${id}.jpg`), { ...shownById.get(id), w: shownById.get(id).picture.w, h: shownById.get(id).picture.h }) : null;
      const looked = [];
      for (const v of good) {
        if (looked.length >= LOOK) break;
        const c = await cropOf(v);
        if (!c) { perRule['could not be fetched'] = (perRule['could not be fetched'] || 0) + 1; continue; }
        if (rejPrint) {
          v.likeRejected = +samePixels(rejPrint, await facePrint(c.buf, v)).toFixed(3);
          if (v.likeRejected >= SAME_PHOTO) { perRule['the rejected photograph under another name'] = (perRule['the rejected photograph under another name'] || 0) + 1; continue; }
        }
        v.fine = +(await fineDetail(c.buf, v)).toFixed(4);
        v.score = v.base + fineScore(v.fine);
        looked.push({ v, c });
      }
      looked.sort((a, b) => a.v.tier - b.v.tier || b.v.score - a.v.score);
      best = looked[0] || null;
      picks[id] = { name: p.name, rank: rank.get(id), removed: d.removed, perRule, listed: d.listed, passedRecords: d.passedRecords, measured: d.candidates.length, clean: good.length, capped: d.capped, options: looked.map((x) => x.v) };
      if (!best) why = !d.category && !d.p18.length ? 'no Commons category and no Wikidata image' : !d.listed ? 'no files in his category' : !d.candidates.length ? 'no file passes the records (name, licence, date, identity)' : 'no measured file passes every rule';
    }
    const g = again[id];
    const replaces = replacesOf(id);
    // Whichever is better leads; the other goes in alt/.
    const main = best && (!g || best.v.tier < qualityTier(g.v.measuresRaw.quality ?? 0) || (best.v.tier === qualityTier(g.v.measuresRaw.quality ?? 0) && best.v.score >= g.v.score)) ? 'new' : g ? 'again' : null;
    if (best) used.set(best.v.file, id);
    if (picks[id]) Object.assign(picks[id], { chosen: best ? best.v : null, again: g ? { ...g.v, moved: g.moved } : null, main });
    else picks[id] = { name: p.name, rank: rank.get(id), chosen: null, again: g ? { ...g.v, moved: g.moved } : null, main };
    if (!main) strike(why || 'nothing to offer', { removed: perRule });
    picks[id].out = {
      ...(best && { new: entry(id, best.v, best.c, { replaces: { ...replaces, same: false }, category: best.v.paths.length ? best.v.paths.map((x) => x.join(' > ')) : ['Wikidata image (P18)'] }) }),
      ...(g && { again: entry(id, g.v, g.c, { replaces: { ...replaces, same: true, note: 'the same file, newly centred' }, category: [`as shown on 26 Nov (${g.v.how})`] }) }),
    };
    picks[id].bufs = { new: best?.c.buf, again: g?.c.buf };
  }

  // The folder is this script's own; write it whole each time.
  for (const d of [OUT, `${OUT}/alt`]) { mkdirSync(d, { recursive: true }); for (const f of readdirSync(d)) if (/^Q\d+\.jpg$|^(sheet|alt)-\d+\.jpg$/.test(f)) rmSync(`${d}/${f}`); }
  const players = [], alt = [];
  const sheetItems = [], altItems = [];
  for (const id of targets) {
    const x = picks[id]; const other = x.main === 'new' ? 'again' : 'new';
    if (!x.main) continue;
    writeFileSync(`${OUT}/${id}.jpg`, x.bufs[x.main]); players.push(x.out[x.main]);
    const label = (e, t) => `${t === 'again' ? 'newly centred ' : e.how === 'subcategory' ? 'sub ' : ''}${e.flags.join(' ')}`.trim();
    sheetItems.push({ id, name: x.name, buf: x.bufs[x.main], flags: label(x.out[x.main], x.main) });
    if (x.out[other]) { writeFileSync(`${OUT}/alt/${id}.jpg`, x.bufs[other]); alt.push(x.out[other]); altItems.push({ id, name: x.name, buf: x.bufs[other], flags: label(x.out[other], other) }); }
  }
  write(`${OUT}/players.json`, players, 1);
  write(`${OUT}/alt/players.json`, alt, 1);
  write(`${OUT}/struck.json`, strikes, 1);
  write(`${OUT}/recentred-not-offered.json`, againNot, 1);
  // The order of the targets, 50 a sheet, the 104 round crop drawn at 2x.
  const draw = async (items, dir, tag, what) => { for (let i = 0; i < items.length; i += 50) await sheet(items.slice(i, i + 50), HERO_PX * 2, `${dir}/${tag}-${String(i / 50 + 1).padStart(2, '0')}.jpg`, `${what}, playing now first, by fame, 104 crop at 2x (${i + 1}-${Math.min(i + 50, items.length)})`); };
  await draw(sheetItems, OUT, 'sheet', 'Review set 3');
  await draw(altItems, `${OUT}/alt`, 'alt', 'Review set 3, the second choice');

  // A second opinion on each crop's centre, from the person mask.
  for (const x of Object.values(picks)) {
    for (const k of ['new', 'again']) if (x.bufs?.[k]) {
      const tmp = `${WORK}/span.jpg`; writeFileSync(tmp, x.bufs[k]);
      await macReady();
      try {
        const r = JSON.parse(execFileSync(HEADSPAN, [tmp], { encoding: 'utf8' }).trim());
        const s = r.spans.filter((q) => q.at >= -0.1 && q.at <= 0.4);
        const med = (a) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];
        if (s.length >= 5 && (med(s.map((q) => q.r)) - med(s.map((q) => q.l))) < 2.2 * r.w) x.out[k].maskCentre = +((med(s.map((q) => q.l)) + med(s.map((q) => q.r))) / 2).toFixed(3);
        x.out[k].facesInCrop = r.faces;
      } catch { x.out[k].maskCentre = null; }
      rmSync(tmp, { force: true });
    }
    delete x.bufs;
  }
  write(`${WORK}/picks.json`, picks, 1);
  console.log(`offered ${players.length}, second choices ${alt.length}, nothing to offer ${strikes.length}; not centred again: ${againNot.map((x) => `${x.name} (${x.why})`).join('; ') || 'none left out'}`);
}

// ── phase: report ───────────────────────────────────────────────────────────
if (PHASE === 'report') {
  const picks = read(`${WORK}/picks.json`);
  for (const [head, part, heads] of [['the three groups', era, ERAS.join(' / ')], ['fame', (id) => { const r = rank.get(id); return r <= 100 ? 0 : r <= 300 ? 1 : 2; }, 'top 100 / 101 to 300 / the rest']]) {
  console.log(`\n== by ${head}`);
  const row = (f) => { const a = [0, 0, 0]; for (const id of targets) if (f(picks[id], id)) a[part(id)]++; return `${a.join(' / ')} (${a.reduce((x, y) => x + y)})`; };
  console.log(`${heads} (all)`);
  console.log('targets            ', row(() => true));
  console.log('something to offer ', row((x) => x?.main));
  console.log('  a better file    ', row((x) => x?.chosen));
  console.log('    from a subcategory only', row((x) => x?.chosen?.how === 'subcategory'));
  console.log('    his Wikidata image     ', row((x) => x?.chosen?.how === 'P18'));
  console.log('  newly centred    ', row((x) => x?.again), '· leading:', row((x) => x?.main === 'again'));
  console.log('nothing to offer   ', row((x) => !x?.main));
  }
  const sum = (key, f = () => true) => { const t = {}; for (const id of targets) if (picks[id] && f(picks[id])) for (const [k, n] of Object.entries(picks[id][key] || {})) t[k] = (t[k] || 0) + n; return Object.entries(t).sort((a, b) => b[1] - a[1]); };
  console.log(`\nfiles listed ${targets.reduce((n, id) => n + (picks[id]?.listed || 0), 0)}, passed the records ${targets.reduce((n, id) => n + (picks[id]?.passedRecords || 0), 0)}, measured ${targets.reduce((n, id) => n + (picks[id]?.measured || 0), 0)}, passed everything ${targets.reduce((n, id) => n + (picks[id]?.clean || 0), 0)}`);
  console.log('\nremoved before measuring:'); for (const [k, n] of sum('removed')) console.log(`  ${n}  ${k}`);
  console.log('\nremoved by measuring (first failure):'); for (const [k, n] of sum('perRule')) console.log(`  ${n}  ${k}`);
  console.log('\nthe same, players left with nothing:'); for (const [k, n] of sum('perRule', (x) => !x.main)) console.log(`  ${n}  ${k}`);
  // Chosen against rejected, on the measures his choices turned on.
  const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
  const p2m = existsSync(`${WORK}/pass2-state-copy.json`) ? read(`${WORK}/pass2-state-copy.json`).m : {};
  const line = (name, fs) => console.log(`${name.padEnd(26)} n ${fs.length} · quality median ${med(fs.map((f) => f.quality))?.toFixed(2)} (under 0.3: ${fs.filter((f) => f.quality < 0.3).length}, under 0.2: ${fs.filter((f) => f.quality < 0.2).length}) · turned median ${med(fs.map((f) => Math.abs(f.yaw)))?.toFixed(0)} (20 or more: ${fs.filter((f) => Math.abs(f.yaw) >= 20).length}) · pitch median ${med(fs.map((f) => f.pitch))?.toFixed(0)} (down past 15: ${fs.filter((f) => f.pitch > 15).length})`);
  console.log('');
  line('rejected, all of them', [...choice.keys()].filter((id) => choice.get(id).s !== 'approve').map((id) => p2m[shownById.get(id).file]));
  line('chosen, new files', targets.map((id) => picks[id]?.chosen?.measuresRaw).filter(Boolean));
  line('newly centred', targets.map((id) => picks[id]?.again?.measuresRaw).filter(Boolean));
}
