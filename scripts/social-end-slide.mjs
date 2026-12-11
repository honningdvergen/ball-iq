// The Ball IQ slide that ends a Shithousery HQ carousel or TikTok photo deck
// (Chief marketer brief, 6 Dec 2026: "just better promo design, the entire
// look"). Round 2 (Alex: "why empty list though? and is it not a bit
// bland now?") added the clue board; round 3 keeps E, under the lights, on
// a livelier list with three ranks filled in. Both sizes:
//   1080x1920 TikTok: everything inside x 0-920, y 270-1700 (TikTok's buttons
//             sit on the right, its caption and bar at the bottom)
//   1080x1350 Instagram
// The slide is the La Liga top scorers list (Top 10 No. 19, 29 Oct 2026, a
// past daily that is never scheduled again): 2 of 36 players named all ten, 6%.
// Names: only the three ranks Alex chose to fill in (round 3). Never a name
// from today's or a future list. Every number is real.
// Alex's verdicts the brief carries: yes to "Only 2% got all ten." and "Be in
// the 2%." (now 6%); no to decimals, and to "43% couldn't name a single one".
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
const LIST = 'La Liga all-time scorers';
const PLAYED = 36, ALL_TEN = 2; // Top 10 No. 19, 29 Oct 2026 (Chief marketer's figures)
const PCT = Math.round((ALL_TEN / PLAYED) * 100); // 6 (5.6), a whole number: no decimals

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
  .lockup>img{width:${112 * s.k}px;height:${112 * s.k}px;border-radius:${25 * s.k}px;box-shadow:0 0 0 2px rgba(255,255,255,.12)}
  .lockup b{display:block;font-size:${44 * s.k}px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
  .lockup span{display:block;margin-top:${6 * s.k}px;font-size:${32 * s.k}px;font-weight:600;color:rgba(255,255,255,.85);letter-spacing:-.005em}
  .lockup span strong{font-weight:800;color:#fff}
  ${extra}
</style></head><body>`;
const lockup = `<div class="lockup"><img src="${icon}" alt=""><div><b>Ball IQ: Football Quiz</b><span>Search <strong>Ball IQ</strong> · iPhone and Android</span></div></div>`;

// The clue board (round 2, Alex: "why empty list though? and is it not a bit
// bland now?"). All ten rows as the player meets them: the rank, the count,
// no name. The counts are the list's own clues, checked on StatMuse on 6 Dec
// 2026 (Chief marketer). The reader should think "407 wins... that's" and
// need the app to check. A count is not an answer; a name would be.
// Round 3 (Alex: "choose one of the exciting ones ... fill in 3, 5 and 8"):
// a past list, played once as a daily and never scheduled again. Three ranks
// are shown found, in the app's found style, the rest stay hidden. The counts
// and the three names are the Chief marketer's, by Alex's choice of ranks.
// Fact-checked 6 Dec 2026 (social-fact-checker: Wikipedia list as of 2 Dec
// 2026, StatMuse, RSSSF). Rank 9 is 219, not the list file's 217: Wikipedia,
// RSSSF and the club split (166 + 53) give 219, only StatMuse gives 217.
// Rank 3 (251; StatMuse 252) and rank 10 (212; RSSSF 211) follow the majority.
const CLUES = [474, 311, 251, 238, 234, 228, 227, 221, 219, 212];
const FOUND = { 3: 'Telmo Zarra', 5: 'Hugo Sánchez', 8: 'César' };
const UNIT = 'goals';
const AS_OF = 'La Liga only, to the end of 2025-26';

// The app's Top 10 board, drawn big: ranks 1-5 down the left, 6-10 down the
// right, a plain dark tile, the rank on a dark chip. The card around it gives
// it weight on the pitch.
const boardCss = (s, card) => `
  .card{position:relative;width:100%;padding:${22 * s.k}px ${22 * s.k}px ${18 * s.k}px;border-radius:${34 * s.k}px;background:${card};
    box-shadow:0 ${40 * s.k}px ${90 * s.k}px rgba(0,0,0,.55),0 ${8 * s.k}px ${20 * s.k}px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.09)}
  .card-h{display:flex;align-items:center;justify-content:space-between;margin:0 ${6 * s.k}px ${16 * s.k}px;gap:${16 * s.k}px;font-size:${22 * s.k}px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:${T10};white-space:nowrap}
  .card-h small{font-size:${21 * s.k}px;font-weight:700;letter-spacing:.02em;text-transform:none;color:#81858F}
  .board{display:grid;grid-template-rows:repeat(5,auto);grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:${12 * s.k}px ${12 * s.k}px}
  .t{display:flex;align-items:center;gap:${18 * s.k}px;height:${74 * s.k}px;padding:0 ${16 * s.k}px;border-radius:${22 * s.k}px;background:#13151C}
  .t span{flex:none;display:grid;place-items:center;width:${50 * s.k}px;height:${50 * s.k}px;border-radius:${15 * s.k}px;background:#1B1E27;color:#81858F;font-size:${25 * s.k}px;font-weight:700;font-variant-numeric:tabular-nums}
  /* An open rank, as in round 3 (Alex, 6 Dec: the dashed "?" box "made it
     look worse"): the chip, then the count, big, on its own. */
  .t b{font-size:${38 * s.k}px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
  .t em{margin-left:${10 * s.k}px;font-style:normal;font-size:${27 * s.k}px;font-weight:600;color:#9BA0B8}
  /* A found rank: its name over its count. */
  .t>div{min-width:0;flex:1;line-height:1.1;text-align:left}
  .t p{margin-top:${5 * s.k}px;font-size:${25 * s.k}px;font-weight:700;font-variant-numeric:tabular-nums}
  .card-h small{display:flex;align-items:center;gap:${14 * s.k}px}
  .card-h i{font-style:normal;padding:${5 * s.k}px ${14 * s.k}px;border-radius:999px;background:rgba(255,155,122,.16);color:${T10};font-size:${22 * s.k}px;font-weight:800;font-variant-numeric:tabular-nums}
  /* A found rank, as in the app: one step lighter, the chip in the mode's
     colour with a dark number, the name white, the count in the mode's colour. */
  .t.is-found{background:#1E222C}
  .t.is-found span{background:${T10};color:#2A1208}
  .t.is-found strong{display:block;height:${30 * s.k}px;font-size:${30 * s.k}px;line-height:${30 * s.k}px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}
  .t.is-found p{color:${T10}}
  .foot{margin:${14 * s.k}px ${6 * s.k}px 0;text-align:right;font-size:${21 * s.k}px;font-weight:600;color:#6B6F7B}
`;
const boardHtml = `<div class="card">
    <div class="card-h">Top 10 · ${LIST}<small>Name all ten<i>${Object.keys(FOUND).length}/10</i></small></div>
    <div class="board">${CLUES.map((c, i) => FOUND[i + 1]
      ? `<div class="t is-found"><span>${i + 1}</span><div><strong>${FOUND[i + 1]}</strong><p>${c} ${UNIT}</p></div></div>`
      : `<div class="t"><span>${i + 1}</span><b>${c}</b><em>${UNIT}</em></div>`).join('')}</div>
    <div class="foot">${AS_OF}</div>
  </div>`;

// The one loud thing, the same words in both: Only / 2% / got all ten.
const headCss = (s, size) => `
  .head{position:relative;display:flex;flex-direction:column;align-items:center}
  .only,.rest{position:relative;z-index:1;font-size:${84 * s.k}px;font-weight:800;letter-spacing:-.035em;line-height:1}
  .big{position:relative;z-index:1;margin:${10 * s.k}px 0 ${2 * s.k}px;font-size:${size * s.k}px;font-weight:900;letter-spacing:-.07em;line-height:.86;padding-right:.04em}
  .be{margin-top:auto;padding-top:${44 * s.k}px;font-size:${62 * s.k}px;font-weight:800;letter-spacing:-.03em;line-height:1}
  .lockup{margin-top:${34 * s.k}px}
  /* Positioned, so the card's shadow (a positioned box) paints under them, not over. */
  .be,.lockup{position:relative}
`;
const headHtml = `<div class="head"><div class="only">Only</div><div class="big">${PCT}%</div><div class="rest">got all ten.</div></div>`;
const tail = `<div class="be">Be in the ${PCT}%.</div>
  ${lockup}`;

// E. UNDER THE LIGHTS. Night match: a black sky, two floodlight banks, soft
// beams through the haze, flashes in the stands, the pitch with its centre
// circle running away under them, the % lit like a scoreboard and the board
// held up in front. Round 4 polish: real lamp banks with bloom, blurred
// beams, film grain, crowd flashes, pitch markings.
// { badges: true } swaps the search line for the two official store badges
// (public/badges, the art the site uses), for Alex to compare.
const lampBank = (side) => `<div class="bloom ${side}"></div><div class="fl ${side}">${'<i></i>'.repeat(10)}</div>`;
// Flashes in the stands: fixed points (no randomness, so every render is the
// same), down both sides where the board does not cover them.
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
const badge = (f) => `data:${f.endsWith('svg') ? 'image/svg+xml' : 'image/png'};base64,${readFileSync(join(ROOT, 'public/badges', f)).toString('base64')}`;
const night = (s, { badges = false, story = false } = {}) => base(s, BG, `
  body{background:
    radial-gradient(55% 30% at 50% 30%, rgba(88,204,2,.16), transparent 70%),
    linear-gradient(180deg, #05060A 0%, #0B0C10 46%, #08130B 100%)}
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
  .pitch{position:absolute;left:-30%;right:-30%;bottom:-${80 * s.k}px;height:${s.h * 0.5}px;transform:perspective(${900 * s.k}px) rotateX(52deg);transform-origin:50% 100%;overflow:hidden;
    background:
      linear-gradient(180deg, rgba(11,12,16,1) 0%, rgba(11,12,16,0) 30%),
      repeating-linear-gradient(90deg, rgba(255,255,255,.055) 0 ${90 * s.k}px, transparent ${90 * s.k}px ${180 * s.k}px),
      radial-gradient(60% 80% at 50% 30%, rgba(255,255,230,.10), transparent 70%),
      linear-gradient(180deg, ${PITCH_DARK}, ${PITCH})}
  .pitch .cc{position:absolute;left:${s.h < 1500 || story ? 50 : ((460 + 0.3 * 1080) / (1.6 * 1080)) * 100}%;top:${s.h < 1500 ? 96 : 62}%;width:${640 * s.k}px;height:${640 * s.k}px;margin:-${320 * s.k}px 0 0 -${320 * s.k}px;border-radius:50%;border:${7 * s.k}px solid rgba(255,255,255,.30)}
  .pitch .hl{position:absolute;left:0;right:0;top:${s.h < 1500 ? 96 : 62}%;height:${7 * s.k}px;margin-top:-${3.5 * s.k}px;background:rgba(255,255,255,.30)}
  .grain{position:absolute;inset:0;background:${GRAIN};opacity:.07;mix-blend-mode:overlay}
  .big{background:linear-gradient(180deg,#fff 30%, #DFFFC4);-webkit-background-clip:text;background-clip:text;color:transparent;
    filter:drop-shadow(0 0 ${30 * s.k}px rgba(88,204,2,.55)) drop-shadow(0 0 ${90 * s.k}px rgba(88,204,2,.35))}
  .only,.rest{color:#fff;text-shadow:0 ${4 * s.k}px ${24 * s.k}px rgba(0,0,0,.6)}
  .card{margin-top:${48 * s.k}px;border:1px solid rgba(255,255,255,.07)}
  .lockup,.be{text-shadow:0 2px ${16 * s.k}px rgba(0,0,0,.6)}
  .head{margin-top:${16 * s.k}px}
  .badges{display:flex;gap:${14 * s.k}px;margin-top:${12 * s.k}px}
  .badges img{display:block;height:${58 * s.k}px;width:auto}
  ${headCss(s, 280)}${boardCss(s, 'linear-gradient(180deg,#191C25,#0E1016)')}
  /* Instagram: no dead band above the call, and the grass drops below the name. */
  ${s.h < 1500 ? `.be{margin-top:${25 * s.k}px}.pitch{bottom:-${170 * s.k}px}` : ''}
  ${story ? storyCss(s) : ''}
`) + `<div class="crowd">${flashes(s)}</div>${lampBank('l')}${lampBank('r')}
  <div class="bw"><div class="beam l"></div><div class="beam r"></div></div>
  <div class="pitch"><div class="hl"></div><div class="cc"></div></div><div class="grain"></div>
  <div class="safe">
  ${headHtml}
  ${boardHtml}
  ${story ? storyTail : badges ? tail.replace(lockup, lockupBadges) : tail}
</div></body></html>`;
const lockupBadges = `<div class="lockup"><img src="${icon}" alt=""><div><b>Ball IQ: Football Quiz</b><div class="badges"><img src="${badge('app-store.svg')}" alt="Download on the App Store"><img src="${badge('google-play.png')}" alt="Get it on Google Play"></div></div></div>`;

const DIRECTIONS = { 'e-night': night, 'e-night-badges': (s) => night(s, { badges: true }) };

// Instagram Story of the frozen A (Chief marketer, 7 Dec 2026): the same
// head and board, then an empty band of 260 px for the link sticker the
// poster adds, then the small mark. The top 250 px and bottom 340 px carry
// no text. No "Be in the" line, no URL. Rendered only at this one size.
const STORY = { w: 1080, h: 1920, safe: [0, 250, 1080, 1330], pad: 0, k: 0.92 };
const storyCss = (s) => `
  .safe{padding:0 ${90}px}
  .head{margin-top:auto}
  .big{font-size:${230 * s.k}px}
  .card{margin-top:${36 * s.k}px}
  .band{flex:none;width:100%;height:260px}
  .lockup{margin-top:auto}
  .lockup span{font-size:${27 * s.k}px;color:rgba(255,255,255,.78)}
  .lockup .srch{display:block;margin-top:${3 * s.k}px;font-size:${23 * s.k}px;font-weight:600;color:rgba(255,255,255,.6);letter-spacing:-.005em}
  .lockup .srch strong{font-weight:800;color:rgba(255,255,255,.9)}
`;
// Round 3: the same footer as every other file, the full name with the
// mode's line under it; no badges on a Story (the link sticker does that).
const storyTail = `<div class="band"></div>
  ${lockup.replace(/<span>.*<\/span>/, '<span>Top 10. Name all ten.</span><small class="srch">Search <strong>Ball IQ</strong></small>')}`;
// Round 6: the line says what the mode is, not "a new list every day" (the
// Top 10 log ends 31 Jan), and the search line is back as the real path in.
const EXTRA = [['top10-laliga', STORY, (s) => night(s, { story: true })]];

const browser = await chromium.launch();
const page = await browser.newPage();
const RUNS = [...Object.entries(DIRECTIONS).flatMap(([name, make]) => Object.entries(SIZES).map(([size, s]) => [name, size, s, make])),
  ...EXTRA.map(([name, s, make]) => [name, `story-${s.w}x${s.h}`, s, make])];
for (const [name, size, s, make] of RUNS) {
  {
    await page.setViewportSize({ width: s.w, height: s.h });
    await page.setContent(make(s), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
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
