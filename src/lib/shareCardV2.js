// Share cards, second design (23 Oct 2026), for the daily modes.
//
// WHY A SECOND DESIGN. The first cards were drawn on a 390×600 canvas, so in a
// chat thumbnail their type came out a few pixels tall (Alex, testing in
// Messages and Snapchat: "horrendous"). Research brief, the same day: the
// result cards that spread (Wrapped, Sofascore screenshots, FUT, Wordle) lead
// with ONE big number, add one line worth bragging about, show the path without
// the answer, and are built for a 9:16 story while keeping everything that
// matters inside the middle square, which is what a chat crop keeps.
//
// The spec, on a 1080×1920 canvas:
//   - nothing smaller than 36 px, and bold weights only (compression eats thin);
//   - the hero, the brag line and the path between y 420 and 1500;
//   - near-black ground with one accent: the mode's own colour;
//   - the Q and "Ball IQ" small at the top, the address small at the foot;
//   - spoiler-free: no player, no club, no answer.
import { tint } from './colourMath.js';
import { huntLayout, shareWords } from './mysteryShare.js';
import { HEAT_STOPS } from './mysteryHeat.js';

const W = 1080, H = 1920, CX = W / 2;
const BG = '#101318';
const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function load(url) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    setTimeout(() => res(null), 1500);
    im.src = url;
  });
}
function text(ctx, s, x, y, size, weight, color, align = 'center') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

// The hero: a big figure with an optional smaller tail ("9" + "/10"), centred
// as one word.
function hero(ctx, big, tail, y, color) {
  // 280, not 400 (Alex, 23 Oct: "the 9 is like so big"): the number leads, it
  // does not shout.
  ctx.font = `900 280px ${FONT}`;
  const bw = ctx.measureText(big).width;
  ctx.font = `800 104px ${FONT}`;
  const tw = tail ? ctx.measureText(tail).width + 12 : 0;
  const x0 = CX - (bw + tw) / 2;
  text(ctx, big, x0, y, 280, 900, color, 'left');
  if (tail) text(ctx, tail, x0 + bw + 12, y, 104, 800, '#8E94A8', 'left');
}

// One green and one amber on every card (critic, 23 Oct: five near-greens and
// two ambers across the set read as a rendering error).
const GREEN = '#7BE04A', AMBER = '#F5B82E', DARK = '#262A35', LOSS = '#E5484D';
const tick = (ctx, x, y, s, color) => {
  ctx.strokeStyle = color; ctx.lineWidth = s * 0.14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - s * 0.28, y + s * 0.02); ctx.lineTo(x - s * 0.06, y + s * 0.24); ctx.lineTo(x + s * 0.3, y - s * 0.22); ctx.stroke();
};
// Rows of tiles, each row centred on its own so a short last row sits in the
// middle instead of hanging off the left.
function tiles(ctx, items, { cols, tile, gap, top, bottom = 1400, radius = 14, draw }) {
  const rows = Math.ceil(items.length / cols);
  const h = rows * tile + (rows - 1) * gap;
  const y0 = top + Math.max(0, (bottom - top - h) / 2);
  for (let r = 0; r < rows; r++) {
    const row = items.slice(r * cols, (r + 1) * cols);
    const x0 = CX - (row.length * tile + (row.length - 1) * gap) / 2;
    row.forEach((it, i) => draw(it, x0 + i * (tile + gap), y0 + r * (tile + gap), tile, radius, r * cols + i));
  }
}
const fill = (ctx, color) => (it, x, y, t, rad) => { ctx.fillStyle = color(it); rr(ctx, x, y, t, t, rad); ctx.fill(); };

