// club-own.mjs — the club pages that came back to Google, each written as its own page.
//
// WHY (7 Dec 2026). On 2 Dec every templated quiz page left Google
// (scripts/seo/prune.mjs, section 5) after a Search Central expert called them
// "the same template with a different club name". Alex, 7 Dec: bring the big
// club pages back, "make sure that they all kind of look a bit different from
// each other ... That they don't look as templated and mass produced."
//
// A club listed here gets, in place of the shared mould:
//   - its own title, description, h1, opening and FAQ (the clubs.mjs prose is
//     replaced, not appended to);
//   - three hero figures that are facts about the club, not about the quiz;
//   - ONE section only that club has, and each club's section is a different
//     SHAPE (a season record, a timeline of finals, a trophy set, a calendar
//     year, a ladder of titles, a minute-by-minute final day). One component
//     fed six datasets would be the same template again;
//   - its own headings and its own section order.
// Measured with scripts/seo/club-overlap.mjs (names masked, pairwise).
//
// ⚠️ ZERO ERROR. These pages are public and indexed. Every football fact here
// went through the bank-verifier with a source read on 7 Dec 2026. Nothing says
// "now", "current" or "reigning": a page that is true today must still be true
// when Google reads it in March. Add a fact only after the same check.
//
// The wave, chosen from data (7 Dec 2026): the six English-language club pages
// with the most Google clicks in the three months before the 20 Oct drop
// (Arsenal 440, Liverpool 421, Chelsea 358, Barcelona 287, Real Madrid 213,
// Manchester City 180) — the same six lead web rounds played on these pages.
// Read Search Console again about 21 Dec before wave two.
export const OWN_WAVE_ON = '2026-12-07';

