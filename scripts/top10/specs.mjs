// Top 10: the lists, in the order they were written, and the schedule.
//
// Read by scripts/gen-top10.mjs, which writes src/data/top10Lists.json.
//
// A list is either DERIVED from a table in scripts/seo/lists.mjs (already
// fact-checked row by row, so nothing is retyped and nothing can be mistyped),
// or EXPLICIT: ten slots written out here with the source they were checked
// against. Either way a list ships only after an independent check against the
// web on the day it is added: a derived list is only as current as its table.
//
//   id         stable slug; results and shares are keyed on the day number, but
//              the id is what the schedule freezes
//   kind       'player' | 'club' | 'nation': which names the guess box offers
//   title      the question, as the player reads it
//   clueLabel  what the small value beside each rank means
//   derive     { list, cols, mode }   mode 'last-different' walks the table from
//              its newest row and keeps each name the first time it appears;
//              mode 'all-winners' is every distinct name, newest win first, and
//              must come to exactly ten
//   slots      explicit lists: [{ name, clue }] in rank order, exactly ten.
//              A slot may carry `pin` (a pool id) or `born` (a birth year) to
//              say WHICH man of that name. ⚠️ Read the birth years in
//              `--print` for every new list: a name that is in the pool once
//              can still be the wrong man (see `player` in gen-top10.mjs).
//   near       explicit lists: [{ name, note }] the names just outside
//   club       a club list: the club's web slug ('manchester-united', the same
//              as /quiz/<slug>/ and ?club=<slug>). The app's Top 10 browser groups
//              lists by it, so a fan finds their club's lists (Alex, 15 Oct 2026).
//   asOf       explicit lists: the ISO date the ten were checked
//   source     explicit lists: where they were checked
// The league-champions lists carry an `until` in mid-March rather than at the
// last matchday, because a title can be won weeks early.
//
//   checked    ISO date an independent check against the web last passed.
//              gen-top10 refuses to ship or schedule a list without one.
//   until      ISO date of the next final or ceremony that could change the
//              list. It may be scheduled for any day before that, never on or
//              after it. Required once a list is checked.
//   also       { 'Name in the ten': ['Other name', ...] } names that are a fair
//              answer to this list only (Russia for the Soviet Union)
//   cluePrefix text put before every clue ("Euro " makes "Euro 2020")
//   nearMax    how many "just outside" names to keep (default 3)
//   note       one line shown under the question: what counts, and how level
//              entries are ordered. A ranked list needs it whenever a fan
//              could fairly ask "since when?" or "why is he above him?"
//              ⚠️ A list with a note needs a SHORT title (one line on a phone).
//              The screen is "Top 10", so the title is only the thing ranked:
//              "Most English league titles", not "The 10 clubs with the most
//              English league titles". Two lines of title plus a note pushed
//              the fifth row of the board under the keyboard (measured 9 Oct:
//              the board ended 496pt down against a limit near 470). The
//              builder enforces the lengths.
//
// RANKED LISTS (from 9 Oct 2026). Alex's rule: a Top 10 is ten different
// things ranked by a number, and the number is shown beside the rank. A ranked
// list is written out here (explicit) with the number as each slot's clue, and
// ships only if the cut is clean: the tenth and the eleventh must differ, or
// "the ten" is a matter of opinion. Each was researched from live sources and
// then re-derived by a second, independent checker told to break it; both
// reports are kept outside the repo (~/ball-iq-audit/2026-10-09/top10-ranked/).

