// shoot-store-screens.mjs — App Store screenshots, captured and framed.
//
//   npx vite preview --port 4324 --strictPort &
//   node scripts/shoot-store-screens.mjs
//
// ⚠️ WHY THE BROWSER AND NOT THE SIMULATOR.
// The screens that sell the app need a PLAYED-IN account — an empty profile
// reading "No stats yet" is the worst possible store shot. Seeding that on the
// simulator means writing WKWebView's localStorage inside the app container,
// with the app closed, and hoping. Playwright's WEBKIT is the same engine as
// WKWebView, takes localStorage in one line, and at 440x956 @3x produces
// 1320x2868 — pixel-identical to an iPhone 17 Pro Max capture.
//
// ⚠️ THE RATING IS COMPUTED, NOT FAKED. The card is driven by
// computeCard(catStats, _prior, lifetime) in src/lib/ballIqCard.js:
//     rating = 100 x difficulty-weighted mean, shrunk toward BASELINE
// so the numbers below were solved BACKWARDS from a target overall and then
// verified through the real function. Hard-coding a number into the DOM would
// have produced a card whose six sub-ratings do not average to their own
// overall — the kind of detail a screenshot makes permanent.
//
// ⚠️ THE PROFILE AND THE SHARE CARD MUST AGREE. The gallery carries both this
// shot and the saved Ball IQ card (10-iq-card), and they are the same player:
// same name, same face, same rating. A gallery that shows Alex on 82 in the app
// and a different number on the card he shares tells the viewer they are unrelated
// screens — when the entire pitch is that they are the same object.
// 'playwright', not '@playwright/test': only its browsers are installed here (14 Oct 2026).
import { webkit } from 'playwright';
// ⚠️ DERIVE THE DAILY ANSWER IN NODE, NOT IN THE PAGE.
// The first version did `import('/src/lib/wordle.js')` inside the browser —
// that path only exists in dev, so against a BUILT bundle it threw, the answer
// came back null, the typing loop was skipped, and the shot shipped an empty
// board. The screen assertion still passed, because the screen was Footle.
import { getWordleAnswer, gradeWordleGuess } from '../src/lib/wordle.js';
import { pickDailyQuestions } from '../src/lib/dailyDraw.js';
import { dayIndexForDate } from '../src/lib/date.js';
import { QB } from '../src/questions.js';
// Same rule as the Footle answer above: derive in NODE. The Mystery and Trail
// answers ROTATE daily, so a pinned name would silently start producing a
// LOSING board — the shot would still pass its screen assertion and ship a
// failure as marketing.
import { getTrailAnswer } from '../src/lib/trail.js';
import { answerIdForDay, mysteryDayIndex, matchGuess } from '../src/lib/mysteryPlayer.js';
import MYSTERY_SCHEDULE from '../src/data/mysterySchedule.json' with { type: 'json' };
import MYSTERY_POOL from '../src/data/mysteryPool.json' with { type: 'json' };
import MYSTERY_ANSWERS from '../src/data/mysteryAnswers.json' with { type: 'json' };
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

const BASE = process.env.BASE || 'http://localhost:4324';
// Today's Top 10, from the file the app reads.
const TOP10 = JSON.parse(readFileSync(resolve('public/data/top10.json'), 'utf8'));
// Pinned to 14 Oct 2026 (No. 3, England caps: names every buyer knows); the shot
// fixes the page clock to the same day, so the list typed is the list shown.
const TOP10_DAY = new Date('2026-10-14T12:00:00');
// The page clock back at 9:41 today, for a shot that follows one with a fixed day.
const clockToday = async (p) => { try { const t = new Date(); t.setHours(9, 41, 0, 0); await p.clock.setFixedTime(t); } catch { /* older Playwright */ } };
const TOP10_LIST = TOP10.lists[TOP10.log[dayIndexForDate(TOP10_DAY) - TOP10.anchor]];
const TOP10_TODAY = TOP10_LIST.slots.map((x) => x.name);
const TOP10_WRONG = ['Gary Neville', 'Gareth Bale', 'Kevin De Bruyne'].find((n) => !TOP10_TODAY.includes(n));

// ⚠️ THE APP CLEANS ITS OWN URL, AND PLAYWRIGHT CALLS THAT AN INTERRUPTION.
// Every ?game= / ?tab= / ?club= deep link is consumed once and then stripped
// with history.replaceState (App.jsx ~6433), so a goto waiting for
// 'networkidle' races the app's own rewrite and throws "interrupted by another
// navigation to /play". The navigation SUCCEEDED — only the wait lost. Swallow
// exactly that error, then settle; anything else still throws.
async function gotoApp(p, path) {
  try {
    await p.goto(BASE + path, { waitUntil: 'domcontentloaded' });
  } catch (e) {
    if (!/interrupted by another navigation/i.test(e && e.message || '')) throw e;
  }
  await p.waitForLoadState('networkidle').catch(() => {});
  // Re-apply after EVERY navigation: a goto is a fresh document, so a style
  // injected once at the start is gone the moment a shot deep-links again.
  // That is what left the site search on the Stadiums shot and swallowed its
  // typing.
  await p.addStyleTag({ content: 'header.fd-head{display:none !important}' }).catch(() => {});
}
// SIMLIKE=1: an iPhone 17's screen below its status bar (402 x 812 pt, the full
// 874 less the 62pt status area), for frames that put Apple's real status bar
// above it (frame-store-screens.mjs SOURCE=sim). The tab bar is set where the
// phone puts it: 34pt home inset less 12 = 22pt up, where the browser, with no
// inset, draws it at 16 (app.css .tab-bar).
const SIMLIKE = process.env.SIMLIKE === '1';
const RAW = resolve(SIMLIKE ? 'screenshots/sim' : 'screenshots/raw');

// ⚠️ THE CARD NEEDS A FACE, AND THE HARNESS RUNS AS A GUEST.
// ProfileScreen reads the photo from `authProfile.avatar_url`, which only
// exists for a signed-in account — so a seeded run falls back to the monogram
// and the store panel showed a red "A" where a person should be. That is
// honest for the 93.6% of accounts with no photo, and wrong for a shop window:
// the card is the thing being sold and it looks like a placeholder.
//
// Faking auth to fix a screenshot would be worse. This injects the image at
// CAPTURE TIME only — the same category of thing as forceOpaqueMaterials()
// below, and it touches no product code.
//
// The file is Alex's own avatar, given for exactly this. Do not swap in any
// other player's uploaded photo: those belong to the people who uploaded them.
const AVATAR_DATA_URL = 'data:image/jpeg;base64,' + readFileSync(resolve('screenshots/assets/alex-avatar.jpg')).toString('base64');
mkdirSync(RAW, { recursive: true });

