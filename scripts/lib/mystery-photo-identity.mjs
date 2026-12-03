// mystery-photo-identity.mjs — whose picture a Commons file is, from RECORDS
// only: the player's own category and the file's own text (pass 3, 1 Dec 2026).
// Pure text rules, tested in tests/unit/mystery-photo-identity.test.js.
//
// Pass 2 looked at files directly in a player's own category and took his
// family name as naming him. A SUBCATEGORY ("X in 2018") is weaker proof, so
// here his WHOLE name must be in the file's own name or description, for every
// candidate. Relatives and namesakes are the danger. Any doubt is a reason.
import { normaliseName } from '../../src/lib/mysteryPlayer.js';
import { careerOf } from '../../src/lib/mysteryCareer.js';
import { ART, yearOf, title } from './mystery-photo-rules.mjs';

const base = (t) => String(t).replace(/\([^)]*\)/g, ' ');
const bracket = (t) => (/\(([^)]*)\)/.exec(String(t)) || [])[1] || null;
const has = (text, phrase) => ` ${text} `.includes(` ${phrase} `);

/**
 * The whole names a text may carry: the game's own name for him and, when it
 * is two words or more, the title of the Commons category his Wikidata record
 * links to, without its bracket ("Endō" / "Endo", "Son Heung-min").
 */
export function wholeNames(player, category) {
  const own = normaliseName(player.name);
  const cat = category ? normaliseName(base(category)) : '';
  return [...new Set([own, ...(cat.split(' ').length >= 2 ? [cat] : [])])].filter(Boolean);
}
export const namesWhole = (text, names) => { const t = normaliseName(text); return names.some((n) => has(t, n)); };

/**
 * A one-word name (Oscar, Pepe, Marta, Hulk) found OUTSIDE his own category is
 * no proof: "Oscar Verhoeven Red Bulls v San Diego" is another player, and so
 * would be "Pepe Reina". So where every name of his that the text carries is
 * one word, at least one place it stands must have no other name word beside
 * it: the word before and the word after are missing, a number, or in `safe`
 * (normalised words: nations, his clubs, football words, months). A name of
 * two words or more passes as namesWhole does. Used by the candidate search
 * for files outside his category; pass 3's own rules do not call it.
 */
export function oneWordNameAlone(text, names, safe) {
  const t = normaliseName(text).split(' ').filter(Boolean);
  const hit = names.filter((n) => has(t.join(' '), n));
  if (!hit.length) return false;
  if (hit.some((n) => n.includes(' '))) return true;
  const ok = (w) => w == null || /^\d/.test(w) || safe.has(w);
  return hit.some((n) => t.some((w, i) => w === n && ok(t[i - 1]) && ok(t[i + 1])));
}

// A name carried on into a son, a father or a younger namesake.
const CARRIED_ON = /^(jr|junior|sr|senior|ii|iii|iv|filho|neto|fils|hijo|figlio|sobrinho|the younger|the elder)\b/;
export function nameCarriedOn(text, names) {
  const t = ` ${normaliseName(text)} `;
  return names.some((n) => {
    for (let i = t.indexOf(` ${n} `); i >= 0; i = t.indexOf(` ${n} `, i + 1)) if (CARRIED_ON.test(t.slice(i + n.length + 2))) return true;
    return false;
  });
}

// Family words, several languages, on the text with his own names taken out
// (Son Heung-min). Not "son" alone: it is "are" in Spanish and "his" in French.
const RELATIVE = /\b(father|brothers?|sisters?|mother|wife|daughters?|cousin|uncle|nephew|twins?|family|child|children|kids?|baby|boyhood|girlfriend|husband|sons of|son of|his son|and son|padre|hijos?|hija|hermanos?|hermana|esposa|novia|familia|vater|sohn|bruder|schwester|ehefrau|tochter|familie|kind|kinder|pai|filhos?|filha|irmaos?|irma|fils|frere|soeur|epouse|fille|enfants?|figlio|figlia|fratello|sorella|moglie|famiglia|bambin[oi]|zoon|broer|vrouw|vader|dochter)\b/;
export function relativeIn(text, names) {
  let t = ` ${normaliseName(text)} `;
  for (const n of names) t = t.split(` ${n} `).join(' | ');
  const m = t.match(RELATIVE);
  return m ? m[0] : null;
}

/** normalised name -> ids, for every player in the game. */
export function nameIndex(pool) {
  const ix = new Map();
  for (const p of pool) { const n = normaliseName(p.name); ix.set(n, [...(ix.get(n) || []), p.id]); }
  return ix;
}
/**
 * Another player's whole name in the text, or null. Names of two to four
 * words; a name inside his own does not count. For a one-word player (Raúl)
 * this is also what keeps "Raúl Jiménez" out.
 */
