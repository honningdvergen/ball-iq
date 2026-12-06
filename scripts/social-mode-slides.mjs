// One end slide per daily mode (Chief marketer brief, 7 Dec 2026, Alex: "for
// Mystery Player, Transfer Trail etc, Footle we can do much better too").
// The same night match as the frozen Top 10 slide (social-end-slide.mjs, E),
// lit in each mode's own colour (src/lib/accents.js), with the two store
// badges under the name, and no "Be in the X%" line. Both sizes:
//   1080x1920 TikTok: everything inside x 0-920, y 270-1700
//   1080x1350 Instagram
// Every figure is the Chief marketer's, rounded to a whole number. No slide
// shows an answer: Daily 7 marks no option right, Mystery never names or
// shows the player, Footle has no letters, Trail has no clubs.
//
//   node scripts/social-mode-slides.mjs [outDir] [mode ...]
//   -> end-<mode>-1080x1920.png, end-<mode>-1080x1350.png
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
const badge = (f) => `data:${f.endsWith('svg') ? 'image/svg+xml' : 'image/png'};base64,${b64(`public/badges/${f}`)}`;

const PITCH = 'rgb(36,121,58)', PITCH_DARK = 'rgb(15,58,27)', BG = '#0B0C10';
// The app's own game colours (footle.css, mystery.css).
const GREEN = '#58CC02', GOLD = '#FFC107';

const SIZES = {
  '1080x1920': { w: 1080, h: 1920, safe: [0, 270, 920, 1430], pad: 70, k: 1 },
  '1080x1350': { w: 1080, h: 1350, safe: [0, 0, 1080, 1350], pad: 90, k: 0.86 },
};

// The stage: the frozen slide's night match, with the mode's colour in the
// sky and on the %. Lamps, beams, flashes, pitch and grain are unchanged.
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
const lockup = `<div class="lockup"><img src="${icon}" alt=""><div><b>Ball IQ: Football Quiz</b><div class="badges"><img src="${badge('app-store.svg')}" alt="Download on the App Store"><img src="${badge('google-play.png')}" alt="Get it on Google Play"></div></div></div>`;

const stage = (s, m) => `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face{font-family:Inter;src:url(${font}) format('woff2');font-weight:100 900}
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${s.w}px;height:${s.h}px;overflow:hidden}
  body{font-family:Inter,system-ui,sans-serif;color:#fff;position:relative;-webkit-font-smoothing:antialiased;font-feature-settings:'ss01','cv11';
    background:
      radial-gradient(55% 30% at 50% 30%, rgba(${m.rgb},.17), transparent 70%),
      linear-gradient(180deg, #05060A 0%, ${BG} 46%, #08130B 100%)}
  .safe{position:absolute;left:${s.safe[0]}px;top:${s.safe[1]}px;width:${s.safe[2]}px;height:${s.safe[3]}px;padding:${s.pad}px;display:flex;flex-direction:column;align-items:center;text-align:center}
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
  .pitch{position:absolute;left:-30%;right:-30%;bottom:-${(s.h < 1500 ? 170 : 80) * s.k}px;height:${s.h * 0.5}px;transform:perspective(${900 * s.k}px) rotateX(52deg);transform-origin:50% 100%;overflow:hidden;
    background:
      linear-gradient(180deg, rgba(11,12,16,1) 0%, rgba(11,12,16,0) 30%),
      repeating-linear-gradient(90deg, rgba(255,255,255,.055) 0 ${90 * s.k}px, transparent ${90 * s.k}px ${180 * s.k}px),
      radial-gradient(60% 80% at 50% 30%, rgba(255,255,230,.10), transparent 70%),
      linear-gradient(180deg, ${PITCH_DARK}, ${PITCH})}
  .pitch .cc{position:absolute;left:${s.h < 1500 ? 50 : ((460 + 0.3 * 1080) / (1.6 * 1080)) * 100}%;top:${s.h < 1500 ? 96 : 62}%;width:${640 * s.k}px;height:${640 * s.k}px;margin:-${320 * s.k}px 0 0 -${320 * s.k}px;border-radius:50%;border:${7 * s.k}px solid rgba(255,255,255,.30)}
  .pitch .hl{position:absolute;left:0;right:0;top:${s.h < 1500 ? 96 : 62}%;height:${7 * s.k}px;margin-top:-${3.5 * s.k}px;background:rgba(255,255,255,.30)}
  .grain{position:absolute;inset:0;background:${GRAIN};opacity:.07;mix-blend-mode:overlay}

  /* The one loud thing: Only / N% / the rest of the line. */
  .head{position:relative;display:flex;flex-direction:column;align-items:center;margin-top:${16 * s.k}px}
  .only,.rest{position:relative;z-index:1;font-size:${84 * s.k}px;font-weight:800;letter-spacing:-.035em;line-height:1;color:#fff;text-shadow:0 ${4 * s.k}px ${24 * s.k}px rgba(0,0,0,.6)}
  .rest{font-size:${m.rest * s.k}px;line-height:1.04}
  .big{position:relative;z-index:1;margin:${10 * s.k}px 0 ${2 * s.k}px;font-size:${m.big * s.k}px;font-weight:900;letter-spacing:-.07em;line-height:.86;padding-right:.04em;
    background:linear-gradient(180deg,#fff 30%, ${m.tint});-webkit-background-clip:text;background-clip:text;color:transparent;
    filter:drop-shadow(0 0 ${30 * s.k}px rgba(${m.rgb},.55)) drop-shadow(0 0 ${90 * s.k}px rgba(${m.rgb},.35))}

  /* The card: the mode as the player meets it, held up in front. */
  .card{position:relative;width:100%;margin-top:${44 * s.k}px;padding:${24 * s.k}px ${24 * s.k}px ${22 * s.k}px;border-radius:${34 * s.k}px;
    background:linear-gradient(180deg,#191C25,#0E1016);border:1px solid rgba(255,255,255,.07);text-align:left;
    box-shadow:0 ${40 * s.k}px ${90 * s.k}px rgba(0,0,0,.55),0 ${8 * s.k}px ${20 * s.k}px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.09)}
  .card-h{display:flex;align-items:center;justify-content:space-between;gap:${16 * s.k}px;margin:0 ${6 * s.k}px ${18 * s.k}px;white-space:nowrap;
    font-size:${22 * s.k}px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:${m.accent}}
  .card-h small{font-size:${21 * s.k}px;font-weight:700;letter-spacing:.02em;text-transform:none;color:#81858F}
  .foot{margin:${16 * s.k}px ${6 * s.k}px 0;text-align:right;font-size:${22 * s.k}px;font-weight:700;color:#81858F}
  .foot b{color:${m.accent}}

  .lockup{position:relative;margin-top:auto;padding-top:${34 * s.k}px;display:flex;align-items:center;gap:${26 * s.k}px;text-align:left;text-shadow:0 2px ${16 * s.k}px rgba(0,0,0,.6)}
  .lockup>img{width:${112 * s.k}px;height:${112 * s.k}px;border-radius:${25 * s.k}px;box-shadow:0 0 0 2px rgba(255,255,255,.12)}
  .lockup b{display:block;font-size:${44 * s.k}px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
  .badges{display:flex;gap:${14 * s.k}px;margin-top:${12 * s.k}px}
  .badges img{display:block;height:${58 * s.k}px;width:auto}
  ${m.css(s)}
</style></head><body>
  <div class="crowd">${flashes(s)}</div>${lampBank('l')}${lampBank('r')}
  <div class="bw"><div class="beam l"></div><div class="beam r"></div></div>
  <div class="pitch"><div class="hl"></div><div class="cc"></div></div><div class="grain"></div>
  <div class="safe">
    <div class="head"><div class="only">Only</div><div class="big">${m.pct}%</div><div class="rest">${m.rest_html}</div></div>
    ${m.card(s)}
    ${lockup}
  </div></body></html>`;

