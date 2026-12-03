// Mystery Player photos, pass 3: whose picture a file is, from its records
// only, and the crop for a turned head (1 Dec 2026).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { faceCrop, headCrop, approvedPick, YAW_SHIFT, MIN_ROOM_SIDE, FACE_SHARE, HEAD_SHARE, HEAD_MID, HAIR_LIFT, HAIR_MAX, FACE_SHARE_MAX } from '../../src/lib/photoCrop.js';
import {
  wholeNames, namesWhole, nameCarriedOn, relativeIn, nameIndex, otherPlayerIn,
  subcategorySkip, identityDoubt, sameAsAny, eraOf, oneWordNameAlone,
} from '../../scripts/lib/mystery-photo-identity.mjs';
import reviewedFile from '../../src/data/mysteryPhotoReviewed.json';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const pool = [
  { id: 'Q1', name: 'Franck Ribéry', born: 1983 },
  { id: 'Q2', name: 'Raúl', born: 1977 },
  { id: 'Q3', name: 'Raúl Jiménez', born: 1991 },
  { id: 'Q4', name: 'Son Heung-min', born: 1992 },
  { id: 'Q5', name: 'Arjen Robben', born: 1984 },
  { id: 'Q6', name: 'Luis Suárez', born: 1987 },
];
const index = nameIndex(pool);
const byId = new Map(pool.map((p) => [p.id, p]));
const at = (id) => byId.get(id);

describe('a name counts only whole', () => {
  it('a family name alone is not enough, accents do not matter', () => {
    const n = wholeNames(at('Q1'), 'Franck Ribéry');
    expect(namesWhole('Franck Ribery 2019 (cropped)', n)).toBe(true);
    expect(namesWhole('Ribéry 2019', n)).toBe(false);
  });
  it('his own category\'s title counts when it is two words or more', () => {
    expect(wholeNames({ name: 'Heung-min Son' }, 'Son Heung-min')).toEqual(['heung min son', 'son heung min']);
    expect(wholeNames({ name: 'Raúl' }, 'Raúl (footballer)')).toEqual(['raul']);
  });
  it('a name carried on, or a relative, is someone else', () => {
    const n = wholeNames(at('Q1'), 'Franck Ribéry');
    expect(nameCarriedOn('Franck Ribéry Jr. in training', n)).toBe(true);
    expect(nameCarriedOn('Franck Ribéry in training', n)).toBe(false);
    expect(relativeIn('Franck Ribéry and his brother', n)).toBe('brother');
    // Son Heung-min is not a relative, nor are the French and Spanish "son".
    expect(relativeIn('Son Heung-min 2018', wholeNames(at('Q4'), 'Son Heung-min'))).toBe(null);
    expect(relativeIn('Franck Ribéry et son club', n)).toBe(null);
  });
  it('a one-word name is not found inside another player\'s', () => {
    expect(otherPlayerIn('Raúl Jiménez 2018', at('Q2'), wholeNames(at('Q2'), 'Raúl'), index)).toBe('raul jimenez');
    expect(otherPlayerIn('Raúl 2009', at('Q2'), wholeNames(at('Q2'), 'Raúl'), index)).toBe(null);
  });
});

describe('which subcategories are looked into', () => {
  const skip = (sub, id = 'Q1', cat = 'Franck Ribéry') => subcategorySkip(sub, at(id), cat, wholeNames(at(id), cat), index);
  it('a year, a club, a place or a portrait group that names him whole', () => {
    for (const s of ['Franck Ribéry in 2018', 'Franck Ribéry with FC Bayern Munich', 'Franck Ribéry by year', 'Portrait photographs of Franck Ribéry', 'Franck Ribéry at UEFA Euro 2012']) expect(skip(s), s).toBe(null);
  });
  it('never one that does not name him, or is about someone or something else', () => {
    for (const s of ['FC Bayern Munich in 2018', 'Ribéry in 2018', 'Franck Ribéry with Arjen Robben', 'Franck Ribéry and friends', 'Statues of Franck Ribéry', 'Murals of Franck Ribéry',
      'Fans of Franck Ribéry', 'Franck Ribéry with fans', 'Franck Ribéry shirts', 'Signatures of Franck Ribéry', 'Franck Ribéry with his children', 'Franck Ribéry Jr. in 2030', 'Franck Ribéry Stadium',
      'Franck Ribéry in the 2013 Champions League final', 'Teams of Franck Ribéry', 'Franck Ribéry with people', 'Franck Ribéry with politicians', 'Franck Ribéry foundation']) expect(skip(s), s).not.toBe(null);
  });
  it('a bracket must match: the bracket is there because others share the name', () => {
    const cat = 'Luis Suárez (footballer, born 1987)';
    expect(skip('Luis Suárez (footballer, born 1987) in 2014', 'Q6', cat)).toBe(null);
    expect(skip('Luis Suárez in 2014', 'Q6', cat)).not.toBe(null);
    expect(skip('Luis Suárez (footballer, born 1935) in 1960', 'Q6', cat)).not.toBe(null);
    expect(skip('Raúl Jiménez in 2018', 'Q2', 'Raúl')).not.toBe(null);
  });
});