export const TOP10_SPECS = [
  { id: 'ballon-dor-last-ten', checked: '2026-10-09', until: '2026-10-26', kind: 'player', clueLabel: 'Last won',
    title: "The last 10 different men's Ballon d'Or winners",
    derive: { list: 'ballon-dor-winners', cols: ['Winner'], mode: 'last-different' } },
  { id: 'champions-league-last-ten', checked: '2026-10-09', until: '2027-06-05', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different clubs to win the Champions League',
    derive: { list: 'champions-league-winners', cols: ['Winner'], mode: 'last-different' } },
  { id: 'pl-golden-boot-last-ten', checked: '2026-10-09', until: '2027-05-30', kind: 'player', clueLabel: 'Last won',
    title: 'The last 10 different Premier League Golden Boot winners',
    derive: { list: 'premier-league-top-scorers', cols: ['Player'], mode: 'last-different' } },
  { id: 'fa-cup-last-ten', checked: '2026-10-09', until: '2027-05-22', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different clubs to win the FA Cup',
    derive: { list: 'fa-cup-winners', cols: ['Winner'], mode: 'last-different' } },
  { id: 'euro-winning-nations', checked: '2026-10-09', until: '2028-07-09', kind: 'nation', clueLabel: 'Last won',
    title: "Every nation to win the men's Euros", cluePrefix: 'Euro ',
    // UEFA credits both successors with the old states' records, so both are
    // fair answers here, and here only.
    also: { 'Soviet Union': ['Russia'], 'Czechoslovakia': ['Czech Republic', 'Slovakia'] },
    derive: { list: 'euro-winners', cols: ['Winner'], mode: 'all-winners' } },
  { id: 'world-cup-finalists-last-ten', checked: '2026-10-09', until: '2030-07-21', kind: 'nation', clueLabel: 'Last final',
    title: 'The last 10 different nations to play in a World Cup final',
    also: { 'Czechoslovakia': ['Czech Republic', 'Slovakia'] },
    // 13th would be Uruguay in 1950, which had a deciding match and no final.
    // Whether that counts is an argument, so the list stops at 12th.
    nearMax: 2,
    derive: { list: 'world-cup-winners', cols: ['Winner', 'Runner-up'], mode: 'last-different' } },
  { id: 'europa-league-last-ten', checked: '2026-10-09', until: '2027-05-26', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different clubs to win the Europa League',
    derive: { list: 'europa-league-winners', cols: ['Winner'], mode: 'last-different' } },
  { id: 'champions-league-beaten-finalists', checked: '2026-10-09', until: '2027-06-05', kind: 'club', clueLabel: 'Last lost',
    title: 'The last 10 different clubs to lose a Champions League final',
    derive: { list: 'champions-league-winners', cols: ['Runner-up'], mode: 'last-different' } },
  { id: 'league-cup-last-ten', checked: '2026-10-09', until: '2027-03-21', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different clubs to win the English League Cup',
    derive: { list: 'efl-cup-winners', cols: ['Winner'], mode: 'last-different' } },
  { id: 'la-liga-top-scorer-last-ten', checked: '2026-10-09', until: '2027-05-29', kind: 'player', clueLabel: 'Last won',
    title: 'The last 10 different La Liga top scorers',
    derive: { list: 'la-liga-top-scorers', cols: ['Player'], mode: 'last-different' } },
  { id: 'serie-a-champions-last-ten', checked: '2026-10-09', until: '2027-03-15', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different Serie A champions',
    derive: { list: 'serie-a-champions', cols: ['Champions'], mode: 'last-different' } },
  { id: 'bundesliga-champions-last-ten', checked: '2026-10-09', until: '2027-03-15', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different Bundesliga champions',
    derive: { list: 'bundesliga-champions', cols: ['Champions'], mode: 'last-different' } },
  { id: 'champions-league-top-scorer-last-ten', checked: '2026-10-09', until: '2027-06-05', kind: 'player', clueLabel: 'Last won',
    title: 'The last 10 different Champions League top scorers',
    derive: { list: 'champions-league-top-scorers', cols: ['Player'], mode: 'last-different' } },
  // HELD 2026-10-09. The 2025 final was won by Senegal on the pitch and awarded
  // to Morocco by the confederation's appeal board; Senegal's appeal was heard
  // by the Court of Arbitration for Sport on 8 Oct 2026 with no award yet. The
  // list is right under one outcome and wrong under the other. Check again once
  // the award is published.
  { id: 'afcon-last-ten', kind: 'nation', clueLabel: 'Last won',
    title: 'The last 10 different nations to win the Africa Cup of Nations',
    derive: { list: 'afcon-winners', cols: ['Winner'], mode: 'last-different' } },
  { id: 'copa-del-rey-last-ten', checked: '2026-10-09', until: '2027-04-24', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different clubs to win the Copa del Rey',
    derive: { list: 'copa-del-rey-winners', cols: ['Winner'], mode: 'last-different' } },
  { id: 'ligue-1-champions-last-ten', checked: '2026-10-09', until: '2027-03-15', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different Ligue 1 champions',
    derive: { list: 'ligue-1-champions', cols: ['Champions'], mode: 'last-different' } },
  { id: 'bundesliga-top-scorer-last-ten', checked: '2026-10-09', until: '2027-05-22', kind: 'player', clueLabel: 'Last won',
    title: 'The last 10 different Bundesliga top scorers',
    derive: { list: 'bundesliga-top-scorers', cols: ['Player'], mode: 'last-different' } },
  { id: 'copa-libertadores-last-ten', checked: '2026-12-09', until: '2027-11-20', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different clubs to win the Copa Libertadores',
    derive: { list: 'copa-libertadores-winners', cols: ['Winner'], mode: 'last-different' } },
  { id: 'serie-a-top-scorer-last-ten', checked: '2026-10-09', until: '2027-05-30', kind: 'player', clueLabel: 'Last won',
    title: 'The last 10 different Serie A top scorers',
    derive: { list: 'serie-a-top-scorers', cols: ['Player'], mode: 'last-different' } },
  { id: 'dfb-pokal-last-ten', checked: '2026-10-09', until: '2027-05-29', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different clubs to win the DFB-Pokal',
    derive: { list: 'dfb-pokal-winners', cols: ['Winner'], mode: 'last-different' } },
  { id: 'coppa-italia-last-ten', checked: '2026-10-09', until: '2027-05-19', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different clubs to win the Coppa Italia',
    derive: { list: 'coppa-italia-winners', cols: ['Winner'], mode: 'last-different' } },
  // HELD 2026-10-09. Every name and year is right, but FIFA calls the
  // Intercontinental Cup (from 2024) the continuation of the annual Club World
  // Cup, so a fan can fairly argue Paris Saint-Germain belong. An answer that
  // can be argued is not a fair question.
  { id: 'club-world-cup-last-ten', kind: 'club', clueLabel: 'Last won',
    title: 'The last 10 different clubs to win the Club World Cup',
    derive: { list: 'club-world-cup-winners', cols: ['Winner'], mode: 'last-different' } },
  // HELD 2026-10-09. The league names ONE top scorer when players finish level
  // (fewer penalty goals wins), and our table follows that for 2019-20 and
  // 2024-25 but lists both Giroud and Nenê for 2011-12. Fix that row in
  // scripts/seo/lists.mjs first, then check the list again.
  { id: 'ligue-1-top-scorer-last-ten', kind: 'player', clueLabel: 'Last won',
    title: 'The last 10 different Ligue 1 top scorers',
    derive: { list: 'ligue-1-top-scorers', cols: ['Player'], mode: 'last-different' } },

  // ── RANKED ─────────────────────────────────────────────────────────────────
  // Arsenal's 2025-26 title is their 14th. Counted season by season in three
  // lists that agree on all 127 titles (RSSSF, Wikipedia, Transfermarkt).
  // ⚠️ `until` is short on purpose. On 29 Sep 2026 the Premier League said an
  // independent commission had upheld its charges against Manchester City for
  // 2009-10 to 2017-18; City appealed on 1 Oct and the sanction is not yet
  // decided. Three of City's ten titles fall in those seasons. Nothing has
  // been taken away, the same ten clubs would remain either way, but City's
  // number could change. Re-check before every scheduling of this list.
  { id: 'english-league-titles', checked: '2026-10-09', until: '2026-11-30', kind: 'club',
    title: 'Most English league titles',
    note: 'Top-flight titles, 1888 to 2026. Ties go to whichever club got there first.',
    asOf: '2026-10-09',
    source: 'RSSSF England champions (14 Jun 2026); Premier League, 19 May 2026; counted season by season',
    slots: [
      { name: 'Manchester United', clue: '20 titles' },
      { name: 'Liverpool', clue: '20 titles' },
      { name: 'Arsenal', clue: '14 titles' },
      { name: 'Manchester City', clue: '10 titles' },
      { name: 'Everton', clue: '9 titles' },
      { name: 'Aston Villa', clue: '7 titles' },
      { name: 'Sunderland', clue: '6 titles' },
      { name: 'Chelsea', clue: '6 titles' },
      { name: 'Newcastle United', clue: '4 titles' },
      { name: 'Sheffield Wednesday', clue: '4 titles' },
    ],
    nearMax: 4,
    near: [
      { name: 'Blackburn Rovers', note: '3 titles, one short' },
      { name: 'Huddersfield Town', note: '3 titles, one short' },
      { name: 'Wolverhampton Wanderers', note: '3 titles, one short' },
      { name: 'Leeds United', note: '3 titles, one short' },
    ] },
  // The league's own count, which is the authority on its own record: both of
  // its data feeds, Opta and NBC agree on all thirteen. Transfermarkt alone has
  // Phil Neville on 504; the league's nineteen season figures for him sum to
  // 505 (Manchester United 263, Everton 242). Milner retired on 1 June 2026,
  // so nobody in the ten is active. The nearest active player is Jordan
  // Henderson on 464, who cannot reach 505 before 2027-28.
  { id: 'premier-league-appearances', checked: '2026-10-09', until: '2027-08-01', kind: 'player',
    title: 'Most Premier League appearances',
    note: 'Premier League games only, 1992 to today, on the league’s own count.',
    asOf: '2026-10-09',
    source: 'premierleague.com all-time appearances (read 9 Oct 2026); Opta Analyst, 1 Jun 2026',
    slots: [
      { name: 'James Milner', clue: '658 games' },
      { name: 'Gareth Barry', clue: '653 games' },
      { name: 'Ryan Giggs', clue: '632 games' },
      { name: 'Frank Lampard', clue: '609 games' },
      { name: 'David James', clue: '572 games' },
      { name: 'Gary Speed', clue: '535 games' },
      { name: 'Emile Heskey', clue: '516 games' },
      { name: 'Mark Schwarzer', clue: '514 games' },
      { name: 'Jamie Carragher', clue: '508 games' },
      { name: 'Phil Neville', clue: '505 games' },
    ],
    near: [
      { name: 'Rio Ferdinand', note: '504 games, one short' },
      { name: 'Steven Gerrard', note: '504 games, one short' },
      { name: 'Sol Campbell', note: '503 games, two short' },
    ] },
  // ── FIXED AT A PAST BOUNDARY ───────────────────────────────────────────────
  // Each of these is worded "to the end of 2025-26" (or of the 2026 World Cup),
  // so nothing an active player does can change it: the owner's preference for
  // lists that hold. `until` is the end of next season all the same, when the
  // wording would start to read as stale and a fresh list should replace it.
  // One outside source has Defoe on 163; the league, Opta and Wikipedia say 162.
  // Nobody in the ten played in the Premier League after May 2026 (Salah left).
  { id: 'premier-league-goals', checked: '2026-10-09', until: '2027-06-01', kind: 'player',
    title: 'Most Premier League goals',
    note: 'Premier League goals only, to the end of 2025-26, on the league’s own count.',
    asOf: '2026-10-09',
    source: 'premierleague.com all-time goals (read 9 Oct 2026); Opta Analyst, 18 May 2026',
    slots: [
      { name: 'Alan Shearer', clue: '260 goals' },
      { name: 'Harry Kane', clue: '213 goals' },
      { name: 'Wayne Rooney', clue: '208 goals' },
      { name: 'Mohamed Salah', clue: '193 goals' },
      { name: 'Andy Cole', clue: '187 goals' },
      { name: 'Sergio Agüero', clue: '184 goals' },
      { name: 'Frank Lampard', clue: '177 goals' },
      { name: 'Thierry Henry', clue: '175 goals' },
      { name: 'Robbie Fowler', clue: '163 goals' },
      { name: 'Jermain Defoe', clue: '162 goals' },
    ],
    near: [
      { name: 'Michael Owen', note: '150 goals, 12 short' },
      { name: 'Les Ferdinand', note: '149 goals, 13 short' },
      { name: 'Teddy Sheringham', note: '146 goals, 16 short' },
    ] },
  // Fixed at the World Cup on purpose. Kane has won four caps since and drew
  // level with Shilton on 125 on 6 Oct 2026; a list "as of today" would expire
  // at England's next match (12 Nov). He did not play the third-place match,
  // which is why he ended the tournament on 121.
  { id: 'england-caps', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'Most England caps (men)',
    note: "England men’s caps to 9 December 2026. Ties go to whoever got there first.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.englandfootball.com/articles/2022/Aug/22/england-mens-senior-all-time-record-appearances-international-caps; https://en.wikipedia.org/wiki/List_of_England_international_footballers; https://www.arabnews.com/football/kane-makes-record-126th-appearance-for-england-3011518",
    slots: [
      { name: "Harry Kane", clue: "127 caps" },
      { name: "Peter Shilton", clue: "125 caps" },
      { name: "Wayne Rooney", clue: "120 caps" },
      { name: "David Beckham", clue: "115 caps" },
      { name: "Steven Gerrard", clue: "114 caps" },
      { name: "Bobby Moore", clue: "108 caps" },
      { name: "Ashley Cole", clue: "107 caps" },
      { name: "Bobby Charlton", clue: "106 caps" },
      { name: "Frank Lampard", clue: "106 caps" },
      { name: "Billy Wright", clue: "105 caps" },
    ],
    nearMax: 4,
    near: [
      { name: "Kyle Walker", note: "96 caps, 9 short" },
      { name: "John Stones", note: "94 caps, 11 short" },
      { name: "Jordan Pickford", note: "94 caps, 11 short" },
      { name: "Jordan Henderson", note: "91 caps, 14 short" },
    ] },
  // The boundary is needed: Rashford is back at United on 138. Giggs is level
  // with Spence only because one Charity Shield goal counts (all competitions).
  { id: 'manchester-united-top-scorers', club: 'manchester-united', checked: '2026-10-09', until: '2027-06-01', kind: 'player',
    title: 'Manchester United’s top scorers',
    note: 'All competitions, to the end of 2025-26. Ties go to whoever got there first.',
    asOf: '2026-10-09',
    source: 'MUFCinfo all players, all goals; Wikipedia records page (26 Aug 2026)',
    slots: [
      { name: 'Wayne Rooney', clue: '253 goals' },
      { name: 'Bobby Charlton', clue: '249 goals' },
      { name: 'Denis Law', clue: '237 goals' },
      { name: 'Jack Rowley', clue: '211 goals' },
      { name: 'Dennis Viollet', clue: '179 goals' },
      { name: 'George Best', clue: '179 goals' },
      { name: 'Joe Spence', clue: '168 goals' },
      { name: 'Ryan Giggs', clue: '168 goals' },
      { name: 'Mark Hughes', clue: '163 goals' },
      { name: 'Paul Scholes', clue: '155 goals' },
    ],
    nearMax: 4,
    near: [
      { name: 'Ruud van Nistelrooy', note: '150 goals, 5 short' },
      { name: 'Stan Pearson', note: '148 goals, 7 short' },
      { name: 'David Herd', note: '145 goals, 10 short' },
      { name: 'Cristiano Ronaldo', note: '145 goals, 10 short' },
    ] },
  // Salah left in the summer of 2026 on 257.
  { id: 'liverpool-top-scorers', club: 'liverpool', checked: '2026-10-09', until: '2027-06-01', kind: 'player',
    title: 'Liverpool’s top scorers',
    note: 'All competitions, to the end of 2025-26.',
    asOf: '2026-10-09',
    source: 'liverpoolfc.com and LFChistory.net, which agree on the top 25',
    slots: [
      { name: 'Ian Rush', clue: '346 goals' },
      { name: 'Roger Hunt', clue: '285 goals' },
      { name: 'Mohamed Salah', clue: '257 goals' },
      { name: 'Gordon Hodgson', clue: '241 goals' },
      { name: 'Billy Liddell', clue: '228 goals' },
      { name: 'Steven Gerrard', clue: '186 goals' },
      { name: 'Robbie Fowler', clue: '183 goals' },
      { name: 'Kenny Dalglish', clue: '172 goals' },
      { name: 'Michael Owen', clue: '158 goals' },
      { name: 'Harry Chambers', clue: '151 goals' },
    ],
    near: [
      { name: 'Sam Raybould', note: '130 goals, 21 short' },
      { name: 'Jack Parkinson', note: '128 goals, 23 short' },
      { name: 'Dick Forshaw', note: '124 goals, 27 short' },
    ] },
  // Brain and Drake are level on 139. "Got there first" puts Brain first, as
  // the club prints it; a fewer-games rule would put Drake first.
  { id: 'arsenal-top-scorers', club: 'arsenal', checked: '2026-10-09', until: '2027-06-01', kind: 'player',
    title: 'Arsenal’s top scorers',
    note: 'All competitions, to the end of 2025-26. Ties go to whoever got there first.',
    asOf: '2026-10-09',
    source: 'arsenal.com goalscorers; Wikipedia records page (4 Sep 2026)',
    slots: [
      { name: 'Thierry Henry', clue: '228 goals' },
      { name: 'Ian Wright', clue: '185 goals' },
      { name: 'Cliff Bastin', clue: '178 goals' },
      { name: 'John Radford', clue: '149 goals' },
      { name: 'Jimmy Brain', clue: '139 goals' },
      { name: 'Ted Drake', clue: '139 goals' },
      { name: 'Doug Lishman', clue: '137 goals' },
      { name: 'Robin van Persie', clue: '132 goals' },
      { name: 'Joe Hulme', clue: '125 goals' },
      { name: 'David Jack', clue: '124 goals' },
    ],
    near: [
      { name: 'Dennis Bergkamp', note: '120 goals, 4 short' },
      { name: 'Reg Lewis', note: '118 goals, 6 short' },
      { name: 'Alan Smith', pin: 'Q703932', note: '115 goals, 9 short' }, // Arsenal's, born 1962; not the one born 1980
    ] },
  // Bentley is level with Osgood only because the club counts one Charity
  // Shield goal for him.
  { id: 'chelsea-top-scorers', club: 'chelsea', checked: '2026-10-09', until: '2027-06-01', kind: 'player',
    title: 'Chelsea’s top scorers',
    note: 'All competitions, to the end of 2025-26. Ties go to whoever got there first.',
    asOf: '2026-10-09',
    source: 'chelseafc.com all-time record goalscorers (11 May 2026); Wikipedia records page',
    slots: [
      { name: 'Frank Lampard', clue: '211 goals' },
      { name: 'Bobby Tambling', clue: '202 goals' },
      { name: 'Kerry Dixon', clue: '193 goals' },
      { name: 'Didier Drogba', clue: '164 goals' },
      { name: 'Roy Bentley', clue: '150 goals' },
      { name: 'Peter Osgood', clue: '150 goals' },
      { name: 'Jimmy Greaves', clue: '132 goals' },
      { name: 'George Mills', clue: '125 goals' },
      { name: 'Eden Hazard', clue: '110 goals' },
      { name: 'George Hilsdon', clue: '108 goals' },
    ],
    near: [
      { name: 'Barry Bridges', note: '93 goals, 15 short' },
      { name: 'Tommy Baldwin', note: '92 goals, 16 short' },
      { name: 'Jimmy Floyd Hasselbaink', note: '87 goals, 21 short' },
    ] },
  // Greaves is 266 on the club's count (League 220, FA Cup 32, League Cup 5,
  // Europe 9). The 268 seen elsewhere adds two Charity Shield goals the club
  // does not count; counting them would move no place and not the cut. Five
  // of the lower numbers rest on the club's ledger alone.
  { id: 'tottenham-top-scorers', club: 'tottenham', checked: '2026-10-09', until: '2027-06-01', kind: 'player',
    title: 'Tottenham’s top scorers',
    note: 'The club’s own count, Charity Shield not included, to the end of 2025-26.',
    asOf: '2026-10-09',
    source: 'tottenhamhotspur.com all-time top goalscorers and player pages; Wikipedia records page (2 Oct 2026)',
    slots: [
      { name: 'Harry Kane', clue: '280 goals' },
      { name: 'Jimmy Greaves', clue: '266 goals' },
      { name: 'Bobby Smith', clue: '208 goals' },
      { name: 'Martin Chivers', clue: '174 goals' },
      { name: 'Son Heung-min', clue: '173 goals' },
      { name: 'Cliff Jones', clue: '159 goals' },
      { name: 'Jermain Defoe', clue: '143 goals' },
      { name: 'George Hunt', clue: '138 goals' },
      { name: 'Len Duquemin', clue: '134 goals' },
      { name: 'Alan Gilzean', clue: '133 goals' },
    ],
    near: [
      { name: 'Teddy Sheringham', note: '124 goals, 9 short' },
      { name: 'Robbie Keane', note: '122 goals, 11 short' },
      { name: 'Les Bennett', note: '117 goals, 16 short' },
    ] },
  // ⚠️ Short `until`, for the same reason as english-league-titles: the
  // sanction in the Manchester City case is undecided and could take points
  // from past seasons. The ten could not change (City would need to lose more
  // than 858, and earned 714 in the seasons charged), but City's number and
  // the order of places 6 to 10 could.
  { id: 'premier-league-points', checked: "2026-12-09", until: '2026-11-30', kind: 'club',
    title: 'Most Premier League points ever',
    note: "Every Premier League season from 1992-93, added up, to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/standings/_/league/ENG.1; https://www.skysports.com/premier-league-table; https://www.statmuse.com/fc/ask?q=premier+league+table+2026-27; All three tables list Coventry, Ipswich and Hull and no West Ham, Burnley or Wolves: West Ham relegated in 2025-26, so its totals are final; https://www.statmuse.com/fc/ask?q=most+points+in+premier+league+history+by+team",
    slots: [
      { name: "Manchester United", clue: "2,625 points" },
      { name: "Arsenal", clue: "2,504 points" },
      { name: "Liverpool", clue: "2,427 points" },
      { name: "Chelsea", clue: "2,388 points" },
      { name: "Tottenham Hotspur", clue: "2,012 points" },
      { name: "Manchester City", clue: "1,985 points" },
      { name: "Everton", clue: "1,765 points" },
      { name: "Newcastle United", clue: "1,675 points" },
      { name: "Aston Villa", clue: "1,637 points" },
      { name: "West Ham United", clue: "1,432 points" },
    ],
    near: [
      { name: "Southampton", note: "1,100 points, 332 short" },
      { name: "Blackburn Rovers", note: "970 points, 462 short" },
      { name: "Leeds United", note: "890 points, 542 short" },
    ] },
  // "Completed" matters: one page counts the abandoned 1939-40 season for
  // Sunderland alone (88). Counted for nobody, as every club's own season list
  // has it, Sunderland are on 87. No body owns this number; it was counted.
  { id: 'english-top-flight-seasons', checked: '2026-10-09', until: '2027-06-01', kind: 'club',
    title: 'Most English top-flight seasons',
    note: 'Completed top-flight seasons, 1888-89 to 2025-26. Level clubs by who started there first.',
    asOf: '2026-10-09',
    source: 'Counted club by club over all 127 completed seasons; MyFootballFacts (5 Oct 2026)',
    slots: [
      { name: 'Everton', clue: '123 seasons' },
      { name: 'Aston Villa', clue: '112 seasons' },
      { name: 'Liverpool', clue: '111 seasons' },
      { name: 'Arsenal', clue: '109 seasons' },
      { name: 'Manchester United', clue: '101 seasons' },
      { name: 'Manchester City', clue: '97 seasons' },
      { name: 'Newcastle United', clue: '94 seasons' },
      { name: 'Chelsea', clue: '91 seasons' },
      { name: 'Tottenham Hotspur', clue: '91 seasons' },
      { name: 'Sunderland', clue: '87 seasons' },
    ],
    near: [
      { name: 'West Bromwich Albion', note: '81 seasons, 6 short' },
      { name: 'Bolton Wanderers', note: '73 seasons, 14 short' },
      { name: 'Blackburn Rovers', note: '72 seasons, 15 short' },
    ] },
  // Cannot change before the 2030 tournament opens on 8 June 2030. Sweden is
  // 21 in one table that counts a 1938 walkover; it is outside the ten either
  // way. Germany includes West Germany.
  { id: 'world-cup-matches-won', checked: '2026-10-09', until: '2030-06-08', kind: 'nation',
    title: 'Most World Cup matches won',
    note: 'World Cup matches won, 1930 to 2026. A shoot-out is a draw. Level nations by all-time points.',
    asOf: '2026-10-09',
    source: 'Wikipedia World Cup records, overall team records (6 Oct 2026); Transfermarkt all-time table; all 104 matches of 2026 tallied',
    slots: [
      { name: 'Brazil', clue: '79 wins' },
      { name: 'Germany', clue: '70 wins' },
      { name: 'Argentina', clue: '54 wins' },
      { name: 'Italy', clue: '45 wins' },
      { name: 'France', clue: '45 wins' },
      { name: 'England', clue: '38 wins' },
      { name: 'Spain', clue: '38 wins' },
      { name: 'Netherlands', clue: '32 wins' },
      { name: 'Uruguay', clue: '25 wins' },
      { name: 'Belgium', clue: '24 wins' },
    ],
    near: [
      { name: 'Mexico', note: '21 wins, 3 short' },
      { name: 'Sweden', note: '20 wins, 4 short' },
    ] },
  // Schwarzer 151 and Seaman 140: an older feed of the league's says 152 and
  // 141, each one match too many in 2001-02 (all 38 games of both clubs that
  // season were gone through). The league's website and Opta have it right.
  { id: 'premier-league-clean-sheets', checked: '2026-10-09', until: '2027-06-01', kind: 'player',
    title: 'Most Premier League clean sheets',
    note: 'Goalkeepers, Premier League only, to the end of 2025-26. Level keepers by fewer games.',
    asOf: '2026-10-09',
    source: 'premierleague.com clean sheets, goalkeepers (read 9 Oct 2026); Opta Analyst, 7 Aug 2026',
    slots: [
      { name: 'Petr Čech', clue: '202 clean sheets' },
      { name: 'David James', clue: '169 clean sheets' },
      { name: 'Mark Schwarzer', clue: '151 clean sheets' },
      { name: 'David de Gea', clue: '147 clean sheets' },
      { name: 'David Seaman', clue: '140 clean sheets' },
      { name: 'Nigel Martyn', clue: '137 clean sheets' },
      { name: 'Pepe Reina', clue: '136 clean sheets' },
      { name: 'Edwin van der Sar', clue: '132 clean sheets' },
      { name: 'Tim Howard', clue: '132 clean sheets' },
      { name: 'Brad Friedel', clue: '132 clean sheets' },
    ],
    near: [
      { name: 'Peter Schmeichel', note: '128 clean sheets, 4 short' },
      { name: 'Joe Hart', note: '127 clean sheets, 5 short' },
      { name: 'Hugo Lloris', note: '127 clean sheets, 5 short' },
    ] },

  // THIRD BATCH (9 Oct 2026, evening). Twelve candidates went out; six were
  // rejected by the first researcher for a tie at the cut or a tenth place
  // that depends on the source (World Cup matches played, Champions League
  // appearances, German grounds, German titles, Barcelona and Bayern scorers).
  // Reports: ~/ball-iq-audit/2026-10-09/top10-ranked/research-3a.md, -3b.md,
  // verify-3a.md, verify-3b.md.

  // UEFA's own statistics feed, read directly, with qualifying left out. With
  // qualifiers in, Shevchenko joins: the note is what makes this ten the ten.
  // ⚠️ LIVE LIST (Alex, 9 Dec 2026: "update these lists so they are not
  // stale"). Until 9 Dec it was frozen at the end of 2025-26 and showed
  // Mbappé 70, sixth, behind Raúl, months after he passed him. It now carries
  // the count on a named date and is re-read after every Champions League
  // matchday that one of Mbappé, Haaland, Kane or Salah plays in.
  // Re-read 9 Dec 2026 (before matchday 6): uefa.com "Champions League
  // all-time top scorers" article, last updated 9 Dec 2026, excluding
  // qualifying; UEFA all-time goals ranking page (Mbappé 76, Haaland 63,
  // Kane 58); The Analyst (Opta, 8 Dec 2026) matches. No ties in the ten.
  // Thirteenth is Ibrahimović and Shevchenko level on 48.
  { id: 'champions-league-goals', checked: '2026-12-09', until: '2027-06-01', kind: 'player',
    title: 'Most Champions League goals',
    note: 'UEFA’s count, qualifying left out, to 9 December 2026. Level players by fewer games.',
    asOf: '2026-12-09',
    source: 'uefa.com all-time top scorers, excluding qualifying (updated 9 Dec 2026); UEFA all-time goals ranking (read 9 Dec 2026); The Analyst / Opta (8 Dec 2026)',
    slots: [
      { name: 'Cristiano Ronaldo', clue: '140 goals' },
      { name: 'Lionel Messi', clue: '129 goals' },
      { name: 'Robert Lewandowski', clue: '109 goals' },
      { name: 'Karim Benzema', clue: '90 goals' },
      { name: 'Kylian Mbappé', clue: '76 goals' },
      { name: 'Raúl', clue: '71 goals' },
      { name: 'Erling Haaland', clue: '63 goals' },
      { name: 'Harry Kane', clue: '58 goals' },
      { name: 'Thomas Müller', clue: '57 goals' },
      { name: 'Ruud van Nistelrooy', clue: '56 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Thierry Henry', note: '50 goals, 6 short' },
      { name: 'Mohamed Salah', note: '50 goals, 6 short' },
    ] },
  // The CLUB's figures, all ten re-read from realmadrid.com. Six of them
  // differ by one to three elsewhere (Ronaldo 450 on the databases: a goal at
  // Real Sociedad in September 2010 that the league gave to Pepe). ⚠️ Never
  // mix sets: English Wikipedia has Pirri 171 and Butragueño 170, and taking
  // one from each ties them. The order is the same on every single source.
  // Two near misses only: thirteenth is Vinícius or Hierro depending on source.
  { id: 'real-madrid-top-scorers', club: 'real-madrid', checked: '2026-10-09', until: '2027-06-01', kind: 'player',
    title: 'Real Madrid’s all-time top scorers',
    note: 'Official matches to the end of 2025-26, by the club’s own count.',
    asOf: '2026-10-09',
    source: 'realmadrid.com, each player’s own page (read 9 Oct 2026); Spanish Wikipedia record table; BDFutbol',
    slots: [
      { name: 'Cristiano Ronaldo', clue: '451 goals' },
      { name: 'Karim Benzema', clue: '354 goals' },
      { name: 'Raúl', clue: '323 goals' },
      { name: 'Alfredo Di Stéfano', clue: '308 goals' },
      { name: 'Santillana', clue: '290 goals' },
      { name: 'Ferenc Puskás', clue: '242 goals' },
      { name: 'Hugo Sánchez', clue: '208 goals' },
      { name: 'Paco Gento', clue: '182 goals' },
      { name: 'Pirri', clue: '172 goals' },
      { name: 'Emilio Butragueño', clue: '171 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Amancio Amaro', note: '155 goals, 16 short' },
      { name: 'Míchel', pin: 'Q558689', note: '130 goals, 41 short' },
    ] },
  // BDFutbol's numbers, which Atlético de Madrid's own site prints for the
  // same ten in the same order. Zarra is 251 (La Liga's site agrees; 254 is
  // Transfermarkt alone), Quini 219 (BDFutbol 217: shown as 219, the figure
  // LaLiga-based tables and nearly every outlet give, Alex 6 Dec 2026), Pahiño
  // 212 (213, 214).
  // No variant changes the order or the cut. English Wikipedia's table mixes
  // sets, so it is not the source. Griezmann left for Orlando City in July
  // 2026 on 205; the nearest man still in the league is Iago Aspas on 171.
  { id: 'la-liga-goals', checked: '2026-10-09', until: '2027-06-01', kind: 'player',
    title: 'Most La Liga goals',
    note: 'Spanish top division only, to the end of 2025-26, by BDFutbol’s count.',
    asOf: '2026-10-09',
    source: 'BDFutbol all-time scorers (read 9 Oct 2026); atleticodemadrid.com; laliga.com for Zarra',
    slots: [
      { name: 'Lionel Messi', clue: '474 goals' },
      { name: 'Cristiano Ronaldo', clue: '311 goals' },
      { name: 'Telmo Zarra', clue: '251 goals' },
      { name: 'Karim Benzema', clue: '238 goals' },
      { name: 'Hugo Sánchez', clue: '234 goals' },
      { name: 'Raúl', clue: '228 goals' },
      { name: 'Alfredo Di Stéfano', clue: '227 goals' },
      { name: 'César Rodríguez', clue: '221 goals' },
      { name: 'Quini', clue: '219 goals' },
      { name: 'Pahiño', clue: '212 goals' },
    ],
    near: [
      { name: 'Antoine Griezmann', note: '205 goals, 7 short' },
      { name: 'Mundo', note: '196 goals, 16 short' },
      { name: 'Santillana', note: '186 goals, 26 short' },
    ] },
  // Alex's idea. ⚠️ THE CUT IS ONE GAME, and it closes this season: Jordan
  // Pickford ended 2025-26 on 362, is on 367, draws level with tenth at
  // Everton's match on 5 Dec 2026 and passes it on the 12th if he plays them
  // all. Hence the early `until`. The league's older statistics feed has
  // Given 450 and Robinson 374, each one game short in 2009-10; the league's
  // own line-ups, its website and Soccerbase game by game say 451 and 375.
  { id: 'premier-league-goalkeeper-appearances', checked: '2026-10-09', until: '2026-12-05', kind: 'player',
    title: 'Most Premier League games in goal',
    note: 'Goalkeepers, Premier League only, to the end of 2025-26.',
    asOf: '2026-10-09',
    source: 'premierleague.com appearances, goalkeepers (read 9 Oct 2026); Soccerbase game by game; Transfermarkt',
    slots: [
      { name: 'David James', clue: '572 games' },
      { name: 'Mark Schwarzer', clue: '514 games' },
      { name: 'Shay Given', clue: '451 games' },
      { name: 'Brad Friedel', clue: '450 games' },
      { name: 'Petr Čech', clue: '443 games' },
      { name: 'Jussi Jääskeläinen', clue: '436 games' },
      { name: 'David de Gea', clue: '415 games' },
      { name: 'Tim Howard', clue: '399 games' },
      { name: 'Ben Foster', clue: '390 games' },
      { name: 'Łukasz Fabiański', clue: '376 games' },
    ],
    near: [
      { name: 'Paul Robinson', pin: 'Q215824', note: '375 games, 1 short' },
      { name: 'Nigel Martyn', note: '372 games, 4 short' },
      { name: 'Thomas Sørensen', note: '364 games, 12 short' },
    ] },
  // The league's count, which Opta shares; Transfermarkt differs on almost
  // every number (Giggs 169, Milner 87), so the note names the league. No
  // source orders Bergkamp and Salah; fewer games puts Bergkamp first (315 v
  // 328), and so does "got there first". Two near misses only: Sheringham is
  // thirteenth on 75 or 76 depending on the feed. De Bruyne (Napoli) and
  // Salah (Trabzonspor) have left the league; Bruno Fernandes, 73, is the
  // nearest man still in it.
  { id: 'premier-league-assists', checked: '2026-10-09', until: '2027-03-01', kind: 'player',
    title: 'Most Premier League assists',
    note: 'On the Premier League’s own count, to the end of 2025-26. Level players by fewer games.',
    asOf: '2026-10-09',
    source: 'premierleague.com all-time assists (read 9 Oct 2026); Opta Analyst, 24 May 2026',
    slots: [
      { name: 'Ryan Giggs', clue: '162 assists' },
      { name: 'Kevin De Bruyne', clue: '119 assists' },
      { name: 'Cesc Fàbregas', clue: '111 assists' },
      { name: 'Wayne Rooney', clue: '103 assists' },
      { name: 'Frank Lampard', clue: '102 assists' },
      { name: 'Dennis Bergkamp', clue: '94 assists' },
      { name: 'Mohamed Salah', clue: '94 assists' },
      { name: 'David Silva', clue: '93 assists' },
      { name: 'Steven Gerrard', clue: '92 assists' },
      { name: 'James Milner', clue: '90 assists' },
    ],
    nearMax: 2,
    near: [
      { name: 'David Beckham', note: '80 assists, 10 short' },
      { name: 'Christian Eriksen', note: '78 assists, 12 short' },
    ] },
  // The same ten at the end of the 2026 World Cup and on 9 Oct 2026: nobody
  // in it still plays for Spain (nearest: Morata 87, Rodri 74). Torres got to
  // 110 on 23 Jun 2014, Fàbregas on 27 Jun 2016; Raúl to 102 in 2006, Piqué
  // in 2018 (federation pages). Busquets's 143 is on the federation's site.
  { id: 'spain-caps', checked: '2026-10-09', until: '2027-06-01', kind: 'player',
    title: 'Most Spain caps (men)',
    note: 'Spain men’s caps at the end of the 2026 World Cup. Ties go to whoever got there first.',
    asOf: '2026-07-19',
    source: 'RFEF player pages; RSSSF, 14 Mar 2026; Transfermarkt (read 9 Oct 2026)',
    slots: [
      { name: 'Sergio Ramos', clue: '180 caps' },
      { name: 'Iker Casillas', clue: '167 caps' },
      { name: 'Sergio Busquets', clue: '143 caps' },
      { name: 'Xavi Hernández', clue: '133 caps' },
      { name: 'Andrés Iniesta', clue: '131 caps' },
      { name: 'Andoni Zubizarreta', clue: '126 caps' },
      { name: 'David Silva', clue: '125 caps' },
      { name: 'Xabi Alonso', clue: '114 caps' },
      { name: 'Fernando Torres', clue: '110 caps' },
      { name: 'Cesc Fàbregas', clue: '110 caps' },
    ],
    near: [
      { name: 'Raúl', note: '102 caps, 8 short' },
      { name: 'Gerard Piqué', note: '102 caps, 8 short' },
      { name: 'Carles Puyol', note: '100 caps, 10 short' },
    ] },

  // FOURTH BATCH (11 Oct 2026). Twelve candidates; reports research-4a/4b.md
  // and verify-4a/4b.md beside the others. Rejected or held: Everton's scorers
  // (the club prints five, the sources disagree on tenth), Spanish grounds
  // (ninety seats at the cut, three grounds rebuilt or borrowed: the third
  // country where a grounds list failed, so no more of those), Tottenham's
  // appearances (Kane three short of tenth, club and Wikipedia disagree on the
  // ten), Newcastle's scorers (the club gives Macdonald two totals).

  // Fixed at the World Cup. Mbappé is ninth on 106 there and drew level with
  // Vieira on 107 on 25 Sep 2026; France next play on 12 Nov. Giroud got to 137
  // on 9 Jul 2024, Griezmann on 9 Sep 2024. The three on 97 are in the order
  // they got there (Blanc 2000, Lizarazu 2004, Benzema 2022).
  { id: 'france-caps', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'Most France caps (men)',
    note: "France men’s caps to 9 December 2026. Ties go to whoever got there first.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.fff.fr/article/17418-bien-partis-en-turquie-1-0-.html; https://theanalyst.com/players/1634/kylian-mbappe/national; https://www.turkiyetoday.com/sports/france-beat-turkiye-2-1-in-nations-league-clash-in-bordeaux-3232481; https://en.wikipedia.org/wiki/List_of_France_international_footballers",
    slots: [
      { name: "Hugo Lloris", clue: "145 caps" },
      { name: "Lilian Thuram", clue: "142 caps" },
      { name: "Olivier Giroud", clue: "137 caps" },
      { name: "Antoine Griezmann", clue: "137 caps" },
      { name: "Thierry Henry", clue: "123 caps" },
      { name: "Marcel Desailly", clue: "116 caps" },
      { name: "Zinedine Zidane", clue: "108 caps" },
      { name: "Kylian Mbappé", clue: "108 caps" },
      { name: "Patrick Vieira", clue: "107 caps" },
      { name: "Didier Deschamps", clue: "103 caps" },
    ],
    near: [
      { name: "Laurent Blanc", note: "97 caps, 6 short" },
      { name: "Bixente Lizarazu", note: "97 caps, 6 short" },
      { name: "Karim Benzema", note: "97 caps, 6 short" },
    ] },
  // Fixed at the World Cup: Mbappé had 66 there and has 67 now. Fontaine got
  // to 30 on 16 Mar 1960 (in 21 caps), Papin on 13 Dec 1994. One near miss:
  // the federation prints only its top ten, and twelfth is not settled.
  { id: 'france-top-scorers', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'France’s top scorers (men)',
    note: "Goals for France to 9 December 2026. Ties go to whoever got there first.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.fff.fr/article/17418-bien-partis-en-turquie-1-0-.html; https://theanalyst.com/players/1634/kylian-mbappe/national; https://www.turkiyetoday.com/sports/france-beat-turkiye-2-1-in-nations-league-clash-in-bordeaux-3232481; https://en.wikipedia.org/wiki/List_of_France_international_footballers",
    slots: [
      { name: "Kylian Mbappé", clue: "67 goals" },
      { name: "Olivier Giroud", clue: "57 goals" },
      { name: "Thierry Henry", clue: "51 goals" },
      { name: "Antoine Griezmann", clue: "44 goals" },
      { name: "Michel Platini", clue: "41 goals" },
      { name: "Karim Benzema", clue: "37 goals" },
      { name: "David Trezeguet", clue: "34 goals" },
      { name: "Zinedine Zidane", clue: "31 goals" },
      { name: "Just Fontaine", clue: "30 goals" },
      { name: "Jean-Pierre Papin", clue: "30 goals" },
    ],
    nearMax: 1,
    near: [
      { name: "Youri Djorkaeff", note: "28 goals, 2 short" },
    ] },
  // The DFB's own table: pre-war Germany, West Germany, and Germany since 1990.
  // East Germany is another team with another record (Joachim Streich would be
  // third on a count of both), so the note says which Germany. Völler got to
  // 47 in 1994, Klinsmann in 1998; Rummenigge to 45 in 1986, Müller in 2023.
  // Two near misses: thirteenth is Gómez and Lehner level on 31. Nobody active
  // is close (Gnabry 26, Havertz 25).
  { id: 'germany-top-scorers', checked: '2026-10-11', until: '2027-06-01', kind: 'player',
    title: 'Germany’s top scorers (men)',
    note: 'Germany and West Germany, not East, to 11 Oct 2026. Ties go to whoever got there first.',
    asOf: '2026-10-11',
    source: 'DFB record scorers, stamped 11 Oct 2026; RSSSF; Transfermarkt',
    slots: [
      { name: 'Miroslav Klose', clue: '71 goals' },
      { name: 'Gerd Müller', clue: '68 goals' },
      { name: 'Lukas Podolski', clue: '49 goals' },
      { name: 'Rudi Völler', clue: '47 goals' },
      { name: 'Jürgen Klinsmann', clue: '47 goals' },
      { name: 'Karl-Heinz Rummenigge', clue: '45 goals' },
      { name: 'Thomas Müller', clue: '45 goals' },
      { name: 'Uwe Seeler', clue: '43 goals' },
      { name: 'Michael Ballack', clue: '42 goals' },
      { name: 'Oliver Bierhoff', clue: '37 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Fritz Walter', note: '33 goals, 4 short' },
      { name: 'Klaus Fischer', note: '32 goals, 5 short' },
    ] },
  // Italy were not at the 2026 World Cup, so this one is dated, not pinned to
  // it. Facchetti's 94 is the federation's count (it includes a 1976 match in
  // the United States that some other federations do not count; without it he
  // has 93 and is still tenth). De Rossi got to 117 in 2017, Chiellini in 2022.
  // ⚠️ ONE near miss on purpose. Twelfth is Donnarumma, who is still playing
  // (87 today, and every match would make his number here wrong); he cannot
  // reach Del Piero's 91 before late March 2027 or the ten before late
  // September 2027.
  { id: 'italy-caps', checked: '2026-10-11', until: '2027-03-01', kind: 'player',
    title: 'Most Italy caps (men)',
    note: 'Italy men’s caps as of 11 October 2026. Ties go to whoever got there first.',
    asOf: '2026-10-11',
    source: 'FIGC records and match list; RSSSF; Transfermarkt (read 11 Oct 2026)',
    slots: [
      { name: 'Gianluigi Buffon', clue: '176 caps' },
      { name: 'Fabio Cannavaro', clue: '136 caps' },
      { name: 'Paolo Maldini', clue: '126 caps' },
      { name: 'Leonardo Bonucci', clue: '121 caps' },
      { name: 'Daniele De Rossi', clue: '117 caps' },
      { name: 'Giorgio Chiellini', clue: '117 caps' },
      { name: 'Andrea Pirlo', clue: '116 caps' },
      { name: 'Dino Zoff', clue: '112 caps' },
      { name: 'Gianluca Zambrotta', clue: '98 caps' },
      { name: 'Giacinto Facchetti', clue: '94 caps' },
    ],
    nearMax: 1,
    near: [
      { name: 'Alessandro Del Piero', note: '91 caps, 3 short' },
    ] },
  // The club's count (MUFCinfo, which the club and Wikipedia both use). Do NOT
  // read manutd.com's November 2023 "Hall of Fame" page: it has Stepney 535 and
  // de Gea 511. Nobody at the club can reach the ten this season: Rashford is
  // on 433 and tops out near 492.
  { id: 'manchester-united-appearances', club: 'manchester-united', checked: '2026-10-11', until: '2027-08-01', kind: 'player',
    title: 'Most Manchester United appearances',
    note: 'All competitions, to the end of 2025-26, on the club’s own count.',
    asOf: '2026-10-11',
    source: 'MUFCinfo all-players table (read 11 Oct 2026); manutd.com, 3 Jan and 8 Jul 2023; Wikipedia records table',
    slots: [
      { name: 'Ryan Giggs', clue: '963 games' },
      { name: 'Bobby Charlton', clue: '758 games' },
      { name: 'Paul Scholes', clue: '718 games' },
      { name: 'Bill Foulkes', clue: '688 games' },
      { name: 'Gary Neville', clue: '602 games' },
      { name: 'Wayne Rooney', clue: '559 games' },
      { name: 'David de Gea', clue: '545 games' },
      { name: 'Alex Stepney', clue: '539 games' },
      { name: 'Tony Dunne', clue: '535 games' },
      { name: 'Denis Irwin', clue: '529 games' },
    ],
    near: [
      { name: 'Joe Spence', note: '510 games, 19 short' },
      { name: 'Arthur Albiston', note: '485 games, 44 short' },
      { name: 'Roy Keane', note: '480 games, 49 short' },
    ] },
  // liverpoolfc.com and LFChistory print the same 25 names and numbers. Hughes
  // and Clemence are level on 665: Hughes got there on 4 Apr 1979, in his last
  // match, Clemence on 27 May 1981 (the club prints "=4", Clemence first).
  // Salah left in 2026 on 442; van Dijk is on 380.
  { id: 'liverpool-appearances', club: 'liverpool', checked: '2026-10-11', until: '2027-08-01', kind: 'player',
    title: 'Most Liverpool appearances',
    note: 'All competitions to the end of 2025-26, the club’s count. Level players by who got there first.',
    asOf: '2026-10-11',
    source: 'liverpoolfc.com all-time appearances (read 11 Oct 2026); LFChistory.net',
    slots: [
      { name: 'Ian Callaghan', clue: '857 games' },
      { name: 'Jamie Carragher', clue: '737 games' },
      { name: 'Steven Gerrard', clue: '710 games' },
      { name: 'Emlyn Hughes', clue: '665 games' },
      { name: 'Ray Clemence', clue: '665 games' },
      { name: 'Ian Rush', clue: '660 games' },
      { name: 'Phil Neal', clue: '650 games' },
      { name: 'Tommy Smith', born: 1945, clue: '638 games' }, // not the pool's Tommy Smith (born 1990)
      { name: 'Bruce Grobbelaar', clue: '628 games' },
      { name: 'Alan Hansen', clue: '620 games' },
    ],
    near: [
      { name: 'Chris Lawler', note: '549 games, 71 short' },
      { name: 'Billy Liddell', note: '534 games, 86 short' },
      { name: 'Kenny Dalglish', note: '515 games, 105 short' },
    ] },
  // The club's records page and its own player pages ("477 appearances for
  // Arsenal, the 10th highest of all time" on Simpson's). One near miss:
  // twelfth is Ray Parlour on 466, 465 or about 470 depending on who counts.
  // Saka is on 320.
  { id: 'arsenal-appearances', club: 'arsenal', checked: '2026-10-11', until: '2027-08-01', kind: 'player',
    title: 'Most Arsenal appearances',
    note: 'All competitions, to the end of 2025-26, on the club’s own count.',
    asOf: '2026-10-11',
    source: 'arsenal.com records and player pages (read 11 Oct 2026); Wikipedia records table, 4 Sep 2026',
    slots: [
      { name: 'David O\'Leary', clue: '722 games' },
      { name: 'Tony Adams', clue: '669 games' },
      { name: 'George Armstrong', clue: '621 games' },
      { name: 'Lee Dixon', clue: '619 games' },
      { name: 'Nigel Winterburn', clue: '584 games' },
      { name: 'David Seaman', clue: '564 games' },
      { name: 'Pat Rice', clue: '528 games' },
      { name: 'Peter Storey', clue: '501 games' },
      { name: 'John Radford', clue: '481 games' },
      { name: 'Peter Simpson', clue: '477 games' },
    ],
    nearMax: 1,
    near: [
      { name: 'Bob John', note: '470 games, 7 short' },
    ] },
  // ⚠️ "CHELSEA'S OWN COUNT" IS THE LIST. The club counts the Full Members' Cup
  // and the 1988 play-offs, and Kerry Dixon is tenth because of them: on league
  // and major cups alone he has 396 and McCreadie (410), Clarke and Ken
  // Armstrong are all ahead of him. The club's own "400 club" article has his
  // 400th game on Boxing Day 1991, so this is how Chelsea itself counts, and
  // the note says so in as many words. Without those words this list is wrong.
  { id: 'chelsea-appearances', club: 'chelsea', checked: '2026-10-11', until: '2027-08-01', kind: 'player',
    title: 'Most Chelsea appearances',
    note: 'Chelsea’s own count, which includes the Full Members’ Cup and play-offs. To the end of 2025-26.',
    asOf: '2026-10-11',
    source: 'chelseafc.com, all-time record appearance-makers (read 11 Oct 2026); Bounder database; Wikipedia, 18 Sep 2026',
    slots: [
      { name: 'Ron Harris', clue: '795 games' },
      { name: 'Peter Bonetti', clue: '729 games' },
      { name: 'John Terry', clue: '717 games' },
      { name: 'Frank Lampard', clue: '648 games' },
      { name: 'John Hollins', clue: '592 games' },
      { name: 'César Azpilicueta', clue: '508 games' },
      { name: 'Petr Čech', clue: '494 games' },
      { name: 'Dennis Wise', clue: '445 games' },
      { name: 'Steve Clarke', clue: '421 games' },
      { name: 'Kerry Dixon', clue: '420 games' },
    ],
    near: [
      { name: 'Eddie McCreadie', note: '410 games, 10 short' },
      { name: 'John Bumstead', note: '409 games, 11 short' },
      { name: 'Ken Armstrong', note: '402 games, 18 short' },
    ] },
  // ── Batch 5 (14 Oct 2026): researched from two sources each, then re-derived
  // by an independent checker (22 PASS, 1 FIX applied: world-cup-appearances
  // keeps one near name, as Serbia ties Switzerland on 13).

  { id: 'champions-league-finals', checked: '2026-10-14', kind: 'club', clueLabel: 'Finals',
    title: 'Most Champions League finals',
    note: 'European Cup and Champions League, 1956 to the 2026 final. Level clubs by most recent final.',
    asOf: '2026-10-14',
    source: 'RSSSF Champions League finals 1956-2026 (updated 18 Jun 2026); Wikipedia list of finals, rev 9 Oct 2026, counted final by final; UEFA match feed for 2026',
    until: '2027-04-27',
    slots: [
      { name: 'Real Madrid', clue: '18 finals' },
      { name: 'Bayern Munich', clue: '11 finals' },
      { name: 'AC Milan', clue: '11 finals' },
      { name: 'Liverpool', clue: '10 finals' },
      { name: 'Juventus', clue: '9 finals' },
      { name: 'Barcelona', clue: '8 finals' },
      { name: 'Inter Milan', clue: '7 finals' },
      { name: 'Benfica', clue: '7 finals' },
      { name: 'Ajax', clue: '6 finals' },
      { name: 'Manchester United', clue: '5 finals' },
    ],
    near: [
      { name: 'Paris Saint-Germain', note: '3 finals, 2 short' },
      { name: 'Borussia Dortmund', note: '3 finals, 2 short' },
      { name: 'Chelsea', note: '3 finals, 2 short' },
    ] },
  { id: 'premier-league-wins', checked: '2026-10-14', kind: 'player', clueLabel: 'Wins',
    title: 'Most Premier League wins',
    note: 'Games won that he played in, league’s own count, to the end of 2025-26. Level by fewer games.',
    asOf: '2026-10-14',
    source: 'Premier League stats feed, all-time wins (read 14 Oct 2026); StatMuse FC career Premier League wins (read 14 Oct 2026)',
    until: '2027-06-01',
    slots: [
      { name: 'Ryan Giggs', clue: '407 wins' },
      { name: 'Frank Lampard', clue: '349 wins' },
      { name: 'James Milner', clue: '336 wins' },
      { name: 'Paul Scholes', clue: '321 wins' },
      { name: 'John Terry', clue: '311 wins' },
      { name: 'Rio Ferdinand', clue: '291 wins' },
      { name: 'Wayne Rooney', clue: '284 wins' },
      { name: 'Petr Čech', clue: '280 wins' },
      { name: 'Phil Neville', clue: '280 wins' },
      { name: 'Michael Carrick', clue: '266 wins' },
    ],
    near: [
      { name: 'Kyle Walker', note: '264 wins, 2 short' },
      { name: 'Jamie Carragher', note: '264 wins, 2 short' },
      { name: 'Gareth Barry', note: '262 wins, 4 short' },
    ] },
  { id: 'real-madrid-appearances', club: 'real-madrid', checked: '2026-10-14', kind: 'player', clueLabel: 'Games',
    title: 'Most Real Madrid appearances',
    note: 'Official matches to the end of 2025-26, by the club’s own count.',
    asOf: '2026-10-14',
    source: 'realmadrid.com, 15 Mar 2025 list and Modrić’s page (read 14 Oct 2026); Transfermarkt record players',
    until: '2027-06-01',
    slots: [
      { name: 'Raúl', clue: '741 games' },
      { name: 'Iker Casillas', clue: '725 games' },
      { name: 'Manolo Sanchís', born: 1965, clue: '710 games' },
      { name: 'Sergio Ramos', clue: '671 games' },
      { name: 'Karim Benzema', clue: '648 games' },
      { name: 'Santillana', clue: '645 games' },
      { name: 'Fernando Hierro', clue: '601 games' },
      { name: 'Paco Gento', clue: '600 games' },
      { name: 'Luka Modrić', clue: '597 games' },
      { name: 'José Antonio Camacho', clue: '577 games' },
    ],
    nearMax: 1,
    near: [
      { name: 'Pirri', note: '561 games, 16 short' },
    ] },
  { id: 'barcelona-appearances', club: 'barcelona', checked: '2026-10-14', kind: 'player', clueLabel: 'Games',
    title: 'Most Barcelona appearances',
    note: 'Official matches to the end of 2025-26, by the club’s own count.',
    asOf: '2026-10-14',
    source: 'fcbarcelona.com articles, 2022 to 2024 (read 14 Oct 2026); BDFutbol Barcelona players; Transfermarkt',
    until: '2027-06-01',
    slots: [
      { name: 'Lionel Messi', clue: '778 games' },
      { name: 'Xavi Hernández', clue: '767 games' },
      { name: 'Sergio Busquets', clue: '722 games' },
      { name: 'Andrés Iniesta', clue: '674 games' },
      { name: 'Gerard Piqué', clue: '616 games' },
      { name: 'Carles Puyol', clue: '593 games' },
      { name: 'Migueli', clue: '549 games' },
      { name: 'Víctor Valdés', clue: '535 games' },
      { name: 'Jordi Alba', clue: '459 games' },
      { name: 'Carles Rexach', clue: '450 games' },
    ],
    nearMax: 1,
    near: [
      { name: 'Marc-André ter Stegen', note: '423 games, 27 short' },
    ] },
  { id: 'spain-top-scorers', checked: "2026-12-09", kind: 'player', clueLabel: 'Goals',
    title: 'Spain’s top scorers (men)',
    note: "Goals for Spain (men) to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.transfermarkt.com/spain/rekordnationalspieler/verein/3375/sort/anzahl_tore.desc; https://www.flashscore.es/noticias/futbol-uefa-nations-league-oyarzabal-se-lleva-el-pichichi-por-tercer-ano-consecutivo/WGU4IKt3/; https://en.wikipedia.org/w/index.php?title=Spain_national_football_team&action=raw",
    until: '2027-06-01',
    slots: [
      { name: "David Villa", clue: "59 goals" },
      { name: "Raúl", clue: "44 goals" },
      { name: "Fernando Torres", clue: "38 goals" },
      { name: "Álvaro Morata", clue: "37 goals" },
      { name: "David Silva", clue: "35 goals" },
      { name: "Mikel Oyarzabal", clue: "32 goals" },
      { name: "Fernando Hierro", clue: "29 goals" },
      { name: "Fernando Morientes", clue: "27 goals" },
      { name: "Emilio Butragueño", clue: "26 goals" },
      { name: "Ferran Torres", clue: "25 goals" },
    ],
    near: [
      { name: "Alfredo Di Stéfano", note: "23 goals, 2 short" },
      { name: "Sergio Ramos", note: "23 goals, 2 short" },
      { name: "Julio Salinas", note: "22 goals, 3 short" },
    ] },
  { id: 'la-liga-seasons', checked: '2026-10-14', kind: 'club', clueLabel: 'Seasons',
    title: 'Most La Liga seasons',
    note: 'Completed seasons, 1929 to 2025-26. Level clubs in all-time points-table order.',
    asOf: '2026-10-14',
    source: 'Spanish Wikipedia all-time table, to 2025-26 (read 14 Oct 2026); RSSSF all-time table to 2024-25 plus 2025-26',
    until: '2027-06-01',
    slots: [
      { name: 'Real Madrid', clue: '95 seasons' },
      { name: 'Barcelona', clue: '95 seasons' },
      { name: 'Athletic Bilbao', clue: '95 seasons' },
      { name: 'Valencia', clue: '91 seasons' },
      { name: 'Atlético Madrid', clue: '89 seasons' },
      { name: 'Espanyol', clue: '89 seasons' },
      { name: 'Sevilla', clue: '82 seasons' },
      { name: 'Real Sociedad', clue: '79 seasons' },
      { name: 'Real Betis', clue: '60 seasons' },
      { name: 'Celta Vigo', clue: '60 seasons' },
    ],
    near: [
      { name: 'Zaragoza', note: '58 seasons, 2 short' },
      { name: 'Valladolid', note: '47 seasons, 13 short' },
      { name: 'Deportivo La Coruña', note: '46 seasons, 14 short' },
    ] },
  { id: 'world-cup-appearances', checked: '2026-10-14', kind: 'nation', clueLabel: 'World Cups',
    title: 'Most World Cups played',
    note: 'World Cup finals, 1930 to 2026. Germany includes West Germany. Level nations by all-time points.',
    asOf: '2026-10-14',
    source: 'Wikipedia National team appearances in the FIFA World Cup (rev 24 Sep 2026); RSSSF total table 1930-2022 plus the 2026 qualifiers (CBS Sports; UEFA play-offs)',
    until: '2030-06-08',
    slots: [
      { name: 'Brazil', clue: '23 World Cups' },
      { name: 'Germany', clue: '21 World Cups' },
      { name: 'Argentina', clue: '19 World Cups' },
      { name: 'Italy', clue: '18 World Cups' },
      { name: 'Mexico', clue: '18 World Cups' },
      { name: 'France', clue: '17 World Cups' },
      { name: 'England', clue: '17 World Cups' },
      { name: 'Spain', clue: '17 World Cups' },
      { name: 'Uruguay', clue: '15 World Cups' },
      { name: 'Belgium', clue: '15 World Cups' },
    ],
    nearMax: 1,
    near: [
        { name: 'Sweden', note: '13 World Cups, 2 short' },
      ] },
  { id: 'portugal-top-scorers', checked: "2026-12-09", kind: 'player', clueLabel: 'Goals',
    title: 'Portugal’s top scorers (men)',
    note: "Goals for Portugal, to 9 December 2026. Ties go to whoever got there first.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.flashscore.pt/noticias/futebol-liga-das-nacoes-liga-das-nacoes-bruno-fernandes-e-o-quinto-a-chegar-aos-30-golos-carlos-forbs-estreia-se/trlfFU8s/; https://www.transfermarkt.com/portugal/rekordnationalspieler/verein/3300/sort/anzahl_tore.desc; https://en.wikipedia.org/w/index.php?title=Portugal_national_football_team&action=raw",
    until: '2027-06-01',
    slots: [
      { name: "Cristiano Ronaldo", clue: "146 goals" },
      { name: "Pauleta", clue: "47 goals" },
      { name: "Eusébio", clue: "41 goals" },
      { name: "Luís Figo", clue: "32 goals" },
      { name: "Bruno Fernandes", clue: "30 goals" },
      { name: "Nuno Gomes", clue: "29 goals" },
      { name: "Hélder Postiga", clue: "27 goals" },
      { name: "Rui Costa", clue: "26 goals" },
      { name: "Nani", clue: "24 goals" },
      { name: "João Pinto", born: 1971, clue: "23 goals" },
    ],
    nearMax: 1,
    near: [
      { name: "Simão", born: 1979, note: "22 goals, 1 short" },
    ] },
  { id: 'psg-top-scorers', club: 'psg', checked: "2026-12-09", kind: 'player', clueLabel: 'Goals',
    title: 'Paris Saint-Germain’s top scorers',
    note: "All official matches, 1970 to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://histoiredupsg.fr/classement-historique-buteurs-psg/; https://www.footmercato.net/joueur/ousmane-dembele/statistique",
    until: '2027-06-01',
    slots: [
      { name: "Kylian Mbappé", clue: "256 goals" },
      { name: "Edinson Cavani", clue: "200 goals" },
      { name: "Zlatan Ibrahimović", clue: "156 goals" },
      { name: "Neymar", clue: "118 goals" },
      { name: "Pauleta", clue: "109 goals" },
      { name: "Dominique Rocheteau", clue: "100 goals" },
      { name: "Mustapha Dahleb", clue: "98 goals" },
      { name: "François M'Pelé", clue: "95 goals" },
      { name: "Ángel Di María", clue: "92 goals" },
      { name: "Safet Sušić", clue: "85 goals" },
    ],
    near: [
      { name: "Raí", note: "72 goals, 13 short" },
      { name: "Carlos Bianchi", note: "71 goals, 14 short" },
      { name: "Ousmane Dembélé", note: "67 goals, 18 short" },
    ] },
  { id: 'serie-a-appearances', checked: '2026-10-14', kind: 'player', clueLabel: 'Games',
    title: 'Most Serie A appearances',
    note: 'Serie A games only, 1929-30 to the end of 2025-26. Tie-break play-offs not counted.',
    asOf: '2026-10-14',
    source: 'it.wikipedia Classifica di presenze in Serie A (12 Oct 2026); Sky Sport Italia, 18 Dec 2021; Transfermarkt (read 14 Oct 2026)',
    until: '2027-06-01',
    slots: [
      { name: 'Gianluigi Buffon', clue: '657 games' },
      { name: 'Paolo Maldini', clue: '647 games' },
      { name: 'Francesco Totti', clue: '619 games' },
      { name: 'Javier Zanetti', clue: '615 games' },
      { name: 'Gianluca Pagliuca', clue: '592 games' },
      { name: 'Dino Zoff', clue: '570 games' },
      { name: 'Samir Handanović', clue: '566 games' },
      { name: 'Pietro Vierchowod', clue: '562 games' },
      { name: 'Fabio Quagliarella', clue: '556 games' },
      { name: 'Roberto Mancini', clue: '541 games' },
    ],
    near: [
      { name: 'Silvio Piola', note: '537 games, 4 short' },
      { name: 'Enrico Albertosi', note: '532 games, 9 short' },
      { name: 'Gianni Rivera', note: '527 games, 14 short' },
    ] },
  { id: 'italy-top-scorers', checked: '2026-10-14', kind: 'player', clueLabel: 'Goals',
    title: 'Italy’s top scorers (men)',
    note: 'Italy men’s goals to 14 October 2026. Ties go to whoever got there first.',
    asOf: '2026-10-14',
    source: 'FIGC classifica marcatori (widget, read 14 Oct 2026); RSSSF Italy records (to 7 Jun 2026); Wikipedia records page (2 Oct 2026)',
    until: '2027-06-01',
    slots: [
      { name: 'Gigi Riva', clue: '35 goals' },
      { name: 'Giuseppe Meazza', clue: '33 goals' },
      { name: 'Silvio Piola', clue: '30 goals' },
      { name: 'Roberto Baggio', clue: '27 goals' },
      { name: 'Alessandro Del Piero', clue: '27 goals' },
      { name: 'Adolfo Baloncieri', clue: '25 goals' },
      { name: 'Alessandro Altobelli', clue: '25 goals' },
      { name: 'Filippo Inzaghi', clue: '25 goals' },
      { name: 'Francesco Graziani', clue: '23 goals' },
      { name: 'Christian Vieri', clue: '23 goals' },
    ],
    near: [
      { name: 'Sandro Mazzola', note: '22 goals, one short' },
      { name: 'Daniele De Rossi', note: '21 goals, 2 short' },
      { name: 'Paolo Rossi', note: '20 goals, 3 short' },
    ] },
  { id: 'bundesliga-goals', checked: '2026-10-14', kind: 'player', clueLabel: 'Goals',
    title: 'Most Bundesliga goals',
    note: 'Bundesliga to the end of 2025-26, on the league’s own count. Level in the order they got there.',
    asOf: '2026-10-14',
    source: 'bundesliga.com all-time top scorers (read 14 Oct 2026); Transfermarkt; Wikipedia, rev 26 Sep 2026',
    until: '2027-06-01',
    slots: [
      { name: 'Gerd Müller', clue: '365 goals' },
      { name: 'Robert Lewandowski', clue: '312 goals' },
      { name: 'Klaus Fischer', clue: '268 goals' },
      { name: 'Jupp Heynckes', clue: '220 goals' },
      { name: 'Manfred Burgsmüller', clue: '213 goals' },
      { name: 'Claudio Pizarro', clue: '197 goals' },
      { name: 'Ulf Kirsten', clue: '182 goals' },
      { name: 'Stefan Kuntz', clue: '179 goals' },
      { name: 'Dieter Müller', clue: '177 goals' },
      { name: 'Klaus Allofs', clue: '177 goals' },
    ],
    near: [
      { name: 'Mario Gómez', note: '170 goals, 7 short' },
      { name: 'Hannes Löhr', note: '166 goals, 11 short' },
      { name: 'Karl-Heinz Rummenigge', note: '162 goals, 15 short' },
    ] },
  { id: 'germany-caps', checked: "2026-12-09", kind: 'player', clueLabel: 'Caps',
    title: 'Most Germany caps (men)',
    note: "Germany and West Germany, not East, to 9 December 2026. Level in order reached.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://datencenter.dfb.de/en/profile/234281; https://en.wikipedia.org/wiki/List_of_Germany_international_footballers; https://rsssf.org/miscellaneous/dui-kimmich-intl.html",
    until: '2027-06-01',
    slots: [
      { name: "Lothar Matthäus", clue: "150 caps" },
      { name: "Miroslav Klose", clue: "137 caps" },
      { name: "Thomas Müller", clue: "131 caps" },
      { name: "Lukas Podolski", clue: "130 caps" },
      { name: "Manuel Neuer", clue: "128 caps" },
      { name: "Bastian Schweinsteiger", clue: "121 caps" },
      { name: "Joshua Kimmich", clue: "118 caps" },
      { name: "Toni Kroos", clue: "114 caps" },
      { name: "Philipp Lahm", clue: "113 caps" },
      { name: "Jürgen Klinsmann", clue: "108 caps" },
    ],
    near: [
      { name: "Jürgen Kohler", note: "105 caps, 3 short" },
      { name: "Per Mertesacker", note: "104 caps, 4 short" },
      { name: "Franz Beckenbauer", note: "103 caps, 5 short" },
    ] },
  { id: 'netherlands-caps', checked: "2026-12-09", kind: 'player', clueLabel: 'Caps',
    title: 'Most Netherlands caps (men)',
    note: "Netherlands caps, to 9 December 2026. Ties go to whoever got there first.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.transfermarkt.com/netherlands/rekordnationalspieler/verein/3379; https://www.liverpoolfc.com/news/virgil-van-dijk-reaches-landmark-100-international-caps-netherlands; https://espndeportes.espn.com/futbol/partido/_/juegoId/401861159 (13 Nov) and /401861185 (16 Nov); https://en.wikipedia.org/w/index.php?title=Netherlands_national_football_team&action=raw",
    until: '2027-06-01',
    slots: [
      { name: "Wesley Sneijder", clue: "134 caps" },
      { name: "Edwin van der Sar", clue: "130 caps" },
      { name: "Frank de Boer", clue: "112 caps" },
      { name: "Memphis Depay", clue: "112 caps" },
      { name: "Rafael van der Vaart", clue: "109 caps" },
      { name: "Daley Blind", clue: "108 caps" },
      { name: "Giovanni van Bronckhorst", clue: "106 caps" },
      { name: "Dirk Kuyt", clue: "104 caps" },
      { name: "Robin van Persie", clue: "102 caps" },
      { name: "Phillip Cocu", clue: "101 caps" },
    ],
    near: [
      { name: "Virgil van Dijk", note: "100 caps, 1 short" },
      { name: "Arjen Robben", note: "96 caps, 5 short" },
      { name: "Georginio Wijnaldum", note: "96 caps, 5 short" },
    ] },
  { id: 'netherlands-top-scorers', checked: '2026-10-14', kind: 'player', clueLabel: 'Goals',
    title: 'Netherlands’ top scorers (men)',
    note: 'Netherlands goals at the end of the 2026 World Cup. Ties go to whoever got there first.',
    asOf: '2026-07-19',
    source: 'RSSSF, to 17 Nov 2025; Transfermarkt (read 14 Oct 2026); Wikipedia, rev 12 Oct 2026',
    until: '2027-06-01',
    slots: [
      { name: 'Memphis Depay', clue: '55 goals' },
      { name: 'Robin van Persie', clue: '50 goals' },
      { name: 'Klaas-Jan Huntelaar', clue: '42 goals' },
      { name: 'Patrick Kluivert', clue: '40 goals' },
      { name: 'Dennis Bergkamp', clue: '37 goals' },
      { name: 'Arjen Robben', clue: '37 goals' },
      { name: 'Faas Wilkes', clue: '35 goals' },
      { name: 'Ruud van Nistelrooy', clue: '35 goals' },
      { name: 'Abe Lenstra', clue: '33 goals' },
      { name: 'Johan Cruyff', clue: '33 goals' },
    ],
    nearMax: 1,
    near: [
      { name: 'Wesley Sneijder', note: '31 goals, 2 short' },
    ] },
  { id: 'bundesliga-seasons', checked: '2026-10-14', kind: 'club', clueLabel: 'Seasons',
    title: 'Most Bundesliga seasons',
    note: 'Full Bundesliga seasons, 1963-64 to 2025-26. Level clubs by their place in the all-time table.',
    asOf: '2026-10-14',
    source: 'German Wikipedia all-time table, rev 11 Oct 2026; Transfermarkt all-time table (read 14 Oct 2026)',
    until: '2027-05-15',
    slots: [
      { name: 'Bayern Munich', clue: '61 seasons' },
      { name: 'Werder Bremen', clue: '61 seasons' },
      { name: 'Borussia Dortmund', clue: '59 seasons' },
      { name: 'VfB Stuttgart', clue: '59 seasons' },
      { name: 'Borussia Mönchengladbach', clue: '58 seasons' },
      { name: 'Eintracht Frankfurt', clue: '57 seasons' },
      { name: 'Hamburger SV', clue: '56 seasons' },
      { name: 'Schalke 04', clue: '54 seasons' },
      { name: '1. FC Köln', clue: '53 seasons' },
      { name: 'Bayer Leverkusen', clue: '47 seasons' },
    ],
    near: [
      { name: '1. FC Kaiserslautern', note: '44 seasons, 3 short' },
      { name: 'Hertha BSC', note: '40 seasons, 7 short' },
      { name: 'VfL Bochum', note: '38 seasons, 9 short' },
    ] },
  { id: 'juventus-appearances', club: 'juventus', checked: '2026-10-14', kind: 'player', clueLabel: 'Games',
    title: 'Most Juventus appearances',
    note: 'All competitions, to the end of 2025-26, on the club’s own count.',
    asOf: '2026-10-14',
    source: 'juventus.com player articles (read 14 Oct 2026); it.wikipedia Calciatori della Juventus (juworld figures, 21 Sep 2026); Transfermarkt',
    until: '2027-06-01',
    slots: [
      { name: 'Alessandro Del Piero', clue: '705 games' },
      { name: 'Gianluigi Buffon', clue: '685 games' },
      { name: 'Giorgio Chiellini', clue: '561 games' },
      { name: 'Gaetano Scirea', clue: '552 games' },
      { name: 'Giuseppe Furino', clue: '528 games' },
      { name: 'Leonardo Bonucci', clue: '502 games' },
      { name: 'Roberto Bettega', clue: '482 games' },
      { name: 'Dino Zoff', clue: '476 games' },
      { name: 'Giampiero Boniperti', clue: '459 games' },
      { name: 'Sandro Salvadore', clue: '450 games' },
    ],
    nearMax: 2,
    near: [
      { name: 'Franco Causio', note: '447 games, 3 short' },
      { name: 'Antonio Cabrini', note: '440 games, 10 short' },
    ] },
  { id: 'premier-league-penalties', checked: "2026-12-09", kind: 'player', clueLabel: 'Penalties',
    title: 'Most Premier League penalties',
    note: "Penalty goals, Premier League only, to 9 December 2026. Level players by fewer games.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://footballapi.pulselive.com/football/stats/player/23396?comps=1; https://www.transfermarkt.com/bruno-fernandes/elfmetertore/spieler/240306; https://www.aljazeera.com/amp/sports/2026/8/30/fernandes-hat-trick-fires-man-utd-in-seven-goal-thriller-with-ipswich; https://www.sportsmole.co.uk/football/man-utd/news/man-united-set-unique-premier-league-record-in-chaotic-villa-draw_608782.html; https://www.statmuse.com/fc/ask?q=erling+haaland+premier+league+career+penalty+goals",
    until: '2027-06-01',
    slots: [
      { name: "Alan Shearer", clue: "56 penalties" },
      { name: "Frank Lampard", clue: "43 penalties" },
      { name: "Mohamed Salah", clue: "35 penalties" },
      { name: "Harry Kane", clue: "33 penalties" },
      { name: "Steven Gerrard", clue: "32 penalties" },
      { name: "Bruno Fernandes", clue: "28 penalties" },
      { name: "Mark Noble", clue: "28 penalties" },
      { name: "Sergio Agüero", clue: "27 penalties" },
      { name: "Jamie Vardy", clue: "27 penalties" },
      { name: "Matt Le Tissier", clue: "25 penalties" },
    ],
    nearMax: 2,
    near: [
      { name: "Thierry Henry", note: "23 penalties, 2 short" },
      { name: "Wayne Rooney", note: "23 penalties, 2 short" },
      { name: "Erling Haaland", note: "21 penalties, 4 short" },
    ] },
  { id: 'french-league-titles', checked: '2026-10-14', kind: 'club', clueLabel: 'Titles',
    title: 'Most French league titles',
    note: 'Since 1932-33. Marseille’s 1993 title stripped; Lille from 1946. Level clubs: first there.',
    asOf: '2026-10-14',
    source: 'French Wikipedia palmarès by club (read 14 Oct 2026); Maxifoot, 13 May 2026; English Wikipedia list (rev. 1 Oct 2026)',
    until: '2027-03-15',
    slots: [
      { name: 'Paris Saint-Germain', clue: '14 titles' },
      { name: 'Saint-Étienne', clue: '10 titles' },
      { name: 'Marseille', clue: '9 titles' },
      { name: 'Nantes', clue: '8 titles' },
      { name: 'Monaco', clue: '8 titles' },
      { name: 'Lyon', clue: '7 titles' },
      { name: 'Reims', clue: '6 titles' },
      { name: 'Bordeaux', clue: '6 titles' },
      { name: 'Nice', clue: '4 titles' },
      { name: 'Lille', clue: '4 titles' },
    ],
    nearMax: 2,
    near: [
      { name: 'Sochaux', note: '2 titles, two short' },
      { name: 'Sète', note: '2 titles, two short' },
    ] },
  { id: 'premier-league-club-goals', checked: "2026-12-09", kind: 'club', clueLabel: 'Goals',
    title: 'Most Premier League goals (clubs)',
    note: "Every Premier League season from 1992-93, added up, to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/standings/_/league/ENG.1; https://www.skysports.com/premier-league-table; https://www.statmuse.com/fc/ask?q=premier+league+table+2026-27; All three tables list Coventry, Ipswich and Hull and no West Ham, Burnley or Wolves: West Ham relegated in 2025-26, so its totals are final; StatMuse all-time: Man United 2,431; Man City 2,024; Tottenham 2,017 (https://www.statmuse.com/fc/ask?q=most+goals+in+premier+league+history+by+team, https://www.statmuse.com/fc/ask?q=man+city+total+premier+league+goals+all+time, https://www.statmuse.com/fc/ask?q=tottenham+total+premier+league+goals+all+time)",
    until: '2027-06-01',
    slots: [
      { name: "Manchester United", clue: "2,431 goals" },
      { name: "Arsenal", clue: "2,357 goals" },
      { name: "Liverpool", clue: "2,352 goals" },
      { name: "Chelsea", clue: "2,237 goals" },
      { name: "Manchester City", clue: "2,024 goals" },
      { name: "Tottenham Hotspur", clue: "2,017 goals" },
      { name: "Everton", clue: "1,670 goals" },
      { name: "Newcastle United", clue: "1,669 goals" },
      { name: "Aston Villa", clue: "1,527 goals" },
      { name: "West Ham United", clue: "1,429 goals" },
    ],
    near: [
      { name: "Southampton", note: "1,140 goals, 289 short" },
      { name: "Blackburn Rovers", note: "927 goals, 502 short" },
      { name: "Leicester City", note: "904 goals, 525 short" },
    ] },
  { id: 'belgium-caps', checked: "2026-12-09", kind: 'player', clueLabel: 'Caps',
    title: 'Most Belgium caps (men)',
    note: "Belgium men’s caps on the RBFA’s count, to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.transfermarkt.com/belgium/rekordnationalspieler/verein/3382; https://espndeportes.espn.com/futbol/partido/_/juegoId/401861052 (25 Sep), /401861081 (28 Sep), /401861109 (2 Oct), /401861129 (5 Oct), /401861145 (12 Nov), /401861176 (15 Nov); https://en.wikipedia.org/w/index.php?title=Belgium_national_football_team&action=raw",
    until: '2027-06-01',
    slots: [
      { name: "Jan Vertonghen", clue: "157 caps" },
      { name: "Axel Witsel", clue: "140 caps" },
      { name: "Romelu Lukaku", clue: "135 caps" },
      { name: "Kevin De Bruyne", clue: "129 caps" },
      { name: "Toby Alderweireld", clue: "127 caps" },
      { name: "Eden Hazard", clue: "126 caps" },
      { name: "Thibaut Courtois", clue: "115 caps" },
      { name: "Dries Mertens", clue: "109 caps" },
      { name: "Jan Ceulemans", clue: "96 caps" },
      { name: "Youri Tielemans", clue: "95 caps" },
    ],
    near: [
      { name: "Timmy Simons", note: "94 caps, 1 short" },
      { name: "Vincent Kompany", note: "89 caps, 6 short" },
      { name: "Marouane Fellaini", note: "87 caps, 8 short" },
    ] },
  { id: 'croatia-caps', checked: "2026-12-09", kind: 'player', clueLabel: 'Caps',
    title: 'Most Croatia caps (men)',
    note: "Croatia men’s caps, to 9 December 2026. Ties go to whoever got there first.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.transfermarkt.com/croatia/rekordnationalspieler/verein/3556; https://espndeportes.espn.com/futbol/partido/_/juegoId/401861063 (26 Sep), /401861084 (29 Sep), /401861113 (3 Oct), /401861137 (6 Oct), /401861150 (12 Nov), /401861178 (15 Nov); https://karlobag.eu/en/sports/luka-modric-reaches-208-croatia-appearances-in-osijek-drawing-level-with-lionel-0vwkx/; https://hns.team/en/news/31403/modric-a-win-for-confidence-and-belief-that-we-can-be-even-better/; https://en.wikipedia.org/w/index.php?title=Croatia_national_football_team&action=raw",
    until: '2027-06-01',
    slots: [
      { name: "Luka Modrić", clue: "208 caps" },
      { name: "Ivan Perišić", clue: "163 caps" },
      { name: "Darijo Srna", clue: "134 caps" },
      { name: "Mateo Kovačić", clue: "123 caps" },
      { name: "Andrej Kramarić", clue: "119 caps" },
      { name: "Stipe Pletikosa", clue: "114 caps" },
      { name: "Ivan Rakitić", clue: "106 caps" },
      { name: "Josip Šimunić", clue: "105 caps" },
      { name: "Domagoj Vida", clue: "105 caps" },
      { name: "Ivica Olić", clue: "104 caps" },
    ],
    near: [
      { name: "Vedran Ćorluka", note: "103 caps, one short" },
      { name: "Dario Šimić", note: "100 caps, 4 short" },
      { name: "Marcelo Brozović", note: "99 caps, 5 short" },
    ] },
  { id: 'uruguay-caps', checked: "2026-12-09", kind: 'player', clueLabel: 'Caps',
    title: 'Most Uruguay caps (men)',
    note: "Uruguay men’s caps to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.transfermarkt.com/jose-maria-gimenez/nationalmannschaft/spieler/250845/verein_id/3449; https://www.jfa.jp/national_team/samuraiblue/20260924/schedule_result/pdf/m01_eng.pdf; https://espndeportes.espn.com/futbol/partido/_/juegoId/401914357 (6 Oct, started) and /401932215 (17 Nov, started); /401905195 (28 Sep) and /401930876 (13 Nov) unused sub; https://rsssf.org/miscellaneous/uru-jgimenez-intl.html; EFE via search, 14 Jun 2026: Giménez would reach 100 caps v Saudi Arabia (World Cup opener) if he played, i.e. 99 going into the World Cup; Transfermarkt's 102 less the three verified autumn caps = 99, so no World Cup cap (inferred); https://en.wikipedia.org/w/index.php?title=Uruguay_national_football_team&action=raw",
    until: '2027-06-01',
    slots: [
      { name: "Diego Godín", clue: "161 caps" },
      { name: "Luis Suárez", clue: "143 caps" },
      { name: "Fernando Muslera", clue: "137 caps" },
      { name: "Edinson Cavani", clue: "136 caps" },
      { name: "Maxi Pereira", clue: "125 caps" },
      { name: "Martín Cáceres", clue: "116 caps" },
      { name: "Diego Forlán", clue: "112 caps" },
      { name: "Cristian Rodríguez", clue: "110 caps" },
      { name: "José María Giménez", clue: "102 caps" },
      { name: "Diego Lugano", clue: "95 caps" },
    ],
    nearMax: 2,
    near: [
      { name: "Egidio Arévalo Rios", note: "90 caps, 5 short" },
      { name: "Diego Pérez", note: "89 caps, 6 short" },
    ] },

  // FIFTH BATCH (15 Oct 2026): CLUB LISTS for the Top 10 browser, so a fan
  // finds their own club's lists (Alex: three to five per big club). Not
  // scheduled as dailies: they are open in the browser from the day they ship.
  // Reports: ~/ball-iq-audit/2026-10-15/top10-clubs/ (research-*.md, then an
  // independent verify-*.md that tried to break each one). All worded "to the
  // end of 2025-26", so a goal this season cannot change them.
  { id: 'barcelona-la-liga-goals', club: 'barcelona', checked: '2026-10-15', until: '2027-06-01', kind: 'player',
    title: 'Barcelona’s La Liga goals',
    note: 'La Liga only, to the end of 2025-26, on BDFutbol’s count. Ties are listed alphabetically.',
    asOf: '2026-10-15',
    source: 'BDFutbol Barcelona league scorers (read 15 Oct 2026); Spanish Wikipedia and RSSSF agree on the ten and the cut',
    slots: [
      { name: 'Lionel Messi', clue: '474 goals' },
      { name: 'César Rodríguez', clue: '190 goals' },
      { name: 'Luis Suárez', born: 1987, clue: '147 goals' },
      { name: 'László Kubala', clue: '131 goals' },
      { name: 'Samuel Eto’o', clue: '108 goals' },
      { name: 'Mariano Martín', clue: '99 goals' },
      { name: 'Estanislau Basora', clue: '89 goals' },
      { name: 'Patrick Kluivert', clue: '89 goals' },
      { name: 'Rivaldo', clue: '86 goals' },
      { name: 'Josep Escolà', clue: '85 goals' },
    ],
    nearMax: 3,
    near: [
      { name: 'Hristo Stoichkov', note: '83 goals, 2 short' },
      { name: 'Robert Lewandowski', note: '83 goals, 2 short' },
      { name: 'Carles Rexach', note: '81 goals, 4 short' },
    ] },
  { id: 'real-madrid-la-liga-goals', club: 'real-madrid', checked: '2026-10-15', until: '2027-06-01', kind: 'player',
    title: 'Real Madrid’s La Liga goals',
    note: 'La Liga only, to the end of 2025-26, on BDFutbol’s count. Ties are listed alphabetically.',
    asOf: '2026-10-15',
    source: 'BDFutbol Real Madrid league scorers (read 15 Oct 2026); Spanish Wikipedia, RSSSF and Transfermarkt agree on the ten and the cut',
    slots: [
      { name: 'Cristiano Ronaldo', clue: '311 goals' },
      { name: 'Karim Benzema', clue: '238 goals' },
      { name: 'Raúl', clue: '228 goals' },
      { name: 'Alfredo Di Stéfano', clue: '216 goals' },
      { name: 'Santillana', clue: '186 goals' },
      { name: 'Hugo Sánchez', clue: '164 goals' },
      { name: 'Ferenc Puskás', clue: '156 goals' },
      { name: 'Paco Gento', clue: '127 goals' },
      { name: 'Emilio Butragueño', clue: '123 goals' },
      { name: 'Pirri', clue: '123 goals' },
    ],
    nearMax: 3,
    near: [
      { name: 'Amancio Amaro', note: '119 goals, 4 short' },
      { name: 'Pahiño', note: '109 goals, 14 short' },
      { name: 'Gonzalo Higuaín', note: '107 goals, 16 short' },
    ] },
  { id: 'manchester-city-appearances', club: 'manchester-city', checked: '2026-10-15', until: '2027-06-01', kind: 'player',
    title: 'Most Manchester City appearances',
    note: 'All competitions, to the end of 2025-26, on the club’s all-time list (mancity.com, 2026).',
    asOf: '2026-10-15',
    source: 'mancity.com articles of 26 May and 5 Oct 2026 (Bernardo Silva 460, 8th; Paul Power 445, 10th); StatCity, Soccerbase and Wikipedia agree. The club’s Legends pages use a lower count: not used.',
    slots: [
      { name: 'Alan Oakes', clue: '680 games' },
      { name: 'Joe Corrigan', clue: '603 games' },
      { name: 'Mike Doyle', clue: '570 games' },
      { name: 'Bert Trautmann', clue: '545 games' },
      { name: 'Colin Bell', born: 1946, clue: '501 games' },
      { name: 'Eric Brook', clue: '493 games' },
      { name: 'Tommy Booth', clue: '491 games' },
      { name: 'Bernardo Silva', clue: '460 games' },
      { name: 'Mike Summerbee', clue: '452 games' },
      { name: 'Paul Power', clue: '445 games' },
    ],
    nearMax: 3,
    near: [
      { name: 'Willie Donachie', note: '436 games, 9 short' },
      { name: 'David Silva', note: '436 games, 9 short' },
      { name: 'Kevin De Bruyne', note: '422 games, 23 short' },
    ] },
  { id: 'manchester-city-premier-league-goals', club: 'manchester-city', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'City’s Premier League goals',
    note: "Premier League only, to 9 December 2026. Ties are listed alphabetically.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/team/stats/_/id/382/league/ENG.1; https://www.statmuse.com/fc/ask?q=erling+haaland+premier+league+career+goals+by+season; https://www.si.com/soccer/erling-haaland-insane-goal-milestones-victory-leeds; https://www.timeslive.co.za/sport/soccer/2026-12-06-defensive-gremlins-strike-again-to-frustrate-man-city/; https://www.statmuse.com/fc/ask?q=phil+foden+premier+league+career+goals+by+season; https://www.beinsports.com/en-au/football/laliga/articles-video/bernardo-silva-finalises-real-madrid-move-2026-06-17",
    slots: [
      { name: "Sergio Agüero", clue: "184 goals" },
      { name: "Erling Haaland", clue: "124 goals" },
      { name: "Raheem Sterling", clue: "91 goals" },
      { name: "Kevin De Bruyne", clue: "72 goals" },
      { name: "Phil Foden", clue: "69 goals" },
      { name: "Yaya Touré", clue: "62 goals" },
      { name: "David Silva", clue: "60 goals" },
      { name: "Gabriel Jesus", clue: "58 goals" },
      { name: "Carlos Tevez", clue: "58 goals" },
      { name: "Edin Džeko", clue: "50 goals" },
    ],
    nearMax: 3,
    near: [
      { name: "İlkay Gündoğan", note: "45 goals, 5 short" },
      { name: "Bernardo Silva", note: "45 goals, 5 short" },
      { name: "Riyad Mahrez", note: "43 goals, 7 short" },
    ] },
  { id: 'manchester-united-premier-league-goals', club: 'manchester-united', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'United’s Premier League goals',
    note: "Premier League only, to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/team/stats/_/id/360/league/ENG.1; https://www.statmuse.com/fc/ask?q=bruno+fernandes+premier+league+career+goals+by+season",
    slots: [
      { name: "Wayne Rooney", clue: "183 goals" },
      { name: "Ryan Giggs", clue: "109 goals" },
      { name: "Paul Scholes", clue: "107 goals" },
      { name: "Cristiano Ronaldo", clue: "103 goals" },
      { name: "Ruud van Nistelrooy", clue: "95 goals" },
      { name: "Andy Cole", clue: "93 goals" },
      { name: "Ole Gunnar Solskjær", clue: "91 goals" },
      { name: "Marcus Rashford", clue: "87 goals" },
      { name: "Bruno Fernandes", clue: "76 goals" },
      { name: "Eric Cantona", clue: "64 goals" },
    ],
    nearMax: 2,
    near: [
      { name: "Anthony Martial", note: "63 goals, 1 short" },
      { name: "David Beckham", note: "62 goals, 2 short" },
    ] },
  { id: 'manchester-united-premier-league-appearances', club: 'manchester-united', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'United’s Premier League games',
    note: "Premier League only, subs included, to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/team/stats/_/id/360/league/ENG.1; https://www.statmuse.com/fc/ask?q=marcus+rashford+total+premier+league+appearances+for+man+united",
    slots: [
      { name: "Ryan Giggs", clue: "632 games" },
      { name: "Paul Scholes", clue: "499 games" },
      { name: "David de Gea", clue: "415 games" },
      { name: "Gary Neville", clue: "400 games" },
      { name: "Wayne Rooney", clue: "393 games" },
      { name: "Roy Keane", clue: "326 games" },
      { name: "Michael Carrick", clue: "316 games" },
      { name: "Rio Ferdinand", clue: "312 games" },
      { name: "Denis Irwin", clue: "296 games" },
      { name: "Marcus Rashford", clue: "293 games" },
    ],
    nearMax: 3,
    near: [
      { name: "Patrice Evra", note: "273 games, 20 short" },
      { name: "Nicky Butt", note: "270 games, 23 short" },
      { name: "David Beckham", note: "265 games, 28 short" },
    ] },
  { id: 'liverpool-premier-league-goals', club: 'liverpool', checked: '2026-10-15', until: '2027-06-01', kind: 'player',
    title: 'Liverpool’s Premier League goals',
    note: 'Premier League only, to the end of 2025-26.',
    asOf: '2026-10-15',
    source: 'Premier League stats feed by club (read 15 Oct 2026); Transfermarkt, 11v11 and LFChistory agree on the ten and the cut',
    slots: [
      { name: 'Mohamed Salah', clue: '191 goals' },
      { name: 'Robbie Fowler', clue: '128 goals' },
      { name: 'Steven Gerrard', clue: '120 goals' },
      { name: 'Michael Owen', clue: '118 goals' },
      { name: 'Sadio Mané', clue: '90 goals' },
      { name: 'Roberto Firmino', clue: '82 goals' },
      { name: 'Luis Suárez', born: 1987, clue: '69 goals' },
      { name: 'Fernando Torres', clue: '65 goals' },
      { name: 'Dirk Kuyt', clue: '51 goals' },
      { name: 'Daniel Sturridge', clue: '50 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Diogo Jota', note: '47 goals, 3 short' },
      { name: 'Ian Rush', note: '45 goals, 5 short' },
    ] },
  { id: 'liverpool-premier-league-appearances', club: 'liverpool', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'Liverpool’s Premier League games',
    note: "Premier League only, subs included, to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/team/stats/_/id/364/league/ENG.1; https://www.statmuse.com/fc/ask?q=virgil+van+dijk+premier+league+games+for+liverpool+by+season; https://www.lfchistory.net/players/1330; https://www.aljazeera.com/sports/2026/8/6/mohamed-salah-signs-two-year-deal-with-trabzonspor-after-liverpool-exit; https://global.espn.com/football/story/_/id/48908484/andy-robertson-tottenham-free-transfer-liverpool",
    slots: [
      { name: "Jamie Carragher", clue: "508 games" },
      { name: "Steven Gerrard", clue: "504 games" },
      { name: "Jordan Henderson", clue: "360 games" },
      { name: "Sami Hyypiä", clue: "318 games" },
      { name: "Mohamed Salah", clue: "315 games" },
      { name: "Virgil van Dijk", clue: "286 games" },
      { name: "Pepe Reina", clue: "285 games" },
      { name: "Andy Robertson", clue: "275 games" },
      { name: "Alisson Becker", clue: "269 games" },
      { name: "Robbie Fowler", clue: "266 games" },
    ],
    nearMax: 3,
    near: [
      { name: "Trent Alexander-Arnold", note: "259 games, 7 short" },
      { name: "Roberto Firmino", note: "256 games, 10 short" },
      { name: "Lucas Leiva", note: "247 games, 19 short" },
    ] },
  { id: 'arsenal-premier-league-goals', club: 'arsenal', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'Arsenal’s Premier League goals',
    note: "Premier League only, to 9 December 2026. Ties are listed alphabetically.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/team/stats/_/id/359/league/ENG.1; https://www.statmuse.com/fc/ask?q=bukayo+saka+premier+league+career+goals",
    slots: [
      { name: "Thierry Henry", clue: "175 goals" },
      { name: "Ian Wright", clue: "104 goals" },
      { name: "Robin van Persie", clue: "96 goals" },
      { name: "Dennis Bergkamp", clue: "87 goals" },
      { name: "Olivier Giroud", clue: "73 goals" },
      { name: "Pierre-Emerick Aubameyang", clue: "68 goals" },
      { name: "Theo Walcott", clue: "65 goals" },
      { name: "Bukayo Saka", clue: "63 goals" },
      { name: "Robert Pires", clue: "62 goals" },
      { name: "Alexis Sánchez", clue: "60 goals" },
    ],
    nearMax: 1,
    near: [
      { name: "Alexandre Lacazette", note: "54 goals, 6 short" },
    ] },
  { id: 'arsenal-premier-league-appearances', club: 'arsenal', checked: '2026-10-15', until: '2027-06-01', kind: 'player',
    title: 'Arsenal’s Premier League games',
    note: 'Premier League only, subs included, to the end of 2025-26. Ties are listed alphabetically.',
    asOf: '2026-10-15',
    source: 'Premier League stats feed by club (read 15 Oct 2026); Transfermarkt, 11v11 and Wikipedia season tables agree',
    slots: [
      { name: 'Ray Parlour', clue: '333 games' },
      { name: 'David Seaman', clue: '325 games' },
      { name: 'Dennis Bergkamp', clue: '315 games' },
      { name: 'Martin Keown', clue: '310 games' },
      { name: 'Lee Dixon', clue: '305 games' },
      { name: 'Patrick Vieira', clue: '279 games' },
      { name: 'Theo Walcott', clue: '270 games' },
      { name: 'Nigel Winterburn', clue: '270 games' },
      { name: 'Aaron Ramsey', born: 1990, clue: '262 games' },
      { name: 'Thierry Henry', clue: '258 games' },
    ],
    nearMax: 2,
    near: [
      { name: 'Tony Adams', note: '255 games, 3 short' },
      { name: 'Laurent Koscielny', note: '255 games, 3 short' },
    ] },
  { id: 'chelsea-premier-league-goals', club: 'chelsea', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'Chelsea’s Premier League goals',
    note: "Premier League only, to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/team/stats/_/id/363/league/ENG.1; https://www.statmuse.com/fc/ask?q=cole+palmer+premier+league+goals+for+chelsea+by+season",
    slots: [
      { name: "Frank Lampard", clue: "147 goals" },
      { name: "Didier Drogba", clue: "104 goals" },
      { name: "Eden Hazard", clue: "85 goals" },
      { name: "Jimmy Floyd Hasselbaink", clue: "69 goals" },
      { name: "Gianfranco Zola", clue: "59 goals" },
      { name: "Eiður Guðjohnsen", clue: "54 goals" },
      { name: "Diego Costa", clue: "52 goals" },
      { name: "Cole Palmer", clue: "50 goals" },
      { name: "John Terry", clue: "41 goals" },
      { name: "Nicolas Anelka", clue: "38 goals" },
    ],
    nearMax: 1,
    near: [
      { name: "Willian", note: "37 goals, 1 short" },
    ] },
  { id: 'chelsea-premier-league-appearances', club: 'chelsea', checked: '2026-10-15', until: '2027-06-01', kind: 'player',
    title: 'Chelsea’s Premier League games',
    note: 'Premier League only, subs included, to the end of 2025-26. Ties are listed alphabetically.',
    asOf: '2026-10-15',
    source: 'Premier League stats feed by club (read 15 Oct 2026); Transfermarkt, 11v11, StatMuse and Wikipedia agree',
    slots: [
      { name: 'John Terry', clue: '492 games' },
      { name: 'Frank Lampard', clue: '429 games' },
      { name: 'César Azpilicueta', clue: '349 games' },
      { name: 'Petr Čech', clue: '333 games' },
      { name: 'Branislav Ivanović', clue: '261 games' },
      { name: 'Dennis Wise', clue: '261 games' },
      { name: 'Didier Drogba', clue: '254 games' },
      { name: 'Mikel John Obi', clue: '249 games' },
      { name: 'Eden Hazard', clue: '245 games' },
      { name: 'Willian', born: 1988, clue: '234 games' },
    ],
    nearMax: 3,
    near: [
      { name: 'Ashley Cole', note: '229 games, 5 short' },
      { name: 'Gianfranco Zola', note: '229 games, 5 short' },
      { name: 'Gary Cahill', note: '191 games, 43 short' },
    ] },
  { id: 'tottenham-premier-league-goals', club: 'tottenham', checked: '2026-10-15', until: '2027-06-01', kind: 'player',
    title: 'Spurs’ Premier League goals',
    note: 'Premier League only, to the end of 2025-26. Ties are listed alphabetically.',
    asOf: '2026-10-15',
    source: 'Premier League stats feed by club (read 15 Oct 2026); Transfermarkt, 11v11, THFCDB and StatMuse agree on the ten and the cut',
    slots: [
      { name: 'Harry Kane', clue: '213 goals' },
      { name: 'Son Heung-min', clue: '127 goals' },
      { name: 'Teddy Sheringham', clue: '97 goals' },
      { name: 'Jermain Defoe', clue: '91 goals' },
      { name: 'Robbie Keane', clue: '91 goals' },
      { name: 'Gareth Bale', clue: '53 goals' },
      { name: 'Dele Alli', clue: '51 goals' },
      { name: 'Christian Eriksen', clue: '51 goals' },
      { name: 'Chris Armstrong', born: 1971, clue: '48 goals' },
      { name: 'Steffen Iversen', clue: '36 goals' },
    ],
    nearMax: 1,
    near: [
      { name: 'Emmanuel Adebayor', note: '35 goals, 1 short' },
    ] },
  { id: 'tottenham-premier-league-appearances', club: 'tottenham', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'Spurs’ Premier League games',
    note: "Premier League only, subs included, to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/team/stats/_/id/367/league/ENG.1; https://www.statmuse.com/fc/ask?q=ben+davies+total+premier+league+appearances+for+tottenham",
    slots: [
      { name: "Hugo Lloris", clue: "361 games" },
      { name: "Son Heung-min", clue: "333 games" },
      { name: "Harry Kane", clue: "317 games" },
      { name: "Darren Anderton", clue: "299 games" },
      { name: "Jermain Defoe", clue: "276 games" },
      { name: "Eric Dier", clue: "274 games" },
      { name: "Ledley King", clue: "268 games" },
      { name: "Aaron Lennon", clue: "266 games" },
      { name: "Sol Campbell", clue: "255 games" },
      { name: "Ben Davies", clue: "247 games" },
    ],
    nearMax: 2,
    near: [
      { name: "Ian Walker", note: "240 games, 7 short" },
      { name: "Robbie Keane", note: "238 games, 9 short" },
    ] },
  { id: 'newcastle-premier-league-goals', club: 'newcastle', checked: '2026-10-15', until: '2027-06-01', kind: 'player',
    title: 'Newcastle’s Premier League goals',
    note: 'Premier League only, to the end of 2025-26. Ties are listed alphabetically.',
    asOf: '2026-10-15',
    source: 'Premier League stats feed by club (read 15 Oct 2026); Transfermarkt, 11v11 and Wikipedia season pages agree on the ten and the cut',
    slots: [
      { name: 'Alan Shearer', clue: '148 goals' },
      { name: 'Alexander Isak', clue: '54 goals' },
      { name: 'Callum Wilson', born: 1992, clue: '47 goals' },
      { name: 'Peter Beardsley', clue: '46 goals' },
      { name: 'Shola Ameobi', clue: '43 goals' },
      { name: 'Andy Cole', clue: '43 goals' },
      { name: 'Les Ferdinand', clue: '41 goals' },
      { name: 'Papiss Cissé', clue: '37 goals' },
      { name: 'Nolberto Solano', clue: '37 goals' },
      { name: 'Rob Lee', clue: '34 goals' },
    ],
    nearMax: 3,
    near: [
      { name: 'Ayoze Pérez', note: '33 goals, 1 short' },
      { name: 'Bruno Guimarães', note: '30 goals, 4 short' },
      { name: 'Demba Ba', note: '29 goals, 5 short' },
    ] },
  { id: 'newcastle-premier-league-appearances', club: 'newcastle', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'Newcastle’s Premier League games',
    note: "Premier League only, subs included, to 9 December 2026. Ties are listed alphabetically.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/team/stats/_/id/361/league/ENG.1; https://www.statmuse.com/fc/ask?q=jacob+murphy+total+premier+league+appearances+for+newcastle; https://www.statmuse.com/fc/ask?q=joelinton+total+premier+league+appearances+for+newcastle; https://www.statmuse.com/fc/ask?q=fabian+schar+total+premier+league+appearances+for+newcastle",
    slots: [
      { name: "Shay Given", clue: "354 games" },
      { name: "Alan Shearer", clue: "303 games" },
      { name: "Shola Ameobi", clue: "294 games" },
      { name: "Rob Lee", clue: "267 games" },
      { name: "Jacob Murphy", clue: "231 games" },
      { name: "Nolberto Solano", clue: "230 games" },
      { name: "Joelinton", clue: "217 games" },
      { name: "Fabian Schär", clue: "216 games" },
      { name: "Gary Speed", clue: "213 games" },
      { name: "Fabricio Coloccini", clue: "211 games" },
    ],
    nearMax: 3,
    near: [
      { name: "Aaron Hughes", note: "205 games, 6 short" },
      { name: "Steven Taylor", note: "194 games, 17 short" },
      { name: "Kieron Dyer", note: "190 games, 21 short" },
    ] },
  { id: 'tottenham-appearances', club: 'tottenham', checked: '2026-10-15', until: '2027-06-01', kind: 'player',
    title: 'Most Tottenham appearances',
    note: 'Since Spurs joined the Football League in 1908, on the club’s own count.',
    asOf: '2026-10-15',
    source: 'Tottenham Hotspur official records (read 9 and 15 Oct 2026); Topspurs and 11v11 agree on the ten and the cut',
    slots: [
      { name: 'Steve Perryman', clue: '854 games' },
      { name: 'Gary Mabbutt', clue: '611 games' },
      { name: 'Pat Jennings', clue: '590 games' },
      { name: 'Cyril Knowles', clue: '506 games' },
      { name: 'Glenn Hoddle', clue: '490 games' },
      { name: 'Son Heung-min', clue: '454 games' },
      { name: 'Ted Ditchburn', clue: '452 games' },
      { name: 'Hugo Lloris', clue: '447 games' },
      { name: 'Alan Gilzean', clue: '439 games' },
      { name: 'Jimmy Dimmock', clue: '438 games' },
    ],
    nearMax: 3,
    near: [
      { name: 'Harry Kane', note: '435 games, 3 short' },
      { name: 'Phil Beal', note: '420 games, 18 short' },
      { name: 'John Pratt', note: '415 games, 23 short' },
    ] },
  { id: 'newcastle-top-scorers', club: 'newcastle', checked: '2026-10-15', until: '2027-06-01', kind: 'player',
    title: 'Newcastle’s top scorers',
    note: 'League and cup goals, club records, to the end of 2025-26. Ties are listed alphabetically.',
    asOf: '2026-10-15',
    source: 'Newcastle United club records (archived 29 May 2024); 11v11 and toon1892 agree on the ten and the cut (read 9 and 15 Oct 2026)',
    slots: [
      { name: 'Alan Shearer', clue: '206 goals' },
      { name: 'Jackie Milburn', born: 1924, clue: '200 goals' },
      { name: 'Len White', clue: '153 goals' },
      { name: 'Hughie Gallacher', clue: '143 goals' },
      { name: 'Malcolm Macdonald', clue: '121 goals' },
      { name: 'Peter Beardsley', clue: '119 goals' },
      { name: 'Tommy McDonald', born: 1895, clue: '113 goals' },
      { name: 'Bobby Mitchell', born: 1924, clue: '113 goals' },
      { name: 'Neil Harris', born: 1894, clue: '101 goals' },
      { name: 'Pop Robson', clue: '97 goals' },
    ],
    // On the club's own count (the list's authority); 11v11 has both on 91.
    nearMax: 2,
    near: [
      { name: 'Albert Shepherd', note: '92 goals, 5 short' },
      { name: 'Jock Rutherford', note: '92 goals, 5 short' },
    ] },

  // ── December batch, added 16 Oct 2026 ──────────────────────────────────────
  // Every list is a closed snapshot (a finished season, a past tournament, a
  // published edition), researched from two independent sources and then
  // re-derived by a second checker told to break it. Reports and every URL read:
  // ~/ball-iq-audit/2026-10-16/top10-december/ (research-*.md, verify-*.md,
  // sources.md). Ties inside a ten are ordered alphabetically unless the note
  // says otherwise; the game accepts tied names in either slot's order anyway.

  // The 2027 edition is due in late January 2027 (Deloitte's pattern, not an
  // announced date), so it expires mid-January to be safe.
  { id: 'money-league-2026', checked: '2026-10-16', until: '2027-01-15', kind: 'club',
    title: 'Deloitte Money League 2026',
    note: 'Club revenue in 2024-25, in euros, as Deloitte published it on 22 January 2026.',
    asOf: '2026-10-16',
    source: 'Deloitte Football Money League 2026 (22 Jan 2026: order 1-20, rounded figures); GOAL, Borsa e Finanza and Wikipedia print the same one-decimal figures; ESPN the same order',
    slots: [
      { name: 'Real Madrid', clue: '1,161m euros' },
      { name: 'Barcelona', clue: '974.8m euros' },
      { name: 'Bayern Munich', clue: '860.6m euros' },
      { name: 'Paris Saint-Germain', clue: '837m euros' },
      { name: 'Liverpool', clue: '836.1m euros' },
      { name: 'Manchester City', clue: '829.3m euros' },
      { name: 'Arsenal', clue: '821.7m euros' },
      { name: 'Manchester United', clue: '793.1m euros' },
      { name: 'Tottenham Hotspur', clue: '672.6m euros' },
      { name: 'Chelsea', clue: '584.1m euros' },
    ],
    near: [
      { name: 'Inter Milan', note: '537.5m euros, 46.6m short' },
      { name: 'Borussia Dortmund', note: '531.3m euros, 52.8m short' },
      { name: 'Atlético Madrid', note: '454.5m euros, 129.6m short' },
    ] },
  { id: 'premier-league-2025-26-club-goals', checked: '2026-10-16', until: '2027-12-31', kind: 'club',
    title: 'Premier League goals, 2025-26',
    note: 'Goals scored by each club in the 2025-26 Premier League. Level clubs alphabetically.',
    asOf: '2026-10-16',
    source: 'Wikipedia 2025-26 Premier League final table; ESPN 2025-26 standings; Transfermarkt table: all twenty clubs agree',
    slots: [
      { name: 'Manchester City', clue: '77 goals' },
      { name: 'Arsenal', clue: '71 goals' },
      { name: 'Manchester United', clue: '69 goals' },
      { name: 'Liverpool', clue: '63 goals' },
      { name: 'Bournemouth', clue: '58 goals' },
      { name: 'Chelsea', clue: '58 goals' },
      { name: 'Aston Villa', clue: '56 goals' },
      { name: 'Brentford', clue: '55 goals' },
      { name: 'Newcastle United', clue: '53 goals' },
      { name: 'Brighton & Hove Albion', clue: '52 goals' },
    ],
    near: [
      { name: 'Leeds United', note: '49 goals, 3 short' },
      { name: 'Nottingham Forest', note: '48 goals, 4 short' },
      { name: 'Tottenham Hotspur', note: '48 goals, 4 short' },
    ] },
  // The 2026 ranking is closed (UEFA's feed: last update 3 Jul 2026, no club
  // still playing in 2025-26). UEFA.com's default view is now the live 2027
  // ranking, which is not this list.
  { id: 'uefa-club-coefficients-2026', checked: '2026-10-16', until: '2027-12-31', kind: 'club',
    title: 'UEFA club coefficients, 2026',
    note: 'UEFA’s five-year club ranking at the end of 2025-26 (2021-22 to 2025-26), in points.',
    asOf: '2026-10-16',
    source: 'UEFA coefficients feed, men’s clubs, season 2026 (comp.uefa.com, final 3 Jul 2026); Bert Kassies, UEFA 5-year club ranking 2026 (kassiesa.net): identical to three decimals',
    slots: [
      { name: 'Bayern Munich', clue: '147.500 points' },
      { name: 'Real Madrid', clue: '144.500 points' },
      { name: 'Paris Saint-Germain', clue: '132.000 points' },
      { name: 'Liverpool', clue: '130.000 points' },
      { name: 'Inter Milan', clue: '127.000 points' },
      { name: 'Manchester City', clue: '125.500 points' },
      { name: 'Arsenal', clue: '119.000 points' },
      { name: 'Barcelona', clue: '113.250 points' },
      { name: 'Bayer Leverkusen', clue: '105.000 points' },
      { name: 'Atlético Madrid', clue: '104.750 points' },
    ],
    near: [
      { name: 'Borussia Dortmund', note: '100.750 points, 4 short' },
      { name: 'Chelsea', note: '99.250 points, 5.5 short' },
      { name: 'Roma', note: '97.750 points, 7 short' },
    ] },
  // UEFA merges West Germany into Germany, the Soviet Union and CIS into
  // Russia, Czechoslovakia into the Czech Republic. Transfermarkt does not, and
  // on its split Denmark is tenth instead of Russia: hence the note, and the
  // old names accepted for this list. No Euro match before June 2028.
  { id: 'euro-matches-won', checked: '2026-10-16', until: '2028-06-01', kind: 'nation',
    title: 'Most Euro matches won',
    note: 'Euros 1960 to 2024, UEFA’s count: Russia includes the USSR, Czech Republic Czechoslovakia.',
    asOf: '2026-10-16',
    source: 'UEFA all-time EURO table (14 Jul 2024); Wikipedia EURO records, overall team records; all 388 final-tournament matches tallied from a match-by-match dataset; RSSSF to 2008 plus 2012-2024',
    also: { 'Russia': ['Soviet Union'], 'Czech Republic': ['Czechoslovakia'] },
    slots: [
      { name: 'Germany', clue: '30 wins' },
      { name: 'Spain', clue: '28 wins' },
      { name: 'France', clue: '23 wins' },
      { name: 'Netherlands', clue: '23 wins' },
      { name: 'Italy', clue: '22 wins' },
      { name: 'Portugal', clue: '21 wins' },
      { name: 'England', clue: '18 wins' },
      { name: 'Czech Republic', clue: '15 wins' },
      { name: 'Russia', clue: '13 wins' },
      { name: 'Belgium', clue: '12 wins' },
    ],
    near: [
      { name: 'Denmark', note: '10 wins, 2 short' },
      { name: 'Croatia', note: '9 wins, 3 short' },
    ] },
  // The release of 20 July 2026 (FIFA's dateId FRS_Male_Football_20260611);
  // the next was 7 October. Wikipedia's data module has Spain 1995.98, a typo:
  // FIFA and two news copies print 1995.88.
  { id: 'fifa-ranking-july-2026', checked: '2026-10-16', until: '2027-12-31', kind: 'nation',
    title: 'FIFA ranking after the World Cup',
    note: 'The men’s FIFA world ranking of 20 July 2026, the first after the 2026 World Cup.',
    asOf: '2026-10-16',
    source: 'FIFA men’s ranking, release of 20 July 2026 (inside.fifa.com); Wikipedia FIFA World Rankings data module (rev 20 Jul 2026); The Gazette and MLSsoccer.com copies',
    slots: [
      { name: 'Spain', clue: '1995.88 points' },
      { name: 'Argentina', clue: '1970.37 points' },
      { name: 'France', clue: '1948.97 points' },
      { name: 'England', clue: '1922.83 points' },
      { name: 'Brazil', clue: '1804.92 points' },
      { name: 'Morocco', clue: '1803.99 points' },
      { name: 'Portugal', clue: '1787.85 points' },
      { name: 'Belgium', clue: '1778.36 points' },
      { name: 'Netherlands', clue: '1775.54 points' },
      { name: 'Mexico', clue: '1754.30 points' },
    ],
    near: [
      { name: 'Colombia', note: '1739.89 points, 14.41 short' },
      { name: 'Germany', note: '1726.22 points, 28.08 short' },
      { name: 'Croatia', note: '1723.05 points, 31.25 short' },
    ] },
  // RSSSF also counts the 1967 qualifying round and two play-offs (Chile 68,
  // Paraguay 65); Wikipedia has Argentina 132 and Colombia 53. Same ten, same
  // order, same cut on all three: the numbers shown are CONMEBOL's.
  { id: 'copa-america-matches-won', checked: '2026-10-16', until: '2028-06-01', kind: 'nation',
    title: 'Most Copa América matches won',
    note: 'Copa América 1916 to 2024, on CONMEBOL’s count. Guest nations included.',
    asOf: '2026-10-16',
    source: 'CONMEBOL Copa América all-time standings (copaamerica.com, 15 Aug 2024); RSSSF Copa América 1916-2024 all-time rankings; Wikipedia Copa América records',
    slots: [
      { name: 'Argentina', clue: '133 wins' },
      { name: 'Uruguay', clue: '115 wins' },
      { name: 'Brazil', clue: '109 wins' },
      { name: 'Chile', clue: '67 wins' },
      { name: 'Paraguay', clue: '64 wins' },
      { name: 'Peru', clue: '58 wins' },
      { name: 'Colombia', clue: '51 wins' },
      { name: 'Bolivia', clue: '20 wins' },
      { name: 'Mexico', clue: '20 wins' },
      { name: 'Ecuador', clue: '17 wins' },
    ],
    near: [
      { name: 'Venezuela', note: '11 wins, 6 short' },
    ] },
  // The year list for 31 December. The tournament is over: nothing can change.
  { id: 'world-cup-2026-top-scorers', checked: '2026-10-16', until: '2030-06-08', kind: 'player',
    title: 'Top scorers at the 2026 World Cup',
    note: 'Goals at the 2026 World Cup only. Level players alphabetically.',
    asOf: '2026-10-16',
    source: 'Wikipedia 2026 World Cup goalscorer data (all 104 matches, 308 goals); ESPN tournament statistics; Transfermarkt; Al Jazeera, 21 Jul 2026',
    slots: [
      { name: 'Kylian Mbappé', clue: '10 goals' },
      { name: 'Lionel Messi', clue: '8 goals' },
      { name: 'Jude Bellingham', clue: '7 goals' },
      { name: 'Erling Haaland', clue: '7 goals' },
      { name: 'Ousmane Dembélé', clue: '6 goals' },
      { name: 'Harry Kane', clue: '6 goals' },
      { name: 'Mikel Oyarzabal', clue: '5 goals' },
      { name: 'Julián Quiñones', clue: '4 goals' },
      { name: 'Ismaïla Sarr', clue: '4 goals' },
      { name: 'Vinícius Júnior', clue: '4 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Cristiano Ronaldo', note: '3 goals, 1 short' },
      { name: 'Bukayo Saka', note: '3 goals, 1 short' },
    ] },
  { id: 'premier-league-2025-26-top-scorers', checked: '2026-10-16', until: '2027-12-31', kind: 'player',
    title: 'Premier League top scorers 2025-26',
    note: 'League goals in the 2025-26 Premier League. Level players alphabetically.',
    asOf: '2026-10-16',
    source: 'Wikipedia 2025-26 Premier League top scorers (citing premierleague.com); ESPN scoring stats 2025-26; Transfermarkt top scorers 2025/26',
    slots: [
      { name: 'Erling Haaland', clue: '27 goals' },
      { name: 'Igor Thiago', clue: '22 goals' },
      { name: 'Antoine Semenyo', clue: '17 goals' },
      { name: 'Ollie Watkins', clue: '16 goals' },
      { name: 'Morgan Gibbs-White', clue: '15 goals' },
      { name: 'João Pedro', born: 2001, clue: '15 goals' },
      { name: 'Dominic Calvert-Lewin', clue: '14 goals' },
      { name: 'Viktor Gyökeres', clue: '14 goals' },
      { name: 'Eli Junior Kroupi', clue: '13 goals' },
      { name: 'Danny Welbeck', clue: '13 goals' },
    ],
    nearMax: 1,
    near: [
      { name: 'Jean-Philippe Mateta', note: '12 goals, 1 short' },
    ] },
  { id: 'la-liga-2025-26-top-scorers', checked: '2026-10-16', until: '2027-12-31', kind: 'player',
    title: 'La Liga top scorers 2025-26',
    note: 'League goals in 2025-26 (the Pichichi and LaLiga agree). Level players alphabetically.',
    asOf: '2026-10-16',
    source: 'Marca Pichichi table (24 May 2026); LaLiga official scorers 2025/26; ESPN and BeSoccer agree',
    slots: [
      { name: 'Kylian Mbappé', clue: '25 goals' },
      { name: 'Vedat Muriqi', clue: '23 goals' },
      { name: 'Ante Budimir', clue: '17 goals' },
      { name: 'Ferran Torres', clue: '16 goals' },
      { name: 'Lamine Yamal', clue: '16 goals' },
      { name: 'Vinícius Júnior', clue: '16 goals' },
      { name: 'Mikel Oyarzabal', clue: '15 goals' },
      { name: 'Borja Iglesias', clue: '14 goals' },
      { name: 'Robert Lewandowski', clue: '14 goals' },
      { name: 'Toni Martínez', born: 1997, clue: '14 goals' },
    ],
    near: [
      { name: 'Georges Mikautadze', note: '13 goals, 1 short' },
      { name: 'Raphinha', note: '13 goals, 1 short' },
      { name: 'Alexander Sørloth', note: '13 goals, 1 short' },
    ] },
  // RSSSF's record page is frozen at Brazil v Scotland, 24 Jun 2026, the
  // boundary. On live numbers Christie (74) is in and Boyd out, so the wording
  // must stay "at the end of the 2026 World Cup". Transfermarkt has Fletcher 81.
  { id: 'scotland-caps', checked: "2026-12-09", until: '2027-12-31', kind: 'player',
    title: 'Most Scotland caps (men)',
    note: "Scotland men’s caps, to 9 December 2026. Ties go to whoever got there first.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.transfermarkt.com/scotland/rekordnationalspieler/verein/3380; https://espndeportes.espn.com/futbol/partido/_/juegoId/401861057 (26 Sep), /401861091 (29 Sep), /401861116 (3 Oct), /401861143 (6 Oct), /401861161 (13 Nov), and ESPN line-up of 16 Nov (event 401861186); https://www.irishnews.com/sport/soccer/scotland-suffer-heavy-defeat-in-switzerland-as-andy-robertson-breaks-caps-record-JJVW3WYAFZPCTJUSOK3JHY2R6U/; https://readastonvilla.com/2026/09/26/john-mcginn-closes-in-on-90-scotland-caps-nations-league-slovenia/; https://en.wikipedia.org/w/index.php?title=Scotland_national_football_team&action=raw",
    slots: [
      { name: "Andy Robertson", clue: "103 caps" },
      { name: "Kenny Dalglish", clue: "102 caps" },
      { name: "John McGinn", clue: "95 caps" },
      { name: "Jim Leighton", clue: "91 caps" },
      { name: "Craig Gordon", clue: "84 caps" },
      { name: "Darren Fletcher", clue: "80 caps" },
      { name: "Alex McLeish", clue: "77 caps" },
      { name: "Paul McStay", born: 1964, clue: "76 caps" },
      { name: "Ryan Christie", clue: "76 caps" },
      { name: "Scott McTominay", clue: "75 caps" },
    ],
    nearMax: 2,
    near: [
      { name: "Tom Boyd", born: 1965, note: "72 caps, 3 short" },
      { name: "Grant Hanley", note: "70 caps, 5 short" },
    ] },
  // All ten are retired; the nearest active player, Séamus Coleman, has 81.
  // Transfermarkt is one off for Staunton, Quinn, McGeady and Cascarino; RSSSF
  // and Wikipedia agree on every number shown.
  { id: 'ireland-caps', checked: '2026-10-16', until: '2027-06-01', kind: 'player',
    title: 'Most Republic of Ireland caps',
    note: 'Republic of Ireland men’s caps to 16 October 2026. Ties go to whoever got there first.',
    asOf: '2026-10-16',
    source: 'RSSSF Republic of Ireland record internationals; Wikipedia list of Republic of Ireland international footballers (4 Oct 2026); Transfermarkt agrees on the ten and the cut',
    slots: [
      { name: 'Robbie Keane', clue: '146 caps' },
      { name: 'Shay Given', clue: '134 caps' },
      { name: "John O'Shea", clue: '118 caps' },
      { name: 'Kevin Kilbane', clue: '110 caps' },
      { name: 'James McClean', clue: '103 caps' },
      { name: 'Steve Staunton', clue: '102 caps' },
      { name: 'Damien Duff', clue: '100 caps' },
      { name: 'Aiden McGeady', clue: '93 caps' },
      { name: 'Niall Quinn', clue: '91 caps' },
      { name: 'Glenn Whelan', clue: '91 caps' },
    ],
    nearMax: 2,
    near: [
      { name: 'Tony Cascarino', note: '88 caps, 3 short' },
      { name: 'Shane Long', note: '88 caps, 3 short' },
    ] },
  // Zanetti is 142 on the AFA's 2018 count, 143 on Wikipedia's list and 145 on
  // RSSSF and his own Wikipedia page: the list names RSSSF, whose numbers it
  // prints for all ten, in RSSSF's order (Di María above Zanetti, both 145).
  // RSSSF counts two 1995-96 matches others leave out, which is also why
  // Simeone (104 elsewhere) and Ayala (112 on NFT) differ; no place changes.
  // ⚠️ NOT CHECKED (16 Oct): three numbers a fan can fairly dispute is below
  // the zero-error bar, so it does not ship. Northern Ireland took its day.
  { id: 'argentina-caps', kind: 'player',
    title: 'Most Argentina caps (men)',
    note: 'Argentina men’s caps at the end of the 2026 World Cup, on RSSSF’s count.',
    asOf: '2026-10-16',
    source: 'RSSSF Argentina record internationals; national-football-teams.com (both at the 19 Jul 2026 final); Wikipedia list less the 6 Oct 2026 caps',
    slots: [
      { name: 'Lionel Messi', clue: '207 caps' },
      { name: 'Javier Mascherano', clue: '147 caps' },
      { name: 'Ángel Di María', clue: '145 caps' },
      { name: 'Javier Zanetti', clue: '145 caps' },
      { name: 'Nicolás Otamendi', clue: '139 caps' },
      { name: 'Roberto Ayala', clue: '115 caps' },
      { name: 'Diego Simeone', born: 1970, clue: '106 caps' },
      { name: 'Sergio Agüero', clue: '101 caps' },
      { name: 'Oscar Ruggeri', clue: '97 caps' },
      { name: 'Sergio Romero', born: 1987, clue: '96 caps' },
    ],
    nearMax: 2,
    near: [
      { name: 'Rodrigo De Paul', note: '94 caps, 2 short' },
      { name: 'Diego Maradona', note: '91 caps, 5 short' },
    ] },
  // The cut is one point (Udinese 50, Sassuolo 49) but the season is over and
  // no deduction is pending on any source.
  { id: 'serie-a-2025-26-table', checked: '2026-10-16', until: '2027-12-31', kind: 'club',
    title: 'Serie A 2025-26: the top ten',
    note: 'Points in the 2025-26 Serie A, final table.',
    asOf: '2026-10-16',
    source: 'ESPN Serie A 2025-26 standings (all 38 played); Transfermarkt final table; Wikipedia 2025-26 Serie A table: every row agrees',
    slots: [
      { name: 'Inter Milan', clue: '87 points' },
      { name: 'Napoli', clue: '76 points' },
      { name: 'Roma', clue: '73 points' },
      { name: 'Como', clue: '71 points' },
      { name: 'AC Milan', clue: '70 points' },
      { name: 'Juventus', clue: '69 points' },
      { name: 'Atalanta', clue: '59 points' },
      { name: 'Bologna', clue: '56 points' },
      { name: 'Lazio', clue: '54 points' },
      { name: 'Udinese', clue: '50 points' },
    ],
    near: [
      { name: 'Sassuolo', note: '49 points, 1 short' },
      { name: 'Torino', note: '45 points, 5 short' },
      { name: 'Parma', note: '45 points, 5 short' },
    ] },
  // Live in principle (Magennis and McNair still play; next matches 14 and 17
  // Nov), hence "to 16 October". Magennis 93 = NFT's 91 to 28 Sep plus two
  // substitute caps on 2 and 5 Oct (ESPN line-ups), as Wikipedia has it;
  // RSSSF's 89 is at 7 Jun. NFT has Evans 106; Wikipedia, RSSSF and the Irish
  // FA say 107. Nobody below can reach 88 by 1 January (McNair 85).
  { id: 'northern-ireland-caps', checked: "2026-12-09", until: '2027-12-31', kind: 'player',
    title: 'Most Northern Ireland caps',
    note: "Northern Ireland men’s caps, to 9 December 2026. Ties go to whoever got there first.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.transfermarkt.com/northern-ireland/rekordnationalspieler/verein/5674; https://espndeportes.espn.com/futbol/partido/_/juegoId/401861169 (14 Nov, Magennis on 87') and /401861191 (17 Nov, Magennis on 45'; McNair unused both games); https://en.wikipedia.org/w/index.php?title=Northern_Ireland_national_football_team&action=raw",
    slots: [
      { name: "Steven Davis", clue: "140 caps" },
      { name: "Pat Jennings", clue: "119 caps" },
      { name: "Aaron Hughes", clue: "112 caps" },
      { name: "Jonny Evans", clue: "107 caps" },
      { name: "David Healy", clue: "95 caps" },
      { name: "Josh Magennis", clue: "95 caps" },
      { name: "Mal Donaghy", born: 1957, clue: "91 caps" },
      { name: "Kyle Lafferty", clue: "89 caps" },
      { name: "Sammy McIlroy", clue: "88 caps" },
      { name: "Maik Taylor", born: 1971, clue: "88 caps" },
    ],
    nearMax: 2,
    near: [
      { name: "Keith Gillespie", note: "86 caps, 2 short" },
      { name: "Paddy McNair", note: "85 caps, 3 short" },
    ] },
  // Cannot change before the 2030 World Cup. Very close to two lists already
  // played (matches won, 15 Oct; World Cups played, 19 Nov): a spare, not
  // scheduled unless a better nation list fails.
  { id: 'world-cup-matches-played', checked: '2026-10-16', until: '2030-06-08', kind: 'nation',
    title: 'Most World Cup matches played',
    note: 'Men’s World Cup matches, 1930 to 2026. Germany includes West Germany.',
    asOf: '2026-10-16',
    source: 'RSSSF World Cup total rankings 1930-2022 plus FIFA’s 2026 Competition Summary; Wikipedia all-time table (2026); Transfermarkt all-time table',
    slots: [
      { name: 'Brazil', clue: '119 matches' },
      { name: 'Germany', clue: '116 matches' },
      { name: 'Argentina', clue: '96 matches' },
      { name: 'Italy', clue: '83 matches' },
      { name: 'England', clue: '82 matches' },
      { name: 'France', clue: '81 matches' },
      { name: 'Spain', clue: '75 matches' },
      { name: 'Mexico', clue: '65 matches' },
      { name: 'Uruguay', clue: '62 matches' },
      { name: 'Netherlands', clue: '59 matches' },
    ],
    nearMax: 1,
    near: [
      { name: 'Belgium', note: '57 matches, 2 short' },
    ] },

  // ── January 2027 batch, added 25 Nov 2026 ──────────────────────────────────
  // Thirty-one lists for 1 to 31 January. Each was researched from two or more
  // sources on 25 Nov 2026 and then re-derived by a second, independent checker
  // told to break it; where the two differ, the checker's version is the one
  // written here. Reports and every URL read:
  // ~/ball-iq-audit/2026-11-25/top10-january/ (research-A.md, verify-A.md,
  // research-B.md, verify-B.md). Left out: AC Milan appearances, Premier
  // League headed goals, PSG appearances, Portugal caps and the Scottish
  // scorers (failed the check); the overseas and Norwegian scorers, Villa's
  // Premier League games and La Liga appearances (true as worded, but a place
  // is already out of date on the day they would be played: for the summer,
  // re-cut); the Welsh scorers (an order that depends on whose count is used,
  // and two live players at the cut).

  // The league's own final table. Nothing can change it.
  { id: 'bundesliga-2025-26-table', checked: '2026-11-25', until: '2027-12-31', kind: 'club',
    title: 'Bundesliga 2025-26: the top ten',
    note: 'Points in the 2025-26 Bundesliga, final table.',
    asOf: '2026-11-25',
    source: 'bundesliga.com final table 2025-26 (all 18 rows); ESPN standings; Transfermarkt table; Wikipedia table template (complete): every row agrees',
    slots: [
      { name: 'Bayern Munich', clue: '89 points' },
      { name: 'Borussia Dortmund', clue: '73 points' },
      { name: 'RB Leipzig', clue: '65 points' },
      { name: 'VfB Stuttgart', clue: '62 points' },
      { name: 'Hoffenheim', clue: '61 points' },
      { name: 'Bayer Leverkusen', clue: '59 points' },
      { name: 'SC Freiburg', clue: '47 points' },
      { name: 'Eintracht Frankfurt', clue: '44 points' },
      { name: 'Augsburg', clue: '43 points' },
      { name: 'Mainz 05', clue: '40 points' },
    ],
    near: [
      { name: 'Union Berlin', note: '39 points, 1 short' },
      { name: 'Borussia Mönchengladbach', note: '38 points, 2 short' },
      { name: 'Hamburger SV', note: '38 points, 2 short' },
    ] },
  // ⚠️ ESPN's table is stale (Toulouse 44 from 33 games). Nantes v Toulouse on
  // the last day was abandoned at 0-0 and the LFP ratified that score on
  // 27 May 2026; the league's own feed has Toulouse on 45 from 34, ninth, and
  // Lorient tenth. Toulouse reserved an appeal: a win awarded would make it 47
  // and move no place. Level pairs follow the league's own order.
  { id: 'ligue-1-2025-26-table', checked: '2026-11-25', until: '2027-12-31', kind: 'club',
    title: 'Ligue 1 2025-26: the top ten',
    note: 'Points in the 2025-26 Ligue 1, final table. Level clubs by goal difference.',
    asOf: '2026-11-25',
    source: 'Ligue 1’s own standings feed (ma-api.ligue1.fr, season 2025: Toulouse 34 played, 45 points); Transfermarkt final table; Wikipedia table template (rev 29 May 2026)',
    slots: [
      { name: 'Paris Saint-Germain', clue: '76 points' },
      { name: 'Lens', clue: '70 points' },
      { name: 'Lille', clue: '61 points' },
      { name: 'Lyon', clue: '60 points' },
      { name: 'Marseille', clue: '59 points' },
      { name: 'Rennes', clue: '59 points' },
      { name: 'Monaco', clue: '54 points' },
      { name: 'Strasbourg', clue: '53 points' },
      { name: 'Toulouse', clue: '45 points' },
      { name: 'Lorient', clue: '45 points' },
    ],
    near: [
      { name: 'Paris FC', note: '44 points, 1 short' },
      { name: 'Brest', note: '39 points, 6 short' },
      { name: 'Angers', note: '36 points, 9 short' },
    ] },
  // Final tournaments only: UEFA's "rankings" pages add qualifiers (Spain 422)
  // and are NOT the source. Russia's 40 is 22 of its own, the USSR's 17 and
  // the CIS's 1; the Czech Republic's 51 includes Czechoslovakia's 12;
  // Germany's 89 includes West Germany's 25. Nine of the ten are also in
  // euro-matches-won (4 Dec): a different number and a different order.
  { id: 'euro-goals-scored', checked: '2026-11-25', until: '2028-06-01', kind: 'nation',
    title: 'Most goals scored at the Euros',
    note: 'Euro finals 1960 to 2024, UEFA’s count: Russia includes the USSR, Czech Republic Czechoslovakia.',
    asOf: '2026-11-25',
    source: 'UEFA all-time EURO rankings (14 Jul 2024, final tournaments only); Wikipedia EURO records, overall team records (rev 20 Nov 2026): the top thirteen agree',
    also: { 'Russia': ['Soviet Union'], 'Czech Republic': ['Czechoslovakia'] },
    slots: [
      { name: 'Germany', clue: '89 goals' },
      { name: 'Spain', clue: '83 goals' },
      { name: 'Netherlands', clue: '75 goals' },
      { name: 'France', clue: '73 goals' },
      { name: 'Portugal', clue: '61 goals' },
      { name: 'England', clue: '59 goals' },
      { name: 'Italy', clue: '55 goals' },
      { name: 'Czech Republic', clue: '51 goals' },
      { name: 'Denmark', clue: '44 goals' },
      { name: 'Russia', clue: '40 goals' },
    ],
    near: [
      { name: 'Belgium', note: '33 goals, 7 short' },
      { name: 'Croatia', note: '33 goals, 7 short' },
      { name: 'Sweden', note: '30 goals, 10 short' },
    ] },
  // The closed 2026 ranking (seasons 2021-22 to 2025-26), the one that fixed
  // the 2027-28 access list. ⚠️ The cut is 0.113 of a point: the three
  // decimals must be shown. Wikipedia's "current ranking" is the live 2027
  // table, a different list. UEFA writes Türkiye and Czechia.
  { id: 'uefa-country-ranking-2026', checked: '2026-11-25', until: '2027-12-31', kind: 'nation',
    title: 'UEFA country ranking, 2026',
    note: 'UEFA’s five-year ranking of leagues by their clubs’ results in Europe, 2021-22 to 2025-26.',
    asOf: '2026-11-25',
    source: 'UEFA coefficients feed, men’s associations, season 2026 (comp.uefa.com, final 3 Jul 2026); Bert Kassies, UEFA country ranking 2026 (kassiesa.net): identical to three decimals',
    slots: [
      { name: 'England', clue: '119.519 points' },
      { name: 'Italy', clue: '99.946 points' },
      { name: 'Spain', clue: '97.046 points' },
      { name: 'Germany', clue: '92.902 points' },
      { name: 'France', clue: '83.498 points' },
      { name: 'Portugal', clue: '73.166 points' },
      { name: 'Netherlands', clue: '67.929 points' },
      { name: 'Belgium', clue: '62.250 points' },
      { name: 'Türkiye', clue: '51.875 points' },
      { name: 'Czech Republic', clue: '48.525 points' },
    ],
    near: [
      { name: 'Greece', note: '48.412 points, 0.113 short' },
      { name: 'Poland', note: '46.750 points, 1.775 short' },
      { name: 'Denmark', note: '42.106 points, 6.419 short' },
    ] },
  // Only ten countries have a champion club, so the cut is 1 against 0. The
  // three on one title are in the order they won it: Celtic 1967, Steaua 1986,
  // Red Star Belgrade 1991 (UEFA and RSSSF print them alphabetically, hence
  // the note). UEFA writes "Yugoslavia/Serbia": Serbia is accepted here. The
  // ten add up to 71 titles from 71 finals. The near names each lost one final
  // (Club Brugge 1978, Panathinaikos 1971, Malmö 1979).
  { id: 'european-cup-wins-by-country', checked: '2026-11-25', until: '2027-06-05', kind: 'nation',
    title: 'European Cup wins by country',
    note: 'European Cup and Champions League, 1956-2026, by the winner’s country. Level: first to win.',
    asOf: '2026-11-25',
    source: 'UEFA, which teams have won the European Cup (30 May 2026), titles by nation; RSSSF European Cup finals and countrywise table (18 Jun 2026); Wikipedia list of finals, by nation (rev 9 Oct 2026)',
    also: { 'Yugoslavia': ['Serbia'] },
    slots: [
      { name: 'Spain', clue: '20 titles' },
      { name: 'England', clue: '15 titles' },
      { name: 'Italy', clue: '12 titles' },
      { name: 'Germany', clue: '8 titles' },
      { name: 'Netherlands', clue: '6 titles' },
      { name: 'Portugal', clue: '4 titles' },
      { name: 'France', clue: '3 titles' },
      { name: 'Scotland', clue: '1 title' },
      { name: 'Romania', clue: '1 title' },
      { name: 'Yugoslavia', clue: '1 title' },
    ],
    near: [
      { name: 'Belgium', note: '0 titles, lost the 1978 final' },
      { name: 'Greece', note: '0 titles, lost the 1971 final' },
      { name: 'Sweden', note: '0 titles, lost the 1979 final' },
    ] },
  // Exactly ten nations have played two or more finals, so the cut is 2
  // against 1. Six places are set by "first to get there": Brazil's seventh
  // was 2002, Argentina's 2026; second finals came in 1950 (Uruguay), 1954
  // (Hungary), 1962 (Czechoslovakia) and 2026 (Spain). RSSSF and FIFA count
  // 1950's deciding match; without it Uruguay has one and the list breaks, so
  // the note says it counts.
  { id: 'world-cup-finals-played', checked: '2026-11-25', until: '2030-06-08', kind: 'nation',
    title: 'Most World Cup finals played',
    note: '1950’s decider counts as a final. Germany includes West Germany. Level: first to get there.',
    asOf: '2026-11-25',
    source: 'RSSSF World Cup finals 1930-2026 (updated 21 Sep 2026); Wikipedia list of World Cup finals, results by nation, and the top-four table (rev 16 Nov 2026)',
    also: { 'Czechoslovakia': ['Czech Republic', 'Slovakia'] },
    slots: [
      { name: 'Germany', clue: '8 finals' },
      { name: 'Brazil', clue: '7 finals' },
      { name: 'Argentina', clue: '7 finals' },
      { name: 'Italy', clue: '6 finals' },
      { name: 'France', clue: '4 finals' },
      { name: 'Netherlands', clue: '3 finals' },
      { name: 'Uruguay', clue: '2 finals' },
      { name: 'Hungary', clue: '2 finals' },
      { name: 'Czechoslovakia', clue: '2 finals' },
      { name: 'Spain', clue: '2 finals' },
    ],
    near: [
      { name: 'England', note: '1 final, in 1966' },
      { name: 'Sweden', note: '1 final, in 1958' },
      { name: 'Croatia', note: '1 final, in 2018' },
    ] },
  // The Swedish FA's own list agrees with RSSSF on all ten (Wikipedia's table
  // cites RSSSF, so it is not a second source). Isaksson got to 133 before
  // Sebastian Larsson. Nobody in the ten still plays; Lindelöf, on 80, needs
  // 29 more. A second Anders Svensson (born 1939) won one cap in 1964. Two
  // near names only: thirteenth is Bergmark and Lustig level on 94.
  { id: 'sweden-caps', checked: '2026-11-25', until: '2027-12-31', kind: 'player',
    title: 'Most Sweden caps (men)',
    note: 'Caps for Sweden’s men’s team. Ties go to whoever got there first.',
    asOf: '2026-11-25',
    source: 'Swedish FA record list (svenskfotboll.se, Stora spelare, through 2025) and its list of every international; RSSSF Sweden record internationals (to 30 Jun 2026)',
    slots: [
      { name: 'Anders Svensson', born: 1976, clue: '148 caps' },
      { name: 'Thomas Ravelli', clue: '143 caps' },
      { name: 'Andreas Isaksson', clue: '133 caps' },
      { name: 'Sebastian Larsson', born: 1985, clue: '133 caps' },
      { name: 'Kim Källström', clue: '131 caps' },
      { name: 'Zlatan Ibrahimović', clue: '122 caps' },
      { name: 'Olof Mellberg', clue: '117 caps' },
      { name: 'Roland Nilsson', born: 1963, clue: '116 caps' },
      { name: 'Björn Nordqvist', clue: '115 caps' },
      { name: 'Niclas Alexandersson', clue: '109 caps' },
    ],
    nearMax: 2,
    near: [
      { name: 'Henrik Larsson', note: '106 caps, 3 short' },
      { name: 'Patrik Andersson', born: 1971, note: '96 caps, 13 short' },
    ] },
  // NBC Sports' records page and U.S. Soccer's own pages agree with RSSSF.
  // Nobody in the ten still plays; Pulisic is on 91 or 92 and needs about
  // twenty more to draw level with Reyna, more than a year of fixtures.
  { id: 'usa-caps', checked: '2026-11-25', until: '2027-12-31', kind: 'player',
    title: 'Most USA caps (men)',
    note: 'Caps for the United States men’s team.',
    asOf: '2026-11-25',
    source: 'RSSSF USA record internationals (to 6 Jul 2026); NBC Sports USMNT records (18 Nov 2026); U.S. Soccer pages for Jones, Donovan and Bradley',
    slots: [
      { name: 'Cobi Jones', clue: '164 caps' },
      { name: 'Landon Donovan', clue: '157 caps' },
      { name: 'Michael Bradley', born: 1987, clue: '151 caps' },
      { name: 'Clint Dempsey', clue: '141 caps' },
      { name: 'Jeff Agoos', clue: '134 caps' },
      { name: 'Marcelo Balboa', clue: '127 caps' },
      { name: 'DaMarcus Beasley', clue: '126 caps' },
      { name: 'Tim Howard', born: 1979, clue: '121 caps' },
      { name: 'Jozy Altidore', clue: '115 caps' },
      { name: 'Claudio Reyna', clue: '112 caps' },
    ],
    near: [
      { name: 'Carlos Bocanegra', note: '110 caps, 2 short' },
      { name: 'Paul Caligiuri', note: '110 caps, 2 short' },
      { name: 'Eric Wynalda', note: '106 caps, 6 short' },
    ] },
  // Three routes to the same thirteen numbers: Wikipedia's all-time table,
  // Transfermarkt's live table less this season, and all 34 final tables
  // added up by the checker. Live, Everton (3 defeats this season) pass West
  // Ham, who are not in the league, with their next defeat: the note's "to
  // 2025-26" is what keeps the list right.
  { id: 'premier-league-club-defeats', checked: "2026-12-09", until: '2027-06-01', kind: 'club',
    title: 'Most Premier League defeats',
    note: "League games lost in every Premier League season from 1992-93, added up, to 9 December 2026.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/standings/_/league/ENG.1; https://www.skysports.com/premier-league-table; https://www.statmuse.com/fc/ask?q=premier+league+table+2026-27; All three tables list Coventry, Ipswich and Hull and no West Ham, Burnley or Wolves: West Ham relegated in 2025-26, so its totals are final; StatMuse all-time losses: Everton 479, Fulham 322, Sunderland 316, Chelsea 306, Man City 305, Crystal Palace 294, Liverpool 293, Man United 247 (https://www.statmuse.com/fc/ask?q=most+losses+in+premier+league+history+by+team and the per-club query https://www.statmuse.com/fc/ask?q=<club>+total+premier+league+losses+all+time)",
    slots: [
      { name: "Everton", clue: "479 defeats" },
      { name: "West Ham United", clue: "478 defeats" },
      { name: "Newcastle United", clue: "441 defeats" },
      { name: "Tottenham Hotspur", clue: "438 defeats" },
      { name: "Aston Villa", clue: "435 defeats" },
      { name: "Southampton", clue: "426 defeats" },
      { name: "Fulham", clue: "322 defeats" },
      { name: "Sunderland", clue: "316 defeats" },
      { name: "Chelsea", clue: "306 defeats" },
      { name: "Manchester City", clue: "305 defeats" },
    ],
    near: [
      { name: "Crystal Palace", note: "294 defeats, 11 short" },
      { name: "Liverpool", note: "293 defeats, 12 short" },
      { name: "Leicester City", note: "290 defeats, 15 short" },
    ] },
  // A published ranking, like the Money League: the sources are printings of
  // Forbes's one valuation (forbes.com itself refuses reads). Forbes ranks
  // Tottenham tenth and Atlético eleventh itself, $50 million apart, so "3.0"
  // and "2.95" are shown as printed. ⚠️ Not Sportico's list (Real Madrid
  // $7.7bn there). The next Forbes list is due in late May 2027.
  { id: 'forbes-club-values-2026', checked: '2026-11-25', until: '2027-05-15', kind: 'club',
    title: 'Forbes most valuable clubs 2026',
    note: 'Forbes’ valuation of football clubs, published May 2026, in billions of US dollars.',
    asOf: '2026-11-25',
    source: 'Forbes, The World’s Most Valuable Soccer Teams 2026, as printed by Forbes Australia (2 Jun 2026) and Forbes Colombia; Sports Illustrated, the full thirty (29 May 2026)',
    slots: [
      { name: 'Real Madrid', clue: '9.5bn dollars' },
      { name: 'Barcelona', clue: '7.5bn dollars' },
      { name: 'Manchester United', clue: '7.2bn dollars' },
      { name: 'Liverpool', clue: '6.2bn dollars' },
      { name: 'Paris Saint-Germain', clue: '5.8bn dollars' },
      { name: 'Bayern Munich', clue: '5.7bn dollars' },
      { name: 'Manchester City', clue: '5.5bn dollars' },
      { name: 'Arsenal', clue: '5.4bn dollars' },
      { name: 'Chelsea', clue: '4.2bn dollars' },
      { name: 'Tottenham Hotspur', clue: '3.0bn dollars' },
    ],
    near: [
      { name: 'Atlético Madrid', note: '2.95bn dollars, 0.05bn short' },
      { name: 'Juventus', note: '2.4bn dollars, 0.6bn short' },
      { name: 'Borussia Dortmund', note: '2.2bn dollars, 0.8bn short' },
    ] },
  // RSSSF's finalists summary and Wikipedia's results-by-team table agree on
  // all fourteen clubs. Level pairs by most recent final: City 2026 over
  // Liverpool 2022, Everton 2009 over Newcastle 1999. Finals PLAYED, not won:
  // the wins list ties at the cut (Everton, West Brom, Wanderers on 5). Two
  // near names only: thirteenth is Bolton and Preston level on 7.
  { id: 'fa-cup-finals-played', checked: '2026-11-25', until: '2027-05-22', kind: 'club',
    title: 'Most FA Cup finals played',
    note: 'Finals played, won or lost, 1872-2026; a replay is not a second final. Level: latest final.',
    asOf: '2026-11-25',
    source: 'RSSSF FA Cup finals 1872-2026 and its finalists summary (updated 14 Jun 2026); Wikipedia list of FA Cup finals, results by team (rev 28 Aug 2026)',
    slots: [
      { name: 'Manchester United', clue: '22 finals' },
      { name: 'Arsenal', clue: '21 finals' },
      { name: 'Chelsea', clue: '17 finals' },
      { name: 'Manchester City', clue: '15 finals' },
      { name: 'Liverpool', clue: '15 finals' },
      { name: 'Everton', clue: '13 finals' },
      { name: 'Newcastle United', clue: '13 finals' },
      { name: 'Aston Villa', clue: '11 finals' },
      { name: 'West Bromwich Albion', clue: '10 finals' },
      { name: 'Tottenham Hotspur', clue: '9 finals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Wolverhampton Wanderers', note: '8 finals, 1 short' },
      { name: 'Blackburn Rovers', note: '8 finals, 1 short' },
    ] },
  // ⚠️ A "CURRENT" LIST: true for the whole of 2026-27 (all ten are in this
  // season's league whatever happens), and not to be re-used in 2027-28
  // without adding one to every number and re-checking who went down. West
  // Ham's relegation in May 2026 is what lets Crystal Palace into eighth and
  // makes the cut clean. Arsenal: 101 seasons played on the club's and Opta's
  // count; Wikipedia's 107 counts the war years, hence the note. Two near
  // names only: thirteenth is three clubs level on 5.
  { id: 'england-current-top-flight-runs', checked: '2026-11-25', until: '2027-04-01', kind: 'club',
    title: 'Longest current top-flight runs',
    note: 'Seasons in a row in England’s top flight, 2026-27 included. War years not counted. Level: A-Z.',
    asOf: '2026-11-25',
    source: 'Premier League standings feed 2008-09 to 2026-27 and RSSSF season tables before it; arsenal.com (13 Aug 2025) for the five longest runs; Wikipedia ongoing top-flight runs, 2026-27',
    slots: [
      { name: 'Arsenal', clue: '101 seasons' },
      { name: 'Everton', clue: '73 seasons' },
      { name: 'Liverpool', clue: '65 seasons' },
      { name: 'Manchester United', clue: '52 seasons' },
      { name: 'Tottenham Hotspur', clue: '49 seasons' },
      { name: 'Chelsea', clue: '38 seasons' },
      { name: 'Manchester City', clue: '25 seasons' },
      { name: 'Crystal Palace', clue: '14 seasons' },
      { name: 'Brighton & Hove Albion', clue: '10 seasons' },
      { name: 'Newcastle United', clue: '10 seasons' },
    ],
    nearMax: 2,
    near: [
      { name: 'Aston Villa', note: '8 seasons, 2 short' },
      { name: 'Brentford', note: '6 seasons, 4 short' },
    ] },
  // The same sum as the defeats list, and its sister (six shared clubs): the
  // two are scheduled eighteen days apart. Manchester United are above West
  // Ham, level on 289, on all-time points (2,614 against 1,432).
  { id: 'premier-league-club-draws', checked: "2026-12-09", until: '2027-06-01', kind: 'club',
    title: 'Most Premier League draws',
    note: "Premier League games drawn, 1992-93 to 9 December 2026. Level clubs by all-time points.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/standings/_/league/ENG.1; https://www.skysports.com/premier-league-table; https://www.statmuse.com/fc/ask?q=premier+league+table+2026-27; All three tables list Coventry, Ipswich and Hull and no West Ham, Burnley or Wolves: West Ham relegated in 2025-26, so its totals are final; StatMuse all-time draws: Everton 372, Liverpool 324, Chelsea 324 (https://www.statmuse.com/fc/ask?q=most+draws+in+premier+league+history+by+team, https://www.statmuse.com/fc/ask?q=liverpool+total+premier+league+draws+all+time, https://www.statmuse.com/fc/ask?q=chelsea+total+premier+league+draws+all+time); Tie Liverpool v Chelsea on 324 broken by all-time points: Liverpool 2,427, Chelsea 2,388",
    slots: [
      { name: "Everton", clue: "372 draws" },
      { name: "Aston Villa", clue: "335 draws" },
      { name: "Liverpool", clue: "324 draws" },
      { name: "Chelsea", clue: "324 draws" },
      { name: "Arsenal", clue: "320 draws" },
      { name: "Tottenham Hotspur", clue: "314 draws" },
      { name: "Newcastle United", clue: "301 draws" },
      { name: "Manchester United", clue: "294 draws" },
      { name: "West Ham United", clue: "289 draws" },
      { name: "Southampton", clue: "254 draws" },
    ],
    near: [
      { name: "Manchester City", note: "242 draws, 12 short" },
      { name: "Fulham", note: "192 draws, 62 short" },
      { name: "Blackburn Rovers", note: "184 draws, 70 short" },
    ] },
  // ⚠️ THE 2027 FINAL IS ON 21 MARCH: play this before then or re-check it.
  // Six places are set by "most recent final": City 2026, Chelsea 2024, United
  // 2023; Arsenal 2026, Tottenham 2021, Villa 2020. RSSSF's printed summary
  // is wrong for Manchester City (9; its own rows and Wikipedia give 9 won
  // plus 1 lost): the rows are the source. Four clubs are level on 3 just
  // outside, so all four are recorded.
  { id: 'league-cup-finals-played', checked: '2026-11-25', until: '2027-03-21', kind: 'club',
    title: 'Most League Cup finals played',
    note: 'English League Cup finals played, won or lost, 1961 to 2026. Level clubs by most recent final.',
    asOf: '2026-11-25',
    source: 'RSSSF League Cup finals 1961-2026, counted row by row (updated 14 Jun 2026); Wikipedia list of EFL Cup finals, winners by club (rev 27 Oct 2026)',
    slots: [
      { name: 'Liverpool', clue: '15 finals' },
      { name: 'Manchester City', clue: '10 finals' },
      { name: 'Chelsea', clue: '10 finals' },
      { name: 'Manchester United', clue: '10 finals' },
      { name: 'Arsenal', clue: '9 finals' },
      { name: 'Tottenham Hotspur', clue: '9 finals' },
      { name: 'Aston Villa', clue: '9 finals' },
      { name: 'Nottingham Forest', clue: '6 finals' },
      { name: 'Leicester City', clue: '5 finals' },
      { name: 'Norwich City', clue: '4 finals' },
    ],
    nearMax: 4,
    near: [
      { name: 'Birmingham City', note: '3 finals, 1 short' },
      { name: 'Middlesbrough', note: '3 finals, 1 short' },
      { name: 'Newcastle United', note: '3 finals, 1 short' },
      { name: 'West Bromwich Albion', note: '3 finals, 1 short' },
    ] },
  // The CLUB's count. Ricken is 407 on bvb.de's own record list (406 on
  // Transfermarkt, a database count). "First team" matters: another bvb.de
  // page gives Schmelzer 405 with the reserves in. Hummels's 508 leaves out
  // the 2008 Supercup on purpose. Schmelzer is the only near name: Kehl (362
  // or 356) and Kutowski (345 or 346) differ between sources.
  { id: 'borussia-dortmund-appearances', club: 'borussia-dortmund', checked: '2026-11-25', until: '2027-12-31', kind: 'player',
    title: 'Most Dortmund appearances',
    note: 'First team, all competitions, on the club’s count. Level players alphabetically.',
    asOf: '2026-11-25',
    source: 'bvb.de record list (Die Top 09, April 2024) and its Hummels and Schmelzer pages; DFB data centre (Reus, Huber); Transfermarkt record players; Wikipedia Dortmund records (rev 23 Nov 2026)',
    slots: [
      { name: 'Michael Zorc', clue: '572 games' },
      { name: 'Mats Hummels', clue: '508 games' },
      { name: 'Roman Weidenfeller', clue: '453 games' },
      { name: 'Marco Reus', clue: '429 games' },
      { name: 'Stefan Reuter', clue: '421 games' },
      { name: 'Lars Ricken', clue: '407 games' },
      { name: 'Dedê', clue: '398 games' },
      { name: 'Dieter Kurrat', clue: '382 games' },
      { name: 'Łukasz Piszczek', clue: '382 games' },
      { name: 'Lothar Huber', clue: '372 games' },
    ],
    nearMax: 1,
    near: [
      { name: 'Marcel Schmelzer', note: '367 games, 5 short' },
    ] },

  // The six Premier League club lists below rest on three counts: the league's
  // own feed season by season, Soccerbase's squad pages (which split a
  // mid-season mover at source) and Wikipedia's career tables. ⚠️ The feed's
  // club filter over-counts anyone who changed clubs in mid-season, and all of
  // 2010-11: every such figure here is the per-club total.

  // West Ham went down in May 2026: closed until August 2027 at the earliest.
  // Carlton Cole is 41 on the league and Soccerbase (Transfermarkt's 40 is the
  // outlier). Di Canio is 47 on the league and Wikipedia, 48 on Soccerbase:
  // third either way.
  { id: 'west-ham-premier-league-goals', club: 'west-ham', checked: '2026-11-25', until: '2027-08-01', kind: 'player',
    title: 'West Ham’s Premier League goals',
    note: 'Premier League only, 1993 to 2026. Ties are listed alphabetically.',
    asOf: '2026-11-25',
    source: 'Premier League stats feed by club and season (read 25 Nov 2026); Soccerbase West Ham squad pages season by season; Transfermarkt club record table; Wikipedia career tables',
    slots: [
      { name: 'Michail Antonio', clue: '68 goals' },
      { name: 'Jarrod Bowen', clue: '65 goals' },
      { name: 'Paolo Di Canio', clue: '47 goals' },
      { name: 'Mark Noble', clue: '47 goals' },
      { name: 'Carlton Cole', clue: '41 goals' },
      { name: 'Tomáš Souček', clue: '41 goals' },
      { name: 'Trevor Sinclair', clue: '37 goals' },
      { name: 'Andy Carroll', clue: '33 goals' },
      { name: 'Frédéric Kanouté', clue: '29 goals' },
      { name: 'Manuel Lanzini', clue: '27 goals' },
    ],
    near: [
      { name: 'John Hartson', note: '24 goals, 3 short' },
      { name: 'Frank Lampard', note: '24 goals, 3 short' },
      { name: 'Tony Cottee', note: '23 goals, 4 short' },
    ] },
  // Potts is 204 on the league, StatMuse, 11v11 and Wikipedia; Transfermarkt's
  // 202 is the outlier. Two near names only: thirteenth is not settled (Moncur
  // 175 or 178, either side of Sinclair and Green on 177).
  { id: 'west-ham-premier-league-appearances', club: 'west-ham', checked: '2026-11-25', until: '2027-08-01', kind: 'player',
    title: 'West Ham’s Premier League games',
    note: 'Premier League only, 1993 to 2026. Ties are listed alphabetically.',
    asOf: '2026-11-25',
    source: 'Premier League stats feed by club and season (read 25 Nov 2026); Soccerbase West Ham squad pages season by season; Transfermarkt club record table; Wikipedia career tables',
    slots: [
      { name: 'Mark Noble', clue: '414 games' },
      { name: 'Aaron Cresswell', clue: '312 games' },
      { name: 'Michail Antonio', clue: '268 games' },
      { name: 'Jarrod Bowen', clue: '231 games' },
      { name: 'Tomáš Souček', clue: '229 games' },
      { name: 'Carlton Cole', clue: '216 games' },
      { name: 'Steve Potts', clue: '204 games' },
      { name: 'Declan Rice', clue: '204 games' },
      { name: 'Angelo Ogbonna', clue: '201 games' },
      { name: 'Łukasz Fabiański', clue: '195 games' },
    ],
    nearMax: 2,
    near: [
      { name: 'James Collins', born: 1983, note: '188 games, 7 short' },
      { name: 'Manuel Lanzini', note: '179 games, 16 short' },
    ] },
  // A closed list: Watkins left for Al-Hilal in 2026 and the top scorer now at
  // Villa is McGinn on 24. ⚠️ Ninth and tenth are in this order on the LEAGUE's
  // count only: Saunders is 38 on the league and on Soccerbase's career page,
  // 37 in Wikipedia's infobox, where he would be level with Carew. Agbonlahor
  // is 74 on the league, 73 on Soccerbase and Transfermarkt: second either way.
  { id: 'aston-villa-premier-league-goals', club: 'aston-villa', checked: '2026-11-25', until: '2027-12-31', kind: 'player',
    title: 'Villa’s Premier League goals',
    note: 'Premier League only, 1992 to 2026, on the league’s count.',
    asOf: '2026-11-25',
    source: 'Premier League stats feed by club and season (read 25 Nov 2026); Soccerbase Villa squad pages season by season; Transfermarkt club record table; Wikipedia career tables',
    slots: [
      { name: 'Ollie Watkins', clue: '91 goals' },
      { name: 'Gabriel Agbonlahor', clue: '74 goals' },
      { name: 'Dwight Yorke', clue: '60 goals' },
      { name: 'Dion Dublin', clue: '48 goals' },
      { name: 'Juan Pablo Ángel', clue: '44 goals' },
      { name: 'Christian Benteke', clue: '42 goals' },
      { name: 'Gareth Barry', clue: '41 goals' },
      { name: 'Julian Joachim', clue: '39 goals' },
      { name: 'Dean Saunders', clue: '38 goals' },
      { name: 'John Carew', clue: '37 goals' },
    ],
    near: [
      { name: 'Darius Vassell', note: '35 goals, 2 short' },
      { name: 'Ashley Young', note: '31 goals, 6 short' },
      { name: 'Savo Milošević', note: '29 goals, 8 short' },
    ] },
  // Leicester are in League One in 2026-27: closed until August 2028. All
  // thirteen figures are the same on the league and Soccerbase, season by
  // season. The research wrote the club as "leicester"; the app's slug is
  // leicester-city.
  { id: 'leicester-premier-league-goals', club: 'leicester-city', checked: '2026-11-25', until: '2028-08-01', kind: 'player',
    title: 'Leicester’s Premier League goals',
    note: 'Premier League only, 1994 to 2025. Ties are listed alphabetically.',
    asOf: '2026-11-25',
    source: 'Premier League stats feed by club and season (read 25 Nov 2026); Soccerbase Leicester squad pages season by season; Transfermarkt club record table; Wikipedia career tables',
    slots: [
      { name: 'Jamie Vardy', clue: '145 goals' },
      { name: 'James Maddison', clue: '43 goals' },
      { name: 'Riyad Mahrez', clue: '39 goals' },
      { name: 'Harvey Barnes', clue: '35 goals' },
      { name: 'Emile Heskey', clue: '33 goals' },
      { name: 'Muzzy Izzet', clue: '33 goals' },
      { name: 'Kelechi Iheanacho', clue: '30 goals' },
      { name: 'Tony Cottee', clue: '27 goals' },
      { name: 'Matt Elliott', clue: '22 goals' },
      { name: 'Youri Tielemans', clue: '21 goals' },
    ],
    near: [
      { name: 'Ian Marshall', note: '18 goals, 3 short' },
      { name: 'Leonardo Ulloa', note: '18 goals, 3 short' },
      { name: 'Paul Dickov', note: '15 goals, 6 short' },
    ] },
  { id: 'leicester-premier-league-appearances', club: 'leicester-city', checked: '2026-11-25', until: '2028-08-01', kind: 'player',
    title: 'Leicester’s Premier League games',
    note: 'Premier League only, 1994 to 2025.',
    asOf: '2026-11-25',
    source: 'Premier League stats feed by club and season (read 25 Nov 2026); Soccerbase Leicester squad pages season by season; Transfermarkt club record table; Wikipedia career tables',
    slots: [
      { name: 'Jamie Vardy', clue: '342 games' },
      { name: 'Kasper Schmeichel', clue: '276 games' },
      { name: 'Marc Albrighton', clue: '224 games' },
      { name: 'Muzzy Izzet', clue: '222 games' },
      { name: 'Wilfred Ndidi', clue: '220 games' },
      { name: 'Matt Elliott', clue: '199 games' },
      { name: 'Robbie Savage', clue: '172 games' },
      { name: 'Wes Morgan', clue: '170 games' },
      { name: 'James Maddison', clue: '163 games' },
      { name: 'Steve Guppy', clue: '161 games' },
    ],
    near: [
      { name: 'Neil Lennon', note: '155 games, 6 short' },
      { name: 'Youri Tielemans', note: '151 games, 10 short' },
      { name: 'Kelechi Iheanacho', note: '150 games, 11 short' },
    ] },
  // The LEAGUE's figures, each with a second source: Kelly is 325 (324 on
  // Soccerbase, 326 on Wikipedia), Harte 213 or 214, Radebe 197 or 198. No
  // place depends on any of them. The most-used current player, Aaronson, is
  // on 82. The slug is leeds-united (the research wrote "leeds").
  { id: 'leeds-premier-league-appearances', club: 'leeds-united', checked: '2026-11-25', until: '2027-12-31', kind: 'player',
    title: 'Leeds’ Premier League games',
    note: 'Premier League only, to the end of 2025-26, on the league’s count.',
    asOf: '2026-11-25',
    source: 'Premier League stats feed by club and season (read 25 Nov 2026); Soccerbase Leeds squad pages from 1995-96; Transfermarkt club record table; Wikipedia career and season tables',
    slots: [
      { name: 'Gary Kelly', born: 1974, clue: '325 games' },
      { name: 'Ian Harte', clue: '213 games' },
      { name: 'Nigel Martyn', clue: '207 games' },
      { name: 'Lee Bowyer', clue: '203 games' },
      { name: 'David Wetherall', clue: '201 games' },
      { name: 'Lucas Radebe', clue: '197 games' },
      { name: 'Harry Kewell', clue: '181 games' },
      { name: 'Rod Wallace', clue: '178 games' },
      { name: 'Alan Smith', born: 1980, clue: '172 games' },
      { name: 'Gary McAllister', clue: '151 games' },
    ],
    near: [
      { name: 'Gary Speed', note: '143 games, 8 short' },
      { name: 'Brian Deane', note: '138 games, 13 short' },
      { name: 'Tony Dorigo', note: '133 games, 18 short' },
    ] },

  // FOUR nationality lists (the checker's best four of seven). Nationality is
  // the country a player represents, as the league's feed files it; goals are
  // the league's, confirmed season by season on Soccerbase from 1995-96.

  // Mahrez (Algeria, 82), Aubameyang (Gabon, 69), Mbeumo (Cameroon, 57), Ba
  // (Senegal, 50), Wissa (DR Congo, 47) and Kanouté (Mali, 43) are not counted;
  // any of them would make this ten, hence the note. Anelka is 125 on the
  // league, 126 on Soccerbase: second either way. Mateta is the only one still
  // in the league; 50 is also his live figure on 25 Nov.
  { id: 'premier-league-french-scorers', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'Premier League goals by Frenchmen',
    note: "To 9 December 2026. Nationality as the league lists it: Kanouté counts as Mali.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/team/stats/_/id/384/league/ENG.1; https://www.statmuse.com/fc/ask?q=jean-philippe+mateta+premier+league+career+goals+by+season",
    slots: [
      { name: "Thierry Henry", clue: "175 goals" },
      { name: "Nicolas Anelka", clue: "125 goals" },
      { name: "Olivier Giroud", clue: "90 goals" },
      { name: "Louis Saha", clue: "85 goals" },
      { name: "Eric Cantona", clue: "70 goals" },
      { name: "Anthony Martial", clue: "63 goals" },
      { name: "Robert Pires", clue: "62 goals" },
      { name: "Alexandre Lacazette", clue: "54 goals" },
      { name: "Jean-Philippe Mateta", clue: "53 goals" },
      { name: "Steed Malbranque", clue: "39 goals" },
    ],
    near: [
      { name: "Samir Nasri", note: "36 goals, 3 short" },
      { name: "Florent Malouda", note: "35 goals, 4 short" },
      { name: "Neal Maupay", note: "33 goals, 6 short" },
    ] },
  // Tielemans, now at Manchester United, is the only one still in the league:
  // 26 at the end of 2025-26, 27 on 25 Nov, eighth either way. One near name:
  // twelfth is Batshuayi and Strupar level on 15.
  { id: 'premier-league-belgian-scorers', checked: "2026-12-09", until: '2027-06-01', kind: 'player',
    title: 'Premier League goals by Belgians',
    note: "Belgium players, to 9 December 2026, on the league’s count.",
    asOf: "2026-12-09",
    source: "Refreshed 9 Dec 2026: https://www.espn.com/soccer/team/stats/_/id/360/league/ENG.1; https://www.statmuse.com/fc/ask?q=youri+tielemans+premier+league+career+goals+by+season; https://www.statmuse.com/fc/ask?q=leandro+trossard+premier+league+career+goals+by+season",
    slots: [
      { name: "Romelu Lukaku", clue: "121 goals" },
      { name: "Christian Benteke", clue: "86 goals" },
      { name: "Eden Hazard", clue: "85 goals" },
      { name: "Kevin De Bruyne", clue: "72 goals" },
      { name: "Leandro Trossard", clue: "52 goals" },
      { name: "Marouane Fellaini", clue: "37 goals" },
      { name: "Kevin Mirallas", clue: "29 goals" },
      { name: "Youri Tielemans", clue: "27 goals" },
      { name: "Divock Origi", clue: "22 goals" },
      { name: "Nacer Chadli", clue: "21 goals" },
    ],
    nearMax: 1,
    near: [
      { name: "Vincent Kompany", note: "18 goals, 3 short" },
    ] },
  // A closed list: no Republic of Ireland player in this season's league has
  // more than 6 goals. The one-goal cut (Coleman 22, Hunt 21) is the same on
  // the league and on Soccerbase season by season. Rice won three senior caps
  // for the Republic in 2018 before switching; the league has him as English
  // on 25, so the note names him. Grealish (under-21s only) is not in question.
  { id: 'premier-league-irish-scorers', checked: '2026-11-25', until: '2027-12-31', kind: 'player',
    title: 'Premier League goals by Irishmen',
    note: 'Republic of Ireland internationals, 1992 to 2026. Declan Rice counts as English.',
    asOf: '2026-11-25',
    source: 'Premier League stats feed, all-time scorers with each player’s country (read 25 Nov 2026); Soccerbase season pages summed per player; Wikipedia career tables',
    slots: [
      { name: 'Robbie Keane', born: 1980, clue: '126 goals' },
      { name: 'Niall Quinn', clue: '59 goals' },
      { name: 'Shane Long', clue: '56 goals' },
      { name: 'Damien Duff', clue: '54 goals' },
      { name: 'Jonathan Walters', clue: '43 goals' },
      { name: 'Roy Keane', born: 1971, clue: '39 goals' },
      { name: 'Kevin Doyle', born: 1983, clue: '37 goals' },
      { name: 'Ian Harte', clue: '28 goals' },
      { name: 'Rory Delap', clue: '23 goals' },
      { name: 'Séamus Coleman', clue: '22 goals' },
    ],
    near: [
      { name: 'Stephen Hunt', born: 1981, note: '21 goals, 1 short' },
      { name: 'Stephen Ireland', note: '19 goals, 3 short' },
      { name: 'Denis Irwin', note: '18 goals, 4 short' },
    ] },
  // The one-goal cut (Alonso 26, Cazorla 25) is the same on the league and on
  // Soccerbase season by season. Arteta is 41 on the league, 42 on Soccerbase
  // and Wikipedia: seventh either way. Mikel Merino is the top-scoring Spaniard
  // now in the league, on 12, fourteen short of tenth; Rodri is at Barcelona.
  // Two near names only: thirteenth is Deulofeu and Michu level on 20.
  // Marcos Alonso (born 1990) is in the pool as "Marcos Alonso Mendoza", hence
  // the pin: with a birth year alone he became a second entry in the guess box.
  { id: 'premier-league-spanish-scorers', checked: '2026-11-25', until: '2027-08-01', kind: 'player',
    title: 'Premier League goals by Spaniards',
    note: 'Nationality as the league lists it, 1992 to 2026, on the league’s count.',
    asOf: '2026-11-25',
    source: 'Premier League stats feed, all-time scorers with each player’s country (read 25 Nov 2026); Soccerbase season pages summed per player; Wikipedia career tables',
    slots: [
      { name: 'Fernando Torres', clue: '85 goals' },
      { name: 'David Silva', clue: '60 goals' },
      { name: 'Diego Costa', clue: '53 goals' },
      { name: 'Juan Mata', clue: '52 goals' },
      { name: 'Cesc Fàbregas', clue: '50 goals' },
      { name: 'Ayoze Pérez', clue: '45 goals' },
      { name: 'Mikel Arteta', clue: '41 goals' },
      { name: 'Pedro', born: 1987, clue: '29 goals' },
      { name: 'Rodrigo', born: 1991, clue: '27 goals' },
      { name: 'Marcos Alonso', pin: 'Q442838', clue: '26 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Santi Cazorla', note: '25 goals, 1 short' },
      { name: 'Rodri', born: 1996, note: '23 goals, 3 short' },
    ] },

  // ⚠️ MUST RUN BEFORE 7 JANUARY 2027: the Asian Cup starts that day, Japan are
  // in it, and Nagatomo (146, in the 2026 World Cup squad) may play. The ten
  // and the order cannot change (he is 19 clear of third). The cut is one cap
  // between men who finished in 2010, 2018 and 2019; Nakamura got to 98 first.
  // Kawaguchi is 116 on RSSSF, Wikipedia and the Japanese press; Transfermarkt's
  // 118 is the outlier.
  { id: 'japan-caps', checked: '2026-11-25', until: '2027-01-07', kind: 'player',
    title: 'Most Japan caps (men)',
    note: 'Japan men’s caps to 25 November 2026. Ties go to whoever got there first.',
    asOf: '2026-11-25',
    source: 'RSSSF Japan record internationals (to 30 Jun 2026); Wikipedia Japan most appearances (rev 22 Nov 2026, citing the JFA); Transfermarkt (live, 25 Nov 2026); Japanese press for Kawaguchi 116',
    slots: [
      { name: 'Yasuhito Endo', clue: '152 caps' },
      { name: 'Yuto Nagatomo', clue: '146 caps' },
      { name: 'Maya Yoshida', clue: '127 caps' },
      { name: 'Masami Ihara', clue: '122 caps' },
      { name: 'Shinji Okazaki', clue: '119 caps' },
      { name: 'Yoshikatsu Kawaguchi', clue: '116 caps' },
      { name: 'Makoto Hasebe', clue: '114 caps' },
      { name: 'Yuji Nakazawa', clue: '110 caps' },
      { name: 'Shunsuke Nakamura', clue: '98 caps' },
      { name: 'Keisuke Honda', clue: '98 caps' },
    ],
    near: [
      { name: 'Shinji Kagawa', note: '97 caps, 1 short' },
      { name: 'Eiji Kawashima', note: '95 caps, 3 short' },
      { name: 'Yasuyuki Konno', note: '93 caps, 5 short' },
    ] },
  // Çalhanoğlu is the only man in the ten still playing: 109 at the end of the
  // World Cup, one cap in the autumn, 110 on Wikipedia's squad table of 19 Nov.
  // He is two behind Hakan Şükür and the next matches are in the March window,
  // hence the `until`. The cut is one cap between two men long retired. The
  // federation's own list (tff.org) refuses reads.
  { id: 'turkey-caps', checked: '2026-11-25', until: '2027-03-22', kind: 'player',
    title: 'Most Turkey caps (men)',
    note: 'Turkey men’s caps to 25 November 2026.',
    asOf: '2026-11-25',
    source: 'RSSSF Turkey record internationals (to 25 Jun 2026); Transfermarkt record internationals (live, 25 Nov 2026); Wikipedia Turkey squad table (19 Nov 2026) for Çalhanoğlu 110',
    slots: [
      { name: 'Rüştü Reçber', clue: '120 caps' },
      { name: 'Hakan Şükür', clue: '112 caps' },
      { name: 'Hakan Çalhanoğlu', clue: '110 caps' },
      { name: 'Bülent Korkmaz', clue: '102 caps' },
      { name: 'Emre Belözoğlu', clue: '101 caps' },
      { name: 'Arda Turan', clue: '100 caps' },
      { name: 'Tugay Kerimoğlu', clue: '94 caps' },
      { name: 'Alpay Özalan', clue: '90 caps' },
      { name: 'Hamit Altıntop', clue: '82 caps' },
      { name: 'Mehmet Topal', clue: '81 caps' },
    ],
    near: [
      { name: 'Tuncay Şanlı', note: '80 caps, 1 short' },
      { name: 'Burak Yılmaz', note: '77 caps, 4 short' },
      { name: 'Ogün Temizkanoğlu', note: '76 caps, 5 short' },
    ] },
  // RSSSF and Transfermarkt agree on all fourteen men. Isla is 144 (RSSSF's
  // match list, Spanish Wikipedia cap by cap, the Chilean press); English
  // Wikipedia's 145 stands alone. ⚠️ Leonel Sánchez is 84 on FIFA, RSSSF and
  // Transfermarkt, 85 in the Chilean press and on English Wikipedia: tenth on
  // either, and the note names the count. Alexis, Vidal, Vargas and Aránguiz
  // were not capped in autumn 2026; a recall in March would move a number.
  // Two near names only: thirteenth is Mena and Tapia level on 73.
  { id: 'chile-caps', checked: '2026-11-25', until: '2027-03-22', kind: 'player',
    title: 'Most Chile caps (men)',
    note: 'Chile men’s caps to 25 November 2026. Leonel Sánchez on FIFA’s count.',
    asOf: '2026-11-25',
    source: 'RSSSF Chile record internationals (to 9 Jun 2026); Transfermarkt record internationals (live, 25 Nov 2026); FIFA’s feature on Leonel Sánchez (84); Spanish Wikipedia, Isla cap by cap (144)',
    slots: [
      { name: 'Alexis Sánchez', clue: '168 caps' },
      { name: 'Gary Medel', clue: '161 caps' },
      { name: 'Claudio Bravo', clue: '150 caps' },
      { name: 'Arturo Vidal', clue: '147 caps' },
      { name: 'Mauricio Isla', clue: '144 caps' },
      { name: 'Eduardo Vargas', clue: '120 caps' },
      { name: 'Gonzalo Jara', clue: '115 caps' },
      { name: 'Jean Beausejour', clue: '109 caps' },
      { name: 'Charles Aránguiz', clue: '103 caps' },
      { name: 'Leonel Sánchez', clue: '84 caps' },
    ],
    nearMax: 2,
    near: [
      { name: 'Jorge Valdivia', note: '79 caps, 5 short' },
      { name: 'Matías Fernández', note: '74 caps, 10 short' },
    ] },
  // The DFB's own data centre, player by player: Zorc 131 (Transfermarkt's 130
  // is the outlier), and the one-goal cut, Wosab 60 against Koller 59, for
  // both men. Wosab's 60 are all Bundesliga (his line starts 24 Aug 1963).
  // Nobody in the ten is at the club; Guirassy was on 38 at the end of
  // 2025-26. Two near names only: thirteenth is Mill and Ewerthon level on 47.
  // Shares only Zorc and Reus with borussia-dortmund-appearances.
  { id: 'dortmund-bundesliga-goals', club: 'borussia-dortmund', checked: '2026-11-25', until: '2027-06-01', kind: 'player',
    title: 'Dortmund’s Bundesliga goals',
    note: 'Bundesliga only, 1963 to the end of 2025-26.',
    asOf: '2026-11-25',
    source: 'DFB data centre, each player’s Bundesliga games and goals by club (read 25 Nov 2026); Transfermarkt Dortmund record scorers, Bundesliga only; German Wikipedia',
    slots: [
      { name: 'Manfred Burgsmüller', clue: '135 goals' },
      { name: 'Michael Zorc', clue: '131 goals' },
      { name: 'Marco Reus', clue: '120 goals' },
      { name: 'Lothar Emmerich', clue: '115 goals' },
      { name: 'Stéphane Chapuisat', clue: '102 goals' },
      { name: 'Pierre-Emerick Aubameyang', clue: '98 goals' },
      { name: 'Robert Lewandowski', clue: '74 goals' },
      { name: 'Andreas Möller', clue: '71 goals' },
      { name: 'Erling Haaland', clue: '62 goals' },
      { name: 'Reinhold Wosab', clue: '60 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Jan Koller', note: '59 goals, 1 short' },
      { name: 'Lars Ricken', note: '49 goals, 11 short' },
    ] },
  // The Italian count. Altafini is 97 on four Italian sources (Italian
  // Wikipedia splits it 71 league, 11 cups, 15 Europe); Transfermarkt's 89 is
  // short on his Fairs Cup goals. Careca is 96 on Wikipedia, UEFA.com and Sky,
  // 95 on 10maggio87: ninth either way. Sallustro is 107 on some counts; every
  // source read prints 108. Top scorer now at the club: Politano on 38.
  { id: 'napoli-top-scorers', club: 'napoli', checked: '2026-11-25', until: '2027-12-31', kind: 'player',
    title: 'Napoli’s all-time top scorers',
    note: 'All official matches, 1926 to 2026.',
    asOf: '2026-11-25',
    source: 'Wikipedia SSC Napoli records (rev 16 Sep 2026); 10maggio87.it all-time scorers; Italian Wikipedia (8 Nov 2026); UEFA.com (23 Oct 2019) and Sky Sport Italia (June 2020) for the older eight',
    slots: [
      { name: 'Dries Mertens', clue: '148 goals' },
      { name: 'Lorenzo Insigne', clue: '122 goals' },
      { name: 'Marek Hamšík', clue: '121 goals' },
      { name: 'Diego Maradona', clue: '115 goals' },
      { name: 'Attila Sallustro', clue: '108 goals' },
      { name: 'Edinson Cavani', clue: '104 goals' },
      { name: 'Antonio Vojak', clue: '103 goals' },
      { name: 'José Altafini', clue: '97 goals' },
      { name: 'Careca', clue: '96 goals' },
      { name: 'Gonzalo Higuaín', clue: '91 goals' },
    ],
    near: [
      { name: 'José Callejón', note: '82 goals, 9 short' },
      { name: 'Giuseppe Savoldi', note: '77 goals, 14 short' },
      { name: 'Victor Osimhen', note: '76 goals, 15 short' },
    ] },
  // The list for 1 January. Exactly ten men have won it twice or more, so the
  // cut is 2 against 1; Kane's win on 26 Oct 2026 was his first. The FIFA
  // Ballon d'Or years (2010 to 2015) count, as France Football counts them:
  // that is how Messi has 8 and Cristiano Ronaldo 5. Eight places are set by
  // "first to get there": Cruyff 1974, Platini 1985, Van Basten 1992; Di
  // Stéfano 1959, Beckenbauer 1976, Keegan 1979, Rummenigge 1981, Ronaldo 2002.
  // ⚠️ TWO RONALDOS, hence the birth years, and the near name Luis Suárez is
  // the Spaniard born 1935 (winner in 1960): he needs his own pin, because
  // PLAYER_PINS sends the name to the Uruguayan. Thirty-eight men have won it
  // once; the three near names are the one-time winners with most second places.
  { id: 'ballon-dor-wins', checked: '2026-11-25', until: '2027-09-01', kind: 'player',
    title: 'Most Ballon d’Or wins',
    note: 'Men’s award, 1956 to 2026; the FIFA Ballon d’Or years count. Level players: first to get there.',
    asOf: '2026-11-25',
    source: 'France Football roll of honour (francefootball.fr, read 25 Nov 2026); ballondor.com winners 1956-2026; RSSSF European Footballer of the Year (to 2024); Wikipedia wins by player (rev 17 Nov 2026)',
    slots: [
      { name: 'Lionel Messi', clue: '8 wins' },
      { name: 'Cristiano Ronaldo', born: 1985, clue: '5 wins' },
      { name: 'Johan Cruyff', clue: '3 wins' },
      { name: 'Michel Platini', clue: '3 wins' },
      { name: 'Marco van Basten', clue: '3 wins' },
      { name: 'Alfredo Di Stéfano', clue: '2 wins' },
      { name: 'Franz Beckenbauer', clue: '2 wins' },
      { name: 'Kevin Keegan', clue: '2 wins' },
      { name: 'Karl-Heinz Rummenigge', clue: '2 wins' },
      { name: 'Ronaldo', born: 1976, clue: '2 wins' },
    ],
    near: [
      { name: 'Luis Suárez', pin: 'Q270367', note: '1 win, 1 short' },
      { name: 'Eusébio', note: '1 win, 1 short' },
      { name: 'Bobby Charlton', note: '1 win, 1 short' },
    ] },

  // ── February 2027 batch, added 14 Dec 2026 ─────────────────────────────────
  // Twenty-eight lists for 1 to 28 February, written here in the order they
  // are played. Each was researched from two or more sources on 13 Dec 2026
  // and then re-derived by a second, independent checker told to break it;
  // where the checker asked for a change it is made here (Colombia's count,
  // Inter's and Southampton's near names, Southampton's and Greece's notes,
  // Greece's two pool spellings, the AZ fold in CLUB_CANON). Reports and every
  // URL read: ~/ball-iq-audit/2026-12-13/top10-february/ (research-A.md,
  // verify-A.md, research-B.md, verify-B.md). Checked and kept back for later:
  // the Romanian and Czech scorers, Wolves' and Stoke's Premier League games,
  // the MLS 2026 and Saudi 2025-26 tables, the 2025 Ballon d'Or ranking. Held:
  // Middlesbrough's Premier League goals and Peru caps (a count still open).
  // The national lists are dated 13 Dec 2026: there is no men's window before
  // 22 March 2027 (the 2027 Asian Cup moved to December 2027).

  // A finished league phase. Nothing can change it.
  { id: 'champions-league-2025-26-league-phase', checked: '2026-12-13', until: '2027-12-31', kind: 'club',
    title: 'Champions League 2025-26 table',
    note: 'Points in the 2025-26 league phase (8 games). Level clubs by goal difference, then goals.',
    asOf: '2026-12-13',
    source: 'Wikipedia 2025-26 UEFA Champions League league phase (table); ESPN standings 2025-26 (all 36 clubs on 8 played): the top fifteen agree',
    slots: [
      { name: 'Arsenal', clue: '24 points' },
      { name: 'Bayern Munich', clue: '21 points' },
      { name: 'Liverpool', clue: '18 points' },
      { name: 'Tottenham Hotspur', clue: '17 points' },
      { name: 'Barcelona', clue: '16 points' },
      { name: 'Chelsea', clue: '16 points' },
      { name: 'Sporting CP', clue: '16 points' },
      { name: 'Manchester City', clue: '16 points' },
      { name: 'Real Madrid', clue: '15 points' },
      { name: 'Inter Milan', clue: '15 points' },
    ],
    near: [
      { name: 'Paris Saint-Germain', note: '14 points, 1 short' },
      { name: 'Newcastle United', note: '14 points, 1 short' },
      { name: 'Juventus', note: '13 points, 2 short' },
    ] },
  // Wolves were relegated in May 2026: closed until August 2027.
  { id: 'wolves-premier-league-goals', club: 'wolves', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Wolves’ Premier League goals',
    note: 'Premier League only, 2003 to 2026. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Wolves record table (Premier League, goals); Soccerbase Wolves squad pages 2003-04, 2009-12, 2018-26, summed; Wikipedia career tables: every number agrees',
    slots: [
      { name: 'Raúl Jiménez', born: 1991, clue: '40 goals' },
      { name: 'Matheus Cunha', clue: '29 goals' },
      { name: 'Hwang Hee-chan', clue: '24 goals' },
      { name: 'Steven Fletcher', born: 1987, clue: '22 goals' },
      { name: 'Rúben Neves', clue: '21 goals' },
      { name: 'Kevin Doyle', born: 1983, clue: '18 goals' },
      { name: 'Diogo Jota', clue: '16 goals' },
      { name: 'Matt Jarvis', clue: '15 goals' },
      { name: 'Jørgen Strand Larsen', clue: '15 goals' },
      { name: 'Daniel Podence', clue: '12 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Matt Doherty', note: '11 goals, 1 short' },
      { name: 'Pedro Neto', born: 2000, note: '11 goals, 1 short' },
    ] },
  // Serie A only: Milan's all-competition scorers are a different list. No
  // current Milan player has more than 47.
  { id: 'ac-milan-serie-a-goals', club: 'ac-milan', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Milan’s Serie A goals',
    note: 'Serie A only, from 1929: Serie B, cups and Europe not counted.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Milan record table (Serie A, goals); Italian Wikipedia season tables, Serie A rows summed; English Wikipedia infoboxes: the same ten, one-goal differences that move no place',
    slots: [
      { name: 'Gunnar Nordahl', clue: '210 goals' },
      { name: 'Andriy Shevchenko', clue: '127 goals' },
      { name: 'Gianni Rivera', clue: '122 goals' },
      { name: 'José Altafini', clue: '120 goals' },
      { name: 'Aldo Boffi', clue: '108 goals' },
      { name: 'Marco van Basten', clue: '90 goals' },
      { name: 'Renzo Burini', clue: '88 goals' },
      { name: 'Nils Liedholm', clue: '80 goals' },
      { name: 'Kaká', clue: '77 goals' },
      { name: 'Zlatan Ibrahimović', clue: '76 goals' },
    ],
    near: [
      { name: 'Filippo Inzaghi', note: '73 goals, 3 short' },
      { name: 'Pierino Prati', note: '73 goals, 3 short' },
      { name: 'Pietro Arcari', note: '68 goals, 8 short' },
    ] },
  // Held in January for one-cap differences; settled now: Wikipedia's table,
  // the players' own pages and 11v11 agree (Transfermarkt is the outlier).
  // Ronaldo has retired from international football, so 234 is final.
  { id: 'portugal-caps', checked: '2026-12-13', until: '2027-03-22', kind: 'player',
    title: 'Most Portugal caps (men)',
    note: 'Portugal men’s caps to 13 Dec 2026, Wikipedia’s count.',
    asOf: '2026-12-13',
    source: 'Wikipedia Portugal national team, most appearances (updated 17 Nov 2026); 11v11 Portugal appearances (to 17 Nov 2026); player infoboxes; RSSSF record internationals for the retired near names',
    slots: [
      { name: 'Cristiano Ronaldo', born: 1985, clue: '234 caps' },
      { name: 'João Moutinho', clue: '146 caps' },
      { name: 'Pepe', born: 1983, clue: '141 caps' },
      { name: 'Luís Figo', clue: '127 caps' },
      { name: 'Bernardo Silva', clue: '116 caps' },
      { name: 'Nani', clue: '112 caps' },
      { name: 'Fernando Couto', clue: '110 caps' },
      { name: 'Rui Patrício', clue: '108 caps' },
      { name: 'Bruno Fernandes', clue: '99 caps' },
      { name: 'Bruno Alves', clue: '96 caps' },
    ],
    near: [
      { name: 'Rui Costa', note: '94 caps, 2 short' },
      { name: 'Ricardo Carvalho', note: '89 caps, 7 short' },
      { name: 'Pauleta', note: '88 caps, 8 short' },
    ] },
  // ⚠️ THE KREMERS TWINS share a surname and a birth date, so no `born` can
  // tell them apart; their first names do. Helmut is the pool's entry, Erwin
  // is not in the pool and becomes his own extra entry, so typing "Kremers"
  // offers both. Erwin is 49 to 51 and Helmut 45 or 46 across the counts:
  // neither range crosses a neighbour.
  { id: 'schalke-bundesliga-goals', club: 'schalke-04', checked: '2026-12-13', until: '2027-06-01', kind: 'player',
    title: 'Schalke’s Bundesliga goals',
    note: 'Bundesliga only, from 1963: 2. Bundesliga goals not counted. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Schalke record table (Bundesliga, goals); fussballdaten.de season tables; RSSSF Erwin and Helmut Kremers files; DFB data centre (Bundesliga and 2. Bundesliga apart): the ten and the cut agree on every count',
    slots: [
      { name: 'Klaus Fischer', clue: '182 goals' },
      { name: 'Klaas-Jan Huntelaar', clue: '84 goals' },
      { name: 'Ebbe Sand', clue: '73 goals' },
      { name: 'Kevin Kuranyi', clue: '71 goals' },
      { name: 'Olaf Thon', clue: '52 goals' },
      { name: 'Erwin Kremers', clue: '50 goals' },
      { name: 'Ingo Anderbrügge', clue: '46 goals' },
      { name: 'Helmut Kremers', clue: '45 goals' },
      { name: 'Rüdiger Abramczik', clue: '44 goals' },
      { name: 'Gerald Asamoah', clue: '44 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Jefferson Farfán', note: '39 goals, 5 short' },
      { name: 'Klaus Täuber', note: '39 goals, 5 short' },
    ] },
  // The league's own final table. Nothing can change it. AZ is one club in the
  // guess box, written "AZ Alkmaar" (see 'az 67' and 'az' in CLUB_CANON).
  { id: 'eredivisie-2025-26-table', checked: '2026-12-13', until: '2027-12-31', kind: 'club',
    title: 'Eredivisie 2025-26: the top ten',
    note: 'Points in the 2025-26 Eredivisie, final table.',
    asOf: '2026-12-13',
    source: 'Wikipedia 2025-26 Eredivisie (final table, all 34 played); Transfermarkt final table; ESPN standings: all eighteen rows agree',
    slots: [
      { name: 'PSV', clue: '84 points' },
      { name: 'Feyenoord', clue: '65 points' },
      { name: 'NEC Nijmegen', clue: '59 points' },
      { name: 'FC Twente', clue: '58 points' },
      { name: 'Ajax', clue: '56 points' },
      { name: 'FC Utrecht', clue: '53 points' },
      { name: 'AZ Alkmaar', clue: '52 points' },
      { name: 'Heerenveen', clue: '51 points' },
      { name: 'Groningen', clue: '48 points' },
      { name: 'Sparta Rotterdam', clue: '43 points' },
    ],
    near: [
      { name: 'Fortuna Sittard', note: '39 points, 4 short' },
      { name: 'Go Ahead Eagles', note: '38 points, 5 short' },
      { name: 'Excelsior', note: '38 points, 5 short' },
    ] },
  // Blackburn are in the Championship in 2026-27. Soccerbase's 1994-95 pages
  // are empty, so that season is the season article's squad table.
  { id: 'blackburn-premier-league-goals', club: 'blackburn-rovers', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Blackburn’s Premier League goals',
    note: 'Premier League only, 1992 to 2012. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Blackburn record table (Premier League, goals); Soccerbase Blackburn squad pages season by season; Wikipedia 1992-93, 1993-94 and 1994-95 season articles; Wikipedia career tables',
    slots: [
      { name: 'Alan Shearer', clue: '112 goals' },
      { name: 'Chris Sutton', clue: '47 goals' },
      { name: 'Kevin Gallacher', clue: '46 goals' },
      { name: 'Benni McCarthy', clue: '37 goals' },
      { name: 'Morten Gamst Pedersen', clue: '34 goals' },
      { name: 'David Dunn', born: 1979, clue: '31 goals' },
      { name: 'Andy Cole', born: 1971, clue: '27 goals' },
      { name: 'Jason Wilcox', clue: '27 goals' },
      { name: 'Tim Sherwood', clue: '25 goals' },
      { name: 'Jason Roberts', born: 1978, clue: '24 goals' },
    ],
    near: [
      { name: 'Roque Santa Cruz', note: '23 goals, 1 short' },
      { name: 'Mike Newell', note: '22 goals, 2 short' },
      { name: 'Damien Duff', note: '21 goals, 3 short' },
    ] },
  // Fifth and sixth settled on the FA's own table: Baroš 93 (Transfermarkt's 94
  // is the outlier), Souček 94 after his cap against Spain on 12 Nov 2026.
  // Šmicer's first cap was for Czechoslovakia, hence 80.
  { id: 'czech-republic-caps', checked: '2026-12-13', until: '2027-03-22', kind: 'player',
    title: 'Most Czech Republic caps (men)',
    note: 'Caps for the Czech Republic since 1994, to 13 Dec 2026. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'FAČR most caps (fotbal.cz); RSSSF Czech record internationals (to 25 Jun 2026); Wikipedia Czech Republic national team (updated 15 Nov 2026) and infoboxes; Transfermarkt record internationals',
    slots: [
      { name: 'Petr Čech', clue: '124 caps' },
      { name: 'Karel Poborský', clue: '118 caps' },
      { name: 'Tomáš Rosický', clue: '105 caps' },
      { name: 'Jaroslav Plašil', clue: '103 caps' },
      { name: 'Tomáš Souček', clue: '94 caps' },
      { name: 'Milan Baroš', clue: '93 caps' },
      { name: 'Jan Koller', clue: '91 caps' },
      { name: 'Pavel Nedvěd', clue: '91 caps' },
      { name: 'Vladimír Darida', clue: '80 caps' },
      { name: 'Vladimír Šmicer', clue: '80 caps' },
    ],
    near: [
      { name: 'Tomáš Ujfaluši', note: '78 caps, 2 short' },
      { name: 'Marek Jankulovski', note: '78 caps, 2 short' },
      { name: 'Vratislav Lokvenc', note: '74 caps, 6 short' },
    ] },
  // Serie A only (from 1929). Immobile has retired; the best current Lazio
  // scorer is fourteen short of tenth.
  { id: 'lazio-serie-a-goals', club: 'lazio', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Lazio’s Serie A goals',
    note: 'Serie A only, from 1929: Serie B goals not counted.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Lazio record table (Serie A, goals); Italian Wikipedia Lazio statistics and records (Serie A goals) and season tables, Serie A rows summed; English infoboxes for the near names',
    slots: [
      { name: 'Ciro Immobile', clue: '169 goals' },
      { name: 'Silvio Piola', clue: '143 goals' },
      { name: 'Giuseppe Signori', clue: '107 goals' },
      { name: 'Tommaso Rocchi', clue: '82 goals' },
      { name: 'Giorgio Chinaglia', clue: '77 goals' },
      { name: 'Aldo Puccinelli', clue: '76 goals' },
      { name: 'Bruno Giordano', clue: '68 goals' },
      { name: 'Sergej Milinković-Savić', clue: '57 goals' },
      { name: 'Miroslav Klose', clue: '54 goals' },
      { name: 'Renzo Garlaschelli', clue: '49 goals' },
    ],
    near: [
      { name: 'Goran Pandev', note: '48 goals, 1 short' },
      { name: 'Luis Alberto', born: 1992, note: '47 goals, 2 short' },
      { name: 'Felipe Anderson', note: '45 goals, 4 short' },
    ] },
  // A finished season. The 2025-26 La Liga table itself has a tie at tenth;
  // the goals do not.
  { id: 'la-liga-2025-26-club-goals', checked: '2026-12-13', until: '2027-12-31', kind: 'club',
    title: 'La Liga goals, 2025-26',
    note: 'Goals scored by each club in the 2025-26 La Liga. Level clubs alphabetically.',
    asOf: '2026-12-13',
    source: 'Wikipedia 2025-26 La Liga (final table, goals for); Transfermarkt final table; ESPN standings: all twenty figures agree',
    slots: [
      { name: 'Barcelona', clue: '95 goals' },
      { name: 'Real Madrid', clue: '77 goals' },
      { name: 'Villarreal', clue: '72 goals' },
      { name: 'Atlético Madrid', clue: '62 goals' },
      { name: 'Real Betis', clue: '59 goals' },
      { name: 'Real Sociedad', clue: '59 goals' },
      { name: 'Celta Vigo', clue: '53 goals' },
      { name: 'Elche', clue: '49 goals' },
      { name: 'Levante', clue: '47 goals' },
      { name: 'Mallorca', clue: '47 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Sevilla', note: '46 goals, 1 short' },
      { name: 'Valencia', note: '46 goals, 1 short' },
    ] },
  // The vote of 26 Oct 2026. Final.
  { id: 'ballon-dor-2026-ranking', checked: '2026-12-13', until: '2027-12-31', kind: 'player',
    title: 'Ballon d’Or 2026: the top ten',
    note: 'Points in the 2026 men’s Ballon d’Or vote, 100 jurors.',
    asOf: '2026-12-13',
    source: 'Wikipedia 2026 Ballon d’Or (ranking with points); ESPN full ranking 1-30 (30 Oct 2026); BBC; Le Parisien; ballondor.com detailed ranking: the same thirteen numbers',
    slots: [
      { name: 'Harry Kane', clue: '1,055 points' },
      { name: 'Kylian Mbappé', clue: '1,027 points' },
      { name: 'Lamine Yamal', clue: '881 points' },
      { name: 'Rodri', born: 1996, clue: '726 points' },
      { name: 'Lionel Messi', clue: '612 points' },
      { name: 'Khvicha Kvaratskhelia', clue: '541 points' },
      { name: 'Ousmane Dembélé', born: 1997, clue: '418 points' },
      { name: 'Erling Haaland', clue: '378 points' },
      { name: 'Michael Olise', clue: '296 points' },
      { name: 'Fabián Ruiz', clue: '201 points' },
    ],
    near: [
      { name: 'Jude Bellingham', note: '107 points, 94 short' },
      { name: 'Pau Cubarsí', note: '101 points, 100 short' },
      { name: 'Achraf Hakimi', note: '65 points, 136 short' },
    ] },
  // The cut is one cap between two active men; counted line-up by line-up
  // through 17 Nov 2026. Norway's first 2027 match is on 27 March.
  { id: 'norway-caps', checked: '2026-12-13', until: '2027-03-22', kind: 'player',
    title: 'Most Norway caps (men)',
    note: 'Norway men’s caps to 13 December 2026. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'RSSSF Norway most caps and its 2026 line-ups (through 17 Nov 2026); Wikipedia Norway national team and infoboxes; NFF squad page; Transfermarkt record internationals',
    slots: [
      { name: 'John Arne Riise', clue: '110 caps' },
      { name: 'Thorbjørn Svenssen', clue: '104 caps' },
      { name: 'Henning Berg', clue: '100 caps' },
      { name: 'Erik Thorstvedt', clue: '97 caps' },
      { name: 'John Carew', clue: '91 caps' },
      { name: 'Brede Hangeland', clue: '91 caps' },
      { name: 'Øyvind Leonhardsen', clue: '86 caps' },
      { name: 'Morten Gamst Pedersen', clue: '83 caps' },
      { name: 'Kjetil Rekdal', clue: '83 caps' },
      { name: 'Ørjan Nyland', clue: '80 caps' },
    ],
    nearMax: 2,
    near: [
      { name: 'Steffen Iversen', note: '79 caps, 1 short' },
      { name: 'Martin Ødegaard', note: '79 caps, 1 short' },
    ] },
  // Luuk de Jong has left PSV; the best current PSV scorer is far from the cut.
  { id: 'psv-eredivisie-goals', club: 'psv', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'PSV’s Eredivisie goals',
    note: 'Eredivisie only, 1956 to today.',
    asOf: '2026-12-13',
    source: 'Transfermarkt PSV record table (Eredivisie, goals); voetbalstats.nl PSV Eredivisie scorers; worldfootball.net (Feb 2025); PSV’s own site (Van der Kuijlen 308)',
    slots: [
      { name: 'Willy van der Kuijlen', clue: '308 goals' },
      { name: 'Luuk de Jong', clue: '151 goals' },
      { name: 'Coen Dillen', clue: '120 goals' },
      { name: 'Luc Nilis', clue: '110 goals' },
      { name: 'Hallvar Thoresen', clue: '106 goals' },
      { name: 'Mateja Kežman', clue: '105 goals' },
      { name: 'Romário', clue: '98 goals' },
      { name: 'Wim Kieft', clue: '90 goals' },
      { name: 'René van de Kerkhof', clue: '85 goals' },
      { name: 'Harry Lubse', clue: '81 goals' },
    ],
    near: [
      { name: 'Jan Vennegoor of Hesselink', note: '75 goals, 6 short' },
      { name: 'Jurrie Koolhof', note: '69 goals, 12 short' },
      { name: 'Ruud van Nistelrooy', note: '62 goals, 19 short' },
    ] },
  // Swansea are in the Championship in 2026-27. André Ayew, not Jordan (8).
  { id: 'swansea-premier-league-goals', club: 'swansea-city', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Swansea’s Premier League goals',
    note: 'Premier League only, 2011 to 2018. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Swansea record table (Premier League, goals); Soccerbase Swansea squad pages 2011-12 to 2017-18; Wikipedia career tables (Bony 27; Transfermarkt alone has 28)',
    slots: [
      { name: 'Gylfi Sigurdsson', clue: '34 goals' },
      { name: 'Wilfried Bony', clue: '27 goals' },
      { name: 'Michu', clue: '20 goals' },
      { name: 'Nathan Dyer', clue: '17 goals' },
      { name: 'Wayne Routledge', clue: '16 goals' },
      { name: 'Danny Graham', born: 1985, clue: '15 goals' },
      { name: 'Fernando Llorente', clue: '15 goals' },
      { name: 'Bafétimbi Gomis', clue: '13 goals' },
      { name: 'André Ayew', born: 1989, clue: '12 goals' },
      { name: 'Ki Sung-yueng', clue: '12 goals' },
    ],
    near: [
      { name: 'Jonjo Shelvey', note: '10 goals, 2 short' },
      { name: 'Jonathan de Guzmán', note: '9 goals, 3 short' },
      { name: 'Scott Sinclair', note: '9 goals, 3 short' },
    ] },
  // ⚠️ "Edu" here is the Brazilian born 1979, who is not in the pool; the
  // pool's only Edu (born 1978, Arsenal) is a different man, so he is accepted
  // for that slot too (see `player` in gen-top10.mjs).
  { id: 'real-betis-la-liga-goals', club: 'real-betis', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Betis’ La Liga goals',
    note: 'La Liga only. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Betis record table (La Liga, goals); Spanish Wikipedia Betis scorers and statistics annexes (1.ª Div.); Real Betis’ own site (Sep 2024); Marca (9 Apr 2020)',
    slots: [
      { name: 'Poli Rincón', clue: '78 goals' },
      { name: 'Rubén Castro', clue: '77 goals' },
      { name: 'Alfonso Pérez', clue: '69 goals' },
      { name: 'Fernando Ansola', clue: '54 goals' },
      { name: 'Joaquín', born: 1981, clue: '53 goals' },
      { name: 'Julio Cardeñosa', clue: '39 goals' },
      { name: 'Borja Iglesias', clue: '39 goals' },
      { name: 'Finidi George', clue: '38 goals' },
      { name: 'Gabriel Calderón', clue: '37 goals' },
      { name: 'Edu', born: 1979, clue: '36 goals' },
    ],
    near: [
      { name: 'Rogelio Sosa', note: '34 goals, 2 short' },
      { name: 'Luis Aragonés', note: '33 goals, 3 short' },
      { name: 'Ricardo Oliveira', note: '32 goals, 4 short' },
    ] },
  // ONE COUNT THROUGHOUT: RSSSF's and Wikipedia's (James 131, Ospina 130,
  // Falcao 104, Rincón 84). The Colombian FA's own count has James and Ospina
  // level on 131; every statistics page a fan can check has James first.
  { id: 'colombia-caps', checked: '2026-12-13', until: '2027-03-22', kind: 'player',
    title: 'Most Colombia caps (men)',
    note: 'Colombia men’s caps to 13 December 2026. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'RSSSF century list (to 1 Sep 2026) and Colombia record internationals; English Wikipedia Colombia national team and records page (17 Nov 2026); 11v11; national-football-teams.com',
    slots: [
      { name: 'James Rodríguez', clue: '131 caps' },
      { name: 'David Ospina', clue: '130 caps' },
      { name: 'Juan Cuadrado', clue: '116 caps' },
      { name: 'Carlos Valderrama', clue: '111 caps' },
      { name: 'Radamel Falcao', clue: '104 caps' },
      { name: 'Mario Yepes', clue: '102 caps' },
      { name: 'Leonel Álvarez', clue: '101 caps' },
      { name: 'Davinson Sánchez', clue: '89 caps' },
      { name: 'Carlos Sánchez', born: 1986, clue: '88 caps' },
      { name: 'Freddy Rincón', clue: '84 caps' },
    ],
    near: [
      { name: 'Luis Díaz', born: 1997, note: '79 caps, 5 short' },
      { name: 'Luis Carlos Perea', note: '78 caps, 6 short' },
      { name: 'Luis Amaranto Perea', note: '75 caps, 9 short' },
    ] },
  // Serie A only. Two Maldinis and two Baresis in the pool, hence the years.
  // No current Milan player is within 50 games of tenth.
  { id: 'ac-milan-serie-a-appearances', club: 'ac-milan', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Milan’s Serie A games',
    note: 'Serie A only, from 1929: Serie B, cups and Europe not counted.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Milan record table (Serie A, games); Italian Wikipedia season tables, Serie A rows summed; English Wikipedia career tables and infoboxes; Italian Wikipedia, Omero Tognon (294 in Serie A)',
    slots: [
      { name: 'Paolo Maldini', born: 1968, clue: '647 games' },
      { name: 'Gianni Rivera', clue: '500 games' },
      { name: 'Franco Baresi', born: 1960, clue: '470 games' },
      { name: 'Alessandro Costacurta', clue: '458 games' },
      { name: 'Mauro Tassotti', clue: '363 games' },
      { name: 'Nils Liedholm', clue: '360 games' },
      { name: 'Cesare Maldini', born: 1932, clue: '346 games' },
      { name: 'Massimo Ambrosini', clue: '344 games' },
      { name: 'Gennaro Gattuso', clue: '335 games' },
      { name: 'Clarence Seedorf', clue: '300 games' },
    ],
    near: [
      { name: 'Omero Tognon', note: '294 games, 6 short' },
      { name: 'Demetrio Albertini', note: '293 games, 7 short' },
      { name: 'Roberto Donadoni', note: '287 games, 13 short' },
    ] },
  // Bundesliga only: Schütz's Oberliga goals before 1963 are left out.
  // ⚠️ The pool has Aílton under his full name (Q160363, born 1973, Werder),
  // hence the pin: written "Aílton" alone he became a second entry, and a
  // right pick of the pool's man would have cost a life.
  { id: 'werder-bremen-bundesliga-goals', club: 'werder-bremen', checked: '2026-12-13', until: '2027-06-01', kind: 'player',
    title: 'Werder’s Bundesliga goals',
    note: 'Bundesliga only, from 1963: Oberliga goals not counted. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Werder record table (Bundesliga, goals); fussballdaten.de season tables; DFB data centre (Bundesliga and 2. Bundesliga apart); German Wikipedia Werder player list',
    slots: [
      { name: 'Claudio Pizarro', clue: '109 goals' },
      { name: 'Marco Bode', clue: '101 goals' },
      { name: 'Frank Neubarth', clue: '97 goals' },
      { name: 'Rudi Völler', clue: '97 goals' },
      { name: 'Aílton', pin: 'Q160363', clue: '88 goals' },
      { name: 'Werner Görts', clue: '73 goals' },
      { name: 'Arnold Schütz', clue: '69 goals' },
      { name: 'Uwe Reinders', clue: '67 goals' },
      { name: 'Norbert Meier', clue: '66 goals' },
      { name: 'Wynton Rufer', clue: '59 goals' },
    ],
    near: [
      { name: 'Andreas Herzog', note: '57 goals, 2 short' },
      { name: 'Jürgen Röber', note: '57 goals, 2 short' },
      { name: 'Horst-Dieter Höttges', note: '55 goals, 4 short' },
    ] },
  // The season ended on 2 Dec 2026. Bragantino above Vasco on goal difference
  // (both 15 wins), the league's order after wins.
  { id: 'brasileirao-2026-table', checked: '2026-12-13', until: '2027-12-31', kind: 'club',
    title: 'Brasileirão 2026: the top ten',
    note: 'Points in the 2026 Série A, final table. Level clubs by wins, then goal difference.',
    asOf: '2026-12-13',
    source: 'Wikipedia 2026 Campeonato Brasileiro Série A (final standings); Transfermarkt table Série A 2026; ESPN standings: the top fifteen agree',
    slots: [
      { name: 'Flamengo', clue: '82 points' },
      { name: 'Palmeiras', clue: '75 points' },
      { name: 'Cruzeiro', clue: '72 points' },
      { name: 'Fluminense', clue: '63 points' },
      { name: 'Bahia', clue: '60 points' },
      { name: 'Athletico Paranaense', clue: '58 points' },
      { name: 'Santos', clue: '56 points' },
      { name: 'Bragantino', clue: '53 points' },
      { name: 'Vasco da Gama', clue: '53 points' },
      { name: 'Atlético Mineiro', clue: '52 points' },
    ],
    near: [
      { name: 'São Paulo', note: '49 points, 3 short' },
      { name: 'Corinthians', note: '47 points, 5 short' },
      { name: 'Coritiba', note: '47 points, 5 short' },
    ] },
  // On the Premier League's own count (Le Tissier 100, Østenstad 28; Soccerbase
  // has 101 and 29). Its thirteenth place is a tie, so two near names only.
  { id: 'southampton-premier-league-goals', club: 'southampton', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Southampton’s Premier League goals',
    note: 'Premier League only, 1992 to 2025, on the league’s count. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'Premier League stats feed (all-time and Southampton by season); Transfermarkt Southampton record table (Premier League, goals); StatMuse; Wikipedia career tables',
    slots: [
      { name: 'Matt Le Tissier', clue: '100 goals' },
      { name: 'James Beattie', clue: '68 goals' },
      { name: 'James Ward-Prowse', clue: '49 goals' },
      { name: 'Marians Pahars', clue: '42 goals' },
      { name: 'Danny Ings', clue: '41 goals' },
      { name: 'Rickie Lambert', clue: '28 goals' },
      { name: 'Shane Long', clue: '28 goals' },
      { name: 'Egil Østenstad', clue: '28 goals' },
      { name: 'Jay Rodriguez', clue: '26 goals' },
      { name: 'Ché Adams', clue: '25 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Graziano Pellè', note: '23 goals, 2 short' },
      { name: 'Kevin Phillips', born: 1973, note: '22 goals, 3 short' },
    ] },
  // ⚠️ TWO POOL SPELLINGS: the pool has Charisteas as "Aggelos Charisteas"
  // (hence the pin) and Samaras as "Giorgos Samaras". Written any other way,
  // each becomes a second entry and a right pick of the pool's man costs a life.
  { id: 'greece-caps', checked: '2026-12-13', until: '2027-03-22', kind: 'player',
    title: 'Most Greece caps (men)',
    note: 'Greece men’s caps to 13 Dec 2026, Wikipedia’s count. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'Wikipedia Greece national team, most capped players (updated 16 Nov 2026); EU-Football.info (retired men); Transfermarkt record internationals; EPO and BBC line-ups, Greece v Serbia 16 Nov 2026 (Bakasetas 84)',
    slots: [
      { name: 'Giorgos Karagounis', clue: '139 caps' },
      { name: 'Theodoros Zagorakis', clue: '120 caps' },
      { name: 'Kostas Katsouranis', clue: '116 caps' },
      { name: 'Vasilis Torosidis', clue: '101 caps' },
      { name: 'Angelos Basinas', clue: '100 caps' },
      { name: 'Stratos Apostolakis', clue: '96 caps' },
      { name: 'Antonios Nikopolidis', clue: '90 caps' },
      { name: 'Sokratis Papastathopoulos', clue: '90 caps' },
      { name: 'Angelos Charisteas', pin: 'Q109417', clue: '88 caps' },
      { name: 'Anastasios Bakasetas', clue: '84 caps' },
    ],
    nearMax: 2,
    near: [
      { name: 'Dimitris Salpingidis', note: '82 caps, 2 short' },
      { name: 'Giorgos Samaras', note: '81 caps, 3 short' },
    ] },
  // Parma are in Serie A, but no current player has more than 14.
  { id: 'parma-serie-a-goals', club: 'parma', checked: '2026-12-13', until: '2027-06-01', kind: 'player',
    title: 'Parma’s Serie A goals',
    note: 'Serie A only, 1990 to 2026. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Parma record table (Serie A, goals); English and Italian Wikipedia career tables, Serie A rows summed; Italian Wikipedia, Alessandro Melli (season table)',
    slots: [
      { name: 'Hernán Crespo', clue: '72 goals' },
      { name: 'Alberto Gilardino', clue: '50 goals' },
      { name: 'Gianfranco Zola', clue: '49 goals' },
      { name: 'Marco Di Vaio', clue: '41 goals' },
      { name: 'Alessandro Melli', clue: '40 goals' },
      { name: 'Enrico Chiesa', clue: '33 goals' },
      { name: 'Faustino Asprilla', clue: '26 goals' },
      { name: 'Amauri', clue: '25 goals' },
      { name: 'Adriano', born: 1982, clue: '23 goals' },
      { name: 'Gervinho', clue: '23 goals' },
    ],
    near: [
      { name: 'Sebastian Giovinco', note: '22 goals, 1 short' },
      { name: 'Igor Budan', note: '20 goals, 3 short' },
      { name: 'Jonathan Biabiany', note: '20 goals, 3 short' },
    ] },
  // No current Feyenoord player is within reach; Berghuis is at Ajax.
  { id: 'feyenoord-eredivisie-goals', club: 'feyenoord', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Feyenoord’s Eredivisie goals',
    note: 'Eredivisie only, 1956 to today.',
    asOf: '2026-12-13',
    source: 'voetbalstats.nl Feyenoord Eredivisie scorers; Dutch Wikipedia Feyenoord top scorers (Eredivisie column, to 14 Jun 2026); Transfermarkt Feyenoord record table (Eredivisie, goals)',
    slots: [
      { name: 'Cor van der Gijp', clue: '162 goals' },
      { name: 'Ove Kindvall', clue: '129 goals' },
      { name: 'Dirk Kuyt', clue: '102 goals' },
      { name: 'Henk Schouten', clue: '89 goals' },
      { name: 'Peter Houtman', clue: '84 goals' },
      { name: 'Willem van Hanegem', clue: '81 goals' },
      { name: 'Coen Moulijn', clue: '78 goals' },
      { name: 'Jon Dahl Tomasson', clue: '75 goals' },
      { name: 'Piet Kruiver', clue: '74 goals' },
      { name: 'Steven Berghuis', clue: '70 goals' },
    ],
    near: [
      { name: 'André Hoekstra', note: '66 goals, 4 short' },
      { name: 'Theo de Jong', note: '61 goals, 9 short' },
      { name: 'Pierre van Hooijdonk', note: '60 goals, 10 short' },
    ] },
  // A finished season. Champions Porto are third.
  { id: 'primeira-liga-2025-26-club-goals', checked: '2026-12-13', until: '2027-12-31', kind: 'club',
    title: 'Primeira Liga goals, 2025-26',
    note: 'Goals scored by each club in the 2025-26 Primeira Liga. Level clubs alphabetically.',
    asOf: '2026-12-13',
    source: 'Wikipedia 2025-26 Primeira Liga (final table, goals for); Transfermarkt final table; ESPN standings: all eighteen figures agree',
    slots: [
      { name: 'Sporting CP', clue: '89 goals' },
      { name: 'Benfica', clue: '74 goals' },
      { name: 'Porto', clue: '66 goals' },
      { name: 'Braga', clue: '64 goals' },
      { name: 'Estoril', clue: '54 goals' },
      { name: 'Arouca', clue: '47 goals' },
      { name: 'Gil Vicente', clue: '47 goals' },
      { name: 'Famalicão', clue: '42 goals' },
      { name: 'Vitória de Guimarães', clue: '39 goals' },
      { name: 'Estrela Amadora', clue: '38 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Moreirense', note: '37 goals, 1 short' },
      { name: 'Nacional', note: '37 goals, 1 short' },
    ] },
  // Steffen Iversen, not his father Odd (19). Haaland and Sørloth are active,
  // but Norway play nothing before 27 March.
  { id: 'norway-top-scorers', checked: '2026-12-13', until: '2027-03-22', kind: 'player',
    title: 'Norway’s top scorers (men)',
    note: 'Norway men’s goals to 13 December 2026. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'RSSSF Norway top scorers (through 17 Nov 2026); Wikipedia Norway national team, top goalscorers; Transfermarkt top scorers: all ten agree',
    slots: [
      { name: 'Erling Haaland', clue: '68 goals' },
      { name: 'Jørgen Juve', clue: '33 goals' },
      { name: 'Einar Gundersen', clue: '26 goals' },
      { name: 'Alexander Sørloth', clue: '26 goals' },
      { name: 'Harald Hennum', clue: '25 goals' },
      { name: 'John Carew', clue: '24 goals' },
      { name: 'Tore André Flo', clue: '23 goals' },
      { name: 'Ole Gunnar Solskjær', clue: '23 goals' },
      { name: 'Gunnar Thoresen', clue: '22 goals' },
      { name: 'Steffen Iversen', clue: '21 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Jan Åge Fjørtoft', note: '20 goals, 1 short' },
      { name: 'Joshua King', note: '20 goals, 1 short' },
    ] },
  // Serie A only, where there is no tie at the cut (the all-competition list
  // has one). Thirteenth depends on whose count is used, so two near names.
  { id: 'inter-serie-a-appearances', club: 'inter-milan', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Inter’s Serie A games',
    note: 'Serie A only, from 1929: cups and Europe not counted.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Inter record table (Serie A, games); Italian Wikipedia season tables, Serie A rows summed; English Wikipedia infoboxes: the same ten, one-game differences that move no place',
    slots: [
      { name: 'Javier Zanetti', clue: '615 games' },
      { name: 'Giuseppe Bergomi', clue: '518 games' },
      { name: 'Giacinto Facchetti', clue: '474 games' },
      { name: 'Sandro Mazzola', clue: '416 games' },
      { name: 'Mario Corso', clue: '413 games' },
      { name: 'Giuseppe Baresi', born: 1958, clue: '392 games' },
      { name: 'Samir Handanović', clue: '380 games' },
      { name: 'Tarcisio Burgnich', clue: '357 games' },
      { name: 'Walter Zenga', clue: '328 games' },
      { name: 'Iván Córdoba', clue: '323 games' },
    ],
    nearMax: 2,
    near: [
      { name: 'Alessandro Altobelli', note: '317 games, 6 short' },
      { name: 'Esteban Cambiasso', note: '315 games, 8 short' },
    ] },
  // No current Gladbach player is in the club's top 25 Bundesliga scorers.
  { id: 'gladbach-bundesliga-goals', club: 'borussia-monchengladbach', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Gladbach’s Bundesliga goals',
    note: 'Bundesliga only, 1965 to today.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Gladbach record table (Bundesliga, goals); worldfootball.net Gladbach Bundesliga scorers; German Wikipedia Borussia Mönchengladbach records; andivanloudt.de (kicker count)',
    slots: [
      { name: 'Jupp Heynckes', clue: '195 goals' },
      { name: 'Herbert Laumen', clue: '97 goals' },
      { name: 'Hans-Jörg Criens', clue: '92 goals' },
      { name: 'Günter Netzer', clue: '82 goals' },
      { name: 'Uwe Rahn', clue: '81 goals' },
      { name: 'Allan Simonsen', clue: '76 goals' },
      { name: 'Frank Mill', clue: '71 goals' },
      { name: 'Lars Stindl', clue: '62 goals' },
      { name: 'Hans-Günter Bruns', clue: '61 goals' },
      { name: 'Martin Dahlin', clue: '60 goals' },
    ],
    near: [
      { name: 'Wilfried Hannes', note: '58 goals, 2 short' },
      { name: 'Alassane Pléa', note: '58 goals, 2 short' },
      { name: 'Raffael', born: 1985, note: '58 goals, 2 short' },
    ] },
  // Norwich are in the Championship in 2026-27. A one-goal cut, but every
  // source agrees and every man has left the club.
  { id: 'norwich-premier-league-goals', club: 'norwich-city', checked: '2026-12-13', until: '2027-08-01', kind: 'player',
    title: 'Norwich’s Premier League goals',
    note: 'Premier League only, 1992 to 2022. Level players alphabetically.',
    asOf: '2026-12-13',
    source: 'Transfermarkt Norwich record table (Premier League, goals); StatMuse; Premier League stats feed by season; Wikipedia Norwich season articles 1992-95',
    slots: [
      { name: 'Chris Sutton', clue: '33 goals' },
      { name: 'Grant Holt', clue: '23 goals' },
      { name: 'Teemu Pukki', clue: '22 goals' },
      { name: 'Mark Robins', clue: '19 goals' },
      { name: 'Efan Ekoku', clue: '15 goals' },
      { name: 'Anthony Pilkington', clue: '14 goals' },
      { name: 'Wes Hoolahan', clue: '12 goals' },
      { name: 'Robert Snodgrass', clue: '12 goals' },
      { name: 'Ruel Fox', clue: '11 goals' },
      { name: 'Steve Morison', clue: '10 goals' },
    ],
    nearMax: 2,
    near: [
      { name: 'Jeremy Goss', note: '9 goals, 1 short' },
      { name: 'David Phillips', born: 1963, note: '9 goals, 1 short' },
    ] },
];

