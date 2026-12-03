# Batch 6: The quiz pickers (groundwork for an Impeccable review)

Two screens:
- **The Quiz screen** (`src/screens/QuizScreen.jsx`, `src/screens/quiz.css`), the one picker for every ten-question topic. It is reached from Home's Quiz row or from `/play?game=leaguequiz`.
- **The all-clubs screen** (`src/screens/ClubQuizScreen.jsx`, with `.page-hdr`, `.mode-list`, `.mode-item` and `.mi-*` from `src/app.css`), behind the Quiz screen's "All 157 clubs" row or `/play?game=clubquiz`.

States script: `lib/batch-6/quiz-pickers.mjs` (screen names `clubpick` and `leaguepick`), run by `capture-batch-6.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 48 ok, 0 skipped. Every picture was opened and checked. These are pickers, not daily puzzles, so the spoiler rule does not reach them: a round's first question is shown, never answered.

## 1. States the player can see

### The Quiz screen (phone list, under 1024 wide)

| State | Trigger | File:line | Classes | Capture |
|---|---|---|---|---|
| Opened from Home | Home's Quiz row (`setScreen("quiz-topics")`, HomeScreen.jsx:759); the topic is Everything | QuizScreen.jsx:230-316, App.jsx:8403-8418 | `.qz-screen.is-list`, `.qz-top`, `.qz-title`, `.qz-line`, `.gp-list.qz-card.qz-every`, `.qz-row`, `.qz-chip.is-on`, `.qz-tick`, `.home-section-title`, `.qz-foot`, `.qz-sum`, `.qz-start` | `leaguepick-from-home-<w>` |
| Opened with a league picked | `?game=leaguequiz`: `startMode("leaguequiz")` picks Premier League (App.jsx:5051) | QuizScreen.jsx:170-173 (the "builds your EPL rating" line) | as above, the Premier League row `.is-on` | `leaguepick-league-door-<w>` |
| The foot of the list | scrolled to the end: Themes, Legends, "Not ten questions", Stadiums | QuizScreen.jsx:275-313 | `.qz-flag`, `.qz-lead`, `.qz-era`, `.qz-row.is-big.qz-stadiums`, `.qz-sub`, `.qz-pad` | `leaguepick-foot-<w>` |
| Club search with matches | typing in the Clubs card ("man"): the three clubs give way to the matches, best first (`findClubs`, lib/clubSearch.js) | QuizScreen.jsx:157-158, 251-265 | `.qz-find`, `.qz-in`, `.qz-clear`, `.qz-disc` | `leaguepick-search-results-<w>` |
| Club search, no match | a name nothing matches | QuizScreen.jsx:266 | `.qz-row.qz-none` | `leaguepick-search-empty-<w>` |
| A club picked | a club row tapped: tick, green wash, the footer names it | QuizScreen.jsx:159-165, 181 | `.qz-row.is-on`, `.qz-sum strong` | `leaguepick-club-picked-<w>` |
| A long club name picked | "Borussia Mönchengladbach", found by searching "monchen" | QuizScreen.jsx:261 | `.qz-name` (ellipsis) | `leaguepick-club-long-name-<w>` |
| Spanish | `biq_lang=es` | the `qz.*` keys in es.js | as above | `leaguepick-es-<w>` |
| Large text | the harness's zoom stand-in at 130% | quiz.css (px sizes) | as above | `leaguepick-large-text-<w>` |
| Loading | the lazy `QuizScreen` chunk held back | App.jsx:152 (`withSuspense`, "Loading quiz") | the shared screen loader | `leaguepick-loading-<w>` |
| A round's first question | Start quiz with Premier League | App.jsx:8407 (`launchLeagueQuiz`) | the quiz engine's `.qq-*` | `leaguepick-first-question-<w>` |
| Keyboard up | the field focused while the keyboard is shown: the footer steps aside (`is-typing`, `kbInset > 0`) | QuizScreen.jsx:150, 231; quiz.css (`.is-typing .qz-foot`) | `.qz-screen.is-list.is-typing` | not captured: a headless browser draws no keyboard |
| The wide window (1024 and up) | the pills layout | QuizScreen.jsx:317-376 | `.cf-chip`, `.qz-chips`, `.qz-run` | not captured (batch scope is the phone) |

### The all-clubs screen

| State | Trigger | File:line | Classes | Capture |
|---|---|---|---|---|
| Top | `?game=clubquiz` (`setScreen("club-quiz")`, App.jsx:5047) | ClubQuizScreen.jsx:56-131 | `.page-hdr`, `.back-btn`, `.page-title`, an inline-styled `input`, `.mode-list`, `.mode-item`, `.mi-icon`, `.mi-name`, `.mi-arrow` | `clubpick-top-<w>` |
| A league opened | "Show all 46" under England & Wales | ClubQuizScreen.jsx:143-179 | inline-styled `button[aria-expanded]` | `clubpick-section-open-<w>` |
| The foot | the last sections, then "Missing your club?" | ClubQuizScreen.jsx:187-190 | inline-styled card | `clubpick-foot-<w>` |
| Search with matches | "man" | ClubQuizScreen.jsx:65-131 | `.mode-list` (flat, sections hidden) | `clubpick-search-results-<w>` |
| Search by nickname | "spurs" | ClubQuizScreen.jsx:69 (`findClubs`) | as above | `clubpick-search-nickname-<w>` |
| Search, no match | a name nothing matches | ClubQuizScreen.jsx:103-106 | inline-styled line (`cq.none`) | `clubpick-search-empty-<w>` |
| A long club name | "Borussia" (Borussia Mönchengladbach, 24 letters) | ClubQuizScreen.jsx:119 | `.mi-name` (wraps, not cut) | `clubpick-search-long-name-<w>` |
| Spanish | `biq_lang=es` | the `cq.*` keys in es.js | as above | `clubpick-es-<w>` |
| Large text | the zoom stand-in at 130% | app.css px sizes | as above | `clubpick-large-text-<w>` |
| Loading | the lazy `ClubQuizScreen` chunk held back | App.jsx:147 ("Loading clubs") | the shared screen loader | `clubpick-loading-<w>` |
| A club's first question | a club row tapped | App.jsx:8396-8401, 5155-5245 (`launchClubQuiz`) | the quiz engine's `.qq-*` | `clubpick-first-question-<w>` |
| Thin pack | fewer than ten of the club's questions are fresh in the 14-day seen history: a toast, once per club per day | App.jsx:5213-5215, 510-520 (`biq_pack_thin_notice`) | `.toast` (`ts.packDone`) | `clubpick-thin-pack-toast-<w>` |
| The round cannot start | the bank and the legacy fallback fail to load: the toast says the club has no questions | App.jsx:5236 (`ts.noClubQs`); 5241-5242 (`ts.clubFail`) | `.toast` | `clubpick-start-failed-<w>` |
| "More Coming Soon" sheet | `showProModal` | ClubQuizScreen.jsx:191-200 | inline-styled sheet, `.btn.btn-p` | unreachable: nothing sets it to true (section 5) |

### Edge states

- **Long names:**
  - The all-clubs list wraps "Borussia Mönchengladbach" to two lines.
  - The Quiz screen cuts it to "Borussia Mönchenglad…" at 320 (measured).
  - The footer's summary prints it whole.
- **320 wide:**
  - The Stadiums row's line is cut: "Name every ground in a l…" (measured).
  - Every other row fits.
- **Large text:** see section 3.
- **Spanish:** both screens are translated. The site header's "Get app" becomes "App".
- **Empty:** the no-match lines (captured). Both lists are fixed data, so a list is never empty.
- **Loading:** captured for both chunks.
- **Error:** the round failing to start (captured). The list screens hold no network data.
- **Offline:** a club tapped while offline takes the same path as "the round cannot start" if the bank is not cached yet: the player reads "No questions yet for this club" (section 5).
- **Signed out:** these are the harness's guest states.
  - A signed-in player's card league changes the "builds your … rating" line (QuizScreen.jsx:170-173, `faceAbbrForCat`).
  - Signed-in states are not captured.
- **Already played:** does not apply. These are not dailies.

## 2. How to reach each state

- **Base:**
  - Every state starts as the harness's guest: `ballIQ_guestMode=true`, `biq_onboarded=1` and `biq_consent_analytics=denied`.
  - It runs in a browser tab, so the website's header and app bar sit above the screen.
  - No clock change is needed.
- **The Quiz screen:**
  - **Opening it:** open `/play?tab=home` and tap `.quiz-entry` (topic Everything), or open `/play?game=leaguequiz` (topic Premier League).
  - **Search:** fill `.qz-in`, then blur it. The screen scrolls the field to the top on focus (QuizScreen.jsx:202).
  - **Club rows:** tap rows inside `section[aria-labelledby="qz-h-Clubs"]`. The Everything row has the same `.qz-chip` class.
- **The all-clubs screen:**
  - **Opening it:** `/play?game=clubquiz`.
  - **Opening a league:** `button[aria-expanded="false"]`.
  - **Search:** the screen's only text input.
- **Thin pack:**
  - Seed `biq_seen_history_v2` with every bank id (`q:<id>`) seen two days ago, read from `src/questions.js` at run time, and remove `biq_pack_thin_notice`.
  - Tap the first club; the toast shows over its first question.
- **The round cannot start:**
  - Abort `/assets/questions-*.js` and `/assets/legacyClubQuestions-*.js` before the screen opens (it prefetches the bank on open, ClubQuizScreen.jsx:50).
  - Pre-spend main.jsx's one chunk reload: `sessionStorage biq_chunk_reload = now`. Without that, the reload lands on bare `/play`, which a browser sends to the front door.
- **Loading:** hold `/assets/ClubQuizScreen-*.js` or `/assets/QuizScreen-*.js` for eight seconds.
- **Spanish:** the `lang: 'es'` state option (seeds `biq_lang=es`, locale es-ES).
- **Large text:** `textScale: 1.3`, which in the harness is CSS zoom on the page.

## 3. Capture script and what it measured

`lib/batch-6/quiz-pickers.mjs` covers 24 states at both widths: 13 for the all-clubs screen and 11 for the Quiz screen. Run:

```bash
BIQ_ONLY=clubpick,leaguepick node docs/impeccable-groundwork/capture-batch-6.mjs
```

Measured in WebKit on Linux (the Mac's run should confirm):

- **Fonts:** every text element is Inter, on both screens and in every state.
- **Cut text:**
  - The Quiz screen at 320: "Borussia Mönchengladbach" in its row (`.qz-name`), and "Name every ground in a league" (`.qz-sub`).
  - Under the zoom stand-in: "all topics mixed" (`.qz-era`) at both widths, and "Pick a club, a league or a theme" (`.qz-line`) at 320.
  - Nothing is cut on the all-clubs screen at any size.
- **Small taps:**
  - All-clubs, "Show all N" and "Show fewer": 361x35 at 393, 288x35 at 320, under 44 tall.
  - All-clubs, the search's clear button: 30x30.
  - The Quiz screen's rows are 50 tall, its search row 50 and Start quiz 56. Nothing on it is under 44.
- **Two clear buttons in the Quiz screen's search:**
  - With text in the field, WebKit draws its own search cancel button (it renders as "⌫") beside the app's ✕ (`leaguepick-search-*` pictures).
  - quiz.css:55 sets `-webkit-appearance: none` on `::-webkit-search-cancel-button`, which does not hide it in this WebKit. Confirm on an iPhone.
- **Off the right edge:** nothing, except the site's app bar under the zoom stand-in. The site header is outside this batch.
- **Large text (zoom stand-in):**
  - The all-clubs list holds; rows grow and wrap.
  - On the Quiz screen at 320, the fixed footer (summary in two lines and Start quiz) covers about the lower 40 percent of the screen.
  - Lines are cut as listed above.
- **Spill:** only the site header's "Get app" pill, outside this batch.

## 4. Impeccable rules that bear on it

- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system. Icons are drawn, from a real library or authored SVG, in one consistent stroke and weight." The all-clubs screen draws its arrows and clear button as text glyphs; the Quiz screen uses lucide icons.
- typeset.md: "Keep repeated roles consistent across screens and states." The two pickers are one door apart and draw a club row, a section name and a back button two different ways (section 5).
- layout.md: "Keep touch targets usable even when their visible marks are small." And: "Long text, empty states, localization, zoom, and dynamic content do not break the structure."
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration."
- quieter.md: "**Reduce color variety**: Use fewer colors more thoughtfully". The all-clubs list paints every row in its club's colour.
- critique-rubric.md, heuristic 4 (Consistency and Standards): "Visual consistency (colors, typography, spacing, components)".
- DESIGN.md:203: a club's colour "appears as a 12px dot on a club card and as the badge on a club page. It never colours a button."
- DESIGN.md:206, The One Accent Rule: "Green means 'press this to play' or 'you got it right'."
- DESIGN.md:228: "Sentence case everywhere. Uppercase exists only in the 12px label."
- DESIGN.md:222: Label is "700, 12px, 0.06em, uppercase".
- quiz.css:112: "One type scale (11, 13.5 and 16 under a title of 24)". signedProfile.css:16 gives the house set, 11 / 13.5 / 16 / 24, and the shared header adds 20.
- quiz.css:169-170: "Never a second solid fill: the one solid thing on the screen is 'Start quiz'." Measured: Start quiz is the only solid green on the Quiz screen.
- ClubQuizScreen.jsx:87-89: "16px is a HARD FLOOR" for inputs. The search keeps 16.
- ClubQuizScreen.jsx:39-44: no question counts on club rows (Alex, 2026-08-06). The section headers show how many clubs are in each league, which is not a question count.

## 5. What is already wrong from the code alone

Facts, with file:line. No redesigns.

1. **The two pickers are drawn two ways, one tap apart.** The Quiz screen (26 Nov 2026 kit) has filled cards, a filled back tile, 11px grey section labels and lucide icons. Its "All 157 clubs" row opens the all-clubs screen, which is still the older look:
   - an outlined back button (`.back-btn` border, app.css:667)
   - a 19px page title (`.page-title`, app.css:669)
   - a shadowed card per row (`.mode-item` box-shadow, app.css:686)
   - 12px uppercase section names at 0.08em (ClubQuizScreen.jsx:148)
   - a text "→" (`.mi-arrow`, ClubQuizScreen.jsx:121, 165)
   - a text "✕" clear button (ClubQuizScreen.jsx:98)
2. **Club colour fills every row of the all-clubs list.** Each `.mode-item` is a button with a linear gradient in its club's colour (ClubQuizScreen.jsx:114, 158). Each badge carries a coloured glow `0 2px 8px <club colour at 0.45>` (:115, :159). DESIGN.md:203 says a club's colour "never colours a button".
3. **Sizes outside the set (11 / 13.5 / 16 / 20 / 24) and DESIGN.md's ramp, on the all-clubs screen:**
   - page title 19 (app.css:669)
   - subtitle 13 at line-height 1.7 (ClubQuizScreen.jsx:62)
   - row name 14 (`.mi-name`, app.css:697)
   - badge letters 13 at weight 900 (:116, :160)
   - arrow 13 (app.css:699)
   - "Show all" 12.5 (:174)
   - "Missing your club?" 15 at 800 and its line 13 (:188-189)
4. **On the Quiz screen:**
   - The club disc letters are 9.5px, and 8.5px for "tight" codes (quiz.css:154 onwards), under the 11 floor.
   - The row name is `#E4E6EC` (quiz.css:139), not a token (`--tx2` is `#E8EAF0`).
