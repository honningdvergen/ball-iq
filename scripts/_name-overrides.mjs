// Curated corrections to Wikidata player labels, keyed by QID.
//
// ⚠️ WHY THIS FILE EXISTS. src/data/mysteryPool.json is generated from
// Wikidata, and Wikidata labels are the text we render to players. That means
// ANYONE CAN EDIT WHAT OUR APP SAYS. There is no review step between a wiki
// edit and a name on a live daily puzzle, and the same string ships inside the
// iOS and Android binaries.
//
// Found 2026-08-05: Jude Bellingham — the most guessable player at Real
// Madrid, and a scheduled answer — was in the pool as "Jude Belligoal". Not a
// stale snapshot; that is still the live label, with a matching vandalised
// alias ("Jude Victor William Belligoal"). A player typing "Bellingham" was
// told no such player existed. This was mistaken for a MISSING player for two
// days because a search for "Bellingham" found nothing.
//
// A football pun is the benign version. The same path carries anything else.
//
// RULES FOR THIS MAP
//  - Key by QID, never by name — the name is the thing that is wrong.
//  - One line of WHY per entry. An override with no reason is indistinguishable
//    from a typo of our own.
//  - This is a correction layer, not an editorial one. Use it to restore the
//    name a football fan would type, not to pick a preferred nickname.
//  - Re-check periodically: if Wikidata is fixed upstream, the override becomes
//    a no-op, which scripts/fix-pool-names.mjs reports rather than hides.
export const NAME_OVERRIDES = {
  // Vandalised label, live as of 2026-08-05. Real name: Jude Victor William
  // Bellingham. Real Madrid, England, b. 2003-06-29.
  Q66241169: 'Jude Bellingham',

  // Found 2026-10-08 by comparing every pool name with the title of the
  // player's Wikipedia article in six languages, which a label edit does not
  // touch. Each English label below was live on Wikidata that day and every
  // title agreed on the name restored here.
  //
  // Zero for the letter o. Portugal, b. 1986. A SCHEDULED answer: "Moutinho"
  // resolved to nobody, so that day could not have been solved by typing it.
  Q222151: 'João Moutinho',
  // Label was "elpisha" (El Pisha is his nickname). Real Betis, b. 1981.
  Q294204: 'Joaquín',
  // Label was "nisola gaitani". Boca Juniors, Benfica, Atlético Madrid, b. 1988.
  Q372605: 'Nicolás Gaitán',
  // Label was "don panini": his overhead kick is the figure on the Panini
  // sticker packets. Juventus, b. 1921.
  Q1042372: 'Carlo Parola',
  // Zero for the letter o. Ecuador centre-back, b. 1991.
  Q22082660: 'Robert Arboleda',
  // Label was "Cristian Gamboa", ANOTHER Costa Rica international who is in
  // the pool under his own id (Q577471), so the name pointed at two rows.
  // This row is the winger who played for F.C. Copenhagen, b. 1984.
  Q361694: 'Christian Bolaños',
  // Label was "Alfredito Olivas", a Mexican singer. Toluca goalkeeper, b. 1982.
  Q2118086: 'Alfredo Talavera',
  // Label was "Zergio Roquet". Uruguay goalkeeper, b. 1993.
  Q17086753: 'Sergio Rochet',
  // Label was "Kehriba nene". Egypt forward, Zamalek and Al Ahly, b. 1994.
  Q10557534: 'Mahmoud Kahraba',
  // Label was "Miguel Gordillo". Cameroon forward from Barcelona B, b. 1995.
  Q17490: 'Jean Marie Dongou',

  // Found 2026-10-09 by a stricter pass: a name is suspect if it mixes
  // alphabets, glues an initial to a surname, or holds a word that is a
  // near-miss of a word in the article title. The first pass only caught names
  // sharing NO word with the title, so every one of these got through it.
  //
  // The first letter was a Greek capital alpha, which looks identical and
  // matches nothing: typing "Arda" found nobody. Real Madrid, b. 2005.
  Q108159340: 'Arda Güler',
  // Label was "Marc Hagit Cucurella". Spain left-back, b. 1998.
  Q22082505: 'Marc Cucurella',
  // Label was "Andrcu Onana". Cameroon goalkeeper, b. 1996.
  Q19116103: 'André Onana',
  // Label was "Yan D.Diomande". Ivory Coast forward, b. 2006.
  Q133698867: 'Yan Diomande',
  // Label was "Sven Norman Botman". Newcastle United centre-back, b. 2000.
  Q56183905: 'Sven Botman',
  // Label was "Nestor Irankunda". Australia winger, b. 2006.
  Q110486192: 'Nestory Irankunda',
  // Label was "Boško Balaman". Croatia striker, b. 1978.
  Q378297: 'Boško Balaban',
  // Label was "Brian RodríguezF". Uruguay winger, b. 2000.
  Q60736591: 'Brian Rodríguez',
  // Label was "Elseid Hisaj": "Hysaj" found nobody. Albania full-back, b. 1994.
  Q5367516: 'Elseid Hysaj',
  // Label was "Anthony Lopez". Portugal goalkeeper, long at Lyon, b. 1990.
  Q1392235: 'Anthony Lopes',
  // Label was "Johan Vázquez". Mexico centre-back, b. 1998.
  Q39161128: 'Johan Vásquez',
  // Label was "Hamary Traoré". Mali right-back, b. 1992.
  Q15906939: 'Hamari Traoré',

  // Found 2026-12-02: the Mystery photo search could find NO photo of Takuma
  // Asano, because no file name can contain "Takuma ano". The other four were
  // found the same day by checking every pool name for a lowercase word that is
  // not a particle (the rule mystery-answer-bar.mjs already applies to new
  // answers). "Jan Vennegoor of Hesselink" also matches and is his real name.
  //
  // Label was "Takuma ano": the "As" lost. Japan forward, VfL Bochum, b. 1994.
  // A Mystery ANSWER. His Commons category and Wikidata image are "Takuma Asano".
  Q11557367: 'Takuma Asano',
  // Label was "Rafael Márquez El piojo": a nickname appended. Mexico
  // centre-back, Barcelona, b. 1979. A Mystery ANSWER.
  Q186330: 'Rafael Márquez',
  // Label was "Antonio Mirante el flecheiro". Italy goalkeeper, b. 1983.
  Q603681: 'Antonio Mirante',
  // Label was "Ángel Amadeo labruna". River Plate forward, b. 1918. Ángel
  // Amadeo Labruna in full; "Ángel Labruna" is the name fans know and type.
  Q251721: 'Ángel Labruna',
  // Label was "Umut burugudut bulut". Turkey forward, b. 1983.
  Q946473: 'Umut Bulut',
};