// Days since epoch of Top 10 #1 (the shared day index: local calendar date as a
// UTC day number, lib/date.js). ⚠️ Set once, on the day the game first ships,
// and never moved: every share text and every recorded result carries the
// number that falls out of it. Monday 12 October 2026, by Alex's word on
// 9 Oct. From the first second of that day this number is fixed for good.
export const TOP10_ANCHOR_DAY = 20738;

// The schedule: TOP10_LOG[n] is Top 10 #(n + 1). ⚠️ APPEND ONLY once the game
// is live. A released native build carries this file; reordering it would have
// two players on the same day arguing about different lists.
//
// The first twenty-seven days, 12 October to 7 November 2026. The opening list is the one
// most players can finish (ten famous names), because the first day decides
// whether anyone comes back for the second; the lists with pre-war names in
// their last slots are spaced out, and clubs, players and nations alternate.
// ⚠️ TWENTY-SEVEN DAYS IS ALL THERE IS. On the day after the last entry the game
// goes quiet and Mystery Player returns to Today by itself. More lists must be
// appended before 7 November, and a native build must not ship to the stores
// on this schedule alone: it would run dry days after release. The lists have
// to reach the app from the server first (see docs/TODO.md).
export const TOP10_LOG = [
  'premier-league-goals',            // Mon 12 Oct  #1
  'english-league-titles',           // Tue 13
  'england-caps',                    // Wed 14
  'world-cup-matches-won',           // Thu 15
  'liverpool-top-scorers',           // Fri 16
  'premier-league-appearances',      // Sat 17
  'manchester-united-top-scorers',   // Sun 18
  'premier-league-points',           // Mon 19
  'arsenal-top-scorers',             // Tue 20
  'premier-league-clean-sheets',     // Wed 21
  'chelsea-top-scorers',             // Thu 22
  'english-top-flight-seasons',      // Fri 23
  'tottenham-top-scorers',           // Sat 24
  // Third batch, added 9 Oct. Lists that share answers are kept apart: the
  // three with Ronaldo, Benzema and Raúl in them are on separate days, and
  // the keepers come eight days after the clean sheets.
  'champions-league-goals',          // Sun 25
  'premier-league-assists',          // Mon 26
  'spain-caps',                      // Tue 27
  'real-madrid-top-scorers',         // Wed 28
  'premier-league-goalkeeper-appearances', // Thu 29  (must run before 5 Dec)
  'la-liga-goals',                   // Fri 30
  // Fourth batch, added 11 Oct. Clubs and countries in turn; the two France
  // lists (Mbappé, Giroud, Henry, Griezmann, Zidane in both) five days apart.
  'manchester-united-appearances',   // Sat 31
  'france-top-scorers',              // Sun 1 Nov
  'liverpool-appearances',           // Mon 2
  'germany-top-scorers',             // Tue 3
  'arsenal-appearances',             // Wed 4
  'italy-caps',                      // Thu 5
  'chelsea-appearances',             // Fri 6
  'france-caps',                     // Sat 7
  // Batch 5 from Sun 8 Nov: lists that share answers are kept a week or more apart.
  'champions-league-finals',         // Sun 8 Nov
  'premier-league-wins',             // Mon 9
  'barcelona-appearances',           // Tue 10
  'netherlands-top-scorers',         // Wed 11
  'la-liga-seasons',                 // Thu 12
  'germany-caps',                    // Fri 13
  'premier-league-penalties',        // Sat 14
  'psg-top-scorers',                 // Sun 15
  'croatia-caps',                    // Mon 16
  'serie-a-appearances',             // Tue 17
  'real-madrid-appearances',         // Wed 18
  'world-cup-appearances',           // Thu 19
  'bundesliga-goals',                // Fri 20
  'premier-league-club-goals',       // Sat 21
  'french-league-titles',            // Sun 22
  'netherlands-caps',                // Mon 23
  'uruguay-caps',                    // Tue 24
  'juventus-appearances',            // Wed 25
  'portugal-top-scorers',            // Thu 26
  'spain-top-scorers',               // Fri 27
  'bundesliga-seasons',              // Sat 28
  'belgium-caps',                    // Sun 29
  'italy-top-scorers',               // Mon 30
  // December, added 16 Oct. The eighteen club lists of 15 Oct (already open in
  // the Top 10 browser; scheduling one locks it there until its day) and
  // thirteen new closed snapshots. A club, league or nation list every four
  // days; a club's two or three lists at least a week apart, as are lists that
  // share a name; the lists with pre-war names in their last places (Barcelona,
  // Tottenham, Newcastle, City) five or more days apart.
  'money-league-2026',               // Tue 1 Dec
  'liverpool-premier-league-goals',  // Wed 2
  'manchester-united-premier-league-appearances', // Thu 3
  'euro-matches-won',                // Fri 4
  'tottenham-premier-league-goals',  // Sat 5  (north London derby at Tottenham)
  'real-madrid-la-liga-goals',       // Sun 6
  'scotland-caps',                   // Mon 7
  'chelsea-premier-league-goals',    // Tue 8
  'premier-league-2025-26-club-goals', // Wed 9
  'barcelona-la-liga-goals',         // Thu 10
  'newcastle-premier-league-appearances', // Fri 11
  'manchester-city-premier-league-goals', // Sat 12
  'copa-america-matches-won',        // Sun 13
  'la-liga-2025-26-top-scorers',     // Mon 14
  'tottenham-appearances',           // Tue 15
  'arsenal-premier-league-goals',    // Wed 16
  'liverpool-premier-league-appearances', // Thu 17
  'uefa-club-coefficients-2026',     // Fri 18
  'premier-league-2025-26-top-scorers', // Sat 19
  'manchester-united-premier-league-goals', // Sun 20
  'newcastle-top-scorers',           // Mon 21
  'tottenham-premier-league-appearances', // Tue 22
  'fifa-ranking-july-2026',          // Wed 23
  'northern-ireland-caps',           // Thu 24
  'arsenal-premier-league-appearances', // Fri 25
  'chelsea-premier-league-appearances', // Sat 26
  'ireland-caps',                    // Sun 27
  'manchester-city-appearances',     // Mon 28
  'newcastle-premier-league-goals',  // Tue 29
  'serie-a-2025-26-table',           // Wed 30
  'world-cup-2026-top-scorers',      // Thu 31  (the year's list)
  // January 2027, added 25 Nov 2026: thirty-one new lists, #82 to #112. The
  // month opens on ten famous names. Players, clubs and nations in turn, never
  // more than two player lists running; every weekend day is a list most fans
  // can get deep into. The harder lists (the five caps lists and Napoli) each
  // sit between easier ones. Kept apart: the four nationality lists (8 to 10
  // days), a club's goals and its games (West Ham 12 days, Leicester 17), the
  // two league tables (15), the two domestic cup-final lists (20), the two
  // Dortmund lists (19), Premier League defeats and draws (18), and lists that
  // share a name (Harte: Irish scorers and Leeds, 7 days; Tielemans and
  // Benteke: the Belgians come last).
  'ballon-dor-wins',                 // Fri 1 Jan 2027  #82
  'fa-cup-finals-played',            // Sat 2  #83
  'premier-league-french-scorers',   // Sun 3  #84
  'bundesliga-2025-26-table',        // Mon 4  #85
  'japan-caps',                      // Tue 5  #86  (must run before 7 Jan: the Asian Cup)
  'west-ham-premier-league-appearances', // Wed 6  #87
  'uefa-country-ranking-2026',       // Thu 7  #88
  'leicester-premier-league-goals',  // Fri 8  #89
  'premier-league-club-defeats',     // Sat 9  #90
  'dortmund-bundesliga-goals',       // Sun 10  #91
  'sweden-caps',                     // Mon 11  #92
  'world-cup-finals-played',         // Tue 12  #93
  'premier-league-irish-scorers',    // Wed 13  #94
  'forbes-club-values-2026',         // Thu 14  #95
  'usa-caps',                        // Fri 15  #96
  'aston-villa-premier-league-goals', // Sat 16  #97
  'european-cup-wins-by-country',    // Sun 17  #98
  'west-ham-premier-league-goals',   // Mon 18  #99
  'ligue-1-2025-26-table',           // Tue 19  #100
  'leeds-premier-league-appearances', // Wed 20  #101
  'turkey-caps',                     // Thu 21  #102
  'league-cup-finals-played',        // Fri 22  #103  (must run before 21 Mar: the final)
  'premier-league-spanish-scorers',  // Sat 23  #104
  'england-current-top-flight-runs', // Sun 24  #105
  'leicester-premier-league-appearances', // Mon 25  #106
  'napoli-top-scorers',              // Tue 26  #107
  'premier-league-club-draws',       // Wed 27  #108
  'chile-caps',                      // Thu 28  #109
  'borussia-dortmund-appearances',   // Fri 29  #110
  'euro-goals-scored',               // Sat 30  #111
  'premier-league-belgian-scorers',  // Sun 31  #112
  // February 2027, added 14 Dec 2026: twenty-eight new lists, #113 to #140,
  // in the order the owner set (brief of 14 Dec 2026). The first 112 days are
  // untouched (hash 32549f13, pinned in tests/unit/top10.test.js).
  'champions-league-2025-26-league-phase', // Mon 1 Feb 2027  #113
  'wolves-premier-league-goals',     // Tue 2  #114
  'ac-milan-serie-a-goals',          // Wed 3  #115
  'portugal-caps',                   // Thu 4  #116
  'schalke-bundesliga-goals',        // Fri 5  #117
  'eredivisie-2025-26-table',        // Sat 6  #118
  'blackburn-premier-league-goals',  // Sun 7  #119
  'czech-republic-caps',             // Mon 8  #120
  'lazio-serie-a-goals',             // Tue 9  #121
  'la-liga-2025-26-club-goals',      // Wed 10  #122
  'ballon-dor-2026-ranking',         // Thu 11  #123
  'norway-caps',                     // Fri 12  #124
  'psv-eredivisie-goals',            // Sat 13  #125
  'swansea-premier-league-goals',    // Sun 14  #126
  'real-betis-la-liga-goals',        // Mon 15  #127
  'colombia-caps',                   // Tue 16  #128
  'ac-milan-serie-a-appearances',    // Wed 17  #129
  'werder-bremen-bundesliga-goals',  // Thu 18  #130
  'brasileirao-2026-table',          // Fri 19  #131
  'southampton-premier-league-goals', // Sat 20  #132
  'greece-caps',                     // Sun 21  #133
  'parma-serie-a-goals',             // Mon 22  #134
  'feyenoord-eredivisie-goals',      // Tue 23  #135
  'primeira-liga-2025-26-club-goals', // Wed 24  #136
  'norway-top-scorers',              // Thu 25  #137
  'inter-serie-a-appearances',       // Fri 26  #138
  'gladbach-bundesliga-goals',       // Sat 27  #139
  'norwich-premier-league-goals',    // Sun 28  #140
];

