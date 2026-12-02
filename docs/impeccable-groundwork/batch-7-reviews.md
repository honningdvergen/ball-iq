# Batch 7: the review screens (groundwork for an Impeccable review)

Source: `src/screens/ReviewScreens.jsx` (327 lines): `Mini7Strip` 16-56, `DailyReviewScreen` 70-158, `PuzzleReviewScreen` 169-327. The answer rows are `ReviewQuestionCard` in `src/App.jsx:1949-1990`. The Daily 7 review opens from `viewDailyScore` (`src/App.jsx:7541-7555`), called by Home's Daily 7 row once the day is done (`src/screens/HomeScreen.jsx:487`). Styles: `src/app.css:1493-1502` (the strip), `src/app.css:1742-1749` (the rows). Copy: `src/i18n/en.js:717-727` (`rw.*`).

States script: `lib/batch-7/reviews.mjs` (screen name `reviews`), run by `capture-batch-7.mjs`. It also exports `bank()`, the run-time question and list picker that `stump.mjs` and `top10-turns.mjs` use.

Capture status: see section 3.

Spoiler rule: the Daily 7 review prints each question and its right answer. So the seven questions in these captures are not Daily 7 questions at all: they are multiple-choice bank questions the Daily 7 draw can never pick (Legends, or before the draw's era, `lib/dailyDraw.js:68-80`), that no day of the frozen Daily 7 log holds, and that no draw from 3 days ago to 400 days on holds. They are picked at run time and written only into the page's own storage for the run. The page's clock is 5 days back, so the "today" whose review opens is a past day. No question or answer is written in this note.

## What earlier batches already cover

- `batch-6-daily7-start.md:21-22, 36, 51, 98-104` captured the score-only review (`daily7start-done-review-empty-<w>`) and described the review with answers without capturing it.
- **That batch-6 description is now out of date.** Round 3 (ReviewScreens.jsx:86-91, dated 2 Dec 2026) replaced `.page-hdr` and `.back-btn` with the shared `GameHeader` (94), moved the type onto 11 / 13.5 / 16 / 20 / 24, dropped the italic empty line (146-156 is now 13.5, not italic) and swapped the text ticks for lucide marks. Batch-6 findings 6 and 7 (`batch-6-daily7-start.md:98-104`) should be read against this batch's captures, not batch 6's. The score-only state is captured again here for that reason (`reviews-d7-score-only-<w>`), not skipped.

## 1. States the player can see

| State | Trigger | File:line | What draws it | Capture name |
|---|---|---|---|---|
| Header | always | ReviewScreens.jsx:94 | `GameHeader` "Daily review" with its back tile | every state |
| Score card | always | 95-110 | `.settings-card`, 22 20 padding, centred: the date 13.5/600 `--t2` ("Today · Saturday 28 November", `rw.today`), "You scored 4/7" 24/700 with the score green at 5 or more (100), "Next challenge in 11h 59m" 13.5 `--t3` (103), the streak line with a lucide flame (105-109) | every state |
| Install banner | web only, not installed | 114 | `InstallBanner` (nothing on native or installed) | depends on the build; see section 3 |
| The last seven days | always | 115, 16-56 | `.m7-strip`: seven 38 px tiles, green when played, a faint red when missed (`.m7-miss`, 4% red fill, 10% red border, app.css:1498), dimmed before the first daily; day names 10/700 uppercase `--t3` (app.css:1502) | every state |
| Full review | `allAnswers` saved (every day finished since Phase 5x) | 116-125; App.jsx:1961-1975 | `.ds-eyebrow` "FULL REVIEW" with "4/7 correct" at 11 px (119-120), then seven `.wr-item` rows: a number or a green tick (`.wr-n` 12/700, App.jsx:1966), the question 13 `--t2` (`.wr-q`), the right answer 15.5/800 green (`.wr-a`), "Your answer: …" 12.5 `--t3` for a miss (`.wr-user`) | `reviews-d7-full-<w>`, `-foot`, `-perfect`, `-none-right` |
| Missed only (older saves) | `wrongAnswers` only | 126-145 | "MISSED 3 ANSWERS" eyebrow, rows with a red X and the user's pick, a green tick and the right answer, the why line (`.wr-why`) | `reviews-d7-missed-only-<w>` |
| Score only | no answers saved (an older save, or a day synced from another phone) | 146-156 | "Full review wasn't recorded for this day." 13.5 `--t3`, centred | `reviews-d7-score-only-<w>`, `reviews-d7-score-only-no-streak-<w>` |
| Spanish | `biq_lang` es | `useQuestionText` (App.jsx:1952) | questions and answers in Spanish where the bank has them | `reviews-d7-full-es-<w>` |
| Large text | the 1.3 zoom stand-in | | | `reviews-d7-full-large-text-<w>` |
| Loading | the lazy chunk on its way | App.jsx:145 (`withSuspense`, "Loading review") | the shared screen loader | not captured (the chunk is small and the row tap waits for nothing) |
| Footle review | `PuzzleReviewScreen` | 169-327 | the Footle grid, the result line, Share, WhatsApp, Get the app, Back to Home | skipped: no tap reaches it (section 5, item 1) |

Edge states:

| Edge | What happens | Capture |
|---|---|---|
| Seven right | every row has a tick in place of its number; no "Your answer" lines | `reviews-d7-perfect-<w>` |
| None right | seven numbers, seven "Your answer" lines | `reviews-d7-none-right-<w>` |
| A very long question | the longest safe question in the bank leads the list; rows grow, nothing is clamped | `reviews-d7-full-<w>` |
| No streak | the streak line is not drawn (`loginStreak < 1`, 82-86) | `reviews-d7-score-only-no-streak-<w>` |
| Timed out | "Timed out" in place of "Your answer" (App.jsx:1971) | not captured: the Daily 7 is untimed, so a saved day cannot carry it |
| A true or false question | options TRUE / FALSE printed as "True" / "False" (App.jsx:1953-1954) | not captured: the Daily 7 draws multiple choice only |
| Offline | nothing here fetches | |

## 2. How to reach each state headless

- `daysBack: 5`, guest seeds from the harness, plus a streak (`biq_login_streak` `{ streak: 6, lastDay: <page day>, best: 9 }`) and four earlier days played (`biq_daily_<ymd>` `{ score }` for 1, 2, 4 and 5 days before the page's today), so the strip shows played, missed and before-first-daily tiles.
- Write the day under review into `biq_daily_<page today>` before the app loads:
  - full: `{ score, allAnswers: [7 records] }`, each record in the shape `QuizEngine.jsx:660-674` writes (`q`, `type`, `cat`, `options`, `userIdx`, `correctIdx`, `correctText`, `isCorrect`, `timedOut`);
  - missed only: `{ score, wrongAnswers: [{ q, user, correct, hint }] }`;
  - score only: `{ score }`.
- Open `/play?tab=home`, click `.daily-row` (it reads "Done" and opens the review), wait for `.gh`.
- The records are built at run time from the safe questions (`bank()`): the longest first, then six spread through the rest by length. Right and wrong follow a fixed pattern (4 of 7).

## 3. Capture script results

The whole batch was run in one go through `capture-batch-7.mjs` on the final build (2 December 2026, WebKit, 393x852 and 320x568): 128 captures, 126 ok, 0 failed, 2 skipped.

This screen: 10 states, 20 captures, 18 ok, 0 failed, 2 skipped. The two skipped are the Footle review at both widths: no tap reaches `PuzzleReviewScreen` (section 5, item 1).

Measurement notes: the site's header and app bar show up as small taps in every capture (site chrome, left out below). Inside the screen nothing is cut, nothing is off the edge and no tap is under 44 at either width. Every state draws seven 10 px day names. The full review is 1446 px tall at 320 with the longest question first. The install banner did not draw in these captures. No page errors.

## 4. Impeccable rules that apply

- colorize.md: "Information conveyed by color also needs text, shape, iconography, or position."
- critique-rubric.md: "Does the screen reader announce state changes (loading, success, errors)?"
- critique-rubric.md: "Empty states that show nothing useful ("No results" with no guidance)".
- harden.md, empty states: "Provide clear next action".
- craft-floor.md: "**Contrast:** body and placeholder text ≥4.5:1, large text ≥3:1."
- typeset.md: "Preserve browser zoom, user font settings, Dynamic Type, and platform text scaling."
- House rules:
  - DESIGN.md: "Nothing readable goes below 4.5:1, and nothing under 12px is user-facing text."
  - DESIGN.md: "Uppercase exists only in the 12px label."
  - The round 3 kit, in the screen's own words (ReviewScreens.jsx:86-89): "type on the house set 11 / 13.5 / 16 / 20 / 24 (the score at 24, the lines at 13.5, no italic)".

## 5. What is wrong from the code and captures alone

Facts only. Measurements are from the captures at 393 and 320 unless a line says otherwise.

1. **The Footle review is dead code.** `PuzzleReviewScreen` (ReviewScreens.jsx:169-327, 159 lines) is only reached through `viewPuzzleStatus` (App.jsx:7557). Home receives it (HomeScreen.jsx:110) and never calls it; the Footle row opens the game itself (HomeScreen.jsx:478). So no tap reaches the screen. Either it is wired up again or deleted. Class: bug (dead code).
2. **A missed day is close to invisible.** The missed tile is a 4% red fill with a 10% red border (`.m7-miss`, app.css:1498). In `reviews-d7-full-320` the Wednesday tile is hard to tell from the empty tile before the first daily. Played or missed is shown by colour alone, and the strip's `aria-label` sits on a `div` with no role (ReviewScreens.jsx:43), so it may not be read. colorize.md asks for text, shape or icon beside colour. Class: changes the look (the tile) and invisible at 100% (the label).
3. **The day names are 10 px uppercase** (`.m7-label`, app.css:1502; 7 per state in the measurements). DESIGN.md puts the floor at 12 px and keeps uppercase to the 12 px label. Class: changes the look.
4. **The eyebrow is 11 px uppercase, and so is the count beside it.** "FULL REVIEW" and "4/7 correct" are both 11 px (ReviewScreens.jsx:117-120). Class: changes the look.
5. **A right answer is not announced as right.** A correct row shows a tick in place of its number, and the number cell is `aria-hidden` (App.jsx:1966). A screen reader hears the question and the answer, and only a missing "Your answer" line tells a right row from a wrong one. Class: invisible at 100%.
6. **The score-only state gives no next step.** "Full review wasn't recorded for this day." stands alone (ReviewScreens.jsx:146-156; `reviews-d7-score-only-<w>`). harden.md asks an empty state for a clear next action. Class: changes the look.
7. **The batch-6 description of this screen is stale** (see "What earlier batches already cover"). Its findings 6 and 7 need reading against these captures. Class: docs.