// ⚠️ RE-SOLVED 2026-09-09 — the card model was rebuilt that day (difficulty
// multipliers, shrink to a measured baseline), so this SAME seed now yields
// OVERALL 88 (it read 89 before the 2026-09-10 face re-cut added LEG/REC data).
// Re-run the node snippet in project_ball_iq_card_calibration if it moves again.
// OVERALL 88 (GOLD), and the SIX sub-ratings the
// saved card in 10-iq-card.png already shows. Spread is deliberately uneven —
// a real player is better at the league they watch.
//   EPL 96 · UCL 91 · LEG 86 · CLB 85 · REC 84 · INT 81
//
// The volume (2,510 answered ≈ 251 games) is what an Immortal-level 208k XP
// player would actually have on the clock. The old seed paired 46 games with
// that XP, which the stat grid printed directly beneath the card.
const SEED_STATS = {
  // Totals are the SUM of catStats below, not a separate guess — the profile
  // grid prints games/accuracy right under the card, so a lifetime total that
  // disagrees with the faces is visible in the same screenshot.
  gamesPlayed: 378,
  bestScore: 10,
  bestStreak: 14,
  // ⚠️ RE-SOLVED 2026-09-10 WHEN THE DIFFICULTY PREMIUM CHANGED (1.25/1.50).
  // These counts are not decoration — they are the INPUT the card is computed
  // from, so a change to MULT moves the shot. At the old premium this seed hit
  // the 88 it was solved for; at the new one the same counts produced an
  // OVERALL 99 with four faces at 96+, a maxed-out card that reads as fake in
  // a store listing. Re-solved for 88 by uniform scale, which keeps every
  // face's share and so keeps the spread that makes the seed read as a person.
  // If MULT ever moves again, RE-SOLVE THIS — the `verify` below pins 88 and
  // will fail the run, which is the only reason it was caught.
  totalCorrect: 2650,
  totalAnswered: 3775,
  // ⚠️ EVERY FACE MUST CARRY DATA. The card was re-cut on 2026-09-10 (EPL/UCL/
  // INT/CLB/LEG/REC) and this seed still only held the six old league keys —
  // so the exported store card printed LEG and REC as empty slots. A gallery
  // whose hero card advertises two blank faces sells the exact complaint the
  // re-cut existed to fix. Keys are stored under their REAL bank categories,
  // not the face names, so the aliases do the folding exactly as they do for
  // a real player: LaLiga+Bundesliga+SerieA -> CLB, Legends+History -> LEG,
  // Records+Managers+Transfers -> REC.
  catStats: {
    PL:         { c: 720, a: 940 },   // -> EPL
    UCL:        { c: 347, a: 480 },   // -> UCL
    WorldCup:   { c: 214, a: 330 },   // -> INT
    LaLiga:     { c: 212, a: 300 },   // ┐
    Bundesliga: { c: 133, a: 210 },   // ├ CLB
    SerieA:     { c: 166, a: 250 },   // ┘
    Legends:    { c: 253, a: 360 },   // ┐ LEG
    History:    { c: 172, a: 260 },   // ┘
    Records:    { c: 203, a: 300 },   // ┐
    Managers:   { c: 139, a: 205 },   // ├ REC
    Transfers:  { c: 91, a: 140 },   // ┘
  },
};

// ⚠️ NAVIGATE BY CLICKING, AND ASSERT ON SCREEN-SPECIFIC TEXT.
// The first version used invented query params (?tab=profile, ?screen=club-quiz).
// They do not route, so every shot silently captured Home — and the "is it
// empty?" check passed all of them, because Home is not empty. A capture script
// that cannot tell WHICH screen it captured is worse than none: it produces
// four plausible files and a false sense of completion. Each entry now names a
// string that ONLY appears on its own screen.
// ⚠️ `settle` IS OPT-IN, AND MOST SCREENS MUST NOT USE IT.
// Auto-scrolling to align a card boundary with the tab bar sounds universally
// good and is not: on Home it optimised the BOTTOM edge and sliced the greeting
// and streak chip off the TOP, which is the most valuable thing on that screen.
// A grid running past the fold is honest — it is what a phone actually shows,
// and it signals there is more. Only settle where the bottom edge is the
// problem and nothing above it matters.
// Subjects that are fine in a quiz and wrong on a storefront.
const SENSITIVE = /disaster|died|death|deaths|killed|tragedy|crash|fire|riot|stadium collapse|munich air|hillsborough|heysel|bradford|ibrox|superga/i;

/**
 * Four losing Footle guesses that look like somebody actually played.
 *
 * ⚠️ THIS REPLACES A GENERATOR THAT PRODUCED AN OBVIOUSLY FAKE BOARD, and the
 * failure is worth keeping written down because it passed every check we had.
 * The old rows were built as:
 *     g += (i <= r) ? A[i] : pool[(i * 3 + r * 5) % pool.length]
 * i.e. row r keeps the answer's FIRST r+1 letters IN PLACE and pads the rest
 * from a fixed alphabet. Against ALONSO that shipped, in order:
 *     AOSNAO · ALBIRL · ALOTME · ALONOS · ALONSO
 * Three greens on guess one, "ALO" spelled out by guess three, and not one of
 * the four is a real word, let alone a footballer. Alex's read: "really dumb
 * and easy, you almost wrote the right name in the first couple then got
 * dumber". The board verified fine (≥15 filled tiles) and the screen assertion
 * passed — nothing mechanical can catch "this looks staged", so the shape has
 * to be correct by construction.
 *
 * What makes a board look real:
 *   1. Every guess is a REAL footballer's surname. submitGuess() checks LENGTH
 *      ONLY (App.jsx), so any same-length string is legal — we are free to use
 *      the 9k mystery pool rather than Footle's own 406-name answer list, which
 *      is far too small to furnish a ladder at most word lengths.
 *   2. NO GREENS in the first two rows. A green on guess one is the single
 *      biggest tell; it reads as someone who already knew the answer.
 *   3. Information increases monotonically — letters found, then positions.
 *   4. Recognisable names. Fame-sorted, so a fan reads Neymar/Rooney, not a
 *      third-tier defender who happens to fit.
 *
 * Derived from the answer every run, never pinned: the answer rotates at
 * midnight and a hard-coded ladder would silently start producing a LOSING
 * board — the exact trap already documented for the Mystery and Trail shots.
 */
