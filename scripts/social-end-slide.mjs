// The Ball IQ slide that ends a Shithousery HQ carousel or TikTok photo deck
// (Chief marketer brief, 6 Dec 2026: "just better promo design, the entire
// look"). Three whole-look directions, each at both sizes:
//   1080x1920 TikTok: everything inside x 0-920, y 270-1700 (TikTok's buttons
//             sit on the right, its caption and bar at the bottom)
//   1080x1350 Instagram
// The test slide is the Premier League wins list (Top 10 No. 29, 8 Nov 2026,
// a past list that never comes back): 1 of 46 players named all ten, 2%.
// NO ANSWER NAMES, EVER: nothing from any list is drawn, only its title and
// the share who got it all. Every number is real.
// Alex's verdicts the brief carries: yes to "Only 2% got all ten." and "Be in
// the 2%."; no to revealing answers, to decimals, and to "43% couldn't name
// a single one".
// The words stay off the promo classifiers (social skill): no "free", no
// "download", no "app", no store badges. "Search Ball IQ" does the job.
//
//   node scripts/social-end-slide.mjs [outDir]
//   -> end-<direction>-1080x1920.png, end-<direction>-1080x1350.png
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = process.argv[2] || join(ROOT, 'marketing/social/end-slide');
mkdirSync(OUT, { recursive: true });
const icon = `data:image/png;base64,${readFileSync(join(ROOT, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')).toString('base64')}`;
const font = (f) => `data:font/woff2;base64,${readFileSync(join(ROOT, 'public/fonts', f)).toString('base64')}`;

// The test slide's facts. Change these three lines for another list.
const LIST = 'Premier League wins';
const PLAYED = 46, ALL_TEN = 1; // Top 10 No. 29, 8 Nov 2026
const PCT = Math.round((ALL_TEN / PLAYED) * 100); // 2, a whole number: no decimals

// The icon's own pitch: its two halves, sampled from the 1024px icon.
const PITCH = 'rgb(36,121,58)', PITCH_DARK = 'rgb(15,58,27)';
const GREEN = '#58CC02', T10 = '#FF9B7A', BG = '#0B0C10';

const SIZES = {
  // left, top, width, height of the area that must hold everything
  '1080x1920': { w: 1080, h: 1920, safe: [0, 270, 920, 1430], pad: 70, k: 1 },
  '1080x1350': { w: 1080, h: 1350, safe: [0, 0, 1080, 1350], pad: 90, k: 0.86 },
};

const base = (s, bg, extra = '') => `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face{font-family:Inter;src:url(${font('inter-5.3-latin.woff2')}) format('woff2');font-weight:100 900}
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${s.w}px;height:${s.h}px;overflow:hidden}
  body{font-family:Inter,system-ui,sans-serif;color:#fff;background:${bg};position:relative;-webkit-font-smoothing:antialiased;font-feature-settings:'ss01','cv11'}
  .safe{position:absolute;left:${s.safe[0]}px;top:${s.safe[1]}px;width:${s.safe[2]}px;height:${s.safe[3]}px;padding:${s.pad}px;display:flex;flex-direction:column;align-items:center;text-align:center}
  .eyebrow{font-size:${30 * s.k}px;font-weight:700;letter-spacing:.16em;text-transform:uppercase}
  .lockup{margin-top:auto;display:flex;align-items:center;gap:${26 * s.k}px;text-align:left}
  .lockup img{width:${112 * s.k}px;height:${112 * s.k}px;border-radius:${25 * s.k}px;box-shadow:0 0 0 2px rgba(255,255,255,.12)}
  .lockup b{display:block;font-size:${44 * s.k}px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
  .lockup span{display:block;margin-top:${6 * s.k}px;font-size:${28 * s.k}px;font-weight:600;opacity:.62;letter-spacing:-.005em}
  ${extra}
</style></head><body>`;
const lockup = `<div class="lockup"><img src="${icon}" alt=""><div><b>Ball IQ: Football Quiz</b><span>Search Ball IQ · iPhone and Android</span></div></div>`;

// A. HALFWAY LINE. The icon blown up to the whole slide: the pitch's two
// halves, the halfway line, and the 2% sitting on it where the Q sits.
const halfway = (s) => base(s, PITCH, `
  .only,.rest{font-size:${92 * s.k}px;font-weight:800;letter-spacing:-.035em;line-height:1}
  .only{margin-top:${118 * s.k}px}
  .big{position:relative;margin:${18 * s.k}px 0 ${6 * s.k}px;font-size:${470 * s.k}px;font-weight:900;letter-spacing:-.07em;line-height:.86;padding-right:.04em}
  .big i{position:relative;z-index:1;font-style:normal}
  .big::before{content:"";position:absolute;left:-3000px;right:-3000px;top:50%;bottom:-3000px;background:${PITCH_DARK};z-index:-1}
  .big::after{content:"";position:absolute;left:-3000px;right:-3000px;top:50%;height:${14 * s.k}px;margin-top:-${7 * s.k}px;background:#fff}
  .be{margin-top:${120 * s.k}px;font-size:${66 * s.k}px;font-weight:800;letter-spacing:-.03em}
  .be u{text-decoration:none;box-shadow:inset 0 -${12 * s.k}px 0 ${GREEN}}
`) + `<div class="safe">
  <div class="eyebrow" style="opacity:.78">Top 10 · ${LIST}</div>
  <div class="only">Only</div>
  <div class="big"><i>${PCT}%</i></div>
  <div class="rest">got all ten.</div>
  <div class="be">Be in the <u>${PCT}%</u>.</div>
  ${lockup}
</div></body></html>`;