5. **A gradient card outside the tokens.** "Missing your club?" is a 135° gradient of `rgba(251,191,36,…)` with a matching border (ClubQuizScreen.jsx:187). `#FBBF24` is not the amber token (`#FFC107`). DESIGN.md says no gradients.
6. **Taps under 44 on the all-clubs screen:** "Show all N" and "Show fewer" are 35 tall (padding 9px, :174), and the clear button is 30x30 (:95-96).
7. **Names cut on the Quiz screen.** `.qz-name` is nowrap with an ellipsis (quiz.css:139): "Borussia Mönchengladbach" is cut at 320. `.qz-sub` (quiz.css:142) cuts the Stadiums line at 320. The all-clubs list wraps the same name instead.
8. **A failed download reads as an empty club.** When the question bank and the legacy fallback both fail to load (offline, or a stale chunk), `launchClubQuiz` falls through to `ts.noClubQs`, "No questions yet for this club" (App.jsx:5236). The club has questions; the download failed. `ts.clubFail` ("Couldn't start club quiz", led by a warning emoji, en.js:2155) is only reached when the club table itself fails (App.jsx:5241-5242).
9. **Dead code: the "More Coming Soon" sheet.** `showProModal` starts false and is only ever set to false (ClubQuizScreen.jsx:19, 55, 192, 197), so the sheet (:191-200) cannot open. It would draw a stadium emoji, a 22px weight-900 title in Title Case (`cq.soon`, en.js:1866), and `.btn-p`'s gradient to `#16a34a` (app.css:978).
10. **Title Case:** "Club Quizzes" (`cq.title`, en.js:1839) and "More Coming Soon" (en.js:1866), against sentence case everywhere (DESIGN.md:228).
11. **Em dashes in shipped copy** these screens show:
    - `cq.sub` (en.js:1840)
    - `cq.missingSub` (en.js:1864)
    - the thin-pack toast `ts.packDone` (en.js:2153), captured in `clubpick-thin-pack-toast-*`
12. **The Quiz screen's search may show two clear buttons.** The hide rule sets `-webkit-appearance: none` on `::-webkit-search-cancel-button` (quiz.css:55), and WebKit on Linux still draws the native button beside `.qz-clear` (measured; see section 3). Confirm on an iPhone before changing anything.
