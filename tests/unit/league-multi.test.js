// SEVERAL LEAGUES (10 Dec 2026). Alex: "people should be able to join multiple leagues too", "should we
// simplify some things?", and on the round 2 drawings (docs/impeccable-groundwork/leagues-multi, commit
// 08bc8e5df): "yeah we will build these fixes". What the drawings' 28 rules say, held here: the row with two
// or more leagues, Your leagues and the switcher, the alone table, the invite sheet, ten leagues greyed,
// leaving one of two, the ⋯ menu, and the Multiplayer row on Home's layout. Drawn from fixtures.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (p) => readFileSync(fileURLToPath(new URL(`../../${p}`, import.meta.url)), 'utf8');
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };
const h = React.createElement;
const text = (s) => s.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').trim();

const NOW = new Date(2026, 11, 10, 12, 0); // Thu 10 Dec 2026
const TODAY = 20797; // its day index
const WEEK = 20794;  // Mon 7 Dec
const days = (s) => s.split('').map((c) => (c === '1' ? 5 : null));
const L = (id, name, extra = {}) => ({ id, code: 'K7QM2XPR', name, tz: 'Europe/Oslo', week_start: WEEK, today: TODAY, is_final: false, members: 5, my_rank: 2, my_tied: false, my_points: 34, my_days: days('1101000'), leader_name: 'Jo', leader_points: 41, gap: 7, last_final_unseen: false, ...extra });
const FIVE = L('L5', 'Five-a-Side');
const WORK = L('LW', 'Work lads', { members: 8, my_rank: 1, leader_name: null, leader_points: 34, gap: 0, my_days: days('0101000') });
const SOLO = L('LS', 'Fantasy rejects', { members: 1, my_rank: 1, my_points: 0, leader_name: null, leader_points: 0, gap: 0, my_days: days('0000000') });
const FAMILY = L('LF', 'Family', { members: 4, my_rank: 3, last_final_unseen: true });

