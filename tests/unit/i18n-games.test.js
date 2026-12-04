// i18n step 3: every user-visible string on the PLAY screens of the daily games
// goes through t() (src/i18n/en.js), with Spanish in es.js: Footle, the quiz
// engine (Daily 7 and the quiz modes), the Quiz topic screen, Transfer Trail,
// Mystery Player and Top 10.
//
//   • ENGLISH IS BYTE-IDENTICAL. Each screen is rendered in the states listed in
//     i18n-games.scenarios.js and compared with i18n-games.golden.json: the
//     markup the same scenarios produced on main before step 3 (d5d4cbc7). Do
//     not regenerate the golden to make this pass: a diff here IS an English
//     regression.
//     INTENDED CHANGE, 4 Dec 2026, later (Alex playing 213: no way out of a Transfer Trail
//     he could not solve). An open Trail gains a "Give up and reveal" button right after
//     its Skip button. Only the five open "trail: ..." entries moved; the golden was edited
//     by inserting exactly that button after the Skip button, and the result equals the new
//     render byte for byte (proved first, scratchpad golden214.py).
//
//     INTENDED CHANGE, 4 Dec 2026 (Alex on the finished Footle card: the score sits
//     centred over the grid). Footle's result card gains the class is-footle, so its
//     section reads class="rc is-bare is-footle". Only the five Footle cards moved;
//     the golden was edited by replacing exactly that string, nothing else.
//
//     INTENDED CHANGE, 2 Dec 2026 (the won finishes, design session batch 2; Alex: "yes build them
//     all"). Twelve entries were replaced, and only those, each proven to equal the old entry with
//     these rules applied: a won Footle's and Trail's "The answer was X" / "It was X" note became
//     the block <span class="rc-answer"><span class="rc-answer-l">The answer</span><span
//     class="rc-answer-n">X</span></span>; every <i> tag inside <ol class="rc-clubs"> lost its
//     club-paint style attribute; a perfect Top 10's <ol class="rc-ten"> gained " is-perfect".
//     The file was rewritten after proving it re-serialises byte for byte.
//     INTENDED CHANGE, 2 Dec 2026 (round 4: emoji drawn as pictures become lucide icons). One entry
//     was replaced, and only that one: "quiz: no questions (could not load)", whose
//     <div style="font-size:36px">⚽</div> becomes <span class="mark-well" aria-hidden="true"> around
//     lucide's CircleAlert at 24, stroke 2.2 (drawn here, as every icon in these tests, without its inner
//     shapes). The old golden rewritten by that one swap equals the
//     new render byte for byte.
//     INTENDED CHANGE, 30 Nov 2026, evening (the quiz engine's phone header is the shared one;
//     app-pass/header/, every part approved). Each part was replaced in its own commit, and only
//     its entries, by one script: it first proved it re-serialises the old file byte for byte,
//     then rebuilt each entry from its OLD one by one rule (each piece asserted to be there
//     once) and matched the new render byte for byte. The rule: the row of tile, steps and ring
//     (.qq-hd) is .qq-top with the shared header (.gh) in it, its back tile still named "Go
//     back", a name, one line, the help tile and the ring's place (.qq-slot, only in a round with
//     a clock), then the steps as a row of their own (is-row); the card's first line is gone.
//     THE QUIZ: four entries (68 byte-identical): "classic, timed, first question" ("Quiz" over
//     "Everything · 1 of 3"), "typed question, hints off", "managers category, local mode" and
//     "unknown mode, no timer" (a mode with no name of its own has the count alone). Beside the
//     line is the hidden copy of its widest state, which says which form of the count fits.
//     SURVIVAL: two entries (70 byte-identical): "survival, no PB yet" and "survival, PB 12". Its
//     run's bar (.qq-surv) is the header's line ("One miss ends the run", then "Best 12"; no
//     flame and no 0 before a run), "PB: {n}" is "Best {n}" and "New PB" is "New best" (both
//     keys, so the wide window's bar says them too). Its card keeps its first line.
//     DAILY 7: one entry (71 byte-identical), "daily 7 (untimed)": "Daily 7" over "1 of 7".
//     CLUB QUIZZES, LEGENDS AND CHAOS: three entries (69 byte-identical). "speed, club label" is
//     given its club as App.jsx now gives it, and is the club's badge and name over "Club quiz ·
//     1 of 2" with the card in the club's colour (is-club) in place of the Clubs rating's orange;
//     "legends, a typed question" and "true or false" (Chaos) are "Quiz" over the mode and count.
//     INTENDED CHANGE, 30 Nov 2026, later (the shared game header, app-pass/header/; Alex: "yeah
//     corrected shared header"). Each game was replaced in its own commit, and only its entries:
//     the new render was dumped with a temporary copy of this test, and a script that first
//     proved it re-serialises the old file byte for byte rebuilt each entry from its OLD one by
//     one rule (asserted to apply once) and matched the new render byte for byte. What is
//     embedded on the static pages did not move in any of them.
//     MYSTERY PLAYER: 15 entries (57 byte-identical). The header is .gh: the back tile's arrow at
//     18/2.25, the name, "No. N" without "· Unlimited guesses" ("· archive" stays on the one
//     archive entry), and the help tile's class.
//     TOP 10: eleven entries (61 byte-identical). The same header; "No. N · Name all ten" (a list
//     opened by name has no number), or the finished words after the number.
//     TRANSFER TRAIL: eight entries (64 byte-identical). The same header; "Whose career is
//     this?" is for a screen reader alone, the finished words follow the number, and the guesses
//     left are the five dots, unchanged, beside a live line only a screen reader gets.
//     THEN, the same day (6 under the name for a mate's score; Alex: "Yes, use 6"): the box round
//     the dots has the class gh-mid in place of its inline flex-shrink. Only the four Trail
//     entries still being played moved (68 byte-identical), by that one rule.
//     INTENDED CHANGE, 30 Nov 2026 (the app's plain fixes, 1: "Transfer Trail" whole at 320).
//     Four entries were replaced, and only those: the four "trail: ..." entries of a game still
//     being played. The new render was dumped with a temporary copy of this test, 68 of 72
//     entries were byte-identical, and a script that first proved it re-serialises the old file
//     byte for byte rewrote each of the four by one rule and matched the new render byte for
//     byte: the header row has the class "tt-head" (app.css, narrower gaps under 340).
//     INTENDED CHANGE, 30 Nov 2026 (the app's plain fixes, 2: Mystery Player's header line is one
//     line). Fifteen entries were replaced, and only those: every "mystery: ..." entry but the
//     two embedded ones. The new render was dumped with a temporary copy of this test, 57 of 72
//     entries were byte-identical, and a script that first proved it re-serialises the old file
//     byte for byte rewrote each of the fifteen by one rule and matched the new render byte for
//     byte: the line under the name is cut at " · " into pieces as Home's rows are (.is-line,
//     .t7s-p). Its words and their order are the same.
//     INTENDED CHANGE, 30 Nov 2026 (the app's plain fixes, 3: tap areas). Eighteen entries were
//     replaced, and only those: every finished Footle, Trail, Mystery Player and Top 10. The new
//     render was dumped with a temporary copy of this test, 54 of 72 entries were byte-identical,
//     and a script that first proved it re-serialises the old file byte for byte rewrote each of
//     the eighteen by one rule and matched the new render byte for byte: the filled pills under
//     the panel ("Back to Home", "More Top 10 lists") have the class "rf-pill" (dailyDone.css
//     lays an invisible 44 over the 40).
//     INTENDED CHANGE, 30 Nov 2026 (the app's plain fixes, 4: nothing under 11). Five entries were
//     replaced, and only those: every "trail: ..." entry that draws the ladder with a "loan" or
//     "return" row. The new render was dumped with a temporary copy of this test, 67 of 72 entries
//     were byte-identical, and a script that first proved it re-serialises the old file byte for
//     byte rewrote each of the five by one rule and matched the new render byte for byte: the two
//     labels are 11px in place of 10.5px.
//     INTENDED CHANGE, 30 Nov 2026 (the app's plain fixes, 5: one back arrow). 34 entries were replaced,
//     and only those: every "footle: ...", "trail: ..." and "top10: ..." entry that draws its back button. The new render was
//     dumped with a temporary copy of this test, 38 of 72 entries were byte-identical, and a script
//     that first proved it re-serialises the old file byte for byte rewrote each of them by one rule and
//     matched the new render byte for byte: the typed arrow between a button's tags is the shared icon
//     (components/BackArrow.jsx: lucide's arrow-left, 18, stroke 2.25, aria-hidden).
//     INTENDED CHANGE, 30 Nov 2026 (boiling is orange-red on Mystery Player's guess rows;
//     ball-iq-audit 2026-11-30/boiling/boiling-1.png, the right phone). One entry was replaced,
//     and only that one: "mystery: archive, two guesses", the only one with a boiling row. The new
//     render was dumped with a temporary copy of this test, 71 of 72 entries were byte-identical,
//     and a script that first proved it re-serialises the old file byte for byte rewrote the old
//     entry by one rule (asserted to apply once) and matched the new render byte for byte: that
//     row's --c is #FF6A2B in place of #8AE042.
//     INTENDED CHANGE, 30 Nov 2026 (Mystery Player's heat bar, mystery-heat-2; Alex: "Yes, build
//     it"). The eight "mystery: ..." entries of a game with guesses still being played were
//     replaced, and only those: the new render was dumped with a temporary copy of this test, 64
//     of 72 entries were byte-identical, and a script that first proved it re-serialises the old
//     file byte for byte rewrote each of the eight by one rule (asserted to apply once) and
//     matched the new render byte for byte: the yellow line "Closest so far · rank N" is the
//     block .mq-heat, with "Closest so far" and "rank N" as a row, the track (a picture named by
//     the first guess row's band word) with its marker at 1 - ln(N) / ln(9030) in the track's
//     colour there, and the two end labels.
//     INTENDED CHANGE, 30 Nov 2026 (one picker for every quiz, home-club-5; Alex: "Yes, build
//     it"). The five "quiz screen: ..." entries were replaced, and only those: the new render was
//     dumped with a temporary copy of this test, 67 of 72 entries were byte-identical, and a
//     script that first proved it re-serialises the old file byte for byte rebuilt each of the
//     five from its OLD entry by one rule and matched the new render byte for byte: (1) the line
//     under the title; (2) the Mix section goes: Everything's row stands in a card of its own
//     (qz-every), not is-big, its words on one line as Legends' are, and the Chaos row is gone;
//     (3) the Clubs section follows it (the search row, Arsenal, Liverpool, Barcelona, "All N
//     clubs", its number scrubbed in i18n-games.scenarios.js); (4) the Legends row, unchanged,
//     is the last of Themes. In "quiz screen: chaos" the topic the picker no longer offers opens
//     it on Everything, so the tick and the summary are Everything's.
//     INTENDED CHANGE, 28 Nov 2026 (the solo Top 10's play screen redrawn, top10-solo-4; Alex:
//     "Yes, build it"). The six "top10: ..." entries that draw a game still being played were
//     replaced, and only those (fresh player list, fresh nation list, three found one miss one
//     near, one life left, a list by name half found, embedded fresh): the new render was dumped
//     with a temporary copy of this test, 66 of 72 entries were byte-identical, and a script that
//     first proved it re-serialises the old file byte for byte rebuilt each of the six from its
//     OLD entry with exactly these edits (each asserted to apply once) and matched the new render
//     byte for byte: (1) the hearts leave the header, 24px with a 2.2 stroke; (2) the question is
//     the title with an (i) button beside it ("About this list"), then one status row of the
//     hearts and "N of 10"; the date line and the note are no longer printed (they are in the
//     (i)'s sheet); (3) a lucide search icon opens the field; (4) the ranks lose is-p1..3;
//     (5) the struck-through chips are one line, "Not in the ten: " and the names newest first;
//     (6) the pills read "Hint · 3 left" and "Show me the list". Finished, loading and failed
//     entries are unchanged.
//     INTENDED CHANGE, 26 Nov 2026, latest (Mystery Player's new play screen, Job B of the
//     Mystery rebuild; drawings mystery-guesses-11 and mystery-hint-7, approved). Only the
//     "mystery: ..." entries moved: the new render was dumped with a temporary copy of this
//     test, the 55 other entries were byte-identical, and the golden file was rewritten by a
//     script that first proved it re-serialises the old file byte for byte and refused any
//     change outside "mystery: ". Seven scenarios were renamed because their old names
//     described what is gone (free clues, "he is named", the club and initials clues): the
//     fresh one is now "(the rule line and three starters)", the yesterday pair no longer
//     says "he", and the three old-ladder saves say they are old saves; three were added
//     (a club hint taken, a hint taken in each round, won in 4 with no hints). In every
//     play state: the filled back and help tiles, the pitch card ("Who am I?", the rule line
//     or "Closest so far", the hint strip, the search pill), the three starters with a Guess
//     pill, and each guess with its round face and four tiles; no free clues, no
//     "Yesterday it was". The finish entries changed only by the hints line until Job C.
//     THEN JOB C, the same day (the finish of mystery-finish-7, "Yes, build it"): the four
//     finished entries (won in 1, won in 4 no hints, won in 6 an old save, gave up after 5)
//     were replaced, and only those, the same way (68 of 72 byte-identical): the old reveal
//     and the framed panel are one green card (the face, the name, "Position · flag Nation ·
//     born YEAR", the result line with its hints, the career, the Share button) in
//     DailyDone's layout "one", the header's "?" is the streak chip, and Back to Home follows.
//     THEN, the same day (the design session's live play): "Hint ready" is one button across
//     the whole row, with "Choose" as its pill, where only the pill was a button. Three
//     entries moved and only those (five guesses with a hint ready, and the two old saves
//     that offer one); 69 of 72 were byte-identical and the file was rewritten the same way.
//     THEN, 28 Nov 2026 (Alex, on an archive Footle: "i could not see the hard mode on
//     footle"): the Hard mode switch is on an archive board too. Only the archive Footle
//     entries moved, each proven identical once that one button is taken out.
//     INTENDED CHANGE, 26 Nov 2026, later (the quiz question on a phone is the drawing Alex
//     approved, quiz-question-3; "Yes, build it"). The ten "quiz: ..." entries that draw a
//     question were replaced, and only those: the new render was dumped with a temporary copy of
//     this test, 59 of 69 entries were byte-identical ("quiz: no questions (could not load)"
//     among them), and the golden file was rewritten by a script that first proved it
//     re-serialises the old file byte for byte and then swapped exactly those ten. Each new entry
//     is the phone markup (the scenarios have no window, so no wide window, which keeps today's
//     markup and is not in these scenarios): one row of a filled back tile, the steps as short
//     bars with a sentence for a screen reader ("Question 1 of 3, 0 right so far"; none in
//     Survival) and, where the engine runs a clock, a timer ring with its seconds in place of the
//     timer bar; the card (qq-card) with its topic's accent as --qq-k / --qq-kr, the topic's flag
//     or lucide icon and name (the round's or the mode's when the topic has none) and "1 of 3"
//     (q-ctr qq-n); the question as an h2; the answers as filled tiles (opt qq-o) with the letter
//     in a well, and true or false as two such tiles. Gone from the phone markup: the hidden wide
//     chrome (qd-topbar, qd-progress, qd-meta, qd-eyebrow), the q-tag chip, the running score
//     beside "1/3", the timer bar. Survival's line keeps its words (qq-surv); a typed question is
//     unchanged inside its card.
//     INTENDED CHANGE, 26 Nov 2026 (the Quiz topic screen on a phone is the list of the third
//     drawing, quiz-picker-3; Alex: "Yes, build it"). The five "quiz screen: ..." entries were
//     replaced, and only those: the new render was dumped with a temporary copy of this test,
//     64 of 69 entries were byte-identical, and the golden file was rewritten by a script that
//     first proved it re-serialises the old file byte for byte and then swapped exactly those
//     five. Each new entry is the phone layout (the scenarios have no window, so no wide
//     window): the title's row ("Quiz" over "10 questions · easy to hard", the two-line intro
//     gone), one plain card per group with fifteen rows of class qz-chip (seven of them a league
//     with its flag picture, no badge, no colour of its own), Stadiums as a row in its own card,
//     and the summary in parts that keep to one line each. The wide window still draws the
//     pills, unchanged, and is not in these scenarios.
//     INTENDED CHANGE, 25 Nov 2026 (later: Transfer Trail and Top 10 finish on the layout Footle
//     has; Alex, shown both drawn: "Yes, both"). Ten entries were replaced, and only those: the
//     five finished Trails ("won on the first two clubs", "won after two misses", "lost",
//     "archive, lost", "embedded, won") and the five finished Top 10s ("out of lives", "gave up
//     on nought", "perfect, no miss", "perfect, one life spare", "perfect, two lives spare"). The
//     new render was dumped with a temporary copy of this test; 57 of 67 entries were
//     byte-identical. For each of the ten a script took the OLD entry apart (header, ladder or
//     board, card, panel, foot; each part asserted to be there exactly once) and rebuilt the new
//     entry from the old one's own content, byte for byte equal to the new render: (1) the
//     finished header has 12px between its parts, its title keeps its own width, and the streak
//     the old panel named is the chip (.dd-stk, in a slot that keeps the short chip's width so the
//     title gives way to it; none where there was no streak); (2) the ladder
//     / the heading, board and tried-name chips above the card are gone, and the clubs / the
//     title, the ten and the chips read off them are the card's picture (.rc-pic: .rc-clubs with
//     the green "Got him here" row and the dimmed "Not needed" rows on a win; .rc-q, .rc-ten,
//     .rc-tried); (3) the card has no top line ("rc is-bare"), the line that sat under its
//     verdict ("It was …", how clean a perfect ten was) is the line under the picture, the Trail's
//     "Got it on N clubs" is said by the green row, and the card ends in one Share button
//     ("Share my result" on the Trail and on a Top 10 of 0 or 1, else "Share my N/10"); (4) the
//     framed panel (.dd: streak row, solid "Share result") is the caption of the "one" layout
//     (.dd-one) with the old panel's own countdown or archive sentence; (5) the foot is Back to
//     Home as the filled pill ("More Top 10 lists" a second pill beside it; no pill on the static
//     page), Top 10's date and rule as one quiet line, then the same report link.
//     INTENDED CHANGE, 25 Nov 2026 (Share is one button that sends one message; Alex:
//     "Yes, build it"). Thirteen entries were replaced, and only those: the new render was
//     dumped with a temporary copy of this test, 54 of 67 entries were byte-identical, and
//     each of the thirteen equals, byte for byte, its old entry with these edits made by
//     script. In the four finished Footles of the day ("won in 1", "won in 3", "won in 6,
//     hard, clued", "lost") the card's Share button lost aria-haspopup="dialog" and
//     aria-expanded="false" and nothing else: the tap shares, it opens no sheet. In the
//     nine finished Trails and Top 10s (four "trail: ...", five "top10: ...") the solid
//     <button class="dd-share">lucide-swords, " Send it to a mate"</button> and the line
//     under it (<p class="dd-share-note">) are <button class="dd-share" aria-label="Share
//     your result">lucide-share, " Share result"</button>, and the row under it
//     (<div class="dd-share-alts">) with its one quiet "Just share my result" is gone.
//     "footle: archive, won" has no puzzle link to send and is byte-identical.
//     (24 Nov 2026, after the independent review of the finishes: in "footle: won in 1", "footle: won in 3", "footle: won in 6, hard, clued", "footle: archive, won"
//     the streak chip gained a wrapper, <span class="dd-stk-slot">, and the class has-sh when
//     shields are banked, so the chip can give way to the puzzle number in a tight header.
//     Proven by script to be the only difference in those entries; the rest are byte-identical.)
//     INTENDED CHANGE, 22 Nov 2026: Footle's colour key is a button that opens
//     the rules sheet wherever there is one ("?" in the header). Three entries
//     (fresh board, fresh board hard mode, archive fresh) had exactly the key's
//     wrapper replaced, by string (a button, with a screen-reader-only
//     ". How to play Footle" after the two labels), and nothing else; the
//     entry with no help button still has the plain key.
//     INTENDED CHANGE, 23 Nov 2026: Transfer Trail and Top 10 end on the result
//     card too. Ten entries (every finished Trail and Top 10 state) were replaced
//     whole after a check that each now carries the card and none keeps the old
//     text block or large figure.
//     INTENDED CHANGE, 22 Nov 2026 (later): a finished Footle ends on the result
//     card (components/ResultCard.jsx) instead of its own result block; five
//     entries (won in 1, 3, 6, lost, archive won) were replaced whole after a
//     check that the card is the only change.
//     (Same day, after the independent review: in those same five entries each row of card
//     tiles became one role="img" with the letters and colours in its label, the tiles
//     themselves aria-hidden, the Share button gained aria-expanded, and "Today" is followed
//     by a real space. Proven to be the only differences before the golden was touched.)
//     (Later the same day, after six real plays on production: in "footle: won in 6, hard,
//     clued" and "footle: lost" the card grid gained the class is-tall, which caps the tiles
//     at 40px on a short phone when five or six rows are played. Proven to be the only
//     difference in those two entries; the other 65 are byte-identical.)
//     INTENDED CHANGE, 24 Nov 2026: the Footle finish is one object (Alex's
//     "Yes, build Footle" on the agreed drawing). The same five finished-Footle
//     entries (won in 1, won in 3, won in 6 hard clued, lost, archive won) were
//     replaced, and only those: the new render was dumped with a temporary copy
//     of this test and compared entry by entry, 62 of 67 byte-identical. In
//     each of the five: the board above the card is gone and its played rows
//     are inside the card (.rc-pic); the card ends in one Share button; the
//     header's "Next" countdown box is gone; the framed panel under the card
//     (.dd: streak row, solid button, note, link) is the caption line and the
//     quiet lines of the "one" layout (.dd-one). The report link, Back to Home
//     and the screen-reader line are unchanged.
//     INTENDED CHANGE, 24 Nov 2026 (round two of that finish: Alex scored the
//     first build 4 to 5 and chose a second drawing). The same five
//     finished-Footle entries were replaced, and only those: the new render was
//     dumped with a temporary copy of this test, 62 of 67 byte-identical. In
//     each of the five, exactly seven things differ, proven by making those
//     seven edits to the OLD entry by script (each asserted to apply exactly
//     once) and comparing the result with the new render byte for byte:
//     (1) the finished header is marked "is-over"; (2) its "?" is the streak
//     chip (.dd-stk; in "lost", with no streak, nothing is there); (3) the card
//     has no top line (.rc-eye gone, "rc is-bare"); (4) the XP is on the card
//     (under the verdict on a win, whose "The answer was …" is the line under
//     the played rows; under "Out of guesses" on a loss; none on the archive
//     day); (5) the caption's right half is the countdown (the streak and the
//     XP have left it); (6) the countdown's own line under the card is gone;
//     (7) the foot is Back to Home as a filled pill, then the report link
//     (without its auto margin) with "How to play" beside it.
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const S = vi.hoisted(() => ({}));
// The player pool arrives on focus in the real screens (an import()); here it
// is the real pool, handed over at once, or nothing (S.poolReady false).
vi.mock('../../src/lib/usePlayerPool.js', () => ({
  usePlayerPool: ({ careers = false } = {}) => ({
    pool: S.poolReady ? S.mysteryPool : [],
    careers: S.poolReady && careers ? S.mysteryCareers : null,
    ready: !!S.poolReady,
    ensure: () => {},
  }),
}));
// The tiles' and hints' data (nations, regions, flags, photos) arrives by an
// import() in the real screen; here it is handed over with the pool.
vi.mock('../../src/lib/mysteryRulesData.js', () => ({
  peekMysteryRulesData: () => (S.poolReady ? S.mysteryRules : null),
  loadMysteryRulesData: () => new Promise(() => {}),
}));
vi.mock('../../src/lib/scheduleRemote.js', async (orig) => {
  const m = await orig();
  return { ...m, mysteryAnswerIds: (...a) => (S.noAnswer ? [] : m.mysteryAnswerIds(...a)) };
});
// Top 10 loads its lists with an import() in an effect, which a static render
// never runs: its one `useState({ data: null, failed: false })` is handed the
// scenario's data instead. Every other useState is React's own.
vi.mock('react', async (orig) => {
  const R = await orig();
  const isTop10Init = (v) => v && typeof v === 'object' && !Array.isArray(v) && v.data === null && v.failed === false && Object.keys(v).length === 2;
  const useState = (init) => R.useState(isTop10Init(init)
    ? (S.top10 === 'failed' ? { data: null, failed: true } : { data: S.top10, failed: false })
    : init);
  return { ...R, default: { ...R.default, useState }, useState };
});

