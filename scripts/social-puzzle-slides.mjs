// Puzzle end slides, round 2 (Chief marketer brief, 7 Dec 2026, with Alex's
// notes: "the graphic has to look genuinely good", it must not feel like an
// ad, each slide is a puzzle people want to solve, the Ball IQ mark stays
// small). The night match of the frozen La Liga and Daily 7 slides, the
// puzzle as the content, no percentage.
//
// Footle, Transfer Trail and Mystery Player in three sizes:
//   tiktok    1080x1920  everything inside x 0-920, y 270-1700
//   carousel  1080x1350  Instagram carousel, second to last
//   story     1080x1920  Instagram Story: the top 250 px and bottom 340 px
//                        free of text, and an empty band of 260 px under the
//                        puzzle for the link sticker the poster adds
// plus a Daily 7 Story frame (the question, a gap for Instagram's quiz
// sticker, then the link band).
// The approved Daily 7 and La Liga files are frozen and not made here.
//
// Every fact and name is the Chief marketer's, spoiler-checked by them. No
// slide shows an answer: the Footle board is a demo (never dated or
// numbered) and its answer is not in this file, only the grades the game's
// own grader gives the three guesses; the Trail and Mystery players are never
// named here or on the slide. No URL on any slide.
//
//   node scripts/social-puzzle-slides.mjs [outDir] [name ...]
//   -> <mode>-<size>-<w>x<h>.png
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = process.argv[2] || join(ROOT, 'marketing/social/end-slide');
const ONLY = process.argv.slice(3);
mkdirSync(OUT, { recursive: true });
const b64 = (p) => readFileSync(join(ROOT, p)).toString('base64');
const icon = `data:image/png;base64,${b64('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')}`;
const font = `data:font/woff2;base64,${b64('public/fonts/inter-5.3-latin.woff2')}`;

const PITCH = 'rgb(36,121,58)', PITCH_DARK = 'rgb(15,58,27)', BG = '#0B0C10';
const GREEN = '#58CC02', GOLD = '#FFC107';

// safe: left, top, width, height of the area that holds everything.
const SIZES = {
  tiktok: { w: 1080, h: 1920, safe: [0, 270, 920, 1430], px: 64, py: 40, pb: 126, k: 1 },
  carousel: { w: 1080, h: 1350, safe: [0, 0, 1080, 1350], px: 96, py: 70, k: 0.9 },
  story: { w: 1080, h: 1920, safe: [0, 250, 1080, 1330], px: 96, py: 0, k: 0.92, band: 260 },
};

// ── The stage: the frozen slide's night match, lit in the mode's colour ──
const lampBank = (side) => `<div class="bloom ${side}"></div><div class="fl ${side}">${'<i></i>'.repeat(10)}</div>`;
const flashes = (s) => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 44 }, () => {
    const left = rnd() < 0.5 ? rnd() * 0.16 : 0.84 + rnd() * 0.16;
    const top = 0.2 + rnd() * 0.5, r = (2.5 + rnd() * 5) * s.k, o = 0.12 + rnd() * 0.4;
    return `<b style="left:${(left * 100).toFixed(2)}%;top:${(top * 100).toFixed(2)}%;width:${r.toFixed(1)}px;height:${r.toFixed(1)}px;opacity:${o.toFixed(2)}"></b>`;
  }).join('');
};
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`)}")`;

// The footer, one for every file (round 3, house rule): the frozen A's
// lockup, the app icon, the full name "Ball IQ: Football Quiz" and the two
// store badges, with the mode's line small under the name. Stories leave the
// badges out: the link sticker does that job.
const badge = (f) => `data:${f.endsWith('svg') ? 'image/svg+xml' : 'image/png'};base64,${b64(`public/badges/${f}`)}`;
const BADGES = `<div class="badges"><img src="${badge('app-store.svg')}" alt="Download on the App Store"><img src="${badge('google-play.png')}" alt="Get it on Google Play"></div>`;
const mark = (line, s) => `<div class="mark"><img src="${icon}" alt=""><div><b>Ball IQ: Football Quiz</b><span>${line}</span><small class="srch">Search <strong>Ball IQ</strong></small>${s.band ? '' : BADGES}</div></div>`;

