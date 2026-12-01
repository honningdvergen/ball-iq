// mystery-photo-pass2.mjs — the second photo pass for the curated answers:
// frontal, sharp, a photograph of the person, fifteen candidates, and a
// replacement only when it is clearly better (HQ's follow-up, 26 Nov 2026).
//
//   swiftc -O -o <dir>/portrait scripts/facebox/portrait.swift
//   PORTRAIT=<dir>/portrait node scripts/mystery-photo-pass2.mjs <workdir> <pass1-workdir> <phase>
//     current     measure every answer's (and famous player's) Wikidata image
//     members     for answers whose current picture fails or is flagged: read
//                 their own Commons category, filter by text and metadata
//     detect      measure up to CANDS candidates per such answer
//     score       write scripts/_mystery-photo-picks.json
//     study <names…>  measures of the current and proposed picks of named
//                 players, printed, for setting the lines
//
// THE RULES a picture must pass, all of them, to be used or proposed:
//   provenance  the player's own Wikidata image (P18) or a file in the Commons
//               category his own record links to (P373); the file's own name
//               or description names him; a date, if any, after he was 15
//   one face    exactly one face found
//   frontal     both eyes found, the nose between them (NOSE_OFFSET_MAX of the
//               eye distance from their midpoint), Vision's yaw within YAW_MAX
//   sharp       variance of the Laplacian of the face, grey, at 128 px, at
//               least SHARP_MIN
//   photograph  no artwork, drawing, statue, waxwork, sticker, render,
//               lookalike or scene word in the file's name, description or
//               Commons categories (ART, SCENE below, several languages)
//   crop        lib/photoCrop.js: the head whole with room, 3x at 52 at least
// Polite Commons reads as pass one: one request at a time, pauses, 429 backs
// off, 403 stops; pictures fetched at 600 px, measured and deleted.
//
// The rules themselves live in lib/mystery-photo-rules.mjs since 1 Dec 2026,
// shared with pass 3 (mystery-photo-pass3.mjs).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { withCareerFixes } from '../src/lib/mysteryCareer.js';
import { API, sleep, title, namesPlayer, ART, SCENE, photoPass } from './lib/mystery-photo-rules.mjs';

const [WORK, PASS1, PHASE, ...ARGS] = process.argv.slice(2);
if (!WORK || !PASS1 || !PHASE) { console.error('usage: node scripts/mystery-photo-pass2.mjs <workdir> <pass1-workdir> <phase>'); process.exit(1); }
const PORTRAIT = process.env.PORTRAIT || '/tmp/portrait';
const UA = 'BallIQ/1.0 (https://balliq.app; portrait framing)';
mkdirSync(WORK, { recursive: true });
const STATE = `${WORK}/state.json`;
const S = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { meta: {}, cats: {}, members: {}, m: {} };
const P1 = JSON.parse(readFileSync(`${PASS1}/state.json`, 'utf8'));
const save = () => writeFileSync(STATE, JSON.stringify(S));
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const pool = read('src/data/mysteryPool.json');
const answers = read('src/data/mysteryAnswers.json');
const P18 = read('scripts/_mystery-p18.json');
const careers = withCareerFixes(read('src/data/mysteryCareers.json'), read('src/data/mysteryCareerFixes.json'));
const byId = new Map(pool.map((p) => [p.id, p]));
const FAMOUS = [...pool].sort((a, b) => (b.fame || 0) - (a.fame || 0)).slice(0, 300).map((p) => p.id);
const TARGETS = [...new Set([...answers, ...FAMOUS])];
const { get, metaFor, measureBatch, judge, rankCandidates, othersNamed } = photoPass({ userAgent: UA, S, save, work: WORK, portrait: PORTRAIT, pool, careers, fallbackMeta: P1.meta, cands: 15 });
const flagCount = (x) => Object.values(x.flags || {}).filter(Boolean).length;

// ── phase: current ─────────────────────────────────────────────────────────
if (PHASE === 'current') {
  const files = TARGETS.map((id) => P18[id] && title(P18[id])).filter(Boolean);
  await metaFor(files);
  const todo = files.map((f) => S.meta[f]?.file).filter((f) => f && !(f in S.m));
  console.log(`${todo.length} current pictures to measure`);
  for (let i = 0; i < todo.length; i += 30) { await measureBatch(todo.slice(i, i + 30)); process.stdout.write(`  ${Math.min(i + 30, todo.length)}/${todo.length}\r`); }
  console.log('');
}

const currentOf = (id) => {
  const p = byId.get(id);
  return P18[id] && S.meta[title(P18[id])] ? judge(S.meta[title(P18[id])].file, p, 'P18') : { ok: false, strike: P18[id] ? 'no Commons record' : 'no Wikidata image' };
};
// Worth a search: struck, or flagged for something a reader would see at once
// (not facing the camera, dark, too small for the hero size, a scene, a second
// person named). Off-centre and wide pictures are left to the reader.
const SERIOUS = ['profile', 'dark', 'smallFace', 'scene', 'othersNamed'];
const needsBetter = (id) => { const c = currentOf(id); return !c.ok || SERIOUS.some((k) => c.flags?.[k]); };

