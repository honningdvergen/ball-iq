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

// THE SHORT NAME ON THE PITCH (design session ruling, 3 Dec 2026): the name on
// a team sheet, the one English broadcasters use. For most players that is the
// surname, the label's words after the first. It goes wrong for two given names
// ("Ole Gunnar Solskjær"), Spanish and Portuguese double surnames, players known
// by one name ("Alisson Becker", "Gilberto Silva") and Korean names written
// family name first. A Korean given name is hyphenated and lower-cased after
// the hyphen ("Son Heung-min"), so there the first word is the name.
// SHORT_NAME holds the exceptions, by player id. Each one comes from the short
// label Wikipedia's own match reports use for him (the draft data's source),
// or, for players those reports never name, a hand check one by one; initials,
// a capital "Van" at a sentence start and missing accents were not taken.
// Workings: ~/ball-iq-audit/2026-12-03/draft-names/ (build.mjs, refused.tsv).
export const SHORT_NAME = {
  1361959: "Kelly", // Alan Kelly Jr.
  216142: "Alex", // Alex Rodrigo Dias da Costa
  18237361: "Alisson", // Alisson Becker
  314996: "Andranik", // Andranik Teymourian
  106171073: "Andrey Santos", // Andrey Santos
  59205608: "Antony", // Antony dos Santos
  11994721: "Badou", // Badou Ndiaye
  28606351: "Brereton Díaz", // Ben Brereton
  326502: "Benjani", // Benjani Mwaruwari
  313154: "Riise", // Bjørn Helge Riise
  2288840: "Kvarme", // Bjørn Tore Kvarme
  179172: "Bojan", // Bojan Krkić
  2701593: "Borja", // Borja Bastón
  58323172: "Bruno Guimarães", // Bruno Guimarães
  440431: "Bruno", // Bruno Saltor
  35694605: "Carlos Vinícius", // Carlos Vinícius
  481330: "Cédric", // Cédric Soares
  193706: "David Luiz", // David Luiz
  215322: "Denílson", // Denílson Pereira Neves
  15830968: "Diego Carlos", // Diego Carlos
  28363823: "Douglas Luiz", // Douglas Luiz
  988626: "Diouf", // El Hadji Diouf
  123479947: "Diouf", // El Hadji Malick Diouf
  117774884: "Kroupi", // Eli Junior Kroupi
  5370912: "Emerson", // Emerson Palmieri
  30123152: "Emerson", // Emerson Royal
  202569: "Emre", // Emre Belözoğlu
  309532: "Choupo-Moting", // Éric Maxim Choupo-Moting
  115332579: "Estêvão", // Estêvão Willian
  794628: "Felipe Anderson", // Felipe Anderson
  1839524: "Felipe", // Felipe Augusto de Almeida Monteiro
  973416: "Fernando", // Fernando Reges
  350547: "Filipe Luís", // Filipe Luís
  19708656: "Gabriel Jesus", // Gabriel Jesus
  25175970: "Gabriel", // Gabriel Magalhães
  14602686: "Gabriel", // Gabriel Paulista
  311335: "Gilberto", // Gilberto da Silva Melo
  190142: "Gilberto", // Gilberto Silva
  315653: "González", // Ignacio María González
  65030995: "Igor Jesus", // Igor Jesus
  25983385: "Igor", // Igor Julio
  312418: "Kaviedes", // Iván Kaviedes Toaquiza
  709585: "Fjørtoft", // Jan Åge Fjørtoft
  66828825: "van Hecke", // Jan Paul van Hecke
  513911: "Jesé", // Jesé Rodríguez
  223176: "Hasselbaink", // Jimmy Floyd Hasselbaink
  10311285: "Teixeira", // João Carlos Teixeira
  103312425: "João Gomes", // João Gomes
  6298271: "João Mário", // João Mário
  64005114: "João Pedro", // João Pedro
  170038: "Guðmundsson", // Jóhann Berg Guðmundsson
  2395802: "Guðmundsson", // Jóhann Birnir Guðmundsson
  189827: "Riise", // John Arne Riise
  203657: "Tomasson", // Jon Dahl Tomasson
  16840112: "Stanković", // Jon Gorenc Stanković
  3809871: "Hjelde", // Jon Olav Hjelde
  513874: "Crespo", // José Ángel Crespo
  18122940: "Pozo", // José Ángel Pozo
  276399: "Reyes", // José Antonio Reyes
  248890: "José Enrique", // José Enrique
  968361: "Iturbe", // Juan Manuel Iturbe
  310620: "Ángel", // Juan Pablo Ángel
  46502: "Verón", // Juan Sebastián Verón
  85872272: "Enciso", // Julio César Enciso
  318184: "Juninho", // Juninho Paulista
  3195361: "Kepa", // Kepa Arrizabalaga
  220593: "Lucas", // Lucas Leiva
  312886: "Lucas Moura", // Lucas Moura
  19051: "Diouf", // Mame Biram Diouf
  442838: "Alonso", // Marcos Alonso Mendoza
  166984: "Mikel", // Mikel John Obi
  213041: "Pedersen", // Morten Gamst Pedersen
  106625792: "González", // Nicolás González Iglesias
  18976: "Solskjær", // Ole Gunnar Solskjær
  277533: "Hernández", // Pablo Hernández Domínguez
  313753: "Diop", // Papa Bouba Diop
  104877690: "Sarr", // Pape Matar Sarr
  50603: "Park", // Park Ji-Sung
  189184: "Rafael", // Rafael Pereira da Silva
  17482506: "Rúnarsson", // Rúnar Alex Rúnarsson
  59255: "Sandro", // Sandro Raniere
  316926: "Castillo", // Segundo Castillo De Barberan
  261069: "Bjørnebye", // Stig Inge Bjørnebye
  375487: "Sun", // Sun Jihai
  17493: "Thiago", // Thiago Alcântara
  210453: "Thiago Silva", // Thiago Silva
  2637074: "Thievy", // Thievy Bifouma
  210944: "Tiago", // Tiago Mendes
  215944: "Flo", // Tore André Flo
  64747505: "Toti", // Toti Gomes
  2636232: "Soltvedt", // Trond Egil Soltvedt
  347045: "Tugay", // Tugay Kerimoğlu
  310199: "Tuncay", // Tuncay Şanlı
  353013: "de la Cruz", // Ulises Cruz
  122972260: "Konak", // Yunus Emre Konak
};

/** The short name for a Draft player: the exception if he has one, else the surname. */
export function shortName(id, label) {
  if (SHORT_NAME[id]) return SHORT_NAME[id];
  const w = label.split(' ');
  if (w.length < 2) return label;
  if (w.length === 2 && /^[A-Z][a-z]+-[a-z]+$/.test(w[1])) return w[0];
  return w.slice(1).join(' ');
}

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
