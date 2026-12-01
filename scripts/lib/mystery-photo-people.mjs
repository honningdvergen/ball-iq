// mystery-photo-people.mjs — does a Commons file name or description have
// SOMEONE ELSE in it? Pass 3's own version of pass 2's rule (1 Dec 2026).
//
// Pass 2 rejects a file name holding any other player's last word. That took
// 376 of Achraf Hakimi's 453 files, because "Germain" in "Paris Saint-Germain"
// is Valère Germain's. Pass 2 is unchanged; this is used by pass 3 only.
//
// THE ORDER MATTERS. Nothing may hide a person:
//   1. a joining word ("and", "with", "&", "vs" …) in the file name, read on
//      the name exactly as it is, with pass 2's own expression
//   2. another player's WHOLE name, read on the text exactly as it is: every
//      player in the game and everyone in the squads
//   3. only then are the known club, country, ground and league names taken
//      out, longest first and whole names only, and any other player's last
//      word that is LEFT is a person
//   4. a file pass 2's rule rejects gets through only if its OWN NAME carries
//      the player's whole name. All 376 of Hakimi's were one match ("FC
//      Salzburg gegen Paris Saint-Germain … 58.jpg"): nothing in such a name
//      says who is shown, and his opponents are not all in our data.
//
// A name is taken out only if it cannot be read as a person (takeable()). Not
// sure is a rejection: a missed photo is better than a photo of two people.
// There is no list of exceptions: every name comes from the game's own data.
// Never read a schedule or a daily's file here; those hold future answers.
import { normaliseName } from '../../src/lib/mysteryPlayer.js';
import { JOINING, title } from './mystery-photo-rules.mjs';

/** Normalised words, with "F.C." and "F. C." read as "FC". */
export const plain = (s) => ` ${normaliseName(s)} `.replace(/ f c (?=\S|$)/g, ' fc ').trim();

/** Everyone whose name must be seen: the game's players and the squads. */
export function peopleIndex(pool, squads) {
  const whole = new Map(), firstOrLast = new Set(), last = new Set();
  let longest = 2;
  for (const p of [...pool, ...Object.values(squads).flat()]) {
    const n = plain(p.name); if (!n) continue;
    const w = n.split(' ');
    // By id, so that a squad's other spelling of a player is still himself.
    if (!whole.has(n)) whole.set(n, new Set());
    whole.get(n).add(p.id);
    longest = Math.max(longest, w.length);
    firstOrLast.add(w[0]); firstOrLast.add(w[w.length - 1]);
    // Pass 2's length for a last word on its own.
    if (w[w.length - 1].length >= 4) last.add(w[w.length - 1]);
  }
  return { whole, firstOrLast, last, longest };
}

/**
 * May this name be taken out? Only a name of two words or more, that is no
 * player's whole name, with at least one word of four letters or more that is
 * no player's first or last word. So never one word ("Santos", "Valencia",
 * "Jordan": club, place or person?), never one word and "FC", and never a
 * club or ground that reads like a person ("Villa Park": Villa, and Park
 * Ji-sung). "Paris Saint-Germain" may go: nobody's first or last word is "Saint".
 */
export function takeable(name, people) {
  const w = name.split(' ');
  return w.length >= 2 && !people.whole.has(name) && w.some((x) => x.length >= 4 && !people.firstOrLast.has(x));
}

/**
 * The club, country, ground and league names that may be taken out.
 * `sources`: lists of names from the game's data. Each is read as written,
 * and with its "FC" left out or added at the end.
 */
export function knownNames(sources, people) {
  const names = new Set(); let longest = 2;
  for (const raw of sources.flat()) {
    const n = plain(raw); if (!n) continue;
    const bare = n.split(' ').filter((x) => x !== 'fc').join(' ');
    for (const v of new Set([n, bare, `${bare} fc`])) if (takeable(v, people)) { names.add(v); longest = Math.max(longest, v.split(' ').length); }
  }
  return { names, longest };
}

/**
 * Take the known names out of some words: the longest at each place, whole
 * words only. Each leaves a "|", so the words on its two sides never join up.
 * If it starts with someone's last word just after someone's first or last
 * word ("Lucas Santos Laguna"), it cannot be told from a person and stays.
 */
