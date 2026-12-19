// prune.mjs — pages kept live and linked for people, but told to stay out of
// Google (noindex, follow) and left out of the sitemap.
//
// ⚠️ WHY (26 Oct 2026). On 20 Oct Google traffic fell from ~130 clicks a day to
// ~10, site-wide, overnight: brand searches survived, and pages that still show
// keep their old position (/quiz/arsenal/ 6.6 before, 7-8 after) but are shown
// almost never. That is a site-level quality filter, not broken pages. The
// burst before it: on 15-16 Oct ~150 templated pages reached Google in a day
// (109 /questions/ pages re-freed, ~30 new club pages, 20 Top 10 lists). The
// /questions/ half was undone on 21 Oct (b51264f0). This is the other half:
// fewer, better pages.
//
// The rule, read from Search Console for 20 Jul to 19 Oct 2026 (three months
// before the drop), for every sitemap URL:
//   1. club pages published 16 Oct (waves 1-4) and the 21 Oct calendar
//      editions: no history at all, and they ARE the burst. Re-release a few a
//      week once traffic is back, best first.
//   2. translated pages with at most 1 click in three months: machine
//      translated, and the 20 Oct review found English left in and calques.
//   3. English pages with 0 clicks and under 30 impressions in three months.
// Pages with real demand stay, even at 0-1 clicks (Benfica 331 impressions,
// Germany 388, the champions lists 1,000+): those are ranking problems, not
// dead weight.
//
// To bring a page back: delete its line. Google re-indexes it on the next crawl.
export const PRUNED_ON = '2026-10-26';


// ⚠️ THE DEEP CUT (28 Nov 2026). Five weeks on, through a whole Google core
// update (10 to 24 Nov), nothing moved: 57 to 182 impressions a day since
// 20 Oct, against 2,800 to 4,500 before. Alex: "do the surgery it needs".
// The first prune took 65 of 327 pages; this is the rest of that operation.
//
// What Search Console says about the 262 pages still in the sitemap, for the
// three months before the drop (read 28 Nov, node scripts/gsc.mjs pages
// --start 2026-07-20 --end 2026-10-19):
//   - 75 pages earned ten or more clicks, and hold 91% of all clicks.
//   - 187 pages earned fewer than ten clicks in three months. 29 earned none.
//   - /lists/: 38 pages shown 68,933 times and chosen 151 times (0.22%), and
//     not once in the five weeks since.
// To Google that is a site where seven pages in ten are not chosen by anyone:
// the shape a site-quality score punishes. So the rule is now ONE line:
//
//   A page stays in Google only if it earned ten or more clicks in the three
//   months before the drop.
//
// Kept regardless: Home, /quiz/, /lists/ and the language hubs that still have
// a kept page under them (they are the doors to kept pages), /football-games/
// and /daily-football-quiz/ (what the product is), and /about/, /contact/,
// /terms/, /privacy.html (who is behind it). 86 pages stay; 176 join the list.
//
// Nothing is deleted and nothing changes for a person: every page is still
// built, linked and playable. It only stops asking Google for a place.
// ⚠️ Bring pages back a FEW A WEEK and only once the kept pages are ranking
// again, best first by their old clicks. Never in one burst: a burst of
// templated pages in a day is what the 15-16 Oct week was.
// The numbers behind every line: ~/ball-iq-audit/2026-11-28/google/ (outside
// the repo) and the same gsc.mjs command reproduces them.
export const PRUNED_DEEP_ON = '2026-11-28';