export const CLUB_OWN = {
  arsenal: {
    title: 'Arsenal Quiz: 49 Unbeaten, Highbury and Henry | Ball IQ',
    description: 'Who scored at Anfield in 1989? What did the Invincibles concede? An Arsenal quiz in your browser, from Woolwich to the Emirates, every answer explained.',
    h1: 'Arsenal Quiz: From Woolwich to the Invincibles',
    chips: [
      { n: '49', label: 'league games unbeaten' },
      { n: '0', label: 'league defeats in 2003-04' },
      { n: '228', label: 'Henry goals' },
    ],
    intro: [
      'Arsenal began in 1886 as a works side at the Royal Arsenal in Woolwich, and crossed the Thames to Highbury in 1913.',
      'Under Herbert Chapman in the 1930s they became the dominant English side, and the trophies that followed came from that north London address until the move to the Emirates Stadium in 2006.',
      'Two dates sit above the rest. On 26 May 1989 Michael Thomas scored in stoppage time at Anfield to take the title on goals scored. And in 2003-04 Arsène Wenger\'s side went through all 38 league games without a defeat, the first top-flight team to do it since Preston North End in 1888-89.',
      'The questions follow that line: Chapman, George Graham\'s back four, Wenger\'s France connection, Thierry Henry\'s club-record 228 goals and Mikel Arteta\'s side. Under each answer is the reason it is right, so a wrong guess still leaves you with the detail.',
    ],
    feature: {
      kind: 'record',
      heading: 'The season nobody beat them',
      note: 'Arsenal\'s league record in 2003-04. The run went on to 49 league games, from May 2003 until a 2-0 defeat at Old Trafford on 24 October 2004.',
      rows: [
        ['Played', '38'], ['Won', '26'], ['Drawn', '12'], ['Lost', '0'],
        ['Scored', '73'], ['Conceded', '26'], ['Points', '90'],
      ],
    },
    headings: { more: 'Next quiz', lists: 'Where Arsenal appear in our lists', about: 'From Woolwich to the Emirates', answers: 'Every Arsenal answer, explained', faq: 'Arsenal questions people ask' },
    answersSub: 'In the order the quiz above plays them, easiest first. Play it before reading on if you want a clean score.',
    order: ['feature', 'about', 'answers', 'faq'],
    faq: [
      { q: 'Who scored Arsenal\'s goals at Anfield in 1989?', a: 'Alan Smith headed the first early in the second half and Michael Thomas scored the second in stoppage time. The 2-0 win left Arsenal level with Liverpool on points and goal difference, and they took the title on goals scored.' },
      { q: 'What was the Invincibles\' record in 2003-04?', a: 'Played 38, won 26, drew 12, lost none, with 73 goals scored and 26 conceded for 90 points.' },
      { q: 'When did Arsenal leave Highbury?', a: 'After the 2005-06 season. The last league match there was a 4-2 win over Wigan Athletic on 7 May 2006, with a Thierry Henry hat-trick, and the club moved to the Emirates Stadium that summer.' },
      { q: 'Who is Arsenal\'s record goalscorer?', a: 'Thierry Henry, with 228 goals in all competitions. Ian Wright is second with 185.' },
    ],
  },

  liverpool: {
    title: 'Liverpool Quiz: Shankly, Istanbul and Six European Cups',
    description: 'Rome, Wembley, Paris, Istanbul, Madrid: a Liverpool quiz that runs from Shankly\'s arrival in 1959 to the six European Cup nights. Answers explained.',
    h1: 'The Liverpool Quiz: Six Nights in Europe',
    chips: [
      { n: '6', label: 'European Cups' },
      { n: '1959', label: 'Shankly arrives' },
      { n: '3-0', label: 'down in Istanbul' },
    ],
    intro: [
      'Liverpool exist because of a row about rent: Everton left Anfield for Goodison Park in 1892, and the ground\'s owner, John Houlding, formed a new club to play there.',
      'Bill Shankly arrived in December 1959 with Liverpool in the Second Division. Promotion came in 1962 and the title in 1964, and the boot room he built handed on to Bob Paisley, who won three European Cups in nine seasons as manager.',
      'Kenny Dalglish won the Double as player-manager in 1985-86 and the league twice more by 1990. Then came a thirty-year wait for the league, ended by Jürgen Klopp\'s side in 2019-20, and Arne Slot won it again in his first season, 2024-25.',
    ],
    feature: {
      kind: 'timeline',
      heading: 'Six European Cup nights',
      note: 'Every final Liverpool have won in the European Cup and the Champions League.',
      items: [
        { year: '1977', place: 'Rome', text: 'Borussia Mönchengladbach, won 3-1' },
        { year: '1978', place: 'Wembley', text: 'Club Brugge, won 1-0, Kenny Dalglish scoring' },
        { year: '1981', place: 'Paris', text: 'Real Madrid, won 1-0, Alan Kennedy scoring' },
        { year: '1984', place: 'Rome', text: 'Roma in their own stadium, 1-1, won 4-2 on penalties' },
        { year: '2005', place: 'Istanbul', text: 'AC Milan, 3-0 down at half-time, 3-3, won 3-2 on penalties' },
        { year: '2019', place: 'Madrid', text: 'Tottenham Hotspur, won 2-0' },
      ],
    },
    headings: { more: 'Play another club', lists: 'Liverpool\'s lines in the record tables', about: 'Anfield, Shankly and the boot room', answers: 'The answers, with the story behind each', faq: 'Quick Liverpool facts' },
    answersSub: 'Read them after you play, not before.',
    order: ['about', 'feature', 'answers', 'faq'],
    faq: [
      { q: 'Why was Liverpool FC formed?', a: 'Everton played at Anfield until 1892, when a dispute over rent with the ground\'s owner, John Houlding, took them to Goodison Park. Houlding was left with a stadium and no team, and formed Liverpool that year.' },
      { q: 'Who scored in the 2005 Champions League final?', a: 'Paolo Maldini and Hernán Crespo, twice, put Milan 3-0 up by half-time. Steven Gerrard, Vladimír Šmicer and Xabi Alonso scored in six second-half minutes, and Liverpool won 3-2 on penalties, Jerzy Dudek saving from Andriy Shevchenko with the last kick.' },
      { q: 'Who managed Liverpool to the 2019-20 title?', a: 'Jürgen Klopp. It was the club\'s first league title since 1989-90 and its first in the Premier League.' },
      { q: 'What did Kenny Dalglish win in his first season as manager?', a: 'The league and FA Cup Double in 1985-86, as player-manager. He scored the only goal of the 1-0 win at Stamford Bridge that clinched the title.' },
    ],
  },

  chelsea: {
    title: 'Chelsea Quiz: Munich 2012 and All Five Major UEFA Trophies',
    description: 'From Osgood in Athens in 1971 to Wrocław in 2025, Chelsea have won all five major UEFA club trophies. Name the finals and the scorers. Answers explained.',
    h1: 'Chelsea Quiz: The Club That Won the Full Set',
    chips: [
      { n: '5/5', label: 'major UEFA trophies' },
      { n: '95', label: 'points in 2004-05' },
      { n: '211', label: 'Lampard goals' },
    ],
    intro: [
      'Chelsea were founded in 1905 to fill a ground: Gus Mears owned Stamford Bridge, Fulham turned down the chance to play there, and he formed a club of his own instead.',
      'The first league title came in 1954-55 under Ted Drake. The second took fifty years, until José Mourinho\'s side won it in 2004-05 with 95 points, a Premier League record at the time.',
      'Europe is where Chelsea\'s story becomes a set. With the Conference League in 2025 they became the first club to have won the Champions League, the Europa League, the Conference League, the Cup Winners\' Cup and the Super Cup.',
      'Know who scored the winner in Athens in 1971 and who scored twice against PSG in the 2025 Club World Cup final, and you are most of the way there. Bobby Tambling, Frank Lampard and Drogba in Munich are in here too.',
    ],
    feature: {
      kind: 'set',
      heading: 'The full set, and when each piece arrived',
      note: 'The first time Chelsea won each of the five major UEFA club trophies.',
      items: [
        { name: 'Cup Winners\' Cup', year: '1971', text: 'Real Madrid, 2-1 in a replay in Athens' },
        { name: 'Super Cup', year: '1998', text: 'Real Madrid, 1-0 in Monaco' },
        { name: 'Champions League', year: '2012', text: 'Bayern Munich in Munich, 1-1, 4-3 on penalties' },
        { name: 'Europa League', year: '2013', text: 'Benfica, 2-1 in Amsterdam' },
        { name: 'Conference League', year: '2025', text: 'Real Betis, 4-1 in Wrocław' },
      ],
    },
    headings: { more: 'More to play', lists: 'Look Chelsea up in the tables', about: 'Stamford Bridge, from Drake to Mourinho', answers: 'Chelsea quiz: questions and answers', faq: 'Chelsea, asked and answered' },
    answersSub: 'Every question from the quiz, with the answer and how we know it.',
    order: ['feature', 'faq', 'about', 'answers'],
    faq: [
      { q: 'Who scored Chelsea\'s equaliser in the 2012 Champions League final?', a: 'Didier Drogba, with a header in the 88th minute after Thomas Müller had put Bayern ahead. Drogba then scored the winning penalty in the shoot-out.' },
      { q: 'When did Chelsea first win the league?', a: 'In 1954-55, under Ted Drake, fifty years before their next title in 2004-05.' },
      { q: 'Who is Chelsea\'s record goalscorer?', a: 'Frank Lampard, with 211 goals in all competitions, most of them from midfield. Bobby Tambling\'s 202 was the record before him.' },
      { q: 'How did Chelsea win the 1971 Cup Winners\' Cup?', a: 'The final against Real Madrid in Athens ended 1-1, so it was replayed in the same city two days later, and Chelsea won 2-1 with goals from John Dempsey and Peter Osgood.' },
    ],
  },

  barcelona: {
    title: 'Barcelona Quiz: Cruyff, La Masia and the 2009 Sextuple',
    description: 'Six trophies in one year, a Dream Team at Wembley and an academy that filled a Ballon d\'Or podium. Test what you know about Barça, answers explained.',
    h1: 'Barcelona Quiz: Cruyff, Messi and Six Trophies in a Year',
    chips: [
      { n: '6', label: 'trophies in 2009' },
      { n: '1899', label: 'Gamper\'s advert' },
      { n: '672', label: 'Messi goals' },
    ],
    intro: [
      'FC Barcelona started with a newspaper advert: in October 1899 the Swiss footballer Joan Gamper asked in a local sports paper for players to form a club, and it was founded that November.',
      'Johan Cruyff shaped it twice, as a player from 1973 and as the coach whose Dream Team won Barcelona\'s first European Cup, at Wembley in 1992. His ideas lived on at La Masia, the academy, and in 2010 three of its graduates, Lionel Messi, Andrés Iniesta and Xavi, took all three places on the Ballon d\'Or podium.',
      'A year before that podium, Pep Guardiola, another La Masia graduate, had coached them to six trophies in 2009, the first team to win six in a calendar year.',
      'Les Corts, Ronaldinho, Messi\'s 672 goals and a good few clásicos are in the quiz as well.',
    ],
    feature: {
      kind: 'calendar',
      heading: '2009: six out of six',
      note: 'Guardiola\'s first full calendar year in charge, trophy by trophy.',
      items: [
        { month: 'May', name: 'Copa del Rey', text: 'Athletic Club, 4-1 in Valencia' },
        { month: 'May', name: 'La Liga', text: 'Champions with three games to spare' },
        { month: 'May', name: 'Champions League', text: 'Manchester United, 2-0 in Rome' },
        { month: 'August', name: 'Supercopa de España', text: 'Athletic Club, 5-1 over two legs' },
        { month: 'August', name: 'UEFA Super Cup', text: 'Shakhtar Donetsk, 1-0 after extra time in Monaco' },
        { month: 'December', name: 'Club World Cup', text: 'Estudiantes, 2-1 after extra time in Abu Dhabi' },
      ],
    },
    headings: { more: 'Other quizzes', lists: 'Barça in the winners\' lists', about: 'Gamper, Cruyff and La Masia', answers: 'Answers to the Barça questions', faq: 'Barcelona FAQ' },
    answersSub: '',
    order: ['about', 'feature', 'faq', 'answers'],
    faq: [
      { q: 'Who scored Barcelona\'s goals in the 2009 Champions League final?', a: 'Samuel Eto\'o after ten minutes and Lionel Messi, with a header, in the second half. Barcelona beat Manchester United 2-0 in Rome.' },
      { q: 'When did Barcelona win their first European Cup?', a: 'In 1992, under Johan Cruyff, beating Sampdoria 1-0 at Wembley with a Ronald Koeman free kick in extra time.' },
      { q: 'Who founded FC Barcelona?', a: 'Joan Gamper, a Swiss footballer living in the city, who advertised for players in October 1899. The club was founded on 29 November that year, and Gamper later served several terms as its president.' },
      { q: 'How many goals did Messi score for Barcelona?', a: '672 in all competitions, from 2004 to 2021, the club record by a distance.' },
    ],
  },

  'real-madrid': {
    title: 'Real Madrid Quiz: Di Stéfano to 15 European Cups',
    description: 'Five European Cups in a row, then ten more. A Real Madrid quiz from Di Stéfano and Gento to Ronaldo and Modrić, with every answer explained.',
    h1: 'Real Madrid Quiz: The Club of the European Cup',
    chips: [
      { n: '15', label: 'European Cups' },
      { n: '7-3', label: 'Hampden, 1960' },
      { n: '450', label: 'Ronaldo goals' },
    ],
    intro: [
      'Real Madrid were founded as Madrid Football Club in 1902 and took the royal title in 1920, granted by King Alfonso XIII.',
      'Santiago Bernabéu, a former player, became president in 1943, built the stadium that now carries his name and brought Alfredo Di Stéfano to the club in 1953. Madrid won the first five European Cups, from 1956 to 1960, the last of them 7-3 against Eintracht Frankfurt at Hampden Park, with four goals from Ferenc Puskás and three from Di Stéfano.',
      'Francisco Gento went on to win a sixth in 1966, a record for a player that stood alone until 2024. The modern side added La Décima in 2014 and three in a row from 2016 to 2018 under Zinédine Zidane, the first club to win three in a row in the Champions League era.',
      'Expect the Quinta del Buitre, Cristiano Ronaldo\'s 450 goals and Luka Modrić as well.',
    ],
    feature: {
      kind: 'ladder',
      heading: 'Fifteen European Cups, era by era',
      note: 'Every European Cup and Champions League final Real Madrid have won, and who they beat.',
      groups: [
        { label: 'The first five', items: [['1956', 'Reims'], ['1957', 'Fiorentina'], ['1958', 'AC Milan'], ['1959', 'Reims'], ['1960', 'Eintracht Frankfurt']] },
        { label: 'The Ye-yé team', items: [['1966', 'Partizan']] },
        { label: 'Three in five years', items: [['1998', 'Juventus'], ['2000', 'Valencia'], ['2002', 'Bayer Leverkusen']] },
        { label: 'La Décima and Zidane\'s three', items: [['2014', 'Atlético Madrid'], ['2016', 'Atlético Madrid'], ['2017', 'Juventus'], ['2018', 'Liverpool']] },
        { label: 'Ancelotti again', items: [['2022', 'Liverpool'], ['2024', 'Borussia Dortmund']] },
      ],
    },
    headings: { more: 'Keep playing', lists: 'Madrid\'s rows in the record lists', about: 'Bernabéu, Di Stéfano and the white shirt', answers: 'Real Madrid questions with answers', faq: 'What people ask about Real Madrid' },
    answersSub: 'From the first question of the quiz to the last, with the answer and the reason.',
    order: ['feature', 'about', 'faq', 'answers'],
    faq: [
      { q: 'Who scored in the 1960 European Cup final?', a: 'Ferenc Puskás scored four and Alfredo Di Stéfano three as Real Madrid beat Eintracht Frankfurt 7-3 at Hampden Park in Glasgow.' },
      { q: 'What was La Décima?', a: 'Real Madrid\'s tenth European Cup, won in Lisbon in 2014. Sergio Ramos equalised against Atlético Madrid in stoppage time and Madrid won 4-1 after extra time.' },
      { q: 'Who is Real Madrid\'s record goalscorer?', a: 'Cristiano Ronaldo, with 450 goals in 438 games from 2009 to 2018. Karim Benzema is second with 354.' },
      { q: 'Why is the club called Real?', a: 'Real means royal. King Alfonso XIII granted the title in 1920, and the crown on the crest comes from it.' },
    ],
  },

  'manchester-city': {
    title: 'Man City Quiz with Answers: 93:20, Maine Road and the Treble',
    description: 'Agüero at 93:20, four titles in a row and the 2023 Treble. A Manchester City quiz from St Mark\'s in 1880 onwards, with every answer explained.',
    h1: 'Manchester City Quiz: 93:20 and Everything Around It',
    chips: [
      { n: '93:20', label: 'Agüero v QPR' },
      { n: '4', label: 'titles in a row' },
      { n: '1880', label: 'St Mark\'s' },
    ],
    intro: [
      'Manchester City began in 1880 as St Mark\'s (West Gorton), a church side, and took their present name in 1894.',
      'For most of the next century they lived beside a bigger neighbour, with high points such as the 1968 title and the 1970 Cup Winners\' Cup, and low ones such as a season in the third tier in 1998-99. In 2003 they left Maine Road for the City of Manchester Stadium.',
      'The 2008 takeover by Sheikh Mansour changed the scale. Sergio Agüero\'s goal against QPR in 2012 won the first league title in 44 years, and under Pep Guardiola City became the first English club to win four top-flight titles in a row, from 2020-21, with the Treble in 2022-23 among them.',
      'The questions cover the whole climb: Colin Bell and the Mercer-Allison side, Maine Road, the Kompany years, Agüero\'s 260 goals and Guardiola\'s records.',
    ],
    feature: {
      kind: 'finalday',
      heading: '13 May 2012, minute by minute',
      note: 'Manchester City 3, QPR 2, at the Etihad on the last day of the season. City finished level with Manchester United on 89 points and won the title on goal difference.',
      items: [
        { min: "39'", text: 'Pablo Zabaleta', score: '1-0' },
        { min: "48'", text: 'Djibril Cissé', score: '1-1' },
        { min: "55'", text: 'Joey Barton sent off', score: '' },
        { min: "66'", text: 'Jamie Mackie', score: '1-2' },
        { min: "90+2'", text: 'Edin Džeko', score: '2-2' },
        { min: '93:20', text: 'Sergio Agüero', score: '3-2' },
      ],
    },
    headings: { more: 'Try another', lists: 'City in the reference tables', about: 'From St Mark\'s to the Etihad', answers: 'City answers, easiest to hardest', faq: 'City facts people look up' },
    answersSub: 'The quiz above, answered.',
    order: ['feature', 'answers', 'about', 'faq'],
    faq: [
      { q: 'What does 93:20 mean to City fans?', a: 'It is the time on the clock when Sergio Agüero scored against QPR on 13 May 2012, the goal that won City\'s first league title since 1968, on goal difference from Manchester United.' },
      { q: 'When did Manchester City win the Treble?', a: 'In 2022-23 under Pep Guardiola: the Premier League, the FA Cup against Manchester United, and the Champions League, beating Inter 1-0 in Istanbul with a goal from Rodri.' },
      { q: 'Who is Manchester City\'s record goalscorer?', a: 'Sergio Agüero, with 260 goals from 2011 to 2021.' },
      { q: 'Where did City play before the Etihad?', a: 'At Maine Road in Moss Side, from 1923 to 2003, and before that at Hyde Road.' },
    ],
  },
};

