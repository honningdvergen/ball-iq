// mystery-photo-draw.mjs — cutting the square crop and drawing contact sheets,
// shared by mystery-photo-sheets.mjs and mystery-photo-pass3.mjs (moved out of
// the sheets script word for word, 1 Dec 2026).
import sharp from 'sharp';

/** The square crop of pick `v` out of the fetched picture, `px` across or less, never upscaled. */
export async function cutCrop(raw, v, px) {
  // Upright first (an original with an EXIF turn), as Commons' own thumbnails are.
  const buf = await sharp(raw).rotate().toBuffer();
  const m = await sharp(buf).metadata();
  const k = m.width / v.w;
  const reg = { left: Math.round(v.crop.x * v.w * k), top: Math.round(v.crop.y * v.h * k), width: Math.round(v.crop.s * v.w * k) };
  reg.height = reg.width;
  reg.width = Math.min(reg.width, m.width - reg.left); reg.height = Math.min(reg.height, m.height - reg.top, reg.width); reg.width = reg.height;
  const out = Math.min(px, reg.width);
  const jpg = await sharp(buf).extract(reg).resize(out, out).jpeg({ quality: 88 }).toBuffer();
  return { buf: jpg, px: out };
}

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export async function sheet(items, px, file, title) {
  const COLS = 10, cell = px + 28, labelH = 46, W = COLS * cell + 20;
  const rows = Math.ceil(items.length / COLS);
  const H = 44 + rows * (cell + labelH);
  const mask = Buffer.from(`<svg width="${px}" height="${px}"><circle cx="${px / 2}" cy="${px / 2}" r="${px / 2}" fill="#fff"/></svg>`);
  const comps = [{ input: Buffer.from(`<svg width="${W}" height="40"><text x="12" y="27" font-size="18" font-family="Helvetica" font-weight="bold">${esc(title)}</text></svg>`), left: 0, top: 0 }];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const x = 10 + (i % COLS) * cell + 14, y = 44 + Math.floor(i / COLS) * (cell + labelH);
    if (it.buf) {
      const round = await sharp(it.buf).resize(px, px).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
      comps.push({ input: round, left: x, top: y });
    } else {
      comps.push({ input: Buffer.from(`<svg width="${px}" height="${px}"><circle cx="${px / 2}" cy="${px / 2}" r="${px / 2 - 1}" fill="#ccc"/><text x="${px / 2}" y="${px / 2 + 4}" font-size="11" text-anchor="middle" font-family="Helvetica">${esc(it.why || 'no photo')}</text></svg>`), left: x, top: y });
    }
    const lines = [it.name.slice(0, 24), it.id, (it.flags || '').slice(0, 30)];
    comps.push({ input: Buffer.from(`<svg width="${cell}" height="${labelH}">${lines.map((l, k) => `<text x="0" y="${12 + k * 13}" font-size="${k ? 10 : 11}" font-family="Helvetica" fill="${k === 2 ? '#b00' : '#111'}">${esc(l)}</text>`).join('')}</svg>`), left: x - 10, top: y + px + 3 });
  }
  await sharp({ create: { width: W, height: H, channels: 3, background: '#f4f4f4' } }).composite(comps).jpeg({ quality: 86 }).toFile(file);
}