function footleLadder(answer) {
  const n = answer.length;
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const best = new Map();
  for (const p of MYSTERY_POOL) {
    if (!p?.name || (p.fame || 0) < 40) continue;
    const parts = norm(p.name).split(/[\s'-]+/).filter(Boolean);
    const sur = parts[parts.length - 1];
    if (sur.length !== n || !/^[A-Z]+$/.test(sur) || sur === answer) continue;
    if ((best.get(sur)?.fame ?? -1) < (p.fame || 0)) best.set(sur, { sur, fame: p.fame || 0 });
  }
  const cands = [...best.values()].sort((a, b) => b.fame - a.fame);
  const score = (g) => {
    const r = gradeWordleGuess(g, answer);
    return { G: r.filter((x) => x === 'green').length, K: r.filter((x) => x !== 'grey').length };
  };
  // Each rung: [minGreens, maxGreens, minKnown, maxKnown]. Widening fallbacks
  // matter — at n=4 or n=9 the pool thins out and a rung can come up empty.
  const rungs = [[0, 0, 1, 2], [0, 0, 3, 4], [1, 2, 3, n - 1], [3, 4, 3, n - 1]];
  const used = new Set();
  const out = [];
  for (const [gMin, gMax, kMin, kMax] of rungs) {
    const pick = cands.find((c) => {
      if (used.has(c.sur)) return false;
      const { G, K } = score(c.sur);
      return G >= gMin && G <= gMax && K >= kMin && K <= kMax;
    })
      // Fallback: nothing in band — take the closest thing that still is not a
      // giveaway, rather than dropping a row and shipping a 3-row board.
      || cands.find((c) => !used.has(c.sur) && score(c.sur).G <= gMax);
    if (pick) { used.add(pick.sur); out.push(pick.sur); }
  }
  return out;
}

const SHOTS = [
  // ⚠️ NAVIGATE BY URL, NOT BY CLICKING HOME. These five used to reach their
  // screen by clicking a tile or row on the home screen, which made the
  // harness a hostage of Home's layout: the 2026-09-09 redesign moved Footle,
  // Transfer Trail and Mystery Player into the Today block and replaced the
  // Club Quiz tile with a club finder, so all five clicks timed out at once
  // and shot the wrong screen. ?game= / ?tab= are the front door's own doors
  // (App.jsx ~6437) — they are real routes, they are covered by the same
  // deep-link handling the website depends on, and they do not move when
  // Home does. Only the NAVIGATION changed; every play-through below is as
  // it was.
  // 9 Nov 2026 (store audit): the mates' league leads the gallery. A staged
  // final table (fixture below, answered by this script, never the database):
  // tap the league card on Home, the table opens.
  { name: '00-league', expect: 'Final table', go: async (p) => {
      await p.waitForSelector('.lg-home', { timeout: 8000 });
      await p.click('.lg-home');
      await p.waitForTimeout(1500);
    } },
  { name: '01-home',           expect: 'More modes',   go: async (p) => {} },
  { name: '03-club-picker',    expect: 'Club Quizzes', go: async (p) => {
      await gotoApp(p, '/play?game=clubquiz'); } },
  // ⚠️ HIDE THE GUEST UPSELL. The capture runs as a guest (no way to sign in
  // headlessly), so Profile opens with a full-width "Save your progress /
  // Sign in / Create account" card above the rating — the largest element on
  // the screen. As a store shot it says "you are not signed in" before it says
  // anything about the app. Suppressing it shows exactly what a real signed-in
  // user sees, which is what the listing is advertising.
  // ⚠️ THE EYEBROW IS NOW THE WORDMARK, NOT A DESCRIPTION. The card used to say
  // "BALL IQ RATING" and this asserted on that string; it now reads "BALL IQ" to
  // match the shared PNG, so the screen marker moved to the tier row. `verify`
  // carries the real proof: the seeded 88 has to be on screen, which is what
  // catches a card that rendered empty or fell back to a default palette.
  { name: '06-profile',        expect: 'BALL IQ', settle: true,
    verify: async (p) => (await p.evaluate(() => /\b88\b/.test(document.body.innerText)
      && /GOLD/.test(document.body.innerText)
      // ⚠️ MATCH THE COPY THAT IS ACTUALLY ON SCREEN. This asserted on "Create a
      // free account"; the slab was reworded to "Saved on this phone only …
      // Sign in", so the guard passed while the upsell shipped in the shot.
      // Assert on the CURRENT string and keep the old one for older builds.
      && !/Create a free account|Saved on this phone only/.test(document.body.innerText)
      // the face has to be a real, decoded image — not the monogram fallback
      && (() => { const im = document.querySelector('.profile-avatar img');
                  return !!im && im.complete && im.naturalWidth > 0; })())),
    go: async (p) => {
      await gotoApp(p, '/play?tab=profile');
      await p.waitForTimeout(1200);
      await p.evaluate(() => {
        // ⚠️ MATCH EXACTLY, NOT startsWith. querySelectorAll returns DOCUMENT
        // ORDER, so ancestors come before descendants — and the banner is the
        // first thing in the profile container, which makes the container's
        // own textContent start with the same string. A startsWith+find hid
        // the entire screen. The screen assertion is what caught it.
        //
        // ⚠️ AND DO NOT MATCH ON THE EMOJI. This read '🌟 Save your progress'
        // until the banner's star became an inline SVG — after which the
        // matcher found nothing, threw nothing, and the sign-up banner led the
        // marketing panel with "Create a free account" while the card it is
        // supposed to be selling sat below it. Silent, and it shipped once.
        // The `verify` on this shot now fails the run if the banner survives.
        // ⚠️ TARGET THE SLAB, NOT ITS TEXT. Two text-matchers have already
        // broken here (the emoji became an SVG; then "Save your progress"
        // became "Saved on this phone only"), and the second attempt at
        // hiding `title.parentElement` hid the WHOLE PROFILE — the card with
        // it — because the heading's parent is now the row, whose parent is
        // the screen. The slab carries a stable, semantic hook of its own:
        // role="group" aria-label="Save your progress" (ProfileScreen ~1758).
        // Hide exactly that node and nothing above it.
        const slab = document.querySelector('[role="group"][aria-label="Save your progress"]');
        if (slab) slab.style.display = 'none';
      });
      // The card's face. Waits for decode: a half-painted avatar in a store
      // screenshot is worse than the monogram it replaces.
      await p.evaluate(async (src) => {
        const btn = document.querySelector('.profile-avatar');
        if (!btn) throw new Error('.profile-avatar not found — the card markup moved');
        btn.style.padding = '0';
        btn.style.overflow = 'hidden';
        btn.style.background = 'transparent';
        btn.textContent = '';
        const im = document.createElement('img');
        im.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;display:block';
        im.src = src;
        btn.appendChild(im);
        await im.decode();
      }, AVATAR_DATA_URL);
      await p.waitForTimeout(500); } },
  // ⚠️ WIN ON THE LAST ATTEMPT, NOT THE FIRST. Alex, 2026-08-15: solve it "on
  // the fifth or sixth so people understand how they work". An instant win
  // teaches nothing — the ladder of revealed clubs IS the mechanic, and only a
  // late win shows it. TRAIL_MAX_ATTEMPTS is 5, so five is the ceiling here:
  // four misses (each revealing another club) then the name.
  { name: '04-transfer-trail', expect: 'Transfer Trail',
    // Assert the WIN actually happened. The screen check alone would happily
    // ship a lost board, which is the same class of miss as the empty Footle
    // grid that shipped before the board assertion existed.
    verify: async (p) => (await p.evaluate(() => /Got it|Solved|Nice/i.test(document.body.innerText))),
    go: async (p) => {
      await gotoApp(p, '/play?game=trail');
      await p.waitForTimeout(1400);
      const t = getTrailAnswer(new Date());
      const answer = t ? t.display.join(' ') : null;
      if (!answer) return;
      // ⚠️ TWO DECOYS, NOT FOUR. Four meant five clubs revealed: three red
      // rows dominating a frame whose own header reads "Solved", and "Got it
      // on 5 clubs" printed under a subhead that says fewer clubs scores more.
      // The shot argued against its own copy. Two is a good result, still an
      // honest one, and leaves the ladder mostly neutral.
      const decoys = ['Toni Kroos', 'İlkay Gündoğan', 'Leon Goretzka', 'Thomas Müller']
        .filter((n) => n.toLowerCase() !== answer.toLowerCase());
      for (const g of [...decoys.slice(0, 2), answer]) {
        // ⚠️ BY aria-label, NOT BY PLACEHOLDER. This read
        // getByPlaceholder('Type a surname…') and broke the moment that copy
        // changed (2026-08-24: the Footle "surname" sweep renamed it to "Type a
        // player's name…", because Trail answers include mononyms and
        // native-order names like Son Heung-min). The shot then captured the
        // WRONG SCREEN and only the screen assertion caught it. Marketing
        // capture must not be coupled to user-facing wording — the aria-label
        // is the stable contract, and it is also what a screen reader uses.
        // No Guess button since 13 Oct: a guess is a name picked from the list.
        await p.getByLabel('Your guess').fill(g);
        await p.waitForTimeout(700);
        const opt = p.getByText(g, { exact: true }).last();
        if (await opt.count()) await opt.click(); else await p.keyboard.press('Enter');
        await p.waitForTimeout(1100);
      }
      await p.waitForTimeout(1200);
      // ⚠️ "Career looks wrong? Tell us" is a bug-report affordance, and it was
      // sitting in the middle of a store screenshot telling every browser that
      // our career data might be wrong. It stays in the app; it does not
      // belong in the advert. Hidden for capture only.
      await p.evaluate(() => {
        for (const el of document.querySelectorAll('button, a')) {
          if (/career looks wrong/i.test(el.textContent || '')) el.style.setProperty('visibility', 'hidden', 'important');
        }
      });
      await p.waitForTimeout(300); } },

  // Mystery is unlimited-guess, so this one lands on the SIXTH. The decoys are
  // all keepers when the answer is a keeper: guessing the same position returns
  // low ranks, and the ladder of near-misses narrowing toward 1 is exactly the
  // thing a still image has to explain about a Contexto-style game.
  // ⚠️ THE REBUILT GAME, ON A FAMOUS ANSWER (14 Oct 2026). The shot plays the
  // 15 Oct puzzle (Mohamed Salah) with the page clock fixed to that day, so
  // the guesses can be his Liverpool and Chelsea teammates and every row shows
  // the reason it is close. Mid-game, one clue taken: the screen that explains
  // the mode, not the reveal.
  { name: '07-mystery-player', expect: 'Mystery Player',
    verify: async (p) => (await p.evaluate(() => /Teammates|Same position/.test(document.body.innerText))),
    go: async (p) => {
      await p.clock.setFixedTime(new Date('2026-10-15T12:00:00'));
      await gotoApp(p, '/play?game=mystery');
      await p.waitForTimeout(1400);
      for (const g of ['Eden Hazard', 'Jordan Henderson', 'Sadio Mané', 'Roberto Firmino']) {
        await p.getByPlaceholder('Search a player').fill(g);
        await p.waitForTimeout(700);
        const opt = p.getByText(g, { exact: true }).last();
        if (await opt.count()) { await opt.click(); } else { await p.keyboard.press('Enter'); }
        await p.waitForTimeout(800);
      }
      const tile = p.getByText('Tap to reveal').first();
      if (await tile.count()) await tile.click();
      await p.evaluate(() => document.activeElement?.blur());
      await p.waitForTimeout(1200); } },

  // Top 10, a third of the way in: five found with their numbers, one heart
  // lost. The day's list is read in NODE from the published file, like the
  // other dailies, so the shot never types a wrong ten.
  { name: '11-top10', expect: 'Top 10',
    verify: async (p) => (await p.evaluate(() => /\b6\/10\b/.test(document.body.innerText))),
    go: async (p) => {
      await p.clock.setFixedTime(TOP10_DAY);
      await gotoApp(p, '/play?game=top10');
      await p.waitForTimeout(2200);
      // Found across the board, not the top five in order (Alex, 14 Oct 2026:
      // "fill out the top 10 randomly"): ranks 3, 2, 9, 6, 4 and 7, one miss.
      const pick = [2, 1, 8, 5, 3, 6].map((i) => TOP10_TODAY[i]);
      const names = [...pick.slice(0, 3), TOP10_WRONG, ...pick.slice(3)];
      for (const g of names) {
        const box = p.locator('.t10 input').first();
        await box.click(); await box.fill(g); await p.waitForTimeout(700);
        const opt = p.locator('.t10-opt', { hasText: g }).first();
        if (await opt.count()) await opt.click(); else await p.keyboard.press('Enter');
        await p.waitForTimeout(1600);
      }
      await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
      await p.waitForTimeout(800); } },

  // The Draft, six picks in: the pitch filling up, the live points line, and a
  // fresh spin's squad below it.
  { name: '12-draft', expect: 'On course for',
    go: async (p) => {
      await p.clock.setFixedTime(TOP10_DAY);
      await gotoApp(p, '/play?game=draft');
      await p.waitForTimeout(1800);
      await p.getByRole('button', { name: 'Spin', exact: true }).click();
      for (let n = 0; n < 6; n++) {
        await p.waitForTimeout(1500);
        // The squad's best-known man: most goals, then most games.
        const rows = p.locator('.dr-row:not([disabled])');
        const nums = await rows.evaluateAll((els) => els.map((e) => { const t = e.querySelector('.dr-row-num')?.textContent || ''; const g = +(t.match(/(\d+)\s*goal/)?.[1] || 0); const m = +(t.match(/^(\d+)/)?.[1] || 0); return g * 100 + m; }));
        const best = nums.indexOf(Math.max(...nums));
        await rows.nth(best < 0 ? 0 : best).click();
        await p.waitForTimeout(300);
        await p.locator('.dr-take button, .dr-take').first().click();
      }
      await p.waitForTimeout(1800);
      await p.evaluate(() => window.scrollTo(0, 0)); } },

  // ⚠️ A SOLVED BOARD, NOT AN EMPTY ONE. An empty grid shows the format; a
  // solved one shows the payoff. The daily answer is read FROM THE APP rather
  // than hard-coded, because it rotates — a pinned surname would silently start
  // producing a losing board the next day.
  { name: '02-footle', expect: 'Footle',
    // The screen check is not enough here — assert the BOARD actually filled.
    verify: async (p) => (await p.evaluate(() =>
      [...document.querySelectorAll('.wd-tile')].filter((t) => (t.textContent || '').trim()).length)) >= 20,
    go: async (p) => {
      // ⚠️ BACK TO TODAY FIRST. The Top 10 shots fix the page clock to 14 Oct and
      // the page is reused, so the board was that day's puzzle (No. 164) while
      // the names typed here aimed at TODAY'S answer: five real surnames and no
      // solve. Found 11 Nov 2026, after Alex asked "what is that nonsense footle?"
      await clockToday(p);
      const answer = getWordleAnswer();
      await gotoApp(p, '/play?game=footle');
      await p.waitForTimeout(1800);
      if (answer) {
        const A = answer.toUpperCase();
        // Solved on the fifth guess (Alex, 23 Oct: "a full footle card"): a
        // board with five real rows reads as a game played, three as a fluke.
        for (const g of [...footleLadder(A).slice(0, 4), A]) {
          await p.keyboard.type(g);
          await p.getByText('ENTER', { exact: true }).first().click();
          await p.waitForTimeout(1150);
        }
      }
      await p.waitForTimeout(1200); } },

  // ⚠️ MUST BE A CORRECT ANSWER. The first attempt at this shot captured a red
  // "Incorrect" — technically the app working, useless as an advert. Options are
  // shuffled per game, so the only reliable way is to answer, check, and move on
  // to the next question if it was wrong.
  { name: '05-quiz-explanation', expect: 'Why?', go: async (p) => {
      await gotoApp(p, '/play?club=liverpool');
      await p.waitForTimeout(3800);
      for (let attempt = 0; attempt < 10; attempt++) {
        const opts = p.locator('.opt');
        if (!(await opts.count())) break;
        const stem = await p.evaluate(() => document.querySelector('.qd-q, .q, h2')?.textContent || '');
        // ⚠️ A CORRECT ANSWER IS NOT ENOUGH — the SUBJECT has to be right too.
        // The first clean capture landed on the Heysel Stadium disaster: 39
        // people died. Perfectly good football history inside a quiz, grim as
        // the shop window of an App Store listing. Skip anything that would
        // read badly as an advert.
        if (SENSITIVE.test(stem)) {
          const skip = p.getByText(/^Next/).first();
          await opts.first().click(); await p.waitForTimeout(900);
          if (await skip.count()) { await skip.click(); await p.waitForTimeout(1500); }
          continue;
        }
        await opts.nth(attempt % 4).click();
        await p.waitForTimeout(1100);
        const t = await p.evaluate(() => document.body.innerText);
        // On the phone-height capture the answer scrolls the header away (the
        // app's shortest scroll to the explanation); the shot shows the whole
        // screen from the top, the explanation still above Next.
        // Right means no option is marked wrong (the "Correct!" banner is
        // screen-reader text since 13 Oct, so the words alone prove nothing).
        const wrong = await p.locator('.opt.wrong').count();
        if (!wrong && /Why\?/.test(t)) { if (SIMLIKE) { await p.waitForTimeout(400); await p.evaluate(() => { window.scrollTo(0, 0); for (const el of document.querySelectorAll('*')) if (el.scrollTop > 0) el.scrollTop = 0; }); } return; }   // got one
        const next = p.getByText(/^Next/).first();
        if (await next.count()) { await next.click(); await p.waitForTimeout(1500); }
      } } },

  /* ⚠️ STOPS ON THE LAST QUESTION, DELIBERATELY. Alex, 2026-08-15: "would be
     nice to show off those new green and red chips on daily 7."

     Two constraints fought here and this frame settles both. Answering blindly
     gave "1 correct out of 7 — Everyone starts somewhere", a dreadful advert;
     a flawless 7/7 is one colour and teaches nothing. So five right, two wrong
     — and the PROGRESS BAR then reads green·green·red·green·green·red·green,
     which is the chip run itself, above a live question showing "✓ Correct!"
     and the running 5 ✓ 7/7.

     Going one tap further to the results page was tried and abandoned:
     finishing the daily as a GUEST raises the "Save your progress" auth sheet,
     and it appears AFTER the screen assertion runs — the check went green
     while the captured frame was the sign-up sheet. Rather than fight a modal
     for a denser, less legible screen, this stops on the question.

     ⚠️ ANSWERS ARE DERIVED IN NODE BUT MATCHED BY TEXT, because option ORDER is
     shuffled per player (App.jsx shuffles indices before render), so knowing
     `q.a` is useless — only the answer STRING transfers. */
  { name: '08-daily-chips', expect: 'Correct!',
    verify: async (p) => (await p.evaluate(() => {
      const t = document.body.innerText;
      return /Correct!/i.test(t) && /7\s*\/\s*7/.test(t)
        && !/Save your progress|Continue with Apple/i.test(t);
    })),
    go: async (p) => {
      await clockToday(p); // same trap as the Footle shot: the answers picked below are today's
      const wanted = pickDailyQuestions(QB, dayIndexForDate(new Date()));
      const WRONG_ON = new Set([3, 6]);          // 5 of 7 correct
      // ⚠️ NOT BARE /play. main.jsx redirects a browser visitor on bare /play to
      // the marketing front door (2026-09-05, "the website is the home"), and
      // that redirect fires only when there is NO query string. So every capture
      // must name a tab. Without it the harness silently shot the WEBSITE — the
      // screen assertions caught it, 3 of 10 wrong-screen, which is exactly what
      // they are for.
      await gotoApp(p, '/play?tab=home');
      await p.waitForTimeout(3200);
      await p.getByText('Daily 7', { exact: true }).first().click();
      await p.waitForTimeout(2000);
      for (let i = 0; i < 7; i++) {
        const opts = p.locator('.opt');
        if (!(await opts.count())) break;
        const correct = wanted[i] ? wanted[i].o[wanted[i].a] : null;
        const texts = await opts.allInnerTexts();
        let idx = texts.findIndex((t) => correct && t.includes(correct));
        if (idx < 0) idx = 0;
        if (WRONG_ON.has(i + 1)) idx = texts.findIndex((_, n) => n !== idx);
        await opts.nth(Math.max(0, idx)).click();
        await p.waitForTimeout(950);
        // Advance on every question EXCEPT the last — that final tap opens the
        // results page and, as a guest, the auth sheet behind it.
        if (i < 6) {
          const next = p.getByText(/^(Next|Results|Finish)/i).first();
          if (await next.count()) { await next.click(); await p.waitForTimeout(1300); }
        }
      }
      // The whole screen from the top on the phone-height capture (see 05).
      if (SIMLIKE) await p.evaluate(() => { window.scrollTo(0, 0); for (const el of document.querySelectorAll('*')) if (el.scrollTop > 0) el.scrollTop = 0; });
      await p.waitForTimeout(900); } },

  // Stadiums shipped 2026-08-20 and is badged NEW in the app, listed in the
  // App Store description, and named in What's New — with no screenshot
  // anywhere. A mode we advertise and never show.
  //
  // Two grounds are solved on purpose. An untouched board is twenty identical
  // rows and does not explain the game; two green rows against eighteen
  // club-coloured ones show the mechanic in one glance. Real answers from
  // src/data/stadiums.js, never typed from memory.
  // settle: the board runs well past the fold, so the BOTTOM edge is the only
  // problem and nothing above it is at risk — exactly the case settleScroll is
  // for. Without it the frame sliced Ipswich Town in half.
  { name: '09-stadiums', expect: 'Name the Stadium', settle: true,
    verify: async (p) => (await p.evaluate(() => {
      const t = document.body.innerText;
      // the board is up, the clubs are visible by default, and the two
      // answers actually registered — a shot of an empty board is the failure
      // this assertion exists to catch.
      return /Premier League/.test(t) && /Arsenal/.test(t)
        && /Emirates Stadium/i.test(t) && /Villa Park/i.test(t) && /2\s*\/\s*20/.test(t);
    })),
    go: async (p) => {
      await gotoApp(p, '/play?game=stadiums');
      await p.waitForTimeout(1400);
      await p.getByText('Premier League', { exact: true }).first().click();
      await p.waitForTimeout(1600);
      for (const answer of ['Emirates Stadium', 'Villa Park']) {
        // ⚠️ THE LABEL AND THE PLACEHOLDER ARE DIFFERENT STRINGS. This asked for
        // getByLabel('Type any stadium') — that is the PLACEHOLDER ("Type any
        // stadium…"); the aria-label is "Type a stadium name" (StadiumGame.jsx
        // ~320). So the lookup never matched, fell silently into the generic
        // `input` fallback, and typed both answers into the SITE HEADER's
        // search box — the board stayed 0/20 and only the verify caught it.
        // A fallback that can hit a different element is worse than no
        // fallback: it turns a loud failure into a plausible wrong shot.
        await p.getByLabel('Type a stadium name').fill(answer);
        await p.waitForTimeout(900);
      }
      // Blur so the software keyboard is not in the frame and the list is not
      // scrolled under it — the same trap the Trail shot hit.
      await p.evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });
      await p.waitForTimeout(700);
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(500); } },
  // CLUBS=1: an unanswered question from each big club's own quiz, for the
  // club versions of the social carousel slide (scripts/social-app-slides.mjs).
  // Not store shots, so they only run when asked for.
  ...(process.env.CLUBS === '1' ? ['manchester-united', 'manchester-city', 'liverpool', 'arsenal', 'chelsea', 'real-madrid', 'barcelona'].map((slug) => ({
    name: `club-${slug}`, expect: '', go: async (p) => {
      // A dare needs question 1 of a clean run: answering past a grim or long
      // question paints the progress bar red ("1 of 9 right" on the first
      // try). Each start draws a fresh set, so start again instead.
      for (let i = 0; i < 10; i++) {
        await gotoApp(p, `/play?club=${slug}`);
        await p.waitForTimeout(3200);
        const stem = await p.evaluate(() => document.querySelector('.qd-q, .q, h2')?.textContent || '');
        if (stem && !SENSITIVE.test(stem) && stem.length <= 140) break;
      }
      await p.evaluate(() => { window.scrollTo(0, 0); for (const el of document.querySelectorAll('*')) if (el.scrollTop > 0) el.scrollTop = 0; });
      await p.waitForTimeout(400); } })) : []),
  // CLUBS=1 also: a club's own Top 10 half filled (Alex, 15 Oct 2026: a United
  // deck ends on United's top scorers). Opened by name (?game=top10&list=),
  // which plays as an archive list and never touches the day.
  ...(process.env.CLUBS === '1' ? ['manchester-united-top-scorers', 'liverpool-top-scorers', 'arsenal-top-scorers', 'chelsea-top-scorers', 'real-madrid-top-scorers', 'barcelona-appearances'].map((id) => ({
    // Four found, no miss: ranks 2, 4, 6 and 9, with #1 and #3 left open
    // (Alex, 15 Oct 2026: "fewer filled is more rewarding", then "show number
    // two and number four, skip number three").
    name: `top10-${id}`, expect: '4/10', go: async (p) => {
      const names = TOP10.lists[id].slots.map((x) => x.name);
      await gotoApp(p, `/play?game=top10&list=${id}`);
      await p.waitForTimeout(2200);
      for (const g of [1, 3, 5, 8].map((i) => names[i])) {
        const box = p.locator('.t10 input').first();
        await box.click(); await box.fill(g); await p.waitForTimeout(700);
        const opt = p.locator('.t10-opt', { hasText: g }).first();
        if (await opt.count()) await opt.click(); else await p.keyboard.press('Enter');
        await p.waitForTimeout(1600);
      }
      await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
      await p.waitForTimeout(800);
      // The board on its own as well, for the carousel slide: its place on
      // screen moves with the length of the list's note, so a fixed crop cut
      // Liverpool's first row off.
      await p.locator('.t10-board[role=list]').screenshot({ path: resolve(RAW, `top10board-${id}.png`) }); } })) : []),
  // STORY_TOP10=<list id>: one general list for an Instagram story, four found
  // (ranks 2, 4, 8 and 10) and six still open (SHQ Social, 24 Oct 2026).
  ...(process.env.STORY_TOP10 ? [process.env.STORY_TOP10].map((id) => ({
    name: `story-top10-${id}`, expect: '4/10', go: async (p) => {
      const names = TOP10.lists[id].slots.map((x) => x.name);
      await gotoApp(p, `/play?game=top10&list=${id}`);
      await p.waitForTimeout(2200);
      for (const g of [1, 3, 7, 9].map((i) => names[i])) {
        const box = p.locator('.t10 input').first();
        await box.click(); await box.fill(g); await p.waitForTimeout(700);
        const opt = p.locator('.t10-opt', { hasText: g }).first();
        if (await opt.count()) await opt.click(); else await p.keyboard.press('Enter');
        await p.waitForTimeout(1600);
      }
      await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
      await p.waitForTimeout(800); } })) : []),
];


