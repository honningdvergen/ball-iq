// Mystery Player photos come from Ball IQ's own hosting first (4 Dec 2026):
// public/mystery-faces/, served by Vercel and bundled inside the native apps,
// with the Commons thumbnail as the fallback, then the shirt. A newly approved
// photo cannot ship without its copy: run scripts/host-mystery-photos.mjs
// after scripts/build-mystery-photo-lean.mjs.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync, statSync } from 'fs';
import { photoView, hostedFile, hostedPx, HOSTED_DIR, LIST_PX, HERO_PX } from '../../src/lib/photoCrop.js';
import lean from '../../src/data/mysteryPhotoLean.json';

const DIR = `public/${HOSTED_DIR}`;

/** The pixel size of a webp file (VP8, VP8L or VP8X), read from its header. */
function webpSize(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 }; }
  if (kind === 'VP8X') return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 };
  return null;
}

describe('every approved photo has our own copy', () => {
  const entries = Object.entries(lean);

  it('every lean entry names its copy, and the name matches its picture and crop', () => {
    expect(entries.length).toBeGreaterThan(800);
    for (const [id, e] of entries) expect(e.f, `${id}: run scripts/build-mystery-photo-lean.mjs`).toBe(hostedFile(id, e));
  });

  it('every copy exists, is a square webp at three times the size drawn, and is small', () => {
    for (const [id, e] of entries) {
      const path = `${DIR}/${e.f}`;
      expect(existsSync(path), `${id}: ${path} is missing; run scripts/host-mystery-photos.mjs`).toBe(true);
      const buf = readFileSync(path);
      const size = webpSize(buf);
      expect(size, `${id}: not a webp`).toBeTruthy();
      expect(size, id).toEqual({ w: hostedPx(e), h: hostedPx(e) });
      expect(statSync(path).size, `${id}: over 40 KB`).toBeLessThan(40 * 1024);
    }
  });

  it('the folder holds nothing the lean file does not use', () => {
    const used = new Set(entries.map(([, e]) => e.f));
    for (const f of readdirSync(DIR)) expect(used.has(f), `${f} is not used; run scripts/host-mystery-photos.mjs to remove it`).toBe(true);
  });

  it('the screen draws our copy first, with the Commons thumbnail as its fallback', () => {
    for (const [id, e] of entries) {
      const v = photoView(e, LIST_PX);
      expect(v.src, id).toBe(`/${HOSTED_DIR}/${e.f}`);
      expect(v.box, id).toEqual({ width: LIST_PX, height: LIST_PX, left: 0, top: 0 });
      expect(v.fallback.src, id).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
      if (e.hero > 0) expect(photoView(e, HERO_PX).src, id).toBe(`/${HOSTED_DIR}/${e.f}`);
      else expect(photoView(e, HERO_PX), id).toBe(null);
    }
  });

  it('the credits still name the original Commons file, author and licence', () => {
    for (const [id, e] of entries) {
      expect(e.pg, id).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(e.l, id).toBeTruthy();
    }
  });

  it('the native app keeps the folder (the flags were lost this way in builds 194 to 199)', () => {
    const prune = readFileSync('scripts/prune-native-web-assets.mjs', 'utf8');
    const keep = new Set([...prune.match(/const KEEP_EXACT = new Set\(\[([\s\S]*?)\]\)/)[1].matchAll(/^\s*'([^']+)'/gm)].map((m) => m[1]));
    expect(keep.has(HOSTED_DIR)).toBe(true);
  });
});

describe('hostedFile', () => {
  const e = { u: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/X.jpg?utm_source=x', w: 2000, h: 3000, x: 0.25, y: 0.1, s: 0.5, hero: 960, list: 500 };
  it('is stable, ignores the query string, and changes with the picture, the crop or the size', () => {
    expect(hostedFile('Q1', e)).toMatch(/^Q1-[0-9a-f]{8}\.webp$/);
    expect(hostedFile('Q1', { ...e, u: e.u.split('?')[0] })).toBe(hostedFile('Q1', e));
    expect(hostedFile('Q1', { ...e, x: 0.26 })).not.toBe(hostedFile('Q1', e));
    expect(hostedFile('Q1', { ...e, u: e.u.replace('X.jpg', 'Y.jpg') })).not.toBe(hostedFile('Q1', e));
    expect(hostedFile('Q1', { ...e, hero: 0 })).not.toBe(hostedFile('Q1', e));
    expect(hostedPx(e)).toBe(312);
    expect(hostedPx({ ...e, hero: 0 })).toBe(156);
  });
});