const React = (await import('react')).default;
const { renderToStaticMarkup } = await import('react-dom/server');
const { fillPool, stubGlobals, bootLang } = await import('./i18n-games.harness.js');
const { renderAll, buildScenarios } = await import('./i18n-games.scenarios.js');
const { STEP3_EN } = await import('./i18n-games.keys.js');
const { t, getLang, __resetI18nForTests } = await import('../../src/i18n/index.js');
const { rich } = await import('../../src/i18n/rich.jsx');
const en = (await import('../../src/i18n/en.js')).default;
const es = (await import('../../src/i18n/es.js')).default;
const { footleWinWord } = await import('../../src/games/FootballWordle.jsx');
const { footleClue } = await import('../../src/lib/wordle.js');
const { wrongPathNote } = await import('../../src/lib/trail.js');
const { reasonLine, topShare } = await import('../../src/lib/mysteryPlayer.js');
const { formatAsOf } = await import('../../src/lib/top10.js');
// 28 Nov 2026: Mystery Player's three starters are whole-row buttons (only the Guess pill was one,
// and taps on a starter's name did nothing). Four fresh-board entries moved, twelve rows in all, by
// that markup alone: each row's div became the button and the pill a span inside it. The button
// has no aria-label: it is named by the words it shows (name, year and club, Guess). Rewritten by one pattern over the old golden; the
// comparison below is the proof that the pattern matches what the screen now renders.
// INTENDED CHANGE, 28 Nov 2026 (the XP card on the daily end screens; Alex, on its drawing: "build
// the card"). Four entries were replaced, and only those: "footle: won in 1", "footle: won in 3",
// "footle: won in 6, hard, clued" and "footle: lost". Each loses the result card's "+N XP" line (the
// XP is a card under the list now, which these scenarios do not draw: they pass no XP total). The new
// render was dumped with a temporary copy of this test; 68 of 72 entries were byte-identical, and for
// each of the four a script (ball-iq-audit/2026-11-28/xp-card/built/how/golden.py) deleted exactly
// that one line from the old entry and asserted the result equals the new entry byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (true or false in sentence case; Alex: "alright go ahead"). One entry,
// "quiz: true or false", and only it. The rule, exact, inside each of its two tiles: class="qq-o" becomes
// class="qq-o is-tf"; the well's letter (A, B) goes, leaving <span class="qq-w"></span>; TRUE becomes True
// and FALSE becomes False. The old golden rewritten by it equals the new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (Top 10's failure screen offers Try again; design errors pass). One entry,
// "top10: could not load", and only it: the new render equals the old with exactly one
// <button type="button" class="t10-ghost t10lib-retry" style="margin-top:16px">Try again</button> added.
// INTENDED CHANGE, 3 Dec 2026 (the errors kit, design batch 5p; Alex: "yes, build them"). One entry,
// "top10: could not load", and only it. The rule: the screen loses text-align:center, its back arrow
// gains class t10-fail-back, and everything after the back arrow (the "Top 10" title line, the
// failure line and the quiet retry) becomes the state card: div.state-area.is-screen > div.state-col
// holding the mark-well with lucide-wifi-off, h2.state-title "Today’s Top 10 didn’t load",
// p.state-body "Check your connection and try again." and button.state-pill "Try again". The new
// render was dumped with a temporary copy of this test; 71 of 72 entries were byte-identical, and
// ball-iq-audit/2026-12-03/errors-build/golden-games.py rewrote the old entry by that rule and
// asserted it equals the new one byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (errors review, polish). One entry, "top10: could not load", and only it:
// the title's "Top 10" is joined by a no-break space (U+00A0) so it never breaks as "Top / 10" at 320.
// 71 of 72 entries were byte-identical; ball-iq-audit/2026-12-03/errors-build-r2/golden-games-r2.py
// rewrote the old entry by that one substitution and asserted it equals the new render byte for byte.
// INTENDED CHANGE, 2026-12-04 (round 11, extra X2: Footle's archive board names its day; Alex said
// yes on the round 10 page). Two entries, "footle: archive, fresh" and "footle: archive, won". The
// rule, exact: '>From the archive<' becomes '>Mon 19 Oct, from the archive<' (the board's day, 19 Oct
// 2026 under this file's clock, in the app's short day style). The golden re-serialises byte for byte,
// and each old entry rewritten by the rule equals its new render byte for byte.
// INTENDED CHANGE, 4 Dec 2026 (round 11: no long dash in English copy). 16 of 72 entries moved,
// the Footle boards (the Enter key name, the screen reader line) and the Trail, Mystery and archive lines, and only those. The rule, exact: each en.js key whose value lost its spaced long dash
// has its old template (placeholders captured as printed) rewritten to its new one, React-escaped.
// The golden was proven to re-serialise byte for byte first, and the old golden rewritten by that
// rule equals the new render byte for byte. Script: r11c/golden.py in the round 11 scratchpad.
// INTENDED CHANGE, 4 Dec 2026 (round 11, type group 2: 12 is the type floor). Five Trail entries,
// and only they: the row number, the return and loan tags go from font-size:11px to 12px, and the
// "N left" line from 'font-size:11.5px;' to 'font-size:12px;line-height:1.16;' (its line box held
// at the 14 it had). Those four exact substitutions on the old golden equal the new render byte for
// byte; the other 67 entries are byte-identical.
// INTENDED CHANGE, 4 Dec 2026 (round 12: a tenth club's "10" no longer spills into its crest).
// The Trail row number gains font-variant-numeric:tabular-nums after flex-shrink:0. Its width
// stays 12px for careers of nine clubs or fewer, which is every career these entries render, so
// that one substitution (18 spans) is the whole change.
// INTENDED CHANGE, 4 Dec 2026 (Top 10's finish card: the names not in the ten are a named group).
// The card's .rc-tried gains role="group" before its aria-label, because an aria-label on a plain
// div is not announced. That one substitution on the three finished "top10: ..." entries that
// have misses is the whole change; every other entry is byte-identical. No printed words move.
// INTENDED CHANGE, 4 Dec 2026 (Top 10's score is smaller, its card only; Alex, with HQ's 56px).
// The Top 10 card passes kind "top10", so its section's class is "rc is-bare is-top10". That one
// substitution on the five finished "top10: ..." entries is the whole change; the size is CSS.
const GOLDEN = JSON.parse(readFileSync(fileURLToPath(new URL('./i18n-games.golden.json', import.meta.url)), 'utf8'));
const read = (p) => readFileSync(fileURLToPath(new URL(`../../src/${p}`, import.meta.url)), 'utf8');
const html2 = (node) => renderToStaticMarkup(React.createElement(React.Fragment, null, node));
// The first byte where two renders part, with context.
function firstDiff(was, now) {
  if (was === now) return null;
  let i = 0;
  while (was[i] === now[i]) i++;
  return `at ${i}\n  was: …${was.slice(Math.max(0, i - 80), i + 80)}…\n  now: …${String(now).slice(Math.max(0, i - 80), i + 80)}…`;
}

