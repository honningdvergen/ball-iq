// Ballpark as a real daily, behind the preview switch (29 Nov 2026).
//
// Ballpark looked finished and was still a prototype on the side: a finished day sent no
// biq:daily-completed (no streak tick, no XP, no score row), it was in no Today list, not in
// History, Home counted four without it, and its day ended on its own screen with "Prototype:
// this is day N of M" and day-jump buttons. Now, where BALLPARK_LIVE says so (a test build made
// with VITE_BALLPARK_PREVIEW=1), it is the fifth daily everywhere the others are, and with the
// switch off nothing of it exists and every count is the four it was.
//
// What this pins:
//   - the one event: once a day, on the move on from the third reveal, with { game, won, count,
//     slot } for 0, 1, 2 and 3 in the ballpark; never earlier, never for ?day=N, never off;
//   - a day finished before (guesses only, the old save) opens finished, gets its count saved,
//     and sends nothing: no second XP;
//   - the XP table (10 for finishing, 10 a guess in the ballpark) and the score row's shape;
//   - the helper: off, nothing of it exists. On, its row is in Home's More modes and in the Today
//     list under every finish. Since 1 Dec 2026 it is NOT one of the games a day counts, in any
//     build (its row is not in Today; lib/todayGames.js): not Home's day line, not a column in
//     History (Mystery Player is the fifth). A day it was finished still lights its square;
//   - the prototype bits are gone, and their words with them.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';

const S = vi.hoisted(() => ({ live: false }));
// The switch, turned per test: a getter, so a module that imported BALLPARK_LIVE reads it live.
vi.mock('../../src/lib/ballparkPreview.js', () => ({ BALLPARK_PREVIEW: false, get BALLPARK_LIVE() { return S.live; } }));

const React = (await import('react')).default;
const { renderToStaticMarkup } = await import('react-dom/server');
const { ballparkMoveOn, ballparkBackfill, loadBallpark, saveBallpark, ballparkToday, ballparkHistory, localDayIndex, DAY_MS } = await import('../../src/lib/ballparkSave.js');
const { ballparkCount, ballparkDay, BALLPARK_PER_DAY } = await import('../../src/lib/ballpark.js');
const { getBallparkXP } = await import('../../src/lib/dailyXp.js');
const { todayCells, listCols } = await import('../../src/screens/DailyScreen.jsx');
const { DailyDone } = await import('../../src/components/DailyDone.jsx');
const en = (await import('../../src/i18n/en.js')).default;
const es = (await import('../../src/i18n/es.js')).default;
const enHome = (await import('../../src/i18n/en.home.js')).default;

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim();
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); } }; };

let store;
beforeEach(() => {
  S.live = false;
  store = mem();
  vi.stubGlobal('localStorage', store);
});
afterEach(() => { vi.unstubAllGlobals(); });

// Guesses for day 1 that land 0, 1, 2 or 3 in the ballpark: the answer itself, or 100 times it.
const Q = ballparkDay(1);
const guessesFor = (n) => Q.map((q, i) => (i < n ? q.answer : q.answer * 100));

describe('the finish: one event, on the move on from the third reveal', () => {
  it('the day has three questions to play with', () => {
    expect(Q).toHaveLength(BALLPARK_PER_DAY);
    for (let n = 0; n <= 3; n++) expect(ballparkCount(guessesFor(n), Q)).toBe(n);
  });
  it('carries { game, won, count, slot } for 0, 1, 2 and 3 in the ballpark; two or more is a good day', () => {
    for (let n = 0; n <= 3; n++) {
      const step = ballparkMoveOn({ at: 2, count: ballparkCount(guessesFor(n), Q), live: true, forced: false, slot: 4 });
      expect(step).toEqual({ seen: 3, count: n, event: { positive: n >= 2, game: 'ballpark', won: n >= 2, count: n, slot: 4 } });
    }
  });
  it('nothing on the first two reveals, nothing for a day opened with ?day=N, nothing with the switch off', () => {
    expect(ballparkMoveOn({ at: 0, count: 3, live: true, forced: false, slot: 1 })).toEqual({ seen: 1, count: undefined, event: null });
    expect(ballparkMoveOn({ at: 1, count: 3, live: true, forced: false, slot: 1 })).toEqual({ seen: 2, count: undefined, event: null });
    expect(ballparkMoveOn({ at: 2, count: 3, live: true, forced: true, slot: 1 }).event).toBeNull();
    expect(ballparkMoveOn({ at: 2, count: 3, live: false, forced: false, slot: 1 }).event).toBeNull();
    // The day is still saved as finished, with its count, in all three.
    expect(ballparkMoveOn({ at: 2, count: 2, live: false, forced: true, slot: 1 })).toMatchObject({ seen: 3, count: 2 });
  });
  it('the screen sends the event in one place, the move on, and never as it opens', () => {
    const src = code('src/screens/Ballpark.jsx');
    expect(src.match(/biq:daily-completed/g)).toHaveLength(1);
    const next = src.slice(src.indexOf('const next = useCallback('), src.indexOf('if (questions.length < BALLPARK_PER_DAY)'));
    expect(next).toContain('if (moved.current !== at || locked.current <= at) return;');
    expect(next).toContain('const step = ballparkMoveOn({ at, count: ballparkCount(guesses, questions), live, forced, slot });');
    expect(next).toContain('new CustomEvent("biq:daily-completed", { detail: step.event })');
    const open = src.slice(src.indexOf('const started = useRef(false);'), src.indexOf('const q = questions[at];'));
    expect(open).not.toContain('dispatchEvent');
    // A finished day opens on its score: `done` from the save, so the move on is never reached.
    expect(src).toContain('const [done, setDone] = useState(saved.seen >= BALLPARK_PER_DAY);');
  });
});

