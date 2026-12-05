// mystery-photo-rules.mjs — the rules, limits and Commons reading of the
// Mystery Player photo passes, shared so that pass 3 is judged by exactly what
// pass 2 was (moved out of scripts/mystery-photo-pass2.mjs on 1 Dec 2026, word
// for word; pass 2 is now a thin caller and its saved states still give
// scripts/_mystery-photo-picks.json byte for byte).
//
// Nothing here reads or writes a file by itself: photoPass() takes the state,
// the save function and the few things that differ between the passes.
import { writeFileSync, mkdirSync, rmSync } from 'fs';
import { execFileSync } from 'child_process';
import sharp from 'sharp';
import { faceCrop, HERO_PX, DENSITY } from '../../src/lib/photoCrop.js';
import { normaliseName } from '../../src/lib/mysteryPlayer.js';
import { careerOf } from '../../src/lib/mysteryCareer.js';

export const API = 'https://commons.wikimedia.org/w/api.php';
export const sleep = (ms) => new Promise((s) => setTimeout(s, ms));
export const strip = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
export const title = (f) => String(f).replace(/_/g, ' ');

// ── The lines (set from the study, see the Job A follow-up report) ──────────
export const FACE_CONF_MIN = 0.65;
// Lines set from the study of 8 bad and 10 good picks (photo-work-2/study.png):
// side-on picks measured |yaw| 44-52 and nose offset 0.17-0.40; good ones |yaw| 0-21
// (Zidane 41, three-quarter turned away) and nose 0.005-0.13 (Zidane 0.17).
export const YAW_MAX = 35; // degrees, Vision face-rectangles revision 3
// 0.20, not 0.15: "Xabi Alonso FCB.jpg", the owner's own example of a clear picture
// facing the camera, measures yaw -23 and nose 0.153. The yaw line does the
// main work; the nose line catches what Vision's yaw under-reads.
export const NOSE_OFFSET_MAX = 0.2; // nose tip from the eyes' midpoint, along the eye line, in eye distances
// Soft picks measured 54-78 (Cantona at the Cosmos, an unattributed PNG render of
// Rashford, Rakitić), the good ones 404-1776: the line sits in the gap.
export const SHARP_MIN = 150; // Laplacian variance of the grey face box at 128 px
export const FREE = /^(CC0|CC BY|Public domain|PD|No restrictions|Attribution)/i;
export const NOTFREE = /\bNC\b|\bND\b|non-commercial|noderiv|fair use|non-free|GFDL/i;
// Not a photograph of him, in the languages Commons files football in.
export const ART = new RegExp([
  'mural', 'murale', 'graffit', 'mosaic', 'mosaik', 'mosaico', 'statue', 'statua', 'estatua', 'est[aá]tua', 'standbeeld', 'denkmal', '\\bmonument\\b',
  'sculpt', 'skulptur', 'escultura', 'scultura', '\\bbust\\b(?! length)', 'büste',
  '\\bpaint(ed|ing|ings)?\\b', 'gemälde', 'pintura', 'pittura', 'peinture', 'schilderij', 'drawing', 'drawn', '\\bzeichnung', 'dibujo', 'disegno', 'dessin', 'desenho',
  'illustration', 'ilustraci', 'illustrazione', 'caricatur', 'karikatur', 'cartoon', 'comic', 'fumetto', 'sketch', 'artwork', 'fan ?art', 'street.?art', 'wall ?art', '\\bart\\b', '\\bpanel\\b', 'vector', '\\bsvg\\b',
  'wax', 'wachs', 'cera\\b', 'tussaud', 'cardboard', 'cutout', 'pappaufsteller',
  'poster', 'plakat', 'banner', 'tifo', '\\bstamps?\\b', 'briefmarke', '\\bsellos?\\b', 'francobollo', 'sticker', 'aufkleber', 'figurita', 'figurin', 'trading card', 'panini', 'sammelbild', 'card scan',
  'video ?game', 'fifa \\d\\d', '\\bpes\\b', '\\brender', '3d model', 'avatar', 'lookalike', 'look-alike', 'doppelg', 'sosia', 'cosplay', 'costume', 'impersonat',
  'shirt only', 'plaque', '\\bgraves?\\b', '\\btomb', 'funeral',
].join('|'), 'i');
// A scene, a fan, a trophy, not him: the first pass proposed "Photo d'un supporteur de Paul Pogba" (a fan; pass one knew only the English "supporters") and "Золотий м'яч 2004 Андрія Шевченка" (his Ballon d'Or).
export const SCENE = /periodist|journalist|reporter|televisions|crowd|supporte?u?rs?\b|hincha|tifos|aficionad|torcedor|\bfans?\b|ultras|concert|\bshow do\b|samba|wedding|protest|rally|ballon d.or|golden ball|balón de oro|pallone d.oro|bola de ouro|золот|trophy|troph[ée]e|trofeo|pokal|award|statuette/i;
// ⚠️ STRUCK BY HAND after reading a sheet, for what needs no recognition of a
// person (a figure, not a person). Each is listed in the pass-two report.
export const HAND_STRIKE = {
  // A painted figure on a balcony in La Boca, Buenos Aires; nothing in its
  // name, description or categories says so.
  "Carlitos Tevez at La Boca, Buenos Aires ARG.jpg": "a painted figure, not a photograph of a person (read on the before/after sheet)",
  // A hand-tinted magazine print, El Gráfico 1956: printed colour, not a photograph.
  "Sívori (Selección Argentina) - El Gráfico 1905.jpg": "a hand-tinted magazine print, not a photograph (read on the before/after sheet)",
};
export const NAME_STOP = new Set(['de', 'da', 'do', 'dos', 'van', 'von', 'der', 'den', 'del', 'la', 'le', 'di', 'jr', 'junior', 'el', 'al']);
export function namesPlayer(text, player) {
  const t = ` ${normaliseName(text)} `;
  const full = normaliseName(player.name);
  if (t.includes(` ${full} `)) return true;
  const parts = full.split(' ').filter((w) => w.length >= 3 && !NAME_STOP.has(w));
  const last = parts[parts.length - 1];
  return !!last && t.includes(` ${last} `);
}
// Words that join two people in a file name.
export const JOINING = /\s(and|&|with|y|e|und|et|con|mit|vs\.?)\s/i;
// In a club or national shirt, read from a file's categories.
export const SHIRT = /national (football|soccer) team|\bF\.?C\.?\b|football club|players of|in (the )?\d{4}.*(cup|league)|matches|squad/i;
export const yearOf = (d) => { const m = String(d || '').match(/\b(18|19|20)\d\d\b/); return m ? Number(m[0]) : null; };