// One name per club. Keys are folded spellings found in the tables and in
// scripts/seo/leagues.mjs; the value is the name the player sees and picks.
// Only pairs that are certainly the same club belong here: "Inter" is Inter
// Milan in every table we hold, but "Racing", "Nacional" and "Red Star" are
// each several clubs and stay as written.
export const CLUB_CANON = {
  'milan': 'AC Milan',
  'inter': 'Inter Milan',
  'internazionale': 'Inter Milan',
  'ambrosiana inter': 'Inter Milan',
  'tsv 1860 munich': '1860 Munich',
  'az 67': 'AZ Alkmaar',
  'az': 'AZ Alkmaar',
  'koln': '1. FC Köln',
  'fc schalke 04': 'Schalke 04',
  'schalke': 'Schalke 04',
  'stuttgart': 'VfB Stuttgart',
  'hamburg': 'Hamburger SV',
  'dortmund': 'Borussia Dortmund',
  'leverkusen': 'Bayer Leverkusen',
  'frankfurt': 'Eintracht Frankfurt',
  'freiburg': 'SC Freiburg',
  'sparta': 'Sparta Rotterdam',
  'twente': 'FC Twente',
  'utrecht': 'FC Utrecht',
  'basaksehir': 'İstanbul Başakşehir',
  'tottenham': 'Tottenham Hotspur',
  'newcastle': 'Newcastle United',
  'west ham': 'West Ham United',
  'birmingham': 'Birmingham City',
  'blackburn': 'Blackburn Rovers',
  'bolton': 'Bolton Wanderers',
  'brighton': 'Brighton & Hove Albion',
  'charlton': 'Charlton Athletic',
  'coventry': 'Coventry City',
  'ipswich': 'Ipswich Town',
  'preston': 'Preston North End',
  'newell s': "Newell's Old Boys",
  'velez': 'Vélez Sarsfield',
  'al hilal': 'Al-Hilal',
  'estudiantes': 'Estudiantes',
  'estudiantes lp': 'Estudiantes',
  'vitoria sc': 'Vitória de Guimarães',
  'man city': 'Manchester City',
  'man united': 'Manchester United',
  'psg': 'Paris Saint-Germain',
  'gladbach': 'Borussia Mönchengladbach',
  'athletic club': 'Athletic Bilbao',
  'nott m forest': 'Nottingham Forest',
  'psv eindhoven': 'PSV',
  'sheffield utd': 'Sheffield United',
  'wolves': 'Wolverhampton Wanderers',
  'west brom': 'West Bromwich Albion',
  'qpr': 'Queens Park Rangers',
  'deportivo': 'Deportivo La Coruña',
  'argentinos jrs': 'Argentinos Juniors',
  'racing': 'Racing Club',
  'athletico pr': 'Athletico Paranaense',
  'ny red bulls': 'New York Red Bulls',
  'ne revolution': 'New England Revolution',
  'sporting kc': 'Sporting Kansas City',
  'nycfc': 'New York City FC',
  'lafc': 'Los Angeles FC',
  'dep riestra': 'Deportivo Riestra',
  'indep rivadavia': 'Independiente Rivadavia',
};

