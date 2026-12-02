// THE NAMES ON THE FINISHED DRAFT PITCH (design session rulings, 2 Dec 2026).
//
// A pitch chip at 320 wide has about 57 px for a name, and 368 of the 3,056
// labels were wider than that at 12 px. The ruling: never an ellipsis, never a
// cut, at most two lines, every chip in a row as tall as the tallest.
//
// 1. Soft hyphens, chosen once here and not by the browser: WebKit's own
//    hyphenation broke almost none of these names (Williamson, Shevchenko,
//    Aubameyang stayed whole and ran out of the chip). A long word gets a soft
//    hyphen at each syllable boundary with at least 3 letters either side; the
//    page breaks at one only when the line needs it (hyphens: manual).
// 2. A short name for the few players genuinely known by it in English
//    football, only where the full label still needs three lines. The list
//    below keeps the real surname where a nickname would be a guess.
// 3. A name that still does not fit at 12 steps to 11, then 10.5 (Draft.jsx,
//    the finished pitch only): the one written exception to the 12 floor.

const V = /[aeiouyàáâãäåæèéêëìíîïòóôõöøùúûüýœ]/i;
// Two consonants that begin a syllable together, kept on the same side.
const ONSET2 = new Set(['ch', 'sh', 'th', 'ph', 'gh', 'qu', 'st', 'sp', 'sk', 'sc', 'sl', 'sm', 'sn', 'sw',
  'tr', 'dr', 'br', 'pr', 'gr', 'kr', 'cr', 'fr', 'bl', 'pl', 'gl', 'kl', 'cl', 'fl', 'dž', 'lj', 'nj', 'sz', 'cz']);

/** One word with a soft hyphen (U+00AD) at each syllable boundary, 3 letters a side at least. */
export function softHyphens(word) {
  const L = [...word];
  if (L.length < 7) return word;
  const cuts = new Set();
  let i = 0;
  while (i < L.length) {
    if (V.test(L[i])) { i++; continue; }
    let j = i;
    while (j < L.length && !V.test(L[j])) j++;
    if (i > 0 && j < L.length) {
      const run = L.slice(i, j).join('').toLowerCase();
      const cut = run.length === 1 ? i : ONSET2.has(run.slice(-2)) ? j - 2 : j - 1;
      if (cut >= 3 && L.length - cut >= 3) cuts.add(cut);
    }
    i = j;
  }
  return L.map((ch, k) => (cuts.has(k) ? '­' + ch : ch)).join('');
}

/** Every word of a label hyphenated; spaces and real hyphens kept as they are. */
export const softLabel = (label) => label.split(/(\s+|-)/).map((p) => (/^\s+$|^-$/.test(p) ? p : softHyphens(p))).join('');

// Short names, by the player's id in draftSquads.json. Only players known by
// this name in English football; each one fact-checked before it shipped.
export const PITCH_SHORT = {
  223176: 'Hasselbaink',     // Jimmy Floyd Hasselbaink (Chelsea)
  216142: 'Alex',            // Alex Rodrigo Dias da Costa (Chelsea)
  316926: 'Castillo',        // Segundo Castillo (Wolves)
  222211: 'Vennegoor',       // Jan Vennegoor of Hesselink (Hull City)
  1839524: 'Felipe',         // Felipe Augusto de Almeida Monteiro (Nottingham Forest)
  277533: 'Hernández',       // Pablo Hernández (Leeds United)
  17482506: 'Rúnarsson',     // Rúnar Alex Rúnarsson (Arsenal)
  309532: 'Choupo-Moting',   // Éric Maxim Choupo-Moting (Stoke City)
  123479947: 'Diouf',        // El Hadji Malick Diouf (West Ham United)
};

/** The label for a finished pitch chip: the short name if the player has one, else the label hyphenated. */
export function pitchName(id, label) {
  return softLabel(PITCH_SHORT[id] || label);
}