// Each mode: its colour, its header, what the hero says, a brag line that only
// ever brags (critic: "4 below par" and "1 hint used" are confessions, not
// something anyone posts), a quiet second line, and the path drawing in the
// band between y 1000 and 1400.
// A tally: `total` tiles, the first `n` lit. It is a COUNT, not the order the
// answers came in (the quiz card has no per-question record), so it is drawn
// as a filled row, the way a scoreboard counts.
function tally(ctx, n, total, color) {
  const cols = total <= 10 ? total : Math.ceil(total / 2);
  const tile = total <= 10 ? 76 : 60, gap = total <= 10 ? 14 : 12;
  tiles(ctx, Array.from({ length: total }, (_, i) => i < n), { cols, tile, gap, top: 1000, bottom: 1390, radius: 16, draw: fill(ctx, (on) => (on ? color : DARK)) });
}

const MODES = {
  // Every quiz result: Daily 7, Classic, club and league quizzes, Survival,
  // True or False, Legends, Chaos. The eyebrow is the quiz's own name
  // ("ARSENAL QUIZ", "DAILY 7"), which is the thing people share it for.
  standard: {
    acc: '#8AE042', name: 'QUIZ', path_: 'play',
    nameOf: (d) => String(d.modeLabel || 'Quiz').toUpperCase(),
    accOf: (d) => (d.mode === 'daily' ? '#FFC107' : '#8AE042'),
    hero: (d) => [String(d.score ?? 0), `/${d.total ?? 10}`],
    label: () => 'correct',
    brag: (d) => (d.total && d.score === d.total ? 'Perfect score' : d.streak > 1 ? `🔥 ${d.streak}-day streak` : d.total && d.score / d.total >= 0.8 ? 'Top marks' : ''),
    path(ctx, d, acc) { tally(ctx, Number(d.score) || 0, Math.min(20, Number(d.total) || 10), acc); },
  },
  hotstreak: {
    acc: '#FF8A3D', name: 'HOT STREAK', path_: 'play',
    hero: (d) => [String(d.score ?? 0), ''],
    label: () => 'right in a row',
    brag: (d) => (d.score >= 20 ? 'On fire' : d.score >= 10 ? 'Double figures' : ''),
    path(ctx, d, acc) { const n = Math.min(30, Number(d.score) || 0); if (n) tally(ctx, n, n, acc); },
  },
  stadiums: {
    acc: '#5EC8B8', name: 'STADIUMS', path_: 'play',
    hero: (d) => [String(d.solved ?? 0), `/${d.total ?? 0}`],
    label: () => 'grounds named',
    brag: (d) => (d.gaveUp ? '' : d.hints === 0 ? 'No hints needed' : `${d.hints} ${d.hints === 1 ? 'hint' : 'hints'}`),
    sub: (d) => d.league || '',
    path(ctx, d, acc) { tally(ctx, Number(d.solved) || 0, Math.min(24, Number(d.total) || 0), acc); },
  },
  footle: {
    acc: '#8AE042', name: 'FOOTLE', path_: 'footle',
    hero: (d) => (d.failed ? ['X', '/6'] : [String(d.score), '/6']),
    label: (d) => (d.failed ? 'not today' : d.score === 1 ? 'first guess' : 'guesses'),
    brag: (d) => (d.streak > 1 ? `🔥 ${d.streak}-day streak` : d.score === 1 ? 'First time of asking' : d.hard ? 'Hard mode' : ''),
    path(ctx, d) {
      const g = Array.isArray(d.grades) ? d.grades : [];
      const cols = g[0]?.length || 5;
      const col = { green: GREEN, yellow: AMBER, grey: DARK };
      // Six rows still have to read as tiles, not as a striped bar: the band
      // is taller for Footle and the gap tightens as rows are added.
      const rows = Math.max(1, g.length), gap = rows > 4 ? 12 : 16;
      tiles(ctx, g.flat(), { cols, tile: Math.min(104, Math.floor((430 - (rows - 1) * gap) / rows)), gap, top: 960, bottom: 1390, radius: rows > 4 ? 14 : 18, draw: fill(ctx, (c) => col[c] || DARK) });
    },
  },
  draft: {
    acc: '#FF8FB8', name: 'DRAFT', path_: 'draft',
    hero: (d) => [String(d.pts ?? 0), ''],
    label: () => 'points',
    // Par is what this board scores if you take the most-used man from every
    // spin, with the same luck; the game's info panel says so. On the card it
    // is golf's word and nothing more: "the obvious picks scored 66" read as a
    // dig (Alex, 23 Oct).
    brag: (d) => {
      if (d.par != null && d.pts > d.par) return `Beat par by ${d.pts - d.par}`;
      if (d.par != null && d.pts === d.par) return 'Level with par';
      return d.streak > 1 ? `🔥 ${d.streak}-day streak` : `Won ${d.w} · Drew ${d.d} · Lost ${d.l}`;
    },
    sub: (d) => {
      const wdl = `Won ${d.w} · Drew ${d.d} · Lost ${d.l}`;
      if (d.par == null) return wdl;
      return d.pts >= d.par ? `Par ${d.par} · ${wdl}` : `Par ${d.par}`;
    },
    path(ctx, d) {
      // The season as a strip: two rows of nineteen, in the order played.
      const col = { w: GREEN, d: '#555B6E', l: LOSS };
      tiles(ctx, Array.isArray(d.matches) ? d.matches : [], { cols: 19, tile: 46, gap: 6, top: 1040, bottom: 1360, radius: 9, draw: fill(ctx, (r) => col[r] || col.d) });
    },
  },
  top10: {
    acc: '#FF9B7A', name: 'TOP 10', path_: 'top10',
    hero: (d) => [String((d.found || []).filter(Boolean).length), `/${(d.found || []).length || 10}`],
    label: () => 'found',
    brag: (d) => {
      const all = (d.found || []).length > 0 && (d.found || []).every(Boolean);
      const h = Number(d.hints) || 0, l = Number(d.lives) || 0;
      if (all) return h ? 'All ten' : l === 3 ? 'All ten, not a life lost' : 'All ten, no hints';
      if (!h) return 'No hints needed';
      return d.streak > 1 ? `🔥 ${d.streak}-day streak` : '';
    },
    sub: (d) => d.title || '',
    path(ctx, d, acc) {
      tiles(ctx, (d.found || []).slice(0, 10), { cols: 5, tile: 150, gap: 20, top: 1000, radius: 26, draw: (ok, x, y, t, rad, i) => {
        ctx.fillStyle = ok ? acc : '#20242E'; rr(ctx, x, y, t, t, rad); ctx.fill();
        text(ctx, String(i + 1), x + t / 2, y + t / 2 + 20, 56, 900, ok ? '#2A0E05' : '#4E5466');
      } });
    },
  },
  trail: {
    acc: '#7CC3F0', name: 'TRANSFER TRAIL', path_: 'trail',
    hero: (d) => (d.won ? [String(d.clubsUsed), ''] : ['X', '']),
    label: (d) => (d.won ? (d.clubsUsed === 1 ? 'club needed' : 'clubs needed') : 'not today'),
    brag: (d) => (!d.won ? '' : d.streak > 1 ? `🔥 ${d.streak}-day streak` : d.clubsUsed <= 2 ? 'Barely needed the clues' : 'Got him'),
    path(ctx, d, acc) {
      // The trail as a chain of clubs: the ones it took, the one that clicked
      // (ticked, in the accent) and the ones never needed, outlined.
      const max = Number(d.max) || 5, used = d.won ? Math.min(max, Number(d.clubsUsed) || 0) : max;
      const r = 55, gap = 60, w = max * 2 * r + (max - 1) * gap, x0 = CX - w / 2 + r, y = 1200;
      ctx.fillStyle = '#2A3A4A'; ctx.fillRect(x0, y - 3, (max - 1) * (2 * r + gap), 6);
      for (let i = 0; i < max; i++) {
        const x = x0 + i * (2 * r + gap), hit = d.won && i === used - 1, before = i < used - (d.won ? 1 : 0) || (!d.won);
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        if (hit) { ctx.fillStyle = acc; ctx.fill(); tick(ctx, x, y, r * 1.3, '#04202E'); }
        else if (before) { ctx.fillStyle = '#2A3A4A'; ctx.fill(); }
        else { ctx.fillStyle = BG; ctx.fill(); ctx.strokeStyle = 'rgba(124,195,240,0.3)'; ctx.lineWidth = 5; ctx.stroke(); }
      }
    },
  },
};

