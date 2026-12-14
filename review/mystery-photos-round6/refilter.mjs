// Re-applies the several-people check to finished files, from the stored title and description
// (for files harvested before that check existed). Moves failing candidates to dropped.
//   node review/mystery-photos-round6/refilter.mjs candidates-001.json
import fs from 'node:fs';
import path from 'node:path';
import { severalPeople, nameForms } from './harvest.mjs';

const OUT = path.dirname(new URL(import.meta.url).pathname);
const cache = JSON.parse(fs.readFileSync(path.join(OUT, '.wikidata-cache.json'), 'utf8'));
for (const f of process.argv.slice(2)) {
  const file = path.join(OUT, f);
  const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
  let moved = 0;
  for (const r of rows) {
    const forms = nameForms(r.name, cache[r.id]?.names || []);
    const keep = [];
    for (const c of r.candidates) {
      const why = severalPeople(c.file.replace(/\.[a-z0-9]+$/i, ''), c.description, forms);
      if (why) { r.dropped.push({ file: c.file, why }); moved++; } else keep.push(c);
    }
    r.candidates = keep;
  }
  fs.writeFileSync(file, JSON.stringify(rows, null, 1) + '\n');
  console.log(`${f}: ${moved} candidates moved to dropped; ${rows.filter((r) => r.candidates.length).length}/${rows.length} players keep a candidate`);
}