const page = (s, m) => {
  const short = s.h < 1500;
  // Centre circle under the content's centre (TikTok's content sits left).
  const ccLeft = s.safe[2] < s.w ? ((s.safe[2] / 2 + 0.3 * s.w) / (1.6 * s.w)) * 100 : 50;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face{font-family:Inter;src:url(${font}) format('woff2');font-weight:100 900}
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${s.w}px;height:${s.h}px;overflow:hidden}
  body{font-family:Inter,system-ui,sans-serif;color:#fff;position:relative;-webkit-font-smoothing:antialiased;font-feature-settings:'ss01','cv11';
    background:radial-gradient(60% 32% at 50% 34%, rgba(${m.rgb},.15), transparent 70%),linear-gradient(180deg,#05060A 0%,${BG} 46%,#08130B 100%)}
  .bloom{position:absolute;top:-${220 * s.k}px;width:${900 * s.k}px;height:${800 * s.k}px;border-radius:50%;
    background:radial-gradient(closest-side, rgba(255,248,220,.34), rgba(255,248,220,.10) 45%, transparent)}
  .bloom.l{left:-${470 * s.k}px}.bloom.r{right:-${470 * s.k}px}
  .fl{position:absolute;top:${118 * s.k}px;display:grid;grid-template-columns:repeat(5,1fr);gap:${7 * s.k}px;padding:${9 * s.k}px;
    width:${236 * s.k}px;border-radius:${8 * s.k}px;background:#15171C;box-shadow:0 0 0 ${2 * s.k}px #23262D}
  .fl i{aspect-ratio:1;border-radius:${5 * s.k}px;background:radial-gradient(circle at 50% 45%, #fff 0 38%, #FFF4CF 55%, #E9D9A6 80%);
    box-shadow:0 0 ${14 * s.k}px ${4 * s.k}px rgba(255,248,220,.75)}
  .fl.l{left:-${54 * s.k}px;transform:rotate(16deg)}.fl.r{right:-${54 * s.k}px;transform:rotate(-16deg)}
  .bw{position:absolute;inset:0;filter:blur(${18 * s.k}px)}
  .beam{position:absolute;top:${150 * s.k}px;width:100%;height:${s.h * 0.82}px;background:linear-gradient(180deg, rgba(255,250,220,.20), rgba(255,250,220,.05) 55%, rgba(255,250,220,0) 88%)}
  .beam.l{left:0;clip-path:polygon(${30 * s.k}px 0, ${170 * s.k}px 0, 80% 100%, 14% 100%)}
  .beam.r{right:0;clip-path:polygon(calc(100% - ${170 * s.k}px) 0, calc(100% - ${30 * s.k}px) 0, 86% 100%, 20% 100%)}
  .crowd{position:absolute;inset:0}
  .crowd b{position:absolute;border-radius:50%;background:#fff;box-shadow:0 0 ${8 * s.k}px ${2 * s.k}px rgba(255,255,255,.6)}
  .pitch{position:absolute;left:-30%;right:-30%;bottom:-${(short ? 170 : 80) * s.k}px;height:${s.h * 0.5}px;transform:perspective(${900 * s.k}px) rotateX(52deg);transform-origin:50% 100%;overflow:hidden;
    background:linear-gradient(180deg, rgba(11,12,16,1) 0%, rgba(11,12,16,0) 30%),
      repeating-linear-gradient(90deg, rgba(255,255,255,.055) 0 ${90 * s.k}px, transparent ${90 * s.k}px ${180 * s.k}px),
      radial-gradient(60% 80% at 50% 30%, rgba(255,255,230,.10), transparent 70%),
      linear-gradient(180deg, ${PITCH_DARK}, ${PITCH})}
  .pitch .cc{position:absolute;left:${ccLeft}%;top:${short ? 96 : 62}%;width:${640 * s.k}px;height:${640 * s.k}px;margin:-${320 * s.k}px 0 0 -${320 * s.k}px;border-radius:50%;border:${7 * s.k}px solid rgba(255,255,255,.30)}
  .pitch .hl{position:absolute;left:0;right:0;top:${short ? 96 : 62}%;height:${7 * s.k}px;margin-top:-${3.5 * s.k}px;background:rgba(255,255,255,.30)}
  .grain{position:absolute;inset:0;background:${GRAIN};opacity:.07;mix-blend-mode:overlay}

  .safe{position:absolute;left:${s.safe[0]}px;top:${s.safe[1]}px;width:${s.safe[2]}px;height:${s.safe[3]}px;padding:${s.py}px ${s.px}px ${s.pb ?? s.py}px;display:flex;flex-direction:column;align-items:center;text-align:center}
  /* The challenge, two lines: the set-up in white, the dare in the mode's colour. */
  .hd{position:relative;margin-top:auto;font-size:${(m.hd || 100) * s.k}px;font-weight:900;letter-spacing:-.04em;line-height:1.02;text-shadow:0 ${4 * s.k}px ${24 * s.k}px rgba(0,0,0,.6)}
  .hd em{display:block;font-style:normal;color:${m.accent};text-shadow:0 0 ${36 * s.k}px rgba(${m.rgb},.55),0 ${4 * s.k}px ${24 * s.k}px rgba(0,0,0,.5)}
  .card{position:relative;flex:none;width:100%;margin-top:${32 * s.k}px;padding:${24 * s.k}px ${24 * s.k}px ${24 * s.k}px;border-radius:${34 * s.k}px;text-align:left;
    background:linear-gradient(180deg,#1A1D26,#0E1016);border:1px solid rgba(255,255,255,.08);
    box-shadow:0 0 ${120 * s.k}px rgba(${m.rgb},.14),0 ${40 * s.k}px ${90 * s.k}px rgba(0,0,0,.55),0 ${8 * s.k}px ${20 * s.k}px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.09)}
  .card-h{display:flex;align-items:center;justify-content:space-between;gap:${16 * s.k}px;margin:0 ${6 * s.k}px ${20 * s.k}px;white-space:nowrap;
    font-size:${23 * s.k}px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:${m.accent}}
  .card-h small{font-size:${23 * s.k}px;font-weight:700;letter-spacing:0;text-transform:none;color:#9BA0B8}
  .band{flex:none;width:100%;height:${s.band || 0}px}
  .mark{position:relative;flex:none;margin-top:auto;display:flex;align-items:center;gap:${26 * s.k}px;text-align:left;text-shadow:0 2px ${16 * s.k}px rgba(0,0,0,.6)}
  .mark>img{width:${112 * s.k}px;height:${112 * s.k}px;border-radius:${25 * s.k}px;box-shadow:0 0 0 2px rgba(255,255,255,.12)}
  .mark b{display:block;font-size:${44 * s.k}px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
  .mark span{display:block;margin-top:${4 * s.k}px;font-size:${27 * s.k}px;font-weight:600;color:rgba(255,255,255,.78);letter-spacing:-.005em}
  .mark .srch{display:block;margin-top:${3 * s.k}px;font-size:${23 * s.k}px;font-weight:600;color:rgba(255,255,255,.6);letter-spacing:-.005em}
  .mark .srch strong{font-weight:800;color:rgba(255,255,255,.9)}
  .badges{display:flex;gap:${14 * s.k}px;margin-top:${12 * s.k}px}
  .badges img{display:block;height:${58 * s.k}px;width:auto}
  ${m.css(s)}
</style></head><body>
  <div class="crowd">${flashes(s)}</div>${lampBank('l')}${lampBank('r')}
  <div class="bw"><div class="beam l"></div><div class="beam r"></div></div>
  <div class="pitch"><div class="hl"></div><div class="cc"></div></div><div class="grain"></div>
  <div class="safe">${m.body(s)}</div></body></html>`;
};

// A plain puzzle slide: the challenge, the puzzle, (Story: the band), the mark.
const puzzle = (m) => (s) => `
    <div class="hd">${m.head[0]}<em>${m.head[1]}</em></div>
    ${m.hint ? `<div class="hint">${m.hint}</div>` : ''}
    ${m.card(s)}
    ${s.band ? '<div class="band"></div>' : ''}
    ${mark(m.line, s)}`;

const svg = (d, s, px, c) => `<svg width="${px * s.k}" height="${px * s.k}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const BULB = '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>';
const LOCK = '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>';
const hatch = (s) => `repeating-linear-gradient(90deg,#252935 0 ${16 * s.k}px,#1E222C ${16 * s.k}px ${32 * s.k}px)`;

// ── 1. FOOTLE: a demo board in the Footle format, three guesses in ─────────
// The guesses and their grades, as src/lib/wordle.js gradeWordleGuess grades
// them against the demo answer (checked 7 Dec; G green, Y yellow, . grey).
// Rows 4 to 6 empty, the cursor on row 4.
const FT_GUESSES = [['CARBONE', '..YYY.Y'], ['BREVETT', 'GY..G..'], ['DOSSENA', '.GY.G..']];
const FT_COLS = 7, FT_ROWS = 6;
const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const keyState = (() => {
  const rank = { '.': 1, Y: 2, G: 3 }, st = {};
  for (const [w, g] of FT_GUESSES) [...w].forEach((c, i) => { if (!st[c] || rank[g[i]] > rank[st[c]]) st[c] = g[i]; });
  return st;
})();
const cls = { G: 'g', Y: 'y', '.': 'n' };
const footle = {
  name: 'footle', accent: '#8AE042', rgb: '88,204,2', hd: 92,
  head: ['Three goes gone.', 'Got him?'], line: 'Footle. A new one every day.',
  // Round 4: the hint is the hook for a West Ham fan, so it gets its own line.
  hint: 'West Ham, 1995',
  css: (s) => {
    const t = (s.band ? 76 : 74) * s.k;
    const tt = s.h === 1920 && !s.band; // TikTok
    const kk = tt ? 0.92 : 1; // round 5: TikTok keys 8% smaller
    return `
    .hint{margin-top:${18 * s.k}px;padding:${10 * s.k}px ${26 * s.k}px;border-radius:999px;font-size:${32 * s.k}px;font-weight:800;letter-spacing:-.01em;
      color:#8AE042;background:rgba(88,204,2,.14);box-shadow:inset 0 0 0 ${2 * s.k}px rgba(138,224,66,.45);text-shadow:0 0 ${18 * s.k}px rgba(88,204,2,.4)}
    .hint + .card{margin-top:${26 * s.k}px}
    ${tt ? '.safe{padding-top:8px}.mark{margin-top:60px}.hint{margin-top:10px}.hint + .card{margin-top:16px}' /* rounds 5-6: TikTok, lift the top block so the board clears the footer (search line included) */ : ''}
    .grid{display:grid;grid-template-columns:repeat(${FT_COLS},${t}px);grid-auto-rows:${t}px;gap:${8 * s.k}px;justify-content:center}
    .tl{display:grid;place-items:center;border-radius:${10 * s.k}px;background:#1B1E27;border:${3 * s.k}px solid #2A2E3A;
      font-size:${t * 0.5}px;font-style:normal;font-weight:800;letter-spacing:-.01em;color:#fff}
    .tl.g{background:${GREEN};border-color:${GREEN};color:${BG}}
    .tl.y{background:${GOLD};border-color:${GOLD};color:${BG}}
    .tl.n{background:#2E323E;border-color:#2E323E}
    .tl.on{border-color:#4A4F5E}
    .tl.next{border-color:rgba(88,204,2,.8);box-shadow:inset 0 0 0 ${2 * s.k}px rgba(88,204,2,.2)}
    .tl.later{opacity:.45}
    .kb{display:${s.band ? 'none' : 'flex'};flex-direction:column;align-items:center;gap:${8 * s.k}px;margin-top:${18 * s.k}px}
    .kr{display:flex;gap:${7 * s.k}px}
    .k{display:grid;place-items:center;width:${62 * s.k * kk}px;height:${58 * s.k * kk}px;border-radius:${9 * s.k}px;background:#2A2E3A;color:#fff;font-style:normal;font-size:${25 * s.k}px;font-weight:700}
    .k.w{width:${100 * s.k * kk}px;font-size:${17 * s.k}px;letter-spacing:.08em;background:#1B1E27;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
    .k.g{background:${GREEN};color:${BG}}.k.y{background:${GOLD};color:${BG}}.k.n{background:#181A22;color:rgba(255,255,255,.45)}`;
  },
  card: () => {
    const rows = Array.from({ length: FT_ROWS }, (_, r) => Array.from({ length: FT_COLS }, (_, c) => {
      const g = FT_GUESSES[r];
      if (g) return `<i class="tl ${cls[g[1][c]]}">${g[0][c]}</i>`;
      if (r === FT_GUESSES.length) return `<i class="tl on${c === 0 ? ' next' : ''}"></i>`;
      return '<i class="tl later"></i>';
    }).join('')).join('');
    const key = (c) => `<i class="k ${keyState[c] ? cls[keyState[c]] : ''}">${c}</i>`;
    const kb = KEYS.map((r, i) => `<div class="kr">${i === 2 ? '<i class="k w">ENTER</i>' : ''}${[...r].map(key).join('')}${i === 2 ? '<i class="k w">DEL</i>' : ''}</div>`).join('');
    return `<div class="card">
      <div class="card-h">Footle<small>Surname of a footballer</small></div>
      <div class="grid">${rows}</div>
      <div class="kb">${kb}</div>
    </div>`;
  },
};

// ── 2. TRANSFER TRAIL: the game's opening state ────────────────────────────
// Two clubs showing, then the three rungs still locked (five in all: the
// numbered rungs say so). Each shown rung tinted in its club's colour as
// TransferTrail.jsx paints it (lift(), then 30% to 5% across the rung, the
// edge at 45%). No crests. Round 3: the label and the "Who is he?" block cut,
// the two real rungs made bigger.
const TR_SHOWN = [['Bordeaux', '51,83,178'], ['Arsenal', '219,0,7']];
const TR_LOCKED = 3;
const TR_LOAN = 3; // round 4: rung 3 is a loan; the tag only, the rung stays blank
const trail = {
  name: 'trail', accent: '#7CC3F0', rgb: '78,168,222',
  head: ['Two clubs.', 'Name him.'], line: 'Transfer Trail. A different career every day.',
  css: (s) => `
    .tr{display:flex;flex-direction:column;gap:${16 * s.k}px}
    .rg{position:relative;display:flex;align-items:center;gap:${24 * s.k}px;height:${96 * s.k}px;padding:0 ${30 * s.k}px;border-radius:${24 * s.k}px;background:#13151C;border:1px solid rgba(255,255,255,.06)}
    .rg.on{height:${140 * s.k}px;border-radius:${28 * s.k}px;border-width:${2 * s.k}px}
    .rg + .rg::before{content:"";position:absolute;left:${(30 + 16 - 2) * s.k}px;top:-${17 * s.k}px;width:${4 * s.k}px;height:${16 * s.k}px;border-radius:2px;background:#2A2E3A}
    .rg.on + .rg.on::before{background:linear-gradient(rgb(51,83,178),rgb(219,0,7))}
    .rg .n{width:${32 * s.k}px;font-size:${28 * s.k}px;font-weight:700;color:#6B6F7B;font-variant-numeric:tabular-nums}
    .rg.on .n{font-size:${34 * s.k}px;color:rgba(255,255,255,.55)}
    .rg b{font-size:${64 * s.k}px;font-weight:800;letter-spacing:-.025em}
    .rg i{flex:1;max-width:${320 * s.k}px;height:${26 * s.k}px;border-radius:999px;background:${hatch(s)}}
    .rg svg{margin-left:auto}
    .rg .loan{margin-left:auto;padding:${6 * s.k}px ${16 * s.k}px;border-radius:999px;font-style:normal;font-size:${24 * s.k}px;font-weight:800;color:${GOLD};background:rgba(255,193,7,.13);box-shadow:inset 0 0 0 ${2 * s.k}px rgba(255,193,7,.35)}
    .rg .loan + svg{margin-left:${18 * s.k}px}`,
  card: (s) => `<div class="card">
      <div class="card-h">Transfer Trail</div>
      <div class="tr">${TR_SHOWN.map(([c, rgb], i) => `<div class="rg on" style="background:linear-gradient(90deg,rgba(${rgb},.3),rgba(${rgb},.05));border-color:rgba(${rgb},.45)"><span class="n">${i + 1}</span><b>${c}</b></div>`).join('')}${Array.from({ length: TR_LOCKED }, (_, i) => `<div class="rg"><span class="n">${TR_SHOWN.length + i + 1}</span><i></i>${TR_SHOWN.length + i + 1 === TR_LOAN ? '<em class="loan">loan</em>' : ''}${svg(LOCK, s, 30, '#6B6F7B')}</div>`).join('')}</div>
    </div>`,
};

// ── 3. MYSTERY PLAYER: four clues, the main club locked ────────────────────
// Round 3 (critic: "reads like a settings form"): the four clues straight
// under the headline as big clue cards, the bulb and label small, the clue
// itself large; the main club locked under them. No avatar, no name.
const MQ_SHOWN = [['Nation', '<i class="se"></i>Sweden'], ['Born', '1977'], ['First club', 'Halmstads BK'], ['Career', '1994-2014']];
const MQ_LOCKED = 'Main club';
const mystery = {
  name: 'mystery', accent: '#B9A5FF', rgb: '139,108,240',
  head: ['Four clues.', 'The big one’s locked.'], hd: 78, line: 'Mystery Player. A new one every day.',
  css: (s) => `
    .clues{display:grid;grid-template-columns:1fr 1fr;gap:${14 * s.k}px}
    .cl{display:flex;flex-direction:column;justify-content:center;gap:${14 * s.k}px;height:${178 * s.k}px;padding:0 ${24 * s.k}px;border-radius:${26 * s.k}px;
      background:linear-gradient(180deg,rgba(139,108,240,.20),rgba(139,108,240,.07));border:${2 * s.k}px solid rgba(185,165,255,.30)}
    .cl span{display:flex;align-items:center;gap:${10 * s.k}px;font-size:${28 * s.k}px;font-weight:700;color:#C9BEF5;white-space:nowrap}
    .cl b{display:flex;align-items:center;gap:${14 * s.k}px;font-size:${48 * s.k}px;font-weight:800;letter-spacing:-.03em;line-height:1;white-space:nowrap}
    .lockd{grid-column:1/-1;display:flex;align-items:center;gap:${16 * s.k}px;height:${96 * s.k}px;padding:0 ${26 * s.k}px;border-radius:${24 * s.k}px;background:#13151C;border:1px solid rgba(255,255,255,.06);
      font-size:${28 * s.k}px;font-weight:700;color:#6B6F7B}
    .lockd i{margin-left:auto;width:${260 * s.k}px;height:${26 * s.k}px;border-radius:999px;background:${hatch(s)}}
    .se{display:inline-block;flex:none;width:${54 * s.k}px;height:${36 * s.k}px;border-radius:${5 * s.k}px;
      background:linear-gradient(90deg,transparent 31%,#FECC02 31% 44%,transparent 44%),linear-gradient(180deg,transparent 40%,#FECC02 40% 60%,transparent 60%),#006AA7}`,
  card: (s) => `<div class="card">
      <div class="card-h">Mystery Player</div>
      <div class="clues">${MQ_SHOWN.map(([l, v]) => `<div class="cl"><span>${svg(BULB, s, 26, GOLD)}${l}</span><b>${v}</b></div>`).join('')}
        <div class="lockd">${svg(LOCK, s, 28, '#6B6F7B')}${MQ_LOCKED}<i></i></div>
      </div>
    </div>`,
};

// ── 4. DAILY 7 Story ───────────────────────────────────────────────────────
// Round 3: "Only 2% got 7 out of 7." over the approved question (2.0% of
// 2,652, the Chief marketer's figure), the card lower, then a gap for the quiz
// sticker the poster adds (the four options typed in the app), then the link
// band, then the footer. The frame carries both stickers. (Frame B dropped.)
const D7_Q = 'Jürgen Klinsmann marked his goals for Spurs in 1994 with which cheeky trademark celebration?';
const d7a = {
  name: 'daily7-a', accent: '#FFC107', rgb: '255,170,0', hd: 80,
  css: (s) => `
    .head{position:relative;display:flex;flex-direction:column;align-items:center}
    .only,.rest{position:relative;z-index:1;font-size:${62 * s.k}px;font-weight:800;letter-spacing:-.035em;line-height:.95;color:#fff;text-shadow:0 ${4 * s.k}px ${24 * s.k}px rgba(0,0,0,.6)}
    .big{position:relative;z-index:1;margin:${4 * s.k}px 0 0;font-size:280px;font-weight:900;letter-spacing:-.07em;line-height:.8;padding-right:.04em;
      background:linear-gradient(180deg,#fff 30%, #FFE7A3);-webkit-background-clip:text;background-clip:text;color:transparent;
      filter:drop-shadow(0 0 ${30 * s.k}px rgba(255,170,0,.55)) drop-shadow(0 0 ${90 * s.k}px rgba(255,170,0,.35))}
    .qc{flex:none;width:100%;margin-top:${24 * s.k + 34}px;padding:${24 * s.k}px ${32 * s.k}px ${28 * s.k}px;border-radius:${34 * s.k}px;text-align:left;
      background:linear-gradient(180deg,#1A1D26,#0E1016);border:1px solid rgba(255,255,255,.08);
      box-shadow:0 0 ${120 * s.k}px rgba(255,170,0,.14),0 ${40 * s.k}px ${90 * s.k}px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.09)}
    .qc .card-h{margin:0 0 ${12 * s.k}px}
    .qc p{font-size:${42 * s.k}px;font-weight:800;line-height:1.22;letter-spacing:-.02em}
    .sticker{flex:1;width:100%}
    .mark{margin-top:0}`,
  body: (s) => `
    <div class="head"><div class="only">Only</div><div class="big">2%</div><div class="rest">got 7 out of 7.</div></div>
    <div class="qc"><div class="card-h">A Ball IQ question</div><p>${D7_Q}</p></div>
    <div class="sticker"></div>
    <div class="band"></div>
    ${mark('Daily 7. Seven questions every day.', s)}`,
};

const MODES = [footle, trail, mystery];
const JOBS = [
  ...MODES.flatMap((m) => Object.keys(SIZES).map((size) => ({ m: { ...m, body: puzzle(m) }, size }))),
  { m: d7a, size: 'story' },
];

const browser = await chromium.launch();
const tab = await browser.newPage();
let bad = 0;
for (const { m, size } of JOBS) {
  if (ONLY.length && !ONLY.includes(m.name)) continue;
  const s = SIZES[size];
  await tab.setViewportSize({ width: s.w, height: s.h });
  await tab.setContent(page(s, m), { waitUntil: 'load' });
  await tab.evaluate(() => document.fonts.ready);
  // Everything inside the safe area; the Story band (and the quiz-sticker
  // gap) holds nothing; no line of the headline wraps.
  const r = await tab.evaluate(() => {
    const box = (el) => el.getBoundingClientRect();
    const safe = box(document.querySelector('.safe'));
    const over = [...document.querySelectorAll('.safe *')].filter((el) => {
      const b = box(el);
      return b.width && (b.left < safe.left - 0.5 || b.right > safe.right + 0.5 || b.top < safe.top - 0.5 || b.bottom > safe.bottom + 0.5);
    }).map((el) => el.className || el.tagName);
    const gaps = [...document.querySelectorAll('.band, .sticker')];
    const inGap = gaps.flatMap((gap) => {
      const g = box(gap);
      return [...document.querySelectorAll('.safe *')].filter((el) => {
        if (gaps.includes(el)) return false;
        const b = box(el);
        return b.width && b.bottom > g.top + 0.5 && b.top < g.bottom - 0.5;
      }).map((el) => el.className || el.tagName);
    });
    const g = gaps.length ? { height: gaps.map((x) => Math.round(box(x).height)).join('+') } : null;
    const hd = document.querySelector('.hd');
    const lh = hd && parseFloat(getComputedStyle(hd).lineHeight);
    return { over, inGap, gapH: g ? g.height : null, hdLines: hd ? Math.round(box(hd).height / lh) : null,
      markGap: Math.round(box(document.querySelector('.mark')).top - box(document.querySelector('.card, .qc')).bottom), markBottom: Math.round(box(document.querySelector('.mark')).bottom) };
  });
  const file = `${m.name}-${size}-${s.w}x${s.h}.png`;
  await tab.screenshot({ path: join(OUT, file) });
  const flags = [r.over.length && `OUTSIDE SAFE AREA: ${r.over.join(', ')}`, r.inGap.length && `IN THE STICKER GAP: ${r.inGap.join(', ')}`, r.hdLines > 2 && `HEADLINE WRAPS (${r.hdLines} lines)`].filter(Boolean);
  if (flags.length) bad++;
  console.log(`${file}  ${r.gapH != null ? `gap ${r.gapH}px  ` : ''}card to footer ${r.markGap}px  footer ends y ${r.markBottom}${flags.length ? `  ${flags.join('  ')}` : ''}`);
}
await browser.close();
if (bad) process.exitCode = 1;
