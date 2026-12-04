// host-mystery-photos.mjs — Ball IQ's own copy of every approved Mystery
// Player photo (4 Dec 2026), so a face never fails because Wikimedia is slow,
// rate-limits the phone's address or blocks it.
//
//   node scripts/host-mystery-photos.mjs           # make every missing copy, remove copies no longer used
//   node scripts/host-mystery-photos.mjs --check   # only report; exit 1 if a copy is missing
//
// The approval pipeline, in order:
//   node scripts/apply-mystery-photo-approvals.mjs <decisions dir> <players.json>
//   node scripts/merge-approved-candidates-into-picks.mjs <players dir> --go
//   node scripts/build-mystery-photo-lean.mjs
//   node scripts/host-mystery-photos.mjs           ← this, then commit public/mystery-faces/
// tests/unit/mystery-photo-hosted.test.js fails the build if a lean entry has
// no copy, so a new approval cannot ship without one.
//
// For each id in src/data/mysteryPhotoLean.json it fetches the Commons
// thumbnail the game already used (the 104 size's, or the 52's for a picture
// that cannot serve 104), cuts out the approved crop, squares it to 312 px
// (156 for list-only pictures: three times the size drawn, as before) and
// writes it as webp to public/mystery-faces/<f>. <f> hashes the file and crop
// (hostedFile() in lib/photoCrop.js), so a copy is made once and never again.
// webp needs iOS 14+ (the app's floor is 15) and any Android WebView; an old
// browser that cannot draw it falls back to the Commons thumbnail.
//
// WIKIMEDIA ETIQUETTE: one request at a time, at least PACE_MS apart, with a
// neutral User-Agent that names the project and no person or email. A 429 or
// 5xx waits Retry-After (or longer, doubling) before the next try. After
// repeated refusals of a thumbnail it asks once for the original file, which
// Commons serves from cache without rendering. Nothing personal is ever sent.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, unlinkSync, renameSync } from 'fs';
import { join } from 'path';
import sharp from 'sharp';
import { commonsThumb, hostedFile, hostedPx, HOSTED_DIR } from '../src/lib/photoCrop.js';

const CHECK = process.argv.includes('--check');
const LEAN = 'src/data/mysteryPhotoLean.json';
const DIR = join('public', HOSTED_DIR);
const UA = 'BallIQ/1.0 (https://balliq.app; mystery photo mirror)';
const PACE_MS = 1500;
const TRIES = 6;
const QUALITY = 75;

const lean = JSON.parse(readFileSync(LEAN, 'utf8'));
mkdirSync(DIR, { recursive: true });

// The lean file and our copies must agree on every name.
const want = new Map();
for (const [id, e] of Object.entries(lean)) {
  if (e.f !== hostedFile(id, e)) { console.error(`${id}: lean "f" is stale; run scripts/build-mystery-photo-lean.mjs first`); process.exit(1); }
  want.set(e.f, id);
}
const have = new Set(readdirSync(DIR).filter((n) => n.endsWith('.webp')));
const missing = [...want.keys()].filter((f) => !have.has(f));
const orphans = [...have].filter((f) => !want.has(f));
console.log(`approved photos: ${want.size}; copies present: ${want.size - missing.length}; missing: ${missing.length}; no longer used: ${orphans.length}`);
if (CHECK) process.exit(missing.length ? 1 : 0);

for (const f of orphans) { unlinkSync(join(DIR, f)); console.log(`removed (no longer approved or re-cropped): ${f}`); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastAt = 0;
async function politeFetch(url) {
  let pause = 15000;
  for (let t = 1; t <= TRIES; t++) {
    const gap = lastAt + PACE_MS - Date.now();
    if (gap > 0) await sleep(gap);
    lastAt = Date.now();
    let r;
    try {
      r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000) });
    } catch (err) {
      console.log(`  network error (${err.message}); waiting ${pause / 1000}s`);
      await sleep(pause); pause = Math.min(pause * 2, 300000); continue;
    }
    const type = r.headers.get('content-type') || '';
    if (r.ok && type.startsWith('image/')) return Buffer.from(await r.arrayBuffer());
    if (r.status === 429 || r.status >= 500) {
      const ra = Number(r.headers.get('retry-after'));
      const ms = Math.max(pause, Number.isFinite(ra) ? ra * 1000 : 0);
      console.log(`  ${r.status} from Wikimedia; waiting ${Math.round(ms / 1000)}s (try ${t} of ${TRIES})`);
      await r.arrayBuffer().catch(() => {});
      await sleep(ms); pause = Math.min(pause * 2, 300000); continue;
    }
    await r.arrayBuffer().catch(() => {});
    throw new Error(`HTTP ${r.status} ${type}`);
  }
  return null;
}

/** The approved crop out of `buf`, squared to `px`, as webp. Fractions are of the upright picture. */
async function cut(buf, e, px) {
  const { data, info } = await sharp(buf).rotate().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  if (Math.abs(W / H - e.w / e.h) > 0.02) throw new Error(`shape ${W}x${H} does not match the approved ${e.w}x${e.h}`);
  const side = Math.round(e.s * W);
  if (side < px / 2) throw new Error(`crop only ${side}px across`);
  const left = Math.max(0, Math.min(W - side, Math.round(e.x * W)));
  const top = Math.max(0, Math.min(H - side, Math.round(e.y * H)));
  return sharp(data).extract({ left, top, width: Math.min(side, W - left), height: Math.min(side, H - top) })
    .resize(px, px, { fit: 'cover', kernel: 'lanczos3' })
    .webp({ quality: QUALITY, effort: 6 })
    .toBuffer();
}

let made = 0; const failed = [];
for (const [i, f] of missing.entries()) {
  const id = want.get(f), e = lean[id], px = hostedPx(e);
  const thumb = commonsThumb(e.u, px > 156 ? e.hero : e.list, e.w);
  console.log(`[${i + 1}/${missing.length}] ${id} → ${f}`);
  try {
    let buf = await politeFetch(thumb);
    if (!buf) {
      const original = commonsThumb(e.u, e.w, e.w);
      console.log('  thumbnail refused every time; asking once for the original file');
      buf = await politeFetch(original);
    }
    if (!buf) throw new Error('Wikimedia refused every try');
    const out = await cut(buf, e, px);
    const tmp = join(DIR, `.${f}.tmp`);
    writeFileSync(tmp, out); renameSync(tmp, join(DIR, f));
    made++;
  } catch (err) {
    console.log(`  FAILED: ${err.message}`);
    failed.push(id);
  }
}
console.log(`made ${made}; failed ${failed.length}${failed.length ? `: ${failed.join(', ')}` : ''}`);
if (failed.length) { console.log('Run it again later: it only fetches what is still missing.'); process.exit(1); }