// ⚠️ DO NOT LET THE VIEWPORT SLICE A CARD IN HALF.
// A store screenshot that ends mid-card ("Classic / 10 Qs, 20s ea…") reads as a
// broken layout rather than a scrollable list. This nudges the scroll so a real
// card boundary lands just above the tab bar, which makes the cut look chosen.
async function settleScroll(p, tabH = 96) {
  await p.evaluate((tab) => {
    const vh = window.innerHeight;
    // ⚠️ MATCH CARDS STRUCTURALLY, NOT ONLY BY CLASS. Half the profile screen
    // is built from inline-styled divs with no class at all (the Scouting
    // Report rows), so a class list found no boundary there and the shot cut
    // mid-row with text bleeding through the translucent tab bar. A rounded
    // corner is what actually makes something a card, so read for that.
    const els = [...document.querySelectorAll('.play-card,.mode-item,.hr-card,.tr-card,section,.pd-rating,div')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        if (r.height < 40 || r.width < 120) return false;
        if (e.matches('.play-card,.mode-item,.hr-card,.tr-card,section,.pd-rating')) return true;
        return parseFloat(getComputedStyle(e).borderTopLeftRadius) >= 12;
      });
    if (!els.length) return;
    const y = window.scrollY;
    const bottoms = els.map((e) => e.getBoundingClientRect().bottom + y);
    const target = y + vh - tab;
    let best = null, bd = Infinity;
    for (const bm of bottoms) { const d = Math.abs(bm - target); if (d < bd) { bd = d; best = bm; } }
    if (best == null || bd > vh * 0.45) return;   // nothing sensible nearby: leave it
    window.scrollBy(0, best - target + 12);
  }, tabH);
}