// Rows where the club under the name is not a club the player played for.
//
// ⚠️ WHY THIS EXISTS. A career on Wikidata is a list of links, and a link can
// point at anything. Found 2026-10-08 by asking Wikidata what sport each
// club in the pool plays: Edwin van der Sar's nine years at Ajax were linked
// to the CITY of Barcelona, so he read "Barcelona" under his name, on a day he
// was the answer too. Milton Casco was a goalkeeper at "Bolivia", the country.
// Andreas Pereira's whole career was a beach soccer club. The pool builder
// takes the longest spell as the label, and a bad link is often the longest.
//
// Each entry corrects the career first and the label follows from it, by the
// builder's own rule: the current club if it is one of the squads we maintain
// in squads.json, otherwise the longest single senior spell. A current club
// outside that file is NOT used as the label: nothing here refreshes it, and
// it would be stale after the next transfer window.
//
//   club / clubId / country   what the pool row carries afterwards
//   drop    [name]            spells that never happened
//   rename  { old: new }      the spell is real, the link was wrong
//   years   { name: [a, b] }  correct a spell's years; b null = still there
//   add     [[name, a, b]]    a missing spell
//   slot / position           only where the row's position was false too
//
// ⚠️ CLUB NAMES ARE COMPARED AS STRINGS. similarity() matches `club` exactly
// and shared spells by the career table's own spelling, so every name below is
// the one other players at that club already carry ("AFC Ajax" in a career,
// "Ajax" as a label). A new spelling would make a team-mate a stranger.
//
// Every career here was checked on 2026-10-08 against Wikipedia in at least
// two languages and a club, league or press source. Spells the checker could
// not confirm were left as they were, not guessed.
export const CLUB_FIXES = {
  // Edwin van der Sar. Ajax 1990-1999 was linked to the city of Barcelona. He
  // never played for FC Barcelona.
  Q482955: { club: 'Ajax', clubId: 'Q81888', country: 'Netherlands',
    rename: { Barcelona: 'AFC Ajax' } },
  // Eran Zahavi. Hapoel Tel Aviv 2006-2011 was linked to the city of Barcelona
  // and Palermo 2011-2013 to Hapoel Hod HaSharon. Retired January 2026.
  Q736391: { club: 'Hapoel Tel Aviv F.C.', clubId: 'Q206585', country: 'Israel',
    rename: { Barcelona: 'Hapoel Tel Aviv F.C.', 'Hapoel Hod HaSharon F.C.': 'Palermo F.C.' },
    add: [['Maccabi Tel Aviv F.C.', 2022, 2025]] },
  // Matteo Gabbia. The only spell was "Villareal", a disambiguation page. AC
  // Milan since 2017, loans at Lucchese and Villarreal.
  Q37893002: { club: 'AC Milan', clubId: 'Q1543', country: 'Italy',
    drop: ['Villareal'],
    add: [['AC Milan', 2017, null], ['Lucchese 1905', 2018, 2019], ['Villarreal CF', 2023, 2024]] },
  // Milton Casco. River Plate 2015-2025 was linked to the country Bolivia, and
  // the row called a left-back a goalkeeper. At Atlético Nacional since 2026.
  Q5676549: { club: 'Club Atlético River Plate', clubId: 'Q15799', country: 'Argentina',
    slot: 'DF', position: 'full-back',
    rename: { Bolivia: 'Club Atlético River Plate' },
    years: { 'Club Atlético River Plate': [2015, 2025] },
    add: [['Atlético Nacional', 2026, null]] },
  // Alberto Quintero. Never played in Newcastle upon Tyne (a city) or for
  // Beşiktaş (linked to the district). Universitario de Deportes 2017-2022.
  Q766988: { club: 'Club Universitario de Deportes', clubId: 'Q19066', country: 'Peru',
    drop: ['Newcastle upon Tyne', 'Beşiktaş'],
    years: { 'Club Universitario de Deportes': [2017, 2022] } },
  // Fabián Estoyanoff. "Centro A" is a place in Italy; the club is Centro
  // Atlético Fénix of Montevideo, where he began and retired.
  Q381787: { club: 'Centro Atlético Fénix', clubId: 'Q978110', country: 'Uruguay',
    rename: { 'Centro A': 'Centro Atlético Fénix' } },
  // Andreas Pereira. Never played for Santos; the link was a beach soccer
  // club. Manchester United 2014-2022 with four loans, Fulham, Palmeiras.
  Q17619350: { club: 'Palmeiras', clubId: 'Q80964', country: 'Brazil',
    drop: ['Santos FC'],
    add: [['Manchester United F.C.', 2014, 2022], ['Granada CF', 2016, 2017], ['Valencia CF', 2017, 2018],
      ['SS Lazio', 2020, 2021], ['Clube de Regatas do Flamengo', 2021, 2022], ['Fulham F.C.', 2022, 2025],
      ['Sociedade Esportiva Palmeiras', 2025, null]] },
  // Ellyse Perry. New South Wales Breakers is her cricket team. Her last
  // football season was 2015-16 at Sydney FC.
  Q600090: { club: 'Sydney FC', clubId: 'Q15649515', country: 'Australia',
    drop: ['New South Wales Breakers'],
    years: { 'Sydney FC': [2012, 2016] } },
  // Cesare Bovo. Pescara Calcio a 5 is a futsal club he never played for; the
  // football club, Delfino Pescara 1936, is already in the career.
  Q367368: { club: 'Torino FC', clubId: 'Q2768', country: 'Italy',
    drop: ['Pescara Calcio a 5'] },
  // Irene Paredes. The Basque Country side is a representative team, the same
  // kind of thing as a national team, which the builder already leaves out.
  Q10524460: { club: 'FC Barcelona Femení', clubId: 'Q522899', country: 'Spain',
    drop: ["Basque Country women's regional association football team"] },
  // Frank Fabra. Never played for Universidad Católica; that spell is Boca
  // Juniors 2016-2025. Back at Independiente Medellín since 2026.
  Q6436974: { club: 'Boca Juniors', clubId: 'Q170703', country: 'Argentina',
    rename: { 'Club Deportivo Universidad Católica': 'Boca Juniors' },
    years: { 'Boca Juniors': [2016, 2025] },
    add: [['Deportivo Independiente Medellín', 2026, null]] },
  // Luan Vieira. "no tiene club actual" is a placeholder; the spell is Grêmio
  // 2014-2019. Without a club since April 2024.
  Q16919481: { club: 'Grêmio FBPA', clubId: 'Q221695', country: 'Brazil',
    rename: { 'no tiene club actual': 'Grêmio FBPA' },
    years: { 'Grêmio FBPA': [2014, 2019] },
    add: [['S.C. Corinthians Paulista', 2020, 2023], ['Santos F.C.', 2022, 2022], ['E.C. Vitória', 2024, 2024]] },
  // Falcão, the futsal player. Grêmio 2020 was seven-a-side. São Paulo FC in
  // 2005 is the only eleven-a-side club he played for, so it is the label; the
  // rest of his career is futsal sections of football clubs and is left alone.
  Q919942: { club: 'São Paulo FC', clubId: 'Q38568', country: 'Brazil',
    drop: ['Grêmio FBPA'] },
  // Nicolás Gaitán. Benfica is right but the spell was open-ended, which
  // scored him as a current Benfica player. He left in 2016.
  Q372605: { club: 'Benfica', clubId: 'Q131499', country: 'Portugal',
    years: { 'S.L. Benfica': [2010, 2016] } },
  // Kristoffer Olsson. Linked to the municipality of Anderlecht, open-ended,
  // which matched him with the current squad. He left in 2023.
  Q14946556: { club: 'R.S.C. Anderlecht', clubId: 'Q187528', country: 'Belgium',
    rename: { Anderlecht: 'R.S.C. Anderlecht' },
    years: { 'R.S.C. Anderlecht': [2021, 2023] } },
  // Carlo Parola. His fifteen years at Juventus were linked to Pro Vercelli,
  // a club he never played for.
  Q1042372: { club: 'Juventus', clubId: 'Q1422', country: 'Italy',
    rename: { 'F.C. Pro Vercelli 1892': 'Juventus FC' } },
  // Alan Pulido. Carries an open-ended Real Madrid membership that never
  // happened, and squads.json still lists him there, so a rebuild labels him
  // Real Madrid. Tigres, Olympiacos, Guadalajara twice, Sporting Kansas City.
  // He used to sit in NOT_IN_SQUAD below, which deletes the row; that was
  // right when the pool was current squads only and wrong now that it is
  // everyone a fan might type. Without a club since April 2026.
  Q2617208: { club: 'Tigres UANL', clubId: 'Q849823', country: 'Mexico',
    drop: ['Real Madrid Club de Fútbol'],
    add: [['Olympiacos F.C.', 2015, 2016], ['C.D. Guadalajara', 2016, 2019],
      ['Sporting Kansas City', 2020, 2024], ['C.D. Guadalajara', 2025, 2026]] },
};