// B. ONE DOT. Everyone who played that day, one dot each. One is lit.
const dots = (s) => {
  const lit = 29; // a dot in the middle of the field, not the first
  const d = Array.from({ length: PLAYED }, (_, i) => `<i${i === lit ? ' class="on"' : ''}></i>`).join('');
  return base(s, `radial-gradient(70% 38% at 50% 46%, rgba(88,204,2,.10), transparent 70%), ${BG}`, `
  .eyebrow{color:#9BA0B8}
  h1{margin-top:${64 * s.k}px;font-size:${84 * s.k}px;font-weight:800;letter-spacing:-.035em;line-height:1.04}
  h1 em{font-style:normal;color:#9BA0B8}
  .field{margin-top:${84 * s.k}px;display:grid;grid-template-columns:repeat(8,${62 * s.k}px);gap:${26 * s.k}px}
  .field i{width:${62 * s.k}px;height:${62 * s.k}px;border-radius:50%;background:#242730}
  .field i.on{background:${GREEN};box-shadow:0 0 0 ${10 * s.k}px rgba(88,204,2,.16),0 0 ${70 * s.k}px rgba(88,204,2,.55)}
  .be{margin-top:${96 * s.k}px;font-size:${96 * s.k}px;font-weight:900;letter-spacing:-.045em;line-height:1}
`) + `<div class="safe">
  <div class="eyebrow">Top 10 · ${LIST}</div>
  <h1><em>${PLAYED} played.</em><br>${ALL_TEN} named all ten.</h1>
  <div class="field">${d}</div>
  <div class="be">Be in the ${PCT}%.</div>
  ${lockup}
</div></body></html>`;
};

// C. THE EMPTY TEN. The game itself, as the player meets it: the board with
// all ten ranks open. Nothing on it is an answer.
const board = (s) => {
  const tiles = Array.from({ length: 10 }, (_, i) => `<div class="t"><span>${i + 1}</span></div>`).join('');
  return base(s, BG, `
  .eyebrow{color:${T10}}
  h1{margin-top:${22 * s.k}px;font-size:${88 * s.k}px;font-weight:800;letter-spacing:-.035em;line-height:1.04;text-wrap:balance}
  h1 em{font-style:normal;color:${T10}}
  .board{margin-top:${70 * s.k}px;width:100%;display:grid;grid-template-rows:repeat(5,auto);grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:${16 * s.k}px ${16 * s.k}px}
  .t{display:flex;align-items:center;height:${108 * s.k}px;padding:0 ${22 * s.k}px;border-radius:${24 * s.k}px;background:#13151C}
  .t span{display:grid;place-items:center;width:${54 * s.k}px;height:${54 * s.k}px;border-radius:${16 * s.k}px;background:#1B1E27;color:#81858F;font-size:${26 * s.k}px;font-weight:700;font-variant-numeric:tabular-nums}
  .be{margin-top:${74 * s.k}px;font-size:${76 * s.k}px;font-weight:800;letter-spacing:-.035em;line-height:1}
  .cheek{margin-top:${22 * s.k}px;font-size:${32 * s.k}px;font-weight:600;color:#9BA0B8}
`) + `<div class="safe">
  <div class="eyebrow">Top 10 · ${LIST}</div>
  <h1>Only <em>${PCT}%</em> got all ten.</h1>
  <div class="board">${tiles}</div>
  <div class="be">Be in the ${PCT}%.</div>
  <div class="cheek">The other ${100 - PCT}% are in the comments.</div>
  ${lockup}
</div></body></html>`;
};

const DIRECTIONS = { 'a-halfway': halfway, 'b-one-dot': dots, 'c-empty-ten': board };

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, make] of Object.entries(DIRECTIONS)) {
  for (const [size, s] of Object.entries(SIZES)) {
    await page.setViewportSize({ width: s.w, height: s.h });
    await page.setContent(make(s), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // Nothing may leave the safe area: report what does.
    const over = await page.evaluate(() => {
      const safe = document.querySelector('.safe').getBoundingClientRect();
      return [...document.querySelectorAll('.safe *')].filter((el) => {
        if (el.closest('.big')) return false; // the halfway line runs edge to edge on purpose
        const r = el.getBoundingClientRect();
        return r.width && (r.left < safe.left - 0.5 || r.right > safe.right + 0.5 || r.top < safe.top - 0.5 || r.bottom > safe.bottom + 0.5);
      }).map((el) => el.className || el.tagName);
    });
    await page.screenshot({ path: join(OUT, `end-${name}-${size}.png`) });
    console.log(`end-${name}-${size}.png${over.length ? `  OUTSIDE SAFE AREA: ${over.join(', ')}` : ''}`);
  }
}
await browser.close();