export const PRUNED = new Set([
  // 1. the 16 Oct club waves and the 21 Oct calendar editions
  '/quiz/villarreal/', '/quiz/werder-bremen/', '/quiz/vfb-stuttgart/', '/quiz/borussia-monchengladbach/',
  '/quiz/aberdeen/', '/quiz/bolton-wanderers/', '/quiz/charlton-athletic/', '/quiz/bristol-city/',
  '/quiz/lincoln-city/', '/quiz/hearts/', '/quiz/hibernian/', '/quiz/bologna/', '/quiz/genoa/',
  '/quiz/lille/', '/quiz/rc-lens/', '/quiz/fc-koln/', '/quiz/espanyol/', '/quiz/rosenborg/',
  '/quiz/bodo-glimt/', '/quiz/celta-vigo/', '/quiz/al-ittihad/', '/quiz/la-galaxy/',
  '/quiz/fc-copenhagen/', '/quiz/newells-old-boys/', '/quiz/braga/', '/quiz/union-berlin/',
  '/quiz/sc-freiburg/', '/quiz/ogc-nice/', '/quiz/rennes/',
  '/quiz/el-clasico-quiz/', '/quiz/ballon-dor-quiz/',

  // 2. translated pages, at most 1 click in three months
  '/es/quiz/real-sociedad/', '/es/quiz/cruz-azul/', '/es/quiz/tigres-uanl/',
  '/pt/quiz/flamengo/', '/pt/quiz/corinthians/', '/pt/quiz/sao-paulo/', '/pt/quiz/internacional/',
  '/pt/quiz/vasco-da-gama/', '/pt/quiz/botafogo/',
  '/tr/quiz/fenerbahce/', '/tr/quiz/trabzonspor/',
  '/id/quiz/arsenal/',
  '/it/quiz/lazio/', '/it/quiz/fiorentina/', '/it/quiz/atalanta/',
  '/de/quiz/bayern-munich/', '/de/quiz/rb-leipzig/',
  '/fr/quiz/psg/', '/fr/quiz/marseille/', '/fr/quiz/monaco/',

  // 3. English pages, 0 clicks and under 30 impressions in three months
  '/quiz/vasco-da-gama/', '/quiz/atletico-mineiro/', '/quiz/fluminense/', '/quiz/botafogo/',
  '/quiz/pumas-unam/', '/quiz/monterrey/', '/quiz/al-ahly/', '/quiz/olympiacos/',
  '/quiz/uruguay/', '/quiz/henry/', '/quiz/musiala/', '/quiz/legends/',
  '/quiz/football-trivia-questions/', '/study/football-trivia-memory/',

  // 4. THE DEEP CUT, 28 Nov 2026: every page that earned under ten clicks in
  //    the three months before the drop (20 Jul to 19 Oct 2026). See the note
  //    above the Set. 118 English quiz pages:
  '/quiz/ajax/', '/quiz/al-hilal/', '/quiz/al-nassr/', '/quiz/anderlecht/', '/quiz/argentina/',
  '/quiz/atalanta/', '/quiz/athletic-bilbao/', '/quiz/atletico-madrid/', '/quiz/basel/',
  '/quiz/bayer-leverkusen/', '/quiz/beckham/', '/quiz/benfica/', '/quiz/birmingham-city/',
  '/quiz/blackburn-rovers/', '/quiz/boca-juniors/', '/quiz/bournemouth/', '/quiz/brazil/',
  '/quiz/brentford/', '/quiz/brighton/', '/quiz/burnley/', '/quiz/cardiff-city/',
  '/quiz/club-america/', '/quiz/club-brugge/', '/quiz/clubs/', '/quiz/corinthians/', '/quiz/coventry/',
  '/quiz/cruyff/', '/quiz/cruz-azul/', '/quiz/cruzeiro/', '/quiz/crystal-palace/',
  '/quiz/dinamo-zagreb/', '/quiz/drogba/', '/quiz/eintracht-frankfurt/', '/quiz/england/',
  '/quiz/euros/', '/quiz/fenerbahce/', '/quiz/fiorentina/', '/quiz/flamengo/', '/quiz/foden/',
  '/quiz/football-records/', '/quiz/france/', '/quiz/fulham/', '/quiz/germany/', '/quiz/gerrard/',
  '/quiz/gremio/', '/quiz/haaland/', '/quiz/hajduk-split/', '/quiz/hamburger-sv/',
  '/quiz/ibrahimovic/', '/quiz/independiente/', '/quiz/internacional/', '/quiz/italy/', '/quiz/lazio/',
  '/quiz/leicester-city/', '/quiz/lewandowski/', '/quiz/ligue-1/', '/quiz/lyon/', '/quiz/managers/',
  '/quiz/maradona/', '/quiz/marseille/', '/quiz/mbappe/', '/quiz/messi/', '/quiz/mexico/',
  '/quiz/millwall/', '/quiz/modric/', '/quiz/monaco/', '/quiz/napoli/', '/quiz/netherlands/',
  '/quiz/neymar/', '/quiz/norwich-city/', '/quiz/nottingham-forest/', '/quiz/palmeiras/',
  '/quiz/panathinaikos/', '/quiz/parma/', '/quiz/pele/', '/quiz/porto/', '/quiz/portsmouth/',
  '/quiz/portugal/', '/quiz/preston-north-end/', '/quiz/primeira-liga/', '/quiz/psv/',
  '/quiz/queens-park-rangers/', '/quiz/racing-club/', '/quiz/rb-leipzig/', '/quiz/real-betis/',
  '/quiz/real-sociedad/', '/quiz/river-plate/', '/quiz/roma/', '/quiz/ronaldinho/', '/quiz/ronaldo/',
  '/quiz/rooney/', '/quiz/saint-etienne/', '/quiz/saka/', '/quiz/salah/', '/quiz/san-lorenzo/',
  '/quiz/santos/', '/quiz/sao-paulo/', '/quiz/schalke-04/', '/quiz/sevilla/',
  '/quiz/sheffield-wednesday/', '/quiz/southampton/', '/quiz/spain/', '/quiz/sporting-cp/',
  '/quiz/stoke-city/', '/quiz/sunderland/', '/quiz/tigres-uanl/', '/quiz/torino/',
  '/quiz/trabzonspor/', '/quiz/usa/', '/quiz/valencia/', '/quiz/vinicius/', '/quiz/watford/',
  '/quiz/wolves/', '/quiz/world-cup-2026-quiz-questions/', '/quiz/world-cup/', '/quiz/wrexham/',
  '/quiz/zamalek/', '/quiz/zidane/',
  //    32 list pages (the family Google showed 68,933 times for 151 clicks):
  '/lists/afcon-winners/', '/lists/asian-cup-winners/', '/lists/bundesliga-champions/',
  '/lists/bundesliga-top-scorers/', '/lists/champions-league-top-scorers/',
  '/lists/champions-league-winners/', '/lists/club-world-cup-winners/',
  '/lists/concacaf-gold-cup-winners/', '/lists/copa-america-winners/', '/lists/copa-del-rey-winners/',
  '/lists/copa-libertadores-winners/', '/lists/coppa-italia-winners/',
  '/lists/coupe-de-france-winners/', '/lists/dfb-pokal-winners/', '/lists/efl-cup-winners/',
  '/lists/eredivisie-champions/', '/lists/euro-winners/', '/lists/europa-league-winners/',
  '/lists/fa-cup-winners/', '/lists/la-liga-champions/', '/lists/ligue-1-champions/',
  '/lists/ligue-1-top-scorers/', '/lists/most-ballon-dors/', '/lists/most-coupe-de-france-titles/',
  '/lists/premier-league-champions/', '/lists/premier-league-top-scorers/',
  '/lists/primeira-liga-champions/', '/lists/primeira-liga-top-scorers/',
  '/lists/scottish-premiership-champions/', '/lists/serie-a-champions/',
  '/lists/super-lig-top-scorers/', '/lists/world-cup-winners/',
  //    22 translated pages:
  '/de/quiz/bayer-leverkusen/', '/de/quiz/borussia-dortmund/', '/es/quiz/athletic-bilbao/',
  '/es/quiz/atletico-madrid/', '/es/quiz/monterrey/', '/es/quiz/pumas-unam/', '/es/quiz/racing-club/',
  '/es/quiz/real-betis/', '/es/quiz/sevilla/', '/es/quiz/valencia/', '/fr/quiz/', '/fr/quiz/lyon/',
  '/it/quiz/napoli/', '/nl/quiz/ajax/', '/nl/quiz/psv/', '/pt/quiz/atletico-mineiro/',
  '/pt/quiz/cruzeiro/', '/pt/quiz/fluminense/', '/pt/quiz/gremio/', '/pt/quiz/palmeiras/',
  '/pt/quiz/santos/', '/tr/quiz/besiktas/',
  //    4 others (/daily-football-quiz/answers/ earned 2 clicks and would be here too, but it
  //    is rendered per request by api/daily-answers.js, not built; its dated pages are noindex already):
  '/club-nicknames/', '/football-quotes/', '/fun-facts/', '/xi/',
  // 5. EVERY TEMPLATED QUIZ PAGE, 2 Dec 2026 (Google only, like the rest: Bing keeps them).
  //    Google's Search Central community answered our thread (479906735) that day: a
  //    Diamond Product Expert read the drop as Google's spam systems classing the site as
  //    scaled content, naming the club quiz pages as "the same template with a different
  //    club name", and wrote "Portal in that condition will not rank." These pages earned
  //    7 impressions all November (arsenal) against 878 before. Google keeps the daily
  //    games, the games hub, the lists, Home and the plain pages. Alex: "yes go ahead".
  //    The quiz hubs go too: with their pages gone they are lists of links Google can't see.
  //    ⚠️ BACK IN GOOGLE, 7 Dec 2026 (wave one, Alex: "let's say the big club quiz
  //    pages already ... Let's make sure that they all kind of look a bit different
  //    from each other"): Arsenal, Liverpool, Chelsea, Barcelona, Real Madrid and
  //    Manchester City left this list after each was rewritten as its own page
  //    (scripts/seo/club-own.mjs: own prose, own section in its own shape, own
  //    headings and order; overlap measured with scripts/seo/club-overlap.mjs).
  //    A club leaves this list ONLY with an entry in club-own.mjs, with ONE
  //    exception: /it/quiz/juventus/ and /it/quiz/ac-milan/ (back 13 Dec 2026, Alex),
  //    the only quiz pages whose Google clicks held through the 20 Oct drop
  //    (Juventus 2.2 a day before, 2.4 after; Milan 1.15 to 1.35) and 21 clicks
  //    on 3-6 Dec before this list hid them. They come back unchanged, as a test.
  //    Landed with the six own pages on 13 Dec, not after the 19-21 Dec read
  //    (Alex: "can we index a few english clubs etc too"). Next wave after that
  //    read, a few pages at a time.
  '/quiz/', '/es/quiz/', '/pt/quiz/', '/tr/quiz/', '/it/quiz/', '/de/quiz/', '/nl/quiz/', '/id/quiz/',
  '/quiz/premier-league/', '/quiz/champions-league/', '/quiz/la-liga/', '/quiz/serie-a/',
  '/quiz/bundesliga/', '/quiz/super-lig/', '/quiz/chivas/',
  '/quiz/manchester-united/', '/quiz/tottenham/',
  '/quiz/newcastle/', '/quiz/bayern-munich/', '/quiz/psg/',
  '/quiz/inter-milan/', '/quiz/juventus/', '/quiz/ac-milan/', '/quiz/borussia-dortmund/',
  '/quiz/galatasaray/', '/quiz/celtic/', '/quiz/rangers/', '/quiz/feyenoord/', '/quiz/besiktas/',
  '/quiz/red-star-belgrade/', '/quiz/aston-villa/', '/quiz/everton/', '/quiz/leeds-united/',
  '/quiz/west-ham/', '/quiz/ipswich/', '/quiz/hull-city/', '/quiz/derby-county/',
  '/quiz/swansea-city/', '/quiz/middlesbrough/', '/quiz/west-brom/', '/quiz/sheffield-united/',
  '/quiz/bellingham/', '/quiz/yamal/',
  '/es/quiz/boca-juniors/', '/es/quiz/river-plate/', '/es/quiz/barcelona/', '/es/quiz/real-madrid/',
  '/es/quiz/independiente/', '/es/quiz/san-lorenzo/', '/es/quiz/club-america/', '/es/quiz/chivas/',
  '/pt/quiz/benfica/', '/pt/quiz/sporting-cp/', '/pt/quiz/porto/', '/tr/quiz/galatasaray/',
  '/id/quiz/manchester-united/', '/it/quiz/inter-milan/',
  '/it/quiz/roma/', '/nl/quiz/feyenoord/',
  // 6. THE FOOTBALL QUIZ HUB, 10 Dec 2026 (Google only). Section 5 missed it: its
  //    canonical is /quiz/, which section 5 made noindex, and it is the same list
  //    of club quiz links. A 10 Dec crawl found it still indexable and linked from
  //    472 pages. Keep any later line after this one (prunedOn reads the order).
  '/football-quiz/',
]);

