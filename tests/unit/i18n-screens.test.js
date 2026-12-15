// INTENDED CHANGE, 15 Dec 2026 (Alex, on the story slides: "can we make our logos like this in the app
// too? ... especially the footle one looks cleaner"): Footle's mode icon is a bare F in the mode colour
// (<b class="mode-fg">) instead of a solid green .fh-tile inside the tinted well. The golden was
// rewritten by a script that first proved it re-serialises the old file byte for byte, then made only
// that one replacement; every other byte is unchanged and the tests pass on the new render.
// i18n step 4: every user-visible string on the finish panels (DailyDone,
// ResultFoot, ChallengeBanner), the results screens, the answer review, the
// History tab, Profile, Settings and Onboarding goes through t()
// (src/i18n/en.js), with Spanish in es.js.
//
//   • ENGLISH IS BYTE-IDENTICAL. Each surface is rendered in the states listed
//     in i18n-screens.scenarios.js and compared with i18n-screens.golden.json:
//     the markup the same scenarios produced on main before step 4 (12708880).
//     Do not regenerate the golden to make this pass: a diff here IS an
//     English regression. (The five "challenge banner" entries were replaced
//     on purpose on 18 Nov 2026, twice: when the floating pill became the
//     header's second line, and when that line became a chip. ChallengeBanner.jsx
//     says why. Nothing else was touched.)
//     (Three finish-panel entries were replaced on purpose on 21 Nov 2026, when
//     the reminder's unlabelled bell became a labelled button under the streak
//     row for a player's first days: "dd: footle won in 3, everything on,
//     loading" and the two Daily 7 results. DailyDone.jsx says why. The only
//     difference in each is that button.)
// INTENDED CHANGE, 3 Dec 2026 (the Needs work Play pill reaches 4.5 to 1 on its own tinted fill; cloud
// review: Records' teal read 3.9). Eleven "profile: ..." entries were replaced, and only those: each
// drew the Needs work row, whose inline --mode and --mode-rgb are now inkOn(colour, card, 4.5, 0.16)
// where they were inkOn(colour). The rule: each old pair is swapped for the new one (one per entry), a
// map computed from the area colours. The golden re-serialises byte for byte (indent 2, plain UTF-8).
// INTENDED CHANGE, 3 Dec 2026 (round 8, P7: from 1024 up the Profile is the phone's page in two
// columns; Alex: "yeah better but we can still do even better again i think"). Seventeen entries were
// replaced, and only those: every "profile: ..." entry. The golden was proven to re-serialise byte for
// byte first, the new render was dumped with a temporary copy of this test (79 of 96 entries
// byte-identical), and each of the seventeen, rewritten by one rule, equals its new render byte for byte.
// The rule: three blocks the wide window drew for itself are cut whole, each a div with its own closing
// tag: <div class="pd-left"> (the rating card and league grid, 17 entries), <div class="profile-col-right">
// (the scouting report and Share, 17) and, for a signed-in player, <div class="profile-col-below
// pd-wide-only"> (the full journey, the friends block and leaderboard, the second badge grid, 14).
// Nothing a phone shows moved. Script: r8c-golden.py in the round 8 scratchpad.
// INTENDED CHANGE, 3 Dec 2026 (round 8, P7 put on R8-A's guest kit): a not-signed-in player's page has
// no block under the column any more (it was hidden on a phone, and from 1024 up the kit splits in two
// columns of its own). Three entries were replaced, and only those: "profile: guest, first visit (the
// example card)", "profile: guest, 4 answered, example dismissed" and "profile: anonymous invite
// player, rated". The golden was proven to re-serialise byte for byte first, the new render was dumped
// with a temporary copy of this test (93 of 96 entries byte-identical), and each of the three, rewritten
// by one rule, equals its new render byte for byte. The rule: <div class="profile-col-below"> is cut
// whole, with its own closing tag. Script: r8ac-golden2.py in the round 8 scratchpad.
// INTENDED CHANGE, 3 Dec 2026 (the results card: marks with a shape and a new best told on the card,
// design batch 3; Alex, 11:41 Oslo: "Yes, build them"). Five entries were replaced, and only those: the
// four "results: ..." entries that draw the card's marks or its best line, and "results: daily 7 on 5,
// the panel". The golden was proven to re-serialise byte for byte first, the new render was dumped with a
// temporary copy of this test (91 of 96 entries byte-identical, the five "hot streak: ..." entries among
// them), and each of the five, rewritten by one rule, equals its new render byte for byte. The rule: the
// marks' row is role="group" where it was role="img" (same label); each mark gains role="img" and
// aria-label="Question N: right" or "wrong" (N its place in the row, right when it is "is-in"); and
// "<strong>Personal best</strong>" (with " — was N", then " · " before the run) becomes
// "<strong class="rc-best">New personal best</strong>" with the run straight after it.
// Script: ball-iq-audit/2026-12-03/hotstreak-build/how/golden.py.
// INTENDED CHANGE, 3 Dec 2026 (the first screen, round 2: the Quiz's tiles and reveal inside today's
// composition; Alex approved the drawings at 14:17 Oslo). Three entries were replaced, and only those:
// the three "onboarding: ..." entries. The golden was proven to re-serialise byte for byte first, the
// new render was dumped with a temporary copy of this test (93 of 96 entries byte-identical), and each
// of the three, rewritten by one rule, equals its new render byte for byte. The rule: the wrap gains
// "is-sample"; the title and the question lose their inline margins (app.css sets the same ones); each
// tile holds a key well (its letter A to D, or lucide Check 18 / X 16 on the reveal) and its name in a
// span where the typed " ✓" / " ✗" spans were, an untouched tile after a tap is "is-dim", and disabled
// becomes aria-disabled="true"; the verdict gains role="status" aria-live="polite" and loses
// "is-correct" and its tick disc. Script: ball-iq-audit/2026-12-03/onboarding2-build/how/golden.py,
// rule screen_round2.
// INTENDED CHANGE, 3 Dec 2026 (the first screen's verdict loses its dash; Alex approved the round 2 first
// screen at 14:17 Oslo). Two entries were replaced, and only those: "onboarding: answered right" and
// "onboarding: answered wrong". The golden was proven to re-serialise byte for byte first, the new render
// was dumped with a temporary copy of this test, every other entry was byte-identical, and each of the two,
// rewritten by one rule, equals its new render byte for byte. The rule: "Nice — you’re a natural" becomes
// "Nice, you’re a natural", and "It&#x27;s Cristiano Ronaldo — the all-time record holder. You&#x27;ll pick
// these up fast!" becomes "It’s Cristiano Ronaldo, the all-time record holder. You’ll pick these up fast!"
// (no dash, curly apostrophes). Script: ball-iq-audit/2026-12-03/onboarding2-build/how/golden.py, rule copy_no_dash.
// INTENDED CHANGE, 3 Dec 2026 (round 7: "mates", never "friends", in English, the wide Profile
// included). Nineteen entries moved (fifteen "profile: ..." and four "settings: ..."), 77 did not.
// The golden was proven to re-serialise byte for byte; each of the 96 old entries was rewritten by
// one rule (every English line that said friend or friends, HTML escaped, is the same line saying
// mate or mates: "Your friends" is "Your mates", "Friends leaderboard" is "Mates leaderboard",
// "Find a friend by username…" is "Find a mate by username…", and so on; "Friend profile" is
// "Mate's profile" and "these players as a friend" is "these players as mates"), and this test holds
// them all to the new render byte for byte. Class names (friends-row and the like) are not words.
// INTENDED CHANGE, 3 Dec 2026 (round 7, the scouting report's Play is 44 tall to the thumb): one
// entry was replaced, and only that one: "profile: anonymous invite player, rated". The golden was
// proven to re-serialise byte for byte, and each of the 96 old entries, rewritten by one rule, equals
// its new render byte for byte (95 unchanged). The rule: the button whose aria-label is "Play a ...
// quiz" and whose style starts margin-left:6px gains class="hit44" before its aria-label.
// INTENDED CHANGE, 3 Dec 2026 (round 7, the blocked Daily reminders switch): a switch that cannot
// be used is drawn off with a lined track and a grey knob, not the live switch at 0.4; the row keeps
// its line clear of the switch; the blocked lines lose their dash. Four entries were replaced, and
// only those: the four "settings: ..." entries with a Daily reminders row. The golden was proven to
// re-serialise byte for byte, and each of the 96 old entries, rewritten by one rule, equals its new
// render byte for byte (92 unchanged). The rule: the row's class settings-row is settings-row
// sr-remind; "Blocked — open" is "Blocked. Open" and "Blocked — allow" is "Blocked. Allow"; the
// disabled switch loses style="opacity:0.4;cursor:default" and gains aria-checked="false" (it had
// none, as its value was undefined).
// INTENDED CHANGE, 3 Dec 2026 (round 7, the card's labels at 320): the Ball IQ card without the kit
// (a mate's card, the invite-link player's card) reads three variables with today's values as their
// fallbacks. Eight entries were replaced, and only those: "profile: anonymous invite player, rated"
// and the seven "friend: ..." entries. The golden was proven to re-serialise byte for byte, and each
// of the 96 old entries, rewritten by one rule, equals its new render byte for byte (88 unchanged).
// The rule: padding:22px 20px 18px is padding:22px var(--bq-face-pad, 20px) 18px; the ratings grid's
// column-gap:20px is column-gap:var(--bq-face-gap, 20px); each rating row's gap:9px (before
// height:42px) is gap:var(--bq-face-rg, 9px). The same 20, 20 and 9 unless app.css brings them in
// under 360 wide.
// INTENDED CHANGE, 3 Dec 2026: the Footle review screen (PuzzleReviewScreen) is deleted. No tap had
// reached it since Home's Footle card left on 6 Sept 2026; Alex: "delete it, we already have a result
// screen". Its five entries ("review: footle ...") are removed and no other entry changed.
// INTENDED CHANGE, 2 Dec 2026 (Profile: no badge under Next up; Alex: "why do we have the survivor stuff
// at all there"). Eleven entries were replaced, and only those: every signed-in "profile: ..." entry.
// One rule rewrote each, and the new render matched it byte for byte: the one Next up row styled
// --mode:#FF9B5A (the nearest badge) is gone. Nothing else in any entry changed.
// INTENDED CHANGE, 30 Nov 2026 (the app's plain fixes, 3: tap areas). Eleven entries were replaced,
// and only those: the eleven "results: ..." entries that end on the filled "Back to Home" pill. The
// new render was dumped with a temporary copy of this test, 90 of 101 entries were byte-identical,
// and a script that first proved it re-serialises the old file byte for byte rewrote each of the
// eleven by one rule and matched the new render byte for byte: the pill has the class "rf-pill"
// (dailyDone.css lays an invisible 44 over the 40).
// INTENDED CHANGE, 30 Nov 2026 (the app's plain fixes, 5: one back arrow). 44 entries were replaced,
// and only those: every entry that draws a back button. The new render was
// dumped with a temporary copy of this test, 57 of 101 entries were byte-identical, and a script
// that first proved it re-serialises the old file byte for byte rewrote each of them by one rule and
// matched the new render byte for byte: the typed arrow between a button's tags is the shared icon
// (components/BackArrow.jsx: lucide's arrow-left, 18, stroke 2.25, aria-hidden).
// INTENDED CHANGE, 26 Nov 2026 (the History tab on a PHONE; Alex, on its drawing: "Yes, build it").
// Six entries were replaced, and only those: the six "history: ..." entries. The new render was dumped
// with a temporary copy of this test; 95 of 101 entries were byte-identical. For each of the six a
// script (ball-iq-audit/2026-11-25/history/built/how/golden.py) cut the old and the new entry at the
// same two landmarks, the phone column's opening tag and <div class="daily-desktop"> (each asserted to
// be there exactly once), and proved: (1) everything before the phone column is byte-identical; (2)
// everything from <div class="daily-desktop"> to the end, the wide window's whole layout with its own
// streak card gate, its table and its "This week" card, is byte-identical; (3) so only the phone
// column differs. There the outlined countdown pill is plain text on the title's line, the streak
// card is always drawn (it was gated on a played day) with "2 weeks ago" and "Today" under its
// squares and a grey line of its own, and the days are ONE card whose first row is Today: a play
// button for each game not finished, the result for each that is. Scores are plain numbers (they
// were chips), yesterday's open games are bare arrows (they were "Play" pills), a run of days off is
// a line inside the card, a new player gets the Today row and "Each day you play gets a row here"
// where the "No days yet" card stood, and the repair, day-complete and shields blocks are plain
// cards with lucide icons where there were outlined boxes and three system glyphs.
// tests/unit/history-tab.test.js holds what the new column shows.
// INTENDED CHANGE, 26 Nov 2026, later (History on a phone, the SIXTH drawing; Alex, of the first
// build: "it does not pass the eye test", and of the sixth drawing: "Yes, build it"). The six
// "history: ..." entries were replaced again, and only those. The new render was dumped with a
// temporary copy of this test; 95 of 101 entries were byte-identical. For each of the six the same
// script (now ball-iq-audit/2026-11-26/history-6/built/how/golden.py) cut the old and the new entry
// at the phone column's opening tag and at <div class="daily-desktop"> (each asserted to be there
// exactly once) and proved everything before the phone column and everything from
// <div class="daily-desktop"> to the end byte-identical: the wide window did not move, its
// day-complete block included. Inside the phone column: (1) the title and the countdown are one
// block (.hs-top: "History" over the countdown's one line) with the gear tile, and a signed-in
// player's bell, on the same row, where the title and the countdown shared a line of their own (the
// scenarios pass showSettings as the app's shell does; "two weeks with gaps" also passes the bell,
// "streak broke, yesterday all done" is the browser tab, with no tiles); (2) there is NO
// day-complete card in any entry (two had one: "Clean sweep" and "Today's done" with Survival);
// (3) the label is alone on its line and the four games head their columns inside the card, each as
// an image with the game's name where there were four coloured words; (4) a day is one line
// ("Today", "Yesterday", "Sun" and "Oct 18" as two words of one label) where it was a name over a
// date; (5) a solved Footle, Transfer Trail or Mystery Player is a tick and never a number, and a
// Daily 7 or Top 10 score is the number with its "/7" or "/10" as a second element, no inline
// colour on either; (6) the dates of a run of days off are words for a screen reader only
// (.sr-only) where they were a label on the line's own div, and the countdown carries no label of
// its own (its words are the sentence). The row sentences a screen reader gets are unchanged.
//   • Every key step 4 added is pinned to its exact English
//     (i18n-screens.keys.js), and the tables the game keeps in English for
//     its share texts (levels, tiers, badges, verdicts …) must agree with them.
//   • Spanish renders with biq_lang=es, with no step 4 English left.
// INTENDED CHANGE, 25 Nov 2026 (the SIGNED-IN Profile on a phone; Alex, on its drawing: "Yes, build it").
// Eleven entries were replaced, and only those: the eleven signed-in Profile entries (every "profile: ..."
// that is not a guest's or the invite-link player's). The new render was dumped with a temporary copy of
// this test; 87 of 98 entries were byte-identical, among them the three not-signed-in Profile entries and
// every friend entry (the shared card component gained a `kit` switch, which only the signed-in phone
// column turns on). For each of the eleven a script cut the old and the new entry at the same two
// landmarks (<div class="profile-mobile-identity"> and <div class="profile-col-right">, each asserted to
// be there exactly once) and proved: (1) everything before the phone column is byte-identical (the wide
// window's header, rating card and league grid); (2) everything after it (the wide window's scouting card
// and Share, the ladder in full, the friends block, the badge grid and whichever sheet the scenario has
// open) is byte-identical once " pd-wide-only" is taken off the class of the column under the two, where
// it appears exactly once; (3) so only the phone column differs. There the card is set in the screen's
// sizes with the rank and the kind of player on one line and "Share my card" inside it, and under it are
// the Mates card, Next up and one Badges row where the Share bar, the scouting report (or the "No stats
// yet" box) stood. Three entries were ADDED, for the screens behind that column's rows: "profile: signed
// in, the ladder at the top rank", "profile: signed in, the badge wall open on a badge" and "profile:
// signed in, the mates screen with requests and a search" (101 entries in all). The scenarios' state keys
// moved with the code: FriendsSection's state is the useFriends hook's now, in the same order
// ("useFriends:3" where "FriendsSection:3" was), with `loaded` added last (7), and ProfileScreenImpl has
// one more, `sub` (10), after the ten that were there. tests/unit/profile-signed-in.test.js holds what
// the new column shows.
// INTENDED CHANGE, 25 Nov 2026, later (the follow-up to that screen). Thirteen entries were replaced,
// and only those: every signed-in Profile entry but the ladder. The new render was dumped with a
// temporary copy of this test; 88 of 101 entries were byte-identical, and in each of the thirteen
// everything outside the phone column (cut at the same two landmarks as before) is byte-identical,
// proven by script; the wide window's badge grid keeps its twelve tiles. Inside the phone column
// exactly these moved: (1) in the eleven entries that show the card, one inline value on the league
// row's arrow (margin-left:5px is margin-left:var(--bq-chev, 5px), the same 5px unless the stylesheet
// brings it in at 320 wide for "BUNDESLIGA"); (2) the Badges row counts the badges that can be won
// ("4 of 11" where it read "4 of 12": Globetrotter has no rule in computeBadges); (3) the badge wall
// has eleven tiles and its heading says "4 of 11"; (4) the mates screen's field and heading say
// "Find a mate by username…" and "Your mates" where they said friend and friends.
// INTENDED CHANGE, 25 Nov 2026, later still (the card's ground on that screen is the drawing's).
// Eleven entries were replaced, and only those: the signed-in Profile entries that show the card
// (not the ladder, the badge wall or the mates screen). The new render was dumped with a temporary
// copy of this test; 90 of 101 entries were byte-identical, every friend entry and the invite-link
// player's card among them; in each of the eleven everything outside the phone column is
// byte-identical, proven by script. Inside it exactly this moved, on the card's own box: its
// background is one radial light in the tier's colour over #08080E where it was the tier's old
// gradient, its 1.5px border is a 1.5px line inside the edge (border:0 and an inset box-shadow where
// there was a border and a shadow under the card), and the two layers that drew the corner glow and
// the corner-to-corner sweep are not rendered.
// INTENDED CHANGE, 25 Nov 2026 (the Profile of a player who is NOT signed in; Alex: "good, build when
// ready please"). Three entries were replaced, and only those: "profile: guest, first visit (the
// example card)", "profile: guest, 4 answered, example dismissed" and "profile: anonymous invite
// player, rated". The new render was dumped with a temporary copy of this test; 95 of 98 entries were
// byte-identical, every signed-in Profile entry among them (that screen is not approved and must not
// move). For each of the three a script cut the OLD entry at its own landmarks (each asserted to be
// there exactly once) and rebuilt the new one from the old entry's own bytes with only these regions
// swapped for the new render's, byte for byte equal to the new render: (1) first visit: the EXAMPLE
// pop-up, the "No stats yet" box, the journey ladder and the empty badge grid are gone, the "?" card
// is the card in gold and not yet unlocked ("10 answers to unlock your card", ten empty segments), and
// the framed "Saved on this phone only" row is a row for today's Daily 7, the solid "Create free
// account" and its line; (2) four answers: the same card with four segments lit and "6 answers", the
// row is the started Footle ("Continue"), and the Share row carries the class gp-quiet, with the
// scouting report, journey and badges untouched; (3) the invite-link player, rated: on the real card
// the green default face with its pencil is a shirt in a ring, the "Save this account" row is the
// button ("Save my account") and its line, and the Share row carries gp-quiet; nothing else. The two
// guest scenarios gained an `openDailies` prop (i18n-screens.scenarios.js), which only this state reads.
// INTENDED CHANGE, 25 Nov 2026 (the ordinary quiz ends on the result card; Alex chose variant B of
// the drawn rounds and said "Yeah go ahead"). Eight entries were replaced, and only those: the eight
// results that are not a Daily 7 ("results: classic 7/10, new best over 5, footle open", "results:
// classic 3/10, daily open (the daily is the primary), one more to rate", "results: legends 10/10,
// footle done, just rated", "results: chaos 5/10, rated and moved", "results: chaos 2/10, rating
// held", "results: survival 0 (first-question death)", "results: survival 12, new best over 8",
// "results: speed 4/10 with a winner"). The new render was dumped with a temporary copy of this
// test; 90 of 98 entries were byte-identical. For each of the eight a script took the OLD entry's
// phone layout apart (each part asserted to be there exactly once) and rebuilt the new one from the
// old entry's own content, byte for byte equal to the new render, with the wide-screen card after
// it untouched: (1) the arrow in the corner is the arrow alone in the finish header's row; (2) the
// text header ("Final score" or the quiz's name, the 88px number, the tagline, the best run, the
// personal best, the XP) is the result card: the game named on its top line (with a club's name
// after it), the number (no "/N" on a Survival run), the old tagline as the verdict ("in a row" /
// "Run over" on Survival), the XP under it, the ten marks where the answers on hand add up to the
// score (read off the wide-screen card's own dots), the personal best and best run as the line
// under them, and one Share button ("Share my N/10"; "Share my result" at 30 percent or under and
// on Survival); (3) a winner's line is carried over whole; (4) the outlined rating box is one
// caption line with the old box's own words and numbers, without the spaced "Ball IQ" label (a
// rating that moved keeps "Ball IQ" as plain words); (5) the buttons are one list: a daily not yet
// played with Play, then "Play again" / "Go again". Two differ from the old primary on purpose:
// with the Daily 7 and a started Footle both open, Footle leads (it is played more), and a Survival
// death on the first question, which offered no daily, offers one second; (6) "Back to Home" is the
// filled pill, the missed list is carried over whole, and the pill follows it again.
// INTENDED CHANGE, 25 Nov 2026 (Share is one button that sends one message; Alex: "Yes, build it"): on
// the classic finish panel of a game with a puzzle link (Footle, Transfer Trail, Top 10) the solid
// "Send it to a mate", the line under it and the quiet "Just share my result" are ONE solid Share.
// Eleven entries were replaced, and only those (every "dd: ..." panel of those three games): the new
// render was dumped with a temporary copy of this test, 87 of 98 entries were byte-identical, and each
// of the eleven equals, byte for byte, its old entry with these edits made by script: (1) in the seven
// with no mate's challenge waiting, <button class="dd-share">lucide-swords, " Send it to a mate"
// </button><p class="dd-share-note">They get the same puzzle and try to beat you.</p> becomes <button
// class="dd-share" aria-label="Share your result">lucide-share, " Share result"</button>, the very
// markup the Mystery panel's button has; (2) in all eleven the quiet button under it is gone
// (<button class="dd-share-alt">: "Just share my result", "Shared" in "dd: shared, no label", and
// "Share result" in the four where a mate's challenge waits, whose solid "Send it back" is untouched);
// (3) in six of them the row that held it (<div class="dd-share-alts">) held nothing else and is gone
// too. The Daily 7 and Mystery panels, which never had a second way, are byte-identical.
// INTENDED CHANGE, 25 Nov 2026 (the missed list is one card per question): on a finish, "N you missed"
// was one outlined box of rows; each miss is now its own card (components/WrongAnswersReview.jsx says
// why). Four entries were replaced, and only those (the four results with a missed list: "results:
// classic 7/10, new best over 5, footle open", "results: classic 3/10, daily open (the daily is the
// primary), one more to rate", "results: survival 12, new best over 8" and "results: daily 7 on 5,
// the panel"): the new render was dumped with a temporary copy of this test, 94 of 98 entries were
// byte-identical, and each of the four equals, byte for byte, its old entry with the two lists in it
// (phone and wide screen) rebuilt by script from their own pieces. The rules: <div class="wrong-review">
// becomes <div class="wm-list">; each row (number, question, right answer, "Your answer: …" when there
// was one, explanation when there was one, flag) becomes a card of the same pieces in a new order
// (<span class="wm-n">Question N</span> and the flag on one line, the question, the right answer after
// lucide's tick, the player's answer after lucide's cross, the explanation); the flag's button is
// unchanged but for its inline box (36 by 36 with margin -6px -8px 0 0 and a 10px corner becomes 44 by
// 44 with margin -12px -12px -12px 0 and a 12px corner). N is the question's own number where the
// scenario's answers add up with its list (the Daily 7: 6 and 7) and the list's own count where they
// do not (the other three). The heading and everything outside the lists are untouched, and the three
// "review: daily 7 ..." entries, whose rows share the old class names, are byte-identical.
// INTENDED CHANGE, 25 Nov 2026 (a way out at the bottom): a Daily 7 with questions missed ends on a
// second "Back to Home" pill under the last missed question. One entry was replaced, and only that
// one ("results: daily 7 on 5, the panel", the only Daily 7 result here whose phone layout has a
// missed list): the new render was dumped with a temporary copy of this test, 97 of 98 entries were
// byte-identical, and the one differs by exactly the first pill's own markup repeated at the end of
// the phone layout, proven by inserting it into the old entry by script and comparing byte for byte.
// The wide-screen card is untouched.
// INTENDED CHANGE, 25 Nov 2026 (the reminder goes quiet): on the two card finishes the reminder asked
// for in words is a quiet line with a small "Turn on" pill, not a wide yellow button. Two entries
// were replaced, and only those ("results: daily 7 on 5, the panel" and "results: daily 7 on 7", the
// two that show the ask): the new render was dumped with a temporary copy of this test, 96 of 98
// entries were byte-identical, and in each of the two the only difference is that one element, proven
// by making the edit to the old entry by script (<button class="dd-remind" title=T>bell, WORDS</button>
// becomes <div class="dd-line is-ask"><span>WORDS</span><button class="dd-pill" aria-label="Turn on a
// daily reminder at 19:00" title=T>Turn on</button></div>) and comparing byte for byte. The classic
// panel's yellow button (Transfer Trail, Top 10: "dd: footle won in 3, everything on, loading") is
// untouched. The same day's flame-first streak chip changed no entry.
// (24 Nov 2026, after the independent review of the finishes: in the three "results: daily 7" entries the
// streak chip gained a wrapper, <span class="dd-stk-slot">, so the chip can give way to the day in a tight
// header. Proven by script to be the only difference; the other 95 entries are byte-identical.)
// INTENDED CHANGE, 24 Nov 2026 (round two of the finishes): the Daily 7 ends on the layout Footle
// has (Alex chose one drawing for both). The three "results: daily 7 ..." entries were replaced,
// and only those: the new render was dumped with a temporary copy of this test and 95 of 98
// entries were byte-identical. For each of the three, the phone layout of the OLD entry was taken
// apart by script into its pieces (the date, the streak and its shields, the card, the countdown,
// the next game, the reminder, the missed list) and the new phone layout was built from those
// pieces by the rules of the change; the result equals the new render byte for byte. The rules:
// the lone back arrow is a header (back, "Daily 7" with its day, "7 questions", the streak chip);
// the card loses its top line and gains the Share button ("Share my 5/7"; "Share my result" on a
// 1) and is otherwise unchanged, its XP included; the framed panel with its solid "Share result"
// is one caption ("Today 3 of 4", the countdown) and one list row ending in Play, with the
// reminder button under the list; Back to Home is the filled pill and comes before the missed
// list. The wide-screen card after the phone layout is byte-identical in all three.
// INTENDED CHANGE, 24 Nov 2026 (the grade fixes): the day's dashes on a finish panel fill from
// the left in one colour (one finished Daily 7 lit the SECOND dash and read "step 2 of 4"). Nine
// entries were replaced, and only those (every panel that draws the bar: the seven "dd: ..." game
// panels with a day and the two "results: daily 7 ..."): the new render was dumped with a
// temporary copy of this test, 89 of 98 entries were byte-identical, and in each of the nine the
// only difference is inside .dd-day-bar, proven by making the edit to the old entry by hand (each
// dash loses its inline --dd-c, and the lit dashes come first, a lost one last of the lit).
// INTENDED CHANGE, 24 Nov 2026 (later): the Daily 7's XP is on its result card, in yellow under
// the verdict. The three "results: daily 7 ..." entries were replaced, and only those: the new
// render was dumped with a temporary copy of this test and 95 of 98 entries were byte-identical.
// In each of the three, exactly four things differ, proven by making those four edits to the old
// entry by hand and comparing: the card's hero carries "is-foot"; the sentence under the verdict
// (.rc-sub) is the XP (.rc-xp); that sentence is the line under the marks (.rc-note; none of the
// three had a line of its own); and the streak row under the card no longer repeats the XP
// (.dd-trow and .dd-xp are gone, the title stands alone). The marks' new colours are stylesheet
// only and change no markup.
// INTENDED CHANGE, 24 Nov 2026: Stump a mate is no longer offered on a finish screen (26 shares and
// 2 answers since September; Alex: "let us maybe just scrap that idea"). Five entries lost exactly
// that button and nothing else, proven by deleting the button from the old golden: the Footle panel
// with everything on, the Daily 7 panel, and the classic 7/10, classic 3/10 and survival results.
// INTENDED CHANGE, 23 Nov 2026: numbers are Inter with tabular figures, not the
// mono face (its dotted zero read as an eight). Six History entries changed in
// one inline font-family only, proven by replacing that string in the old golden.
// INTENDED CHANGE, 22 Nov 2026: the Daily 7 ends on the result card
// (components/ResultCard.jsx). In the three "results: daily 7 ..." entries the
// text header (eyebrow, 88px number, tier lines, XP line) is replaced by the
// card above the panel, the XP rides the streak's title line, and the crowd's
// row with its hairline is gone from the panel's foot. Checked entry by entry
// that the rest of each panel is byte-identical.
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const S = vi.hoisted(() => ({ calls: {}, state: null, auth: null }));
vi.mock('react', async (orig) => {
  const R = await orig();
  const { overriddenUseState } = await import('./i18n-screens.harness.js');
  const useState = overriddenUseState(S, R.useState);
  return { ...R, default: { ...R.default, useState }, useState };
});
// A static render cannot portal; the sheets Profile portals to document.body
// render in place instead.
vi.mock('react-dom', async (orig) => {
  const R = await orig();
  const createPortal = (c) => c;
  return { ...R, default: { ...R.default, createPortal }, createPortal };
});
vi.mock('../../src/useAuth.jsx', async (orig) => ({ ...(await orig()), useAuth: () => S.auth }));