const b = await webkit.launch(process.env.PW_WEBKIT ? { executablePath: process.env.PW_WEBKIT } : {});
// ⚠️ DERIVED FROM THE FRAME, not chosen. frame-store-screens.mjs renders at
// 1284x2778 (the 6.5" size this listing actually uses — there is no 6.9" slot)
// and leaves an 875x1739 image area inside the device, an aspect of 1.9874.
// Capturing at any other height means the framer has to crop, and it crops the
// BOTTOM — which is exactly where the tab bar lives. The framer PRINTS the
// number it needs on every run; copy it here if the geometry changes.
const CAPTURE_H = SIMLIKE ? 812 : 874;
// serviceWorkers 'block': requests made through the site's service worker skip
// Playwright's routes, so the staged league answers would reach the real
// database instead (9 Nov 2026).
const ctx = await b.newContext({ viewport: { width: SIMLIKE ? 402 : 440, height: CAPTURE_H }, deviceScaleFactor: 3, serviceWorkers: 'block' });
// ── The league fixture (9 Nov 2026). Day numbers are days since 1970 in the
// league's zone, as the server uses; the week shown is LAST week, final, so the
// labels (Winner, Wooden spoon, Bottled it) are on the table.
{
  const d = new Date(); const todayN = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const dow = (new Date(todayN * 86400000).getUTCDay() + 6) % 7; // 0 = Monday
  const weekStart = todayN - dow - 7;
  const meta = { id: 'shot-league', name: 'The Lads', code: 'K7QM2XPA', tz: 'Europe/Oslo', week_start: weekStart, today: todayN, is_final: true, is_owner: true, my_joined_day: weekStart - 14, my_name: 'Alex' };
  const rows = [
    { rank: 1, tied: false, name: 'Alex', is_me: true, points: 48, tens: 3, days: 7, joined_day: weekStart - 14, per_day: [8, 9, 6, 7, 10, 3, 5], labels: ['crown'] },
    { rank: 2, tied: false, name: 'Sam', is_me: false, points: 41, tens: 2, days: 6, joined_day: weekStart - 14, per_day: [10, 7, null, 6, 9, 4, 5], labels: [] },
    { rank: 3, tied: false, name: 'Kim', is_me: false, points: 37, tens: 1, days: 6, joined_day: weekStart - 14, per_day: [6, 8, 7, null, 7, 4, 5], labels: [] },
    { rank: 4, tied: false, name: 'Jon', is_me: false, points: 30, tens: 2, days: 4, joined_day: weekStart - 14, per_day: [9, 10, 6, 5, null, null, null], labels: ['bottled'] },
    { rank: 5, tied: false, name: 'Lee', is_me: false, points: 17, tens: 0, days: 3, joined_day: weekStart - 14, per_day: [null, 6, null, 5, null, 6, null], labels: ['spoon'] },
  ];
  const table = { meta, rows, last_week: null };
  const mine = [{ id: 'shot-league', code: 'K7QM2XPA', name: 'The Lads', tz: 'Europe/Oslo', week_start: weekStart + 7, today: todayN, is_final: false, members: 5, my_rank: 1, my_tied: false, my_points: 8, my_days: [8, null, null, null, null, null, null], leader_name: null, leader_points: 8, gap: 0, last_final_unseen: false, activity: new Date().toISOString() }];
  // WebKit enforces CORS on a fulfilled response, preflight included: answer
  // both the way the database would, or the app sees an error and says the
  // table "isn't available".
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, GET, OPTIONS' };
  const answer = (body) => (r) => (r.request().method() === 'OPTIONS'
    ? r.fulfill({ status: 204, headers: cors, body: '' })
    : r.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(body) }));
  await ctx.route(/\/rest\/v1\/rpc\/get_my_leagues/, answer(mine));
  await ctx.route(/\/rest\/v1\/rpc\/get_league_table/, answer(table));
  await ctx.addInitScript(() => { try { localStorage.setItem('biq_league_member', '1'); } catch {} });
}
if (SIMLIKE) await ctx.addInitScript(() => {
  const put = () => { const s = document.createElement('style'); s.textContent = '.tab-bar{bottom:22px !important}'; document.head.appendChild(s); };
  if (document.head) put(); else document.addEventListener('DOMContentLoaded', put);
});