describe('a day saved before this change (guesses only)', () => {
  it('opens finished, gets its count saved, and sends nothing', () => {
    const today = localDayIndex();
    const g = guessesFor(2);
    store.setItem('biq_ballpark', JSON.stringify({ [`d${today}`]: { g } }));
    const saved = loadBallpark(`d${today}`);
    expect(saved).toEqual({ g, seen: 3 }); // finished: every locked guess is taken as seen
    expect(ballparkToday()).toEqual({ state: 'done', guessed: 3, count: null });
    // The screen's one step on opening it: the count, and no event (there is none to send).
    const backfill = ballparkBackfill(saved, ballparkCount(saved.g, Q));
    expect(backfill).toBe(2);
    saveBallpark(`d${today}`, saved.g, saved.seen, undefined, backfill);
    expect(loadBallpark(`d${today}`)).toEqual({ g, seen: 3, c: 2 });
    expect(ballparkToday()).toEqual({ state: 'done', guessed: 3, count: 2 });
    // Opened again: nothing more to do.
    expect(ballparkBackfill(loadBallpark(`d${today}`), 2)).toBeNull();
  });
  it('a day not finished gets no count', () => {
    expect(ballparkBackfill({ g: [1, 2], seen: 2 }, 1)).toBeNull();
    expect(ballparkBackfill({ g: [1, 2, 3], seen: 2 }, 1)).toBeNull();
  });
  it('a later save without a count keeps the one there', () => {
    const k = `d${localDayIndex()}`;
    saveBallpark(k, [1, 2, 3], 3, store, 1);
    saveBallpark(k, [1, 2, 3], 3, store);
    expect(loadBallpark(k, store).c).toBe(1);
  });
});

describe('what the rest of the app reads from the save', () => {
  it('today: none, open, done with its count', () => {
    const k = `d${localDayIndex()}`;
    expect(ballparkToday()).toEqual({ state: 'none', guessed: 0, count: null });
    saveBallpark(k, [5], 0);
    expect(ballparkToday()).toEqual({ state: 'open', guessed: 1, count: null });
    saveBallpark(k, [5, 6, 7], 2);
    expect(ballparkToday().state).toBe('open'); // the third reveal not moved on from
    saveBallpark(k, [5, 6, 7], 3, undefined, 2);
    expect(ballparkToday()).toEqual({ state: 'done', guessed: 3, count: 2 });
  });
  it('History: real days by their date, test days (?day=N) left out', () => {
    const noon = new Date(); noon.setHours(12, 0, 0, 0);
    const ymd = `${noon.getFullYear()}-${String(noon.getMonth() + 1).padStart(2, '0')}-${String(noon.getDate()).padStart(2, '0')}`;
    store.setItem('biq_ballpark', JSON.stringify({ [`d${localDayIndex(noon)}`]: { g: [1, 2, 3], s: 3, c: 3 }, [`d${localDayIndex(noon) - 1}`]: { g: [1], s: 1 }, p2: { g: [1, 2, 3], s: 3, c: 1 } }));
    const h = ballparkHistory();
    expect(h.get(ymd)).toEqual({ status: 'done', count: 3 });
    const y = new Date(localDayIndex(noon) * DAY_MS - DAY_MS).toISOString().slice(0, 10);
    expect(h.get(y)).toEqual({ status: 'in-progress', count: null });
    expect(h.size).toBe(2);
  });
});