const { stubGlobals, bootLang } = await import('./i18n-games.harness.js');
const { pinDefaultLocale, stubWalkableStorage } = await import('./i18n-screens.harness.js');
const { renderAll, buildScenarios } = await import('./i18n-screens.scenarios.js');
const { STEP4_EN } = await import('./i18n-screens.keys.js');
const { STEP5_EN } = await import('./i18n-leftovers.keys.js');
const { STEP6_EN } = await import('./i18n-last-english.keys.js');
const { STEP7_EN } = await import('./i18n-step7.keys.js');
const { t, getLang, __resetI18nForTests } = await import('../../src/i18n/index.js');
const { levelName, tierName, compName } = await import('../../src/i18n/names.js');
const en = (await import('../../src/i18n/en.js')).default;
const es = (await import('../../src/i18n/es.js')).default;
const { LEVELS } = await import('../../src/lib/scoring.js');
const { CARD_TIERS, CARD_COMPS } = await import('../../src/lib/ballIqCard.js');
const { BADGE_DEFS } = await import('../../src/screens/ProfileScreen.jsx');
const { REPORT_REASONS } = await import('../../src/lib/userReports.js');
const { dailyTierCopy, scoreTagline } = await import('../../src/lib/resultsCopy.js');
const { resultVerdict } = await import('../../src/lib/resultVerdict.js');
const { ONBOARD_SAMPLE } = await import('../../src/screens/OnboardingScreen.jsx');
const { comparisonLine } = await import('../../src/lib/dailyResults.js');
const { scoreLabel, challengeLine } = await import('../../src/lib/gameChallenge.js');
const { reportLabel } = await import('../../src/components/ResultFoot.jsx');
const { catLabel, CAT_LABELS, LEAGUE_QUIZ_SECTIONS } = await import('../../src/App.jsx');
// 28 Nov 2026: 'rs.toRated' says what the rating is ("N more answers to get your Ball IQ rating";
// it read "to get rated": rated as what, the sweep of end screens asked). Two results entries moved
// (classic 7/10 and classic 3/10), by those words and nothing else, proven by replacing that one
// string in the old golden: the file then equals the new one byte for byte.
// INTENDED CHANGE, 28 Nov 2026 (the XP card on the daily end screens; Alex, on its drawing: "build
// the card"). Seven entries were replaced, and only those: "dd: footle won in 3, everything on,
// loading", "dd: daily 7 on 5, headcounts", "dd: guest save, no streak, line only", "dd: guest save,
// 4-day streak, no line" (each loses the guest's "... live(s) on this phone only." row and its Save
// pill: the old line is gone from the classic panel too, so the two scenarios named "guest save" now
// draw no save row at all), and "results: daily 7 on 5, the panel", "results: daily 7 on 7",
// "results: daily 7 on 1, archive" (each loses the result card's "+N XP" line; the XP is a card under
// the list now, which these scenarios do not draw because they pass no XP total). The new render was
// dumped with a temporary copy of this test; 94 of 101 entries were byte-identical, and for each of
// the seven a script (ball-iq-audit/2026-11-28/xp-card/built/how/golden.py) deleted exactly that save
// row or that XP line from the old entry and asserted the result equals the new entry byte for byte.
// INTENDED CHANGE, 1 Dec 2026 (History's fifth column, Mystery Player; Alex, 30 Nov: "Small step
// first"). Six entries were replaced, and only those: the six "history: ..." entries. The golden was
// proven to re-serialise first, and each of the 101 old entries, rewritten by one rule, equals its
// new render byte for byte. The rule: the list is "is-five"; a head tile (and the wide window's
// "MYSTERY") follows Top 10's; Today ends in Mystery's play button, or its result in the two states
// whose scenarios now finish it (solved, and given up), whose square names it and whose wide window
// counts one more solved where it was solved; Yesterday carries its date as a second part; every past
// row ends in a fifth, empty cell; and on a day before Top 10, where the fourth cell was Mystery's,
// the fourth is empty and a solved Mystery is a tick (the wide window's pill) in its own cell without
// the small mark, while "not played" and "still open" are blank and not read out. The two scenarios
// that finish the day needed Mystery finished to go on being finished days.
// INTENDED CHANGE, 1 Dec 2026, later (a day without a Top 10 list keeps its dash; HQ). One entry was
// replaced, "history: two weeks with gaps, yesterday open", and only that: its rows up to 11 Oct had
// no Top 10 list, and Mystery Player was one of the four. The golden was proven to re-serialise first,
// and each of the 101 old entries, rewritten by one rule, equals its new render byte for byte: in a
// row up to 11 Oct with no Mystery result, the last cell is the dash and "Mystery Player not played"
// is said again, or the dot and "still open" for the board left half way on 7 Oct (phone: 7 and 11
// Oct; wide window: 7, 9, 10 and 11 Oct). Each of those rows' sentences, and the 8 Oct one, is then
// the one 9368877b's golden had.
// INTENDED CHANGE, 2 Dec 2026 (buttons that drew in the browser's font). Seven entries were replaced,
// and only those: every "friend: ..." entry, whose "More options" button gains font-family:inherit
// in its style. The old golden, rewritten by that one rule, equals the new render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (44-point tap areas through .hit44). Eight entries were replaced, and
// only those: "profile: editing the name" (the tick and the cross gain the class "hit44") and the seven
// "friend: ..." entries (the "More options" button gains it). The old golden, rewritten by that rule,
// equals the new render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (contrast and token colours). Thirteen entries were replaced, and only
// those: six "history: ..." entries whose streak card's --mode-rgb now matches its #FF9B5A
// (255,155,90, was 255,138,60), two of them also with the repair card on --wrong (was #FF6B6B), and
// seven "settings: ..." entries whose signed-in email loses its opacity:0.7. The old golden,
// rewritten by those rules, equals the new render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (round 3: the Ball IQ card's league row reaches 44 to the thumb).
// Twelve entries, every one whose card has the league row as a button, and only those: that button
// gains class="bq-pick". The rule, exact: <button type="button" aria-label="X" style="display:flex;
// align-items:center;gap: becomes <button type="button" class="bq-pick" aria-label="X" style="display:
// flex;align-items:center;gap: where X ends in "change your league" (or "cambiar tu liga"). The old
// golden rewritten by it equals the new render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (round 3: the red confirm buttons in Settings reach 4.5:1). Four
// entries, the Settings sheets that draw one, and only those. The rule, exact, inside one style
// attribute: background:var(--red);color:#fff;<rest>-webkit-text-fill-color:#fff becomes
// background:var(--red);color:var(--bg);<rest>-webkit-text-fill-color:var(--bg). The old golden
// rewritten by it equals the new render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (round 3: the Daily 7 review moves onto the shared kit). Four entries,
// the ones named "review: daily 7 ...", and only those. The rules, exact, each applied to every match
// in those four:
//   <div class="page-hdr"><button class="back-btn" aria-label="Back">SVG</button><div class="page-title">
//   Daily review</div></div> becomes <div class="gh"><button type="button" class="gh-tile"
//   aria-label="Back">SVG</button><div class="gh-t"><div class="gh-name">Daily review</div></div></div>,
//   SVG unchanged;
//   font-size:13px;font-weight:600;color:var(--t2);margin-bottom:14px takes font-size:13.5px;
//   font-size:22px;font-weight:700;color:var(--t1);letter-spacing:-0.4px;margin-bottom:6px takes 24px;
//   style="font-size:13px;color:var(--t3)" takes 13.5px;
//   font-size:13px;color:var(--t2);margin-top:12px;font-weight:600 takes 13.5px;
//   font-size:13px;color:var(--t3);font-style:italic;text-align:center;padding:4px 16px;line-height:1.5
//   becomes font-size:13.5px;color:var(--t3);text-align:center;padding:4px 16px;line-height:1.5;
//   <span class="wr-x">✗</span> becomes <svg ... width="12" height="12" ... stroke-width="3" ...
//   class="lucide lucide-x wr-x" aria-hidden="true" style="vertical-align:-1px;margin-right:4px"></svg>
//   and <span class="wr-tick">✓</span> the same with width and height 14 and class
//   "lucide lucide-check wr-tick" (the ... are lucide's own attributes, as on every icon here).
// The old golden rewritten by them equals the new render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (round 3 copy: Title Case to sentence case). Nine entries, the
// "settings: ..." ones, and only those. The rules, exact, each applied to every match: "Sound
// Effects" becomes "Sound effects", "Privacy Policy" "Privacy policy", "Clear My Stats" "Clear my
// stats", "Delete Account" "Delete account", "Delete Forever" "Delete forever". The old golden
// rewritten by them equals the new render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (round 3 copy: History's em dashes). Two entries, "history: two weeks
// with gaps, yesterday open" and "history: all done today, yesterday open, streak broke", and only
// those. The rules, exact, each applied to every match: "Catch up — play yesterday&#x27;s Daily 7"
// becomes "Play yesterday&#x27;s Daily 7", and "miss a day — earn one every 200 XP" becomes "miss a
// day. Earn one every 200 XP". The old golden rewritten by them equals the new render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (round 4: History's wide repair banner draws lucide's HeartCrack, as
// the phone layout already does, not 💔). Two entries, "history: all done today, yesterday open,
// streak broke" and "history: streak broke, yesterday all done", and only those. The rule, exact:
// <span style="font-size:22px" aria-hidden="true">💔</span> becomes lucide's heart-crack svg at 22,
// stroke 2, stroke var(--wrong), aria-hidden, style flex:none. The old golden rewritten by it equals
// the new render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (round 4: the scouting report's league row draws a line icon for
// the faces whose emoji were pictures, not 📊 📜 🛡️ ⭐ 🌍; league flags stay). One entry,
// "profile: anonymous invite player, rated", and only it. The rule, exact: in the row's 22px icon
// cell, font-size:16px">📜</div> becomes lucide's scroll-text svg at 17, stroke 2.2, stroke
// var(--t1) (the row's colour), then </div>. The league ratings grid above keeps its emoji, and
// ballIqCard.js keeps them for the share card. The old golden rewritten by it equals the new
// render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (round 4: the desktop league ratings grid draws the same line
// icons as the scouting report for the five faces; league flags stay). The rule, exact: every
// class="pd-league-flag">X</span> becomes class="pd-league-flag" aria-hidden="true">Y</span>,
// where Y is X for a flag, and for ⭐ 🌍 🛡️ 📜 📊 lucide's trophy, globe, shield, scroll-text
// and bar-chart svg at 20, stroke 2, as the test renders it. The old golden rewritten by it
// equals the new render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (round 5: a right answer in the review list is announced as
// right; the tick that marks it is aria-hidden). The rule, exact: in each wr-item whose wr-n
// holds the lucide check svg, <span class="sr-only">Correct!</span> goes straight after the
// wr-a div. One entry moves. Nothing shows. The old golden rewritten by it equals the new
// render byte for byte.
// INTENDED CHANGE, 2 Dec 2026 (round 5: the Daily review's 7-day strip is a labelled list,
// and each day says played or missed to screen readers). The rule, exact: <div class="m7-strip"
// aria-label="Last 7 days"> gains role="list" before aria-label; each <div class="m7-col"> gains
// role="listitem", and after its m7-label div comes <span class="sr-only">S</span>, where S is
// Played for m7-done, Before your first puzzle for m7-pre, Pending for m7-miss with m7-today,
// else Missed. Five strips, 35 days. Nothing shows. The old golden rewritten by it equals the
// new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 6: a missed day in the 7-day strip carries a cross, not the
// faint red alone). The rule, exact: every <div class="m7-cell m7-miss"></div> (a cell without
// m7-today) holds lucide's x svg at 14, stroke 3, class "lucide lucide-x m7-x", aria-hidden, as
// the test renders it. Five strips, 20 cells. Today unplayed (m7-miss m7-today) stays empty. The
// old golden rewritten by it equals the new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 6: the Daily review's eyebrow and its count at 12px, the
// house minimum, not 11). The rule, exact: the "Full review" eyebrow's style gains
// ;font-size:12px after gap:12px, and its count span's font-size:11px becomes 12px (one entry);
// the "Missed ..." eyebrow div gains style="font-size:12px" (two entries). The 7-day strip's
// day names move from 10px to 12px in app.css only. The old golden rewritten by it equals the
// new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 6: the Daily review with nothing recorded offers the way
// out, not a dead end). One entry, "review: daily 7, nothing recorded", and only it. The rule,
// exact: straight after the "Full review wasn&#x27;t recorded for this day.</div>" comes
// ResultFoot's pill foot as it renders with onHome and pill: <div style="margin-top:18px;
// display:flex;justify-content:center"> holding <button type="button" class="rf-pill"> with
// the PILL style and the text Back to Home. The copy above it is unchanged. The old golden
// rewritten by it equals the new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 8: Alex said yes to dropping the flag emoji from the About
// card, since the house style rules out system emoji). Nine settings entries, and only they. The
// rule, exact: "Built solo in Norway " followed by the Norway flag emoji becomes "Built solo in
// Norway". The old golden rewritten by it equals the new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 8: the Profile of a player who is not signed in moves onto
// the signed-in Profile's kit; Alex said yes to the drawing). Two entries, and only them:
// "profile: guest, 4 answered, example dismissed" and "profile: anonymous invite player, rated".
// The rule, exact: everything before <div class="profile-mobile-identity"> and from
// <div class="profile-col-right"> on is unchanged. Inside that phone column, a player who has
// played gets <div class="sp gp-kit">: the rated card is BallIqCardFace with kit (the 92px rating,
// the kit's ground, the signed-in subline "rank · identity", and "Share my card" inside it as
// class="sp-share"); part way, the gp-card counting down is unchanged and sits just before it.
// Then the account block as it was (today's daily row, gp-cta, gp-alt), then "Next up" with the
// rank row (XP to go) and, when rated, the "Needs work" row, then one "Badges, N of 11" row.
// Gone from that column: the separate Share card and Weekly Summary buttons, the scouting report
// and the "Ball IQ: N, Top N%" line. The old golden rewritten by this rule equals the new render
// byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 8: the kit card a little shorter; Alex: "are the cards
// taking slightly too much vertical space or no?"). Every entry that draws the Profile's kit card,
// and only those: the twelve "profile: ..." entries with BallIqCardFace kit (a friend's card and
// the screens behind the rows do not move). The rule, exact, on each: the name block's
// "position:relative;margin-top:16px" becomes 12px; the six's "position:relative;margin-top:20px;
// display:grid;" becomes 16px; each of the six rows' "height:40px;box-sizing:border-box;min-width:0;
// border-top:1px solid" becomes 36px (six per card); the footer's "position:relative;
// margin-top:20px" before class="sp-share" becomes 16px. Nothing else. The old golden rewritten
// by this rule equals the new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 8: a mate's page without the stray green; Alex said yes).
// The six "friend: ..." entries, and only them. The rule, exact: each
// <div class="st-val" style="color:var(--accent)"> becomes <div class="st-val" style="color:var(--t1)">
// (three per entry: Correct, Accuracy and Best IQ). The Hot Streak value stays gold. The old golden
// rewritten by this rule equals the new render byte for byte. (The journey's gold is app.css only.)
// INTENDED CHANGE, 3 Dec 2026 (round 8: the not-signed-in kit's Needs work row is named by its
// own words, WCAG 2.5.3). One entry, "profile: anonymous invite player, rated", and only it. The rule,
// exact: the one ' aria-label="Play a Legends &amp; History quiz"' on that row's button is removed.
// The old golden rewritten by this rule equals the new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 9: the Delete account label drops a fallback colour that
// could never show, since --red is always defined). The rule, exact: style="color:var(--red,
// #FF5A5A)" becomes style="color:var(--red)". Eight Settings entries. Nothing shows. The old
// golden rewritten by it equals the new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 9: the guest's Delete account row was dimmed with opacity
// 0.5, which put "Sign in to manage your account" at 2.7:1). The rule, exact: the row's
// style="cursor:default;opacity:0.5" becomes style="cursor:default", and its label gains
// style="color:var(--t3)". One guest Settings entry. The old golden rewritten by it equals the
// new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 10: the guest card's six "not rated yet" marks carried an
// aria-label on a bare <i>, which is not allowed there, axe aria-prohibited-attr, so it was never
// read). The rule, exact: '<i aria-label="' becomes '<i role="img" aria-label="'. Two guest Profile
// entries, six marks each. The old golden rewritten by it equals the new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 10, the same fault on the signed-in card: BallIqCardFace's
// "not rated yet" dash is a <span> with an aria-label and no role). The rule, exact: a
// '<span aria-label="<area> — not rated yet"' gains role="img" before its label. Nineteen Profile and
// friend entries, 31 dashes. The old golden rewritten by it equals the new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 10: the signed-in Needs work row's button was named
// "Play a <league> quiz" while it shows "Needs work, <abbr> · <rating>, Play", axe
// label-content-name-mismatch; round 8 fixed the guest row the same way). The rule, exact:
// ' aria-label="Play a Legends &amp; History quiz"' is removed. Nine signed-in Profile entries.
// The old golden rewritten by it equals the new render byte for byte.
// INTENDED CHANGE, 3 Dec 2026 (round 10, the guest card's next-daily row: named "Play today's
// <game>" while it shows "Today's <game>, <line>, Play", axe label-content-name-mismatch). The
// rule, exact: ' aria-label="Play today&#x27;s Daily 7"' and ' aria-label="Play today&#x27;s Footle"'
// are removed. Two guest Profile entries. The old golden rewritten by it equals the new render.
// INTENDED CHANGE, 4 Dec 2026 (Settings' Rate button shows in the app only, through
// canRateInStore, as Profile's already did: on the web it sent players to a store page for an app
// they do not have). The rule, exact: the whole About-card <button ...aria-label="Rate Ball IQ on
// ..."> with its star icon and "Rate" label is removed. Nine Settings entries; the tests render
// as the web, so every one loses it.
// INTENDED CHANGE, 2026-12-04 (round 11, item 7: the score-only Daily 7 review gets a next step;
// Alex said yes on the round 10 page). One entry, "review: daily 7, nothing recorded". Its foot is a
// column now: a green pill for the next daily not yet played today, or the week, then Back to Home as
// quiet text. The scenario passes no list of today's games, so it draws Back to Home alone. The rule,
// exact: '<div style="margin-top:18px;display:flex;justify-content:center"><button type="button"
// class="rf-pill" style="height:40px;padding:0 22px;border-radius:999px;border:0;background:var(--s2);'
// becomes the same with the div's style 'margin-top:18px;display:flex;flex-direction:column;
// align-items:center;gap:4px' and the button's 'background:none;'. The golden re-serialises byte for
// byte, and the old entry rewritten by the rule equals the new render byte for byte.
// INTENDED CHANGE, 4 Dec 2026 (round 11: no long dash in English copy). 39 of 96 entries moved,
// the results, history, profile, friend, settings, Daily 7 and True or False panels that print one of those strings, and only those. The rule, exact: each en.js key whose value lost its spaced long dash
// has its old template (placeholders captured as printed) rewritten to its new one, React-escaped.
// The golden was proven to re-serialise byte for byte first, and the old golden rewritten by that
// rule equals the new render byte for byte. Script: r11c/golden.py in the round 11 scratchpad.
// INTENDED CHANGE, 4 Dec 2026 (round 11: no emoji printed on screen). Two entries moved, "true or
// false: perfect 10" and "friend: the menu", and only those. The rules, exact: "🎯 Perfect round"
// loses its emoji; the menu's "🚩 Report" and "⛔ Block" rows become display:flex;align-items:center;
// gap:10px and draw lucide's flag and ban at 18 (stroke 2.2, aria-hidden, flex-shrink:0) before
// the plain word. The old golden rewritten by them equals the new render byte for byte. Script:
// r11c/golden.py in the round 11 scratchpad.
// INTENDED CHANGE, 4 Dec 2026 (round 11: the league picker draws its marks). One entry moved,
// "profile: league picker open", and only that one. The rule, exact: each row's emoji mark (a
// 20px span holding a flag, or the sparkles emoji for Automatic) becomes a 32px disc with a 9px
// radius: a league's short code (EPL, LIGA, SA, BL, L1, SL, PL) at 11px 800 on crestPaint() of its
// LEAGUE_FACES colour, with swatchEdge's faint ring on the two dark ones (EPL, L1); Automatic gets
// lucide's sparkles at 18 on var(--s2) in var(--t2). The old golden rewritten by it equals the new
// render byte for byte.
// INTENDED CHANGE, 4 Dec 2026 (round 11: Profile controls named by their printed words; axe
// label-content-name-mismatch, serious, WCAG 2.5.3). 14 entries moved, the Profile pages that draw
// the name button, a mate's row or the card's league row, and only those. The rules, exact: the
// name button loses its aria-label ("Set your name" is what it prints; with a name printed, the
// pencil becomes role="img" named "Edit your name" in place of aria-hidden); a mate's row loses
// "View <name>'s profile"; the card's league row loses its label and its chevron, aria-hidden
// before, carries it as role="img". The old golden rewritten by them equals the new render.
// INTENDED CHANGE, 4 Dec 2026 (round 11: the league picker's code loses its tracking). One entry
// moved, "profile: league picker open". The rule, exact: the seven code discs drop
// "letter-spacing:0.02em". At Larger Text "LIGA" measured 31.9px in the 32px disc with it.
// INTENDED CHANGE, 4 Dec 2026 (round 11, type group 1: weight 900 is not in the type scale and
// becomes 800). The rule, exact: 'font-weight:900' becomes 'font-weight:800'. 28 entries (twelve
// Profile, seven friend, nine Settings), 86 weights. The old golden rewritten by it equals the new
// render byte for byte. The Hot Streak results keep 900: that screen is not this round's to touch.
// INTENDED CHANGE, 4 Dec 2026 (round 11, type group 2: 12 is the type floor). The Ball IQ card
// face on Profile and the friend page: three exact substitutions. The eyebrow
// 'font-size:11px;font-weight:800;letter-spacing:0.3em;line-height:1;' becomes
// 'font-size:12px;font-weight:800;letter-spacing:0.3em;line-height:0.9166666666666666;' (its line
// box held at 11), the league labels 'min-width:0;font-size:11px;font-weight:700;letter-spacing:var(--bq-ls'
// and the 'font-size:11px;font-weight:800;letter-spacing:1.4px;' caption go to 12px. Thirteen entries
// (twelve Profile, one friend). The golden after the weight note above, rewritten by them, equals
// the new render byte for byte; the other 83 entries are byte-identical.
// INTENDED CHANGE, 4 Dec 2026 (round 11, type group 2, desktop History). Four History entries, and
// only they: the score chips 'font-family:var(--font);font-size:11.5px;font-weight:800;' become
// 'font-family:var(--font);font-size:12px;line-height:14px;font-weight:800;' (the chip's box held),
// the Play buttons' 'font-size:11.5px;' before 'font-weight:800;color:<c>;letter-spacing:0.1px;cursor:pointer;'
// becomes 12px, and the date 'style="font-size:11px;color:var(--t3)"' becomes 12px. The old golden
// rewritten by those three rules equals the new render byte for byte; 92 entries are byte-identical.
// INTENDED CHANGE, 4 Dec 2026 (round 12: no long dash in what a screen reader says). A History
// row's spoken name was "Sun Oct 18 — Footle solved..." and is now "Sun Oct 18. Footle solved...".
// The rule, exact: in the six history entries, an aria-label that opens with a day name and a
// date has its " — " after the date replaced by ". ". 36 labels; nothing else moved.
// INTENDED CHANGE, 7 Dec 2026 (the reminder ask waits for day two; Alex: "the reminder second day
// let us do it"). From a streak of 2 the quiet ask line says one sentence about the streak. Two
// entries moved, "results: daily 7 on 5, the panel" and "results: daily 7 on 7" (the two whose
// phone layout shows the ask; their streak is 5), and only those. The rule, exact:
// '<div class="dd-line is-ask"><span>Remind me each day at 19:00</span>' becomes
// '<div class="dd-line is-ask"><span>Day <span class="dd-num">5</span>. A nudge at <span class="dd-num">19:00</span>?</span>'.
// The old golden rewritten by it equals the new render byte for byte; the other 94 are byte-identical.
// The classic panel's "Remind me each day at 19:00" button ("dd: footle won in 3, everything on,
// loading", streak 5) keeps its words.
// INTENDED CHANGE, 12 Dec 2026 (motion audit item 31, batch A): True or False's result card was
// class "rc", the daily result card's name, so it took that card's pitch stripes and rise. It is
// "tf-rc" now. Three entries moved, "true or false: perfect 10", "true or false: 7 of 10" and
// "true or false: 3 of 10", and only those. The golden was proven to re-serialise byte for byte
// first. The rule, exact: '<div class="rc">' becomes '<div class="tf-rc">' (once in each). The old
// golden rewritten by it equals the new render byte for byte; every other entry is byte-identical.
// INTENDED CHANGE, 13 Dec 2026 (motion audit item 34, batch C: one open speed for every bottom
// sheet, 280ms). Settings' three confirm sheets rose in 0.3s. Four entries moved, "settings: reset
// stats sheet", "settings: sign out sheet", "settings: delete sheet" and "settings: deleting", and
// only those. The golden was proven to re-serialise byte for byte first, and the new render was
// dumped with a temporary copy of this test. The rule, exact: 'animation:slideUp 0.3s
// cubic-bezier(0.22,1,0.36,1)' becomes 'animation:slideUp 0.28s cubic-bezier(0.22,1,0.36,1)' (once
// in each). The old golden rewritten by it equals the new render byte for byte; the other 92 are
// byte-identical. Script: ball-iq-audit/2026-12-11/motion-audit/after-C/how/golden34.py.
// INTENDED CHANGE, 14 Dec 2026 (motion batch E, item 11: no count-up; Alex, 14 Dec: "Yes, all
// five"). The result's big number counted up from 0, so the static render held a bare
// "<span>0</span>"; it is now the final number. Nineteen entries moved, and only those: the five
// "hot streak: ..." entries, the three "true or false: ..." entries and the eleven "results: ..."
// entries. The golden was proven to re-serialise byte for byte first, and the new render was dumped
// with a temporary copy of this test (77 of 96 entries byte-identical). The rule, exact: each
// count-up span becomes the number it counted to (the card's "<b><span>0</span></b>" becomes
// "<b>N</b>", N the score in the card's own aria-label; Hot Streak's span becomes its score; True or
// False's big span and its three boxes become N, T-N and P%). Each old entry rewritten by it equals
// its new render byte for byte. Script: ball-iq-audit/2026-12-11/motion-audit/after-E/how/golden11.py.
// INTENDED CHANGE, 14 Dec 2026 (motion batch E, item 32: True or False's result like Hot Streak's;
// Alex, 14 Dec: "Yes, all five"). Three entries moved, "true or false: perfect 10", "true or false:
// 7 of 10" and "true or false: 3 of 10", and only those. The golden was proven to re-serialise byte
// for byte first, and the new render was dumped with a temporary copy of this test (93 of 96
// byte-identical). The rule, exact: the label '>✅ True or False</span>' becomes '>True or False</span>'
// (no emoji on this screen); the emoji '<div class="rc-icon">E</div>' is cut; the three boxes,
// from '<div class="s-row">' up to the '<div class="results-actions"' after it, are cut; and
// '<div class="tf-rc">' becomes '<div class="tf-fin"><div class="tf-rc">' with '</div>' put before
// '<div class="results-actions"' (the one entrance wraps the card and the perfect line). Each old
// entry rewritten by it equals its new render byte for byte. Script: after-E/how/golden32.py there.
const GOLDEN =JSON.parse(readFileSync(fileURLToPath(new URL('./i18n-screens.golden.json', import.meta.url)), 'utf8'));
const read = (p) => readFileSync(fileURLToPath(new URL(`../../src/${p}`, import.meta.url)), 'utf8');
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
  pinDefaultLocale();
  store = stubGlobals();
  stubWalkableStorage(store);
});
afterAll(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); __resetI18nForTests(); });

