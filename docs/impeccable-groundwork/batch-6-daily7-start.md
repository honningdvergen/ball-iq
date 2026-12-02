# Batch 6: Daily 7, before the first question and around it (groundwork for an Impeccable review)

Source: Home's Daily 7 row (`src/screens/HomeScreen.jsx:481-489`, drawn at 561), the start handler `startMode` (`src/App.jsx:5052-5150`), the start overlay (`src/App.jsx:7581-7589`, `src/app.css:69-70`, `ScreenLoading` at `src/App.jsx:2516`), the saved run (`src/lib/dailyRun.js`), the archive start `playDailyForDate` (`src/App.jsx:7499-7514`), the score-only review `viewDailyScore` (`src/App.jsx:7517`) and `DailyReviewScreen` (`src/screens/ReviewScreens.jsx:70-160`), and History's catch-up arrow (`src/screens/DailyScreen.jsx:1181-1195`). The question screen itself is `QuizEngine.jsx`, covered in batch 3; here only its first question and header are looked at.
States script: `lib/batch-6/daily7-start.mjs` (screen name `daily7start`), run by `capture-batch-6.mjs`.

Capture status: tested in WebKit (Playwright 1.64, Linux) here on 2 December 2026 at 393x852 and 320x568: 26 ok, 0 skipped (13 states).

Spoiler rule: the page's clock is 5 days back, so the page's "today" is a past day. The History catch-up plays the day before that (6 days back in real time). No question, option or answer is written in the script or in this note. Seeded scores carry no answers.

## 1. States the player can see

| State | Trigger | File:line | Classes that draw it | Capture name |
|---|---|---|---|---|
| Home row, not played | today's Daily 7 not begun | HomeScreen.jsx:481-489, 561-570 | `.todays-seven-secondary.is-mode.daily-row`, `.t7s-icon` (lucide `ClipboardList`), `.t7s-name` "Daily 7", `.t7s-sub` "7 questions · ~3 min" (en.js:98), `.t7s-cta` "Play" | `daily7start-home-row-new-<w>` |
| Start overlay | Play tapped and the question chunk not yet in cache; fades in only after 260 ms | App.jsx:7581-7589; app.css:69 | `.starting-quiz` (fixed, full screen, `--bg`), `ScreenLoading`: a 38 px spinner and "Getting your questions…" (13.5/700) | `daily7start-loading-overlay-<w>` |
| Start overlay, slow | the same wait past 8 s (`SCREEN_SLOW_MS`, App.jsx:2501) | App.jsx:2546-2560 | adds "This is taking longer than it should. It may need a connection." (en.js:2052) and a green "Back to Home" button | not captured (the capture is taken at 0.9 s) |
| Question 1 of 7 | Play, chunk in cache | App.jsx:5052-5131, then `QuizEngine` | the quiz screen straight away: header badge "Daily 7", "01 / 07", the first card and four tiles. There is no intro, rules card or countdown | `daily7start-question-1-<w>` |
| Home row, in progress | one or more answered and the quiz left | HomeScreen.jsx:484; lib/dailyRun.js:67 (`dailyRunAnswered`) | `.t7s-sub` "In progress · 1 of 7" (en.js:99), `.t7s-cta` "Continue" (en.js:88) | `daily7start-home-row-in-progress-<w>` |
| Resumed at question 2 | Continue | lib/dailyRun.js:57 (`loadDailyRun`) | the quiz on "02 / 07" | `daily7start-resumed-question-2-<w>` |
| Home row, done | today's score saved | HomeScreen.jsx:483 | `.daily-row.is-done`, `.t7s-sub` "Done · 4/7" (en.js:90), `.t7s-cta` "Review" | `daily7start-home-row-done-<w>` |
| Review, score only | Review tapped on a day saved with no answers (an older save, or a day synced from another phone) | App.jsx:7517-7531; ReviewScreens.jsx:70-152 | `.page-hdr` with `.back-btn`, a `.settings-card` with the date (13), the score (22/700) and a line (13), then an italic 13 px line "Full review wasn't recorded for this day." (en.js:727; ReviewScreens.jsx:146-152) | `daily7start-done-review-empty-<w>` |
| Review with answers | the same, with `wrongAnswers` or `allAnswers` saved | ReviewScreens.jsx:115-143 | `.ds-eyebrow.settings-section-title` heads, rows with text "✗" (`.wr-x`) and "✓" (`.wr-tick`) | not captured: it would show a past day's answers |
| Already played, by link | `?game=daily` (or any `startMode("daily")`) when today is done | App.jsx:5054-5057 | Home, and a toast: "[calendar emoji] Already done today [em dash] 4/7, come back tomorrow" (en.js:2149) | `daily7start-already-played-toast-<w>` |
| Start failed | the question chunk or the draw throws | App.jsx:5132-5134 | Home, and a toast "[warning emoji] Couldn't start mode" (en.js:2152) | `daily7start-load-failed-<w>` |
| History catch-up | yesterday's Daily 7 not played (`m.isYesterday && !m.t7Done`) | DailyScreen.jsx:1181-1195; App.jsx:7499-7514 | `.hs-play.is-bare` with `aria-label` "Catch up [em dash] play yesterday's Daily 7" (en.js:786), then the quiz on that day's seven | `daily7start-archive-yesterday-question-1-<w>` |
| Catch-up failed | `getDailyQsForDate` throws, or the day has no questions | App.jsx:7502-7508 | a toast: "[warning emoji] Couldn't load questions [em dash] check your connection" (en.js:2178) or "No questions available for that day" (en.js:2179) | not captured |