// ── phase: members ─────────────────────────────────────────────────────────
if (PHASE === 'members') {
  const want = answers.filter((id) => P1.cat[id] && needsBetter(id) && !(id in S.members));
  console.log(`${want.length} answers to search for a better picture`);
  let n = 0;
  for (const id of want) {
    const p = byId.get(id);
    const j = await get(`${API}?action=query&format=json&list=categorymembers&cmtype=file&cmlimit=200&cmtitle=` + encodeURIComponent('Category:' + P1.cat[id]), `cat ${id}`);
    if (!j) continue;
    await sleep(500);
    // Cheap first: the file name alone (names him, a picture, no art word, no
    // second person), then the best-looking 30 by name get their metadata.
    const files = (j.query?.categorymembers || []).map((m) => m.title.replace(/^File:/, ''))
      .filter((f) => /\.(jpe?g|png|tiff?)$/i.test(f) && namesPlayer(f, p) && !ART.test(f) && !SCENE.test(f) && !othersNamed(f, p));
    await metaFor(files.slice(0, 120));
    S.members[id] = rankCandidates(files.map((f) => S.meta[f]).filter(Boolean), p);
    if (++n % 10 === 0) { save(); process.stdout.write(`  ${n}/${want.length}\r`); }
  }
  save();
  console.log(`\ncandidates: ${Object.values(S.members).reduce((a, b) => a + b.length, 0)} for ${Object.keys(S.members).length} answers`);
}

// ── phase: rerank ──────────────────────────────────────────────────────────
// Re-rank the candidates already read, from the metadata on file (every file
// whose Commons categories include the player's own), without a new fetch.
if (PHASE === 'rerank') {
  const uniq = [...new Map(Object.values(S.meta).filter(Boolean).map((m) => [m.file, m])).values()];
  for (const id of Object.keys(S.members)) {
    const cat = P1.cat[id];
    S.members[id] = rankCandidates(uniq.filter((m) => (m.cats || []).includes(cat)), byId.get(id));
  }
  save();
  console.log(`re-ranked: ${Object.values(S.members).reduce((a, b) => a + b.length, 0)} candidates for ${Object.keys(S.members).length} answers`);
}

// ── phase: detect ──────────────────────────────────────────────────────────
if (PHASE === 'detect') {
  const todo = [...new Set(Object.values(S.members).flat())].filter((f) => !(f in S.m));
  console.log(`${todo.length} candidate pictures to measure`);
  for (let i = 0; i < todo.length; i += 30) { await measureBatch(todo.slice(i, i + 30)); process.stdout.write(`  ${Math.min(i + 30, todo.length)}/${todo.length}\r`); }
  console.log('');
}

// ── phase: study ───────────────────────────────────────────────────────────
if (PHASE === 'study') {
  await metaFor(ARGS);
  const todo = ARGS.map((f) => S.meta[title(f)]?.file).filter((f) => f && !(f in S.m));
  if (todo.length) await measureBatch(todo);
  for (const f of ARGS.map((x) => S.meta[title(x)]?.file || x)) {
    const v = S.m[f] || S.m[title(f)];
    console.log(f, JSON.stringify(v));
  }
}

// ── phase: score ───────────────────────────────────────────────────────────
if (PHASE === 'score') {
  const picks = {}, cands = {}, count = {};
  const bump = (k) => { count[k] = (count[k] || 0) + 1; };
  for (const id of TARGETS) {
    const p = byId.get(id);
    const cur = currentOf(id);
    const isAnswer = answers.includes(id);
    const others = isAnswer ? (S.members[id] || []).filter((f) => !P18[id] || f !== S.meta[title(P18[id])]?.file).map((f) => judge(f, p, 'category')) : [];
    const good = others.filter((c) => c.ok && flagCount(c) === 0).sort((a, b) => b.score - a.score);
    // Keep a current picture that passes every rule and carries no flag. A
    // replacement must pass every rule with no flag of its own.
    const proposed = (!cur.ok || flagCount(cur) > 0) && good[0] ? good[0] : null;
    picks[id] = { name: p.name, answer: isAnswer, famous: FAMOUS.includes(id), current: cur, proposed };
    if (isAnswer) {
      cands[id] = { name: p.name, category: P1.cat[id] || null, current: cur, looked: (S.members[id] || []).length, top3: good.slice(0, 3), struckCandidates: others.filter((c) => !c.ok).map((c) => ({ file: c.file, strike: c.strike })) };
      bump(`answers current: ${cur.ok ? (flagCount(cur) ? 'usable but flagged' : 'usable, clean') : `struck: ${cur.strike.replace(/\(.*\)/, '').trim()}`}`);
      bump(`answers outcome: ${proposed ? 'replacement proposed' : cur.ok ? 'keep current' : 'no photo'}`);
      for (const c of others) if (!c.ok) bump(`candidates struck: ${c.strike.replace(/\(.*\)/, '').trim()}`);
      if (cur.ok) for (const [k, v] of Object.entries(cur.flags)) if (v) bump(`answers current flag: ${k}`);
    } else if (FAMOUS.includes(id)) bump(`famous current: ${cur.ok ? 'usable' : `struck: ${cur.strike.replace(/\(.*\)/, '').trim()}`}`);
  }
  writeFileSync('scripts/_mystery-photo-picks.json', JSON.stringify(picks));
  writeFileSync(`${WORK}/candidates.json`, JSON.stringify(cands, null, 1));
  console.log(Object.entries(count).sort().map(([k, v]) => `${k}: ${v}`).join('\n'));
}