describe('what a file\'s own text leaves in doubt', () => {
  const ctx = (over = {}) => ({ player: at('Q1'), category: 'Franck Ribéry', names: wholeNames(at('Q1'), 'Franck Ribéry'), index, byId, careers: { c: [], p: {} }, paths: [['Franck Ribéry', 'Franck Ribéry in 2018']], direct: false, ...over });
  const file = (over = {}) => ({ file: 'Franck Ribery 2018.jpg', object: '', desc: '', date: '2018-05-01', cats: ['Franck Ribéry in 2018'], ...over });
  it('passes a file that names him, dated as its subcategory says', () => {
    expect(identityDoubt(file(), ctx())).toBe(null);
  });
  it('another player in the description or the categories, a namesake\'s category, no date, or dates that disagree', () => {
    expect(identityDoubt(file({ desc: 'Franck Ribéry and Arjen Robben' }), ctx()).step).toBe('its text names another player');
    expect(identityDoubt(file({ cats: ['Arjen Robben in 2018'] }), ctx()).step).toBe("also in another person's category");
    expect(identityDoubt(file({ cats: ['Franck Ribéry (politician)'] }), ctx()).step).toBe("also in another person's category");
    expect(identityDoubt(file({ cats: ['Franck Ribéry (politician)'] }), ctx({ isP18: true, direct: true }))).toBe(null);
    expect(identityDoubt(file({ cats: ['Arjen Robben'] }), ctx({ isP18: true, direct: true })).step).toBe("also in another person's category");
    expect(identityDoubt(file({ date: '' }), ctx({ paths: [['Franck Ribéry', 'Franck Ribéry with Bayern']] })).step).toBe('subcategory file with no date to check');
    expect(identityDoubt(file({ date: '2010-01-01' }), ctx()).step).toBe("its date and its subcategory's year disagree");
  });
  it('one photograph under two names is one photograph', () => {
    expect(sameAsAny('Franck Ribery 2019.jpg', ['Franck Ribery 2019 (cropped).jpg'])).toBeTruthy();
    expect(sameAsAny('Juan Mata (55649266514).jpg', ['Mata again (55649266514) (cropped).jpg'])).toBeTruthy();
    expect(sameAsAny('James Milner 24012026 (1).jpg', ['James Milner 24012026 (2).jpg'])).toBe(null);
  });
});

describe('the order: players young fans know first', () => {
  const careers = { c: ['A', 'B'], p: { P1: [[0, 2010, 2018], [1, 2018, null]], P2: [[0, 2005, 2016]], P3: [[0, 1995, 2008]], P4: [[0, 2000, 2010], [1, 2016, null]] } };
  it('playing now, then stopped in 2015 or later, then everyone else', () => {
    expect(eraOf({ id: 'P1', born: 1990 }, careers)).toBe(0);
    expect(eraOf({ id: 'P2', born: 1986 }, careers)).toBe(1);
    expect(eraOf({ id: 'P3', born: 1975 }, careers)).toBe(2);
    // Born before 1985 with a spell that has no end on file: by the year it began.
    expect(eraOf({ id: 'P4', born: 1980 }, careers)).toBe(1);
    expect(eraOf({ id: 'none', born: 1995 }, careers)).toBe(2);
  });
});