export function otherPlayerIn(text, player, names, index) {
  const w = normaliseName(text).split(' ');
  for (let n = 4; n >= 2; n--) for (let i = 0; i + n <= w.length; i++) {
    const s = w.slice(i, i + n).join(' ');
    const ids = index.get(s);
    if (!ids || names.some((x) => has(x, s))) continue;
    if (ids.some((id) => id !== player.id)) return s;
  }
  return null;
}

/** A category of the file that is another player's, or a namesake's. */
export function otherCategory(cats, player, category, names, index, isP18 = false) {
  for (const c of cats || []) {
    const other = otherPlayerIn(base(c), player, names, index);
    if (other) return `also in a category of another player ("${c}")`;
    // The same name with another bracket: "X (politician)" beside "X (footballer)".
    // Not for his Wikidata image: his own record names that very file, and a
    // category Commons has since renamed ("Gavi (footballer)") is not a person.
    if (isP18) continue;
    const b = normaliseName(base(c));
    if (names.includes(b) && normaliseName(c) !== normaliseName(category || '') && bracket(c) !== bracket(category)) return `also in a namesake's category ("${c}")`;
  }
  return null;
}

/** The player's career as years, from his clubs in the game's data. */
export function careerYears(player, careers) {
  const c = careerOf(player, careers, 2026);
  if (!c.length) return null;
  return { from: Math.min(...c.map((s) => s.from ?? s.to)), to: Math.max(...c.map((s) => s.to ?? 2026)) };
}

/**
 * Who a young fan knows (the owner, 1 Dec 2026), the order the passes work in:
 *   0  playing now: born 1985 or later, with a spell that has not ended
 *   1  stopped in 2015 or later. An older player whose last spell has no end
 *      on file counts by the year that spell began.
 *   2  everyone else
 */
export const ERAS = ['playing now', 'stopped in 2015 or later', 'everyone else'];
export function eraOf(player, careers) {
  const c = careerOf(player, careers, 2026);
  if (player.born >= 1985 && c.some((s) => s.to == null)) return 0;
  return c.some((s) => (s.to ?? s.from) >= 2015) ? 1 : 2;
}

/**
 * Other players in the game with exactly his name: the date must be in his
 * career and outside every one of theirs. -> a reason, or null.
 */
export function namesakeDoubt(year, player, careers, index, byId) {
  const others = (index.get(normaliseName(player.name)) || []).filter((id) => id !== player.id);
  if (!others.length) return null;
  const mine = careerYears(player, careers);
  if (!year || !mine || year < mine.from - 1 || year > mine.to + 1) return 'a namesake is in the game and the date does not settle it';
  for (const id of others) {
    const theirs = careerYears(byId.get(id), careers);
    if (!theirs || (year >= theirs.from - 1 && year <= theirs.to + 1)) return 'a namesake is in the game and the date fits both';
  }
  return null;
}

// ── Subcategories ───────────────────────────────────────────────────────────
const SKIP = [
  ['other people', /\b(people|persons|others|friends?|politicians?|presidents?|celebrit\w+|players|footballers|coaches|managers|referees?|colleagues|guests|women|men)\b/],
  ['fans', /\b(fans?|supporters?|ultras?|crowds?|hinchas?)\b/],
  ['shirts or signatures', /\b(shirts?|jerseys?|kits?|boots?|signatures?|autographs?|autogramme?|signed)\b/],
  ['matches', /\b(match|matches|game|games|friendly|friendlies|finals?|semi finals?|vs?|versus|derby|goals?)\b/],
  ['teams', /\b(teams|squads?|line ?ups?|starting|teammates)\b/],
  ['art or objects', /\b(statues?|murals?|graffiti|art|arts|paintings?|drawings?|caricatures?|posters?|wax\w*|stamps?|cards?|stickers?|monuments?|memorials?|graves?|museum|toys?|dolls?|figurines?|tributes?|in culture|trophies|awards?|ballon)\b/],
  ['not photographs of him', /\b(videos?|audio|maps?|logos?|documents?|books?|magazines?|charts?|diagrams?|foundation|academy|stadium|houses?|homes?|cars?|streets?|schools?|tournaments?|named after|quotations)\b/],
];
// What may stand before and after his name. Anything else is about something
// else ("X Stadium", "Friends of X", "X Jiménez").
const BEFORE = /^((black and white |color |colour )?(portraits?|portrait photographs|photographs|photos|images|pictures|headshots|close ups|faces?)( (of|by year of))?)?$/;
const AFTER = /^((in|at|with|by|during|as|for|from|on|while|playing)\b.*|(19|20)\d\d\b.*|portraits?|photographs|images|headshots|footballer.*|career.*|training.*|press conferences?.*|interviews?.*)?$/;