// ⚠️ PIN THE CLOCK, OR THE SHOT DEPENDS ON WHEN IT WAS TAKEN. The home
// greeting is time-of-day, so a re-shoot at 00:30 put "Still up" — the
// 00:00-05:00 state — at the top of the App Store's FIRST screenshot, beside
// a device frame that reads 9:41. Fixing only Date.prototype.getHours broke
// the Trail (its day derivation reads the hour too), so fix the whole
// timestamp instead: TODAY at 09:41 local. The date is unchanged, so the
// daily puzzle numbers still match the answers this script derives in node,
// and the greeting now agrees with the 9:41 in the frame.
try {
  const t = new Date(); t.setHours(9, 41, 0, 0);
  await ctx.clock.setFixedTime(t);
} catch { /* older Playwright: the greeting is then whatever the clock says */ }
await ctx.addInitScript((stats) => {
  // ⚠️ REPORT STANDALONE, OR THE SHOT CARRIES THE WEBSITE'S CHROME. App.jsx
  // renders SiteHeader + the web AppBar whenever `isWebBrowser` is true, and
  // that is `!IS_NATIVE && !(display-mode: standalone)`. A plain browser
  // capture therefore ships a search bar, a hamburger and a horizontal
  // Play/History/Multiplayer/Profile strip — none of which exist in the app
  // being sold. Faking the media query is what makes the browser capture look
  // like the product; it is the same branch an installed PWA takes.
  try {
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q)
      ? { matches: true, media: q, onchange: null, addListener() {}, removeListener() {},
          addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } }
      : mm(q));
  } catch { /* non-fatal: the shot just carries web chrome and the eye catches it */ }
  // ⚠️ THE ONE-TIME RECALIBRATION NOTE MUST NOT SHIP IN A STORE SHOT. It is a
  // transitional banner ("Ratings recalibrated 9 Sep 2026…") that is stale
  // within weeks, and it tells a prospective downloader we moved their numbers
  // before they have any. Marking it seen is exactly what a real player does.
  localStorage.setItem('biq_card_recal_2026_09_09', '1');
  localStorage.setItem('biq_onboarded', '1');
  // The green "Welcome to Ball IQ!" tip is a SEPARATE flag from onboarding
  // and reappears on every fresh profile — it covered the greeting in the
  // first framed pass.
  localStorage.setItem('biq_first_tip_shown', '1');
  localStorage.setItem('biq_rate_shown', '1');
  localStorage.setItem('ballIQ_guestMode', '1');
  localStorage.setItem('biq_stats', JSON.stringify(stats));
  localStorage.setItem('biq_profile', JSON.stringify({ name: 'Alex' }));
  // ⚠️ shape is { streak, lastDay, best } — NOT { count }. The first attempt
  // used `count` and the card silently showed a 1-day streak, because the
  // reader defaults to 0 when `streak` is not a number. lastDay must be
  // TODAY or the streak is treated as broken.
  localStorage.setItem('biq_login_streak', JSON.stringify({
    streak: 9, best: 14, lastDay: Math.floor(Date.now() / 86400000),
  }));
  // ⚠️ MATCHES THE SAVED CARD'S LEVEL LINE. 10-iq-card.png reads "Immortal ·
  // 208,515 XP"; the profile shot sits next to it in the same store gallery, so
  // a different level under the same name and the same 88 would read as two
  // unrelated screens rather than one player's card in two places.
  localStorage.setItem('biq_xp', '208515');
  // ⚠️ THE CONSENT BANNER WOULD OTHERWISE SHIP IN THE STORE SCREENSHOTS.
  // public/consent.js mounts for any European/UTC time zone, and the machine
  // these are shot on is in Norway — so the first re-shoot after the banner
  // landed (2026-08-23) captured "Decline / Allow" sitting across the bottom
  // of the frame, hiding the tab bar entirely. It is a legitimate part of the
  // product and a terrible thing to put on an install sheet.
  // Seeding a decision means the bar never mounts. 'denied' on purpose: it is
  // the choice that turns Clarity OFF, so a capture run can never write
  // session-replay rows against a robot.
  localStorage.setItem('biq_consent_analytics', 'denied');
}, SEED_STATS);

