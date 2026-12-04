// No English string joins two thoughts with a spaced long dash (round 11, 4 Dec 2026).
//
// 152 English values did, in every kind of copy: printed lines, names read
// aloud, share texts and push bodies. The house rule is plain short sentences,
// so they now take a full stop and a capital, a colon before a list, a middle
// dot in a share header, or brackets ("(was 5)"). Ranges and scores keep their
// en dash (U+2013), which this test does not look at.
//
// The Privacy page body keeps its dashes on purpose, and it is not in these
// tables (screens/PrivacyScreen.jsx holds it), so nothing here is exempt.
//
// The character is written as an escape so this file holds none itself.
import { describe, it, expect } from 'vitest';

const en = (await import('../../src/i18n/en.js')).default;
const enHome = (await import('../../src/i18n/en.home.js')).default;

const SPACED_LONG_DASH = /\s\u2014|\u2014\s/;
const offenders = (table) => Object.entries(table)
  .filter(([, v]) => typeof v === 'string' && SPACED_LONG_DASH.test(v))
  .map(([k, v]) => `${k}: ${v}`);

describe('English copy has no spaced long dash', () => {
  it('the rule catches one (mutation check)', () => {
    expect(offenders({ 'x.y': 'One thing \u2014 another' })).toEqual(['x.y: One thing \u2014 another']);
    expect(offenders({ 'x.y': '1\u20132 and {f}\u2013{a}' })).toEqual([]);
  });
  it('en.js', () => {
    expect(offenders(en), 'use a full stop, a colon before a list, or a middle dot in a share header').toEqual([]);
  });
  it('en.home.js, the copy Home prints before en.js arrives', () => {
    expect(offenders(enHome), 'use a full stop, a colon before a list, or a middle dot in a share header').toEqual([]);
  });
});