describe('XP and the score row', () => {
  it('10 for finishing, 10 for each guess in the ballpark', () => {
    expect([0, 1, 2, 3].map(getBallparkXP)).toEqual([10, 20, 30, 40]);
    expect(getBallparkXP(9)).toBe(40);
    expect(getBallparkXP(undefined)).toBe(10);
  });
  it("the app's handler: behind the helper, XP through awardXp as a daily, the play, and a quiz round's row", () => {
    const app = code('src/App.jsx');
    const at = app.indexOf("if (BALLPARK_LIVE && e.detail?.game === 'ballpark') {");
    expect(at).toBeGreaterThan(-1);
    const branch = app.slice(at, app.indexOf('};', at));
    expect(branch).toContain("awardXp(getBallparkXP(count), { daily: 'ballpark' });");
    expect(branch).toContain('recordPlay(e.detail.won === true);');
    expect(branch.replace(/\s+/g, ' ')).toContain("saveScore(user?.id, { game_mode: 'ballpark', score: count, correct_answers: count, total_questions: 3, });");
    expect(branch).toContain('if (user?.id) {');
    // The streak ticks for every daily at the top of the same handler, Ballpark included.
    const handler = app.slice(app.indexOf('const onDailyDone = (e) => {'), at);
    expect(handler).toContain('tickLoginStreak({ onPanel: true });');
    // The screen gets the app's services (the streak, the XP, the Today list).
    expect(app).toMatch(/forceDay=\{ballparkDay\}\s*onBack=\{goHome\}\s*track=\{loopEvent\}\s*services=\{dailyScreenServices\}/);
  });
});

