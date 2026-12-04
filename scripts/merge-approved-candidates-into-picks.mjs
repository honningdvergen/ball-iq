// merge-approved-candidates-into-picks.mjs: a picture the owner approved from
// the candidate harvest (scripts/_mystery-photo-candidates/players/<id>.json)
// becomes the `proposed` pick for that id, so build-mystery-photo-lean.mjs can
// write it (4 Dec 2026).
//
//   node scripts/merge-approved-candidates-into-picks.mjs <players dir> [--go]
//
// Why: apply-mystery-photo-approvals.mjs puts the approved file and crop on the
// reviewed list, but the lean file is built from the PICKS file, and pictures
// found by the harvest were never in it. Without this step every one of them
// is "reviewed but changed since, NOT written" and the app shows the shirt.
//
// For each id on the reviewed list that the picks file cannot match, it looks
// for the manifest candidate with exactly the approved file name, and writes
// that picture's own Commons facts (original URL, size, licence, author, page)
// with the approved crop, the face box and the thumbnail widths the crop needs.
// It decides nothing: no approval, no crop of its own. An id with no matching
// candidate is listed and left alone. Without --go it only reports.
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { approvedPick, thumbWidthFor, HERO_PX, LIST_PX, DENSITY } from '../src/lib/photoCrop.js';

const [dir, flag] = process.argv.slice(2);
if (!dir) { console.error('usage: node scripts/merge-approved-candidates-into-picks.mjs <players dir> [--go]'); process.exit(2); }
const PICKS = 'scripts/_mystery-photo-picks.json';
const picks = JSON.parse(readFileSync(PICKS, 'utf8'));
const reviewed = JSON.parse(readFileSync('src/data/mysteryPhotoReviewed.json', 'utf8')).ids || {};

let merged = 0, already = 0; const missing = [], tooSmall = [];
for (const [id, r] of Object.entries(reviewed)) {
  if (approvedPick(id, r, picks)) { already++; continue; }
  const path = join(dir, `${id}.json`);
  const m = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
  // The first pass's list, then the later looks (secondLook / thirdLook / wider).
  const pools = [m?.candidates, m?.secondLook?.list, m?.thirdLook?.list, m?.wider?.list, m?.wider];
  const c = pools.filter(Array.isArray).flat().find((x) => x?.file === r.file && x?.original?.url);
  if (!c?.original?.url || !(c.original.w > 0) || !(c.original.h > 0)) { missing.push(id); continue; }
  const W = c.original.w, side = r.crop.s * W;
  const srcW = { hero: thumbWidthFor(side, W, HERO_PX * DENSITY), list: thumbWidthFor(side, W, LIST_PX * DENSITY) };
  if (!(srcW.list > 0)) { tooSmall.push(id); continue; }
  const pick = {
    file: c.file, how: c.how, ok: true, strike: null,
    page: c.page, url: c.original.url, w: W, h: c.original.h,
    licence: c.licence, author: c.author, date: c.date || null,
    names: !!r.provenance?.names, dateFits: !!r.provenance?.dateFits,
    face: r.face,
    crop: { x: r.crop.x, y: r.crop.y, s: r.crop.s, srcW },
    from: 'candidate harvest, approved by the owner',
  };
  picks[id] = { ...(picks[id] || { name: m.name }), proposed: pick };
  if (!approvedPick(id, r, picks)) throw new Error(`${id}: merged pick still does not match the approval`);
  merged++;
}
console.log(`already matched: ${already}; merged from the harvest: ${merged}; no matching candidate: ${missing.length}; too small for the list size: ${tooSmall.length}`);
if (missing.length) console.log(`no candidate with the approved file: ${missing.join(', ')}`);
if (tooSmall.length) console.log(`too small: ${tooSmall.join(', ')}`);
if (flag === '--go') { writeFileSync(PICKS, JSON.stringify(picks)); console.log(`written: ${PICKS}`); }
else console.log('dry run; add --go to write');
