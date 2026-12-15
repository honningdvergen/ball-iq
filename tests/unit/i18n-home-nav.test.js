// INTENDED CHANGE, 15 Dec 2026 (Alex, shown Home with and without: "Yes, take them off"): the daily
// rows no longer print the puzzle number ("No. 150") after the game's name. The number stays in share
// text, inside each game and in the archive. The golden was edited by one regex that removed every
// <span class="t7s-no">…</span> (38 of them, across the scenarios); every other byte is unchanged.
// INTENDED CHANGE, 15 Dec 2026 (Alex, on the story slides: "can we make our logos like this in the app
// too? ... especially the footle one looks cleaner"): Footle's mode icon is a bare F in the mode colour
// (<b class="mode-fg">) instead of a solid green .fh-tile inside the tinted well. The golden was
// rewritten by a script that first proved it re-serialises the old file byte for byte, then made only
// that one replacement; every other byte is unchanged and the tests pass on the new render.
// i18n step 2: every user-visible string on Home and in the navigation goes
// through t() (src/i18n/en.js), with Spanish in es.js.
//
//   • ENGLISH IS BYTE-IDENTICAL. Home (12 states), the Multiplayer row, the
//     desktop rail, the web app bar and the site header are rendered and
//     compared with i18n-home-nav.golden.json: the markup the same scenarios
//     produced on main before step 2 (d1a8e1b2). Do not regenerate the golden
//     to make this pass: a diff here IS an English regression.
//     INTENDED CHANGE, 27 Nov 2026 (Alex's approvals of that day: "Yes, Play online", "yeah
//     build it but another icon on home", "The arrows"). In Home's "With your mates" card the
//     online row reads "Play online / Live against your mates" with a globe, and a third row
//     "Pass and play / One phone · 2 to 6 players" follows it. 13 of the 21 entries moved (the
//     twelve Home states and "multiplayer card"); for each, the new render was dumped with a
//     temporary copy of this test and proven identical to the old one once the mates rows are
//     taken out; the golden was rewritten by a script that first proved it re-serialises the
//     old file byte for byte. The other eight entries are untouched.
//   • Every key step 2 added is pinned to its exact English below, including
//     the ones no static render reaches (the finder's dropdown, the open menu).
//   • Spanish renders with biq_lang=es, with no English left in those surfaces
//     beyond product names, club names and numbers.
// INTENDED CHANGE, 24 Nov 2026 (Home, mates rows): the Multiplayer row's quiet "Invite" pill became
// an arrow inside the row's one button (MultiplayerCard.jsx says why). Thirteen entries were
// replaced, and only those (the twelve Home states and "multiplayer card"): the new render was
// dumped with a temporary copy of this test, 8 of 21 entries were byte-identical, and in each of
// the thirteen the only difference is that one pill, proven by making the edit to the old entry by
// hand (the <button class="t7s-cta mp-row-invite"> after the row's button is gone, and a
// <span class="mp-row-chev"> with the chevron is the last thing inside that button).
// INTENDED CHANGE, 25 Nov 2026 (Home, one line per row): a row's name is in a box of its own
// (<span class="t7s-name">) and its grey line is cut at " · " into pieces (<span class="t7s-p">, the
// separator riding with the piece after it; lib/rowLine.jsx and app.css say why), so a line that
// does not fit loses its second piece instead of wrapping. Three English lines changed with it
// ("{n} of 10 found", "Build an XI · real seasons", "Club lists · every past daily"), and the
// Draft row has 13px above and below and a floor of 76. The same thirteen entries were replaced, and only those:
// the new render was dumped with a temporary copy of this test, 8 of 21 entries were byte-identical,
// and each of the thirteen equals its old entry with exactly those edits made to it by rule (a
// script wrapped every title's name, cut every grey line, swapped the three strings and added the
// padding, then compared byte for byte; run on the eight others it changes nothing).
// INTENDED CHANGE, 25 Nov 2026 (Home, the lower half by the top half's kit): the Quiz row sits in a
// <div class="home-list">, and one more opens under "More modes" and holds every mode as a row.
// Draft lost its outline, its glow and the padding that made up for them; the rows' inline bottom
// margins went; the NEW tag's inline style became <span class="t7s-tag">; a finished Mystery
// Player side row is "is-done"; the Survival play-card tile in its play-grid became a row of that
// card (the rows' icon) and the Hot Streak tile is gone (its row left Home); the Top 10 lists row
// stands before the Draft row; every row of that card ends in the mates rows' arrow
// (<span class="mp-row-chev">) where its quiet pill was, the Quiz row keeping its pill; and the
// Quiz line starts "10 questions". The twelve Home
// entries were replaced, and only those: the new render was dumped with a temporary copy of this
// test, 9 of 21 entries were byte-identical ("multiplayer card" among them this time), and each of
// the twelve equals its old entry with exactly those edits made to it by rule, compared byte for
// byte; run on the nine others the rules change nothing.
// INTENDED CHANGE, 29 Nov 2026 (Home's spoken names, WCAG 2.5.3; axe label-content-name-mismatch):
// a Home row's button carries no aria-label, so its printed words are its name, and the day line's
// label starts with what it prints ("0/4 today, open History", "4/4 done, open History"). 13 of 21
// entries moved (the twelve Home states and "multiplayer card"). The new render was dumped with a
// temporary copy of this test; the golden was first proven to re-serialise byte for byte; each of
// the 21 old entries, rewritten by one rule (drop aria-label from every <button> whose class holds
// todays-seven-secondary or mp-row-open, and rewrite the day line's two labels as above), equals its
// new render byte for byte, and on the other eight the rule changes nothing. Only the 13 were written.
// INTENDED CHANGE, 29 Nov 2026, second (Home's club chips, axe color-contrast): the Arsenal chip's
// disc is painted #ee0107, not #EF0107, so "ARS" in white reaches 4.5 to 1 (lib/colourMath.js,
// abbrDisc; tests/unit/club-chip-contrast.test.js). The other seven chips pass and are unchanged.
// 11 of 21 entries moved (every Home state with club packs). Same method: dumped, the golden proven
// to re-serialise, each old entry with 'background:#EF0107;color:#fff' replaced by
// 'background:#ee0107;color:#fff' equal to its new render byte for byte, the ten others untouched.
// INTENDED CHANGE, 30 Nov 2026 (Home's club finder moved into the Quiz picker; Alex: "Yes, build
// it"): the twelve Home entries moved, and only those. Same method: dumped, the golden proven to
// re-serialise, and each of the 21 old entries rewritten by one rule equal to its new render byte
// for byte, the rule changing nothing in the other nine: the title "Find a quiz" reads "Quizzes",
// the whole <div class="club-finder"> after it is gone, and the Quiz line's second piece reads
// " · any club or league". "home: no club packs (finder hidden)" was then the same markup as
// "home: guest, nothing played" (checked) and has no state left to hold, so the scenario and its
// entry were removed: 20 entries.
// INTENDED CHANGE, 30 Nov 2026 (clubs first on Home's Quiz line; Alex, shown both: "let's go with
// B"). On phones under about 402 wide only the first half of the line has room, and that was
// "10 questions", so nothing on Home said a quiz can be about your club. The eleven Home entries
// with the line moved, and only those, by one rule asserted to apply once in each: the two halves
// change places. The golden was proven to re-serialise first, and the test below holds all 20
// entries to the new render byte for byte.
// INTENDED CHANGE, 1 Dec 2026 (Mystery Player in Today; Alex, 30 Nov: "Yes, Mystery in Today"). Seven
// Home entries moved and thirteen did not. The golden was proven to re-serialise first, and each of
// the 20 old entries, rewritten by one rule, equals its new render byte for byte: Mystery Player's
// row leaves the More modes card; where Today shows its rows it is the row after Top 10 (class
// "is-mode mystery-row", its arrow now the Play / Continue / Review pill); and "n/4 today" is
// "n/5 today", one more done where Mystery is done. The four names that said "side row" say what
// they hold now. "all four done" is a day with no Mystery puzzle (S.mysteryLive), so its strip is
// the one line it was: the rule only takes the side row away. Two entries are new: all five done,
// and four of five done. (The league line's new words are in no entry: no state here draws it.)
// INTENDED CHANGE, 3 Dec 2026 (round 7: "mates", never "friends", in English). Thirteen Home entries
// moved and nine did not; the moved words are the app banner's line, "Your streak, rating and
// friends follow your account", now "... rating and mates follow ...". The golden was proven to re-serialise first; each of the
// 22 old entries was rewritten by one rule (every English line that said friend or friends, HTML
// escaped, is the same line saying mate or mates) and this test holds them all to the new render
// byte for byte. i18n-games.golden.json has no such line and did not move.
// INTENDED CHANGE, 3 Dec 2026 (round 10: the streak rail's fourteen squares are named as one
// picture, role="img", so their aria-label is read; on a plain div axe flags it as
// aria-prohibited-attr and screen readers skip it). Thirteen Home entries moved, each by that one
// attribute and nothing else. The golden was proven to re-serialise first, then rewritten by one rule.
// INTENDED CHANGE, 3 Dec 2026 (round 10, WCAG 2.5.3; axe label-content-name-mismatch): the app
// banner's two store links read "Download on theApp Store" and "Get it onGoogle Play" as visible
// text, which their names did not hold. A space now stands between the two lines of each badge. The
// same thirteen entries moved, twice each, by that space and nothing else; same method as above.
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import en from '../../src/i18n/en.js';
import es from '../../src/i18n/es.js';
import { t, initI18n, getLang, LANG_STORAGE_KEY, __resetI18nForTests } from '../../src/i18n/index.js';
import { FOOTLE_SHORT } from '../../src/lib/modeCopy.js';
import { STEP3_EN } from './i18n-games.keys.js';
import { STEP4_EN } from './i18n-screens.keys.js';
import { STEP5_EN } from './i18n-leftovers.keys.js';
import { STEP6_EN } from './i18n-last-english.keys.js';
import { STEP7_EN } from './i18n-step7.keys.js';

