import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { softHyphens, softLabel, pitchName, PITCH_SHORT, shortName, SHORT_NAME } from '../../src/lib/draftNames.js';

const shown = (s) => s.replace(/­/g, '·');

describe('the finished Draft pitch names (design session, 2 Dec 2026)', () => {
  it('long words get soft hyphens at syllables, three letters a side at least', () => {
    expect(shown(softHyphens('Williamson'))).toBe('Wil·liam·son');
    expect(shown(softHyphens('Papastathopoulos'))).toBe('Papa·sta·tho·pou·los');
    expect(shown(softHyphens('Schweinsteiger'))).toBe('Schwein·stei·ger');
    expect(shown(softHyphens('Pavlyuchenko'))).toBe('Pav·lyu·chenko');
    for (const w of ['Williamson', 'Papastathopoulos', 'Gudmundsson', 'Aubameyang']) {
      for (const piece of softHyphens(w).split('­')) expect(piece.length).toBeGreaterThanOrEqual(3);
    }
  });
  it('short words and real hyphens are left alone', () => {
    expect(softHyphens('Kane')).toBe('Kane');
    expect(shown(softLabel('Alexander-Arnold'))).toBe('Ale·xan·der-Arnold');
    expect(softLabel('van Dijk')).toBe('van Dijk');
  });
  it('a short name only for the players the ruling named; everyone else keeps the label', () => {
    expect(Object.keys(PITCH_SHORT).length).toBe(9);
    expect(pitchName(216142, 'Rodrigo Dias da Costa')).toBe('Alex');
    expect(shown(pitchName(223176, 'Floyd Hasselbaink'))).toBe('Has·sel·baink');
    expect(shown(pitchName(27569376, 'Alexander-Arnold'))).toBe('Ale·xan·der-Arnold');
    // every id in the list is a real player in the Draft data
    const raw = JSON.parse(readFileSync(new URL('../../src/data/draftSquads.json', import.meta.url), 'utf8'));
    const ids = new Set(raw.squads.flatMap((s) => s[10].map((r) => String(r[0]))));
    for (const id of Object.keys(PITCH_SHORT)) expect(ids.has(id), id).toBe(true);
  });
  it('the short name is the team-sheet name (3 Dec 2026): two given names, one-name players, Korean family names', () => {
    expect(shortName(18976, 'Ole Gunnar Solskjær')).toBe('Solskjær');
    expect(shortName(166984, 'Mikel John Obi')).toBe('Mikel');
    expect(shortName(50603, 'Park Ji-Sung')).toBe('Park');
    expect(shortName(439722, 'Son Heung-min')).toBe('Son');
    expect(shortName(0, 'Trent Alexander-Arnold')).toBe('Alexander-Arnold');
    expect(shortName(0, 'Virgil van Dijk')).toBe('van Dijk');
    expect(shortName(0, 'Fabinho')).toBe('Fabinho');
    expect(shortName(0, 'Jørgen Strand Larsen')).toBe('Strand Larsen');
  });
  it('every exception is a real Draft player, and its name comes from his own label (two named exceptions)', () => {
    const raw = JSON.parse(readFileSync(new URL('../../src/data/draftSquads.json', import.meta.url), 'utf8'));
    const label = new Map(raw.squads.flatMap((s) => s[10].map((r) => [String(r[0]), r[1]])));
    const fold = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const OWN_NAME_ELSEWHERE = new Set(['de la Cruz', 'Brereton Díaz']); // Ulises de la Cruz; Ben Brereton Díaz since 2021
    for (const [id, short] of Object.entries(SHORT_NAME)) {
      expect(label.has(id), id).toBe(true);
      if (!OWN_NAME_ELSEWHERE.has(short)) expect(fold(label.get(id)).includes(fold(short)), `${label.get(id)} -> ${short}`).toBe(true);
    }
  });
});