// ONLY=02-footle,05-quiz-explanation → re-shoot just those. Every shot here is
// non-deterministic (daily answers rotate, quiz options shuffle), so a full run
// to fix ONE image silently re-rolls the other seven — including ones already
// approved. Comma-separated, matched on the shot name.
/**
 * ⚠️ THE BUG THAT SHIPPED TO BOTH STORES, AND WHY NO CHECK CAUGHT IT.
 *
 * 01-home.png went live on the App Store and Play with two mode-grid glyphs
 * bleeding straight through the tab bar — a flame sitting exactly where the D
 * should be, so the Daily tab read "(flame)aily", plus a slashed circle under
 * the Home icon. It was the FIRST screenshot, the one Apple puts on the
 * install sheet, in all 15 localisations. Confirmed 2026-08-23 by downloading
 * the live asset from Apple's CDN, not by re-reading the repo copy.
 *
 * ROOT CAUSE — not an animation, and not a design problem. `.tab-bar` is
 * `rgba(32,35,44,0.34)`: only 34% opaque, with `backdrop-filter: blur(42px)`
 * doing all the visual work. Chromium's screenshot path SUPPORTS
 * backdrop-filter but does not composite it, so the capture keeps the 34%
 * tint and drops the blur — leaving whatever sits behind the bar clearly
 * visible. The `@supports not (backdrop-filter: ...)` fallback in app.css
 * cannot save us here, because it tests SUPPORT, not EFFECT: headless Chrome
 * reports support, so the opaque fallback never fires.
 *
 * The old check asserted which SCREEN was captured, never what it looked like,
 * so it passed on a visibly broken asset. LISTING.md §6 had already written
 * the lesson down for a different shot — "caught by opening the PNG, not by
 * the test" — and it did not generalise into code. This does.
 *
 * Returns the list of surfaces it had to fix, so a NEW translucent element is
 * reported rather than silently papered over.
 */