Edge states:

| Edge | What happens | Capture |
|---|---|---|
| 320 wide | the row and the first question fit; the already-played toast wraps to two lines (288x54) | every `-320` picture |
| Long names | no names before the first question; the row's copy is fixed | n/a |
| Spanish | "7 preguntas · ~3 min", "Jugar"; the quiz header badge stays "Daily 7" (a product name, QuizEngine.jsx:564) | `daily7start-home-row-new-es-<w>`, `daily7start-question-1-es-<w>` |
| Large text | zoom stand-in (harness `textScale` 1.3) on question 1 | `daily7start-question-1-large-text-<w>` |
| Empty | the score-only review | `daily7start-done-review-empty-<w>` |
| Offline | a cold start with no network fails to the "Couldn't start mode" toast; the slow overlay shows first if the chunk hangs | `daily7start-load-failed-<w>` |
| Signed out | the default (guest) in every state | all |
| Already played | the toast state and the done row | as above |

## 2. How to reach each state

Common setup: `daysBack: 5` (the page's today is 5 days back), clock at 12:00 Europe/Oslo, guest seeds from the harness.

- **home-row-new**: open `/play?tab=home`, wait for `.daily-row`.
- **loading-overlay**: hold back `/assets/questions-*.js` for 25 s, open Home, tap the row, wait 0.9 s.
- **question-1**: open `/play?game=daily`, wait for `.qq-q`.
- **home-row-in-progress**: question-1, tap the first tile (right or wrong does not matter), leave by the back tile and confirm the leave sheet, open Home.
- **resumed-question-2**: home-row-in-progress, then tap the row.
- **home-row-done**: seed `biq_daily_<today>` = `{ "score": 4 }` (no answers), open Home.
- **done-review-empty**: home-row-done, then tap the row.
- **already-played-toast**: home-row-done's seed, open `/play?game=daily`, wait for `.toast`.
- **archive-yesterday-question-1**: seed days 2 and 3 back as played (Daily 7 scores, a placeholder Footle) and `biq_login_streak` last counted 2 days back. Open `/play?tab=daily`, tap `.hs .hs-play.is-bare[aria-label*="Daily 7"]` (yesterday's arrow, not today's play button), wait for `.qq-q`. The question shown was checked to differ from the page's today.
- **question-1-es**, **home-row-new-es**: as above with `lang: 'es'`.
- **question-1-large-text**: question-1 with `textScale: 1.3`.
- **load-failed**: spend the chunk reload guard first (`sessionStorage biq_chunk_reload`, as batch 2 does), then abort `questions-*.js` and `dailyDraw-*.js`, open Home and tap the row.

## 3. Capture script

`lib/batch-6/daily7-start.mjs` holds 13 states. Run: `BIQ_ONLY=daily7start node docs/impeccable-groundwork/capture-batch-6.mjs`. Measured in WebKit on Linux on 2 December 2026; the Mac run should confirm:

- **Fonts:** every visible text is Inter in every state.
- **Cut-off text:** none at either width, in English or Spanish, and none under the large-text stand-in.
- **Off the right edge:** none.
- **Small taps:** none on these screens. The only ones listed are the website's own app bar ("Multijugador", "Perfil" at 320 in Spanish), which belong to the app bar.
- **The overlay:** covers the whole page, website header included, so a slow first tap shows a spinner and one line on an empty screen.
- **The toast:** at 320 the already-played line wraps to two lines (288x54).

## 4. Impeccable rules that bear on it

- critique-rubric.md: "Error messages should use plain language, precisely indicate the problem, and constructively suggest a solution." and "Actionable recovery suggestions".
- critique-rubric.md: "Loading indicators during async operations".
- critique-rubric.md: "**Fix**: Always show current location (breadcrumbs, active states, progress indicators)." (The Hidden Navigation)
- critique-rubric.md: "Keep users informed about what's happening through timely, appropriate feedback."
- critique-rubric.md: "Empty states that show nothing useful ("No results" with no guidance)".
- critique-rubric.md, heuristic 4 (Consistency and Standards): "Visual consistency (colors, typography, spacing, components)".
- craft-floor.md: "**States:** hover, disabled, loading, error, empty."
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system. Icons are drawn, from a real library or authored SVG, in one consistent stroke and weight."
- clarify.md: "internal jargon or assumed knowledge;"
- onboard.md: "Provide real functionality in onboarding, not separate tutorial mode". The Daily 7 has no intro and goes straight to a question, which fits this.
- House rules:
  - App.jsx:7581-7584: the overlay "fades in AFTER 260ms ... so a warm cache ... never flashes it".
  - DESIGN.md:208: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
  - DESIGN.md:228: "Sentence case everywhere. Uppercase exists only in the 12px label."
  - DESIGN.md:250: "Flat. Depth is expressed by surface tone, not by shadow".
  - Type steps: `src/screens/signedProfile.css:16` ("type at 11 / 13.5 / 16 / 24 and nothing between") and DESIGN.md's ramp (section 22, title 15, body 15, caption 13.5, meta 12.5, label 12).
  - Alex's copy rule for this work: no em dashes, no emoji.

## 5. What is already wrong from the code alone

Facts only.

1. **The already-played toast carries an emoji and an em dash:** "[calendar emoji] Already done today [em dash] {n}/7, come back tomorrow" (en.js:2149). The Spanish line keeps the emoji and uses a colon (es.js:2106). It also tells the player the day is done but gives no way to the review; the Home row beside it does.
2. **The start failure is vague and has no way forward:** "[warning emoji] Couldn't start mode" (en.js:2152; Spanish es.js:2109). "Mode" is an internal word, the line does not say what failed (the questions did not load) or what to do. The catch-up path's own failure says "check your connection" (en.js:2178), so the two starts of the same game fail with different lines.
3. **The catch-up tap shows nothing while it waits.** `playDailyForDate` awaits `getDailyQsForDate` with no overlay (App.jsx:7499-7514); only `startMode` sets `startingQuiz` (App.jsx:5058). On a cold cache the History arrow does nothing visible until the chunk lands.
4. **An archive Daily 7 does not say which day it is.** The header badge is "Daily 7" for every daily (QuizEngine.jsx:566), and `dailyDay` is passed only when the day is today (App.jsx:8642). Other archive games show "From the archive" under their name (batch 5, History). The results do know (`dailyArchive`, App.jsx:6670).
5. **The catch-up label has an em dash** and a different pattern from its row's other arrows: "Catch up [em dash] play yesterday's Daily 7" (en.js:786) beside "Play yesterday's {g}" (en.js:758). Spanish uses a colon (es.js:679).
6. **The score-only review is built from older parts:**
   - `.page-hdr` and `.back-btn` (ReviewScreens.jsx:90-91), not the shared `GameHeader` that the quiz and the other daily games use.
   - inline sizes 13 and 22 (ReviewScreens.jsx:95, 98, 101, 105, 148); 22 is the section step, not a score size, and there is no 13.5.
   - a `.settings-card` box around the score (ReviewScreens.jsx:94).
   - the empty line is italic 13 px (ReviewScreens.jsx:146-152), the only italic in the flow.
   - with answers, text "✗" and "✓" as icons (ReviewScreens.jsx:137, 140) and `.ds-eyebrow` uppercase heads (ReviewScreens.jsx:117, 128), with an inline 11 px count (ReviewScreens.jsx:119).
7. **The empty review is a dead end:** "Full review wasn't recorded for this day." (en.js:727) is the whole page under the score. It does not say why or point anywhere.
8. **The start overlay's slow state names Home, not a retry** ("Back to Home", App.jsx:2552-2559). After 8 s a player can only leave; there is no "try again".
9. **The Home row's sub line uses a tilde for "about"**: "7 questions · ~3 min" (en.js:98).