// Two footballers, one name: which of them a table means. Keyed by the folded
// name, valued by the pool id. A list that means the other one sets its own
// `pins`. gen-top10 stops on any shared name that is not listed here.
export const PLAYER_PINS = {
  'luis suarez': 'Q26517', // the Uruguayan, born 1987
  'frank lampard': 'Q41533', // the son, born 1978; his father (born 1948) is in the pool too
};

// Extra spellings a player might type for a club, beyond its own name.
export const CLUB_AKA = {
  'Inter Milan': ['Internazionale', 'Inter'],
  'AC Milan': ['Milan'],
  'Paris Saint-Germain': ['PSG'],
  'Manchester United': ['Man Utd', 'Man United'],
  'Manchester City': ['Man City'],
  'Tottenham Hotspur': ['Spurs'],
  'Wolverhampton Wanderers': ['Wolves'],
  'Borussia Dortmund': ['BVB', 'Dortmund'],
  'Borussia Mönchengladbach': ['Gladbach'],
  'Bayern Munich': ['Bayern München', 'FC Bayern'],
  '1. FC Köln': ['Cologne', 'Koln'],
  'Bayer Leverkusen': ['Leverkusen'],
  'Eintracht Frankfurt': ['Frankfurt'],
  'Hamburger SV': ['Hamburg', 'HSV'],
  'Atlético Madrid': ['Atleti'],
  'Athletic Bilbao': ['Athletic Club'],
  'Sporting CP': ['Sporting Lisbon'],
  'Red Star Belgrade': ['Crvena zvezda'],
  'Nottingham Forest': ["Nott'm Forest"],
  'Sheffield Wednesday': ['Sheff Wed'],
  'Sheffield United': ['Sheff Utd'],
  'West Bromwich Albion': ['West Brom', 'WBA'],
  'Queens Park Rangers': ['QPR'],
  'Brighton & Hove Albion': ['Brighton'],
  'Marseille': ['Olympique de Marseille', 'OM'],
  'Lyon': ['Olympique Lyonnais', 'OL'],
  'Saint-Étienne': ['St Etienne', 'ASSE'],
  'PSV': ['PSV Eindhoven'],
  'Steaua București': ['FCSB', 'Steaua Bucharest'],
};