async function forceOpaqueMaterials(p) {
  return p.evaluate(() => {
    const offenders = [];
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      const filter = cs.backdropFilter || cs.webkitBackdropFilter || 'none';
      if (!filter || filter === 'none') continue;
      const m = String(cs.backgroundColor || '').match(/rgba?\(([^)]+)\)/);
      const alpha = m ? parseFloat(m[1].split(',')[3] ?? '1') : 1;
      if (!(alpha < 0.99)) continue; // already opaque — composites fine
      const parts = m[1].split(',').slice(0, 3).map((n) => n.trim());
      // Fully opaque for capture, not the 0.97 the @supports fallback uses:
      // a store asset should carry zero bleed, and 3% of a bright flame glyph
      // is still visible at the size Apple renders the install sheet.
      el.style.setProperty('background-color', `rgb(${parts.join(',')})`, 'important');
      el.style.setProperty('backdrop-filter', 'none', 'important');
      el.style.setProperty('-webkit-backdrop-filter', 'none', 'important');
      const id = typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\s+/)[0]
        : el.tagName.toLowerCase();
      if (!offenders.includes(id)) offenders.push(id);
    }
    return offenders;
  });
}

const ONLY = (process.env.ONLY || '').split(',').map((s) => s.trim()).filter(Boolean);
let bad = 0;
let translucent = 0;
for (const s of SHOTS) {
  if (ONLY.length && !ONLY.includes(s.name)) continue;
  const p = await ctx.newPage();
  // ⚠️ NOT BARE /play. main.jsx redirects a browser visitor on bare /play to
  // the marketing front door (2026-09-05, "the website is the home"), and
  // that redirect fires only when there is NO query string. So every capture
  // must name a tab. Without it the harness silently shot the WEBSITE — the
  // screen assertions caught it, 3 of 10 wrong-screen, which is exactly what
  // they are for.
  await gotoApp(p, '/play?tab=home');
  // ⚠️ STRIP THE WEBSITE HEADER. `header.fd-head` (SiteHeader.jsx) is the
  // marketing chrome — wordmark, section nav, "Find your club or league"
  // search, hamburger — that App.jsx renders for browser visitors only. It is
  // not in the native app or an installed PWA, so a store screenshot carrying
  // it advertises a search bar the downloader will never see, and it stole the
  // Stadiums shot's typing (the fallback `input` selector filled the SITE
  // search with "Villa Park" and the board stayed 0/20). Removing it is not
  // cosmetic licence: it is what the product looks like on the device being
  // sold.
  await p.addStyleTag({ content: 'header.fd-head{display:none !important}' }).catch(() => {});
  await p.waitForTimeout(3800);
  try { await s.go(p); } catch (e) { console.log(`  ! ${s.name}: navigation click failed — ${e.message.split('\n')[0]}`); }
  await p.waitForTimeout(2600);
  if (s.settle) { await settleScroll(p); await p.waitForTimeout(500); }
  const txt = await p.evaluate(() => document.body.innerText);
  // case-insensitive: WebKit's innerText applies text-transform, so a label
  // authored as "Ball IQ rating" reads back as "BALL IQ RATING".
  let ok = txt.toLowerCase().includes(s.expect.toLowerCase());
  // A shot may also assert on STATE, not just which screen it landed on.
  if (ok && s.verify) ok = await s.verify(p).catch(() => false);
  if (!ok) bad++;
  const bleed = await forceOpaqueMaterials(p);
  if (bleed.length) {
    translucent += bleed.length;
    console.log(`  ! ${s.name}: ${bleed.length} translucent surface(s) forced opaque for capture — ${bleed.join(', ')}`);
  }
  await p.screenshot({ path: `${RAW}/${s.name}.png` });
  console.log(`  ${ok ? '✓' : '✗ WRONG SCREEN —'} ${s.name}  (looked for "${s.expect}")`);
  await p.close();
}
// ⚠️ A WARNING IS NOT A GATE. This printed "do not ship these" and exited 0,
// so a wrong shot could be — and on 2026-09-10 was — committed and pushed
// without anything objecting: the run reported two wrong screens, the shell
// saw success, and the bad PNGs went in with a commit message saying they had
// been re-shot. The capture is also FLAKY (the same two passed on an immediate
// re-run), which is exactly the condition under which a silent warning is
// worthless. Same class as [[feedback_and_chain_masks_failures]].
if (bad) {
  console.log(`\n  ${bad} shot(s) captured the wrong screen — do not ship these.`);
  console.log('  The capture is flaky; re-run before deciding anything is broken.');
  process.exitCode = 1;
}
if (translucent) {
  console.log(`  ${translucent} translucent surface(s) were forced opaque across the set.`);
  console.log('  That is the fix working, not a warning — but OPEN THE PNGs anyway.');
}
// ── 10-iq-card: the SHARED card, exported from the app itself ────────────────
// ⚠️ THIS USED TO BE SAVED BY HAND and then never re-saved. Its raw sat at
// 26 Aug reading 87 / 92·89·84·88·83·85 while the profile shot beside it in
// the same gallery moved to 89 / 96·91·81·89·80·83 — the card model was
// rebuilt, the seed was not. Two screens of "the same player" disagreeing on
// every number is the exact failure this file's header warns about, and a
// hand-made asset is guaranteed to drift again. So generate it here, from the
// same seeded account, through the app's own "Save image" path: whatever the
// card maths does next, both shots move together.
//
// The app hands the PNG over as a Blob through URL.createObjectURL, so hook
// that, swallow the anchor click (a real download would just land in a temp
// dir), and read the blob back as a data URL. navigator.share is stubbed out
// first or shareCard takes the share-sheet branch and never downloads.
try {
  const p = await ctx.newPage();
  await gotoApp(p, '/play?tab=profile');
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    const slab = document.querySelector('[role="group"][aria-label="Save your progress"]');
    if (slab) slab.style.display = 'none';
  });
  const dataUrl = await p.evaluate(() => new Promise((resolve, reject) => {
    try { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); } catch {}
    const realCreate = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => {
      try {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result);
        fr.onerror = () => reject(new Error('FileReader failed on the card blob'));
        fr.readAsDataURL(blob);
      } catch (e) { reject(e); }
      return realCreate(blob);
    };
    HTMLAnchorElement.prototype.click = function () {};
    // Since 23 Oct 2026 the card's one button is "Share card", which sends the
    // same PNG; with no share sheet in the browser it falls to the download
    // path, which is where the blob is caught above. Since 3 Dec 2026 it is
    // "Share my card" inside the card (.sp-share) for a guest too.
    try { Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); } catch {}
    try { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); } catch {}
    const btn = document.querySelector('.sp-share, .card-action-primary')
      || [...document.querySelectorAll('button')].find((b) => /Share my card|Share card|Save image/i.test(b.textContent || ''));
    if (!btn) { reject(new Error('"Share card" button not found on the profile card')); return; }
    btn.click();
    setTimeout(() => reject(new Error('the card blob never arrived')), 20000);
  }));
  const b64 = String(dataUrl).split(',')[1];
  writeFileSync(resolve(RAW, '10-iq-card.png'), Buffer.from(b64, 'base64'));
  console.log('  \u2713 10-iq-card  (exported through the app\'s own Share card)');
  await p.close();
} catch (e) {
  console.log('  \u2717 10-iq-card NOT regenerated — ' + (e && e.message));
  console.log('    The raw on disk is stale; do NOT ship it beside 06-profile.');
}

await b.close();

console.log(`\nraw frames -> ${RAW}`);
