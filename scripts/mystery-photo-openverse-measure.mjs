#!/usr/bin/env node
// mystery-photo-openverse-measure.mjs — the Openverse test's second step (3 Dec
// 2026): which of the records mystery-photo-openverse.mjs found are photos of
// HIM at the level of the Dembélé, Leão and Ferran Torres frames.
//
//   1. Identity, from the record's text: his whole name in its title, a one-word
//      name with no other name beside it, no other player of the game named, no
//      art or scene words; a free licence (CC BY, CC BY-SA, CC0, public domain)
//      with a named author for BY licences. Wikimedia records are skipped: the
//      Commons job already covers them.
//   2. Flickr photos only: an 800 px copy from Flickr's image host (never the
//      original), one polite request at a time, each logged in requests.log,
//      kept in work/ (out of git).
//   3. Faces measured on a 500 px copy, as the Commons thumbnails were, so the
//      numbers compare: one face, confident, frontal, turned at most 18°, tilted
//      at most 10°, sharpness at least 1000, the face at least 600 px wide in
//      the original.
//   4. For the frames that pass, the date: from the title or tags, else read from
//      the photo's Flickr page (one request each). A player still playing needs
//      2022 or later.
//   5. A page, work/openverse-test.html, each circle cut as the app will cut it
//      (headCrop, when this runs on a branch that has it).
//
// Nothing here touches src/data or anything the app ships; Alex reviews every photo.
//   MP_PYTHON=… DATA_REF=… node scripts/mystery-photo-openverse-measure.mjs [--check]
// The face tool and the crop are the ones next to this script (so the crop branch's
// copy, run from the main checkout, uses its head-top tool and headCrop).
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import { normaliseName } from '../src/lib/mysteryPlayer.js';
import * as photoCrop from '../src/lib/photoCrop.js';
import { wholeNames, namesWhole, oneWordNameAlone, nameIndex, otherPlayerIn } from './lib/mystery-photo-identity.mjs';
import { laplacianVariance, FACE_CONF_MIN, NOSE_OFFSET_MAX, ART, SCENE, yearOf } from './lib/mystery-photo-rules.mjs';

const DIR = 'scripts/_mystery-photo-candidates';
// SOURCE=flickr (3 Dec 2026): the records of mystery-photo-flickr.mjs (Flickr
// searched directly), with their own work folder, record and page. There the
// text the identity rules read is the title AND the description, as on Commons
// ("his whole name in the file's name or description"), and the date is
// Flickr's own "taken" date.
const SOURCE = process.env.SOURCE || 'openverse';
if (!['openverse', 'flickr'].includes(SOURCE)) { console.error(`SOURCE must be openverse or flickr, not ${SOURCE}`); process.exit(1); }
const IN = `${DIR}/${SOURCE}`;
const WORK = `${DIR}/work/${SOURCE}`;
const LOG = `${DIR}/requests.log`;
const OUT_JSON = `${DIR}/${SOURCE}-measured.json`;
const PAGE = `${DIR}/work/${SOURCE}-test.html`;
const plain = (h) => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const USER_AGENT = 'BallIQ-photo-candidates/1.0 (+https://balliq.app)';
const GAP_MS = 2000;
const TOP = { yaw: 18, pitch: 10, sharp: 1000, faceOrigPx: 600, recentFrom: 2022 };
const LICENCES = new Set(['by', 'by-sa', 'cc0', 'pdm']);
const CHECK = process.argv.includes('--check');

const DATA_REF = process.env.DATA_REF || null;
const data = (p) => JSON.parse(DATA_REF ? execFileSync('git', ['show', `${DATA_REF}:${p}`], { encoding: 'utf8', maxBuffer: 256 << 20 }) : readFileSync(p, 'utf8'));
const pool = data('src/data/mysteryPool.json');
const byId = new Map(pool.map((p) => [p.id, p]));
const index = nameIndex(pool);
const careers = data('src/data/mysteryCareers.json');
const words = (t) => normaliseName(String(t)).split(' ').filter(Boolean);
// The same words the Commons job allows beside a one-word name (oneWordNameAlone).
const SAFE_COMMON = new Set([...data('src/data/mysteryNations.json').n.flatMap(words),
  ...words('v vs versus and at in with for of the against fc cf sc ac afc club team national squad training match game friendly final semi quarter cup league world copa euro olympic olympics u17 u19 u20 u21 u23 women men portrait press conference warm up warmup camp celebrates celebration goal gol golo scores scored scoring penalty corner free kick header player football soccer futbol'),
  ...words('january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec')]);