export const V2_TYPES = new Set(['wordle', 'draft', 'top10', 'trail', 'mystery', 'standard', 'hotstreak', 'stadiums']);

export async function renderShareCardV2(type, data = {}) {
  if (type === 'mystery') return renderHunt(data);
  const key = type === 'wordle' ? 'footle' : type;
  const base = MODES[key];
  // A mode can take its colour and its name from the result (Daily 7 is gold).
  const M = { ...base, acc: base.accOf ? base.accOf(data) : base.acc, name: base.nameOf ? base.nameOf(data) : base.name };
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  try { if (document.fonts?.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1000))]); } catch { /* default face */ }
  ctx.textBaseline = 'alphabetic';

  // Ground: near-black, one wash of the mode's colour from the top.
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(CX, 680, 0, CX, 680, 900);
  glow.addColorStop(0, tint(M.acc, 0.16)); glow.addColorStop(1, tint(M.acc, 0));
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

  // The app's name and the Q sit once, at the foot beside the store badges
  // (Alex, 23 Oct); the top is the game and its number.
  const q = await load('/marketing/ball.png');

  // Everything from the header to the path sits 70 px lower than drawn: the
  // top had room to spare and the foot was crowded (Alex, 23 Oct).
  ctx.save();
  ctx.translate(0, 70);

  // The mode, tracked, and the day's number, not ("FOOTLE #120").
  // A long quiz name ("BORUSSIA MÖNCHENGLADBACH QUIZ") steps the size down to fit.
  const nm = M.name, no = Number(data.num) > 0 ? `  #${data.num}` : '';
  let hs = 44, trackW = 0, noW = 0;
  for (; hs >= 30; hs -= 2) {
    ctx.font = `800 ${hs}px ${FONT}`;
    trackW = [...nm].reduce((a, c) => a + ctx.measureText(c).width + 6, -6);
    noW = no ? ctx.measureText(no).width : 0;
    if (trackW + noW <= W - 140) break;
  }
  let hx = CX - (trackW + noW) / 2;
  ctx.fillStyle = M.acc; ctx.textAlign = 'left';
  for (const c of nm) { ctx.fillText(c, hx, 300); hx += ctx.measureText(c).width + 6; }
  if (no) { ctx.fillStyle = '#8E94A8'; ctx.fillText(no, hx - 6, 300); }
  ctx.textAlign = 'center';

  // Hero and its label, close together so they read as one.
  const [big, tail] = M.hero(data);
  hero(ctx, big, tail, 690, '#FFFFFF');
  text(ctx, M.label(data).toUpperCase(), CX, 762, 40, 800, '#8E94A8');

  // Brag line, then a quieter second line where the mode has one.
  const brag = M.brag(data);
  if (brag) text(ctx, brag, CX, 852, 52, 800, M.acc);
  const sub = M.sub ? M.sub(data) : '';
  if (sub) {
    ctx.font = `700 38px ${FONT}`;
    let s = sub; while (ctx.measureText(s).width > W - 160 && s.length > 4) s = s.slice(0, -2);
    text(ctx, s === sub ? s : `${s.trimEnd()}…`, CX, brag ? 910 : 852, 38, 700, '#C3C7D4');
  }

  M.path(ctx, data, M.acc);
  ctx.restore();

  // The invitation as an outline, so it does not compete with the score, and
  // where to go: short addresses only (balliq.app/draft, not ?game=draft).
  const ask = key === 'trail' && !data.won ? 'Can you get him?' : key === 'footle' && data.failed ? 'Can you get it?' : 'Can you beat me?';
  ctx.font = `900 50px ${FONT}`;
  const pw = Math.max(560, ctx.measureText(ask).width + 120), ph = 108, py = 1500;
  ctx.strokeStyle = M.acc; ctx.lineWidth = 4; rr(ctx, CX - pw / 2, py, pw, ph, ph / 2); ctx.stroke();
  text(ctx, ask, CX, py + 70, 50, 900, M.acc);

  await drawFoot(ctx, q);

  return toPng(canvas);
}

