// Round 6: Commons photo CANDIDATES for the long tail of the Mystery Player pool.
// Reads records only (Wikidata P18 + the player's own Commons category, files directly in it).
// Downloads no image and does no face work. Resumable: finished files of 500 are skipped,
// and a half-done file of 500 resumes from its .partial file.
//
//   node review/mystery-photos-round6/harvest.mjs            # run until the list is done
//   MAX_CHUNKS=2 node review/mystery-photos-round6/harvest.mjs
//   COMMIT=1 ...   commits each finished file of 500 on the current branch
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = process.env.OUT_DIR || path.join(ROOT, 'review/mystery-photos-round6');
const UA = 'player-photo-research/1.0';
const CHUNK = 500;
const MAC_ROUND = 1500;          // the Mac's round: the ids in skip-mac-round5.txt
const MIN_SHORT = 600;
const CAT_FILE_CAP = 1000;
const UNNAMED_CAP = 8;
const REDO = new Set((process.env.REDO || '').split(',').filter(Boolean));   // e.g. REDO=001,002 redoes finished files
const MIN_GAP_MS = Number(process.env.MIN_GAP_MS || 2000);
const MAX_CHUNKS = Number(process.env.MAX_CHUNKS || 1e9);
const COMMIT = process.env.COMMIT === '1';
const LIMIT = Number(process.env.LIMIT || 0);   // test runs: only the first LIMIT players

const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

// ---------- the ordered list ----------
function buildOrder() {
  const pool = readJson('src/data/mysteryPool.json');           // already in fame order
  const lean = readJson('src/data/mysteryPhotoLean.json');
  const reserved = new Set(fs.readFileSync(path.join(ROOT, 'src/data/mysterySchedule.json'), 'utf8').match(/Q\d+/g) || []);
  const spells = readJson('src/data/mysteryCareers.json').p;
  const rank = new Map(pool.map((p, i) => [p.id, i + 1]));
  for (const p of pool) BORN.set(p.id, p.born);
  const noPhoto = pool.filter((p) => !lean[p.id]);
  const mac = new Set(fs.readFileSync(path.join(ROOT, 'review/mystery-photos-round6/skip-mac-round5.txt'), 'utf8').match(/Q\d+/g));
  if (mac.size !== MAC_ROUND) throw new Error(`skip-mac-round5.txt holds ${mac.size} ids, expected ${MAC_ROUND}`);
  const todo = noPhoto.filter((p) => !mac.has(p.id) && !reserved.has(p.id));
  const groupOf = (p) => {
    const sp = spells[p.id] || [];
    const open = sp.some((s) => s[2] === null && s[1] !== null);
    const lastEnd = Math.max(0, ...sp.map((s) => s[2] ?? 0));
    if (p.born >= 1985 && open) return 'a';
    if (lastEnd >= 2015) return 'b';
    return 'c';
  };
  const rows = todo.map((p) => ({ id: p.id, name: p.name, born: p.born, dob: p.dob, group: groupOf(p), fameRank: rank.get(p.id) }));
  const order = { a: 0, b: 1, c: 2 };
  rows.sort((x, y) => order[x.group] - order[y.group] || x.fameRank - y.fameRank);
  return rows;
}