const S = vi.hoisted(() => ({}));
vi.mock('../../src/useAuth.jsx', () => ({ useAuth: () => S.auth }));
vi.mock('../../src/lib/wordleStatus.js', async (orig) => ({ ...(await orig()), readWordleTodayStatus: () => S.ws }));
// lib/trailDay.js since 24 Nov 2026: Home reads the Trail's day from there, not
// from lib/trail.js (the careers), and asks hasTrailOn() where it asked
// !!getTrailAnswer().
vi.mock('../../src/lib/trailDay.js', async (orig) => ({
  ...(await orig()),
  hasTrailOn: () => !!S.trailLive,
  loadTrailDay: () => S.trailDay,
  getTrailNumber: () => 61,
}));
vi.mock('../../src/lib/top10.js', async (orig) => ({
  ...(await orig()),
  isTop10Live: () => S.top10Live,
  getTop10Number: () => 12,
  loadTop10Day: () => S.top10Day,
}));
vi.mock('../../src/lib/mysteryPlayer.js', async (orig) => ({
  ...(await orig()),
  MYSTERY_ENABLED: true,
  answerIdForDay: () => (S.mysteryLive ? 'p1' : null),
  mysteryNumber: () => 88,
  loadMysteryResult: () => S.mysteryRes,
}));
vi.mock('../../src/lib/footleNumber.js', async (orig) => ({ ...(await orig()), getFootleNumber: () => 150 }));