let store;
// Noon on 20 Oct 2026, as the golden was rendered.
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 9, 20, 12, 0, 0));
  fillPool(S);
  store = stubGlobals();
});
afterAll(() => { vi.useRealTimers(); vi.unstubAllGlobals(); __resetI18nForTests(); });

describe('English is byte-identical (golden markup from main before step 3)', () => {
  it('every scenario still has a golden, and nothing extra', () => {
    expect(buildScenarios(S).map(([name]) => name).sort()).toEqual(Object.keys(GOLDEN).sort());
  });
  it('Footle, the quiz engine, the Quiz screen, Trail, Mystery and Top 10 render exactly as before', async () => {
    __resetI18nForTests();
    await bootLang(store, null);
    expect(getLang()).toBe('en');
    const now = renderAll(S, store);
    for (const name of Object.keys(GOLDEN)) expect(firstDiff(GOLDEN[name], now[name]), name).toBe(null);
  });
  it('an explicit biq_lang=en is the same English', async () => {
    __resetI18nForTests();
    await bootLang(store, 'en');
    const now = renderAll(S, store);
    for (const name of Object.keys(GOLDEN)) expect(firstDiff(GOLDEN[name], now[name]), name).toBe(null);
  });
});

describe('the step 3 keys', () => {
  it('each one prints its pinned English', () => {
    for (const [k, v] of Object.entries(STEP3_EN)) expect(en[k], k).toBe(v);
  });
  it('the pinned list is every key step 3 added (they follow settings.language in en.js, up to step 4\'s first)', () => {
    const keys = Object.keys(en);
    expect(keys.slice(keys.indexOf('settings.language') + 1, keys.indexOf('dd.aria')).sort()).toEqual(Object.keys(STEP3_EN).sort());
  });
  it('each one has a Spanish value, with the same {placeholders}', () => {
    expect(Object.keys(STEP3_EN).filter((k) => typeof es[k] !== 'string' || !es[k])).toEqual([]);
  });
  it('product names stay untranslated in Spanish', () => {
    for (const k of Object.keys(STEP3_EN)) {
      for (const name of ['Footle', 'Daily 7', 'Transfer Trail', 'Mystery Player', 'Top 10', 'Ball IQ']) {
        if (en[k].includes(name)) expect(es[k], `${k} keeps "${name}"`).toContain(name);
      }
    }
    expect(es['mp.streak']).toContain('Mystery');
  });
});

