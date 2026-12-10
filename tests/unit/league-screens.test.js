import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LeagueTableView, LeagueCreateSheet, LeagueJoinSheet, RulesSheet } from '../../src/screens/LeagueScreen.jsx';

/**
 * Mates' leagues, the screens: one solid button per surface, the banter only
 * on a final table, nothing about crowd size before joining, Lucide icons and
 * sentence case only. Drawn from fixtures (no network).
 *
 * 2 Dec 2026: a league with mates in it is drawn on the pitch-card page
 * (LeaguePitchPage; ball-iq-audit 2026-12-01/league/set-dec2, Alex: "Yes,
 * build it"). Its solid button is .lg-go, its quiet one on the pitch .lg-qt,
 * its pills .lg-pl2 and "Leave league" .lg-lv; what the card says is pinned in
 * league-card.test.js.
 *
 * 2 Dec 2026, part B for build 208 (compose2/rules-table12; Alex: "yeah for
 * sure an imporvmenet"): a league of one is on the same page (.lg-act2, the
 * rules card .lg-rc), "How points work" is a sheet (RulesSheet), and its
 * scoring table has one line a game (.lg-st, .lg-sr). The old page of one
 * (.lg-solid, .lg-ghost, the seats, the day strip) is gone, and its tests
 * with it, rewritten against the new markup below.
 *
 * 10 Dec 2026, several leagues (docs/impeccable-groundwork/leagues-multi, commit 08bc8e5df; Alex: "yeah
 * we will build these fixes"): the header has two tiles, the invite and ⋯; the pills and "Leave league"
 * under the table went into the ⋯ menu; alone the table is there with you on row 1, a quiet "Invite a
 * mate" row under it and a solid Play; with nothing left to play the panel has no button and the header
 * tile is the only invite; leaving asks in a bottom sheet. The tests below that pinned the old markup
 * (.lg-act2, .lg-qt, .lg-rc, .lg-keep, the pills and .lg-lv, the in-page confirm) were rewritten by those
 * rules; the rest of the new surfaces are pinned in league-multi.test.js.
 */
const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const solids = (html) => (html.match(/class="lg-solid"/g) || []).length;
const gos = (html) => (html.match(/class="lg-go"/g) || []).length;
const h = React.createElement;

const MON = 20738; // Mon 12 Oct 2026
const rows = (final) => [
  { rank: 1, tied: false, name: 'Alex', is_me: false, points: 41, tens: 2, days: 5, joined_day: MON - 9, per_day: [8, 9, null, 7, 9, 8, null], labels: final ? ['crown'] : [] },
  { rank: 2, tied: true, name: 'Sam', is_me: true, points: 30, tens: 1, days: 4, joined_day: MON - 9, per_day: [10, null, 6, 7, 7, null, null], labels: [] },
  { rank: 2, tied: true, name: 'Kim', is_me: false, points: 30, tens: 1, days: 4, joined_day: MON - 9, per_day: [null, 9, 6, 7, 8, null, null], labels: [] },
  { rank: 4, tied: false, name: 'Jon', is_me: false, points: 22, tens: 0, days: 3, joined_day: MON - 9, per_day: [9, 9, 4, null, null, null, null], labels: final ? ['bottled'] : [] },
  { rank: 5, tied: false, name: 'Lee', is_me: false, points: 6, tens: 0, days: 1, joined_day: MON + 2, per_day: [null, null, 6, null, null, null, null], labels: final ? ['spoon'] : [] },
  { rank: 6, tied: false, name: 'Max', is_me: false, points: 0, tens: 0, days: 0, joined_day: MON, per_day: [null, null, null, null, null, null, null], labels: final ? ['ghost'] : [] },
];
const table = (final) => ({
  meta: { id: 'L1', name: 'The Lads', code: 'K7QM2XPA', tz: 'Europe/Oslo', week_start: MON, today: MON + 4, is_final: final, is_owner: true, my_joined_day: MON - 9, my_name: 'Sam' },
  rows: rows(final),
  last_week: { winners: ['Alex'], points: 214, week_start: MON - 7 },
});

// 1 Dec 2026: Today has five games and the league scored four of them. From
// Monday 7 Dec 2026 it scores all five (Mystery Player; v4_0_league_mystery.sql,
// lib/leagueResults.js mysteryScoresOn). Whoever joins is told which.
const BEFORE = new Date(2026, 11, 2, 12, 0);  // Wed 2 Dec 2026
const FROM = new Date(2026, 11, 7, 9, 0);     // Mon 7 Dec 2026
// The notes keep "A" and a sentence's last two words on one line with no-break spaces; read as plain spaces here.
const at = (when, fn) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(when); try { const v = fn(); return typeof v === 'string' ? v.replace(/\u00A0/g, ' ') : v; } finally { vi.useRealTimers(); } };
const solo = (pts = 30) => ({ ...table(false), rows: [{ ...rows(false)[1], rank: 1, tied: false, points: pts }], last_week: null });
// The scoring table's rows: [name, range as printed].
const scoring = (html) => [...html.matchAll(/<div class="lg-sr" role="row">.*?<span class="lg-sn" role="cell" lang="en">([^<]*)<\/span><span class="lg-sw" role="cell">(.*?)<\/span><\/div>/g)]
  .map((m) => [m[1], m[2].replace(/<[^>]+>/g, '').replace(/<!-- -->/g, '')]);