const { renderAll, SCENARIOS } = await import('./i18n-home-nav.scenarios.js');
// INTENDED CHANGE, 4 Dec 2026 (round 11: no long dash in English copy). 13 of 22 entries moved,
// the Home scenarios that print a done row name or the app banner line, and only those. The rule, exact: each en.js key whose value lost its spaced long dash
// has its old template (placeholders captured as printed) rewritten to its new one, React-escaped.
// The golden was proven to re-serialise byte for byte first, and the old golden rewritten by that
// rule equals the new render byte for byte. Script: r11c/golden.py in the round 11 scratchpad.
// INTENDED CHANGE, 4 Dec 2026 (Alex: "Yes, both"; Home subtitles that were cut at 320 with Larger
// Text). The rule, exact: the row piece <span class="t7s-p">Whose career is this?</span> becomes
// <span class="t7s-p">Whose career is it?</span>, and <span class="t7s-p">Guess who from clues</span>
// becomes two pieces, <span class="t7s-p">Guess who</span><span class="t7s-p"> · from clues</span>.
// Nothing else moved.
// INTENDED CHANGE, 11 Dec 2026 (the done tick on Home's daily rows; a proposal, lands only on Alex's
// yes). 6 of 22 entries moved: the Home states with at least one finished row outside the done strip.
// The golden was proven to re-serialise byte for byte first. The rule, exact: in every
// <button class="todays-seven-secondary is-mode …is-done…">, <span class="t7s-done"> holding lucide's
// Check (11, stroke 3.5) is added as the last thing inside its <span class="t7s-icon">. Each old
// entry rewritten by that rule equals its new render byte for byte; on the other 16 it changes nothing.
const GOLDEN =JSON.parse(readFileSync(fileURLToPath(new URL('./i18n-home-nav.golden.json', import.meta.url)), 'utf8'));
const read = (p) => readFileSync(fileURLToPath(new URL(`../../src/${p}`, import.meta.url)), 'utf8');
// The first byte where two renders part, with context: a 15 KB "expected"
// dump says nothing, this says which string moved.
function firstDiff(was, now) {
  if (was === now) return null;
  let i = 0;
  while (was[i] === now[i]) i++;
  return `at ${i}\n  was: …${was.slice(Math.max(0, i - 80), i + 80)}…\n  now: …${String(now).slice(Math.max(0, i - 80), i + 80)}…`;
}