// The foot every card shares.
async function drawFoot(ctx, q) {
  // The app: the Q and its store name, the two badges under it, and the
  // address last.
  const NAME = 'Ball IQ: Football Quiz';
  ctx.font = `800 50px ${FONT}`;
  const nW = ctx.measureText(NAME).width, mW = q ? 72 + 20 : 0, nx = CX - (mW + nW) / 2;
  if (q) ctx.drawImage(q, nx, 1686, 72, 72);
  text(ctx, NAME, nx + mW, 1740, 50, 800, '#F2F3F7', 'left');
  // Both store badges (Alex: a friend on the other kind of phone should see
  // where to get it). The official artwork, unaltered, at 88 px tall with the
  // clear space Apple asks for (a quarter of the height) between them.
  const [ios, play] = await Promise.all([load('/badges/app-store.svg'), load('/badges/google-play.png')]);
  const bh = 80, iw = ios ? bh * (119.66 / 40) : 0, gw = play ? bh * (564 / 168) : 0, gap = ios && play ? 40 : 0;
  let bx2 = CX - (iw + gap + gw) / 2;
  // No printed address: the link travels with the picture as text, and the
  // badges say where the app is.
  if (ios) { ctx.drawImage(ios, bx2, 1784, iw, bh); bx2 += iw + gap; }
  if (play) ctx.drawImage(play, bx2, 1784, gw, bh);
}
function toPng(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob returned null'))), 'image/png');
  });
}

