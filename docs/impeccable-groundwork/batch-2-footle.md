# Batch 2: Footle won (groundwork for an Impeccable review)

Source files:
- `src/games/FootballWordle.jsx` (the game, its header, the result card's words, the finish block)
- `src/components/DailyDone.jsx` (the finish panel, layout "one": the card's Share button, the caption, the other dailies, the XP card, the reminder lines)
- `src/components/ResultCard.jsx` and `src/components/resultCard.css` (the green card)
- `src/components/StreakChip.jsx` and `src/components/dailyDone.css` (the streak chip in the header, the panel under the card)
- `src/components/ResultFoot.jsx` (Back to Home pill, the report link's style)
- `src/games/footle.css` (header, the played rows on the card, the report row)
- App wiring: `src/App.jsx:8510` (the screen), `src/App.jsx:5627` (`dailyDoneServices`: the other dailies, the streak, the XP, the save row)

Capture status: tested in WebKit (Playwright 1.64.1, WebKit 2370) on Linux on 2 December 2026 at 393x852 and 320x568. 12 states, 24 captures: 24 ok, 0 skipped. No page errors. Some states could not be reached in this harness and are listed as "not captured" in the table, with how to reach them.

The pictures show a past day's answer. That is allowed by the spoiler rule (a past day, never today's or a future one), but it is never typed into this file or any script. The script works the answer out at run time from `src/lib/wordle.js`.

## 1. States the player can see

The "won" finish is the same component for every win. What changes is the number of rows on the card, the verdict word, the header line, the streak chip, the crowd line, the list of other dailies and the XP card.

| State | Trigger | Code | Classes that draw it | Capture |
|---|---|---|---|---|
| Won, just now, 1 guess | the answer typed as the first guess; ENTER; the row turns (180 ms a tile) | `FootballWordle.jsx:268` (card), `:308` (`over`), `:776` (confetti only when `!wasFinishedAtMount`) | `.wd-header.is-over`, `.dd-stk`, `.rc.is-bare`, `.rc-hero`, `.rc-num`, `.rc-v`, `.rc-pic .wd-cg`, `.wd-ct.is-green`, `.rc-note`, `.rc-act`, confetti layer | `footle-won-1-<w>` |
| Won in 4 | three wrong rows, then the answer | same | adds `.wd-ct.is-yellow`, grey tiles (`.rc-pic .wd-cg .wd-ct:not(...)`, `footle.css:336`) | `footle-won-4-<w>` |
| Won in 6 (tall card) | five wrong rows, then the answer | `FootballWordle.jsx:274` (`is-tall` at 5 or more rows) | `.wd-cg.is-tall` (`footle.css:315`, `:334`: tiles cap at 40px under 700px tall) | `footle-won-6-<w>` |
| Won after the clue | three rows, "Stuck? Take a clue", then the answer | `FootballWordle.jsx:317` (offer after `FOOTLE_CLUE_AFTER` = 3), `:711` | finish looks the same as a plain win; the clue only shows in the share text (`footleShareHead`, `:602`) | `footle-won-clue-<w>` |
| Won in hard mode | `biq_footle_hard` = `1` before the first guess | `FootballWordle.jsx:660` (`footle.todayHard`: "Today's puzzle · Hard") | `.wd-sub` | `footle-won-hard-<w>` |
| Already played (reopened) | open Footle again on a day already won | `FootballWordle.jsx:199` (`revealed` true on mount), `:215` (no confetti) | same as a win, no confetti, no flip | `footle-won-reopen-<w>` |
| Running streak | the app's one streak (`biq_login_streak`) at 6 before this win | `App.jsx:5683` (`streak: { count: loginStreak ... }`), `StreakChip.jsx:60` | `.dd-stk` "Day 7 streak"; a toast "7-day streak, you're building a habit" also appears over the bottom of the screen (seen in the capture) | `footle-won-streak-<w>` |
| Crowd numbers | `get_daily_distribution` returns n of 20 or more | `DailyDone.jsx:197` (`cardWords`), `dailyResults.js:121` | `.rc-v` reads "Top N%" in place of the win word; the name line stays (`pinSub`) | `footle-won-crowd-<w>` (test numbers, n = 412) |
| No crowd yet (the default) | fewer than 20 results, or the request fails | `DailyDone.jsx:197` | `.rc-v` is the win word (`footle.win1..6`, `FootballWordle.jsx:122`) | every other capture |
| Spanish | `biq_lang` = `es` | i18n | same classes; "Compartir mi 3/6", "Nuevos retos en", "Jugar" | `footle-won-es-<w>` |
| Large text | zoom 1.3 (see note in section 2) | the card's played rows run past the card's right edge (section 3) | `.rc-pic .wd-cg` container query, `footle.css:330-333` | `footle-won-large-text-<w>` |
| Long name | the longest answer in the last eight weeks (picked at run time) | `footle.css:330-333` (tiles shrink with `--wd-cols` so the row fits) | `.rc-pic .wd-cg` with a container query | `footle-won-long-name-<w>` |
| 320 wide | every capture at 320 | `resultCard.css:69` (score 60px, verdict 18px under 360), `footle.css:317`, `dailyDone.css:268` (chip loses its words under 360) | | every `-320` file |
| Guest (signed out) | the default in this harness | `DailyDone.jsx:583` | `.dd-xpc.is-guest`, `.dd-xpc-go` "Keep it with a free account" | every capture |
| Signed in | a real account | `DailyDone.jsx:573` (`guest` false: no account row) | `.dd-xpc` without `.is-guest` | not captured (see section 2) |
| Reminder offer | first five days the offer is shown | `DailyDone.jsx:679` (in words), `:685` (bell), `:693` (set) | `.dd-line.is-ask` + `.dd-pill`, `.dd-line` + `.dd-bell`, `.dd-line.is-set` | the web build passes no `remind`, so none show in these captures; the native app shows one of the three |
| The foot of the finish | scrolled to the bottom | `FootballWordle.jsx:820-834` | `.rf-pill`, `.wd-report-row`, the report button, `.wd-howto` | `footle-won-foot-<w>` |
| Every daily done today (sweep) | Footle is the last of the day's games | `DailyDone.jsx:535` (`sweep`), `:651` | `.dd-li.is-sweep`, `.dd-day-bar` | not captured (needs the Daily 7, Trail, Top 10 and Mystery all finished on that day) |
| A mate's score to beat | opened from a challenge link (`/c/...`) | `DailyDone.jsx:620` | `.dd-vs`, `.dd-h2h.is-win/.is-loss`, `.dd-league.is-flat` | not captured |
| Archive day | a past day opened from History | `FootballWordle.jsx:151` (`isArchive`), `:660` ("archive" line), `DailyDone.jsx:529` (no list) | `.dd-cap-r` alone ("doesn't count") | not captured; this harness moves the clock instead, so the board is "today" to the app |
| Loading | none: the board and the finish are in the screen's own chunk | | | not applicable |
| Error | none on the finish; a failed crowd read keeps the win word | `DailyDone.jsx:316` | | not applicable |
| Offline | the finish needs no network; the crowd read and the result record fail quietly | `DailyDone.jsx:296-317` | looks the same as "no crowd yet" | covered by the default captures (every request leaves localhost unanswered) |
| Empty | not applicable to a won finish | | | |

Below the panel, on every win: Back to Home pill (`ResultFoot.jsx:73`, `.rf-pill`), then one row of two quiet links, "Answer looks wrong? Tell us" and "How to play" (`FootballWordle.jsx:824`, `.wd-report-row`, `.wd-howto`).

## 2. How to reach each state

Every state, from the repository root after `npm run build`:

- Page: `/play?game=footle` (the deep link in `App.jsx:5439`).
- Clock: moved back 5 days (`daysBack: 5`), pinned to 12:00 Oslo time, still running. The long-name state picks its own day between 4 and 60 days back.
- Seeds on every state: `ballIQ_guestMode` = `true`, `biq_onboarded` = `1`, `biq_consent_analytics` = `denied`.
- Network: every Supabase call is answered with an empty result; every other host is aborted (this includes the remote Footle log on balliq.app, so the app plays its bundled schedule, which is the one the script reads).
- Win: the script imports `footleAnswerFor` from `src/lib/wordle.js` for the same day and types it with the keyboard, then Enter. Wrong rows are made-up letters of the right length (any letters count outside hard mode). It waits for `.rc-act` (the card's Share button).

Extra per state:
- `won-clue`: after three wrong rows it taps `.wd-clue--offer`.
- `won-hard`: seed `biq_footle_hard` = `1`.
- `won-reopen`: win with two wrong rows, then open `/play?game=footle` again. A reload does not work: the app removes `?game=` from the address, and a bare `/play` in a browser is sent to the front door (`main.jsx:299`).
- `won-streak`: seed `biq_login_streak` = `{"streak":6,"lastDay":<day before>,"best":9}` (the day number is days since 1970, worked out at run time).
- `won-crowd`: answer `rpc/get_daily_distribution` with `{ n: 412, won: 364, buckets: {1:6, 2:31, 3:96, 4:118, 5:74, 6:39, 0:48} }`. Test numbers.
- `won-es`: seed `biq_lang` = `es`, locale `es-ES`.
- `won-large-text`: Large text is simulated by the harness as CSS zoom 1.3 on `<html>` plus a 130% root font size (the app's sizes are px, so a root font size alone changes nothing). It stands in for iOS Larger Text and Safari's page text size; it is not the same engine path, so the Mac run on a device or simulator should confirm.
- `won-foot`: win with two wrong rows, then scroll to the bottom of the page.

Not captured, and how to get them on the Mac:
- Signed in: sign in with a test account in the browser the capture uses, or seed a valid `sb-blcisypmngimqkwxrrdm-auth-token`. The harness answers `/auth/` with 401 on purpose.
- Reminder lines: only the native app passes `remind`; use the iOS simulator.
- Sweep: finish the Daily 7, Trail, Top 10 and Mystery on the same faked day first (all can be lost or given up, which needs no answer).
- Archive: History tab, a past Footle, Play.

## 3. Capture script

`lib/batch-2/footle.mjs` (run by `capture-batch-2.mjs`, or alone with `BIQ_ONLY=footle`). It also holds three helpers the Trail and Mystery modules import: `osloDay`, `streakSeed`, `CROWD`, `waitForShare`.

Measured main elements: `header` (`.wd-header`), `streakChip` (`.dd-stk`), `card` (`.rc`), `score`, `verdict`, `grid` (`.wd-cg`), `nameLine` (`.rc-note`), `share` (`.rc-act`), `caption` (`.dd-cap`), `list`, `listRows`, `xpCard`, `remind`, `home` (`.rf-pill`), `reportRow`.

What the run measured (WebKit on Linux; the Mac run should confirm):
- Fonts: every visible text element in all 24 captures is Inter. JetBrains Mono does not appear.
- Page errors: none.
- Text cut off: none that a sighted player sees. The only flagged boxes are screen-reader text (`.sr-only`, the board's narration) and the streak chip's words at 320 (`.dd-stk-w`), which are clipped on purpose under 360 wide (`dailyDone.css:256`, `:259`).
- Off the right edge: nothing.
- Taps under 44: "Back to Home" (`.rf-pill`) is 138x40; an invisible box adds 2px above and below (`dailyDone.css:243`), which this measure does not count, so it is 44 in effect. "Answer looks wrong? Tell us" is 186x15 as a box; its invisible box (`footle.css:280-282`) makes it 44 tall at 393 and about 31 tall at 320 (9px above, 7px below under 338 wide). "How to play" is 44 (`footle.css:290`). The list rows are 60 tall.
- Positions at 393x852: the card starts at y 68. Its Share button sits at y 270 (one row), 362 (three rows), 408 (four rows) and 499 (six rows). The other dailies list starts at y 406 to 635. The XP card is on the first screen for wins of up to four rows (y 668 to 806) and below it for six rows. Page height 1010 to 1239.
- Positions at 320x568: the card starts at y 54. Share at y 246 to 431, always on the first screen. The XP card is below the first screen in every capture.
- Streak chip: 133px wide with its words at 393 ("Day 7 streak"), 56px with the flame and number only at 320.
- `won-large-text` (zoom 1.3, rerun with the updated harness): the seventh tile of every played row runs past the right edge of the screen (rows 382px wide from x 49 at 393; 307px wide from x 42 at 320), so the card's grid does not shrink to fit. The card itself is 463 tall at 393 and Share moves to y 458. The streak chip shows the flame and number only (72px wide). In the list, "Today's Daily 7" breaks onto two lines with "7" alone on the second. Nothing else is cut. Page height 1504 at 393.
- `won-streak`: a toast ("7-day streak, you're building a habit") sits over the XP card when the picture is taken.

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:
- critique-rubric.md: "Establish clear hierarchy: one primary element, 2–3 secondary, everything else muted." (The Visual Noise Floor)
- critique-rubric.md: "No decorative clutter competing for attention" (Aesthetic and Minimalist Design). Bears on the confetti over the card and the streak toast over the XP card.
- critique-rubric.md: "Are touch targets at least 44×44pt?" and "Tiny tap targets or targets too close together" (Distracted Mobile User).
- critique-rubric.md: "Same actions produce same results everywhere" (Consistency). Bears on Footle's header being its own (`.wd-header`) while Trail and Mystery use the shared `.gh`.
- craft-floor.md: "Contrast: body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "Type: ... tracking floor -0.04em". Bears on the score's -0.05em.
- craft-floor.md: "Motion: one authored moment, not scattered effects". The tile flip, the card's rise (`rc-in`), the verdict fade (`rc-say`) and confetti all land together.
- craft-floor.md: "Light or dark picked by category. Pick it from the use scene". The card is its own green surface on the dark app.
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration."
- colorize.md: "On colored surfaces, derive secondary text from the foreground or surface hue rather than using washed-out generic gray." The card's secondary text is white at 50 to 84% alpha.
- quieter.md: "Never gray on color: If you have gray text on a colored background, use a darker shade of that color instead; transparency ties contrast to whatever sits behind the text".
- layout.md: "Keep touch targets usable even when their visible marks are small."
- typeset.md: "Preserve browser zoom, user font settings, Dynamic Type, and platform text scaling."

House rules (code comments and DESIGN.md):
- One loud thing a screen, and it is the card: `DailyDone.jsx:508` ("His rules that bind here: one loud thing a screen, and it is the card (nothing lime and large under it); filled, never outlined; no frame inside a frame.").
- The Share button is quiet on purpose: `resultCard.css:57` ("a white wash on the green, never a second solid colour beside the score").
- One accent: DESIGN.md:206 ("Green means "press this to play" or "you got it right"."). The green tiles are "right", so they fit.
- Flat, no gradients: DESIGN.md:167 ("No lifted blacks, no gradients, no glows, no grain.") and DESIGN.md:250 ("Flat. Depth is expressed by surface tone, not by shadow").
- Inter for everything; JetBrains Mono only for in-game counters: DESIGN.md:213.
- Text sizes: DESIGN.md ramp is 12 / 12.5 / 13.5 / 15 / 16 / 20 / 22 plus input 16, lead 20, wordmark 18. The 11 / 13.5 / 16 / 24 set is written for the signed-in Profile (`signedProfile.css:16`); the brief's house set is 11 / 13.5 / 16 / 20 / 24.
- Nothing readable under 12px: DESIGN.md:208.
- Taps 44 or more: `dailyDone.css:233` ("44 TO THE THUMB, THE SAME TO THE EYE"), `ResultFoot.jsx:24` (`minHeight: 44` on the report link).
- Names never cut: `resultCard.css:100` for Trail rows ("A long name takes a second line; it is never cut off."); the Footle name line has no clamp.

## 5. What is already wrong from the code alone

Facts only.

Type sizes outside the house set (11 / 13.5 / 16 / 20 / 24) and, where noted, outside DESIGN.md's ramp:
- Score 72px, "/6" 27px; 60px and 23px under 360 wide: `resultCard.css:14-15`, `:69`. Outside both.
- Played tiles 18px fixed, then `calc(tile * 0.44)` on the card; 15px under 360: `footle.css:307`, `:333`, `:317`. Outside both.
- Name line under the grid 13px: `resultCard.css:79`. Outside both.
- XP card: "+N XP" 17px, "N to <level>" 14px, account row 14px: `dailyDone.css:286-287`, `:290`. Outside both.
- Caption: "Today" 15px, "New puzzles in" 13px: `dailyDone.css:187`, `:191`. 13 is outside both.
- List row hook line 13px: `dailyDone.css:204`. Outside both.
- Back to Home pill 14px: `ResultFoot.jsx:42`. Outside both.
- Header: game number 13px (`GameTitle.jsx:25`), line under the name 12.5px, 12px under 340 (`footle.css:46`, `:52`). The shared game header uses 13.5 (`app.css` `.gh-sub`), so Footle's finish header differs from Trail's and Mystery's.
- "Answer looks wrong? Tell us" 12px with `padding: 0, minHeight: 0`: `FootballWordle.jsx:114`. "How to play" 12px: `footle.css:290`.

Colours outside the tokens in `src/design/tokens.css`:
- Card pitch `#092B1B` / `#0B3421`: `resultCard.css:7`.
- Footle's yellow tile ink `#3A2A00`: `footle.css:309`.
- XP card level text `#9AA0B4` (one step off `--tx3` `#9BA0B8`) and bar track `#262A36`: `dailyDone.css:287-288`.
- White at many alphas on the card (0.5, 0.72, 0.78, 0.84, 0.9): `resultCard.css:15`, `:79`, `footle.css:307`, `resultCard.css:54`, `footle.css:336`.

Surfaces against DESIGN.md:
- The card is a repeating linear gradient: `resultCard.css:7`. DESIGN.md:167 says no gradients.
- The card has a drop shadow `0 22px 44px -24px`: `resultCard.css:7`. DESIGN.md:250 says flat, shadows only on the search dropdown and the app's card tokens.
- Confetti on a fresh win: `FootballWordle.jsx:776`.

Tracking:
- Score letter spacing -0.05em: `resultCard.css:14`. craft-floor.md's floor is -0.04em.

Taps (from code; the measured list is in section 3):
- The report link is styled to no height of its own (`FootballWordle.jsx:114`, `minHeight: 0`); its tap area comes from an invisible box (`footle.css:280-282`) that reaches 14.5px above and below from 338 or 370 wide up, and only 9px above and 7px below on narrower phones.
- "Back to Home" pill is 40px tall (`ResultFoot.jsx:41`); `dailyDone.css:243` adds 2px above and below with an invisible box.
- List "Play" pills are 34px (`dailyDone.css:208`), but the whole 60px row is the button (`dailyDone.css:202`), so the tap is the row.

Contrast (computed from the hexes and alphas, worst stripe):
- "The answer was ..." white 0.72 on `#0B3421`: 7.8:1. Pass.
- "/6" white 0.5 on `#0B3421`: 4.6:1 at 27px. Pass.
- Grey played tile white 0.9 on black 0.42 over the pitch: 14.2:1. Pass.
- Yellow tile `#3A2A00` on `#FFC107`: 8.5:1. Green tile `#06230C` on `#58CC02`: 8.0:1. Pass.
- Caption `#9BA0B8` on `#0B0C10`: 7.6:1. "How to play" `#8A8E99` on `#0B0C10`: 6.0:1. Pass.
- No pair on this screen is under 4.5:1.

Large text:
- Every size on the finish is in px (`resultCard.css`, `dailyDone.css`, `footle.css`), so only a zoom of the whole page makes text larger; a larger root font size alone changes nothing. Under zoom 1.3 the played rows overflow the card sideways (measured, section 3): the tile size is `min(48px, (100cqw - 0.5px) / (cols * 1.11 - 0.11))` (`footle.css:331`), and the rows still come out wider than the card.