// ── the six shapes ──────────────────────────────────────────────────────────
// Each club's own section is a different form of markup and a different look.
const e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// a score (4-2, 1-0) never breaks across lines
const t = (s) => e(s).replace(/(\d+)-(\d+)/g, '<span class="own-nw">$1-$2</span>');

const RENDER = {
  // a season's record, as a scoreboard
  record: (f) => `<dl class="own-rec">${f.rows.map(([k, v]) => `<div${v === '0' ? ' class="own-rec-zero"' : ''}><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`,
  // finals in order, down a line
  timeline: (f) => `<ol class="own-tl">${f.items.map((i) => `<li><span class="own-tl-y">${e(i.year)}</span><span class="own-tl-p">${e(i.place)}</span><span class="own-tl-t">${t(i.text)}</span></li>`).join('')}</ol>`,
  // a set of trophies, ticked off one by one: a checklist, not a row of cards
  set: (f) => `<ul class="own-set">${f.items.map((i) => `<li><svg class="own-set-k" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10"/><path d="M5.6 10.4l3 3 5.8-6.6"/></svg><span class="own-set-b"><span class="own-set-h"><b>${e(i.name)}</b><span class="own-set-y">${e(i.year)}</span></span><span class="own-set-t">${t(i.text)}</span></span></li>`).join('')}</ul>`,
  // one calendar year, trophy by trophy
  calendar: (f) => `<table class="own-cal"><thead><tr><th scope="col">Trophy</th><th scope="col">Final</th></tr></thead><tbody>${f.items.map((i) => `<tr><th scope="row">${e(i.name)}<span class="own-cal-m">${e(i.month)}</span></th><td>${t(i.text)}</td></tr>`).join('')}</tbody></table>`,
  // titles grouped by era, the running count climbing to the total
  ladder: (f) => { let n = 0; return `<ol class="own-lad">${f.groups.map((g) => { n += g.items.length; return `<li><span class="own-lad-n">${n}</span><span class="own-lad-b"><b class="own-lad-h">${e(g.label)}</b><span class="own-lad-t">${g.items.map(([y, o]) => `<span class="own-nw"><b>${e(y)}</b> ${e(o)}</span>`).join(', ')}</span></span></li>`; }).join('')}</ol>`; },
  // one match, minute by minute
  finalday: (f) => `<ol class="own-fd">${f.items.map((i) => `<li${i.score ? '' : ' class="own-fd-ev"'}><span class="own-fd-m">${e(i.min)}</span><span class="own-fd-t">${e(i.text)}</span><span class="own-fd-s">${e(i.score)}</span></li>`).join('')}</ol>`,
};

export function renderOwnFeature(f) {
  const body = RENDER[f.kind];
  if (!body) throw new Error(`[club-own] unknown feature kind "${f.kind}"`);
  return `<section class="sec narrow own own--${f.kind}" id="own">
<h2>${e(f.heading)}</h2>
${body(f)}
<p class="own-note">${t(f.note)}</p>
</section>`;
}

// Only on the pages that carry a feature (passed to head() as extraHead).
export const CLUB_OWN_CSS = `<style>
/* On a phone the hero stacks head, quiz, body. An own page lifts its three club
   figures to sit under the h1, so the first screen is the club's and not the mould's. */
@media(max-width:940px){.hero-body{display:contents}.hero-body>*{order:4}.hero-body .hero-facts{order:2;margin:0}.hero-right{order:3}}
.own-nw{white-space:nowrap}
/* the page's signature figure carries the club's colour; the other two stay white */
.hero-facts .hf:first-child b{color:var(--club-soft,#fff)}
.own .own-note{color:var(--tx3);font-size:13.5px;line-height:1.5;margin:12px 0 0}
.own-rec{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;margin:0;background:var(--bd);border:1px solid var(--bd);border-radius:14px;overflow:hidden}
.own-rec div{background:var(--bg2);padding:12px 10px}
.own-rec dt{font-size:11.5px;color:var(--tx3);text-transform:uppercase;letter-spacing:.06em}
.own-rec dd{margin:4px 0 0;font-size:24px;font-weight:800;font-variant-numeric:tabular-nums;color:#fff}
.own-rec .own-rec-zero{background:var(--club,var(--bg2))}
.own-rec .own-rec-zero dd{color:var(--club-ink,#fff);font-size:30px}
.own-rec .own-rec-zero dt{color:var(--club-ink,#fff)}
.own-rec div:nth-child(7):last-child{grid-column:span 2}
.own-tl{list-style:none;margin:0;padding:0 0 0 18px;border-left:2px solid var(--club,var(--grn))}
.own-tl li{position:relative;padding:0 0 16px 4px;display:grid;grid-template-columns:52px 1fr;column-gap:10px}
.own-tl li::before{content:"";position:absolute;left:-25px;top:4px;width:12px;height:12px;border-radius:50%;background:var(--club,var(--grn))}
.own-tl-y{font-weight:800;font-variant-numeric:tabular-nums;color:#fff}
.own-tl-p{font-weight:700;color:var(--tx2)}
.own-tl-t{grid-column:2;color:var(--tx3);font-size:14.5px}
.own-set{list-style:none;margin:0;padding:0;border-top:1px solid var(--bd)}
.own-set li{display:grid;grid-template-columns:22px 1fr;column-gap:14px;padding:14px 0;border-bottom:1px solid var(--bd)}
.own-set-k{width:22px;height:22px;margin-top:1px}
.own-set-k circle{fill:var(--club-soft,var(--grn))}
.own-set-k path{fill:none;stroke:#0B0C10;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.own-set-b{display:flex;flex-direction:column;gap:3px;min-width:0}
.own-set-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.own-set-h b{color:#fff;font-size:16px}
.own-set-y{color:var(--club-soft,var(--tx2));font-weight:800;font-variant-numeric:tabular-nums}
.own-set-t{color:var(--tx3);font-size:14px}
.own-cal{width:100%;border-collapse:collapse;font-size:14.5px}
.own-cal th,.own-cal td{text-align:left;padding:12px 8px 12px 0;border-bottom:1px solid var(--bd);vertical-align:top}
.own-cal thead th{font-size:12px;font-weight:600;color:var(--tx3);padding-top:0}
.own-cal tbody th{color:#fff;width:44%}
.own-cal-m{display:block;margin-top:3px;font-size:13px;font-weight:600;color:color-mix(in srgb,var(--club-soft,#9BA0B8) 80%,#fff)}
.own-cal td{color:var(--tx2)}
.own-lad{list-style:none;margin:0;padding:0}
.own-lad li{display:grid;grid-template-columns:56px 1fr;column-gap:14px;padding:14px 0;border-top:1px solid var(--bd)}
.own-lad li:first-child{border-top:0;padding-top:4px}
.own-lad-n{font-size:34px;font-weight:800;line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--tx3)}
.own-lad li:last-child .own-lad-n{color:#fff}
.own-lad-b{display:flex;flex-direction:column;gap:4px;min-width:0}
.own-lad-h{color:#fff;font-size:16px}
.own-lad-t{color:var(--tx3);font-size:14px;line-height:1.55}
.own-lad-t b{color:var(--tx2);font-variant-numeric:tabular-nums}
.own-fd{list-style:none;margin:0;padding:0;border:1px solid var(--bd);border-radius:14px;overflow:hidden}
.own-fd li{display:grid;grid-template-columns:64px 1fr 48px;align-items:center;padding:11px 12px;border-top:1px solid var(--bd)}
.own-fd li:first-child{border-top:0}
.own-fd-m{font-variant-numeric:tabular-nums;font-weight:800;color:var(--tx2)}
.own-fd-t{color:#fff;font-weight:600}
.own-fd-s{text-align:right;font-variant-numeric:tabular-nums;font-weight:800;color:#fff}
.own-fd-ev .own-fd-t{color:var(--tx3);font-weight:500;font-style:italic}
.own-fd li:last-child{background:var(--club-soft,var(--bg2))}
.own-fd li:last-child .own-fd-m,.own-fd li:last-child .own-fd-t,.own-fd li:last-child .own-fd-s{color:var(--club-ink,#fff)}
</style>`;