const safeFor = (id) => new Set([...SAFE_COMMON, ...words(byId.get(id)?.nat || ''), ...((careers.p?.[id]) || []).flatMap(([c]) => words(careers.c?.[c] || ''))]);

// Flickr image names: <id>_<secret>[_<size>].jpg. The original ("_o") has its own
// secret, so no smaller copy can be made from it: such a record is skipped.
const flickr800 = (u) => {
  const m = /^(https:\/\/(?:live|farm\d+)\.staticflickr\.com\/(?:\d+\/)+)(\d+)_([0-9a-f]+)(?:_([a-z0-9]+))?\.(jpg|png)$/i.exec(u || '');
  if (!m || (m[4] || '').toLowerCase() === 'o') return null;
  return `${m[1]}${m[2]}_${m[3]}_c.jpg`;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0, sent = 0, refused = false;
async function get(u, label, binary) {
  if (refused) return null;
  const wait = last + GAP_MS - Date.now(); if (wait > 0) await sleep(wait);
  last = Date.now(); sent++;
  let res, status = 'no-answer', retry = '-';
  try { res = await fetch(u, { headers: { 'User-Agent': USER_AGENT } }); status = String(res.status); retry = res.headers.get('retry-after') || '-'; } catch { /* logged */ }
  appendFileSync(LOG, `${new Date().toISOString()} ${status} retry-after=${retry} gap=${GAP_MS} try=1 ${label} ${u}\n`);
  if (status === '429') { refused = true; console.log(`refused (429) at ${label}; retry after ${retry} s. Stopping requests; run again later.`); return null; }
  if (!res?.ok) return null;
  return binary ? Buffer.from(await res.arrayBuffer()) : res.text();
}

const files = existsSync(IN) ? readdirSync(IN).filter((f) => f.endsWith('.json')) : [];
if (!files.length) { console.log(`no search records in ${IN}: run mystery-photo-${SOURCE}.mjs first`); process.exit(1); }
const players = [];
for (const f of files) {
  const s = JSON.parse(readFileSync(`${IN}/${f}`, 'utf8'));
  const man = JSON.parse(readFileSync(`${DIR}/players/${s.id}.json`, 'utf8'));
  const player = byId.get(s.id);
  const names = wholeNames(player, man.category); const safe = safeFor(s.id);
  const removed = {}; const bump = (k) => { removed[k] = (removed[k] || 0) + 1; };
  const keep = [];
  for (const r of s.results) {
    const text = SOURCE === 'flickr' ? `${r.title || ''} ${plain(r.description)}`.trim() : `${r.title || ''}`;
    if (r.provider === 'wikimedia' || r.source === 'wikimedia') { bump('on Wikimedia Commons already (the Commons job covers it)'); continue; }
    if (!LICENCES.has(r.license) || (/^by/.test(r.license) && !r.creator)) { bump('licence, or no author'); continue; }
    if (!namesWhole(text, names)) { bump(SOURCE === 'flickr' ? 'his whole name not in its title or description' : 'his whole name not in its title'); continue; }
    if (!oneWordNameAlone(text, names, safe)) { bump('a one-word name with another name beside it'); continue; }
    const other = otherPlayerIn(text, player, names, index); if (other) { bump(`another player named ("${other}")`); continue; }
    if (ART.test(`${text} ${(r.tags || []).join(' ')}`)) { bump('art, by its title or tags'); continue; }
    if (SCENE.test(text)) { bump('a scene, by its title'); continue; }
    if (r.width && r.height && (Math.min(r.width, r.height) < 400 || r.width / r.height > 1.6)) { bump('under 400 px, or very wide'); continue; }
    const img = flickr800(r.url);
    if (!img) { bump(/staticflickr/.test(r.url || '') ? 'only the original is linked' : 'not a Flickr photo (left out of this test)'); continue; }
    keep.push({ ...r, img });
  }
  players.push({ id: s.id, name: s.name, now: man.era === 'playing now', era: man.era, found: s.results.length, removed, keep, years: careers.p?.[s.id] });
}
const total = players.reduce((a, p) => a + p.keep.length, 0);
console.log(`${players.length} players, ${players.reduce((a, p) => a + p.found, 0)} records, ${total} pass the text rules and are Flickr photos`);
for (const p of players) console.log(`  ${p.name}: ${p.found} found, ${p.keep.length} kept · ${Object.entries(p.removed).map(([k, v]) => `${v} ${k}`).join(' · ')}`);
if (CHECK) { console.log(`would fetch ${total} 800 px copies from Flickr, ${GAP_MS / 1000} s apart; nothing was sent`); process.exit(0); }

// 2. The 800 px copies, and a 500 px copy of each to measure.
for (const p of players) for (const r of p.keep) {
  const dir = `${WORK}/${p.id}`; mkdirSync(dir, { recursive: true });
  r.path800 = `${dir}/${r.id}-800.jpg`; r.path500 = `${dir}/${r.id}-500.jpg`;
  if (!existsSync(r.path800)) { const b = await get(r.img, `ov-img ${p.name}`, true); if (b) writeFileSync(r.path800, b); }
  if (existsSync(r.path800) && !existsSync(r.path500)) { try { writeFileSync(r.path500, await sharp(r.path800).rotate().resize({ width: 500 }).jpeg({ quality: 95 }).toBuffer()); } catch { /* unreadable */ } }
}
// 3. Faces.
const py = process.env.MP_PYTHON; if (!py) { console.error('set MP_PYTHON to the MediaPipe python'); process.exit(1); }
const paths = players.flatMap((p) => p.keep.map((r) => r.path500)).filter((x) => existsSync(x));
const rows = new Map();
for (let i = 0; i < paths.length; i += 40) {
  let out = ''; try { out = execFileSync(py, [fileURLToPath(new URL('./facebox/portrait_mp.py', import.meta.url)), ...paths.slice(i, i + 40)], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { console.error('face tool failed', e.message); }
  for (const l of out.split('\n').filter(Boolean)) { try { const r = JSON.parse(l); rows.set(r.file, r); } catch { /* skip */ } }
}
for (const p of players) for (const r of p.keep) {
  const f = rows.get(r.path500);
  const why = (k) => { p.removed[k] = (p.removed[k] || 0) + 1; r.out = k; };
  if (!f) { why('not fetched, or unreadable'); continue; }
  if (!f.ok) { why('no face'); continue; }
  const md = await sharp(r.path500).metadata(); const W = md.width, H = md.height;
  const fx = f.x * W, fy = f.y * H, fw = f.w * W, fh = f.h * H;
  const left = Math.max(0, Math.round(fx - fw * 0.05)), top = Math.max(0, Math.round(fy - fh * 0.05));
  const width = Math.min(W - left, Math.round(fw * 1.1)), height = Math.min(H - top, Math.round(fh * 1.1));
  let sharpness = 0; try { const { data: px } = await sharp(r.path500).extract({ left, top, width, height }).greyscale().resize(128, 128, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true }); sharpness = Math.round(laplacianVariance(px, 128)); } catch { /* 0 */ }
  let noseOffset = null;
  if (f.leftEye && f.rightEye && f.nose) {
    const lx = f.leftEye.x * W, rx = f.rightEye.x * W, ly = f.leftEye.y * H, ry = f.rightEye.y * H; const d = Math.hypot(rx - lx, ry - ly);
    noseOffset = d > 0 ? Math.abs(((f.nose.x * W - (lx + rx) / 2) * (rx - lx) / d + (f.nose.y * H - (ly + ry) / 2) * (ry - ly) / d) / d) : null;
  }
  const origW = r.width || (await sharp(r.path800).metadata()).width;
  r.m = { faces: f.faces, conf: +f.conf.toFixed(2), yaw: f.yaw != null ? Math.round(f.yaw) : null, pitch: f.pitch != null ? Math.round(f.pitch) : null, sharp: sharpness, facePx: Math.round(fw), faceOrigPx: Math.round(fw * origW / W), noseOffset: noseOffset != null ? +noseOffset.toFixed(3) : null };
  r.face = f;
  if (f.faces !== 1) { why('more than one face'); continue; }
  if (f.conf < FACE_CONF_MIN) { why('low face confidence'); continue; }
  if (noseOffset == null || noseOffset > NOSE_OFFSET_MAX) { why('not facing the camera'); continue; }
  const short = [];
  if (!(Math.abs(r.m.yaw) <= TOP.yaw)) short.push(`turned ${r.m.yaw}°`);
  if (!(Math.abs(r.m.pitch ?? 0) <= TOP.pitch)) short.push(`tilted ${r.m.pitch}°`);
  if (sharpness < TOP.sharp) short.push(`sharpness ${sharpness}`);
  if (r.m.faceOrigPx < TOP.faceOrigPx) short.push(`face ${r.m.faceOrigPx} px in the original`);
  r.short = short;
}
// 4. Dates for the frames whose face is at the top level.
for (const p of players) for (const r of p.keep) {
  if (!r.m || r.out || r.short.length) continue;
  const taken = /^((?:19|20)\d\d)-/.exec(r.date_taken || '');
  r.year = taken ? Number(taken[1]) : yearOf(r.title) || yearOf((r.tags || []).join(' '));
  r.dateFrom = taken ? 'Flickr (taken)' : r.year ? 'title or tags' : null;
  if (!r.year && /flickr\.com\/photos\//.test(r.foreign_landing_url || '')) {
    const html = await get(r.foreign_landing_url, `ov-page ${p.name}`, false);
    const m = html && (/"date_?taken"\s*:\s*"?(\d{4})/i.exec(html) || /Taken on[^<]{0,40}?((?:19|20)\d\d)/i.exec(html));
    if (m) { r.year = Number(m[1]); r.dateFrom = 'its Flickr page (taken)'; }
  }
  if (p.now && !(r.year >= TOP.recentFrom)) r.short.push(r.year ? `from ${r.year}` : 'no date found');
}
// 5. The record and the page.
const { headCrop, faceCrop } = photoCrop;
const cut = async (r) => {
  const md = await sharp(r.path800).metadata();
  const f = r.face;
  const k = headCrop && Number.isFinite(f.headTop) ? headCrop(f, { w: md.width, h: md.height }, f.yaw, { headTop: f.headTop }) : faceCrop(f, { w: md.width, h: md.height });
  const s = k.ok ? (k.s ?? k.side / md.width) : null; if (!s) return null;
  const x = k.x ?? k.left / md.width, y = k.y ?? k.top / md.height;
  const side = Math.round(s * md.width), left = Math.max(0, Math.round(x * md.width)), top = Math.max(0, Math.round(y * md.height));
  const buf = await sharp(r.path800).rotate().extract({ left, top, width: Math.min(side, md.width - left), height: Math.min(side, md.height - top) }).resize(320, 320).jpeg({ quality: 86 }).toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
};
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rowsOut = [];
let topPlayers = 0;
const sections = [];
for (const p of players) {
  const faced = p.keep.filter((r) => r.m && !r.out).sort((a, b) => a.short.length - b.short.length || b.m.sharp - a.m.sharp);
  const tops = faced.filter((r) => !r.short.length);
  if (tops.length) topPlayers++;
  rowsOut.push({ id: p.id, name: p.name, era: p.era, found: p.found, removed: p.removed, frames: faced.map((r) => ({ openverse: r.id, title: r.title, creator: r.creator, license: `${r.license} ${r.license_version || ''}`.trim(), page: r.foreign_landing_url, image: r.img, width: r.width, height: r.height, year: r.year ?? null, dateFrom: r.dateFrom ?? null, measures: r.m, top: !r.short.length, short: r.short })) });
  const cards = [];
  for (const r of faced.slice(0, 6)) {
    const src = await cut(r).catch(() => null); if (!src) continue;
    cards.push(`<div class="c${r.short.length ? '' : ' top'}"><a href="${esc(r.foreign_landing_url)}" target="_blank" rel="noopener"><img alt="${esc(p.name)}" src="${src}"></a><b>${r.short.length ? 'Below the top level' : 'Top level'}</b><span>${esc(r.title)}<br>${esc(r.creator)} · ${esc(r.license.toUpperCase())} ${esc(r.license_version || '')} · ${r.year || 'no date'}<br>turn ${r.m.yaw}° · tilt ${r.m.pitch}° · sharp ${r.m.sharp} · face ${r.m.faceOrigPx} px in the original${r.short.length ? `<br><i class="f">${esc(r.short.join(', '))}</i>` : ''}</span></div>`);
  }
  sections.push(`<h2>${esc(p.name)}${p.now ? '<span class="tag">now</span>' : ''} <small>${tops.length} at the top level · ${faced.length} clean faces · ${p.found} records found</small></h2>${cards.length ? `<div class="g">${cards.join('')}</div>` : '<p>No clean face among the Flickr photos found.</p>'}`);
}
writeFileSync(OUT_JSON, `${JSON.stringify({ generated: new Date().toISOString(), top: TOP, requests: sent, players: rowsOut }, null, 1)}\n`);
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${SOURCE === "flickr" ? "Flickr photo test" : "Openverse photo test"}</title>
<style>:root{--bg:#e7e4df;--ink:#121110;--panel:#fff;--mute:#5b5650;--line:#d3cec7;--brick:#c8371e;--ok:#1f7a3a}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#171513;--ink:#eeeae4;--panel:#221f1c;--mute:#a9a39b;--line:#3a3531;--ok:#5cc27a}}
:root[data-theme=dark]{--bg:#171513;--ink:#eeeae4;--panel:#221f1c;--mute:#a9a39b;--line:#3a3531;--ok:#5cc27a}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,sans-serif;padding:24px max(4vw,16px)}
h1{font-size:30px;line-height:1.1;margin:0 0 8px}h2{font-size:22px;margin:28px 0 8px}h2 small{font-size:13px;font-weight:400;color:var(--mute);display:block}p{max-width:75ch;color:var(--mute);margin:0 0 16px}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}.c{background:var(--panel);border:1px solid var(--line);padding:8px}.c.top{border:2px solid var(--ok)}.c img{width:100%;aspect-ratio:1;border-radius:50%;display:block}
.c b{display:block;font-size:13px;margin-top:6px}.c.top b{color:var(--ok)}.c span{font-size:12px;color:var(--mute);overflow-wrap:anywhere}.f{color:var(--brick)}a{color:inherit}
.tag{display:inline-block;font-size:10px;padding:0 5px;border:1px solid var(--brick);color:var(--brick);border-radius:8px;margin-left:6px;vertical-align:middle;font-weight:400}</style></head><body>
<h1>${SOURCE === "flickr" ? "Flickr photo test" : "Openverse photo test"}</h1>
<p>${players.length} players without a top-level photo on Wikimedia Commons, searched on Openverse (openly licensed photos, mostly from Flickr). <b>${topPlayers} of ${players.length}</b> have a Flickr photo at the level of the Dembélé, Leão and Ferran Torres frames: one clean frontal face, turned at most ${TOP.yaw}° and tilted at most ${TOP.pitch}°, sharpness at least ${TOP.sharp} (measured on a 500 px copy, as on Commons), the face at least ${TOP.faceOrigPx} px wide in the original, and for a player playing now a photo from ${TOP.recentFrom} or later. Green border: at the top level. Each circle is cut as the app will cut it, from an 800 px copy. Identity comes from the photo's title only: check every one is him. Nothing here is approved. Tap a face for its page on Flickr.</p>
${sections.join('\n')}</body></html>`;
writeFileSync(PAGE, html);
console.log(`${topPlayers} of ${players.length} players have a Flickr photo at the top level · ${sent} requests · ${PAGE}`);