// ---------- polite HTTP ----------
let last = 0;
let requests = 0;
let lagSeconds = 0;
const WD = new Map();
const BORN = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class Stop403 extends Error {}
async function api(host, params) {
  const qs = new URLSearchParams({ format: 'json', formatversion: '2', maxlag: '5', ...params });
  const url = `https://${host}/w/api.php`;
  // POST keeps long title lists out of the URL (read-only queries accept POST)
  let backoff = 10;
  let lagWaits = 0;
  for (let attempt = 0; attempt < 40; attempt++) {
    const wait = last + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    requests++;
    let r;
    try {
      r = await fetch(url, {
        method: 'POST', body: qs, signal: AbortSignal.timeout(60000),
        headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip', 'Content-Type': 'application/x-www-form-urlencoded' },
      });
    } catch (e) {
      log(`network error (${e.message}); waiting ${backoff}s`);
      await sleep(backoff * 1000); backoff = Math.min(backoff * 2, 600); continue;
    }
    const ra = Number(r.headers.get('retry-after')) || 0;
    if (r.status === 403) throw new Stop403(`403 from ${host}`);
    if (r.status === 429 || r.status >= 500) {
      const s = Math.max(ra, backoff);
      const body = r.status >= 500 ? ' ' + (await r.text()).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) : '';
      log(`${r.status} from ${host}; waiting ${s}s${body}`);
      await sleep(s * 1000); backoff = Math.min(backoff * 2, 300); continue;
    }
    const j = await r.json();
    if (j.error?.code === 'maxlag') {
      // server lag comes and goes: wait it out without using up an attempt (up to about 6 hours in all)
      lagWaits++;
      if (lagWaits > 2200) throw new Error(`${host} lagged for hours`);
      const s = Math.max(ra, 10);
      if (lagWaits === 1 || lagWaits % 10 === 0) log(`maxlag on ${host} (${j.error.lag?.toFixed?.(1)}s); waiting ${s}s (wait ${lagWaits})`);
      lagSeconds += s;
      await sleep(s * 1000); attempt--; continue;
    }
    if (j.error) throw new Error(`${host} API error: ${j.error.code} ${j.error.info}`);
    return j;
  }
  throw new Error(`gave up on ${host} after repeated 429/5xx`);
}

// ---------- text helpers ----------
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
function strip(v) {
  if (v == null) return '';
  if (typeof v === 'object') v = Object.entries(v).filter(([k]) => k !== '_type').map(([, x]) => x).join(' | ');
  return String(v).replace(/<[^>]*>/g, ' ').replace(/&(#?\w+);/g, (m, k) => ENT[k] ?? (k[0] === '#' ? String.fromCodePoint(parseInt(k.slice(1).replace(/^x/, '0x'))) : m))
    .replace(/\s+/g, ' ').trim();
}
const FOLD = { ø: 'o', Ø: 'o', æ: 'ae', Æ: 'ae', œ: 'oe', Œ: 'oe', ß: 'ss', ł: 'l', Ł: 'l', đ: 'd', Đ: 'd', ð: 'd', þ: 'th', ı: 'i', İ: 'i' };
function norm(s) {
  return ' ' + String(s).replace(/[øØæÆœŒßłŁđĐðþıİ]/g, (c) => FOLD[c]).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
}
const tokens = (s) => norm(s).trim().split(' ').filter(Boolean);

// whole-name forms: the pool name and Wikidata labels/aliases of 2+ words (both word orders for two-word names);
// a one-word form only when the pool name itself is one word (a mononym like "Garrincha").
function nameForms(poolName, wdNames) {
  const forms = new Set();
  const add = (n, allowSingle) => {
    const t = tokens(n.replace(/\s*\(.*?\)\s*/g, ' '));
    if (!t.length) return;
    if (t.length === 1 && !allowSingle) return;
    if (t.length === 1 && t[0].length < 4) return;
    forms.add(' ' + t.join(' ') + ' ');
    if (t.length === 2) forms.add(' ' + t[1] + ' ' + t[0] + ' ');
  };
  const single = tokens(poolName).length === 1;
  add(poolName, single);
  for (const n of wdNames) add(n, false);
  return [...forms];
}
const familyName = (poolName) => tokens(poolName).at(-1);

// a title that opens with 2-4 capitalised words ("Serdar Dursun (2021-22 Süper Lig)") is read as naming that person
function leadingName(title) {
  const words = title.replace(/\(.*?\)/g, ' ').replace(/[_]+/g, ' ').split(/[\s,]+/).filter(Boolean);
  const run = [];
  for (const w of words) {
    if (/^\p{Lu}[\p{L}'’.-]*$/u.test(w) && !/^\p{Lu}+$/u.test(w.replace(/[.'’-]/g, ''))) run.push(w); else break;
  }
  return run.length >= 2 && run.length <= 4 ? run.join(' ') : null;
}