// Nations: one name per team, and the old names people still type.
export const NATION_CANON = {
  'west germany': 'Germany',
  'zaire': 'DR Congo',
};
export const NATION_AKA = {
  'Germany': ['West Germany', 'Deutschland'],
  'Netherlands': ['Holland'],
  'Ivory Coast': ["Côte d'Ivoire", 'Cote d Ivoire'],
  'United States': ['USA', 'America'],
  'South Korea': ['Korea Republic'],
  'Soviet Union': ['USSR'],
  'DR Congo': ['Zaire', 'Congo DR'],
  'Czechoslovakia': ['Czecho-Slovakia'],
  'Türkiye': ['Turkey'],
  'Czech Republic': ['Czechia'],
  'Republic of Ireland': ['Ireland', 'Eire'],
  'England': [],
};

// National teams the guess box offers beyond those that appear in a table, so a
// nations list is not a pick from the seventy sides that ever reached a final.
export const MORE_NATIONS = [
  'Albania', 'Angola', 'Austria', 'Belgium', 'Bosnia and Herzegovina', 'Bulgaria', 'Burkina Faso',
  'Canada', 'Cape Verde', 'Chile', 'China', 'Colombia', 'Costa Rica', 'Croatia', 'Czech Republic',
  'Ecuador', 'Finland', 'Gabon', 'Georgia', 'Guinea', 'Honduras', 'Hungary', 'Iceland', 'India',
  'Indonesia', 'Jamaica', 'Jordan', 'Mali', 'Mexico', 'Montenegro', 'New Zealand', 'North Korea',
  'North Macedonia', 'Northern Ireland', 'Norway', 'Panama', 'Paraguay', 'Peru', 'Poland',
  'Republic of Ireland', 'Romania', 'Russia', 'Scotland', 'Senegal', 'Serbia', 'Slovakia',
  'Slovenia', 'Sweden', 'Switzerland', 'Togo', 'Trinidad and Tobago', 'Türkiye', 'Ukraine',
  'United Arab Emirates', 'Uzbekistan', 'Venezuela', 'Wales', 'Yugoslavia', 'Zimbabwe',
];