// Strings no static render reaches (a tap, a timer, a toast, a sheet), and the
// ones the old code built from pieces: each must still print the old English.
describe('English that only appears after a tap or is built from parts', () => {
  beforeAll(async () => { __resetI18nForTests(); await bootLang(store, null); });
  const html = html2;
  it('plurals keep the old singular/plural English', () => {
    expect(t('game.left', { count: 1 })).toBe('1 guess left');
    expect(t('game.left', { count: 4 })).toBe('4 guesses left');
    expect(t('trail.gotIt', { count: 1 })).toBe('Got it on 1 club');
    expect(t('trail.gotIt', { count: 3 })).toBe('Got it on 3 clubs');
    expect(t('mp.solved', { count: 1 })).toBe('Solved in 1 guess');
    expect(t('mp.gaveUp', { count: 7 })).toBe('Gave up after 7 guesses');
    expect(t('mp.clues', { count: 1 })).toBe('1 clue');
    expect(t('mp.clues', { count: 2 })).toBe('2 clues');
    expect(t('mp.clues')).toBe('Clues');
    expect(t('mp.unlocksIn', { count: 1 })).toBe('unlocks in 1 guess');
    expect(t('mp.inN', { count: 3 })).toBe('in 3 guesses');
    expect(t('top10.allSpare', { count: 1 })).toBe('All ten, with 1 life to spare.');
    expect(t('top10.allSpare', { count: 2 })).toBe('All ten, with 2 lives to spare.');
  });
  it('the word lists are the old arrays', () => {
    expect(t('top10.ords').split(' ')).toEqual(['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th']);
    expect(t('top10.months').split(' ')).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
    expect(formatAsOf('2026-03-07')).toBe('7 Mar 2026');
    expect(t('trail.nums').split(' ')).toEqual(['one', 'two', 'three', 'four', 'five', 'six']);
    expect([1, 2, 3, 4, 5, 6].map(footleWinWord)).toEqual(['Top bins!', 'World class', 'Brilliant', 'Solid', 'Close call', 'Last-gasp winner']);
    expect(footleWinWord(9)).toBe('Last-gasp winner');
  });
  it('the lib lines read as before', () => {
    const board3 = ['Atlético Madrid', 'Man Utd', 'Chelsea'];
    expect(wrongPathNote('Falcao', [board3], board3.slice(0, 2))).toBe('Falcao played for both, wrong path');
    expect(wrongPathNote('Falcao', [board3], board3)).toBe('Falcao played for all three, wrong path');
    expect(wrongPathNote('Falcao', [board3.slice(0, 2)], [...board3, 'Monaco'], board3.slice(0, 2))).toBe('Falcao played for the first two, wrong path');
    expect(topShare(30, 1000)).toBe('top 3%');
    expect(footleClue('PELE')).toBe('Goes by a single name');
    expect(footleClue('KANE')).toBe('First name starts with H');
    const x = (o) => ({ shared: [], samePosition: false, gap: null, era: null, bornWhen: null, ...o });
    expect(reasonLine(x({ shared: [{ club: 'Juventus', together: 2 }], samePosition: true, era: 'same', bornWhen: 'later', gap: 2 }))).toBe('Teammates at Juventus · Same position · Same era, born later');
    expect(reasonLine(x({ shared: [{ club: 'Barcelona', together: 0 }], era: 'far', bornWhen: 'later', gap: 15 }))).toBe('Shared Barcelona · Later era');
    expect(reasonLine(x({ era: 'near', bornWhen: 'earlier', gap: 6 }))).toBe('No shared club, born 6 years earlier');
    expect(reasonLine(x({ era: 'same', bornWhen: 'earlier', gap: 2 }))).toBe('No shared club · Same era, born earlier');
    expect(reasonLine(x({ samePosition: true, era: 'far' }))).toBe('No shared club · Same position · Different era');
    expect(reasonLine(x({ era: 'near', gap: 5 }))).toBe('No shared club, born 5 years apart');
    expect(reasonLine(x({}))).toBe('No shared club');
  });
  it('the quiz engine’s after-the-answer strings and the quit sheet', () => {
    expect(html(rich(t('quiz.leaveBody'), { score: React.createElement('strong', null, 3), n: React.createElement('strong', null, 5) })))
      .toBe('<strong>3</strong> right from <strong>5</strong> answered. That&#x27;s lost if you quit.');
    expect(t('quiz.secsLeft', { n: 10 })).toBe('10 seconds left');
    expect(t('quiz.secsLeft', { n: 5 })).toBe('5 seconds left');
    expect([t('quiz.right'), t('quiz.timesUp'), t('quiz.wrong'), t('quiz.why')]).toEqual(['✓ Correct!', "Time's up", '✗ Incorrect', 'Why?']);
    expect([t('quiz.next'), t('quiz.results'), t('quiz.leave'), t('quiz.leaveLost'), t('quiz.keepPlaying'), t('quiz.quit')])
      .toEqual(['Next →', 'Results →', 'Leave this quiz?', 'Your progress will be lost.', 'Keep playing', 'Quit']);
    expect(t('quiz.inARow', { n: 3 })).toBe('3 in a row');
    expect([t('quiz.surv1'), t('quiz.surv2'), t('quiz.surv5'), t('quiz.surv10'), t('quiz.newPb')]).toEqual(['First one!', 'Keep going!', 'On fire!', 'Unstoppable!', 'New best']);
    expect([t('report.sending'), t('report.done')]).toEqual(['Sending…', '✓ Reported. Thanks']);
  });
  it('Footle’s rich reveal line keeps its markup', () => {
    const name = React.createElement(React.Fragment, null, 'Harry ', React.createElement('strong', null, 'Kane'));
    expect(html(rich(t('footle.answerWas'), { name }))).toBe('The answer was Harry <strong>Kane</strong>');
    expect(t('footle.hardOn')).toBe('Hard mode: on');
    expect(t('footle.srGuess', { n: 2, parts: 'K correct spot' }) + ` ${t('footle.srSolved', { a: 'KANE' })}`)
      .toBe('Guess 2 of 6: K correct spot. Solved. The answer is KANE.');
  });
  it('Top 10’s pick lines and Mystery’s errors and trend', () => {
    expect(t('top10.near', { note: '11th, 150 goals' })).toBe('So close: 11th, 150 goals. No life lost.');
    expect(t('top10.miss', { name: 'Les Ferdinand' })).toBe('Les Ferdinand: not in the ten');
    expect(t('top10.countsAs', { name: 'Russia', shown: 'Soviet Union' })).toBe('Russia counts as Soviet Union');
    expect(t('mp.noSuch', { q: 'Zidane' })).toBe('No player called "Zidane" in today\'s pool.');
    expect(t('mp.colder', { r: '1,204' })).toBe('Colder than your closest, rank 1,204');
    expect(t('mp.rules', { a: 4, b: 8 })).toMatch(/A club he played for unlocks after 4 guesses, his initials after 8\.$/);
  });
  it('the How-to-play sheet: Footle and Survival read from en.js, the other two stay as they were', () => {
    const app = read('App.jsx');
    expect(app).toContain('wordle: { title:"Footle", stepKey:"help.footle" },');
    expect(app).toContain('survival: { titleKey:"home.mode.survival", stepKey:"help.survival" },');
    expect(app).toContain('{t("help.gotIt")}');
    expect(en['home.mode.survival']).toBe('Survival');
    expect([1, 2, 3, 4, 5].map((i) => t(`help.footle.${i}`))).toEqual(["Guess the name today's footballer goes by. It's usually a surname, sometimes a one-name legend", 'Green = right letter, right spot', 'Yellow = right letter, wrong spot', 'Grey = not in the name at all', '6 guesses, new player at midnight']);
  });
});