/**
 * May we look inside this subcategory? Its own title must name him whole, and
 * say something about HIM: a year, a club, a place, an occasion.
 * -> null (yes) or the reason it is skipped.
 */
export function subcategorySkip(sub, player, category, names, index) {
  const t = normaliseName(base(sub));
  const name = names.find((n) => has(t, n));
  if (!name) return 'its title does not name him';
  // A bracket on his own category is there because others share the name.
  const own = bracket(category);
  if ((own || bracket(sub)) && normaliseName(own || '') !== normaliseName(bracket(sub) || '') && !/^(19|20)\d\d$/.test(bracket(sub) || '')) return 'its title could be a namesake';
  if (nameCarriedOn(sub, names)) return 'a relative or namesake';
  const rel = relativeIn(sub, names);
  if (rel) return `relatives ("${rel}")`;
  const [before, ...rest] = ` ${t} `.split(` ${name} `);
  const after = rest.join(' ').trim();
  const around = `${before} ${after}`;
  for (const [why, re] of SKIP) { const m = around.match(re); if (m) return `${why} ("${m[0]}")`; }
  if (ART.test(sub)) return 'art or objects';
  if (/\b(and|y|und|et|con|mit|&)\b/.test(after) || /&/.test(sub)) return 'someone else too';
  const other = otherPlayerIn(sub, player, names, index);
  if (other) return `another player ("${other}")`;
  if (!BEFORE.test(before.trim()) || !AFTER.test(after)) return 'its title is about something else';
  return null;
}

/**
 * Everything the text of one file leaves in doubt, in the order it is checked.
 * `paths`: the category chains that led to it; `direct`: it is in his own
 * category (or is his Wikidata image), not only in a subcategory.
 * -> null or { step, why }
 */
export function identityDoubt(m, { player, category, names, index, byId, careers, paths, direct, isP18 = false }) {
  const text = `${title(m.file).replace(/\.[a-z]+$/i, '')} | ${m.object || ''} | ${m.desc || ''}`;
  if (!namesWhole(text, names)) return { step: 'his whole name is not in its name or description', why: 'family name only, or not named' };
  if (nameCarriedOn(text, names)) return { step: 'a relative', why: 'his name carried on (Jr, Filho …)' };
  const rel = relativeIn(text, names);
  if (rel) return { step: 'a relative', why: `"${rel}"` };
  const other = otherPlayerIn(text, player, names, index);
  if (other) return { step: 'its text names another player', why: `"${other}"` };
  const oc = otherCategory(m.cats, player, category, names, index, isP18);
  if (oc) return { step: "also in another person's category", why: oc };
  const y = yearOf(m.date);
  const ns = namesakeDoubt(y, player, careers, index, byId);
  if (ns) return { step: 'a namesake', why: ns };
  if (!direct) {
    // Weaker proof: there must be a date to check, and it must agree with the
    // year its subcategory's title gives.
    const titled = paths.map((p) => yearOf(p[p.length - 1])).filter(Boolean);
    const year = y ?? titled[0];
    if (!year) return { step: 'subcategory file with no date to check', why: 'no date' };
    if (year < player.born + 15 || year > 2026) return { step: 'its date does not fit', why: String(year) };
    if (y && titled.length && !titled.some((t) => Math.abs(t - y) <= 1)) return { step: "its date and its subcategory's year disagree", why: `${y} in "${paths[0][paths[0].length - 1]}"` };
  }
  return null;
}

// ── The same photograph under another file name ─────────────────────────────
/** A file's name without "(cropped)" and the like: one photograph, one key. */
export function photoKey(file) {
  return normaliseName(title(file).replace(/\.[a-z]+$/i, '')
    .replace(/[\s\-_(]*\b(cropp?ed|crop|cut ?out|edited|edit|retouched|rotated|enhanced|adjusted|bw|b&w)\b[\s\-_]*\d*\)?/gi, ' '))
    .replace(/ /g, '');
}
/** A Flickr-style number of ten digits or more in the name: the same upload. */
export const photoNumber = (file) => (/\d{10,}/.exec(title(file)) || [])[0] || null;
/** Is `file` one of these photographs, whatever its crop? */
export function sameAsAny(file, files) {
  const k = photoKey(file), n = photoNumber(file);
  return files.find((f) => f === file || photoKey(f) === k || (n && photoNumber(f) === n)) || null;
}
