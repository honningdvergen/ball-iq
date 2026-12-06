// The Ball IQ slide that ends a Shithousery HQ carousel or TikTok photo deck
// (Chief marketer brief, 6 Dec 2026: "just better promo design, the entire
// look"). Round 2 (Alex: "why empty list though? and is it not a bit
// bland now?"): two versions of direction A with the clue board, each at both sizes:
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

// The clue board (round 2, Alex: "why empty list though? and is it not a bit
// bland now?"). All ten rows as the player meets them: the rank, the count,
// no name. The counts are the list's own clues, checked on StatMuse on 6 Dec
// 2026 (Chief marketer). The reader should think "407 wins... that's" and
// need the app to check. A count is not an answer; a name would be.
const CLUES = [407, 349, 336, 321, 311, 291, 284, 280, 280, 266];
const UNIT = 'wins';
const AS_OF = 'To the end of 2025-26';

// The app's Top 10 board, drawn big: ranks 1-5 down the left, 6-10 down the
// right, a plain dark tile, the rank on a dark chip. The card around it gives
// it weight on the pitch.
const boardCss = (s, card) => `
  .card{position:relative;width:100%;padding:${22 * s.k}px ${22 * s.k}px ${18 * s.k}px;border-radius:${34 * s.k}px;background:${card};
    box-shadow:0 ${40 * s.k}px ${90 * s.k}px rgba(0,0,0,.55),0 ${8 * s.k}px ${20 * s.k}px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.09)}
  .card-h{display:flex;align-items:center;justify-content:space-between;margin:0 ${6 * s.k}px ${16 * s.k}px;font-size:${25 * s.k}px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${T10}}
  .card-h small{font-size:${22 * s.k}px;font-weight:700;letter-spacing:.02em;text-transform:none;color:#81858F}
  .board{display:grid;grid-template-rows:repeat(5,auto);grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:${12 * s.k}px ${12 * s.k}px}
  .t{display:flex;align-items:center;gap:${18 * s.k}px;height:${74 * s.k}px;padding:0 ${16 * s.k}px;border-radius:${22 * s.k}px;background:#13151C}
  .t span{flex:none;display:grid;place-items:center;width:${50 * s.k}px;height:${50 * s.k}px;border-radius:${15 * s.k}px;background:#1B1E27;color:#81858F;font-size:${25 * s.k}px;font-weight:700;font-variant-numeric:tabular-nums}
  .t b{font-size:${38 * s.k}px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
  .t em{margin-left:${10 * s.k}px;font-style:normal;font-size:${27 * s.k}px;font-weight:600;color:#9BA0B8}
  .foot{margin:${14 * s.k}px ${6 * s.k}px 0;text-align:right;font-size:${21 * s.k}px;font-weight:600;color:#6B6F7B}
`;
const boardHtml = `<div class="card">
    <div class="card-h">Top 10 · ${LIST}<small>Name all ten</small></div>
    <div class="board">${CLUES.map((c, i) => `<div class="t"><span>${i + 1}</span><b>${c}</b><em>${UNIT}</em></div>`).join('')}</div>
    <div class="foot">${AS_OF}</div>
  </div>`;

// The one loud thing, the same words in both: Only / 2% / got all ten.
const headCss = (s, size) => `
  .head{position:relative;display:flex;flex-direction:column;align-items:center}
  .only,.rest{position:relative;z-index:1;font-size:${84 * s.k}px;font-weight:800;letter-spacing:-.035em;line-height:1}
  .big{position:relative;z-index:1;margin:${10 * s.k}px 0 ${2 * s.k}px;font-size:${size * s.k}px;font-weight:900;letter-spacing:-.07em;line-height:.86;padding-right:.04em}
  .be{margin-top:auto;font-size:${62 * s.k}px;font-weight:800;letter-spacing:-.03em;line-height:1}
  .be u{text-decoration:none;box-shadow:inset 0 -${11 * s.k}px 0 ${GREEN}}
  .lockup{margin-top:${34 * s.k}px}
  /* Positioned, so the card's shadow (a positioned box) paints under them, not over. */
  .be,.lockup{position:relative}
`;
const headHtml = `<div class="head"><div class="only">Only</div><div class="big">${PCT}%</div><div class="rest">got all ten.</div></div>`;
const tail = `<div class="be">Be in the <u>${PCT}%</u>.</div>
  ${lockup}`;