let store;
function boot(stored) {
  store = new Map(stored ? [[LANG_STORAGE_KEY, stored]] : []);
  vi.stubGlobal('localStorage', { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) });
  vi.stubGlobal('sessionStorage', { getItem: () => null, setItem() {}, removeItem() {} });
  // en-US: appStoreUrl() picks the storefront from the device language, and
  // the golden was rendered with the default (us) one.
  vi.stubGlobal('navigator', { language: 'en-US' });
  vi.stubGlobal('document', { documentElement: { lang: 'en' } });
  return initI18n();
}

// Noon on the day step 2 was written: the Draft's NEW label is still up, and
// the done strip's countdown reads "12h 0m" in every timezone.
beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 9, 20, 12, 0, 0)); });
afterAll(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
beforeEach(() => { __resetI18nForTests(); });

// Every key step 2 added, with the exact English it must print. Literal on
// purpose: an edit to en.js has to be made here too, on purpose.
const STEP2_EN = {
  'common.play': "Play",
  'common.new': "NEW",
  'mode.footle.short': "Surname of a footballer",
  'nav.primary': "Primary",
  'nav.play': "Play",
  'nav.settings': "Settings",
  'nav.notifications': "Notifications",
  'nav.notificationsNew_one': "Notifications, {count} new",
  'nav.notificationsNew_other': "Notifications, {count} new",
  'nav.newDot': "new",
  'nav.getTheApp': "Get the app",
  'site.homeLabel': "Ball IQ home",
  'site.sections': "Sections",
  'site.today': "Today",
  'site.games': "Games",
  'site.clubs': "Clubs",
  'site.quizzes': "Quizzes",
  'site.lists': "Lists",
  'site.signIn': "Sign in",
  'site.find': "Find your club or league",
  'site.findEmpty': "Nothing on file called “{q}” yet.",
  'site.findSeeAll': "See every club",
  'site.findLeague': "League quiz",
  'site.getAppPill': "Get app",
  'site.menu': "Menu",
  'site.closeMenu': "Close menu",
  'home.streak_one': "{count}-day streak",
  'home.streak_other': "{count}-day streak",
  'home.challenge.by': "{name} challenged you",
  'home.challenge.anon': "You've been challenged",
  'home.challenge.beat': "Beat {score}/7 on today's Daily 7",
  'home.challenge.beatYesterday': "Beat {score}/7 (yesterday's score) on today's Daily 7",
  'home.challenge.dismiss': "Dismiss challenge",
  'home.today.label': "Today's puzzles",
  'home.today.allDone': "{total}/{total} done",
  'home.today.progress': "{done}/{total} today",
  'home.today.allDoneAria': "{total}/{total} done, open History",
  'home.today.progressAria': "{done}/{total} today, open History",
  'home.row.no': "No. {n}",
  'home.row.review': "Review",
  'home.row.continue': "Continue",
  'home.row.open': "Open",
  'home.row.doneScore': "Done · {score}",
  'home.row.ariaReview': "Today's {mode}: done. Review",
  'home.footle.solved': "Solved in {n}",
  'home.footle.lost': "Out of guesses",
  'home.footle.inProgress': "In progress · {n} of 6",
  'home.footle.start': "Start here · six guesses",
  'home.daily7.sub': "7 questions · ~3 min",
  'home.daily7.inProgress': "In progress · {n} of 7",
  'home.daily7.ariaDone': "Daily 7 complete: {score} out of 7",
  'home.trail.sub': "Whose career is it?",
  'home.trail.doneSub': "Done · today's player",
  'home.top10.sub': "Name all ten · 3 lives",
  'home.top10.found': "{n} of 10 found",
  'home.top10.ariaDone': "Today's Top 10: done, {n} out of 10. Review",
  'home.mystery.sub': "Guess who · from clues",
  'home.mystery.doneSub': "Done · guess who",
  'home.mystery.guessesIn_one': "{count} guess in · keep hunting",
  'home.mystery.guessesIn_other': "{count} guesses in · keep hunting",
  'home.done.titleFour': "Today’s four, done",
  'home.done.title': "Today’s {n}, done",
  'home.done.next': "New in {time}",
  'home.mp.sub': "Live against your mates",
  'home.mp.invite': "Invite",
  'home.mp.inviteAria': "Create a room and invite mates",
  'home.league.title': "Mates’ league",
  'home.league.sub': "Weekly · Monday to Sunday",
  'home.league.start': "Start",
  'home.rail.label': "Your stats",
  'home.rail.anonName': "Ball IQ Player",
  'home.rail.overall': "OVERALL",
  'home.rail.unrated': "Answer 10 questions to get rated",
  'home.rail.viewProfile': "View full profile →",
  'home.rail.dayStreak': "Day streak",
  'home.rail.best': "Best · {n}",
  'home.rail.formAria': "Login streak: {n} of the last 14 days",
  'home.rail.last14': "Last 14 days",
  'home.rail.yourForm': "Your form",
  'home.rail.accuracy': "Accuracy",
  'home.rail.bestScore': "Best score",
  'home.rail.strongest': "Strongest",
  'home.rail.formEmpty': "Play a game to see your form.",
  'home.mates': "With your mates",
  'home.finder.label': "Find your club",
  'home.quiz.title': "Quiz",
  'home.quiz.sub': "Any club or league · 10 questions",
  'home.moreModes': "More modes",
  'home.draft.sub': "Build an XI · real seasons",
  'home.top10lists.title': "Top 10 lists",
  'home.top10lists.sub': "Club lists · every past daily",
  // Ballpark's row on Home, drawn in a test build only (lib/ballparkPreview.js, 24 Nov 2026).
  // 29 Nov 2026: the row's line when today's day is not played, as the Ballpark daily brief words it
  // (its other states are home.row.doneScore and home.ballpark.open, tests/unit/ballpark-daily.test.js).
  'home.ballpark.sub': "Three numbers · one guess each",
  'home.ballpark.tag': "PREVIEW",
  'home.mode.survival': "Survival",
  'home.mode.survivalDesc': "One miss, out",
  'home.mode.hotstreak': "Hot Streak",
  'home.mode.hotstreakDesc': "60 seconds",
  'home.comingSoon': "Coming soon: {list}",
  'home.appBanner.title': "Take {app} everywhere",
  'home.appBanner.sub': "Your streak, rating and mates follow your account, on your phone or in any browser.",
  'store.appStore.aria': "Download on the App Store",
  'store.appStore.eyebrow': "Download on the",
  'store.play.aria': "Get it on Google Play",
  'store.play.eyebrow': "Get it on",
};

describe('English is byte-identical (golden markup from main before step 2)', () => {
  it('every scenario still has a golden, and nothing extra', () => {
    expect(SCENARIOS.map(([name]) => name).sort()).toEqual(Object.keys(GOLDEN).sort());
  });
  it('Home, the Multiplayer row, BiqNav, AppBar and SiteHeader render exactly as before', async () => {
    await boot(null);
    expect(getLang()).toBe('en');
    const now = renderAll(S);
    for (const name of Object.keys(GOLDEN)) expect(firstDiff(GOLDEN[name], now[name]), name).toBe(null);
  });
  it('an explicit biq_lang=en is the same English', async () => {
    await boot('en');
    const now = renderAll(S);
    for (const name of Object.keys(GOLDEN)) expect(firstDiff(GOLDEN[name], now[name]), name).toBe(null);
  });
});

describe('the step 2 keys', () => {
  const STEP1 = (k) => k.startsWith('tab.') || k.startsWith('home.greeting.') || k === 'settings.language';
  it('each one prints its pinned English', () => {
    for (const [k, v] of Object.entries(STEP2_EN)) expect(en[k], k).toBe(v);
  });
  it('the pinned list is every key step 2 added (no unpinned English)', () => {
    // Step 3's keys (the game screens) are pinned in i18n-games.keys.js,
    // step 4's (results, History, Profile, Settings …) in i18n-screens.keys.js.
    expect(Object.keys(en).filter((k) => !STEP1(k) && !Object.hasOwn(STEP3_EN, k) && !Object.hasOwn(STEP4_EN, k) && !Object.hasOwn(STEP5_EN, k) && !Object.hasOwn(STEP6_EN, k) && !Object.hasOwn(STEP7_EN, k)).sort()).toEqual(Object.keys(STEP2_EN).sort());
  });
  it('each one has a Spanish value', () => {
    expect(Object.keys(STEP2_EN).filter((k) => typeof es[k] !== 'string')).toEqual([]);
  });
  it('the Footle prompt still has one English source: en.js takes it from lib/modeCopy.js', () => {
    expect(en['mode.footle.short']).toBe(FOOTLE_SHORT);
    expect(read('i18n/en.js')).toMatch(/import \{ FOOTLE_SHORT \} from '\.\.\/lib\/modeCopy\.js';/);
    expect(read('i18n/en.js')).toContain("'mode.footle.short': FOOTLE_SHORT,");
  });
  it('the strings no static render reaches still print the old English', async () => {
    await boot(null);
    // The site header's finder results and the open burger.
    expect(t('site.findEmpty', { q: 'Wrexham' })).toBe('Nothing on file called “Wrexham” yet.');
    expect(t('site.findLeague')).toBe('League quiz');
    expect(t('site.closeMenu')).toBe('Close menu');
    // Plurals keep English's one word for every count.
    expect(t('home.streak', { count: 1 })).toBe('1-day streak');
    expect(t('nav.notificationsNew', { count: 1 })).toBe('Notifications, 1 new');
    expect(t('home.mystery.guessesIn', { count: 1 })).toBe('1 guess in · keep hunting');
    expect(t('home.mystery.guessesIn', { count: 2 })).toBe('2 guesses in · keep hunting');
    // The Coming-soon shelf (empty today, so never rendered).
    expect(t('home.comingSoon', { list: 'A · B' })).toBe('Coming soon: A · B');
  });
});

describe('Spanish (biq_lang=es)', () => {
  const html = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  it('renders every surface in Spanish, with no English string of a step 2 key left', async () => {
    await boot('es');
    expect(getLang()).toBe('es');
    const now = renderAll(S);
    // Whole-string English values that would show up as a text node or an
    // attribute if a site still printed English. Values equal in both
    // languages (Quiz, Quizzes, Draft names) are skipped.
    const english = Object.keys(STEP2_EN)
      .filter((k) => es[k] !== en[k] && !/\{\w+\}/.test(en[k]))
      .map((k) => en[k]);
    for (const [name, markup] of Object.entries(now)) {
      const m = html(markup);
      for (const e of english) {
        expect(m.includes(`>${e}<`) || m.includes(`="${e}"`), `${name}: "${e}" still in English`).toBe(false);
      }
    }
  });
  it('the Today block, in Spanish', async () => {
    await boot('es');
    const now = renderAll(S);
    const guest = html(now['home: guest, nothing played, Top 10 day (all five games)']);
    expect(guest).toContain('aria-label="Retos de hoy"');
    expect(guest).toContain('>0/5 hoy<');
    expect(guest).toContain('aria-label="0/5 hoy, abrir Historial"');
    expect(guest).toContain('<span class="t7s-sub"><span class="t7s-p">Apellido de futbolista</span></span>');
    expect(guest).toContain('<span class="t7s-title"><span class="t7s-name">Footle</span></span>');
    // A line of two pieces: the separator rides with the second, which is the one that gives way.
    expect(guest).toContain('<span class="t7s-sub"><span class="t7s-p">Siete preguntas</span><span class="t7s-p"> · ~3 min</span></span>');
    expect(guest).not.toContain('t7s-no');
    expect(guest).toContain('<span class="t7s-cta">Jugar</span>');
    // 29 Nov 2026: no row carries an aria-label; its printed words name it.
    expect(guest).not.toContain('aria-label="Jugar al Footle de hoy"');
    expect(guest).toContain('<div class="home-section-title">Quizzes</div>');
    expect(guest).toContain('<span class="t7s-sub"><span class="t7s-p">Club o liga</span><span class="t7s-p"> · diez preguntas</span></span>');
    const busy = html(now['home: everything in progress (Footle 3 of 6, Top 10 open, Mystery 1 guess)']);
    expect(busy).toContain('<span class="t7s-sub"><span class="t7s-p">En juego</span><span class="t7s-p"> · <strong>3</strong> de 6</span></span>');
    expect(busy).toContain('<span class="t7s-sub"><span class="t7s-p">Hecho</span><span class="t7s-p"> · <strong>5/7</strong></span></span>');
    expect(busy).toContain('<span class="t7s-sub"><span class="t7s-p"><strong>2</strong> de 10 encontrados</span></span>');
    expect(busy).toContain('<span class="t7s-sub"><span class="t7s-p">1 intento</span><span class="t7s-p"> · sigue buscando</span></span>');
    expect(busy).toContain('aria-label="Racha de 12 días"');
    const done = html(now['home: all four done (the done strip)']);
    expect(done).toContain('<span class="dds-title">Los cuatro, listos</span>');
    // Step 5: the countdown in Spanish's own format (time.* keys), was "12h 0m".
    expect(done).toContain('<span class="dds-next">Más en 12 h 0 min</span>');
    expect(done).toContain('>4/4 hechos<');
    const five = html(now['home: all five done (the done strip, two lines)']);
    expect(five).toContain('<span class="dds-title">Los cinco, listos</span>');
    expect(five).toContain('>5/5 hechos<');
    expect(html(now['home: four of the five done, Mystery Player to play'])).toContain('>4/5 hoy<');
    expect(t('home.done.title', { n: 3 })).toBe('Los 3, listos');
  });
  it('plurals pick the Spanish form, with numbers in Spanish word order', async () => {
    await boot('es');
    expect(t('home.mystery.guessesIn', { count: 1 })).toBe('1 intento · sigue buscando');
    expect(t('home.mystery.guessesIn', { count: 3 })).toBe('3 intentos · sigue buscando');
    expect(t('home.streak', { count: 1 })).toBe('Racha de 1 día');
    expect(t('home.streak', { count: 30 })).toBe('Racha de 30 días');
    expect(t('nav.notificationsNew', { count: 1 })).toBe('Notificaciones, 1 nueva');
    expect(t('nav.notificationsNew', { count: 5 })).toBe('Notificaciones, 5 nuevas');
  });
  it('the navs, in Spanish, agree with the mobile tab bar', async () => {
    await boot('es');
    const now = renderAll(S);
    const rail = html(now['BiqNav: home tab, daily not done, signed out']);
    for (const w of ['Inicio', 'Historial', 'Perfil', 'Multijugador', 'Ajustes', 'Descarga la app']) expect(rail).toContain(`<span>${w}</span>`.replace('<span>Descarga la app</span>', '>Descarga la app<'));
    const bar = html(now['AppBar: 2 notifications, settings active']);
    expect(bar).toContain('aria-label="Notificaciones, 2 nuevas"');
    for (const w of ['Jugar', 'Historial', 'Multijugador', 'Perfil', 'Ajustes']) expect(bar).toContain(`<span>${w}</span>`);
    const head = html(now['SiteHeader: signed out']);
    expect(head).toContain('>Descarga la app<');
    expect(head).toContain('class="fd-head-app" href="/get?src=header-pill">App</a>');
    expect(head).toContain('placeholder="Buscar club o liga"');
    expect(head).toContain('aria-label="Menú"');
  });
});

describe('no copy left behind in the source', () => {
  it('HomeScreen, the Multiplayer row and the navs print no English literal a step 2 key replaced', () => {
    const files = ['screens/HomeScreen.jsx', 'components/MultiplayerCard.jsx', 'BiqNav.jsx', 'components/AppBar.jsx', 'marketing/SiteHeader.jsx'];
    const literals = Object.values(STEP2_EN).filter((v) => !/\{\w+\}/.test(v) && v.length > 3 && !['Quiz', 'Quizzes', 'Draft'].includes(v));
    const found = [];
    for (const f of files) {
      // Code only: comments quote old copy on purpose (the history of a row).
      const code = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
      for (const v of literals) {
        if (code.includes(`>${v}<`) || code.includes(`"${v}"`) || code.includes(`'${v}'`) || new RegExp(`>\\s*${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*<`).test(code)) found.push(`${f}: ${v}`);
      }
    }
    expect(found).toEqual([]);
  });
  it('each surface subscribes to the language (useT), so a switch re-renders it', () => {
    for (const f of ['screens/HomeScreen.jsx', 'components/MultiplayerCard.jsx', 'BiqNav.jsx', 'components/AppBar.jsx', 'marketing/SiteHeader.jsx']) {
      expect(read(f), f).toMatch(/const t = useT\(\);/);
    }
  });
});