describe('which games score', () => {
  it('the join sheet names the four until Sunday 6 Dec, and all five from Monday 7 Dec', () => {
    const join = () => renderToStaticMarkup(h(LeagueJoinSheet, { token: 'K7QM2XPA.The%20Lads.Alex', displayName: 'Sam' }));
    expect(at(BEFORE, join)).toContain('<li>Points from Footle, Daily 7, Transfer Trail and Top 10. Mystery Player is not scored.</li>');
    expect(at(FROM, join)).toContain('<li>Points from Footle, Daily 7, Transfer Trail, Top 10 and Mystery Player.</li>');
    expect(at(FROM, join)).not.toMatch(/four dailies|not scored/i);
  });
  it('and it is true: the app sends the league those four games, and Mystery Player only from 7 Dec (the lib refuses earlier)', () => {
    const DD = read('../../src/components/DailyDone.jsx');
    expect(DD).toContain('const LEAGUE_GAMES = ["footle", "daily7", "trail", "top10"];');
    expect(DD).toContain('const LEAGUE_SEND = [...LEAGUE_GAMES, "mystery"];');
    expect(DD).toMatch(/if \(LEAGUE_SEND\.includes\(game\)\) \{\s*import\("\.\.\/lib\/leagueResults\.js"\)/);
    // The league offer (a head-to-head) keeps to the four.
    expect(DD).toContain('const leagueGame = LEAGUE_GAMES.includes(game) && !isArchive;');
  });
  it('the table never offers Mystery Player before Monday 7 Dec; from then it is a game to play like the others', () => {
    const next = [{ key: 'mystery', name: "Today's Mystery Player", short: 'Mystery Player' }];
    const before = at(BEFORE, () => renderToStaticMarkup(h(LeagueTableView, { data: table(false), nextUp: next })));
    expect(before).not.toContain('Play Mystery Player');
    expect(gos(before)).toBe(0);
    const from = at(FROM, () => renderToStaticMarkup(h(LeagueTableView, { data: table(false), nextUp: next })));
    expect(from).toContain('<button type="button" class="lg-go" aria-label="Play Mystery Player, up to 10 points"><span class="lg-bl">Play Mystery Player</span></button>');
    expect(from).toContain('<span class="lg-f" aria-hidden="true">Up to 10 points in Mystery Player</span>');
  });
  it('the scoring table: five games, one line each, the range lowest to most; Mystery Player "from 7 Dec" until it scores', () => {
    // 10 Dec 2026: drawn from the sheet (behind ⋯); a league of one's page no longer lays the rules out.
    const before = at(BEFORE, () => renderToStaticMarkup(h(RulesSheet, { onClose: () => {}, trailMax: null, mystery: false })));
    // Transfer Trail's most is the day's (8 or 9): on the first render it is not known yet, so nothing is printed.
    expect(scoring(before)).toEqual([['Footle', '5 to 10'], ['Transfer Trail', ''], ['Daily 7', '4 to 10'], ['Top 10', '1 to 10'], ['Mystery Player', 'from 7 Dec']]);
    expect(before).toContain('<p class="lg-intro">Up to four daily games score each day. Most points when the week ends wins.</p>');
    expect(before).toContain('<p class="lg-rn-x">Footle and Transfer Trail score more the sooner you solve them. Daily 7 is your right answers plus 3. Top 10 is a point a name.</p>');
    const from = at(FROM, () => renderToStaticMarkup(h(RulesSheet, { onClose: () => {}, trailMax: null, mystery: true })));
    expect(scoring(from).map((r) => r[1])).toEqual(['5 to 10', '', '4 to 10', '1 to 10', '5 to 10']);
    expect(from).toContain('<p class="lg-intro">Up to five daily games score each day. Most points when the week ends wins.</p>');
    expect(from).toContain('<p class="lg-rn-t">Scoring more</p><p class="lg-rn-x">Footle, Transfer Trail and Mystery Player score more the sooner you solve them. Daily 7 is your right answers plus 3. Top 10 is a point a name.</p>');
    expect(from).toContain('<p class="lg-rn-t">A miss or a skipped day</p><p class="lg-rn-x">A miss or giving up still scores 1. A day you skip scores nothing, and points count from the day you join.</p>');
    // The figures alone are tabular, in their own spans; "to" is the quiet word between them.
    expect(from).toContain('<span class="lg-sw" role="cell"><span class="lg-fig">5</span> <span class="lg-to">to</span> <span class="lg-fig">10</span></span>');
    // No sentence in any row.
    expect(from).not.toMatch(/class="lg-sd"/);
    // Line breaks: no line ends on "A"; a sentence's last two words stay together.
    const raw = renderToStaticMarkup(h(RulesSheet, { onClose: () => {}, trailMax: 9, mystery: true }));
    expect(raw).toContain('A\u00A0miss or giving up still scores\u00A01. A\u00A0day you skip scores nothing, and points count from the day you\u00A0join.');
  });
  it('the day\'s Trail most, from the day\'s trail: 9 on two opening clubs, 8 on three, never a fixed 9', () => {
    for (const trailMax of [9, 8]) {
      const html = at(FROM, () => renderToStaticMarkup(h(RulesSheet, { onClose: () => {}, trailMax, mystery: true })));
      expect(scoring(html)[1]).toEqual(['Transfer Trail', `5 to ${trailMax}`]);
    }
  });
  it('each game\'s tile in its own colour and its own lucide mark; Footle\'s is the tinted tile with an F, not the solid square', () => {
    const html = at(FROM, () => renderToStaticMarkup(h(RulesSheet, { onClose: () => {}, trailMax: null, mystery: true })));
    const tile = (g) => html.match(new RegExp(`<span class="lg-si" style="([^"]*)" aria-hidden="true">((?:(?!</span><span class="lg-sn").)*)</span><span class="lg-sn" role="cell" lang="en">${g}<`));
    expect(tile('Footle')[1]).toBe('--mr:88,204,2;--m:#8AE042');
    expect(tile('Footle')[2]).toBe('<span class="lg-sf">F</span>');
    expect(tile('Transfer Trail')[2]).toMatch(/lucide-route/);
    expect(tile('Daily 7')[2]).toMatch(/lucide-clipboard-list/);
    expect(tile('Top 10')[2]).toMatch(/lucide-list-ordered/);
    expect(tile('Mystery Player')[1]).toBe('--mr:139,108,240;--m:#B9A5FF');
    expect(tile('Mystery Player')[2]).toMatch(/lucide-user-round-search/);
    const css = read('../../src/screens/league.css');
    expect(css).toContain('.lg-pg .lg-si{grid-column:1;grid-row:1;width:32px;height:32px;border-radius:10px;box-sizing:border-box;background:rgba(var(--mr),0.14);box-shadow:inset 0 0 0 1px rgba(var(--mr),0.3);');
    // One line, 56 high: 12, a 32 tile, 12. The range on one right edge, no fixed slot for the figures.
    expect(css).toMatch(/\.lg-pg \.lg-sr\{[^}]*grid-template-columns:32px minmax\(0,1fr\) auto;[^}]*align-items:center;padding:12px var\(--bl\);\}/);
    expect(css).toMatch(/\.lg-pg \.lg-sw\{[^}]*justify-self:end;white-space:nowrap;/);
    expect(css).not.toMatch(/\.lg-fig\{[^}]*min-width/);
    expect(css).toMatch(/\.lg-pg \.lg-st-h\{[^}]*height:34px;/);
  });
  it('and says it in Spanish, marked as not yet read', async () => {
    const es = (await import('../../src/i18n/es.js')).default;
    expect([es['lg.colGame'], es['lg.points'], es['lg.to'], es['lg.mysteryFrom']]).toEqual(['Juego', 'Puntos', 'a', 'desde el 7 dic']);
    expect(es['lg.f1b']).toBe('Puntúan Footle, Daily 7, Transfer Trail, Top 10 y Mystery Player.');
    expect(read('../../src/i18n/es.js')).toMatch(/Not yet read by a native reviewer\.\n  'lg\.justYou': /);
  });
  it('no printed English or Spanish line says "the four dailies" any more', async () => {
    const en = (await import('../../src/i18n/en.js')).default;
    const es = (await import('../../src/i18n/es.js')).default;
    // 2 Dec 2026: lg.rIntro4 is the one exception, and true: until Sunday 6 Dec four of Today's five
    // games score ("Up to four daily games score each day"); from Monday 7 Dec lg.rIntro says five.
    for (const [k, v] of Object.entries(en)) if (k !== 'lg.rIntro4') expect(/four (of the )?dailies|four daily/i.test(v), k).toBe(false);
    for (const [k, v] of Object.entries(es)) expect(/cuatro retos|4 retos/i.test(v), k).toBe(false);
  });
});