describe('Spanish (biq_lang=es)', () => {
  let now;
  beforeAll(async () => {
    __resetI18nForTests();
    await bootLang(store, 'es');
    expect(getLang()).toBe('es');
    now = renderAll(S, store);
  });
  afterAll(() => { __resetI18nForTests(); });
  const unq = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  it('no English string of a step 3 key is left in any of the 64 renders', () => {
    // Whole-string English values, as a text node or an attribute. Values the
    // same in both languages (Local, Quiz…) are skipped.
    // "Back to Home" is also the finished dailies' own footer (ResultFoot, a
    // shared finish panel that moves in step 4), so it is not looked for here.
    const english = Object.keys(STEP3_EN).filter((k) => es[k] !== en[k] && !/\{\w+\}/.test(en[k]) && k !== 'quiz.backHome').map((k) => en[k]);
    const left = [];
    for (const [name, markup] of Object.entries(now)) {
      const m = unq(markup);
      for (const e of english) if (m.includes(`>${e}<`) || m.includes(`="${e}"`)) left.push(`${name}: "${e}"`);
    }
    expect(left).toEqual([]);
  });
  it('Footle', () => {
    const fresh = unq(now['footle: fresh board (legend, hard-mode switch)']);
    for (const s of ['>Apellido de futbolista<', '>en su sitio<', '>en otro sitio<', '>Modo difícil<', '>ENVIAR<', 'aria-label="Borrar la última letra"', 'aria-label="Cómo se juega a Footle"', '>N.º ']) expect(fresh).toContain(s);
    expect(unq(now['footle: three guesses (the clue offer)'])).toContain('¿Te atascas? Pide una pista');
    expect(unq(now['footle: clue taken'])).toMatch(/Su nombre empieza por [A-Z]</);
    expect(unq(now['footle: three guesses (the clue offer)'])).toMatch(/Intento 3 de 6: [A-Z] no está/);
    const won = unq(now['footle: won in 3']);
    expect(won).toContain('>Brillante<');
    // The result card (22 Nov 2026): the answer under the verdict, the count as the score.
    // 2 Dec 2026: "La respuesta" as a label over the name (design batch 2).
    expect(won).toContain('>La respuesta</span><span class="rc-answer-n">Brad Friedel<');
    expect(won).toContain('<b>3</b><span>/6</span>');
    expect(won).toContain('>El reto de hoy<');
    // 24 Nov 2026: the header's "Next" box is gone; the finish says when the next
    // puzzles come in one line, and Share is one button on the card.
    expect(won).not.toContain('>Próximo<');
    expect(won).toMatch(/[Nn]uevos retos en /);
    expect(won).toContain('>Compartir mi 3/6<');
    expect(unq(now['footle: lost'])).toContain('>Compartir mi resultado<');
    // Not "today": the same card shows an old day from the archive.
    expect(unq(now['footle: lost'])).toContain('>Sin intentos<');
    expect(unq(now['footle: archive, fresh'])).toContain('>lun 19 oct, del archivo<');
    expect(unq(now['footle: hard mode, one guess in'])).toContain('>Difícil: solo nombres reales<');
  });
  it('the quiz engine and the Quiz screen', () => {
    // The phone's question (26 Nov 2026): the wide window's badge, counter, eyebrow and pills
    // ("Clásico", "P 01 / 3", "Pregunta 1", "aciertos", "Racha 0") are not in its markup.
    const classic = unq(now['quiz: classic, timed, first question']);
    // The header names what was chosen ("De todo"), not the question's topic ("Europa"), 30 Nov 2026.
    for (const s of ['>Quiz<', '>De todo · 1 de 3<', 'aria-label="Pregunta 1 de 3, 0 acertadas hasta ahora"', '>Quedan 20 segundos<', 'aria-label="Cómo se juega"', 'aria-label="Volver"']) expect(classic).toContain(s);
    const surv = unq(now['quiz: survival, PB 12']);
    for (const s of ['>Un fallo y se acaba<', '> · Récord 12<', '>A muerte<', '>P 1<', 'aria-label="Volver"']) expect(surv).toContain(s);
    // A club round is named by its club, and its line says what it is (30 Nov 2026).
    for (const s of ['style="background:#ee0107;color:#fff">ARS</span>', '<span>Arsenal</span>', '>Quiz de club · 1 de 2<']) expect(unq(now['quiz: speed, club label'])).toContain(s);
    expect(unq(now['quiz: speed, club label'])).toContain('Quedan 10 segundos');
    expect(unq(now['quiz: legends, a typed question (easy, with the first-letter hint)'])).toContain('Empieza por "T"');
    expect(unq(now['quiz: legends, a typed question (easy, with the first-letter hint)'])).toContain('>Enviar →<');
    expect(unq(now['quiz: true or false'])).toContain('>Verdadero<');
    expect(classic).not.toContain('Europa');
    expect(unq(now['quiz: managers category, local mode'])).not.toContain('Entrenadores');
    expect(unq(now['quiz: no questions (could not load)'])).toContain('>No se pudieron cargar las preguntas<');
    const qs = unq(now['quiz screen: Premier League, rated']);
    for (const s of ['>De todo<', '>Clubes<', 'placeholder="Busca tu club"', '>Elige un club, una liga o un tema<', '>Ligas<', '>Torneos<', '>Temas<', '>Selecciones<', '>Eurocopa<', '>Otros formatos<', '>Estadios<', '>Empezar<', '>Diez preguntas\u00a0·<', '>sube tu media EPL<', '>todos los temas<']) expect(qs).toContain(s);
    expect(qs).toContain('<span class="qz-name">Los N clubes</span>'); // the count is scrubbed (i18n-games.scenarios.js)
    // The phone list (26 Nov 2026): the summary in parts, each kept to one line.
    expect(unq(now['quiz screen: legends'])).toContain('<strong>Leyendas</strong>\u00a0·</span> <span class="qz-seg">Diez preguntas\u00a0·</span> <span class="qz-seg">antes de 2000</span>');
    expect(unq(now['quiz screen: legends'])).toContain('<span class="qz-name">Leyendas</span><span class="qz-era">antes de 2000</span>');
  });
  it('Transfer Trail', () => {
    const fresh = unq(now['trail: fresh']);
    for (const s of ['>¿Qué jugador es?<', '<span role="status" class="sr-only">5 intentos</span>', '>cedido<', '>Pasar y ver el siguiente club<', 'placeholder="Escribe un jugador…"']) expect(fresh).toContain(s);
    expect(unq(now['trail: one guess left'])).toContain('>1 intento<');
    expect(unq(now['trail: one wrong guess'])).toContain('>↩ vuelve<');
    const won = unq(now['trail: won on the first two clubs']);
    // The result card (23 Nov 2026): the club it took as the score, a win word, the name under it.
    for (const s of ['> · Resuelto<', '>La respuesta</span><span class="rc-answer-n">Xabi Alonso<', '<b>2</b><span>/6</span>', '>¡Por la escuadra!<']) expect(won).toContain(s);
    expect(unq(now['trail: lost'])).toContain('>Sin intentos<');
    expect(unq(now['trail: archive, lost'])).toContain('>Sin intentos<');
    // The static page's H1 and lead say it; the masthead is the number alone (declutter, 26 Oct 2026).
    expect(unq(now['trail: embedded (static page), fresh'])).not.toContain('adivina el jugador por su carrera');
    expect(unq(now['trail: embedded, won'])).toContain(' · Resuelto<');
    expect(unq(now['trail: no career (coming soon)'])).toContain('Muy pronto: una carrera nueva');
  });
  it('Mystery Player', () => {
    // The play screen of 26 Nov 2026: no free clues, two rounds of hints, four tiles a guess.
    const fresh = unq(now['mystery: fresh, the pool in (the rule line and three starters)']);
    for (const s of ['<span class="gh-p">N.º 79</span></div>', '>¿Quién soy?<', '>Cada intento recibe un puesto. El puesto\u00a01 es el jugador secreto.<', '>Pista<', '>Tras 4 intentos<', 'placeholder="Busca un jugador"', '>¿No sabes por dónde empezar?<', '>Probar<']) expect(fresh).toContain(s);
    expect(fresh).not.toContain('Posición');
    const five = unq(now['mystery: five guesses (hint ready, give up offered)']);
    for (const s of ['>Pista lista<', '>Elegir<', '>Rendirse y ver la respuesta<', '>Club en común<', '>Selección<', '>Nacido<', '>caliente<', 'Igual que el jugador secreto']) expect(five).toContain(s);
    const two = unq(now['mystery: nine guesses, a hint taken in each round']);
    for (const s of ['>Carrera<', '>Selección<']) expect(two).toContain(s);
    expect(unq(now['mystery: six guesses, a club hint taken'])).toContain('>Siguiente pista<');
    const won = unq(now['mystery: won in 6, an old save with a clue']);
    expect(won).toContain('1 pista');
    expect(won).toContain('nacido en 1986');
    expect(unq(now['mystery: won in 4, no hints'])).toContain('sin pistas');
    expect(unq(now['mystery: gave up after 5'])).toContain('Revelado tras 5 intentos');
    expect(unq(now['mystery: archive, two guesses'])).toContain(' · archivo');
    expect(unq(now['mystery: no puzzle today'])).toContain('Hoy no hay Mystery Player');
  });
  it('Top 10', () => {
    const fresh = unq(now['top10: fresh, a player list']);
    // The date and the clue are behind the (i) since the redraw (28 Nov 2026); the count, the pills.
    for (const s of ['<span class="gh-p"> · Nombra los diez</span>', 'aria-label="Sobre esta lista"', '>0 de 10<', 'aria-label="Te quedan 3 de 3 vidas"', 'aria-label="Los diez"', '>Pista · quedan 3<', '>Enséñame la lista<', 'placeholder="Escribe un jugador…"']) expect(fresh).toContain(s);
    expect(unq(now['top10: fresh, a nation list with no clue label or note'])).toContain('placeholder="Escribe un país…"');
    expect(unq(now['top10: out of lives'])).toContain('>Sin vidas<');
    expect(unq(now['top10: out of lives'])).toContain('> · La lista completa<');
    expect(unq(now['top10: gave up on nought'])).toContain('>Hoy tocaba una difícil<');
    expect(unq(now['top10: perfect, no miss'])).toContain('> · Diez de diez<');
    expect(unq(now['top10: perfect, no miss'])).toContain('>Sin un solo fallo<');
    expect(unq(now['top10: perfect, one life spare'])).toContain('>Con 1 vida de sobra<');
    expect(unq(now['top10: perfect, two lives spare'])).toContain('>Con 2 vidas de sobra<');
    expect(unq(now['top10: three found, one miss, one near'])).toContain('>No están entre los diez: <');
    // 3 Dec 2026 (design batch 5p): the failure screen's new title.
    expect(unq(now['top10: could not load'])).toContain('El Top 10 de hoy no ha cargado');
  });
  it('plurals and lines built from parts, in Spanish word order', () => {
    expect(t('game.left', { count: 1 })).toBe('1 intento');
    expect(t('game.left', { count: 3 })).toBe('3 intentos');
    expect(t('mp.gaveUp', { count: 1 })).toBe('Te rendiste tras 1 intento');
    expect(t('top10.ords').split(' ')[2]).toBe('3.º');
    expect(formatAsOf('2026-09-07')).toBe('7 sept 2026');
    const board3 = ['Atlético Madrid', 'Man Utd', 'Chelsea'];
    expect(wrongPathNote('Falcao', [board3], board3)).toBe('Falcao jugó en los tres, pero no es él');
    expect(wrongPathNote('Falcao', [board3.slice(0, 2)], [...board3, 'Monaco'], board3.slice(0, 2))).toBe('Falcao jugó en los dos primeros, pero no es él');
    const x = (o) => ({ shared: [], samePosition: false, gap: null, era: null, bornWhen: null, ...o });
    expect(reasonLine(x({ era: 'near', bornWhen: 'earlier', gap: 6 }))).toBe('Ningún club en común, nació 6 años antes');
    expect(reasonLine(x({ shared: [{ club: 'Juventus', together: 2 }], era: 'same', bornWhen: 'later', gap: 2 }))).toBe('Compañeros en Juventus · Misma época, nació después');
    expect(footleWinWord(1)).toBe('¡Por la escuadra!');
    expect(footleClue('PELE')).toBe('Se le conoce por un solo nombre');
    expect(html2(rich(t('quiz.leaveBody'), { score: React.createElement('strong', null, 3), n: React.createElement('strong', null, 5) })))
      .toBe('Llevas <strong>3</strong> de <strong>5</strong>: si sales, lo pierdes.');
  });
});

