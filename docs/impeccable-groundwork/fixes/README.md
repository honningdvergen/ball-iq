# Bug fixes found during the groundwork (for HQ to land)

Twelve commits on this branch change the app. Each is one fix, so HQ can cherry-pick any of them on its own. Each pair of pictures here shows the old build (main) on the left and this branch on the right, in WebKit at the width in the file name.

1. **Hot Streak finish: the best-score lines never showed.** (`src/App.jsx`) `handleComplete` saved the new best before the finish drew, so the finish compared the score with itself and always said "Personal best: N" with this run's own score. The best from before the run is now kept and passed to the finish. Pictures: `hotstreak-finish-first-393.png` ("First Hot Streak run: 3 correct"), `hotstreak-finish-new-best-393.png` ("New Hot Streak best. It was 3."). For the design review: on a new best, the finish's banner and the "Hot Streak record: N!" toast now say the same thing at once.
2. **Buttons drawn in the browser's font, not Inter.** (`src/Login.jsx`, `src/App.jsx`, `src/app.css`) The four sign-in text buttons (top "Log in", "Forgot?", the log-in or create-account switch, "All sign-in options"), the "?" button (`.icon-btn`), "Got it" and the level-up "Let's go" set no font, and a button does not inherit one. They now inherit Inter. Measured: every visible text on those screens is Inter after the change. The difference is small in Linux WebKit, whose default face is close to Inter; on an iPhone the old buttons drew in SF. Pictures: `signin-login-form-393.png`, `hotstreak-question-393.png`, `results-level-up-overlay-393.png`.
3. **The toast ran off the screen at 320.** (`src/app.css`) `.toast` was `nowrap` with no max width, so "Already done today, 4/7, come back tomorrow" ran past both edges. It is now one line when it fits and wraps inside the screen when it does not. Picture: `results-daily7-already-played-320.png`.
4. **Top 10 confetti on every reopen.** (`src/screens/Top10.jsx`, commit 1613470) A perfect finish played confetti each time it was opened. It now plays only when the list was not done as the screen opened, the same guard Footle and Transfer Trail use. Measured: the confetti canvas is there on the win and gone on the reopen. Picture: `top10-perfect-already-played-393.png`.
5. **A Draft pitch name cut at 320.** (`src/screens/draft.css`, commit 02c0161) "Andersen" showed as "Anders…": 56.0 of text in a 55.5 box. Names on the finished pitch are now 11 (the house set's smallest step) instead of 11.5. The list of eleven below still prints every name whole. Longer surnames can still be cut on the pitch; that is a design call. Picture: `draft-finish-top-320.png`.
6. **Sign-in text under 4.5:1.** (`src/Login.jsx`, commit 6f4d7f1) Placeholders (2.62), the terms line (3.08) and "All sign-in options" (4.04) used two greys outside the tokens. They now use `--t3`, which clears AA on every surface. The terms line stays at 11.5, below DESIGN.md's 12 floor; making it 12 risks pushing it below the fold at 320x568, so that is left for the design review. Pictures: `signin-save-choices-393.png`, `signin-login-form-393.png`, `signin-signup-form-393.png`.
7. **Sign-in taps under 44.** (`src/Login.jsx`, commit 948ae5f) The log-in or create-account switch (17 tall), "All sign-in options" (16) and Show password (32) now have 44-point tap areas, the first two through an invisible box as the sheet's other links already do. "Forgot?" (15) sits in a 35-point gap between the two inputs, so its box fills that gap and no more (measured 34). Nothing moves on screen.
8. **More buttons in the browser's font.** (`src/app.css`, `src/screens/ProfileScreen.jsx`, commit f7589bd) The nine Settings rows (Sign in, Sign out, Help and FAQ, Delete account and the rest), the mate page's "⋮" and the example card's close set no font. Measured: every visible text on Settings, Help and a mate's page is Inter after it. This is the second round of the same fault; a global `button { font-family: inherit }` would end the class, and touches every button, so it is HQ's call. Picture: `settings-signed-in-top-393.png`.
9. **Eight more taps under 44.** (`src/App.jsx`, `src/screens/PrivacyScreen.jsx`, `src/components/InstallCard.jsx`, `src/screens/ProfileScreen.jsx`, `src/screens/signedProfile.css`, commit 68e49d9) Through the existing `.hit44` box, nothing moves: the back buttons of Help and FAQ, Known issues and Privacy, the install card's close and Install, the name editor's tick and cross, and the mate page's "more". The friend request's decline cross reaches 44 across as well as down. Measured with a point-by-point probe: each was 36x36 or less (the close 28x26, Install 86x40) and is now 44x44 (Install 86x44).
10. **Contrast and token colours.** (`src/screens/history.css`, `src/screens/DailyScreen.jsx`, `src/app.css`, `src/screens/SettingsScreen.jsx`, commit fd3886c) History's "not played" dash was 1.44:1, now `--t3` (5.57:1, the one token above the 3:1 a mark needs; its weight is for the design review). History's red cross and the repair card were `#FF6B6B`, now `--wrong`. The streak card's two oranges now agree. Profile's "YOU ARE HERE" was white on green (2.09:1), now `--grn-ink` (8.02:1). The signed-in email in Settings lost its 0.7 opacity (4.05:1 to 7.1:1). Pictures: `history-regular-393.png`, `history-long-streak-shields-393.png`, `history-streak-repair-393.png`, `profile-guest-rated-foot-393.png`, `settings-signed-in-top-393.png`.
11. **Profile's offline note never changed.** (`src/screens/ProfileScreen.jsx`, commit fdb45ea) The mates seat read `navigator.onLine` as it drew, and going offline draws nothing by itself, so a load that failed online kept "Could not load" on a flight. The Profile now draws again on the `online` and `offline` events (a `useReducer`, so the golden test's order of `useState` calls is untouched). Measured: "Back when you're online" after going offline. Picture: `profile-signed-offline-393.png` (the "new version" banner in its left half is an artefact of this session's test builds, not part of the fix).
12. **A Privacy address ran off the screen at 320.** (`src/screens/privacyStyles.js`, commit b96ef56) An unbroken "policies.google.com/technologies/partner-sites" ran 2 points past the right edge. The shared paragraph and list styles (Privacy, Help, Known issues) now allow a long word to break. Measured: nothing off the edge at 320.

Fixes 8 to 10 each carry their own update to `tests/unit/i18n-screens.golden.json` (and fix 10 to `tests/unit/history-tab.test.js`), done the way that test asks: the old golden rewritten by one stated rule equals the new render byte for byte, with an INTENDED CHANGE note in the test. Each of the ten commits passes the unit tests on its own.

Checked on this branch: `eslint src` clean, all unit tests pass (258 files, run with a dummy Supabase key), `vite build` passes, and the Home JS budget gate passes (871 KB of 909 KB), after all ten fixes. The full `npm run build` was not run here.

Dropped on purpose: two fixes to the typed-answer input. Alex, 2 December 2026: typed answers are not in use, and no question in the bank is typed. Deleting the dead `TypedInput` path from `QuizEngine.jsx` is HQ's call.

Looked at and left (not clear-cut, or a design call):
- The guest card's 7-letter labels ("NATIONS") are cut at 320, though the code says long labels shrink. `faceLabelType` is shared with the share-card image, drawn pixel for pixel to match, so changing it changes every shared image. A design call.
- A guest's typed room code drops I, O, 0 and 1 before the lookup (`App.jsx:7203`). Codes never contain them, and the shortened code then finds no room, so the player sees "no room" either way. Harmless as it stands.
- The pass-and-play Start bar overhangs each edge by 4 (`passPlay.css:67`, margin -20 on a 16 padding). The right value depends on the screen's padding at each width.
- The red confirm buttons in Settings (white on `--wrong`, 3.36:1), the lobby's "Connecting" screen without a back button, and raw server error text in English: design or copy calls.

Not fixed here (HQ's call, not a one-line bug): on the web, a data chunk that fails to load reloads to bare `/play`, which a browser sends to the front door, so the player never sees a screen's own failure text (`src/main.jsx:204-233` with `:299`). And `index.html` loads the Anton face from Google Fonts on every app start, though no app stylesheet uses it.

## Round 3 (Alex, 2 Dec 2026: "fix all the problems please that you found")

The list below is the triage, written before any fix. Each fix is one commit on top of this branch, with its unit tests green on its own. Pictures go in `fixes/round3/`. "Before" is this branch's head at `edf1230`, with the twelve fixes above.

**A. Behaviour bugs, first:**
- **Stadiums: giving up shows "20/20".** Every club is marked solved (StadiumGame.jsx:281). The real count is lost.
- **Quiz pickers: a failed download says "No questions yet for this club"** (App.jsx:5236), though the club has questions.
- **Top 10 library: Back always goes Home,** even when it was opened from a Top 10's "More lists" (App.jsx:8574 against 8536).
- **Top 10 library: the failure line says "try again" with nothing to tap.**
- **History catch-up: tapping a missed Daily 7 shows nothing while its questions load** (App.jsx:7499-7514).
- **Lobby: no back button while "Connecting to room…"** (OnlineMultiplayer.jsx:948-960).
- **Quiz screen search: WebKit draws its own clear button beside the app's ✕** (quiz.css:55).

**B. Invisible at 100%:**
- **44-point tap areas** through `.hit44` or `::after`:
  - Stadiums: Hint 29, "Hide the clubs" 36, "Start over" 35, "Show me the answers" 32, Share and "Run it again" 43.
  - The all-clubs picker: "Show all" and "Show fewer" 35, the search clear button 30.
  - Hot Streak's finish: "Run it back" 43, "Back to Home" 37.
  - Footle's "Tell us" link.
  - Profile: the name button 24 to 28, the league row 40.
  - The lobby: "Change" 34, "Share invite link" 36, "Back to Home" 39.
  - The finish's "Add friend" 32.
  - Pass and play: the swatches 40 at 320, the topic tabs 36.
- **A live announcement for a Stadiums miss,** which today is only a shake, a sound and a vibration.
- **Hex values that equal a token**, swapped for the token.

**C. Changes the look, each labelled "CHANGES THE 100% LOOK" with pictures at 100%, for Alex:**
- **Names that wrap instead of ending in "…"**: Stadiums clubs and grounds, the Quiz screen's chosen club.
- **Older-look screens moved onto the shared kit:**
  - the all-clubs picker
  - the Top 10 library's header
  - the Daily 7 score-only review
  - the lobby's loading screen
- **Off-rule colour and glow removed:** club-colour gradients on rows, Stadiums' green glow, and solid greens beyond the one main button (the lobby's name Save, "Add friend", Join while typing).
- **The red confirm buttons in Settings:** white on `--wrong` is 3.36:1.
- **The pass-and-play Start bar's 4-point overhang.**

**D. Copy, last and alone, in English and Spanish together:** the flagged em dashes, emoji used as icons in toasts, Title Case, "Couldn't start mode", and "1 pts".

**Skipped, with reasons:**
- **The Draft pitch names:** HQ is holding them for the design session's Draft ruling.
- **Typed answers:** Alex says they're not in use.
- **Ballpark:** a prototype nothing links to, so a fix there helps no player and adds review.
- **The guest card's labels at 320:** they share sizing with the share image. PR #78 keeps the card's size under Larger Text.
- **Items that are design rulings, not faults:**
  - Hot Streak's option D below the fold with a long question.
  - Raw server error text in English.
  - The FAQ's old screen names (left for the copy pass if Alex wants them).

**Overlap with PR #78:** both PRs edit the same `.settings-row` line in `src/app.css`: `f7589bd` here and `8ec62a9` there. Round 3 avoids the lines #78 changed (`.gh-sub`, the `.t7s-*` rows, `.hs-day`, `.tab-pill`, `.onboard-title`, `.settings-row`), and any commit that must touch one names it.

### Round 3: what landed on this branch

Each line is one commit. Every commit passed the full unit test run and `eslint src` on its own. **Look** marks a commit that changes the screen at 100% text, so it needs Alex's yes. The rest are identical at 100%, or change only a failure, loading or wait state. Pictures are in `fixes/round3/`, before on the left.

**Multiplayer and pass and play**
- `c89bf42` Lobby: a back button while "Connecting to room...", which leaves the room as Leave does.
- `edb6d2c` Lobby: that back button leaves at once, not after the server answers.
- `30f77a2` Six small controls take 44-point taps. Nothing moves.
- `7874926` **Look.** Join, the lobby's name Save and Add friend take the soft green, so one solid green stays per screen.
- `e165225` **Look** (a few points). The pass-and-play Start bar sits inside the page's column, no longer 4 past each edge.

**Finishes, Profile, Settings, Daily 7**
- `51080c9` Hot Streak and True or False finish: 44-point taps. Nothing moves.
- `87bd58d` **Look at 337 wide and under** (369 in Spanish). Footle's "Tell us" link is 44 to the thumb on a small phone.
- `2a036cd` Profile: the name button is 44 to the thumb. Nothing moves.
- `72a2637` Ball IQ card: the league row is 44 to the thumb. Nothing moves.
- `e925a19` **Look.** Settings: the red confirm buttons take dark ink (5.81:1, was 3.36:1).
- `7b25800` **Look.** Daily 7 review: on the shared kit, the house type set and lucide marks.

**Stadiums**
- `a9193f2` Giving up no longer reads as 20/20. The real count is kept and shown.
- `54a6d78` Six text buttons take 44-point taps. Nothing moves.
- `3a13038` A miss is announced to screen readers, in English and Spanish.
- `52e8add` **Look.** Club and ground names wrap instead of ending in "...".
- `dec0f49` **Look.** No green glow under Share.
- `4cdaafe` **Look** (slight). Off-token colours moved to the nearest token.

**Quiz pickers, Top 10 library, History catch-up**
- `37ed668` A failed club download says it did not load, not "No questions yet for this club".
- `45d7b04` That line no longer promises "tap the club again" (see "Left" below).
- `6a7b3b7` Top 10 library: Back returns to the Top 10 it was opened from, on screen and with Android's back button.
- `387c592` Top 10 library: a Try again button under "The lists did not load".
- `70361f3` History: the Daily 7 catch-up shows "Getting your questions" while it loads.
- `4fa88e2` Quiz screen: one clear button in the club search, not WebKit's as well.
- `41d921a` All clubs: Show all, Show fewer and the search clear take 44-point taps. Nothing moves.
- `0b8dd26` **Look** (a long name at 320 only). The Quiz screen's chosen club wraps.
- `f991984` **Look.** All clubs drawn with the Quiz screen's kit: the club colour only on the small badge, no gradients or glowing badges.
- `d4b5ce1` **Look.** Top 10 library: the shared game header, and your club's card loses its colour wash.

**Stitch-up and the Mystery Player race**
- `fe0b06c` Stitch-up: "Copy link" confirms on itself, not on "Send it".
- `94f5a12` Stitch-up: a link whose player has left the game says so, not "broken or cut short". New keys in English and Spanish.
- `cd75366` Race: the loading and failure lines are styled.
- `1323555` Race: a Try again button under "Couldn't load the players."
- `ba1d0de` Stitch-up: the taunt chips and text links take 44-point taps. Nothing moves.
- `2029891` Race: "Change topic or mode" takes a 44-point tap (the class is shared, so pass and play's end and Top 10 in turns get it too). Nothing moves.
- `4e70eab` **Look.** Stitch-up: the hidden clubs reach contrast; only the crest stays faded.
- `952759e` **Look.** Stitch-up: player and club names wrap.
- `ca06112` **Look.** Race: the title wraps at every width (the Spanish one was cut at 393).
- `9f8899c` **Look.** Stitch-up: weight 800 at most, sizes on the house set.
- `2d52003` **Look.** Race: the guesser's name in a guess row is 13.5, not 12.5.

**Left, with reasons**
- **A working retry for a failed club download.** In WebKit, once the question file has failed, the page never asks for it again, even after the connection is back (tested with a real 404). The fix belongs in the question loader or the build, so it is HQ's.
- **Stitch-up's refused name in the guess field.** Wrapping a long name inside the one-line field breaks the field's shape. A design ruling.
- **"gil paja" in lower case** in `src/data/mysteryCareers.json` and `src/data/stitchCareers.json`: data, so it goes through the question-bank process.
- **Stitch-up's receiver title under Larger Text at 320:** it is the shared `.gh-name`, so it belongs to PR #78.
- **Dead code:** the "More coming soon" sheet in `ClubQuizScreen.jsx` can never open.

**Copy pass (D).** Words only, English and Spanish in the same commit where the Spanish needed it. The look does not change. Every before and after string is in its commit message.
- `5c6803a` Toasts lose their emoji and em dashes. "Couldn't start mode" becomes "The questions did not load. Check your connection." (the words the club quiz already uses).
- `e3e6f16` Hot Streak reads "1 pt", not "1 pts", through the app's existing plural lookup.
- `678f6db` Sentence case: Sound effects, Privacy policy, Clear my stats, Delete account, Delete forever, Club quizzes, Name the stadium.
- `9c96088` The same "Privacy policy" and "Delete account" on the sign-in link, the FAQ and the Privacy screen's title.
- `277e0fd` Sign-in and account: 27 lines lose their em dashes.
- `937217c` History: the catch-up label reads "Play yesterday's Daily 7", like its neighbours; the shield line loses its dash.
- `147226c` Stadiums: on-screen lines lose their dashes, the finish titles their emoji. The share text is unchanged.
- `3e24f52` Club pickers: three lines lose their dashes.
- `609ba22` The other 31 toasts (streaks, games played, rooms, rematches, failures) lose their emoji and em dashes. Spanish only loses its emoji.

**Copy left out:**
- **Onboarding's `ob.right` and `ob.wrong`:** a test ties them to `index.html`'s pre-boot shell, so they change together with the shell. HQ's call.
- **Emoji drawn as pictures, which is icon work:**
  - the football on the quiz's empty state
  - 🔒 and ✅ in the reset overlay
  - ⚽️ in the username sheet
  - 💔 in History's repair banner
  - the multiplayer trophy and wave
  - the install card's ⚽, and the "⚽" before the brand line on three overlays
- **Share text:** Stadiums' and Ballpark's share lines.
- **The Privacy screen's own body text** still has em dashes. It is a legal page, so its wording is left as it is.

## Round 4: emoji drawn as pictures become drawn icons (2 Dec 2026)

Alex, on Hot Streak's header: emoji "looks really bad and not in our design". The craft floor: "Icons are drawn, from a real library or authored SVG, in one consistent stroke and weight." Each commit changes the 100% look, so each needs Alex's yes. Pictures are in `fixes/round4/`, before on the left. Each commit passes the unit tests and `eslint src` on its own.

- `1d78a06` Quiz, failed load: the 36px football becomes an alert mark in a new shared round well (`.mark-well`, with green, red and gold forms).
- `759686d` Reset password: 🔒 becomes a key, and ✅ a tick in a green well.
- `952840f` Username sheet: the 88px football with its shadow becomes a person mark in the well.
- `d2e5e52` History, wide window: 💔 in the repair banner becomes a broken-heart icon. The phone banner already drew it.
- `c21f78f` Multiplayer: ⚔️ on the entry screen, and 🏆 🏅 🤝 👋 on the finish, become drawn marks in the well.
- `298a896` The install card, the install banner and the brand lines on Help, Known issues and Privacy: ⚽ becomes the app's own icon, as Settings' About card already has it.
- `148a6d9` The guest scouting report: 📊 📜 🛡️ ⭐ 🌍 become icons like the other rows. The share card is unchanged.

- `d5a0f0f` Multiplayer results: the podium shows 1, 2, 3 (gold for the winner), not medal emoji; the list shows every place as a number; the finish line reads "You finished 4th" (es "Has quedado 4.º"), not "You finished 4 place".
- `59d1002` App: the "hit a snag" card, the "Who should we say it's from?" sheet and the rate prompt lose their 40 to 48px ⚽. An alert mark, a share mark in the green well, and the app's own icon.
- `f9a5ade` Profile, wide window: the league ratings grid draws the same five face icons as the scouting report. Flags stay.

The Multiplayer copy pass (`d82d3c4`) took out 🔑 ⚡ and the two em dashes from the round 4 list, and made "Join with code" sentence case.

**Still emoji, left on purpose or for a ruling:**
- League flags in the grid and the scouting report: they name a country, so they stay.
- ballIqCard.js and the share images: the share card is its own design.
- The 🔍 on the wide scouting report's heading, and "Loving it! 😄" on the rate prompt's button: small, left for Alex's word.

## Round 5: batch 7's bugs and invisible fixes (2 Dec 2026)

Batch 7 (`f66e467`, notes in `batch-7-*.md`) found bugs and invisible problems on Leagues, Stump, Top 10 in turns and the reviews. Round 5 fixes the ones that need no ruling. Each commit passes the unit tests and `eslint src` on its own.

- `2cef2d1` Leagues: the join sheet opens at rest, so the keyboard no longer covers the first screen a stranger sees (as the create sheet since 17 Nov).
- `0e3aeae` Leagues: the table's two empty column headers say "Position" and "Player" to screen readers.
- `7b85b58` Stump: the bet line names the category in words, "(International)", not "(WorldCup)", in Spanish too.
- `ec908f0` Stump: the verdict is announced to screen readers.
- `b2ad0e2` Top 10 in turns: a failed load offers "Try again". This adds a link on the failed screen only.
- `618d56b` Reviews: a right answer is announced as right.
- `56c81bd` Reviews: the 7-day strip is a labelled list, and each day says played, missed or pending to screen readers.

Nothing else moves on screen. One fix was dropped: restoring the Top 10 in turns input's focus ring would show on every tap, so it is a look change.

**Left for a ruling or a later round (batch 7):**
- The Footle review screen is dead code: Home is handed the handler that opens it and never calls it. Wire it up or delete it.
- Stump: an unknown question id lands on Home with no message.
- Look changes: names cut on Leagues (headline, header, Home's league row) and Top 10 in turns (rows, Spanish chips), the rules sheet's dead chevron pill, Stump's emoji and old header, the reviews' faint missed day and 10 to 11px labels, the "wasn't recorded" state with no next step, Top 10 in turns' 34 hard-coded colours, small Save pill and links on Leagues.