// The "How points work" sheet (part B, 2.2): drawn on its own, as the pill opens it.
describe('the "How points work" sheet', () => {
  const sheet = () => at(FROM, () => renderToStaticMarkup(h(RulesSheet, { onClose: () => {}, trailMax: 9, mystery: true })));
  it('title and a close tile; the intro, the table, its two notes; then what the table\'s columns mean', () => {
    const html = sheet();
    expect(html).toContain('<div class="lg-rs-h"><h2 class="lg-rs-t">How points work</h2><button type="button" class="lg-rs-x" aria-label="Close">');
    const order = ['lg-intro', 'lg-st"', 'Scoring more', 'A miss or a skipped day', 'lg-rs-k', 'lg-rn-t">Today<', 'lg-rn-t">Points<', 'Level on points'].map((x) => html.indexOf(x));
    expect(order.every((v, i) => v > -1 && (!i || v > order[i - 1]))).toBe(true);
    expect(html).toContain('<p class="lg-rs-k">On the table</p>');
    expect(html).toContain('<p class="lg-rn-x">Points recorded so far today. A 0 means none recorded yet.</p>');
    // The strip's arrow is drawn, hidden from screen readers; it shows only while something is hidden below.
    expect(html).toMatch(/<span class="lg-rs-more" aria-hidden="true"><svg[^>]*lucide-chevron-down/);
    expect(read('../../src/screens/league.css')).toMatch(/\.lg-pg \.lg-rs-w\[data-more\] \.lg-rs-more\{display:grid;\}/);
  });
  it('the opening cut is measured: a game row\'s own line, 12 under a whole note, or 8 clear of a block', () => {
    const SRC = read('../../src/screens/LeagueScreen.jsx');
    const fit = SRC.slice(SRC.indexOf('function fitRulesSheet('), SRC.indexOf('function setStrip('));
    expect(fit).toContain('rect(".lg-sr").map((q) => q.bottom)');
    expect(fit).toContain('rect(".lg-rn").map((q) => q.bottom + 12 * z)');
    expect(fit).toContain('cut - y > 60 * z');
    expect(fit).toContain('q.bottom + 8 * z');
    // Only ever shorter.
    expect(fit).toContain('sheet.style.maxHeight = `${(box.height - (cut - y)) / z}px`');
  });
  // 10 Dec 2026: the ⋯ menu's "How points work" opens it, for a league of one too (leagues-multi rule 9).
  it('the ⋯ menu opens it, in every league', () => {
    const SRC = read('../../src/screens/LeagueScreen.jsx');
    expect(SRC).toContain('{help && <RulesSheet onClose={() => setHelp(false)} trailMax={trailMax} mystery={mystery} />}');
    expect(SRC).toContain('how: { icon: Info, label: t("lg.how"), go: () => setHelp(true), dialog: true },');
    // While its inner part scrolls a drag is a scroll, never a swipe to close.
    expect(SRC).toContain('const swipe = !full && !scrolls && !still;');
  });
});