describe('the helper, and what it no longer changes', () => {
  const day = (over = {}) => ({
    ymd: '2026-11-29', dateLabel: 'Today', dateSub: 'Nov 29', isToday: true, isYesterday: false,
    t7Score: undefined, t7Done: false, fAttempt: false, fWon: false, fUsed: 0,
    trAttempt: false, trWon: false, trUsed: 0, trLive: true, myAttempt: false, myWon: false, myLost: false, myUsed: 0, myLive: true,
    t10Live: true, t10Done: false, t10Attempt: false, t10Score: 0, ...over,
  });
  const games = (keys) => keys.map((key) => ({ key, done: false, started: false, onTap: () => key }));
  it("History's columns and cells are the same five with the switch off and on: Ballpark has none", () => {
    const five = ['footle', 'daily7', 'trail', 'top10', 'mystery'];
    for (const on of [false, true]) {
      S.live = on;
      expect(todayCells(day(), games([...five, 'ballpark'])).map((c) => c.key), String(on)).toEqual(five);
      expect(listCols([...five, 'ballpark'], [day()]).map((c) => c.key), String(on)).toEqual(five);
    }
    const src = code('src/screens/DailyScreen.jsx');
    expect(src).not.toMatch(/ballparkTheme|bpLive|"ballpark"/);
    // Its finished days still light their squares, as they count for the streak.
    expect(src).toContain('const bpAttempt = ballparkDays.get(ymd)?.status === "done";');
  });
  it('five columns have a grid of their own, set by a class and not by :has() (an older WebView does not know it)', () => {
    const css = read('src/screens/history.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toContain('.hs .hs-list.is-five .hs-row,.hs .hs-list.is-five .hs-heads{grid-template-columns:minmax(0,1fr) repeat(5,var(--hs-col));}');
    expect(css).not.toContain('.hs-list:has(');
  });
  it('beside five columns a day\'s name gives way: older days to their date under 390, yesterday too under 360', () => {
    // 29 Nov 2026: "Yesterday" was cut to "Yesterc" at 320 with five columns (HQ, WebKit).
    const src = code('src/screens/DailyScreen.jsx');
    expect(src).toContain('if (five && m.isYesterday) {');
    expect(src).toContain('<span className="hs-day"><span className="hs-yday">{m.dateLabel}</span><span className="hs-yday-date">{m.dateSub}</span></span>');
    expect(src.match(/five=\{five\}/g)).toHaveLength(2);
    expect(src).toContain('const five = cols.length > 4;');
    const css = read('src/screens/history.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const five = '.hs .hs-list.is-five';
    expect(css).toContain('.hs .hs-yday-date{display:none;}');
    expect(css).toContain(`@media (max-width: 389px){\n  ${five} .hs-day span:first-child:not(:only-child):not(.hs-yday){display:none;}\n}`);
    expect(css).toContain(`@media (max-width: 359px){\n  ${five} .hs-day .hs-yday{display:none;}\n  ${five} .hs-day .hs-yday-date{display:block;}\n}`);
    // Under 330 a date alone needs more than its place: set closer, and (1 Dec 2026) reaching 20, as the
    // columns stand 8 further right and a Norwegian "10. mars" was cut at 12.
    expect(css).toContain(`@media (max-width: 329px){\n  ${five} .hs-day{margin-right:-20px;letter-spacing:-0.04em;}\n}`);
    // It comes after the rule for every phone under 370, which it must win over.
    expect(css.indexOf('@media (max-width: 329px)')).toBeGreaterThan(css.indexOf('@media (max-width: 369px)'));
  });
  it("the Today list under every daily's finish: 'Ballpark · Three numbers · Play', and the day counts today's five", () => {
    const html = renderToStaticMarkup(React.createElement(DailyDone, {
      game: 'footle', edition: 210, won: true, bucket: 3, layout: 'one', xpTotal: 500,
      card: { title: 'Footle', score: 3, outOf: 6, verdict: 'Nice', xp: 40 },
      day: { keys: ['footle', 'daily7', 'trail', 'top10', 'mystery'] },
      nextUp: [
        { key: 'daily7', name: "Today's Daily 7", short: 'Daily 7', onTap: () => {} },
        { key: 'ballpark', name: "Today's Ballpark", short: 'Ballpark', accent: '#56DCC8', rgb: '86,220,200', onTap: () => {} },
      ],
    }));
    const t = text(html);
    expect(t).toContain('Today 4 of 5'); // the Daily 7 is open; Ballpark is offered and not counted
    expect(t).toContain('Ballpark Three numbers Play');
    expect(html).toContain('--dd-rgb:86,220,200;--dd-c:#56DCC8');
    expect(html).toContain('lucide-target');
  });
  it("Home: Ballpark's row is in More modes and says its state, and it is NOT counted in Today (1 Dec 2026)", () => {
    const home = code('src/screens/HomeScreen.jsx');
    // It was counted ("0/5" over four rows). The count is today's listed games and nothing else.
    expect(home).toContain('const total = games.length;');
    expect(home).not.toMatch(/ballparkRow\?\.done/);
    expect(home).toContain('const bp = BALLPARK_LIVE ?');
    expect(home).toContain('rowLine(t("home.row.doneScore"), { score: `${bp.count}/3` })');
    expect(home).toContain('rowLine(t("home.ballpark.open"), { n: bp.guessed })');
    expect(home).toContain('rowLine(t("home.ballpark.sub"))');
  });
  it("the app's Today list offers Ballpark only on the helper, and its day keys never hold it", () => {
    const app = code('src/App.jsx');
    // The flag alone in the test, outside the try: a normal build drops the whole block.
    expect(app).toContain('if (BALLPARK_LIVE) {\n      try {\n        const bpDay = ballparkToday();');
    expect(app).toContain('if (bpDay.state !== "done") nextUp.push({ ...today("ballpark", "Ballpark"), open: bpDay.state === "open"');
    expect(app).toContain('day: { keys: games, who: resolveChallengerName },');
    expect(app).not.toContain('dayKeys');
  });
});

describe('the end of a day and its words', () => {
  it('the prototype bits are gone from the day screen, and their words from both languages', () => {
    const src = code('src/screens/Ballpark.jsx');
    for (const gone of ['bp.proto', 'bp.otherDay', 'bp-proto', 'bp-link', 'onDay']) expect(src, gone).not.toContain(gone);
    expect(read('src/screens/ballpark.css')).not.toMatch(/bp-proto|bp-link/);
    for (const k of ['bp.proto', 'bp.otherDay']) { expect(k in en, k).toBe(false); expect(k in es, k).toBe(false); }
  });
  it('a live day ends on the shared panel: its card handed in whole, the streak chip, Back to Home; "Three new numbers" only without the panel', () => {
    const src = code('src/screens/Ballpark.jsx');
    expect(src).toContain('<DailyDone');
    expect(src).toContain('game="ballpark"');
    expect(src).toContain('card={{ render: () => dayCard, xp: forced || !paysXp ? 0 : getBallparkXP(count) }}');
    expect(src).toContain('layout="one"');
    expect(src).toContain('<StreakChip streak={streak} isArchive={forced} floor />');
    // 29 Nov 2026: the review (the three rows) comes AFTER Back to Home, as on the other dailies.
    expect(src).toContain('<ResultFoot onHome={onBack} pill />\n          {dayReview}');
    // Without the panel: the card, the review, then when the next numbers come.
    expect(src).toContain('{dayCard}\n            {dayReview}');
    expect(src).toContain('<div className="bp-actions"><p className="bp-rule">{t("bp.tomorrow")}</p></div>');
  });
  it('the end card is the dailies\' own hero with the quiet Share inside it, and no sentence (29 Nov 2026)', () => {
    const src = code('src/screens/Ballpark.jsx');
    expect(src).toContain('import "../components/resultCard.css";');
    expect(src).toContain('<span className="rc-num" aria-hidden="true"><b>{count}</b><span>/{BALLPARK_PER_DAY}</span></span>');
    expect(src).toContain('<h1 className="rc-v bp-total"><span className="sr-only">{count}/{BALLPARK_PER_DAY} </span>{t(count === 0 ? "bp.dayNone" : "bp.dayTitle")}</h1>');
    expect(src).toContain('{lineText ? <p className="bp-day-line">{lineText}</p> : null}');
    expect(src).toContain('<button type="button" className="rc-act bp-share" onClick={share}>');
    expect(src).toContain('t("dd.shareMine")');
    expect(src).not.toMatch(/bp-solid" onClick=\{share\}|DaySentence|bp-total-v/);
    // The share text carries the day line only when it has arrived.
    expect(src).toContain('ballparkShareText(t("bp.shareHead", { n: slot, count, m: BALLPARK_PER_DAY }), guesses, questions, BALLPARK_URL, lineText)');
    // A test play (?day=N) never asks.
    expect(src).toContain('if (forced) return undefined;');
    const css = read('src/screens/ballpark.css');
    expect(css.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/\.rc-num|\.rc-v\{|font-size:72px/); // the hero's numbers are resultCard.css's, not a copy
    expect(css).toContain('.bp-day-line{margin:0;font-size:14px;line-height:1.3;font-weight:600;color:rgba(255,255,255,0.74)');
    expect(css).toContain('.bp-card .bp-share{margin-top:22px;}');
    expect(en['bp.dayTitle']).toBe('In the ballpark');
    // 30 Nov 2026: a day with none right says so; 1, 2 and 3 keep the title above.
    expect(en['bp.dayNone']).toBe('None in the ballpark');
    expect(es['bp.dayNone']).toBe('Ninguno en la zona');
    expect(en['bp.review']).toBe('The three numbers');
  });
  it('the new words, in English (and Home\'s in its eager table) and in Spanish marked for review', () => {
    expect(en['home.ballpark.sub']).toBe('Three numbers · one guess each');
    expect(en['home.ballpark.open']).toBe('{n} of 3 guessed');
    expect(en['dd.hook.ballpark']).toBe('Three numbers · one guess each');
    for (const k of ['home.ballpark.sub', 'home.ballpark.open']) expect(enHome[k], k).toBe(en[k]);
    for (const k of ['home.ballpark.open', 'dd.hook.ballpark']) expect(es[k], k).toBeTruthy();
    // 1 Dec 2026: History has no Ballpark column, so the two sentences it read out are gone.
    for (const k of ['hi.bp', 'hi.bpDone']) { expect(k in en, k).toBe(false); expect(k in es, k).toBe(false); }
    // 29 Nov 2026: the row's own spoken name went (WCAG 2.5.3, HomeScreen.jsx): its printed words name it.
    for (const k of ['home.ballpark.ariaOpen']) { expect(k in en, k).toBe(false); expect(k in es, k).toBe(false); }
    const esSrc = read('src/i18n/es.js');
    expect(esSrc.slice(esSrc.indexOf("'home.ballpark.open'") - 200, esSrc.indexOf("'home.ballpark.open'"))).toContain('Not yet read by a native reviewer');
  });
});

describe('the track draws its numbers last', () => {
  it('every stem comes before any dot, so no stem runs through a number (30 Nov 2026)', () => {
    const src = read('src/screens/Ballpark.jsx');
    expect(src.split('className="bp-track-stem"').length - 1).toBe(1);
    expect(src.indexOf('className="bp-track-stem"')).toBeLessThan(src.indexOf('className="bp-dot-edge"'));
    // The stems are one pass of their own: a dot's group never draws one.
    expect(src.slice(src.indexOf('<g key={i}>'), src.indexOf('className="bp-dot-edge"'))).not.toContain('<line');
  });
});