let lib;
beforeEach(async () => {
  vi.resetModules();
  vi.stubGlobal('localStorage', mem());
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  lib = await import('../../src/lib/leagues.js');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('the line of the row with two or more leagues (rule 4)', () => {
  it('an unseen final table first, then your best place, then "Only you so far"', () => {
    expect(lib.leaguesRowLine([FIVE, WORK, FAMILY])).toBe('Final table is in: Family');
    lib.markFinalSeen('LF', WEEK - 7);
    expect(lib.leaguesRowLine([FIVE, WORK, FAMILY])).toBe('1st in Work lads');
    expect(lib.leaguesRowLine([{ ...FIVE, my_rank: 3 }, { ...WORK, my_rank: 2, my_tied: true }])).toBe('=2nd in Work lads');
    // A tie on place goes to the league with the latest activity: the server's own order.
    expect(lib.leaguesRowLine([{ ...FIVE, my_rank: 1 }, WORK])).toBe('1st in Five-a-Side');
    expect(lib.leaguesRowLine([SOLO, { ...SOLO, id: 'L2', name: 'Other' }])).toBe('Only you so far');
    // Mates, but nobody has scored yet: no place to show, the one league's own line.
    const none = { ...FIVE, my_points: 0, leader_points: 0 };
    expect(lib.leaguesRowLine([none, SOLO])).toBe('Points from today, Monday to Sunday');
  });
  it('a league of one never gives the place: "1st" alone means nothing', () => {
    expect(lib.leaguesRowLine([SOLO, FIVE])).toBe('2nd in Five-a-Side');
  });
});

describe('the dots (rule 5)', () => {
  it("the Home row lights a day if it counts in any league, read on the phone's own week", () => {
    const a = { ...FIVE, my_days: days('1001000') };
    const b = { ...WORK, my_days: days('0100000') };
    // A league whose week is a week behind (its final) lights nothing in this one.
    const c = { ...FAMILY, week_start: WEEK - 7, my_days: days('1111111') };
    expect(lib.unionDots([a, b, c])).toEqual({ on: [true, true, false, true, false, false, false], today: 3 });
  });
  it('by the calendar, never by position: a league a day ahead in its own zone', () => {
    // Its week starts on the phone's Tuesday: its index 0 is the phone's index 1.
    const ahead = { ...FIVE, week_start: WEEK + 1, my_days: days('1000000') };
    expect(lib.unionDots([ahead]).on).toEqual([false, true, false, false, false, false, false]);
  });
  it("each row of Your leagues shows its own league's dots, from the day you joined", () => {
    expect(lib.leagueDots({ ...FIVE, my_days: days('0001000') })).toEqual({ on: [false, false, false, true, false, false, false], today: 3 });
    expect(lib.leagueDots({ ...FIVE, is_final: true }).today).toBe(-1);
  });
});

describe('the order, where leaving lands, and the word', () => {
  it('leagues of one last; the rest in the server\'s order (latest activity first)', () => {
    expect(lib.leaguesInOrder([SOLO, FIVE, WORK]).map((l) => l.id)).toEqual(['L5', 'LW', 'LS']);
    expect(lib.leaguesInOrder(null)).toEqual([]);
  });
  it('leaving lands on Your leagues while any is left, else Home (rules 26 and 28)', () => {
    expect(lib.landAfterLeave(1)).toBe('leagues');
    expect(lib.landAfterLeave(0)).toBe('home');
    const APP = read('src/App.jsx');
    expect(APP).toContain('onLeft={(left) => { if (left > 0) setScreen("leagues"); else leaveLeagueList(); }}');
  });
  it('back goes where it came from: Your leagues, or the tab it was opened from; Android\'s back button the same (10 Dec 2026)', () => {
    const APP = read('src/App.jsx');
    // The last tab shown with the tabs on screen is noted, and given back on the way out.
    expect(APP).toContain('useEffect(() => { if (screen === "home") leagueTab.current = tab; }, [screen, tab]);');
    expect(APP).toContain('const leaveLeagueList = () => { const tb = leagueTab.current; goHome(); if (tb && tb !== "home") setTab(tb); };');
    expect(APP).toContain('const leaveLeagueTable = () => { if (leagueFromList.current) { setScreen("leagues"); return; } leaveLeagueList(); };');
    // The on-screen arrows and Android's back button use the same two.
    expect(APP).toContain('onBack={leaveLeagueTable}');
    expect(APP).toContain('onBack={leaveLeagueList}');
    expect(APP).toContain('if (screen === "league") { leaveLeagueTable(); return; }');
    expect(APP).toContain('if (screen === "leagues") { leaveLeagueList(); return; }');
    // Before the catch-all that sends every other screen Home.
    expect(APP.indexOf('if (screen === "leagues") { leaveLeagueList(); return; }')).toBeLessThan(APP.indexOf('if (screen !== "home") { goHome(); return; }'));
  });
  it("a league's word only when the server sends one in its own shape", () => {
    expect(lib.leagueWordOf({ word: 'SUNDAYLADS' })).toBe('SUNDAYLADS');
    expect(lib.leagueWordOf({})).toBeNull();
    expect(lib.leagueWordOf({ word: 'no spaces' })).toBeNull();
  });
  it('the cap is the server\'s: ten', () => {
    expect(lib.LEAGUE_CAP).toBe(10);
    expect(read('src/i18n/en.js')).toContain("'lg.err.too_many': 'You\\'re in ten leagues already. Leave one to join this.'");
  });
});

describe('the Home and Multiplayer row (rules 1 to 6)', () => {
  const card = async (list) => {
    localStorage.setItem('biq_league_member', '1');
    localStorage.setItem('biq_league_home', JSON.stringify(list));
    const { default: LeagueHomeCard } = await import('../../src/components/LeagueHomeCard.jsx');
    return renderToStaticMarkup(h(LeagueHomeCard, { onOpen: () => {}, onOpenAll: () => {} }));
  };
  it('two or more: "Your leagues" with the count in the grey number style, one line, the dots, an arrow; no pill', async () => {
    const html = await card([WORK, FIVE]);
    expect(html).toMatch(/^<button type="button" class="lg-home is-many">/);
    expect(html).toContain('<span class="lg-home-name"><span class="t7s-name">Your leagues</span><span class="lg-home-more lg-home-n">2</span></span>');
    expect(text(html)).toContain('1st in Work lads');
    expect(html).not.toMatch(/lg-solo-invite|more league|aria-label/);
    expect((html.match(/<i class="is-on/g) || []).length).toBe(3);
    expect(html).toContain('lucide-chevron-right');
  });
  it('one league: the row as it was, the table one tap away', async () => {
    const html = await card([FIVE]);
    expect(html).toMatch(/^<button type="button" class="lg-home">/);
    expect(html).toContain('<span class="lg-home-name"><span class="t7s-name">Five-a-Side</span></span>');
    expect(html).not.toContain('Your leagues');
    // Alone: the solo row with its pill beside the row button, never inside it.
    const solo = await card([SOLO]);
    expect(solo).toMatch(/^<div class="lg-solo" role="group" aria-label="Fantasy rejects"><button type="button" class="lg-solo-open">.*?<\/button><button type="button" class="lg-solo-invite">Invite a mate<\/button><\/div>$/);
  });
  it('Home and the Multiplayer tab both open Your leagues from it', () => {
    expect(read('src/screens/HomeScreen.jsx')).toContain('<LeagueHomeCard onOpen={onOpenLeague} onOpenAll={onOpenLeagues} onStart={onStartLeague} wait={leagueWait} />');
    expect(read('src/screens/OnlineHubTab.jsx')).toContain('<LeagueHomeCard onOpen={onOpenLeague} onOpenAll={onOpenLeagues} onStart={onStartLeague} wait={leagueWait} from="multiplayer" />');
    const APP = read('src/App.jsx');
    expect(APP.match(/onOpenLeagues=\{LEAGUES_ON \? openLeagueList : undefined\}/g)).toHaveLength(2);
    expect(APP).toContain("const LeagueListScreen = lazyNamed(() => import('./screens/LeagueScreen.jsx'), 'LeagueListScreen');");
  });
  it('on Multiplayer the row takes Home\'s layout: the dots under the line, the name never cut, as tall as Pass and play', () => {
    const CSS = read('src/screens/onlineHub.css');
    expect(CSS).toContain('.online-hub .oh-list > .lg-home{display:grid;grid-template-columns:46px minmax(0,1fr) auto;grid-template-areas:"ic name chev" "ic line chev" "ic dots chev";');
    expect(CSS).toContain('.online-hub .oh-list > .lg-home .lg-dots{grid-area:dots;margin-top:4px;}');
    // Under 360 the gap between the columns narrows; the rows keep 1, so the row stays 68 like Pass and play
    // (measured in WebKit, 10 Dec 2026: 68 and 68 at 393 and at 320; it was 83.6 at 320 before this line).
    expect(CSS).toContain('@media (max-width: 359px){.online-hub .oh-list > .lg-home.lg-home{column-gap:10px;row-gap:1px;}}');    expect(CSS).toContain('.online-hub .oh-list > .lg-home .lg-home-name .t7s-name{flex:0 1 auto;white-space:normal;overflow:visible;overflow-wrap:anywhere;text-overflow:clip;}');
  });
});

describe('the league page with two or more leagues (rules 7 to 9)', () => {
  const MON = 20738;
  const rows = [
    { rank: 1, tied: false, name: 'Jo', is_me: false, points: 41, per_day: [8, 9, null, 7, 9, null, null], labels: [] },
    { rank: 2, tied: false, name: 'Alex', is_me: true, points: 34, per_day: [10, null, 6, 7, 7, null, null], labels: [] },
  ];
  const data = { meta: { id: 'L5', name: 'Five-a-Side', code: 'K7QM2XPR', tz: 'Europe/Oslo', week_start: MON, today: MON + 4, is_final: false, my_joined_day: MON - 9, my_name: 'Alex' }, rows, last_week: null };
  const view = async (props) => { const { LeagueTableView } = await import('../../src/screens/LeagueScreen.jsx'); return renderToStaticMarkup(h(LeagueTableView, { data, nextUp: [], onStart: () => {}, onJoinCode: () => {}, ...props })); };
  it('the header: back, the name, then the invite tile and ⋯; no invite anywhere else with mates', async () => {
    const html = await view({});
    expect(html).toContain('<div class="gh-name"><h1 class="lg-h1">Five‑a‑Side</h1></div>');
    expect(html).toMatch(/<button type="button" class="gh-tile" aria-haspopup="dialog" aria-label="Invite mates"><svg[^>]*lucide-user-plus/);
    expect(html).toMatch(/<span class="lg-mw"><button type="button" class="gh-tile" aria-expanded="false" aria-controls="lg-menu" aria-label="League options"><svg[^>]*lucide-ellipsis/);
    expect(html).not.toMatch(/Invite a mate|class="lg-inv"|lg-pl2|lg-lv|Leave league/);
  });
  it('two or more: the name opens the switcher, its name starting with the name it shows', async () => {
    const html = await view({ leagues: [FIVE, WORK] });
    expect(html).toMatch(/<h1 class="lg-h1"><button type="button" class="lg-sw" aria-haspopup="dialog" aria-label="Five-a-Side, switch league"><span class="fit-name lg-sw-n"[^>]*>Five‑a‑Side<\/span><svg[^>]*lucide-chevron-down/);
    // One league: no chevron, no switcher.
    expect(await view({ leagues: [FIVE] })).not.toContain('lg-sw');
  });
  it('the ⋯ menu: one league has Start and Join; two or more leave them to the switcher; a final shares first', async () => {
    const { leagueMenuKeys } = await import('../../src/screens/LeagueScreen.jsx');
    expect(leagueMenuKeys({})).toEqual(['how', 'start', 'join', 'leave']);
    expect(leagueMenuKeys({ many: true })).toEqual(['how', 'leave']);
    expect(leagueMenuKeys({ final: true, scored: true })).toEqual(['share', 'how', 'start', 'join', 'leave']);
    expect(leagueMenuKeys({ final: true, scored: true, many: true })).toEqual(['share', 'how', 'leave']);
    // A final nobody scored on has nothing worth sharing; a final you won has "See this week" in the menu.
    expect(leagueMenuKeys({ final: true, scored: false })[0]).toBe('how');
    expect(leagueMenuKeys({ final: true, scored: true, seeWeek: true }).slice(0, 2)).toEqual(['share', 'week']);
    const SRC = read('src/screens/LeagueScreen.jsx');
    expect(SRC).toContain('const menu = leagueMenuKeys({ final: !!meta.is_final, scored: rows.some((r) => r.points > 0), many, start: !!onStart, join: !!onJoinCode, seeWeek: card.action === "share" && !!onThisWeek })');
    expect(SRC).toContain('leave: { icon: LogOut, label: t("lg.leave"), go: () => setConfirmLeave(true), danger: true, dialog: true },');
  });
});

describe('Your leagues and the switcher (rules 8, 18 to 22)', () => {
  const S = async () => import('../../src/screens/LeagueScreen.jsx');
  it('a screen of league rows, leagues of one last with no dots, an unseen final in yellow; then Start and Join', async () => {
    const { LeagueListView } = await S();
    const html = renderToStaticMarkup(h(LeagueListView, { leagues: [SOLO, WORK, FAMILY], onOpen: () => {}, onStart: () => {}, onJoinCode: () => {} }));
    expect(html).toContain('<p class="lg-hl">3 leagues</p>');
    expect(text(html)).toMatch(/Work lads 1st · 34 points .*Family Final table is in .*Fantasy rejects Only you so far .*Start a league Weekly · Monday to Sunday .*Join a league With a code or word/);
    expect(html).toContain('<span class="lg-lr-l is-fin">Final table is in</span>');
    // The league of one has no dots; the others' own.
    const soloRow = html.slice(html.indexOf('Fantasy rejects'));
    expect(soloRow.slice(0, soloRow.indexOf('</button>'))).not.toContain('lg-dots');
    // Nothing loud: no solid button.
    expect(html).not.toMatch(/lg-solid|lg-go/);
    expect(renderToStaticMarkup(h(LeagueListView, { leagues: [FIVE] }))).toContain('<p class="lg-hl">1 league</p>');
  });
  it('at ten, Start and Join stay, greyed, without chevrons, each saying why', async () => {
    const { LeagueListView } = await S();
    const ten = Array.from({ length: 10 }, (_, i) => L(`L${i}`, `League ${i}`));
    const html = renderToStaticMarkup(h(LeagueListView, { leagues: ten, onStart: () => {}, onJoinCode: () => {} }));
    const acts = html.slice(html.lastIndexOf('<div class="lg-lcard">'));
    expect(acts).toContain('<button type="button" class="lg-lr lg-act is-off" disabled="">');
    expect((acts.match(/disabled=""/g) || []).length).toBe(2);
    expect(text(acts)).toBe('Start a league 10 leagues is the most allowed Join a league Leave one to join another');
    expect(acts).not.toContain('lucide-chevron-right');
    const nine = renderToStaticMarkup(h(LeagueListView, { leagues: ten.slice(0, 9), onStart: () => {}, onJoinCode: () => {} }));
    expect(nine).not.toContain('is-off');
  });
  it('the switcher: "Your leagues", the league on screen in green with a tick, Start and Join at the foot', async () => {
    const { SwitcherSheet } = await S();
    const html = renderToStaticMarkup(h(SwitcherSheet, { leagues: [WORK, FIVE, SOLO], current: 'L5', onClose: () => {}, onOpen: () => {}, onStart: () => {}, onJoinCode: () => {} }));
    expect(html).toContain('<h2 class="lg-sheet-title lg-st-l">Your leagues</h2>');
    expect(html).toMatch(/<button type="button" class="lg-lr is-cur" aria-current="true">.*?Five-a-Side.*?lucide-check.*?<\/button>/);
    expect((html.match(/aria-current/g) || []).length).toBe(1);
    expect(html.indexOf('Start a league')).toBeGreaterThan(html.indexOf('Fantasy rejects'));
  });
  it('no buttons inside a row button', async () => {
    const { LeagueListView } = await S();
    const html = renderToStaticMarkup(h(LeagueListView, { leagues: [WORK, FIVE] }));
    for (const b of html.split('<button').slice(1)) expect(b.slice(0, b.indexOf('</button>'))).not.toContain('<button');
  });
});

describe('alone (rules 10 and 11)', () => {
  const MON = 20738;
  const me = { rank: 1, tied: false, name: 'Alex', is_me: true, points: 0, per_day: [null, null, null, null, null, null, null], labels: [] };
  const data = { meta: { id: 'LW', name: 'Work lads', code: 'WQRKLADS', tz: 'Europe/Oslo', week_start: MON, today: MON + 4, is_final: false, my_joined_day: MON, my_name: 'Alex' }, rows: [me], last_week: null };
  it('you on row 1 with rank 1 at no points, then a quiet "Invite a mate" row outside the table\'s rows; the solid button is Play', async () => {
    const { LeagueTableView } = await import('../../src/screens/LeagueScreen.jsx');
    const html = renderToStaticMarkup(h(LeagueTableView, { data, nextUp: [{ key: 'footle' }] }));
    expect(html).toContain('<div class="lg-r is-me" role="row"><span class="lg-pl" role="cell">1</span><span class="lg-nm" role="cell">Alex <span class="lg-yo">You</span></span>');
    const tb = html.slice(html.indexOf('role="table"'), html.indexOf('<button type="button" class="lg-inv"'));
    expect(tb).not.toContain('<button');
    expect(html).toMatch(/<\/div><\/div><button type="button" class="lg-inv" aria-haspopup="dialog"><svg[^>]*lucide-user-plus[^>]*>.*?<\/svg>Invite a mate<\/button>/);
    expect(html).toContain('<button type="button" class="lg-go" aria-label="Play Footle, up to 10 points"><span class="lg-bl">Play Footle</span></button>');
    expect((html.match(/class="lg-go"/g) || []).length).toBe(1);
    // How points work is behind ⋯ now, not laid out on the page.
    expect(html).not.toMatch(/lg-rc|class="lg-st"/);
    // Nothing left to play: no solid button at all.
    expect(renderToStaticMarkup(h(LeagueTableView, { data, nextUp: [] }))).not.toContain('class="lg-go"');
  });
});

describe('the invite sheet (rules 14 to 17)', () => {
  const meta = { name: 'Five-a-Side', code: 'K7QM2XPR' };
  it('a league without a word: its code big, Copy code grey, Share link the one solid button', async () => {
    const { InviteSheet } = await import('../../src/screens/LeagueScreen.jsx');
    const html = renderToStaticMarkup(h(InviteSheet, { meta, onShare: async () => null, onClose: () => {} }));
    expect(html).toContain('aria-label="Invite to Five-a-Side"');
    expect(html).toContain('<h2 class="lg-sheet-title">Invite to Five-a-Side</h2>');
    expect(html).toContain('<p class="lg-iv-k">Your league’s code</p>');
    expect(html).toMatch(/<p class="lg-iv-big"><span class="fit-name ?"[^>]*>K7QM2XPR<\/span><\/p>/);
    expect(html).not.toContain('lg-iv-code');
    expect(html).toContain('<p class="lg-sub lg-c">Mates type it in Got a code? on Multiplayer.</p>');
    expect(html).toMatch(/<button type="button" class="lg-grey"><svg[^>]*lucide-copy[^>]*>.*?<\/svg>Copy code<\/button><button type="button" class="lg-solid"><svg[^>]*lucide-link[^>]*>.*?<\/svg>Share link<\/button>/);
    expect((html.match(/class="lg-solid"/g) || []).length).toBe(1);
  });
  it('a league with a word: the word big, "Code K7QM2XPR" under it, Copy word', async () => {
    const { InviteSheet } = await import('../../src/screens/LeagueScreen.jsx');
    const html = renderToStaticMarkup(h(InviteSheet, { meta: { ...meta, word: 'SUNDAYLADS' }, onShare: async () => null, onClose: () => {} }));
    expect(html).toContain('<p class="lg-iv-k">Your league’s word</p>');
    expect(html).toMatch(/<p class="lg-iv-big is-word"><span class="fit-name ?"[^>]*>SUNDAYLADS<\/span><\/p><p class="lg-iv-code">Code <b>K7QM2XPR<\/b><\/p>/);
    expect(text(html)).toContain('Copy word');
  });
  it('copy puts the word or code on the clipboard; Share link sends the invite with the link', () => {
    const SRC = read('src/screens/LeagueScreen.jsx');
    expect(SRC).toContain('await navigator.clipboard.writeText(word || meta.code);');
    expect(SRC).toContain('const via = await shareOrCopy({ text: inviteShareText(meta.name, url) });');
    // The header tile and the alone row both open it, for every member.
    expect(SRC).toContain('onInvite={() => setInviting(true)}');
    expect(SRC).toContain('{inviting && <InviteSheet meta={meta} onShare={invite} track={track} onClose={() => setInviting(false)} />}');
  });
});

describe('leaving (rules 25 to 28)', () => {
  it('a bottom sheet: "Leave Work lads?", HQ\'s line (the drawing\'s was not so), Stay, then Leave in red outline', async () => {
    const { LeaveSheet } = await import('../../src/screens/LeagueScreen.jsx');
    const html = renderToStaticMarkup(h(LeaveSheet, { name: 'Work lads', onStay: () => {}, onLeave: () => {} }));
    expect(html).toContain('<h2 class="lg-sheet-title">Leave Work lads?</h2>');
    expect(html).toContain('<p class="lg-sub lg-c">You’ll come off this week’s table. Rejoin any time with the code.</p>');
    expect(html).toContain('<div class="lg-two"><button type="button" class="lg-grey">Stay</button><button type="button" class="lg-grey is-danger">Leave</button></div>');
    expect(text(html)).not.toMatch(/points stay/i);
  });
  it('then "You left Work lads", and Your leagues with the other still there, or Home after the last', () => {
    const SRC = read('src/screens/LeagueScreen.jsx');
    expect(SRC).toContain('toast(t("lg.youLeft", { name: meta.name }));');
    expect(SRC).toContain('const left = (cachedLeagues() || (leagues || []).filter((l) => l.id !== leagueId)).length;');
    expect(SRC).toContain('if (onLeft) onLeft(left); else onBack?.();');
  });
  it('joining by link says "You\'re in Five-a-Side" over the table it opens', () => {
    expect(read('src/screens/LeagueScreen.jsx')).toContain('toast(t("lg.youreIn", { name: r.name || invite.name || t("lg.theLeague") }));');
  });
});

describe('the words', () => {
  it('Spanish for every new key, marked not yet read by a native reviewer', async () => {
    const en = (await import('../../src/i18n/en.js')).default;
    const es = (await import('../../src/i18n/es.js')).default;
    const keys = ['lg.yourLeagues', 'lg.nLeagues_one', 'lg.nLeagues_other', 'lg.placeIn', 'lg.finalInName', 'lg.joinMenu', 'lg.joinRow', 'lg.joinRowSub', 'lg.capStart', 'lg.capJoin', 'lg.inviteTo', 'lg.wordK', 'lg.codeK', 'lg.codeLine', 'lg.typeIt', 'lg.copyWord', 'lg.copyCode', 'lg.shareLink', 'lg.youreIn', 'lg.youLeft', 'lg.phoneLine', 'lg.saveThem', 'lg.options', 'lg.switchAria', 'lg.leaveTitle', 'lg.leaveLine'];
    for (const k of keys) { expect(typeof en[k], k).toBe('string'); expect(typeof es[k], k).toBe('string'); }
    expect(read('src/i18n/es.js')).toMatch(/Varias ligas \(10 Dec 2026\)[^\n]*\n  \/\/ Not yet read by a native reviewer \(10 Dec 2026\)\.\n  'lg\.yourLeagues'/);
    // "+1 more league" went with the row it sat in (rule 6), and the leave line that was not so.
    for (const k of ['lg.more_one', 'lg.more_other', 'lg.leaveBody', 'lg.leaveQ']) { expect(en[k], k).toBeUndefined(); expect(es[k], k).toBeUndefined(); }
  });
});