export function takeOut(text, known, people, mine = new Set()) {
  const w = plain(text).split(' '); const out = [];
  for (let i = 0; i < w.length;) {
    let took = 0;
    for (let n = Math.min(known.longest, w.length - i); n >= 2 && !took; n--) if (known.names.has(w.slice(i, i + n).join(' '))) took = n;
    const before = i > 0 ? w[i - 1] : null;
    if (took && before && !mine.has(before) && people.firstOrLast.has(before) && people.last.has(w[i])) took = 0;
    if (took) { out.push('|'); i += took; } else { out.push(w[i]); i++; }
  }
  return out;
}

/** Another person's whole name in the text (two words or more), or null. */
export function wholeNameOfOther(text, player, people) {
  const own = ` ${plain(player.name)} `;
  const w = plain(text).split(' ');
  for (let n = Math.min(people.longest, w.length); n >= 2; n--) for (let i = 0; i + n <= w.length; i++) {
    const s = w.slice(i, i + n).join(' ');
    if (people.whole.has(s) && !own.includes(` ${s} `) && [...people.whole.get(s)].some((id) => id !== player.id)) return s;
  }
  return null;
}

/**
 * Someone else in a FILE NAME -> { how, word } or null.
 * His own words are those of his name in the game, as in pass 2.
 */
export function otherInFileName(file, player, people, known) {
  const t = title(file).replace(/\.[a-z]+$/i, '');
  const join = ` ${t} `.match(JOINING);
  if (join) return { how: 'a joining word', word: join[1].toLowerCase() };
  const whole = wholeNameOfOther(t, player, people);
  if (whole) return { how: "another player's whole name", word: whole };
  const mine = new Set(plain(player.name).split(' '));
  const left = takeOut(t, known, people, mine).find((x) => !mine.has(x) && people.last.has(x));
  return left ? { how: "another player's last name", word: left } : null;
}

/**
 * The file-name rule pass 3 uses: the above, and step 4. `pass2Rule` is pass
 * 2's own othersNamed(); `names` are his whole names.
 */
export function fileNameDoubt(file, player, names, people, known, pass2Rule) {
  const other = otherInFileName(file, player, people, known);
  if (other) return other;
  const t = ` ${plain(title(file).replace(/\.[a-z]+$/i, ''))} `;
  if (pass2Rule(file, player) && !names.some((n) => t.includes(` ${n} `))) return { how: 'its name is about a club or a place, not him', word: '' };
  return null;
}

/**
 * Someone else in a DESCRIPTION -> { how, word } or null: another player's
 * whole name, or, once the known names are out, a last word on its own written
 * with a capital, as a name is. Joining words are not read: prose is full of
 * them. Only beside a joining word or a comma was tried and is not enough: it
 * misses "Dembélé celebrates with Achraf Hakimi". The cost is known and
 * accepted: "March" and the Mané Garrincha stadium are read as people too.
 */
export function otherInDescription(desc, player, people, known) {
  const whole = wholeNameOfOther(desc, player, people);
  if (whole) return { how: "another player's whole name", word: whole };
  const mine = new Set(plain(player.name).split(' '));
  const capital = new Set(String(desc || '').split(/[^\p{L}\p{M}\p{N}]+/u).filter((x) => /^\p{Lu}/u.test(x)).flatMap((x) => plain(x).split(' ')));
  const left = takeOut(desc, known, people, mine).find((x) => !mine.has(x) && capital.has(x) && people.last.has(x));
  return left ? { how: "another player's last name", word: left } : null;
}

/** Every list of names the rule may take out, from the game's own data. */
export function nameSources({ careers, pool, squads, nations, leagueClubs, clubQids, stadiumLeagues, nicknames }) {
  return [
    careers.c, pool.flatMap((p) => [p.club, p.nat, p.country]), Object.keys(squads), nations.n,
    Object.entries(leagueClubs).flatMap(([league, clubs]) => [league, ...clubs.map((c) => c.article)]),
    Object.values(clubQids).flatMap((c) => [c.club, c.label]),
    stadiumLeagues.flatMap((l) => [l.name, ...l.clubs.flatMap((c) => [c.club, c.stadium, ...c.accept])]),
    nicknames.flat(),
  ].map((l) => l.filter(Boolean));
}