// Each % is the Chief marketer's figure, rounded to a whole number (Alex: no decimals).


// 1. DAILY 7. Question q_7eac83, passed by the bank-verifier. 2.0% of 2,652
// results got 7 out of 7. The four options as the app draws them
// (quizQuestion.css: a letter well, then the text), none marked right.
const D7_Q = 'Jürgen Klinsmann marked his goals for Spurs in 1994 with which cheeky trademark celebration?';
const D7_OPTS = ['A swan dive', 'A backflip', 'A cartwheel', 'Kissing the badge'];
const daily7 = {
  accent: '#FFC107', rgb: '255,170,0', tint: '#FFE7A3',
  pct: Math.round(2.0), big: 280, rest: 84, rest_html: 'got 7 out of 7.',
  css: (s) => `
    .q{margin:0 ${6 * s.k}px ${24 * s.k}px;font-size:${41 * s.k}px;font-weight:700;line-height:1.3;letter-spacing:-.012em;color:#fff}
    .os{display:flex;flex-direction:column;gap:${12 * s.k}px}
    .o{display:flex;align-items:center;gap:${20 * s.k}px;min-height:${84 * s.k}px;padding:${10 * s.k}px ${22 * s.k}px;border-radius:${24 * s.k}px;background:#13151C;
      box-shadow:inset 0 0 0 1px rgba(255,255,255,.05);font-size:${35 * s.k}px;font-weight:600;color:#F2F3F6;letter-spacing:-.01em}
    .o span{flex:none;display:grid;place-items:center;width:${54 * s.k}px;height:${54 * s.k}px;border-radius:${16 * s.k}px;background:#1E222C;color:#9BA0B8;font-size:${26 * s.k}px;font-weight:700}`,
  card: () => `<div class="card">
      <div class="card-h">A Ball IQ question</div>
      <div class="q">${D7_Q}</div>
      <div class="os">${D7_OPTS.map((o, i) => `<div class="o"><span>${'ABCD'[i]}</span>${o}</div>`).join('')}</div>
      <div class="foot">Answer in the app.</div>
    </div>`,
};

const DIRECTIONS = { daily7 };

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, m] of Object.entries(DIRECTIONS)) {
  if (ONLY.length && !ONLY.includes(name)) continue;
  for (const [size, s] of Object.entries(SIZES)) {
    await page.setViewportSize({ width: s.w, height: s.h });
    await page.setContent(stage(s, m), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // Nothing may leave the safe area, or crowd the next block: report it.
    const over = await page.evaluate(() => {
      const safe = document.querySelector('.safe').getBoundingClientRect();
      return [...document.querySelectorAll('.safe *')].filter((el) => {
        if (el.closest('.big')) return false;
        const r = el.getBoundingClientRect();
        return r.width && (r.left < safe.left - 0.5 || r.right > safe.right + 0.5 || r.top < safe.top - 0.5 || r.bottom > safe.bottom + 0.5);
      }).map((el) => el.className || el.tagName);
    });
    const gap = await page.evaluate(() => Math.round(document.querySelector('.lockup').getBoundingClientRect().top - document.querySelector('.card').getBoundingClientRect().bottom));
    await page.screenshot({ path: join(OUT, `end-${name}-${size}.png`) });
    console.log(`end-${name}-${size}.png  card-to-lockup ${gap}px${over.length ? `  OUTSIDE SAFE AREA: ${over.join(', ')}` : ''}`);
  }
}
await browser.close();