describe('the league table', () => {
  it('live, with dailies open: one solid button, "Play" and the game, and no banter yet', () => {
    const html = renderToStaticMarkup(h(LeagueTableView, { data: table(false), nextUp: [{ key: 'trail', name: "Today's Transfer Trail", short: 'Transfer Trail' }] }));
    expect(solids(html)).toBe(0);
    expect(gos(html)).toBe(1);
    // Its name starts with its printed words and carries the points once; the printed points are not read again.
    // Transfer Trail's most is the day's (9 on two opening clubs, 8 on three): the page asks the day's
    // trail after it mounts, so a first render (this one) promises no points (review, 2 Dec 2026;
    // the values themselves are in league-card.test.js).
    expect(html).toContain('<button type="button" class="lg-go" aria-label="Play Transfer Trail"><span class="lg-bl">Play Transfer Trail</span></button>');
    expect(html).not.toContain('Up to 9 points in Transfer Trail');
    expect(html).toContain('<p class="lg-hd"><span class="lg-hd-l">Level with <span><span class="lg-nw">Kim</span></span></span></p>');
    expect(html).toContain('<span class="lg-f">Joint 2nd of 6</span>');
    expect(html).toMatch(/class="lg-hl-l">2 days left · ends Sun 23:59( \([A-Za-z_ ]+\))?<\/span><span class="lg-hl-s">2 days left<\/span>/);
    expect(html).not.toMatch(/Wooden spoon|Bottled it|Didn&#x27;t turn up|Didn't turn up/);
    expect(html).toContain('=2');                       // a shared rank
    expect(html).toContain('Last week: Alex won on 214');
  });

  // 18 Nov 2026: alone in a league the solid button was "Play today's" and
  // the invite a grey link. 12 of the first 14 leagues never got a second member.
  // Part B (build 208; compose2/rules-table12): a league of one is on the pitch-card page.
  // 10 Dec 2026 (leagues-multi rules 10 and 11): alone the table is there, you on row 1, a quiet
  // "Invite a mate" row under it; the panel's one button is a solid Play; the rules are behind ⋯.
  it('a league of one: "Just you so far", a solid Play, the table with you on row 1 and the quiet invite row', () => {
    const html = at(FROM, () => renderToStaticMarkup(h(LeagueTableView, { data: solo(22), nextUp: [{ key: 'daily', name: "Today's Daily 7" }] })));
    expect(solids(html)).toBe(0);
    expect(gos(html)).toBe(1);
    expect(html).toContain('<span class="lg-hd-l">Just you so far</span>');
    expect(html).toContain('<p class="lg-small"><span class="lg-f">22 points this week</span><span class="lg-dot" aria-hidden="true"> · </span><span class="lg-f" aria-hidden="true">Up to 10 points in Daily 7</span></p>');
    // Play's name starts with its printed words and carries the points.
    expect(html).toContain('<button type="button" class="lg-go" aria-label="Play Daily 7, up to 10 points"><span class="lg-bl">Play Daily 7</span></button>');
    // The invite is the header tile and the quiet row under the table: never the loud one.
    expect(html).toContain('<button type="button" class="gh-tile" aria-haspopup="dialog" aria-label="Invite mates">');
    expect(html).toMatch(/<button type="button" class="lg-inv" aria-haspopup="dialog"><svg[^>]*lucide-user-plus[^>]*>.*?<\/svg>Invite a mate<\/button>/);
    expect(html).toContain('<div class="lg-tb has-inv" role="table" aria-label="The Lads, this week">');
    expect(html).not.toMatch(/lg-act2|lg-qt|lg-keep|class="lg-pl2"|class="lg-lv"|is-seat|lg-ghost|lg-tool|lg-rc|class="lg-st"/);
    // Nothing left to play: no button on the panel, and the line says so.
    const done = at(FROM, () => renderToStaticMarkup(h(LeagueTableView, { data: solo(22), nextUp: [] })));
    expect(gos(done)).toBe(0);
    expect(done).toContain('<span class="lg-f">22 points this week</span><span class="lg-dot" aria-hidden="true"> · </span><span class="lg-f">Today’s games played</span>');
    // No points yet: only the points on offer; with none left too, only that today's are played.
    expect(at(FROM, () => renderToStaticMarkup(h(LeagueTableView, { data: solo(0), nextUp: [{ key: 'footle' }] })))).toContain('<p class="lg-small"><span class="lg-f" aria-hidden="true">Up to 10 points in Footle</span></p>');
    expect(at(FROM, () => renderToStaticMarkup(h(LeagueTableView, { data: solo(0), nextUp: [] })))).toContain('<p class="lg-small"><span class="lg-f">Today’s games played</span></p>');
  });
  it('with mates in it, or once the week is final, there are no waiting seats and no quiet button', () => {
    for (const final of [false, true]) {
      const html = renderToStaticMarkup(h(LeagueTableView, { data: table(final), onBack: () => {}, nextUp: [{ key: 'trail', short: 'Transfer Trail' }] }));
      expect(html).not.toMatch(/is-seat|lg-ghost|lg-solid|lg-tool/);
      // With mates: the pitch-card page. The invite is the header's tile, named by what it does, then ⋯.
      expect(html).toMatch(/^<div class="lg-screen lg-pg"><div class="gh is-wrap"><button type="button" class="gh-tile" aria-label="Back">/);
      expect(html).toContain('<button type="button" class="gh-tile" aria-haspopup="dialog" aria-label="Invite mates"><svg');
      expect(html).toContain('aria-label="League options"');
      // The rules shut until asked for (the ⋯ menu), the leader in gold; no pills, no Leave link, no invite row.
      expect(html).not.toMatch(/lg-rs-|class="lg-st"|class="lg-rc"|class="lg-pl2"|class="lg-lv"|class="lg-inv"/);
      expect(html).toMatch(/class="lg-pt is-first"/);
      // The league's name is the page's one heading.
      expect(html.match(/<h1[ >]/g)).toHaveLength(1);
      expect(html).toContain('<div class="gh-name"><h1 class="lg-h1">The Lads</h1></div>');
    }
    // A week that ended with one player: the league-of-one page, with nothing left to play.
    const soloFinal = { ...table(true), rows: [{ ...rows(true)[0], is_me: true }] };
    const sf = renderToStaticMarkup(h(LeagueTableView, { data: soloFinal, nextUp: [{ key: 'trail' }] }));
    expect(sf).not.toMatch(/is-seat|lg-ghost|class="lg-qt"/);
    expect(sf).toContain('<span class="lg-hd-l">Just you so far</span>');
    expect(sf).toContain('Final table · week of 12 Oct');
  });
  it('leaving is asked with two real buttons, staying first, in a bottom sheet (10 Dec 2026, rule 25)', () => {
    const SRC = read('../../src/screens/LeagueScreen.jsx');
    expect(SRC).toContain('<button type="button" className="lg-grey" onClick={onStay}>{t("lg.stay")}</button>\n        <button type="button" className="lg-grey is-danger" onClick={onLeave} disabled={busy}>{t("lg.leaveYes")}</button>');
    expect(read('../../src/screens/league.css')).toContain('.lg-two .lg-grey{flex:1;}');
    expect(SRC).toContain('{confirmLeave && <LeaveSheet name={meta.name} busy={busy} onStay={() => setConfirmLeave(false)} onLeave={leave} />}');
  });

  it('the game is named by its key, never by the results panel\'s row ("Continue today\'s Footle")', () => {
    // Shaped exactly as App.jsx pushes a Footle already started, and Daily 7 by its old key.
    for (const [next, game, max] of [[{ key: 'footle', name: 'Continue today’s Footle', open: true }, 'Footle', 10], [{ key: 'daily', name: 'Today’s Daily 7' }, 'Daily 7', 10]]) {
      const html = renderToStaticMarkup(h(LeagueTableView, { data: table(false), nextUp: [next] }));
      expect(html).toContain(`<button type="button" class="lg-go" aria-label="Play ${game}, up to ${max} points"><span class="lg-bl">Play ${game}</span></button>`);
      expect(html).toContain(`<span class="lg-f" aria-hidden="true">Up to ${max} points in ${game}</span>`);
      expect(html).not.toContain('Continue');
    }
  });

  // 10 Dec 2026 (rule 7): with mates the header tile is the only invite on the screen, so the quiet
  // invite that stood on the pitch with nothing left to play went, and the tile stays.
  it('live, all played: no button on the pitch, the header tile is the invite', () => {
    const html = renderToStaticMarkup(h(LeagueTableView, { data: table(false), nextUp: [] }));
    expect(solids(html) + gos(html)).toBe(0);
    expect(html).not.toMatch(/class="lg-qt"|lg-keep|class="lg-pills"/);
    expect(html).toContain('<div class="lg-pitch"><p class="lg-hd">');
    expect(html).toContain('<span class="lg-f">Today’s games played</span>');
    expect(html).toContain('class="gh-tile" aria-haspopup="dialog" aria-label="Invite mates"');
  });

  // 10 Dec 2026: sharing a final you did not win moved from a pill to the ⋯ menu, first (rule 9; league-multi.test.js).
  it('final: the winner on the pitch, the wooden spoon as a line; the other labels are for the share', async () => {
    const html = renderToStaticMarkup(h(LeagueTableView, { data: table(true), nextUp: [{ key: 'trail' }] }));
    expect(solids(html) + gos(html)).toBe(0); // seen on its own week, before Monday: no way on yet
    expect(html).toContain('<span class="lg-hd-l">Alex won the week</span>');
    expect(html).not.toContain('class="lg-pl2"');
    expect(html).toContain('<p class="lg-cap">Wooden spoon: Lee</p>');
    expect(html).toContain('<p class="lg-cap">New week starts Monday</p>');
    expect(html).not.toMatch(/Bottled it|Didn(&#x27;|')t turn up|>Winner</);
    expect(html).toContain('Final table · week of 12 Oct');
    expect(html).toContain('>Final points<');
    expect(html).not.toContain('>Today<');
    // The share text still carries the banter.
    const { finalShareText } = await import('../../src/lib/leagues.js');
    expect(finalShareText(table(true).meta, table(true).rows)).toContain('Bottled it: Jon.');
  });

  it('the table: place, name, Today and points; a 0 is "none recorded yet" and only the numbers are tabular', () => {
    const html = renderToStaticMarkup(h(LeagueTableView, { data: table(false), nextUp: [] }));
    // The first two headers carry screen-reader-only names (2 Dec 2026); nothing shows.
    expect(html).toContain('<div class="lg-lab" role="row"><span role="columnheader"><span class="sr-only">Position</span></span><span role="columnheader"><span class="sr-only">Player</span></span><span role="columnheader">Today</span><span role="columnheader">Points</span></div>');
    // Friday's figures: Alex 9, Lee (joined Wednesday) none yet.
    expect(html).toContain('<div class="lg-r" role="row"><span class="lg-pl" role="cell">1</span><span class="lg-nm" role="cell">Alex</span><span class="lg-td" role="cell">+9</span><span class="lg-pt is-first" role="cell">41</span></div>');
    expect(html).toContain('<span class="lg-nm" role="cell">Lee</span><span class="lg-td is-z" role="cell">0</span>');
    expect(html).toContain('<div class="lg-r is-me" role="row"><span class="lg-pl" role="cell">=2</span><span class="lg-nm" role="cell">Sam <span class="lg-yo">You</span></span>');
    const css = read('../../src/screens/league.css');
    expect(css).toContain('.lg-pg .lg-pl,.lg-pg .lg-td,.lg-pg .lg-pt{font-variant-numeric:tabular-nums;}');
    expect(css).toMatch(/\.lg-screen\.lg-pg\{[^}]*font-variant-numeric:normal;/);
    expect(css).toContain('.lg-pg .lg-r.is-me{background:#125231;}');
    // Never full width: the solid button is as wide as its words.
    expect(css).toMatch(/\.lg-pg \.lg-go\{[^}]*display:inline-flex;[^}]*padding:0 20px;/);
    expect(css).not.toMatch(/\.lg-pg \.lg-go\{[^}]*[{;]width:100%/);
  });

  it('a phone a day apart from the league: no Today column at all, never a 0 beside a game just played', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      // The league is on Friday 16 Oct; this phone is on Saturday the 17th.
      vi.setSystemTime(new Date(2026, 9, 17, 0, 30));
      const html = renderToStaticMarkup(h(LeagueTableView, { data: table(false), nextUp: [] }));
      expect(html).toContain('<div class="lg-tb no-today"');
      expect(html).not.toMatch(/>Today<|lg-td/);
      // The same phone on Friday: the column is there.
      vi.setSystemTime(new Date(2026, 9, 16, 12, 0));
      expect(renderToStaticMarkup(h(LeagueTableView, { data: table(false), nextUp: [] }))).toContain('<div class="lg-tb"');
    } finally { vi.useRealTimers(); }
  });

  it('nobody has points yet: every place is a dash', () => {
    const zero = { ...table(false), rows: rows(false).map((r) => ({ ...r, rank: 1, tied: true, points: 0, per_day: [null, null, null, null, null, null, null] })) };
    const html = renderToStaticMarkup(h(LeagueTableView, { data: zero, nextUp: [{ key: 'footle', short: 'Footle' }] }));
    expect((html.match(/<span class="lg-pl" role="cell">–<\/span>/g) || []).length).toBe(6);
    expect(html).not.toContain('is-first');
    expect(html).toContain('<span class="lg-hd-l">No points yet this week</span>');
  });

  it('a guest is told where their points live', () => {
    const html = renderToStaticMarkup(h(LeagueTableView, { data: table(false), isAnon: true, onSave: () => {} }));
    expect(html).toContain('Your points live on this phone');
    expect(solids(html) + gos(html)).toBeLessThanOrEqual(1);
  });

  // INTENDED CHANGE, 3 Dec 2026 (round 7: a long league name is never cut). The rule pinned below lost its
  // three-line clamp (display:-webkit-box, -webkit-box-orient, -webkit-line-clamp:3, line-clamp:3): the clamp
  // was the bug, it cut the name to "Five-a-…" at large text. A long name now takes a 16 step instead.
  it('only the league page asks for the wrapping name; every other header keeps one line', () => {
    const SRC = read('../../src/screens/LeagueScreen.jsx');
    expect(SRC.match(/<GameHeader\s+wrapName/g)).toHaveLength(3); // the page, loading, cannot load
    for (const f of ['Ballpark', 'Draft', 'MysteryPlayer', 'QuizEngine', 'TransferTrail', 'Top10']) expect(read(`../../src/screens/${f}.jsx`), f).not.toContain('wrapName');
    expect(read('../../src/app.css')).toContain('.gh.is-wrap .gh-name{white-space:normal;text-overflow:clip;overflow-wrap:anywhere;text-wrap:balance;}');
    expect(read('../../src/screens/league.css')).toContain('.lg-pg .gh.is-wrap .gh-name[data-step]{font-size:16px;line-height:20px;}');
  });
});

// The same evening on the table itself (30 Nov 2026): the league-of-one page's
// strip of days, which left with that page (part B, 2 Dec 2026). The rule it
// pinned (today is the phone's day, and an open day is not a miss) is
// lib/leagues.js leagueDays, pinned in league-lib.test.js, and the page's Today
// column, pinned above ("a phone a day apart from the league").

describe('the sheets', () => {
  it('create: one solid button, the head-to-head name, the one line of rules', () => {
    const html = renderToStaticMarkup(h(LeagueCreateSheet, { seed: 'h2h_footle', vs: 'Alex', displayName: 'Sam' }));
    expect(solids(html)).toBe(1);
    expect(html).toMatch(/value="Sam v Alex"/);
    expect(html).toContain('Points from today, Monday to Sunday. Anyone with the link can join.');
    expect(html).toMatch(/Create league/);
  });

  it('join: one solid button, the inviter and the name, and no crowd size', () => {
    const html = renderToStaticMarkup(h(LeagueJoinSheet, { token: 'K7QM2XPA.The%20Lads.Alex', displayName: 'Turbo Keeper 12' }));
    expect(solids(html)).toBe(1);
    expect(html).toContain('Alex invited you to');
    expect(html).toContain('The Lads');
    expect(html).toMatch(/Join league/);
    expect(html).not.toMatch(/\d+\s*(members|players|mates) /i);
  });

  it('a broken invite says so, with one way out', () => {
    const html = renderToStaticMarkup(h(LeagueJoinSheet, { token: 'nonsense' }));
    expect(solids(html)).toBe(1);
    expect(html).toMatch(/doesn(&#x27;|'|’)t open a league/);
  });
});

describe('drawn, not decorated', () => {
  const SRC = ['../../src/screens/LeagueScreen.jsx', '../../src/components/LeagueHomeCard.jsx'].map(read).join('\n');
  const CSS = read('../../src/screens/league.css');
  it('Lucide icons, no emoji, no capitals by CSS', () => {
    expect(SRC).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{FE0F}]/u);
    expect(SRC).toMatch(/from "lucide-react"/);
    expect(CSS).not.toMatch(/text-transform:\s*uppercase/);
    expect(SRC).not.toMatch(/textTransform/);
  });
  it('the Home card has no solid button of its own', () => {
    expect(read('../../src/components/LeagueHomeCard.jsx')).not.toMatch(/lg-solid/);
  });
});

// 17 Nov 2026, Alex's recording of build 181: the league row arrived on Home a
// second after everything else and pushed the rows under it down; the sheet
// took the keyboard as it opened and jumped; a swipe to put it away scrolled
// Home behind it instead.
describe('the league row and its sheet sit still', () => {
  const CARD = read('../../src/components/LeagueHomeCard.jsx');
  const HOME = read('../../src/screens/HomeScreen.jsx');
  const SHEET = read('../../src/screens/LeagueScreen.jsx');
  const CSS = read('../../src/screens/league.css');
  const APP_CSS = read('../../src/app.css');
  it('Home holds the row\'s place while the card loads, and the card keeps it until the answer', () => {
    expect(HOME).toMatch(/<React\.Suspense fallback=\{leagueWait\}><LeagueHomeCard[^>]*wait=\{leagueWait\}/);
    // A member's empty box is only drawn when a remembered answer will fill it.
    expect(HOME).toMatch(/const leagueWait = leagueMember \? \(leagueSeen \? <div className="lg-home-wait" aria-hidden="true" \/> : null\)\s*: onStartLeague \? <LeagueStartRow/);
    expect(HOME).toMatch(/const leagueSeen = leagueMember && [^\n]*"biq_league_home"/);
    expect(CARD).toMatch(/useState\(\(\) => cachedLeagues\(\) \?\? undefined\)/);
    expect(CARD).toMatch(/if \(list === undefined\) return wait;/);
    expect(CARD).toMatch(/if \(!Array\.isArray\(list\)\) return isLeagueMember\(\) \? null : wait;/);
    // The placeholder is styled in the eager stylesheet (league.css is lazy),
    // and every league row on Home has the one bottom margin.
    expect(APP_CSS).toMatch(/\.home-mates > \.lg-home,\.home-mates > \.lg-solo,\.home-mates > \.lg-home-wait\{margin-bottom:8px;\}/);
    expect(APP_CSS).toMatch(/\.lg-home-wait\{min-height:72px;/);
    // ...and every form of the row is as tall as the Start row it can replace.
    expect(APP_CSS).toMatch(/\.home-mates > \.lg-home,\.home-mates > \.lg-solo,\.home-mates > \.lg-home-wait\{min-height:76px;\}/);
    expect(CSS).toMatch(/\.lg-home\{[^}]*min-height:72px/);
    expect(CSS).toMatch(/\.lg-solo\{[^}]*min-height:72px/);
    // On a phone the Start row is 68 (the plain card, 24 Nov 2026), so the league rows are 68 there too.
    expect(APP_CSS).toMatch(/\.home-mates > \.mp-row,\.home-mates > \.mp-row:last-child\{[^}]*min-height:68px;\}/);
    expect(APP_CSS).toMatch(/@media \(max-width: 1023px\)\{[^@]*\.home-mates > \.lg-home,\.home-mates > \.lg-solo,\.home-mates > \.lg-home-wait\{min-height:68px;\}/);
  });
  it('the create sheet opens at rest: no field takes the focus', () => {
    expect(SHEET).toMatch(/onClose=\{close\} calm=\{!made\}>/);
    expect(SHEET).toMatch(/useModalA11y\(\{ isOpen: true, onClose, ref, focusContainer: calm \}\)/);
    expect(SHEET).not.toMatch(/autoFocus/);
  });
  it('a drag on the sheet or the dimmed page pans nothing, and a sheet that overflows pans itself', () => {
    expect(CSS).toMatch(/\.lg-scrim\{[^}]*touch-action:none;\}/);
    expect(CSS).toMatch(/\.lg-sheet\{[^}]*touch-action:none;overscroll-behavior:contain;\}/);
    expect(CSS).toMatch(/\.lg-sheet\.can-scroll,\.lg-scrim\.is-full \.lg-sheet\{touch-action:pan-y;\}/);
  });
  it('a bottom sheet slides up solid: the scrim dims by colour, never by opacity', () => {
    expect(CSS).toMatch(/\.lg-scrim\{[^}]*animation:lg-dim /);
    expect(CSS).toMatch(/@keyframes lg-dim\{from\{background-color:rgba\(0,0,0,0\);\}\}/);
    expect(CSS).toMatch(/@keyframes lg-up\{from\{transform:translateY\(100%\);\}\}/);
    expect(CSS).toMatch(/\.lg-scrim\.is-full\{animation-name:lg-fade;\}/);
  });
  it('the swipe never cancels a touch, so a tap on a button always lands', () => {
    const sheet = SHEET.slice(SHEET.indexOf('function Sheet('), SHEET.indexOf('// ── CREATE AND INVITE'));
    expect(sheet).toMatch(/const swipe = !full && !scrolls && !still;/);
    expect(sheet).not.toMatch(/\.preventDefault\(/);
    expect(sheet).toMatch(/closest\?\.\("input, textarea, select"\)/);
  });
});

// 17 Nov 2026, the emulator walk of build 66: with the keyboard up the "Start
// a league" sheet was a 149 px strip and Create was out of view. Android had
// already taken the keyboard off the window (915 to 527) and the sheet took it
// off again (336).
describe('the sheet lifts by what the keyboard still covers, not by its height', () => {
  it('the numbers from the walk, and the platforms that do not resize', async () => {
    const { keyboardCover, keyboardLine } = await import('../../src/lib/useKeyboardAwareInput.js');
    // Android, window already resized: the line is the window's own bottom, nothing left to lift by.
    expect(keyboardCover(527, keyboardLine(527, 915, 336), 336)).toBe(0);
    // Android, the keyboard reported a moment before the resize lands: lift now, drop it on the resize.
    expect(keyboardCover(915, keyboardLine(915, 915, 336), 336)).toBe(336);
    // iOS never resizes: the whole keyboard.
    expect(keyboardCover(852, 852 - 336, 336)).toBe(336);
    // The web: the visual viewport's bottom edge.
    expect(keyboardCover(800, 480, 320)).toBe(320);
    // No keyboard: nothing, whatever the browser's own bars are doing.
    expect(keyboardCover(800, 760, 0)).toBe(0);
    // Never more than the keyboard, never negative.
    expect(keyboardCover(900, 400, 336)).toBe(336);
    expect(keyboardCover(500, 527, 336)).toBe(0);
  });
  it('the sheet uses it for both the lift and the cap, and draws again on a resize', () => {
    const SHEET = read('../../src/screens/LeagueScreen.jsx');
    const sheet = SHEET.slice(SHEET.indexOf('function Sheet('), SHEET.indexOf('// ── CREATE AND INVITE'));
    expect(sheet).toMatch(/const kbInset = typeof window === "undefined" \? 0 : keyboardCover\(window\.innerHeight, visibleBottom\(kbHeight\), kbHeight\);/);
    expect(sheet).toMatch(/window\.addEventListener\("resize", resized\)/);
    expect(sheet).toMatch(/style=\{kbInset \? \{ paddingBottom: kbInset \} : undefined\}/);
    expect(sheet).toMatch(/maxHeight: `calc\(92vh - \$\{kbInset\}px\)`/);
  });
});

describe('the results panel', () => {
  const DD = read('../../src/components/DailyDone.jsx');
  it('sends the league result for a live puzzle only, before the daily record\'s await, without awaiting it', () => {
    const block = DD.slice(DD.indexOf('if (!isArchive) {'), DD.indexOf('await recordDailyResult('));
    expect(block).toMatch(/import\("\.\.\/lib\/leagueResults\.js"\)\.then\(\(m\) => m\.recordLeagueResult\(\{ game, edition, bucket, won \}\)\)/);
    expect(block).not.toMatch(/await import/);
    // Phase 2 (29 Oct 2026): the native shell sends results too.
    expect(block).not.toMatch(/isNativeShell/);
  });
  it('the league offer is one quiet pill under the share, never a second solid button, and waits for a head-to-head', () => {
    // 12 Nov 2026: with no rival the offer is off this panel (296 shows to 80
    // people, no tap outside our own testing); the solid button sends the
    // puzzle to a mate instead, and the plain result is one quiet link.
    // "Make it a league?" (dd.league) with a rival; "Start a league with your
    // mates" (dd.leagueStart) for anyone not yet in one. 7 Nov 2026: the
    // underlined 12.5px line was tapped 0 times in 178 shows, so it is now a
    // full-width hairline pill (dd-league), still no fill.
    // 10 Nov 2026: still a hairline BUTTON, but compact and first in the row of
    // quiet options (two full-width bars under each other read as clutter).
    expect(DD).toMatch(/className="dd-league" onClick=\{makeLeague\}>\s*<Users[^>]*\/> \{t\(rival \? "dd\.league" : "dd\.leagueShort"\)\}/);
    expect(DD.indexOf('className="dd-share-alts"')).toBeLessThan(DD.indexOf('className="dd-league"'));
    expect(read('../../src/components/dailyDone.css')).toMatch(/\.dd-league\{[^}]*border:1px solid var\(--border2\);background:var\(--s2\)/);
    // 25 Nov 2026: one Share button, one message. "Send it to a mate" and the quiet "Just share my
    // result" under it are one solid Share; a waiting challenge keeps "Send it back".
    expect((DD.match(/className="dd-share"/g) || []).length).toBe(2); // Send it back | Share result
    expect(DD).toMatch(/const leagueOffer = leagueGame && !!rival;/);
    expect(DD).toMatch(/className="dd-share" onClick=\{shareTap\} disabled=\{!canChallenge && busy\} aria-label=\{t\("dd\.shareAria"\)\}>/);
    expect(DD).not.toMatch(/"dd\.sendMate"|"dd\.shareOnly"|dd-share-note/);
    expect(DD).not.toMatch(/wa\.me/);
    expect(DD).not.toMatch(/isNativeShell/);
  });
});

// 2 Dec 2026: the page's fetches moved into lib/leagueWeeks.js, so a refresh
// can no longer undo a newer answer (league-weeks.test.js drives that with
// real answers in any order). This used to pin getLeagueTable and setData in
// the handler's text; it now pins that the page still refreshes on return.
describe('the open table keeps up (10 Nov 2026)', () => {
  it('reads the table again when the app comes back to the foreground, without a loading flash', () => {
    const src = read('../../src/screens/LeagueScreen.jsx');
    const m = src.match(/const onVis = \(\) => \{[^\n]*\};\n/);
    expect(m, 'a visibility handler in LeagueScreen').toBeTruthy();
    expect(m[0]).toContain('document.visibilityState === "visible"');
    expect(m[0]).toContain('w.load()');
    expect(m[0]).not.toContain('setView(undefined)');
    expect(src).toContain('document.removeEventListener("visibilitychange", onVis)');
    expect(src).toContain('w.stop();');
    // The page never asks for a table behind the helper's back.
    expect(src).not.toContain('getLeagueTable');
  });
});

// 2 Dec 2026: last week's final opens once, with a quiet way on to this week.
describe('a finished week on the page', () => {
  const SRC = read('../../src/screens/LeagueScreen.jsx');
  // 10 Dec 2026: the pills under the table went to the ⋯ menu (leagues-multi rules 9 and 12).
  it('not won: "See this week" is the pitch card\'s solid button, its printed words its name; sharing is in the menu', () => {
    const html = renderToStaticMarkup(h(LeagueTableView, { data: table(true), nextUp: [], onThisWeek: () => {} }));
    expect(gos(html)).toBe(1);
    expect(html).toContain('<button type="button" class="lg-go"><span class="lg-bl">See this week</span></button>');
    expect(html).not.toContain('class="lg-pl2"');
    // "Last week" on last week's own page would be the week before it.
    expect(html).not.toContain('Last week: ');
    // Opened in the week after it: no "New week starts Monday".
    const past = table(true); past.meta = { ...past.meta, today: MON + 7 };
    expect(renderToStaticMarkup(h(LeagueTableView, { data: past, nextUp: [], onThisWeek: () => {} }))).not.toContain('New week starts Monday');
  });
  it('won: sharing is the solid button and "See this week" is in the menu', () => {
    const won = table(true);
    won.rows = won.rows.map((r) => ({ ...r, is_me: r.name === 'Alex' }));
    const html = renderToStaticMarkup(h(LeagueTableView, { data: won, nextUp: [], onThisWeek: () => {} }));
    expect(html).toContain('<p class="lg-hd is-won"><span class="lg-hd-l">You won the week</span></p>');
    expect(html).toContain('<span class="lg-f">11 points ahead of Sam and Kim</span>');
    expect(html).toMatch(/<button type="button" class="lg-go"><span class="lg-bl"><svg[^>]*lucide-share[^>]*>.*?<\/svg>Share final table<\/span><\/button>/);
    expect(html).not.toContain('class="lg-pl2"');
    expect(SRC).toContain('seeWeek: card.action === "share" && !!onThisWeek');
  });
  it('an early Sunday final has no such button and no line about last week; a live week keeps it', () => {
    const fin = renderToStaticMarkup(h(LeagueTableView, { data: table(true), nextUp: [] }));
    expect(fin).not.toMatch(/See this week|lg-ghost/);
    expect(fin).not.toContain('Last week: ');
    const live = renderToStaticMarkup(h(LeagueTableView, { data: table(false), nextUp: [] }));
    expect(live).not.toMatch(/See this week|lg-ghost/);
    expect(live).toContain('Last week: Alex won on 214');
    expect(SRC).toContain('onThisWeek={view.past ? () => weeks.current?.thisWeek() : undefined}');
  });
  it('the button in Spanish, marked as not yet read', async () => {
    const es = (await import('../../src/i18n/es.js')).default;
    expect(es['lg.thisWeek']).toBe('Ver esta semana');
    expect(read('../../src/i18n/es.js')).toMatch(/Not yet read by a native reviewer\.\n  'lg\.thisWeek': /);
  });
  it('the week on screen is said: its line can take the focus, and does when the week changes, not on opening', () => {
    const html = renderToStaticMarkup(h(LeagueTableView, { data: table(true), nextUp: [], onThisWeek: () => {} }));
    expect(html).toContain('<p class="lg-hl lg-week" tabindex="-1"><span class="lg-hl-l">Final table · week of 12 Oct</span><span class="lg-hl-s">Final · week of 12 Oct</span></p>');
    expect(read('../../src/screens/league.css')).toContain('.lg-week:focus{outline:none;}');
    expect(SRC).toMatch(/const drawnWeek = useRef\(meta\?\.week_start\);/);
    expect(SRC).toMatch(/if \(drawnWeek\.current === meta\?\.week_start\) return;\s*drawnWeek\.current = meta\?\.week_start;\s*weekLine\.current\?\.focus\(\);/);
  });
  it('sharing uses the table on screen: its own week, names and points', async () => {
    const { finalShareText } = await import('../../src/lib/leagues.js');
    const past = table(true);
    past.meta.week_start = MON - 7;
    expect(finalShareText(past.meta, past.rows)).toMatch(/^The Lads, week of 5 Oct: Alex wins on 41\./);
    expect(SRC).toContain('data={view.table}');
    // 9 Dec 2026 (build 1.9.3): a trimmed table names no wooden spoon (league-big-tables.test.js).
    expect(SRC).toContain('const text = finalShareText(meta, rows, !!data?.trimmed);');
    expect(SRC).toContain('weekOfLabelEnglish(meta.week_start)');
  });
  it('league-table-view is still counted once, for the first table drawn', () => {
    expect(SRC.match(/"league-table-view"/g)).toHaveLength(1);
    // 9 Dec 2026 (build 1.9.3): the bucket counts the whole league (members), not the rows a trimmed table sends.
    expect(SRC).toContain('if (v && !viewed.current) { viewed.current = true; track?.("league-table-view", { final: !!v.table.meta.is_final, members_bucket: membersBucket(tableSize(v.table)) }); }');
  });
});