// several people in the frame, read from the words: "from left ...", or the player's name joined to another
// full name ("X and Y Z", "Y Z & X", "X vs Y Z"; in the title also "X, Y Z")
const GROUP_MARKERS = [' von links ', ' v l ', ' from left ', ' left to right ', ' l r ', ' de gauche a droite ', ' da sinistra ', ' de izquierda a derecha ', ' van links naar rechts '];
const JOIN = String.raw`(?:and|&|und|et|y|e|with|mit|con|avec|vs\.?|v\.?|gegen|against|contre|contra)`;
const PERSON = String.raw`\p{Lu}[\p{Ll}'’-]+(?: \p{Lu}[\p{Ll}'’-]+){1,2}`;
// clubs, nations and club-like words are not people
const CLUBBY = new Set('fc sc ac cf sl sk fk afc cd sv vfb vfl tsv bsc ssc us as rc ud sd ca cr se ec ik if bk ff united city town rovers athletic athletico atletico albion forest county wanderers rangers celtic hotspur villa palace rp republic national team nationalmannschaft selection seleccion women men u21 u19 u17 olympic stadium arena park cup league'.split(' '));
let PLACES = null;
function notAPerson(phrase) {
  const t = tokens(phrase);
  if (t.some((w) => CLUBBY.has(w))) return true;
  if (!PLACES) {
    PLACES = new Set();
    for (const c of readJson('src/data/mysteryCareers.json').c) PLACES.add(tokens(c).join(' '));
    for (const p of readJson('src/data/mysteryPool.json')) { PLACES.add(tokens(p.nat).join(' ')); PLACES.add(tokens(p.club).join(' ')); PLACES.add(tokens(p.country).join(' ')); }
  }
  const j = t.join(' ');
  return [...PLACES].some((x) => x && (x === j || x.includes(' ' + j) || x.startsWith(j + ' ')));
}
function fold(s) { return String(s).replace(/[øØæÆœŒßłŁđĐðþıİ]/g, (c) => FOLD[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function severalPeople(title, desc, forms) {
  const hay = norm(title + ' ' + desc);
  for (const m of GROUP_MARKERS) if (hay.includes(m)) return 'several people (' + m.trim() + ')';
  const names = forms.map((f) => f.trim()).filter((f) => f.includes(' '));
  for (const [text, joinRe] of [[fold(title), `(?:${JOIN}|,)`], [fold(desc), JOIN]]) {
    const plain = text.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ');
    for (const n of names) {
      // the name forms are folded to lower case: match each letter in either case
      const esc = n.split(' ').map((w) => [...w].map((ch) => (/[a-z]/.test(ch) ? `[${ch}${ch.toUpperCase()}]` : ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('')).join('[\\s_-]+');
      const fwd = new RegExp(`(?<![\\p{L}])${esc}\\s*${joinRe}\\s+(${PERSON})`, 'u');
      const back = new RegExp(`(${PERSON})\\s*${joinRe}\\s+${esc}(?![\\p{L}])`, 'u');
      for (const re of [fwd, back]) {
        const m = plain.match(re);
        if (m && !names.some((x) => norm(m[1]).includes(' ' + x + ' ') || norm(x).includes(norm(m[1]))) && !notAPerson(m[1])) return `several people (with ${m[1]})`;
      }
    }
  }
  return null;
}

// every other pool player's whole name (2+ words), to drop files that name someone else too
let OTHER = null;
function otherPlayer(hay, forms) {
  if (!OTHER) {
    OTHER = new Map();
    for (const p of readJson('src/data/mysteryPool.json')) {
      const t = tokens(p.name);
      if (t.length >= 2) OTHER.set(t.join(' '), p.name);
    }
  }
  const t = hay.trim().split(' ');
  const mine = forms.map((f) => f.trim());
  for (let n = 2; n <= 4; n++) {
    for (let i = 0; i + n <= t.length; i++) {
      const g = t.slice(i, i + n).join(' ');
      if (OTHER.has(g) && !mine.some((m) => m.includes(g))) return OTHER.get(g);
    }
  }
  return null;
}

// ---------- record filters ----------
// words that drop a file wherever they appear (title or description)
const BAD_WORDS = [
  ['logo', 'logo'], ['crest', 'logo'], ['emblem', 'logo'], ['wappen', 'logo'], ['escudo', 'logo'],
  ['signature', 'signature'], ['autograph', 'signature'], ['unterschrift', 'signature'],
  ['statue', 'statue or artwork'], ['sculpture', 'statue or artwork'], ['estatua', 'statue or artwork'], ['standbeeld', 'statue or artwork'],
  ['wax figure', 'statue or artwork'], ['madame tussauds', 'statue or artwork'], ['mural', 'statue or artwork'], ['graffiti', 'statue or artwork'],
  ['painting', 'statue or artwork'], ['caricature', 'statue or artwork'], ['cartoon', 'statue or artwork'], ['illustration', 'statue or artwork'], ['artwork', 'statue or artwork'],
  ['grave', 'grave or memorial'], ['tomb', 'grave or memorial'], ['gravestone', 'grave or memorial'], ['cemetery', 'grave or memorial'], ['funeral', 'grave or memorial'],
  ['sticker', 'card, stamp or print'], ['panini', 'card, stamp or print'], ['trading card', 'card, stamp or print'], ['postage stamp', 'card, stamp or print'],
  ['collage', 'edited image'], ['montage', 'edited image'], ['screenshot', 'edited image'], ['ai generated', 'AI image'], ['generated by ai', 'AI image'],
];
// words that drop a file only when they are in its title
const BAD_TITLE_WORDS = [
  ['firma', 'signature'], ['bust', 'statue or artwork'], ['monument', 'statue or artwork'], ['wax', 'statue or artwork'], ['drawing', 'statue or artwork'],
  ['plaque', 'grave or memorial'], ['grab', 'grave or memorial'],
  ['stamp', 'card, stamp or print'], ['coin', 'card, stamp or print'], ['poster', 'card, stamp or print'], ['postcard', 'card, stamp or print'],
  ['magazine', 'card, stamp or print'], ['cover', 'card, stamp or print'], ['newspaper', 'card, stamp or print'], ['ticket', 'card, stamp or print'], ['banknote', 'card, stamp or print'],
  ['shirt', 'object, not the player'], ['jersey', 'object, not the player'], ['boots', 'object, not the player'], ['trophy', 'object, not the player'], ['fan', 'object, not the player'],
  ['team photo', 'team or group photo'], ['squad', 'team or group photo'], ['line up', 'team or group photo'], ['lineup', 'team or group photo'],
  ['mannschaftsfoto', 'team or group photo'], ['elftal', 'team or group photo'], ['plantel', 'team or group photo'], ['team picture', 'team or group photo'],
  ['map', 'map or diagram'], ['diagram', 'map or diagram'], ['chart', 'map or diagram'],
];
const BAD_CATS = [
  [/ai[- ]generated/i, 'AI image'], [/\blogos?\b/i, 'logo'], [/signatures?\b/i, 'signature'], [/statues?\b|sculptures?\b|wax figures?|busts? /i, 'statue or artwork'],
  [/graves?\b|tombs?\b|cemeter/i, 'grave or memorial'], [/paintings?\b|drawings?\b|caricatures?|murals?\b|graffiti/i, 'statue or artwork'],
  [/stamps? of|postage stamps|trading cards|panini/i, 'card, stamp or print'], [/team photographs|squad photographs/i, 'team or group photo'],
  [/screenshots/i, 'edited image'], [/non-free|fair use/i, 'not free'],
];
const OK_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/tiff']);
function licenceOk(em) {
  if (String(strip(em.NonFree?.value)).toLowerCase() === 'true') return false;
  const code = strip(em.License?.value).toLowerCase();
  const short = strip(em.LicenseShortName?.value);
  if (/(^|-)nc(-|$)|(^|-)nd(-|$)/.test(code) || /\bNC\b|\bND\b/.test(short)) return false;
  if (/^(cc0|pd|cc-pd|cc-by-[\d.]+|cc-by-sa-[\d.]+)/.test(code)) return true;
  if (/^(CC0|CC-?Zero|Public domain|PD\b|CC BY(-SA)? [\d.]+)/i.test(short)) return true;
  // Commons' own {{Attribution}}: any use, author credited (owner allowed it, 14 Dec 2026)
  if (code === 'attribution' || /^Attribution$/i.test(short)) return true;
  return false;
}
const ATTRIBUTION_DROP = 'licence not allowed (Attribution)';

// Re-judges files that were dropped only for the Attribution licence, under the current rules.
async function readmit(rows, cache) {
  const todo = [];
  for (const r of rows) for (const d of r.dropped) if (d.why === ATTRIBUTION_DROP) todo.push([r, d]);
  if (!todo.length) return 0;
  const info = await fileInfo([...new Set(todo.map(([, d]) => 'File:' + d.file))]);
  let back = 0;
  for (const [r, d] of todo) {
    const rec = cache[r.id] || { p18: [], names: [] };
    const player = { name: r.name, born: BORN.get(r.id) };
    const source = (rec.p18 || []).some((f) => f.replace(/_/g, ' ') === d.file) ? 'P18' : 'category';
    const v = judge(player, nameForms(r.name, rec.names || []), info.get('File:' + d.file) || { title: 'File:' + d.file, missing: true }, source);
    if (v.ok) {
      r.dropped = r.dropped.filter((x) => x !== d);
      r.candidates.push({ file: d.file, source, ...v.ok });
      back++;
    } else d.why = v.why;
  }
  for (const r of rows) sortCandidates(r.candidates);
  return back;
}
function yearOf(s) {
  const m = String(s).match(/\b(18[5-9]\d|19\d\d|20[0-3]\d)\b/);
  return m ? Number(m[1]) : null;
}

function judge(player, forms, file, source = 'name') {
  const title = file.title.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '');
  const ii = file.imageinfo?.[0];
  if (file.missing || !ii) return { why: 'file missing on Commons' };
  const em = ii.extmetadata || {};
  const desc = strip(em.ImageDescription?.value);
  const cats = strip(em.Categories?.value);
  if (!OK_MIME.has(ii.mime)) return { why: `not a photo (${ii.mime})` };
  const hay = norm(title + ' ' + desc);
  const nTitle = norm(title);
  for (const [w, why] of BAD_WORDS) if (hay.includes(' ' + w + ' ')) return { why };
  for (const [w, why] of BAD_TITLE_WORDS) if (nTitle.includes(' ' + w + ' ')) return { why };
  for (const [re, why] of BAD_CATS) if (re.test(cats)) return { why };
  if (!licenceOk(em)) return { why: `licence not allowed (${strip(em.LicenseShortName?.value) || 'none'})` };
  const author = strip(em.Artist?.value);
  if (!author) return { why: 'no author in the record' };
  const needsCredit = !/^(CC0|CC-?Zero|Public domain|PD\b)/i.test(strip(em.LicenseShortName?.value));
  if (needsCredit && !author.replace(/unknown( author)?|anonymous|unbekannt|desconocido|inconnu|sconosciuto|[\s,;|]/gi, '')) return { why: 'author unknown, but the licence needs credit' };
  if (Math.min(ii.width, ii.height) < MIN_SHORT) return { why: `too small (${ii.width}x${ii.height})` };
  const nt = norm(title);
  const inTitle = forms.some((f) => nt.includes(f));
  const inDesc = forms.some((f) => norm(desc).includes(f));
  // identity: his whole name in the title or description; otherwise the record that put the file on him
  // (his Wikidata P18, his own Commons category, or a Commons "depicts" tag with his Q-id), and then the
  // Mac must find exactly one face in the frame (owner, 14 Dec 2026)
  const named = inTitle || inDesc;
  if (!named && !['P18', 'category', 'depicts'].includes(source)) return { why: 'does not name the player as a whole name' };
  if (!named && /\b(players|anthem|hymn|hymne|himnusz|inno|himno|team|teams|squad|teammates|celebrat\w*|line ?up|fans|supporters|spieler|joueurs|jugadores|giocatori|jogadores|mannschaft|equipe|equipo|squadra|elftal)\b/.test(nTitle)) return { why: 'not named, and the title reads as a group' };
  const several = severalPeople(title, desc, forms);
  if (several) return { why: several };
  const other = otherPlayer(hay, forms);
  if (other) return { why: `also names another player (${other})` };
  if (!inTitle) {
    const lead = leadingName(title);
    if (lead && !forms.some((f) => f.includes(norm(lead)) || norm(lead).includes(f))) return { why: named ? `name only in the description, and the title opens with another name (${lead})` : `not named, and the title opens with another name (${lead})` };
  }
  const fam = familyName(player.name);
  if (!inTitle && fam && nt.includes(' ' + fam + ' ')) return { why: 'title names someone else with the same family name' };
  const date = strip(em.DateTimeOriginal?.value);
  const y = yearOf(date);
  const born = player.born;
  if (y && born && y < born + 15) return { why: `dated ${y}, before he was 15` };
  const ty = yearOf(title);
  if (ty && born && ty < born + 15) return { why: `title year ${ty}, before he was 15` };
  if (y && y > 2027) return { why: `implausible date ${y}` };
  return {
    ok: {
      url: ii.url, width: ii.width, height: ii.height,
      licence: strip(em.LicenseShortName?.value), author: author.slice(0, 200),
      description: desc.slice(0, 300), date: date.slice(0, 60), namesPlayer: named,
      identity: named ? 'name' : source, needsSingleFace: !named, thumb: ii.thumburl,
    },
  };
}

// named files first (P18 before category), then unnamed P18, depicts, category; bigger originals first
const RANK = (c) => (c.namesPlayer ? 0 : 2) + (c.source === 'P18' ? 0 : 1) + (!c.namesPlayer && c.identity === 'category' ? 1 : 0);
function sortCandidates(list) {
  list.sort((x, y) => RANK(x) - RANK(y) || Math.min(y.width, y.height) - Math.min(x.width, x.height));
}

// ---------- harvest one block of players ----------
async function wikidata(ids) {
  const out = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    const j = await api('www.wikidata.org', {
      action: 'wbgetentities', ids: ids.slice(i, i + 50).join('|'), props: 'claims|labels|aliases',
      languages: 'en|de|fr|es|it|pt|nl|pl|tr|sv|da|nb|cs|hr|ro|hu|sl|sk|fi', formatversion: '1',
    });
    for (const [id, e] of Object.entries(j.entities || {})) {
      const val = (p) => (e.claims?.[p] || []).filter((c) => c.rank !== 'deprecated').map((c) => c.mainsnak?.datavalue?.value).filter((v) => typeof v === 'string');
      const names = [...Object.values(e.labels || {}).map((l) => l.value), ...Object.values(e.aliases || {}).flat().map((a) => a.value)];
      out.set(e.redirects?.from || id, { p18: val('P18'), p373: val('P373'), names: [...new Set(names)], redirectTo: e.redirects?.to });
    }
  }
  return out;
}
async function categoryFiles(cat) {
  const files = [];
  let cont = {};
  let truncated = false;
  for (;;) {
    const j = await api('commons.wikimedia.org', { action: 'query', list: 'categorymembers', cmtitle: 'Category:' + cat, cmtype: 'file', cmlimit: '500', ...cont });
    files.push(...(j.query?.categorymembers || []).map((m) => m.title));
    if (!j.continue) break;
    if (files.length >= CAT_FILE_CAP) { truncated = true; break; }
    cont = { cmcontinue: j.continue.cmcontinue };
  }
  return { files, truncated };
}
// files on Commons tagged "depicts" (P180) with this exact Q-id: a lookup by id, never by name
async function depictsFiles(qid) {
  const j = await api('commons.wikimedia.org', { action: 'query', list: 'search', srsearch: `haswbstatement:P180=${qid}`, srnamespace: '6', srlimit: '200', srinfo: '', srprop: '' });
  return (j.query?.search || []).map((x) => x.title);
}
async function fileInfo(titles) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const j = await api('commons.wikimedia.org', {
      action: 'query', titles: titles.slice(i, i + 50).join('|'), prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '400',
      iiextmetadatamultilang: '1', iiextmetadatalanguage: 'en',
      iiextmetadatafilter: 'ImageDescription|Artist|LicenseShortName|License|DateTimeOriginal|Categories|NonFree',
    });
    const norm = new Map((j.query?.normalized || []).map((n) => [n.to, n.from]));
    for (const p of j.query?.pages || []) {
      out.set(p.title, p);
      if (norm.has(p.title)) out.set(norm.get(p.title), p);
    }
  }
  return out;
}

async function harvestBlock(players, done, savePartial) {
  const pending = players.filter((p) => !done.has(p.id));
  const wd = WD;
  for (const p of pending) {
    const rec = wd.get(p.id);
    const res = { id: p.id, name: p.name, group: p.group, fameRank: p.fameRank, candidates: [], dropped: [], notes: [] };
    if (!rec) { res.notes.push('no Wikidata record returned'); done.set(p.id, res); continue; }
    if (rec.redirectTo) res.notes.push(`Wikidata id redirects to ${rec.redirectTo}`);
    const src = new Map();
    for (const f of rec.p18) src.set('File:' + f.replace(/_/g, ' '), 'P18');
    for (const cat of rec.p373) {
      const { files, truncated } = await categoryFiles(cat);
      if (truncated) res.notes.push(`category ${cat}: read the first ${files.length} files only`);
      for (const t of files) if (!src.has(t)) src.set(t, 'category');
    }
    for (const t of await depictsFiles(p.id)) if (!src.has(t)) src.set(t, 'depicts');
    if (!rec.p18.length) res.notes.push('no P18 image');
    if (!rec.p373.length) res.notes.push('no P373 Commons category');
    const forms = nameForms(p.name, rec.names);
    if (src.size) {
      const info = await fileInfo([...src.keys()]);
      for (const [title, source] of src) {
        const page = info.get(title) || { title, missing: true };
        const v = judge(p, forms, page, source);
        const file = title.replace(/^File:/, '');
        if (v.ok) res.candidates.push({ file, source, ...v.ok });
        else res.dropped.push({ file, why: v.why });
      }
    }
    sortCandidates(res.candidates);
    // at most UNNAMED_CAP files that don't name him (owner, 14 Dec 2026): they are mostly group and wide
    // shots, and each one costs the Mac a download and a face check
    let unnamed = 0;
    res.candidates = res.candidates.filter((c) => {
      if (c.namesPlayer) return true;
      if (++unnamed <= UNNAMED_CAP) return true;
      res.dropped.push({ file: c.file, why: `over the cap of ${UNNAMED_CAP} unnamed files` });
      return false;
    });
    if (!res.notes.length) delete res.notes;
    done.set(p.id, res);
    savePartial();
  }
}

let logFile;
function log(msg) {
  const line = `${new Date().toISOString().slice(0, 19)} ${msg}`;
  console.log(line);
  if (logFile) fs.appendFileSync(logFile, line + '\n');
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  logFile = path.join(OUT, 'harvest.log');
  const order = LIMIT ? buildOrder().slice(0, LIMIT) : buildOrder();
  const nChunks = Math.ceil(order.length / CHUNK);
  log(`list: ${order.length} players in ${nChunks} files of ${CHUNK}`);
  // Wikidata records are cached; each file of 500 fetches only those it still lacks (batched), so files
  // whose records are already in hand never wait on Wikidata lag
  const cacheFile = path.join(OUT, '.wikidata-cache.json');
  const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : {};
  log(`Wikidata records cached: ${order.filter((p) => cache[p.id]).length}/${order.length}`);
  const ensureWikidata = async (players) => {
    const missing = players.map((p) => p.id).filter((id) => !(id in cache));
    if (!missing.length) return;
    const got = await wikidata(missing);
    for (const [id, rec] of got) cache[id] = rec;
    for (const id of missing) if (!cache[id]) cache[id] = null;
    fs.writeFileSync(cacheFile, JSON.stringify(cache));
    log(`  Wikidata: fetched ${missing.length} records`);
  };
  let ran = 0;
  for (let c = 0; c < nChunks && ran < MAX_CHUNKS; c++) {
    const nnn = String(c + 1).padStart(3, '0');
    const final = path.join(OUT, `candidates-${nnn}.json`);
    const partial = path.join(OUT, `.partial-${nnn}.json`);
    // a half-done file always resumes, even over an older finished one (a redo cut short)
    if (fs.existsSync(final) && !REDO.has(nnn) && !fs.existsSync(partial)) continue;
    const players = order.slice(c * CHUNK, (c + 1) * CHUNK);
    await ensureWikidata(players);
    WD.clear();
    for (const p of players) if (cache[p.id]) WD.set(p.id, cache[p.id]);
    const done = new Map(fs.existsSync(partial) ? JSON.parse(fs.readFileSync(partial, 'utf8')).map((r) => [r.id, r]) : []);
    log(`file ${nnn}: ${players.length} players (${done.size} already done), groups ${[...new Set(players.map((p) => p.group))].join('')}`);
    let lastSave = 0;
    const savePartial = (force) => {
      if (!force && Date.now() - lastSave < 20000) return;
      lastSave = Date.now();
      fs.writeFileSync(partial, JSON.stringify([...done.values()]));
      log(`  ${nnn}: ${done.size}/${players.length} players, ${requests} requests so far`);
    };
    for (let i = 0; i < players.length; i += 50) {
      await harvestBlock(players.slice(i, i + 50), done, savePartial);
      savePartial(true);
    }
    const rows = players.map((p) => done.get(p.id));
    const back = await readmit(rows, cache);
    if (back) log(`  ${nnn}: ${back} Attribution-licence files let back in`);
    fs.writeFileSync(final, JSON.stringify(rows, null, 1) + '\n');
    fs.rmSync(partial, { force: true });
    const withC = rows.filter((r) => r.candidates.length).length;
    log(`file ${nnn} done: ${withC}/${rows.length} players with a candidate, ${rows.reduce((s, r) => s + r.candidates.length, 0)} candidates`);
    if (COMMIT) {
      execFileSync('git', ['-C', ROOT, 'add', final, path.join(OUT, 'harvest.mjs')]);
      execFileSync('git', ['-C', ROOT, 'commit', '-q', '-m',
        `Mystery photo candidates round 6: file ${nnn} (players ${c * CHUNK + 1} to ${c * CHUNK + rows.length}), ${withC} with a candidate\n\n` +
        'Claude-Session: https://claude.ai/code/session_01DYPGARmasruwY5N6TQr6ry\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>']);
      for (let t = 0; t < 4; t++) {
        try { execFileSync('git', ['-C', ROOT, 'push', '-q', '-u', 'origin', 'HEAD']); break; } catch (e) { log(`push failed, retry ${t + 1}`); await sleep(2000 * 2 ** t); }
      }
    }
    ran++;
  }
  log(`stopped: ${ran} file(s) this run, ${requests} requests, ${lagSeconds}s waited for server lag`);
}

export { harvestBlock, WD, BORN, severalPeople, judge, nameForms, categoryFiles, fileInfo, wikidata, buildOrder };
async function readmitFiles(files) {
  logFile = path.join(OUT, 'harvest.log');
  buildOrder();
  const cache = JSON.parse(fs.readFileSync(path.join(OUT, '.wikidata-cache.json'), 'utf8'));
  for (const f of files) {
    const file = path.join(OUT, f);
    const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
    const before = rows.filter((r) => r.candidates.length).length;
    const back = await readmit(rows, cache);
    fs.writeFileSync(file, JSON.stringify(rows, null, 1) + '\n');
    log(`${f}: ${back} Attribution-licence files let back in; players with a candidate ${before} -> ${rows.filter((r) => r.candidates.length).length}`);
  }
}
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain && process.argv[2] === '--readmit') readmitFiles(process.argv.slice(3)).catch((e) => { log(`ERROR: ${e.stack || e.message}`); process.exit(1); });
else if (isMain) main().catch((e) => {
  log(e instanceof Stop403 ? `STOPPED on 403: ${e.message}` : `ERROR: ${e.stack || e.message}`);
  process.exit(1);
});