// Birth dates that are wrong in the pool, keyed by QID.
//
// ⚠️ WHY THIS EXISTS. `born` comes from scripts/_mystery-core.json and `dob`
// from scripts/_mystery-dob.json, and both are SNAPSHOTS of Wikidata. The
// date cache only ever asks for ids it has not seen, so a date that was
// vandalised on the day of the fetch stays in our files after Wikidata is
// repaired, and a rebuild puts it straight back into the pool. Wikidata being
// right today is therefore no reason to delete an entry here: the caches are
// what a rebuild reads.
//
// Each date below is the one typed into the player's English Wikipedia
// infobox and opening sentence, confirmed by the article in at least one
// other language. scripts/audit-pool-birthdates.mjs finds candidates;
// fix-pool-names.mjs and fetch-mystery-dob.mjs both apply this map, and
// audit-mystery-pool.mjs fails the build if a row does not carry it.
//
//   dob    'YYYY-MM-DD'; `born` is set to its year
export const BIRTH_FIXES = {
  // Michael Owen. Pool said 14 December 1976. An anonymous edit put that on
  // Wikidata on 24 July 2026 and it stood until 27 August; our caches were
  // fetched on 12-15 August. An eligible answer: the reveal prints the year and
  // the era hint said "born in the 1970s". Found 2026-10-09.
  Q128829: { dob: '1979-12-14' },

  // Found 2026-10-09 by scripts/audit-pool-birthdates.mjs, run over all 9,030
  // rows. Unless an entry says otherwise, its date is the one in the English
  // infobox, the English opening sentence and every German, French, Spanish,
  // Italian and Portuguese article that gives a date, at least four of the five
  // each time. "Wikidata lists both" means the right date is there as a second
  // statement and the fetch took the first.
  //
  // THE YEAR THE GAME PRINTS WAS WRONG.
  // Agustín Marchesín. Pool printed 1945 (16 March 1945). Wikidata still has the old date.
  Q2479934: { dob: '1988-03-16' },
  // Eusebio Di Francesco. Pool printed 1968, with the day 8 September 1969 beside it. Wikidata lists both.
  Q396154: { dob: '1969-09-08' },
  // Guélor Kanga. Pool printed 1985, with the day 1 September 1990 beside it. Wikidata lists both.
  Q4704631: { dob: '1990-09-01' },
  // Majed Abdullah. Pool printed 1958, with the day 1 November 1959 beside it.
  // Arabic, English, German, Spanish and Italian give 11 January 1959. French
  // and Portuguese have the day and month the other way round, in two years.
  Q446181: { dob: '1959-01-11' },
  // Makoto Atsuta. Pool printed 1967, the last two digits swapped, with the day
  // 16 September 1976 beside it. Japanese, English, German and French give 1976.
  Q1254800: { dob: '1976-09-16' },
  // Toyoji Takahashi. Pool printed 1913 and held no day. Japanese Wikipedia
  // cites a 1963 memorial book for 24 September 1915; German and Italian agree,
  // and it is the preferred statement on Wikidata.
  Q3082564: { dob: '1915-09-24' },
  // Rudi Vata. Pool printed 1970, with the day 13 February 1969 beside it.
  // English, French, Spanish, Italian and Portuguese give 1969; German 1970.
  Q733564: { dob: '1969-02-13' },
  // Pietro Arcari. Pool printed 1908, with the day 2 December 1909 beside it.
  // English, German, French, Spanish and Italian give 1909.
  Q616767: { dob: '1909-12-02' },

  // THE ROW TOLD TWO STORIES: the printed year was right and the day beside it
  // belonged to another year, which is what the ranking measured age from.
  // Carlos Bilardo. The day beside 1938 was 16 March 1939. Wikidata lists both.
  Q360765: { dob: '1938-03-16' },
  // Yazan Abu Arab. The day beside 1996 was 8 September 1995. Wikidata lists both.
  Q47105682: { dob: '1996-01-31' },
  // Yasser Ibrahim. The day beside 1993 was 8 May 1989.
  Q17386078: { dob: '1993-02-10' },
  // Júnior Moraes. The day beside 1987 was 6 September 1997.
  Q2529972: { dob: '1987-04-04' },
  // Zhang Linpeng. The day beside 1989 was 9 May 2000. Wikidata lists both.
  Q704545: { dob: '1989-05-09' },
  // Gabriel Torres. The day beside 1988 was 31 October 1977. Wikidata lists both.
  Q5515888: { dob: '1988-10-31' },
  // Béla Guttmann. The day beside 1899 was 13 March 1900. English, German,
  // Spanish, Italian and Portuguese give 27 January 1899; French keeps 1900.
  Q361027: { dob: '1899-01-27' },
  // Ángel Romano. The day beside 1893 was 2 August 1894. English, German,
  // Spanish and Italian give 1893; French and Portuguese 1894.
  Q251881: { dob: '1893-08-02' },

  // RIGHT YEAR, WRONG DAY. Nothing a player sees; the ranking's age term only.
  // Lev Yashin. Pool said 21 October 1929. Wikidata lists both.
  Q167828: { dob: '1929-10-22' },
  // Emiliano Martínez. Pool said 1 September 1992. Wikidata lists both.
  Q3275904: { dob: '1992-09-02' },
  // Erik ten Hag. Pool said 3 February 1970. Wikidata still has the old date.
  Q2844569: { dob: '1970-02-02' },
  // Leônidas. Pool said 6 November 1913. Wikidata lists both.
  Q311739: { dob: '1913-09-06' },
  // Roy Makaay. Pool said 24 February 1975. Wikidata still has the old date.
  Q152725: { dob: '1975-03-09' },
  // Fábio Júnior. Pool said 22 November 1977. Wikidata lists both.
  Q726192: { dob: '1977-11-20' },
  // Ahmadou Bamba Dieng. Pool said 1 September 2000. Wikidata lists both.
  Q105426667: { dob: '2000-03-23' },
  // Fellipe Bertoldo. Pool said 15 January 1991. Wikidata lists both.
  Q18921427: { dob: '1991-01-05' },
  // Noureddine Naybet. Pool said 13 November 1970. Wikidata lists both.
  Q137899: { dob: '1970-02-10' },
  // Lyle Foster. Pool said 4 September 2000. Wikidata lists both.
  Q42725482: { dob: '2000-09-03' },
  // Juan Arango. Pool said 17 May 1980. Wikidata lists both.
  Q313143: { dob: '1980-05-16' },
  // Karim Ziani. Pool said 17 April 1982. Wikidata lists both.
  Q313159: { dob: '1982-08-17' },
  // Hamari Traoré. Pool said 31 July 1992. Wikidata lists both.
  Q15906939: { dob: '1992-01-27' },
  // Cata Díaz. Pool said 13 March 1979. Wikidata lists both.
  Q350270: { dob: '1979-07-13' },
  // Revaz Dzodzuashvili. Pool said 10 April 1945. Wikidata lists both.
  Q2535166: { dob: '1945-04-15' },
  // Michael Johnson. Pool said 3 March 1988.
  Q29456: { dob: '1988-02-24' },
  // Konstantinos Tsiklitiras. Pool said 11 November 1888. Wikidata lists both.
  Q360872: { dob: '1888-10-30' },
  // Juan José Nogués. Pool said 28 April 1909. Wikidata lists both.
  Q429464: { dob: '1909-03-28' },
  // Farouk Ben Mustapha. Pool said 3 June 1989. Wikidata lists both.
  Q2759083: { dob: '1989-07-01' },
  // Jonny Magallón. Pool said 21 October 1981. Wikidata lists both.
  Q442969: { dob: '1981-11-21' },
  // Godfrey Oboabona. Pool said 16 September 1990. Wikidata lists both.
  Q3177363: { dob: '1990-08-16' },
  // Mouhamadou Diallo. Pool said 15 June 1995. Wikidata lists both.
  Q22004047: { dob: '1995-06-18' },
  // Carlo Ceresoli. Pool said 14 May 1910. Wikidata lists both.
  Q1042039: { dob: '1910-06-14' },
};