// The day a pruned page became noindex: the date its line in sitemap-moved.xml
// carries, so Google sees a change newer than its last crawl. Section 4 (the
// 28 Nov deep cut) starts at '/quiz/ajax/'; everything before it is 26 Oct.
// A Set keeps insertion order, so keep new deep-cut lines after that entry.
// Section 5 (2 Dec, every templated quiz page) starts at '/quiz/'.
// Section 6 (10 Dec, the football quiz hub) starts at '/football-quiz/'.
export const PRUNED_TEMPLATES_ON = '2026-12-02';
export const PRUNED_HUB_ON = '2026-12-10';
const PRUNED_ORDER = [...PRUNED];
const DEEP_FROM = PRUNED_ORDER.indexOf('/quiz/ajax/');
const TEMPLATES_FROM = PRUNED_ORDER.indexOf('/quiz/');
const HUB_FROM = PRUNED_ORDER.indexOf('/football-quiz/');
export function prunedOn(path) {
  const i = PRUNED_ORDER.indexOf(path);
  if (i >= 0 && HUB_FROM >= 0 && i >= HUB_FROM) return PRUNED_HUB_ON;
  if (i >= 0 && TEMPLATES_FROM >= 0 && i >= TEMPLATES_FROM) return PRUNED_TEMPLATES_ON;
  return i >= 0 && DEEP_FROM >= 0 && i >= DEEP_FROM ? PRUNED_DEEP_ON : PRUNED_ON;
}

/** Mark one built page noindex FOR GOOGLE ONLY (2 Dec 2026). The prune answers Google's
 *  20 Oct demotion; Bing never demoted us, and Bing's AI Performance report showed Copilot
 *  citing these very pages (winners lists: ~1,300 of 5,500 citations in Sep-Nov). A
 *  `googlebot` meta is read by Google exactly like `robots`; Bing, Copilot and the engines
 *  built on Bing's index ignore it. Same pattern as the /p, /q, /c share pages. Any robots
 *  meta that says noindex is reset so it cannot override this for everyone. */
export function noindexHtml(html) {
  const tag = '<meta name="googlebot" content="noindex, follow" />';
  let out = html.replace(/<meta name="robots" content="[^"]*noindex[^"]*"\s*\/?>\n?/g, '');
  out = /<meta name="googlebot"[^>]*>/.test(out)
    ? out.replace(/<meta name="googlebot"[^>]*>/, tag)
    : out.replace('</head>', `${tag}\n</head>`);
  return out;
}
