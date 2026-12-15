// Writes README.md for round 6 from the finished candidates-NNN.json files.
//   node review/mystery-photos-round6/summarize.mjs
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.dirname(new URL(import.meta.url).pathname);
const files = fs.readdirSync(OUT).filter((f) => /^candidates-\d{3}\.json$/.test(f)).sort();
const rows = files.flatMap((f) => JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')));
const listSize = Number(process.env.LIST_SIZE || 0);

const G = { a: 'a: still playing (born 1985+, club spell open)', b: 'b: stopped 2015 or later', c: 'c: everyone else' };
const per = {};
for (const g of Object.keys(G)) per[g] = { done: 0, withC: 0, none: 0, cands: 0 };
const why = new Map();
const noneWhy = new Map();
for (const r of rows) {
  const s = per[r.group];
  s.done++; s.cands += r.candidates.length;
  if (r.candidates.length) s.withC++; else s.none++;
  for (const d of r.dropped) {
    const k = (d.why.startsWith('licence') || d.why.startsWith('several') ? d.why.replace(/several people \(with .*\)/, 'several people (with another name)') : d.why.replace(/\(.*\)/, '(…)')).replace(/\d{4}/g, 'YYYY').replace(/\d+x\d+/, 'WxH');
    why.set(k, (why.get(k) || 0) + 1);
  }
  if (!r.candidates.length) {
    const k = r.notes?.includes('no P18 image') && r.notes?.includes('no P373 Commons category') ? 'no P18 and no Commons category'
      : r.dropped.length === 0 ? 'no files to check'
      : 'every file dropped';
    noneWhy.set(k, (noneWhy.get(k) || 0) + 1);
  }
}
const last = rows.at(-1);
const top = [...why.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
const total = (k) => Object.values(per).reduce((s, x) => s + x[k], 0);

const md = `# Mystery Player photo candidates, round 6 (cloud harvest, long tail)

Candidate Commons files for pool players with no approved photo, **after** the 1,500 the Mac round is doing.
Records only: nothing was downloaded and no face was looked at. The Mac still has to fetch, face-check, crop and sheet them, and the owner reviews.

## Who is in the list

- \`src/data/mysteryPool.json\` (fame order), minus every id in \`src/data/mysteryPhotoLean.json\`, minus the reserved set, minus the Mac's round.
- **The Mac's 1,500** are the ids in \`skip-mac-round5.txt\` (the full list, sent by the HQ session because the brief's copy was cut short after 26 ids). It is not simply the first 1,500 players without a photo by fame: 951 of its ids differ from that.
- Groups, from \`src/data/mysteryCareers.json\` spells \`[club, start, end]\`:
${Object.values(G).map((g) => `  - ${g}`).join('\n')}
  - Players born before 1985 whose record still shows an open spell (usually a missing end date) go to b if any spell ended 2015 or later, otherwise c.
- Order: group a, then b, then c; by fame (pool rank) within each group. \`fameRank\` is the player's 1-based place in \`mysteryPool.json\`.

## Progress

${files.length} file(s) of 500 done: **${rows.length} players**${listSize ? ` of ${listSize} in the list` : ''}. The last player done is #${rows.length} in the list (${last ? `${last.name}, group ${last.group}, fameRank ${last.fameRank}` : '-'}).

| group | players done | with at least one candidate | with none | candidates |
|---|---:|---:|---:|---:|
${Object.entries(per).map(([g, s]) => `| ${g} | ${s.done} | ${s.withC} | ${s.none} | ${s.cands} |`).join('\n')}
| all | ${total('done')} | ${total('withC')} | ${total('none')} | ${total('cands')} |

Players with no candidate, why: ${[...noneWhy.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || '-'}.

## Top drop reasons (files)

| reason | files |
|---|---:|
${top.map(([k, n]) => `| ${k} | ${n} |`).join('\n')}

## Licence note

Commons' own **"Attribution" licence** (any use, author credited) is accepted since 14 Dec 2026, at the owner's word. Files 001 and the first players of 002 were re-judged under every other rule; in file 001 only 1 of 77 such files then passed, and its author was "Unknown author", so it was dropped too: a file whose licence needs credit and whose author is unknown is never a candidate.

## Rules applied (\`harvest.mjs\`)

1. Files come only from the Q-id's own Wikidata P18 and the files directly in its own P373 Commons category (\`cmtype=file\`, no subcategories; at most 1,000 files a category, noted when cut). No search by name.
2. Identity from records. Since 14 Dec 2026 (owner) a file counts as his either because it names him (below), or because it is his Wikidata P18, sits directly in his own Commons category, or is tagged on Commons as depicting his Q-id (\`haswbstatement:P180=Qid\`, a lookup by id). Unnamed ones carry \`namesPlayer: false\`, \`identity\` (P18, category or depicts) and \`needsSingleFace: true\`: **the Mac keeps them only if it finds exactly one face in the frame**. Titles that read as a group (players, anthem, team, squad...) are dropped for unnamed files, and at most 8 unnamed files are kept a player (unnamed P18 first, then depicts, then category, larger first). Naming him means: the file title or its description must contain the player's whole name (the pool name, or a Wikidata label or alias of two or more words, either word order for two-word names, after folding accents). A family name alone does not count; a one-word name counts only for one-word pool names (mononyms). A file whose title holds the family name but not the whole name is dropped (relatives and namesakes). A file whose title or description also names another pool player, or joins the player's name to another full name ("X and Y Z", "X vs Y Z", in the title also "X, Y Z"), or says "from left" / "von links", is dropped as possibly several people. A file dated, or with a year in its title, before the player was 15 is dropped. Faces were never used. (File 001 was harvested before the several-people check; \`refilter.mjs\` applied it afterwards from the stored title and the first 300 characters of the description.)
3. Licences: CC0, public domain, CC BY, CC BY-SA, and Commons' Attribution (from \`extmetadata\` License / LicenseShortName; NC, ND, GFDL-only, non-free dropped). The author and licence are stored with every candidate; a file with no author in its record is dropped. Logos, signatures, statues and artworks, graves, cards and stamps, team photos, collages and AI images are dropped by words in the title or description and by Commons categories.
4. The original is at least 600 px on its short side; only JPEG, PNG, WebP or TIFF.
5. One request at a time, at least 2 s apart, sent as POST, batched (50 entities or titles a call), \`maxlag=5\` waited out, 429 and Retry-After honoured, stop on 403. User-Agent \`player-photo-research/1.0\`.

Candidates are listed P18 first, then by original size. \`notes\` on a player say when there was no P18, no category, or a category was cut.

## How to resume

\`\`\`bash
COMMIT=1 node review/mystery-photos-round6/harvest.mjs
\`\`\`

It rebuilds the same order from the data files, skips every \`candidates-NNN.json\` already here, resumes a half-done file from its \`.partial-NNN.json\` if one is on disk, and with \`COMMIT=1\` commits and pushes each finished file of 500. Then run \`node review/mystery-photos-round6/summarize.mjs\` to refresh this README. The order depends on \`mysteryPhotoLean.json\` and the pool: if those change on main, files 001 onward no longer line up, so start a new round folder rather than resuming. This round was built from main at \`${process.env.BASE_COMMIT || '317fc72'}\`.
`;
fs.writeFileSync(path.join(OUT, 'README.md'), md);
console.log(`README: ${rows.length} players from ${files.length} files`);