// Rows where `born` and the year of `dob` differ and the sources do not settle
// which is right. audit-mystery-pool.mjs fails the build on any other row that
// disagrees with itself, because that is how a date changing on Wikidata
// between our two fetches shows up. Each of these was read on 2026-10-09; the
// row is left as it was, not guessed.
export const BIRTH_DISPUTED = {
  Q2307763: 'Hugo Sotil. Prints 1949 (English Wikipedia); the day is 18 May 1946 (Spanish, Portuguese, German, French).',
  Q166844: "Thomas N'Kono. Prints 1956 (English, Spanish, Wikidata today); the day is 20 July 1955 (French, German, Italian, Portuguese).",
  Q535429: 'Edílson. Prints 1970 (Portuguese, French, Italian, Wikidata today); the day is 17 September 1971 (English, Spanish, German).',
  Q609626: 'Larbi Benbarek. Prints 1914 (French, Arabic, German, Spanish, Portuguese); the day is 16 June 1917 (English, Italian).',
};

// People in a club's FOOTBALL squad who play another sport for the same club.
// A multi-sport club is one Wikidata item (FC Bayern Munich, FC Barcelona,
// Real Madrid CF), so a basketball or rink hockey player linked to it passes
// fetch-squads' men's-only and football-class filters: the statement is not
// malformed, it is about a different section of the club.
//
// Used twice. fetch-squads.mjs drops these ids from every squad, and
// fix-pool-names.mjs deletes them from the Mystery pool if a rebuild lets one
// in. Found 2026-10-08 by asking Wikidata for the occupation of all 1,545
// squad members; these three are the only ones with no football occupation.
//
// ⚠️ NEVER add a QID that appears in src/data/mysterySchedule.json — the
// schedule is frozen and a removed answer makes that day unplayable. The script
// refuses rather than letting it through.
// ⚠️ NOT FOR A REAL FOOTBALLER IN THE WRONG SQUAD. That is NEVER_AT_CLUB below;
// listing him here would delete him from the pool.
export const NOT_IN_SQUAD = {
  // Basketball. His other teams are Valencia BC, CB Prat, Joventut Badalona
  // and Spain's national BASKETBALL team. Was pickable as a Real Madrid forward.
  Q19845456: 'Alberto Abalde — basketball player, mis-linked to Real Madrid CF',
  // Basketball, b. 2006; position on the row was "shooting guard".
  Q131748678: 'Ivan Volf — basketball player, mis-linked to FC Bayern Munich',
  // Rink hockey: CP Vic, Reus Deportiu, then FC Barcelona's hockey section.
  Q19301771: 'Romà Bancells — rink hockey player, mis-linked to FC Barcelona',
};

// Real footballers with an open-ended membership of a club they were never at.
// fetch-squads.mjs drops the row from that one squad; the player stays in the
// Mystery pool and in the lineup builder under his real club.
export const NEVER_AT_CLUB = {
  // Mexican forward. Tigres, Levadiakos, Olympiacos, Guadalajara, Sporting
  // Kansas City; never signed for Real Madrid. His pool row is corrected by
  // CLUB_FIXES above.
  Q2617208: { squad: 'Real Madrid', why: 'Alan Pulido — never played for Real Madrid' },
};