describe('what goes out names nobody', () => {
  // Pass 3 now identifies itself as Wikimedia asks, with the project's contact
  // URL (asked for by Ball IQ HQ for the owner, 2 Dec 2026), the same as the
  // cloud candidate list: still no person's name or email, and nothing from the environment.
  it('pass 3 sends the project User-Agent with no person in it, and the shared reader has none of its own', () => {
    const src = readFileSync('scripts/mystery-photo-pass3.mjs', 'utf8');
    expect(src).toContain("const USER_AGENT = 'BallIQ-photo-candidates/1.0 (+https://balliq.app)';");
    expect(src).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+|mailto:|process\.env\.[A-Z_]*(KEY|TOKEN|SECRET|AGENT)/);
    expect(readFileSync('scripts/lib/mystery-photo-rules.mjs', 'utf8')).not.toMatch(/balliq|BallIQ/);
  });
});

describe('headCrop: a turned head is centred on the head, not the face box', () => {
  const img = { w: 3000, h: 4000 }, face = { x: 0.4, y: 0.3, w: 0.2, h: 0.15 };
  it('is faceCrop, number for number, when the head is straight', () => {
    for (const f of [face, { x: 0.05, y: 0.06, w: 0.2, h: 0.15 }, { x: 0.4, y: 0, w: 0.2, h: 0.1 }, { x: 0.1, y: 0.1, w: 0.8, h: 0.6 }]) expect(headCrop(f, img, 0)).toEqual(faceCrop(f, img));
  });
  it('moves by half a face width times sin(yaw): left for a positive yaw, right for a negative one', () => {
    const o = faceCrop(face, img);
    for (const yaw of [-35, -15, 15, 35]) expect(headCrop(face, img, yaw).left - o.left).toBeCloseTo(YAW_SHIFT * 600 * Math.sin((yaw * Math.PI) / 180), -0.5);
    expect(headCrop(face, img, 30).left).toBeLessThan(o.left);
    expect(headCrop(face, img, 30).side).toBe(o.side);
  });
  it('keeps the head inside the picture with its room, or refuses; no yaw, no crop', () => {
    expect(headCrop({ x: 0.02, y: 0.3, w: 0.2, h: 0.15 }, img, 35)).toMatchObject({ ok: false, reason: 'face at the side edge' });
    expect(headCrop(face, img, undefined)).toMatchObject({ ok: false, reason: 'no yaw' });
    const c = headCrop({ x: 0.1, y: 0.3, w: 0.2, h: 0.15 }, img, 20);
    expect(c.left).toBeGreaterThanOrEqual(0);
    const fw = 600, headLeft = 300 + YAW_SHIFT * fw * Math.sin((20 * Math.PI) / 180);
    expect((headLeft - c.left) / fw).toBeGreaterThanOrEqual(MIN_ROOM_SIDE - 0.01);
  });
  // The five crops the owner approved by hand on 1 Dec 2026: [file's width and
  // height, face box, yaw, his crop's x and s]. His were a rough trial, 16%
  // tighter, whose shift was cut short; the head must still sit in about the
  // same place from left to right.
  it('agrees with the owner\'s own five crops, left to right', () => {
    const FIVE = read('tests/unit/fixtures/mystery-owner-crops.json');
    expect(FIVE.length).toBe(5);
    for (const p of FIVE) {
      const c = headCrop(p.face, { w: p.w, h: p.h }, p.yaw);
      const place = (k) => (p.face.x + p.face.w / 2 - k.x) / k.s;
      expect(c.ok, p.id).toBe(true);
      expect(Math.abs(place(c) - place(p.owner)), p.id).toBeLessThan(0.03);
    }
  });
});