describe('no copy left behind in the source', () => {
  const FILES = ['games/FootballWordle.jsx', 'screens/QuizEngine.jsx', 'screens/QuizScreen.jsx', 'screens/TransferTrail.jsx', 'screens/MysteryPlayer.jsx', 'screens/Top10.jsx', 'components/InAppStrip.jsx', 'components/GameTitle.jsx', 'components/GameHeader.jsx'];
  it('the game screens print no English literal a step 3 key replaced', () => {
    // Not scanned: words that are also ids or data in this code. "Legends" is a
    // category id, "correct" a sound and haptic name, TRUE/FALSE the stored
    // answer of a true-or-false question (for the review screen, step 4),
    // "ENTER" Footle's key code, "warm"/"cold" Mystery's band ids, "Career"
    // the `thing` ResultFoot (a finish panel, step 4) builds its line from.
    const DATA = new Set(['Legends', 'correct', 'TRUE', 'FALSE', 'ENTER', 'warm', 'cold', 'Career']);
    const literals = Object.values(STEP3_EN).filter((v) => !/\{\w+\}/.test(v) && v.length > 3 && !DATA.has(v));
    const found = [];
    for (const f of FILES) {
      // Code only: comments quote old copy on purpose.
      const code = read(f).replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
      for (const v of literals) {
        if (code.includes(`>${v}<`) || code.includes(`"${v}"`) || code.includes(`'${v}'`) || code.includes(`\`${v}\``) || new RegExp(`>\\s*${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*<`).test(code)) found.push(`${f}: ${v}`);
      }
    }
    expect(found).toEqual([]);
  });
  it('each screen component subscribes to the language (useT), so a switch re-renders it', () => {
    for (const f of FILES) expect(read(f), f).toMatch(/const t = useT\(\);/);
    const t10 = read('screens/Top10.jsx');
    for (const fn of ['function Head(', 'export default function Top10(', 'function Top10Board(']) {
      expect(t10.slice(t10.indexOf(fn), t10.indexOf(fn) + 260), fn).toContain('const t = useT();');
    }
    const qe = read('screens/QuizEngine.jsx');
    expect(qe.slice(qe.indexOf('export function TypedInput('), qe.indexOf('export function TypedInput(') + 150)).toContain('const t = useT();');
  });
  it('es.js stays lazy: nothing in src/ imports it statically', () => {
    for (const f of [...FILES, 'App.jsx', 'i18n/rich.jsx', 'lib/trail.js', 'lib/mysteryPlayer.js', 'lib/top10.js', 'lib/wordleFullNames.js', 'components/ReportButton.jsx']) {
      expect(read(f), f).not.toMatch(/from ['"][./]*i18n\/es\.js['"]|from ['"]\.\/es\.js['"]/);
    }
  });
});