describe('English is byte-identical (golden markup from main before step 4)', () => {
  it('every scenario still has a golden, and nothing extra', () => {
    expect(buildScenarios().map(([name]) => name).sort()).toEqual(Object.keys(GOLDEN).sort());
  });
  it('the finish panels, results, review, History, Profile, Settings and Onboarding render exactly as before', async () => {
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

describe('the step 4 keys', () => {
  it('each one prints its pinned English', () => {
    for (const [k, v] of Object.entries(STEP4_EN)) expect(en[k], k).toBe(v);
  });
  it('the pinned list is every key step 4 added (from dd.aria up to step 5\'s, i18n-leftovers.keys.js)', () => {
    const keys = Object.keys(en);
    expect(keys.slice(keys.indexOf('dd.aria')).filter((k) => !Object.hasOwn(STEP5_EN, k) && !Object.hasOwn(STEP6_EN, k) && !Object.hasOwn(STEP7_EN, k)).sort()).toEqual(Object.keys(STEP4_EN).sort());
  });
  it('each one has a Spanish value', () => {
    expect(Object.keys(STEP4_EN).filter((k) => typeof es[k] !== 'string' || !es[k])).toEqual([]);
  });
  it('product names stay untranslated in Spanish', () => {
    for (const k of Object.keys(STEP4_EN)) {
      for (const name of ['Footle', 'Daily 7', 'Transfer Trail', 'Mystery Player', 'Top 10', 'Draft', 'Ball IQ']) {
        if (en[k].includes(name)) expect(es[k], `${k} keeps "${name}"`).toContain(name);
      }
    }
    // The shared vocabulary: Hot Streak = Crono, Survival = A muerte.
    for (const k of ['hs.newBest', 'st.r6', 'bd.speed_demon.d']) expect(es[k], k).toContain('Crono');
    for (const k of ['hi.survNever', 'bd.survivor.d']) expect(es[k], k).toContain('A muerte');
  });
});

// The game keeps some of these words in English tables, for share texts and
// the share card that go to someone else. The keys must say what they say.
describe('the English tables and their keys agree', () => {
  beforeAll(async () => { __resetI18nForTests(); await bootLang(store, null); });
  it('levels, tiers, competitions, badges and report reasons', () => {
    expect(LEVELS.map((l) => levelName(l.name))).toEqual(LEVELS.map((l) => l.name));
    expect(levelName('Not a level')).toBe('Not a level');
    for (const tier of Object.keys(CARD_TIERS)) expect(tierName(tier), tier).toBe(CARD_TIERS[tier].label);
    for (const c of CARD_COMPS) {
      expect(compName(c), c.cat).toBe(c.name);
      expect(compName(c, true), `${c.cat} short`).toBe(c.short || c.name);
    }
    for (const [id, , name, desc] of BADGE_DEFS) {
      expect(t(`bd.${id}`), id).toBe(name);
      expect(t(`bd.${id}.d`), `${id} desc`).toBe(desc);
    }
    for (const r of REPORT_REASONS) expect(t(`pf.rr.${r.value}`), r.value).toBe(r.label);
  });
  it('the result tiers and verdicts', () => {
    for (let s = 0; s <= 7; s++) {
      const band = ['h0', 'h1', 'h2', 'h3', 'h4'].findIndex((h) => t(`d7.${h}`) === dailyTierCopy(s, 7).headline);
      expect(band, `${s}/7`).toBeGreaterThanOrEqual(0);
      expect(t(`d7.s${band}`)).toBe(dailyTierCopy(s, 7).sub);
    }
    for (let p = 0; p <= 100; p++) expect([0, 1, 2, 3, 4].map((i) => t(`tag.${i}`))).toContain(scoreTagline(p));
    expect([100, 80, 60, 40, 0].map((p) => t(`rv.${p}`))).toEqual([100, 80, 60, 40, 0].map(resultVerdict));
  });
  it('the onboarding question, and the category names', () => {
    expect(t('ob.q')).toBe(ONBOARD_SAMPLE.q);
    for (const c of Object.keys(CAT_LABELS)) expect(catLabel(t, c), c).toBe(CAT_LABELS[c]);
    for (const s of LEAGUE_QUIZ_SECTIONS) for (const it of s.items) expect(catLabel(t, it.cat), it.cat).toBe(it.name);
  });
});

// Strings no static render reaches (a toast, a fetch, a lib line), and the ones
// built from parts: each must still print the old English.
describe('English that only appears after a tap or is built from parts', () => {
  beforeAll(async () => { __resetI18nForTests(); await bootLang(store, null); });
  it('the line about everyone else', () => {
    const e = (o) => Object.entries(o).map(([b, c]) => [Number(b), c]);
    expect(comparisonLine(e({ 3: 5, 4: 10 }), 15, { outOf: null, mine: 3, won: true })).toBe('Only 33% matched you');
    expect(comparisonLine(e({ 3: 1, 4: 10 }), 11, { outOf: null, mine: 3, won: true })).toBe('Nobody did better');
    expect(comparisonLine(e({ 2: 10, 3: 50, 4: 40 }), 100, { outOf: null, mine: 3, won: true })).toBe('Same as 50% of players');
    expect(comparisonLine(e({ 1: 5, 2: 10, 4: 85 }), 100, { outOf: null, mine: 2, won: true })).toBe('Top 15%');
    expect(comparisonLine(e({ 2: 30, 4: 30, 5: 40 }), 100, { outOf: 7, mine: 4, won: true })).toBe('Better than 30%');
  });
  it('the challenge lines: the banner in the language, the outgoing text in English', () => {
    expect(challengeLine({ game: 'footle', score: 3, name: 'Alex' })).toBe('Alex solved it in 3');
    expect(challengeLine({ game: 'top10', score: 7, name: '' })).toBe('A mate got 7/10');
    expect(challengeLine({ game: 'trail', score: 0, name: 'Jo' })).toBe('Jo missed this one');
    expect(challengeLine({ game: 'trail', score: 1, name: 'Jo' })).toBe('Jo got him with 1 club');
    expect(challengeLine({ game: 'trail', score: 2, name: 'Jo' })).toBe('Jo got him with 2 clubs');
    expect([scoreLabel('trail', 1, t), scoreLabel('trail', 3, t), scoreLabel('trail', 0, t)]).toEqual(['1 club', '3 clubs', 'missed']);
    expect(reportLabel('Career')).toBe('Career looks wrong? Tell us');
  });
  it('the toasts and the sheets a tap opens', () => {
    expect(t('pf.newReq', { name: 'Sam' })).toBe('New mate request from Sam'); // "mate", not "friend", since round 7 (3 Dec 2026)
    expect(t('pf.reqSent', { name: 'Sam' })).toBe('Mate request sent to Sam');
    expect(t('st.signOutBody', { app: 'Ball IQ' })).toBe('Sign out of your Ball IQ account on this device? Your progress stays synced. Sign back in any time to pick up where you left off.');
    expect(t('ob.wrong', { a: ONBOARD_SAMPLE.o[ONBOARD_SAMPLE.a] })).toBe("It’s Cristiano Ronaldo, the all-time record holder. You’ll pick these up fast!");
    expect(t('dd.shieldsAria', { count: 1 })).toBe('1 streak shield banked: each covers one missed day');
    expect(t('dd.shieldsAria', { count: 2 })).toBe('2 streak shields banked: each covers one missed day');
    expect(t('dd.today', { g: 'Top 10' }) + ' / ' + t('dd.contToday', { g: 'Footle' })).toBe("Today's Top 10 / Continue today's Footle");
    expect(`Non-League · 120 XP${t('dd.toNext', { n: 180, name: 'Championship' })}`).toBe('Non-League · 120 XP · 180 to Championship');
    expect(t('hi.gapN', { a: 'Oct 12', b: 'Oct 17', n: 6 })).toBe('6 days off');
    expect(t('pf.badgeAria', { name: 'Scholar', s: t('pf.locked') })).toBe('Scholar, locked. Tap for details.');
    expect(t('cf.prov', { c: 'International', r: 61, n: 4, min: 10 })).toBe('International 61, provisional. 4 of 10 answered');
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
  // Unescaped, and without React's text-node separators: "Récord personal (antes 5)".
  const unq = (s) => s.replace(/<!-- -->/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  it(`no English string of a step 4 key is left in any of the ${Object.keys(GOLDEN).length} renders`, () => {
    // Whole-string English values, as a text node or an attribute. Values the
    // same in both languages are skipped, and so is what the scenarios pass in
    // themselves (a host's streak label, a "Next up" name, a save line, a
    // player called "Unknown"): the app hands those over translated.
    const english = Object.keys(STEP4_EN).filter((k) => es[k] !== en[k] && !/\{\w+\}/.test(en[k]) && !/^dd\.l\./.test(k) && k !== 'pf.unknown').map((k) => en[k]);
    const left = [];
    for (const [name, markup] of Object.entries(now)) {
      const m = unq(markup);
      for (const e of english) if (m.includes(`>${e}<`) || m.includes(`="${e}"`)) left.push(`${name}: "${e}"`);
    }
    expect(left).toEqual([]);
  });
  it('the finish panel', () => {
    const won = unq(now['dd: footle won in 3, everything on, loading']);
    for (const s of ['Mañana serán <', '> · nuevos retos en <', '>Recuérdamelo cada día a las 19:00<', 'Asciendes a <strong>Regional<', 'aria-label="Compartir tu resultado"', ' Compartir resultado<', '>Ahora toca', '>Siete preguntas · 3 min<', '>Jugar<', ' hechos<', 'aria-label="Tras el reto de hoy"']) expect(won, s).toContain(s);
    // 25 Nov 2026: one Share button; the two old ways and the note under the first are not drawn.
    for (const s of ['Envíaselo a un colega', 'Recibe el mismo reto e intenta ganarte.', 'Solo compartir mi resultado']) expect(won, s).not.toContain(s);
    expect(unq(now['dd: footle lost, streak safe, reminder on, early numbers'])).toContain('>Racha a salvo<');
    expect(unq(now['dd: daily 7 on 5, headcounts'])).toContain('>Mejor que el 44%<');
    expect(unq(now['dd: daily 7 on 5, headcounts'])).toContain('>4,6/7<');
    expect(unq(now['dd: daily 7 on 5, headcounts'])).toContain('1240');
    expect(unq(now['dd: trail won on 2, yesterday stands in'])).toContain('"Ayer, N.º 74"');
    expect(unq(now['dd: trail won on 2, yesterday stands in'])).toContain('Llegas pronto hoy. <strong class="dd-num">77%</strong> resolvió el de ayer.');
    expect(unq(now['dd: top 10 on 7, a mate beat it'])).toContain('>Esta la gana Sam<');
    expect(unq(now['dd: trail missed, mate got it on 1'])).toContain('>fallado<');
    expect(unq(now['dd: mystery won, all done today (clean sweep)'])).toContain('>Pleno<');
    // 28 Nov 2026: the guest's save line is gone from every panel (the XP card's account row replaced it in the "one" layout).
    expect(unq(now['dd: guest save, 4-day streak, no line'])).not.toContain('solo en este móvil');
    expect(unq(now['dd: shared, no label'])).toContain('>2 días de racha<');
    expect(unq(now['challenge banner: trail on 3 clubs'])).toContain('>3 clubes<');
    expect(unq(now['challenge banner: trail on 3 clubs'])).toContain('>¿Le ganas?<');
    expect(unq(now['resultfoot: career report and the way out'])).toContain('¿Trayectoria errónea? Avísanos');
  });
  it('the results', () => {
    const c = unq(now['results: classic 7/10, new best over 5, footle open']);
    // 25 Nov 2026: the quiz ends on the result card. "Resultado final" over the number is gone (the
    // card's top line names the game); the other dailies are a list row ("Footle de hoy") with "Jugar".
    for (const s of ['>Quiz<', '>Buena actuación.<', '>Récord personal (antes 5)<', 'Te faltan 3 respuestas para tener tu media Ball IQ', '>Footle de hoy<', '>Juega al Footle de hoy<', '>Jugar otra vez<', '>Otras 10 preguntas<', '>Compartir mi 7/10<', '>Repasa tus fallos (2)<', '>Ronda completada<', '>Clásico<', '>XP ganados<']) expect(c, s).toContain(s);
    expect(c).not.toContain('>Resultado final<');
    expect(unq(now['results: classic 3/10, daily open (the daily is the primary), one more to rate'])).toContain('Te falta 1 respuesta para tener tu media Ball IQ');
    // A Survival run on the card: the number, "seguidas" beside it, the best as the gold line.
    for (const s of ['>A muerte<', '>seguidas<', '>Récord personal (antes 8)<', '>Un fallo y se acaba<', '>Compartir mi resultado<']) expect(unq(now['results: survival 12, new best over 8']), s).toContain(s);
    expect(unq(now['results: daily 7 on 5, the panel'])).toContain('>Hoy había alguna difícil.<');
    expect(unq(now['hot streak: first run, 3'])).toContain('>Crono<');
    expect(unq(now['true or false: perfect 10'])).toContain('>Nivel Balón de Oro<');
  });
  it('the review', () => {
    const r = unq(now['review: daily 7 today, full review, day 1 streak']);
    for (const s of ['>Hoy · martes, 20 de octubre<', '>Repaso completo<', '>VERDADERO<', '>Tu respuesta: ', '>Se acabó el tiempo<', '>Escribiste: <', '>mié<']) expect(r, s).toContain(s);
  });
  it('History', () => {
    const h = unq(now['history: two weeks with gaps, yesterday open']);
    for (const s of ['>Historial<', '>Nuevos en<', '>1 día de racha<', '>Días<', '>Ayer<', '>dom<', '>18 oct<', '>2 días libres<', '>1 escudo de racha listo<', '>5,0 / 7<']) expect(h, s).toContain(s);
    // 26 Nov 2026: the phone layout. The countdown is plain text beside the title, the ends of the
    // fourteen squares are in sentence case, the streak's grey line has no leading mark, and Today
    // is the list's first row (here a finished Footle and three games to play).
    for (const s of ['>Nuevos en <b>12 h 0 min</b><', '>Hace 2 semanas<', '>Hoy<', '>Vuelve mañana para mantenerla<', 'aria-label="Juega al Daily 7 de hoy"', 'aria-label="Ponte al día: juega el Daily 7 de ayer"']) expect(h, s).toContain(s);
    expect(h).not.toContain('HACE 2 SEM');
    // 26 Nov 2026, the sixth drawing: the bell and the gear are on the title's row, a day is one
    // line (the weekday and the date as two words of one label), the games head their columns as
    // images with their names, a score is the number and its small "/7", and the dates of a run of
    // days off are words only a screen reader gets.
    for (const s of ['aria-label="Notificaciones, 2 nuevas"', 'aria-label="Ajustes"', '<span class="hs-day"><span>dom</span><span>18 oct</span></span>', '<span class="hs-day"><span class="hs-yday">Ayer</span><span class="hs-yday-date">19 oct</span></span>', 'role="img" aria-label="Transfer Trail"', '<b>5</b><i>/7</i>', '<span class="sr-only">15 oct – 16 oct: </span>2 días libres<']) expect(h, s).toContain(s);
    const swept = unq(now['history: all done today, yesterday open, streak broke']);
    expect(swept).toContain('>Se rompió tu racha de 9 días<');
    // No day-complete card on a phone, in Spanish either: the wide window keeps its own.
    const phone = (m) => m.slice(m.indexOf('<div class="daily-col-mobile hs"'), m.indexOf('<div class="daily-desktop">'));
    for (const s of ['Pleno', 'A muerte', 'Aún puedes jugar los de ayer']) expect(phone(swept), s).not.toContain(s);
    expect(swept.slice(swept.indexOf('<div class="daily-desktop">'))).toContain('>Pleno<');
    // A new player: the same screen, with the streak card at zero, four games on the Today row
    // and one line under it (it was the "Aún no hay días" card with a button).
    const n = unq(now['history: a new player, nothing played']);
    for (const s of ['>0 días de racha<', '>Juega un reto para encenderla<', 'aria-label="Juega al Footle de hoy"', '>Cada día que juegues tendrá su fila aquí<']) expect(n, s).toContain(s);
    for (const s of ['Aún no hay días', 'Termina cualquiera de los']) expect(n, s).not.toContain(s);
  });
  it('Profile, a friend, blocked users', () => {
    const p = unq(now['profile: signed in, rated, friends and requests']);
    // 3 Dec 2026 (round 8): the wide window's own blocks left the page (its rating card with "Tu Ball
    // IQ" and "Medias por liga", the scouting report, the full journey, the mates block with its
    // leaderboard, the badge grid), so this render prints only the phone's column. The words of
    // those blocks that a phone shows are on the screens behind its rows, and are checked there.
    for (const s of ['>Perfil<', '>ORO<', '>A mejorar<', '>Faltan 1360 XP<']) expect(p, s).toContain(s);
    expect(unq(now['profile: signed in, the ladder at the top rank'])).toContain('>20.000 XP<');
    for (const s of ['>Solicitudes recibidas<', '>Puntos 900<']) expect(unq(now['profile: signed in, the mates screen with requests and a search']), s).toContain(s);
    expect(unq(now['profile: signed in, the badge wall open on a badge'])).toContain('>Velocista<');
    // 25 Nov 2026: the signed-in phone column. The scouting report's heading and its quoted verdict
    // left it (the wide window keeps its own "Informe del ojeador"); the verdict is the card's second
    // line, and the Mates card, Next up and the Badges row are under it.
    for (const s of ['>Nivel europeo · Especialista en Premier League<', 'Compartir mi carta<', '>Colegas<', '>Añadir colega<', '>1 solicitud<', '>Invitar<', '>Ahora toca<', '>Faltan 1360 XP<', '>Jugar<', '>Insignias<', '>4 de 11<']) expect(p, s).toContain(s);
    expect(p).not.toContain('"Especialista en Premier League"');
    const m = unq(now['profile: signed in, the mates screen with requests and a search']);
    for (const s of ['placeholder="Busca a un colega por su nombre…"', '>Solicitudes recibidas<', '>Aceptar<', 'aria-label="Rechazar"', '>Pendientes<', '>Tus colegas · 2<', '>Retar<']) expect(m, s).toContain(s);
    const l = unq(now['profile: signed in, the ladder at the top rank']);
    for (const s of ['>Tu camino<', '>Inmortal<', '>Nivel máximo alcanzado<', '>La escalera<', '>Estás aquí<']) expect(l, s).toContain(s);
    // 25 Nov 2026: a player who is not signed in no longer gets the EXAMPLE pop-up or the "?" card;
    // their card is the one not yet unlocked, with the account under it.
    const g0 = unq(now['profile: guest, first visit (the example card)']);
    for (const s of ['TU CARTA<', '>Pon tu nombre<', '>10 respuestas para desbloquear tu carta<', '>Daily 7 de hoy<', '>Jugar<', '>Crea tu cuenta gratis<', '>Tu carta, en cualquier móvil<', '>Entrar<']) expect(g0, s).toContain(s);
    expect(g0).not.toContain('>EJEMPLO<');
    const g4 = unq(now['profile: guest, 4 answered, example dismissed']);
    for (const s of ['>6 respuestas para desbloquear tu carta<', '>Footle de hoy<', '>Seguir<']) expect(g4, s).toContain(s);
    expect(unq(now['profile: anonymous invite player, rated'])).toContain('>Guardar mi cuenta<');
    expect(unq(now['profile: league picker open'])).toContain('>40 respondidas<');
    expect(unq(now['friend: loaded'])).toContain('>Retar a Jo<');
    expect(unq(now['friend: loaded'])).toContain(' El camino de Jo<');
    expect(unq(now['friend: report sheet'])).toContain('>Nombre ofensivo<');
    expect(unq(now['blocked users: none'])).toContain('>No has bloqueado a nadie.<');
  });
  it('Settings and Onboarding', () => {
    const s = unq(now['settings: signed in, native reminders, help rows']);
    for (const x of ['>Ajustes<', '>Cuenta<', '>Cerrar sesión<', '>Temporizador<', '>Avisos diarios<', '>Ayuda y preguntas frecuentes<', '>Acerca de<', '>Borrar mis estadísticas<', '>Eliminar cuenta<']) expect(s, x).toContain(x);
    expect(unq(now['settings: reset stats sheet'])).toContain('>Récord en Crono<');
    expect(unq(now['onboarding: answered wrong'])).toContain('Es Cristiano Ronaldo, el máximo goleador');
  });
  it('plurals and numbers in the Spanish way', () => {
    expect(t('hi.dayStreak', { count: 1 })).toBe('{n} día de racha');
    expect(t('rs.correctOf', { count: 1, n: 1, total: 10 })).toBe('1 acierto de 10');
    expect(t('gc.gotHim', { who: 'Jo', count: 2 })).toBe('Jo lo sacó con 2 clubes');
    expect(scoreLabel('trail', 1, t)).toBe('1 club');
    expect(challengeLine({ game: 'footle', score: 3, name: '' })).toBe('Un colega lo resolvió en 3');
    expect(levelName('Cult Hero')).toBe('Ídolo de culto');
    expect(tierName('silver')).toBe('PLATA');
  });
});

describe('no copy left behind in the source', () => {
  const FILES = ['components/DailyDone.jsx', 'components/ResultFoot.jsx', 'components/ChallengeBanner.jsx', 'components/WrongAnswersReview.jsx', 'components/BallIqCardFace.jsx', 'components/InstallCard.jsx', 'screens/ModeResults.jsx', 'screens/ResultsScreen.jsx', 'screens/ReviewScreens.jsx', 'screens/DailyScreen.jsx', 'screens/ProfileScreen.jsx', 'screens/SettingsScreen.jsx', 'screens/OnboardingScreen.jsx'];
  it('the step 4 screens print no English literal a step 4 key replaced', () => {
    // Not scanned: words that are also ids, data or the English tables kept
    // for share texts. ProfileScreen's BADGE_DEFS keeps the badges' English
    // (their keys are pinned above); "Player" is the server's default username;
    // "earned"/"locked"/" correct" are class names; ONBOARD_SAMPLE keeps its
    // English question, which the pre-boot shell in index.html must match.
    const DATA = new Set(['Save', 'Share', 'Rate', 'Player', 'Unknown', 'Install', 'Correct', 'correct', ' correct', 'missed', 'Help', 'earned', 'locked']);
    const kept = new Set([...BADGE_DEFS.flatMap(([, , n, d]) => [n, d]), ONBOARD_SAMPLE.q]);
    const literals = Object.values(STEP4_EN).filter((v) => !/\{\w+\}/.test(v) && v.trim().length > 3 && !DATA.has(v) && !kept.has(v));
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
  it('each screen component subscribes to the language (useT/useLang), so a switch re-renders it', () => {
    for (const f of FILES) expect(read(f), f).toMatch(/useT\(\)|useLang\(\)/);
    const p = read('screens/ProfileScreen.jsx');
    // (FriendsSection left this list on 3 Dec 2026, round 8: nothing drew it any more, and it went.)
    for (const fn of ['function CropModal(', 'function FriendProfileScreenImpl(', 'function BlockedUsersScreenImpl(', 'function ProfileScreenImpl(']) {
      expect(p.slice(p.indexOf(fn), p.indexOf(fn) + 1200), fn).toMatch(/const t = useT\(\);/);
    }
    const app = read('App.jsx');
    expect(app.slice(app.indexOf('export function ReviewQuestionCard('), app.indexOf('export function ReviewQuestionCard(') + 120)).toContain('const t = useT();');
    expect(app).toMatch(/const uiLang = useLang\(\);[\s\S]{0,200}const dailyDoneServices = useMemo/);
  });
  it('dates and numbers follow the language (fmtLocale), never a hard-coded undefined', () => {
    for (const f of ['screens/ReviewScreens.jsx', 'screens/DailyScreen.jsx', 'screens/ProfileScreen.jsx', 'components/DailyDone.jsx']) {
      // The one exception says so on its line: the Footle share card's date, English like its text.
      const code = read(f).split('\n').filter((l) => !l.includes('share card')).join('\n');
      expect(code, f).not.toMatch(/toLocale(Date)?String\(undefined/);
      expect(code, f).not.toMatch(/\.toLocaleString\(\)/);
    }
  });
  it('the share texts: step 5 put them in the sharer\'s language (i18n-leftovers.test.js pins their English); the card verdict stays English', () => {
    // 25 Nov 2026: the panel's message is the one share message, still in the sharer's language
    // (share.one.*, tests/unit/share-one-message.test.js); share.challenge stays in the table, unused.
    expect(read('components/DailyDone.jsx')).toContain('const { text, full } = shareMessage({ game, score: myScore, grid: challengeGrid, url });');
    expect(read('lib/shareMessage.js')).toMatch(/import \{ t \} from '\.\.\/i18n\/index\.js';/);
    expect(en['share.challenge']).toBe('{what} No. {edition}: {score}. Can you beat it?');
    expect(read('screens/SettingsScreen.jsx')).toContain('const text = t("share.app");');
    expect(en['share.app']).toBe('⚽ Ball IQ, the football quiz for real fans. https://balliq.app/get');
    expect(read('lib/resultVerdict.js')).toContain('"Ballon d\'Or form"');
  });
  it('es.js stays lazy: nothing in src/ imports it statically', () => {
    for (const f of [...FILES, 'App.jsx', 'i18n/names.js', 'lib/dailyResults.js', 'lib/gameChallenge.js', 'lib/resultsCopy.js']) {
      expect(read(f), f).not.toMatch(/from ['"][./]*i18n\/es\.js['"]|from ['"]\.\/es\.js['"]/);
    }
  });
  it('nothing the edge functions import pulls in i18n (api/og.js imports ballIqCard → scoring)', () => {
    for (const f of ['lib/ballIqCard.js', 'lib/scoring.js']) expect(read(f), f).not.toMatch(/i18n/);
  });
});