// D. FLOODLIT HALFWAY. Direction A with life: the icon's two halves now a
// mown pitch under the lights, the centre circle round the 2%, the halfway
// line through it, and the board laid on the dark half like a team sheet.
const floodlit = (s) => {
  const stripe = 46 * s.k * 2.4;
  const mown = (c) => `repeating-linear-gradient(180deg, ${c} 0 ${stripe}px, rgba(255,255,255,.045) ${stripe}px ${stripe * 2}px)`;
  return base(s, PITCH_DARK, `
  body{background:
    radial-gradient(60% 34% at 50% -6%, rgba(255,255,240,.30), transparent 70%),
    radial-gradient(120% 70% at 50% 110%, rgba(0,0,0,.55), transparent 60%),
    ${PITCH_DARK}}
  .half{position:absolute;left:0;right:0;top:0;height:var(--line);background:${mown('rgba(0,0,0,0)')}, ${PITCH}}
  .low{position:absolute;left:0;right:0;top:var(--line);bottom:0;background:${mown('rgba(0,0,0,0)')}}
  .lightL,.lightR{position:absolute;top:-${120 * s.k}px;width:${700 * s.k}px;height:${700 * s.k}px;border-radius:50%;background:radial-gradient(closest-side, rgba(255,255,235,.22), transparent)}
  .lightL{left:-${300 * s.k}px}.lightR{right:-${300 * s.k}px}
  .vig{position:absolute;inset:0;box-shadow:inset 0 0 ${260 * s.k}px rgba(0,0,0,.45)}
  .line{position:absolute;left:0;right:0;top:var(--line);height:${12 * s.k}px;margin-top:-${6 * s.k}px;background:rgba(255,255,255,.92)}
  .circle{position:absolute;left:50%;top:var(--line);width:var(--ring);height:var(--ring);margin:calc(var(--ring) / -2) 0 0 calc(var(--ring) / -2);border-radius:50%;border:${12 * s.k}px solid rgba(255,255,255,.92)}
  .spot{position:absolute;left:50%;top:var(--line);width:${30 * s.k}px;height:${30 * s.k}px;margin:-${15 * s.k}px 0 0 -${15 * s.k}px;border-radius:50%;background:#fff}
  .big{text-shadow:0 ${10 * s.k}px ${40 * s.k}px rgba(0,0,0,.35)}
  .only,.rest{text-shadow:0 ${4 * s.k}px ${20 * s.k}px rgba(0,0,0,.3)}
  .head{padding:${44 * s.k}px 0 0}
  .card{margin-top:${110 * s.k}px}
  ${headCss(s, 300)}${boardCss(s, 'rgba(11,12,16,.94)')}
`) + `<div class="half"></div><div class="low"></div><div class="lightL"></div><div class="lightR"></div><div class="vig"></div>
  <div class="line"></div><div class="circle"></div>
  <div class="safe">
  ${headHtml}
  ${boardHtml}
  ${tail}
</div></body></html>`;
};