describe('headCrop with the head top: the whole head, hair included, sets the crop', () => {
  // A 600 x 600 px face box in a 3000 x 4000 picture; its top at 1200 px.
  const img = { w: 3000, h: 4000 }, face = { x: 0.4, y: 0.3, w: 0.2, h: 0.15 };
  const top = (hair) => (1200 - hair * 600) / 4000;
  const head = (c, hair) => { const t = 1200 - hair * 600, b = 1800; return { share: (b - t) / c.side, mid: ((t + b) / 2 - c.top) / c.side }; };
  it('is the old crop, number for number, with no head top', () => {
    for (const yaw of [0, 20, -30]) for (const headTop of [null, undefined, NaN]) expect(headCrop(face, img, yaw, { headTop })).toEqual(headCrop(face, img, yaw));
  });
  it('makes the whole head HEAD_SHARE of the circle, its middle HEAD_MID of the way down', () => {
    for (const hair of [0.3, 0.4, 0.5]) {
      const c = headCrop(face, img, 0, { headTop: top(hair) });
      expect(c.ok).toBe(true);
      expect(head(c, hair).share).toBeCloseTo(HEAD_SHARE, 2);
      expect(head(c, hair).mid).toBeCloseTo(HEAD_MID, 2);
    }
  });
  it('counts no less hair than HAIR_LIFT and no more than HAIR_MAX', () => {
    const bald = headCrop(face, img, 0, { headTop: top(0.05) }), lift = headCrop(face, img, 0, { headTop: top(HAIR_LIFT) });
    expect(bald).toEqual(lift);
    const tall = headCrop(face, img, 0, { headTop: top(1.2) }), most = headCrop(face, img, 0, { headTop: top(HAIR_MAX) });
    expect(tall).toEqual(most);
  });
  it('never lets the face fill more than FACE_SHARE_MAX of the circle', () => {
    const wide = { x: 0.3, y: 0.3, w: 0.3, h: 0.15 };
    const c = headCrop(wide, img, 0, { headTop: top(HAIR_LIFT) });
    expect(c.ok).toBe(true);
    expect(900 / c.side).toBeCloseTo(FACE_SHARE_MAX, 2);
  });
  it('still keeps the head inside the picture, or refuses', () => {
    const c = headCrop({ x: 0.4, y: 0.05, w: 0.2, h: 0.15 }, img, 0, { headTop: 0.01 });
    if (c.ok) expect(c.top).toBeGreaterThanOrEqual(0);
    const small = headCrop({ x: 0.3, y: 0.3, w: 0.4, h: 0.3 }, { w: 1000, h: 1000 }, 0, { headTop: 0.1 });
    if (small.ok) expect(small.side).toBeLessThanOrEqual(1000);
  });
});

describe('no approved crop moves', () => {
  it('faceCrop still gives every approved crop, number for number, unless the crop itself says who else made it', () => {
    const picks = read('scripts/_mystery-photo-picks.json');
    let byRule = 0; const marked = [];
    for (const [id, r] of Object.entries(reviewedFile.ids || {})) {
      const v = approvedPick(id, r, picks);
      expect(v, id).toBeTruthy();
      // A crop by hand, or by headCrop, carries crop.by and is frozen as it is.
      if (v.crop.by) { marked.push(id); continue; }
      const c = faceCrop(v.face, { w: v.w, h: v.h });
      expect([c.x, c.y, c.s], id).toEqual([r.crop.x, r.crop.y, r.crop.s]);
      byRule++;
    }
    expect(byRule + marked.length).toBe(Object.keys(reviewedFile.ids || {}).length);
    expect(byRule).toBeGreaterThanOrEqual(186);
    expect(FACE_SHARE).toBe(0.42);
  });
});

describe('oneWordNameAlone: a one-word name found outside his category', () => {
  const safe = new Set(['red', 'bulls', 'v', 'san', 'diego', 'brazil', 'chelsea', 'october', 'fc', 'scores', 'at']);
  it('rejects another player who shares the one word', () => {
    expect(oneWordNameAlone('Oscar Verhoeven Red Bulls v San Diego 10 October 2026-069', ['oscar'], safe)).toBe(false);
    expect(oneWordNameAlone('Devin Padelford Oscar Verhoeven Red Bulls v San Diego', ['oscar'], safe)).toBe(false);
    expect(oneWordNameAlone('Kristen Edmonds Marta', ['marta'], safe)).toBe(false);
    expect(oneWordNameAlone('Fabinho F7 VR', ['fabinho'], safe)).toBe(false);
  });
  it('keeps the name alone, or beside a number, a nation, his club or a football word', () => {
    expect(oneWordNameAlone('Oscar', ['oscar'], safe)).toBe(true);
    expect(oneWordNameAlone('Oscar 2014', ['oscar'], safe)).toBe(true);
    expect(oneWordNameAlone('Oscar Brazil v Chelsea', ['oscar'], safe)).toBe(true);
    expect(oneWordNameAlone('Marta scores at 2010 WPS Championship 1', ['marta'], safe)).toBe(true);
  });
  it('lets a name of two words or more through as namesWhole does, and needs the name at all', () => {
    expect(oneWordNameAlone('Kevin De Bruyne Belgium v USA 6 July 2026-034', ['kevin de bruyne'], safe)).toBe(true);
    expect(oneWordNameAlone('Rafael Leao 2026', ['oscar'], safe)).toBe(false);
  });
});
