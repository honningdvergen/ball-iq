import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { softHyphens, softLabel, pitchName, PITCH_SHORT } from '../../src/lib/draftNames.js';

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
});