// ── Measures of one picture ─────────────────────────────────────────────────
/** Variance of the 4-neighbour Laplacian of a grey square, 0-255 scale. */
export function laplacianVariance(px, n) {
  let sum = 0, sum2 = 0, k = 0;
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    const i = y * n + x;
    const l = px[i - n] + px[i + n] + px[i - 1] + px[i + 1] - 4 * px[i];
    sum += l; sum2 += l * l; k++;
  }
  const m = sum / k;
  return sum2 / k - m * m;
}

/**
 * One pass over Commons: pass 2's reading, measuring, judging and ranking,
 * bound to a state { meta, m }.
 *   userAgent       what every request says it is; no default, on purpose
 *   cands           how many candidates rankCandidates() keeps (pass 2: 15)
 *   descMax         how much of a file's description is kept (pass 2: 500)
 *   followContinue  read every part of a long metadata answer (pass 2: no)
 *   cropFor         the crop rule, (face, picture) => crop (pass 2: faceCrop)
 *   fallbackMeta    metadata to use when the state has none (pass 2: pass 1's)
 *   pause           awaited before every request (pass 2: nothing)
 *   onTry           told of every try: { label, status, retryAfter, error } (pass 2: nothing)
 *   onUsable        told of an answer that could be used (pass 2: nothing)
 *   onGaveUp        told of a request given up on after four tries (pass 2: nothing)
 *   exits           the exit codes for a 403 and for a fourth 429 (pass 2: 2 and 2)
 *   othersNamedRule judge()'s rule for someone else in a file name (pass 2: its own)
 *   on429           told of every 429 answer; returns the least wait in ms it asks for (pass 2: nothing)
 *   thumbWidth      the iiurlwidth the metadata asks for (pass 2 and 3: 600). The
 *                   cloud candidate list passes a standard Wikimedia size.
 *   get             a request function to use instead of the one below, same
 *                   signature (url, label, binary) -> parsed JSON | Buffer | null
 *                   (pass 2 and 3: none). The cloud candidate list passes one
 *                   that slows down on 429 instead of stopping.
 */