// ── MYSTERY PLAYER: THE HUNT (30 Nov 2026) ──────────────────────────────────
// Its own drawing, not a MODES row: a mate who has never played has to
// understand it. The game's question, one sentence on how it works, then every
// guess in the order it was made, climbing through three named zones to the
// player. The squares it replaces were in an order and colours nothing
// explained. Drawing and Alex's words: ball-iq-audit 2026-11-30/mystery-share/
// (mystery-share-v2.png). Spoiler-free: no name, no club, no rank.
const LILAC = '#B9A5FF', LILAC_INK = '#160B35', PANEL = '#1A1D26', QUIET = '#A9AFC2';
// Boiling and warm are the guess rows' colours (mysteryParts.jsx BAND_COLOUR);
// cold is their grey with some of the bar's blue, so it reads as cold here.
const ZONE = { hot: '#FF6A2B', warm: '#FFC107', cold: '#7FA6D9' };
const disc = (ctx, x, y, r, color) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); };

async function renderHunt(data) {
  const { rows = [], ordered = false, pool = 0, limits, won = false, streak = 0 } = data;
  // No scale, no chart: better no picture than a wrong one. shareCard (App.jsx)
  // catches this and sends the text.
  if (!(pool > 1) || !limits) throw new Error('no player list');
  const n = rows.length, words = shareWords({ won, count: n, streak });
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  try { if (document.fonts?.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1000))]); } catch { /* default face */ }
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(CX, 760, 0, CX, 760, 980);
  glow.addColorStop(0, tint(LILAC, 0.13)); glow.addColorStop(1, tint(LILAC, 0));
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  const q = await load('/marketing/ball.png');

  // The game and its number, the question, the sentence.
  const name = 'MYSTERY PLAYER', no = Number(data.num) > 0 ? `  #${data.num}` : '';
  ctx.font = `800 40px ${FONT}`;
  const trackW = [...name].reduce((a, c) => a + ctx.measureText(c).width + 6, -6);
  let hx = CX - (trackW + (no ? ctx.measureText(no).width : 0)) / 2;
  ctx.textAlign = 'left'; ctx.fillStyle = LILAC;
  for (const c of name) { ctx.fillText(c, hx, 268); hx += ctx.measureText(c).width + 6; }
  if (no) { ctx.fillStyle = '#8E94A8'; ctx.fillText(no, hx - 6, 268); }
  text(ctx, 'Who am I?', CX, 404, 120, 900, '#FFFFFF');
  text(ctx, 'One secret footballer. Every guess', CX, 482, 42, 700, QUIET);
  text(ctx, 'tells you how close you are.', CX, 536, 42, 700, QUIET);

  // The panel. The zones are told by their names and a hairline between them.
  const L = 84, R = 996, top = 716, foot = 1204, x1 = R - 74;
  const { points, yHot, yWarm, line, numbers } = huntLayout({ rows, pool, limits, won, ordered, box: { x0: L + 264, x1, top, foot } });
  ctx.fillStyle = PANEL; rr(ctx, L, 622, R - L, 640, 48); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 3;
  for (const y of [yHot, yWarm]) { ctx.beginPath(); ctx.moveTo(L + 40, y); ctx.lineTo(R - 40, y); ctx.stroke(); }
  const end = won ? GREEN : LILAC; // green is kept for getting the player
  ctx.strokeStyle = end; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(L + 40, top); ctx.lineTo(x1, top); ctx.stroke();
  text(ctx, 'The secret player', L + 40, top - 24, 40, 800, end, 'left');
  text(ctx, 'Boiling', L + 40, (top + yHot) / 2 + 14, 40, 800, ZONE.hot, 'left');
  text(ctx, 'Warm', L + 40, (yHot + yWarm) / 2 + 14, 40, 800, ZONE.warm, 'left');
  text(ctx, 'Cold', L + 40, (yWarm + foot + 20) / 2 + 14, 40, 800, ZONE.cold, 'left');

  if (line) {
    if (!won) {
      const last = points[n - 1];
      ctx.setLineDash([2, 20]); ctx.lineWidth = 8; ctx.strokeStyle = LILAC;
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(x1, top); ctx.stroke();
      ctx.setLineDash([]);
    }
    const heat = ctx.createLinearGradient(0, foot, 0, top); // the heat bar's own colours
    for (const [at, rgb] of HEAT_STOPS) heat.addColorStop(at, `rgb(${rgb.join(', ')})`);
    ctx.strokeStyle = heat; ctx.lineWidth = n > 20 ? 7 : 11;
    ctx.beginPath(); points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
  }
  // Past sixty the dots would run together, so a known order is the line alone.
  const dot = n > 60 && line ? 0 : n > 24 ? 8 : n > 12 ? 14 : 23;
  points.forEach((p, i) => {
    if (p.band === 'win' || !dot) return;
    if (numbers) disc(ctx, p.x, p.y, dot + 5, PANEL);
    disc(ctx, p.x, p.y, dot, ZONE[p.band] || ZONE.cold);
    if (numbers) text(ctx, String(i + 1), p.x, p.y + 11, 30, 900, '#12131A');
  });
  disc(ctx, x1, top, 52, PANEL); disc(ctx, x1, top, 42, end);
  if (won) tick(ctx, x1, top, 54, '#0B2A12'); else text(ctx, '?', x1, top + 20, 58, 900, LILAC_INK);

  // The result, the streak if there is one, the challenge.
  let size = 76;
  for (; size > 56; size -= 2) { ctx.font = `900 ${size}px ${FONT}`; if (ctx.measureText(words.result).width <= 880) break; }
  text(ctx, words.result, CX, words.streak ? 1368 : 1400, size, 900, '#FFFFFF');
  if (words.streak) text(ctx, words.streak, CX, 1434, 42, 800, LILAC);
  ctx.font = `900 50px ${FONT}`;
  const pw = Math.max(560, ctx.measureText(words.ask).width + 120);
  ctx.fillStyle = LILAC; rr(ctx, CX - pw / 2, 1492, pw, 112, 56); ctx.fill();
  text(ctx, words.ask, CX, 1566, 50, 900, LILAC_INK);

  await drawFoot(ctx, q);
  return toPng(canvas);
}