// E. UNDER THE LIGHTS. Night match: a black sky, two floodlights, the pitch
// running away under them, the 2% lit like a scoreboard and the board held
// up in front of the pitch.
const night = (s) => base(s, BG, `
  body{background:
    radial-gradient(55% 30% at 50% 30%, rgba(88,204,2,.16), transparent 70%),
    linear-gradient(180deg, #05060A 0%, #0B0C10 46%, #08130B 100%)}
  .fl{position:absolute;top:${150 * s.k}px;width:${170 * s.k}px;height:${46 * s.k}px;border-radius:${10 * s.k}px;
    background:repeating-linear-gradient(90deg,#fffbe8 0 ${34 * s.k}px, rgba(255,255,255,.25) ${34 * s.k}px ${42 * s.k}px);
    box-shadow:0 0 ${40 * s.k}px ${10 * s.k}px rgba(255,250,220,.55),0 0 ${220 * s.k}px ${70 * s.k}px rgba(255,250,220,.22)}
  .fl.l{left:-${40 * s.k}px;transform:rotate(14deg)}.fl.r{right:-${40 * s.k}px;transform:rotate(-14deg)}
  .beam{position:absolute;top:${165 * s.k}px;width:100%;height:${s.h * 0.8}px;background:linear-gradient(180deg, rgba(255,250,220,.16), rgba(255,250,220,0) 85%)}
  .beam.l{left:0;clip-path:polygon(${40 * s.k}px 0, ${120 * s.k}px 0, 78% 100%, 18% 100%)}
  .beam.r{right:0;clip-path:polygon(calc(100% - ${120 * s.k}px) 0, calc(100% - ${40 * s.k}px) 0, 82% 100%, 22% 100%)}
  .pitch{position:absolute;left:-30%;right:-30%;bottom:-${80 * s.k}px;height:${s.h * 0.5}px;transform:perspective(${900 * s.k}px) rotateX(52deg);transform-origin:50% 100%;
    background:
      linear-gradient(180deg, rgba(11,12,16,1) 0%, rgba(11,12,16,0) 28%),
      repeating-linear-gradient(90deg, rgba(255,255,255,.05) 0 ${90 * s.k}px, transparent ${90 * s.k}px ${180 * s.k}px),
      linear-gradient(180deg, ${PITCH_DARK}, ${PITCH})}
  .big{background:linear-gradient(180deg,#fff 30%, #DFFFC4);-webkit-background-clip:text;background-clip:text;color:transparent;
    filter:drop-shadow(0 0 ${30 * s.k}px rgba(88,204,2,.55)) drop-shadow(0 0 ${90 * s.k}px rgba(88,204,2,.35))}
  .only,.rest{color:#fff}
  .card{margin-top:${56 * s.k}px;border:1px solid rgba(255,255,255,.07)}
  .lockup,.be{text-shadow:0 2px ${16 * s.k}px rgba(0,0,0,.6)}
  .head{margin-top:${70 * s.k}px}
  ${headCss(s, 320)}${boardCss(s, 'linear-gradient(180deg,#191C25,#0E1016)')}
`) + `<div class="beam l"></div><div class="beam r"></div><div class="pitch"></div><div class="fl l"></div><div class="fl r"></div>
  <div class="safe">
  ${headHtml}
  ${boardHtml}
  ${tail}
</div></body></html>`;

const DIRECTIONS = { 'd-floodlit': floodlit, 'e-night': night };

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, make] of Object.entries(DIRECTIONS)) {
  for (const [size, s] of Object.entries(SIZES)) {
    await page.setViewportSize({ width: s.w, height: s.h });
    await page.setContent(make(s), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // Floodlit: put the halfway line and centre circle through the 2%.
    await page.evaluate(() => {
      const big = document.querySelector('.big'), head = document.querySelector('.head');
      const b = big.getBoundingClientRect(), h = head.getBoundingClientRect();
      document.body.style.setProperty('--line', `${b.top + b.height * 0.53}px`);
      document.body.style.setProperty('--ring', `${h.height * 1.5}px`);
    });
    // Nothing may leave the safe area: report what does.
    const over = await page.evaluate(() => {
      const safe = document.querySelector('.safe').getBoundingClientRect();
      return [...document.querySelectorAll('.safe *')].filter((el) => {
        if (el.closest('.big')) return false; // the 2%'s glyph box may overhang; it is the one loud thing
        const r = el.getBoundingClientRect();
        return r.width && (r.left < safe.left - 0.5 || r.right > safe.right + 0.5 || r.top < safe.top - 0.5 || r.bottom > safe.bottom + 0.5);
      }).map((el) => el.className || el.tagName);
    });
    await page.screenshot({ path: join(OUT, `end-${name}-${size}.png`) });
    console.log(`end-${name}-${size}.png${over.length ? `  OUTSIDE SAFE AREA: ${over.join(', ')}` : ''}`);
  }
}
await browser.close();