export function photoPass({ userAgent: UA, S, save, work: WORK, portrait: PORTRAIT, pool, careers, fallbackMeta = {}, cands = 15, descMax = 500, followContinue = false, cropFor = faceCrop, pause = async () => {}, on429 = async () => 0, onTry = () => {}, onGaveUp = () => {}, onUsable = () => {}, exits = { blocked: 2, limited: 2 }, othersNamedRule = null, thumbWidth = 600, get: getInstead = null }) {
  if (!UA) throw new Error('photoPass: pass a userAgent');
  // A second person named in the file name: a joining word ("and", "y", "mit" …)
  // or the surname of another player in the pool ("Kuyt Alonso Liverpool.jpg").
  const SURNAMES = new Set(pool.map((x) => normaliseName(x.name).split(" ").pop()).filter((w) => w && w.length >= 4));
  const othersNamed = (f, p) => {
    if (JOINING.test(` ${title(f).replace(/\.[a-z]+$/i, "")} `)) return true;
    if (!p) return false;
    const mine = new Set(normaliseName(p.name).split(" "));
    return normaliseName(title(f).replace(/\.[a-z]+$/i, "")).split(" ").some((w) => !mine.has(w) && SURNAMES.has(w));
  };

  // Pass 3 reads a file name with its own rule (mystery-photo-people.mjs).
  const nameRule = othersNamedRule || othersNamed;

  const get = getInstead || ownGet;
  async function ownGet(url, label, binary = false) {
    for (let a = 1; a <= 4; a++) {
      try {
        await pause();
        const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: binary ? '*/*' : 'application/json' }, signal: AbortSignal.timeout(60000) });
        onTry({ label, status: r.status, retryAfter: r.headers?.get('retry-after') ?? null });
        if (r.status === 403) { console.error(`\nBLOCKED (403) at ${label}: stopping`); save(); process.exit(exits.blocked); }
        if (r.status === 429) { const told = await on429(r, label); if (a === 4) { console.error(`\nRATE-LIMITED at ${label}: stopping`); save(); process.exit(exits.limited); } await sleep(Math.max(15000 * a, told || 0)); continue; }
        if (!r.ok) throw new Error('HTTP ' + r.status);
        if (binary) { const b = Buffer.from(await r.arrayBuffer()); onUsable(label); return b; }
        const t = await r.text();
        if (!t.trimEnd().endsWith('}')) throw new Error('truncated');
        const v = JSON.parse(t);
        onUsable(label);
        return v;
      } catch (e) { onTry({ label, error: e.message }); if (a === 4) { console.error(`  ! ${label}: ${e.message}`); onGaveUp(label); return null; } await sleep(4000 * a); }
    }
    return null;
  }

  // The rest of a cut-off metadata answer, merged into `j`. False when a part
  // could not be read: then no file of the batch is recorded, so none is
  // judged on half its categories, and a later run asks again.
  async function readRest(j, batch, i) {
    let next = j.continue;
    while (next) {
      await sleep(900);
      const more = await get(`${API}?action=query&format=json&redirects=1&prop=imageinfo|categories&clshow=!hidden&cllimit=max&iiprop=url|size|extmetadata|mime&iiurlwidth=${thumbWidth}&titles=`
        + encodeURIComponent(batch.map((f) => 'File:' + f).join('|')) + Object.entries(next).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join(''), `meta ${i} (more)`);
      if (!more) return false;
      for (const [k, pg] of Object.entries(more.query?.pages || {})) {
        const to = j.query.pages[k] ||= pg;
        if (to === pg) continue;
        if (pg.categories) to.categories = [...(to.categories || []), ...pg.categories];
        if (pg.imageinfo && !to.imageinfo) to.imageinfo = pg.imageinfo;
      }
      next = more.continue;
    }
    return true;
  }

  // Metadata AND Commons categories for up to 40 files.
  async function metaFor(files) {
    const need = [...new Set(files.map(title))].filter((f) => !(f in S.meta));
    // Up to 40 titles, and an address of at most MAX_TITLES_CHARS: forty long
    // Cyrillic titles (4 Dec 2026, Dynamo Kyiv files) made a 17,000-character
    // address, which Commons answered with 503, not 414, so the polite back-off
    // waited on it for hours.
    const MAX_TITLES_CHARS = 6000;
    const batches = [];
    for (let k = 0; k < need.length;) {
      const b = [need[k]]; let len = encodeURIComponent('File:' + need[k]).length; k++;
      while (k < need.length && b.length < 40 && len + 3 + encodeURIComponent('File:' + need[k]).length <= MAX_TITLES_CHARS) { len += 3 + encodeURIComponent('File:' + need[k]).length; b.push(need[k]); k++; }
      batches.push([k - b.length, b]);
    }
    for (const [i, batch] of batches) {
      const j = await get(`${API}?action=query&format=json&redirects=1&prop=imageinfo|categories&clshow=!hidden&cllimit=max&iiprop=url|size|extmetadata|mime&iiurlwidth=${thumbWidth}&titles=`
        + encodeURIComponent(batch.map((f) => 'File:' + f).join('|')), `meta ${i}`);
      if (!j) continue;
      // Commons cuts a long answer (categories above all) and says where to go
      // on. Pass 2 read the first part only; pass 3 reads the rest.
      if (followContinue && !(await readRest(j, batch, i))) continue;
      const norm = new Map((j.query?.normalized || []).map((x) => [x.from, x.to]));
      const redir = new Map((j.query?.redirects || []).map((x) => [x.from, x.to]));
      const pages = new Map(Object.values(j.query?.pages || {}).map((p) => [p.title, p]));
      for (const f of batch) {
        let t = 'File:' + f; t = norm.get(t) || t; t = redir.get(t) || t;
        const pg = pages.get(t); const ii = pg?.imageinfo?.[0];
        if (!ii) { S.meta[f] = null; continue; }
        const em = ii.extmetadata || {};
        const v = {
          file: t.replace(/^File:/, ''), w: ii.width, h: ii.height, mime: ii.mime, url: ii.url, thumb600: ii.thumburl, page: ii.descriptionurl,
          licence: strip(em.LicenseShortName?.value), author: strip(em.Artist?.value).slice(0, 160),
          desc: strip(em.ImageDescription?.value).slice(0, descMax), object: strip(em.ObjectName?.value).slice(0, 200),
          date: strip(em.DateTimeOriginal?.value).slice(0, 40),
          cats: (pg.categories || []).map((c) => c.title.replace(/^Category:/, '')),
        };
        S.meta[f] = v; S.meta[v.file] = v;
      }
      save();
      await sleep(900);
    }
  }

  async function measureBatch(files) {
    const TMP = `${WORK}/tmp`;
    rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true });
    const paths = new Map();
    for (const f of files) {
      const m = S.meta[f];
      const buf = m?.thumb600 ? await get(m.thumb600, `img ${f}`, true) : null;
      if (buf && ((buf[0] === 0xFF && buf[1] === 0xD8) || (buf[0] === 0x89 && buf[1] === 0x50))) {
        const p = `${TMP}/${paths.size}.img`;
        // A damaged file (a broken JPEG stream) is skipped, not fatal.
        try { writeFileSync(p, await sharp(buf).rotate().jpeg({ quality: 95 }).toBuffer()); paths.set(p, f); } catch { S.m[f] = { faces: 0, err: 'unreadable picture' }; }
      }
      await sleep(400);
    }
    let out = '';
    try { out = execFileSync(PORTRAIT, [...paths.keys()], { encoding: 'utf8', maxBuffer: 64 << 20 }); } catch (e) { console.error('detector failed', e.message); }
    for (const line of out.split('\n').filter(Boolean)) {
      let r; try { r = JSON.parse(line); } catch { continue; }
      const f = paths.get(r.file); if (!f) continue;
      if (!r.ok) { if (r.err !== 'unreadable') S.m[f] = { faces: 0 }; continue; }
      const md = await sharp(r.file).metadata();
      const W = md.width, H = md.height;
      const v = { faces: r.faces, x: r.x, y: r.y, w: r.w, h: r.h, conf: r.conf, roll: r.roll, yaw: r.yaw, pitch: r.pitch, quality: r.quality };
      // Frontal: both eyes, and the nose tip between them.
      if (r.leftEye && r.rightEye && r.nose) {
        const lx = r.leftEye.x * W, rx = r.rightEye.x * W, ly = r.leftEye.y * H, ry = r.rightEye.y * H;
        const d = Math.hypot(rx - lx, ry - ly);
        const mx = (lx + rx) / 2, my = (ly + ry) / 2;
        // Offset of the nose from the eyes' midpoint ALONG the eye line, in eye distances.
        const ux = (rx - lx) / d, uy = (ry - ly) / d;
        v.eyes = 2;
        v.noseOffset = d > 0 ? +Math.abs(((r.nose.x * W - mx) * ux + (r.nose.y * H - my) * uy) / d).toFixed(3) : null;
        v.eyeDistShare = +(d / (r.w * W)).toFixed(3); // eye distance as a share of face width
      } else v.eyes = (r.leftEye ? 1 : 0) + (r.rightEye ? 1 : 0);
      // Sharpness: the face box (grown 10%), grey, 128 px square.
      try {
        const fx = r.x * W, fy = r.y * H, fw = r.w * W, fh = r.h * H;
        const left = Math.max(0, Math.round(fx - fw * 0.05)), top = Math.max(0, Math.round(fy - fh * 0.05));
        const width = Math.min(W - left, Math.round(fw * 1.1)), height = Math.min(H - top, Math.round(fh * 1.1));
        const { data } = await sharp(r.file).extract({ left, top, width, height }).greyscale().resize(128, 128, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
        v.sharp = Math.round(laplacianVariance(data, 128));
        v.facePx = Math.round(fw); // face width in the 600-px picture
        // Brightness is read in faceCrop in every pass, so saved measures compare.
        const crop = faceCrop(r, { w: W, h: H });
        const reg = crop.ok ? { left: crop.left, top: crop.top, width: crop.side, height: crop.side } : { left, top, width, height };
        reg.width = Math.min(reg.width, W - reg.left); reg.height = Math.min(reg.height, H - reg.top);
        v.lum = Math.round((await sharp(r.file).extract(reg).greyscale().stats()).channels[0].mean);
      } catch { /* leave out */ }
      S.m[f] = v;
    }
    rmSync(TMP, { recursive: true, force: true });
    save();
  }

  // ── The verdict on one file for one player ──────────────────────────────────
  function judge(file, player, how, opts = {}) {
    const m = S.meta[file] || fallbackMeta[file];
    const v = { file, how, ok: false, strike: null };
    if (!m) { v.strike = 'no Commons record'; return v; }
    Object.assign(v, { page: m.page, url: m.url, w: m.w, h: m.h, licence: m.licence, author: m.author, date: m.date || null });
    // The author is read too: a scan of a Panini card names Panini as its author
    // ("Giuseppe Meazza durant les années 1930.jpg", Campioni dello Sport 1967-68).
    const words = `${m.file} ${m.object || ''} ${m.desc || ''} ${m.author || ''} ${(m.cats || []).join(' | ')}`;
    if (HAND_STRIKE[m.file]) { v.strike = HAND_STRIKE[m.file]; return v; }
    v.names = namesPlayer(`${m.file} ${m.object || ''} ${m.desc || ''}`, player);
    const y = yearOf(m.date);
    v.dateFits = y == null ? null : y >= player.born + 15 && y <= 2026;
    if (!/jpe?g|png|tiff?/i.test(m.mime || m.file) || !FREE.test(m.licence) || NOTFREE.test(m.licence) || !m.author || /^unknown|unknown author/i.test(m.author)) { v.strike = 'licence, author or format'; return v; }
    if (!v.names) { v.strike = 'the file does not name the player'; return v; }
    if (v.dateFits === false) { v.strike = `date ${y} before he was 15`; return v; }
    const art = words.match(ART); const scene = words.match(SCENE);
    if (art) { v.strike = `not a photograph of him ("${art[0]}" in its name, description or categories)`; return v; }
    // On a candidate a scene word strikes it; on his own Wikidata image it is a flag for the reader.
    if (scene && how === 'category') { v.strike = `a scene, not a portrait ("${scene[0]}")`; return v; }
    // In a match folder (matchlook) a match title names others by design; his face decides there.
    if (how === 'category' && !opts.matchFolder && nameRule(m.file, player)) { v.strike = 'the file name names someone else too'; return v; }
    const f = S.m[m.file];
    if (!f) { v.strike = 'not measured'; return v; }
    if (f.faces !== 1) { v.strike = f.faces ? 'more than one face' : 'no face'; return v; }
    v.face = { x: f.x, y: f.y, w: f.w, h: f.h, conf: f.conf };
    v.measures = { yaw: f.yaw != null ? Math.round(f.yaw) : null, roll: f.roll != null ? Math.round(f.roll) : null, eyes: f.eyes, noseOffset: f.noseOffset ?? null, sharp: f.sharp ?? null, quality: f.quality != null ? +f.quality.toFixed(2) : null, lum: f.lum ?? null };
    if (f.conf < FACE_CONF_MIN) { v.strike = 'low face confidence'; return v; }
    v.frontal = f.eyes === 2 && f.noseOffset != null && f.noseOffset <= NOSE_OFFSET_MAX && (f.yaw == null || Math.abs(f.yaw) <= YAW_MAX);
    // A candidate must face the camera; his own Wikidata image is flagged "profile".
    if (!v.frontal && how === 'category') { v.strike = 'profile: not facing the camera'; return v; }
    if (!(f.sharp >= SHARP_MIN)) { v.strike = 'soft or blurred face'; return v; }
    const crop = cropFor(f, { w: m.w, h: m.h });
    if (!crop.ok) { v.strike = `crop: ${crop.reason}`; return v; }
    v.crop = crop;
    v.measures.faceShare = +(f.w * m.w / crop.side).toFixed(3); // face width as a share of the crop
    if (!crop.serves.list) { v.strike = 'cannot reach 3x at the list size'; return v; }
    v.flags = {
      profile: !v.frontal,
      dark: f.lum != null && f.lum < 70,
      smallFace: !crop.serves.hero,
      wide: m.w / m.h > 1.3,
      offCentre: crop.offCentre > 0.1,
      othersNamed: nameRule(m.file, player),
      scene: !!scene,
    };
    // Preference among pictures that pass every rule: facing the camera, lit,
    // in a club or national shirt (read from its categories), the face large;
    // for a retired player an in-career picture; newer only breaks ties.
    const last = Math.max(...careerOf(player, careers, 2026).map((s) => s.to ?? 2026), 0);
    const inCareer = y && y <= last + 1;
    const shirt = SHIRT.test((m.cats || []).join(' | '));
    v.score = Math.round(40 * Math.min(1, crop.side / (HERO_PX * DENSITY * 2))
      + 20 * (1 - Math.min(1, Math.abs(f.yaw || 0) / YAW_MAX)) + 10 * (1 - Math.min(1, (f.noseOffset || 0) / NOSE_OFFSET_MAX))
      + (f.lum == null ? 0 : f.lum < 70 ? -15 : f.lum <= 200 ? 10 : 0)
      + Math.min(15, (f.sharp - SHARP_MIN) / 20)
      + (shirt ? 10 : 0) + (inCareer ? 8 : 0)
      + (y ? Math.min(3, Math.max(0, (y - 2005) / 7)) : 0));
    v.ok = true;
    return v;
  }

  /**
   * The cheap ranking, before any picture is fetched. Free licence with a real
   * author; no art or scene word in the description or categories; dated after
   * he was 15; at least 400 px; not a panorama. Then, best first:
   *   · a PORTRAIT-LIKE NAME: once his name, dates, numbers and "cropped" are
   *     taken out, little is left ("Xabi Alonso FCB.jpg" leaves "FCB"); a long
   *     remainder is usually a match report or names a second person
   *     ("Xabi Alonso Arturo Vidal Training …")
   *   · portrait or squarish shape
   *   · at most two from one shoot (names equal once the digits are gone), so
   *     fifteen looks are fifteen different pictures
   *   · size only as the last tie-break, capped: a 609 x 853 head shot is
   *     enough, and the first ranking by size alone sent fifteen training-ground
   *     frames of Xabi Alonso ahead of the one the owner found.
   */
  function rankCandidates(metas, p) {
    const nameWords = new Set(normaliseName(p.name).split(' '));
    const remainder = (m) => normaliseName(m.file.replace(/\.[a-z]+$/i, ''))
      .split(' ').filter((w) => w && !nameWords.has(w) && !/^\d+$/.test(w) && !/^(cropped|jpg|img|dsc|photo|foto)$/.test(w)).length;
    const series = (m) => m.file.replace(/\.[a-z]+$/i, '').replace(/[\d\s\-_()]+/g, ' ').trim().toLowerCase();
    const ok = metas.filter((m) => m && /jpe?g|png|tiff?/i.test(m.mime || '') && FREE.test(m.licence) && !NOTFREE.test(m.licence) && m.author && !/unknown/i.test(m.author))
      .filter((m) => !ART.test(`${m.file} ${m.desc} ${m.object} ${m.author} ${(m.cats || []).join(' ')}`) && !SCENE.test(`${m.file} ${m.desc} ${m.object}`) && !othersNamed(m.file, p))
      .filter((m) => { const y = yearOf(m.date); return !y || y >= p.born + 15; })
      .filter((m) => m.w >= 400 && m.h >= 400 && m.w / m.h <= 1.6)
      .sort((a, b) => remainder(a) - remainder(b)
        || ((b.h >= b.w * 0.9) - (a.h >= a.w * 0.9))
        || Math.min(b.w * b.h, 1.5e6) - Math.min(a.w * a.h, 1.5e6));
    const perSeries = new Map(); const out = [];
    for (const m of ok) {
      const k = series(m); const n = perSeries.get(k) || 0;
      if (n >= 2) continue;
      perSeries.set(k, n + 1); out.push(m.file);
      if (out.length >= cands) break;
    }
    return out;
  }

  return { get, metaFor, measureBatch, judge, rankCandidates, othersNamed };
}
