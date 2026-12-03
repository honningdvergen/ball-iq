# Batch 2: Transfer Trail won (groundwork for an Impeccable review)

Source files:
- `src/screens/TransferTrail.jsx` (the game, the result card's words and its list of clubs, the finish block, `DailyTransferTrail`)
- `src/components/GameHeader.jsx` and `src/app.css` (`.gh`, the shared game header)
- `src/components/DailyDone.jsx` (the finish panel, layout "one")
- `src/components/ResultCard.jsx` and `src/components/resultCard.css` (the green card and the `.rc-clubs` rows; Trail has no stylesheet of its own)
- `src/components/StreakChip.jsx` and `src/components/dailyDone.css`
- `src/components/ResultFoot.jsx` (Back to Home pill, "Career looks wrong? Tell us")
- `src/lib/trail.js` (answer log, `cluesShown`, `openingFor`, matching)
- App wiring: `src/App.jsx:8511-8529` (the route, the "no Trail that day" fallback, the loading fallback)

Capture status: tested in WebKit (Playwright 1.64.1, WebKit 2370) on Linux on 2 December 2026 at 393x852 and 320x568. 10 states, 20 captures: 20 ok, 0 skipped. No page errors. Some states could not be reached in this harness and are listed as "not captured" in the table, with how to reach them.

The pictures show a past day's player. That is allowed by the spoiler rule (a past day, never today's or a future one), but the name is never typed into this file or any script. The script works it out at run time from `src/lib/trail.js`.

## 1. States the player can see

| State | Trigger | Code | Classes that draw it | Capture |
|---|---|---|---|---|
| Won on the opening clubs, just now | the name typed with two (or three) clubs showing, then Enter | `TransferTrail.jsx:318` (card), `:346` (verdict), `:415` (confetti only for a solve made now) | `.gh.is-over`, `.gh-name`, `.gh-sub` ("No. N · Solved"), `.dd-stk-slot.has-floor`, `.dd-stk`, `.rc.is-bare`, `.rc-num`, `.rc-v`, `.rc-pic .rc-clubs`, `li.is-got`, `li.is-off`, `.rc-note`, `.rc-act` | `trail-won-first-<w>` |
| Won mid-way | two skips, then the name | `TransferTrail.jsx:130` (`clubsUsed`), `:328` (`is-got` / `is-off`) | one green row, the later ones dimmed | `trail-won-mid-<w>` |
| Won on the last attempt | four skips, then the name | `TransferTrail.jsx:346` (the last-guess word, `footle.win6`) | every row plain except the green one | `trail-won-last-<w>` |
| A return spell or a loan on the card | the career has the same club twice, or a loan | `TransferTrail.jsx:333-334` | `li small` ("return"), `li small.is-loan` (yellow) | visible in the captures whenever the day's career has one |
| Already played (reopened) | open the Trail again on a day already won | `TransferTrail.jsx:119` (`savedAtMount`), `:415` (no confetti), `:171` (`biq:daily-reviewed`) | same card, no confetti | `trail-won-reopen-<w>` |
| Running streak | `biq_login_streak` at 6 | `TransferTrail.jsx:363`, `App.jsx:5683` | `.dd-stk` "Day 7 streak" | `trail-won-streak-<w>` |
| Crowd numbers | `get_daily_distribution` with n of 20 or more | `DailyDone.jsx:197` (`cardWords`; `pinSub` keeps the name line) | `.rc-v` may read "Top N%" or keep the win word when the player is in the bottom half (`DailyDone.jsx:197-206`, "A HEADLINE MUST NOT RUB IT IN") | `trail-won-crowd-<w>` (test numbers, n = 384) |
| Spanish | `biq_lang` = `es` | i18n | "Compartir mi resultado", "Jugar" | `trail-won-es-<w>` |
| Large text | zoom 1.3 (see note in section 2) | club names break mid-word beside the labels; the header name is cut at 320 | `.rc-clubs li b` (`overflow-wrap:anywhere`), `.gh-name` (ellipsis) | `trail-won-large-text-<w>` |
| Longest career | the longest career with the longest club names in the last eight weeks (picked at run time), won on the last attempt | `resultCard.css:100-105` (rows grow, names wrap) | `.rc-clubs li` | `trail-won-long-career-<w>` |
| 320 wide | every capture at 320 | `resultCard.css:136` (rows tighter, name 15px, "Got him here" 11.5px), `resultCard.css:69`, `dailyDone.css:268` (chip shows the flame and number only) | | every `-320` file |
| Guest (signed out) | the default here | `DailyDone.jsx:573` | `.dd-xpc.is-guest`, `.dd-xpc-go` | every capture |
| Signed in | a real account | `DailyDone.jsx:573` | no account row | not captured |
| Reminder lines | native app only | `DailyDone.jsx:679-697` | `.dd-line`, `.dd-pill`, `.dd-bell` | not captured on the web build |
| Stitch-up link under the list | web only, when the app passes `stitch` | `DailyDone.jsx:700`, `TransferTrail.jsx:670` | `.dd-share-alt` ("Stitch up a mate") | seen in `trail-won-foot-<w>` |
| The foot of the finish | scrolled to the bottom | `TransferTrail.jsx:673-678` | `.dd-share-alt`, `.rf-pill`, the report link | `trail-won-foot-<w>` |
| A mate's score to beat | opened from a `/c/` challenge link | `DailyDone.jsx:620` | `.dd-vs`, `.dd-h2h` | not captured |
| Every daily done (sweep) | the Trail is the last game of the day | `DailyDone.jsx:535`, `:651` | `.dd-li.is-sweep` | not captured |
| Archive day | a past Trail from History | `TransferTrail.jsx:139`, `DailyDone.jsx:544` | caption says it does not count | not captured |
| Loading | the lazy chunk is loading | `App.jsx:8528` (`ScreenLoading` "Loading Transfer Trail") | | not captured (local build loads it at once) |
| No Trail that day | `hasTrailOn(day)` false | `App.jsx:8522` (sent home), `TransferTrail.jsx:384-391` ("Coming soon") | inline styles | not applicable to a win |
| Error | the screen throws | `App.jsx:8528` (`TabErrorBoundary`) | | not applicable to a win |
| Offline | no network needed on the finish | crowd read fails quietly | looks like "no crowd yet" | covered by the default captures |
| Static page (`/transfer-trail/`) | the same component with `embedded` | `TransferTrail.jsx:430-446` | inline header styles | out of scope here (the app's route only) |

Below the panel, on every win: Back to Home pill (`TransferTrail.jsx:673`, `.rf-pill`), then "Career looks wrong? Tell us" (`TransferTrail.jsx:678`, `ResultFoot.jsx:45` `ReportLink`).

## 2. How to reach each state

Every state, from the repository root after `npm run build`:

- Page: `/play?game=trail` (`App.jsx:5444`).
- Clock: moved back 5 days, pinned to 12:00 Oslo time, still running. The long-career state picks its own day between 4 and 60 days back.
- Seeds on every state: `ballIQ_guestMode` = `true`, `biq_onboarded` = `1`, `biq_consent_analytics` = `denied`.
- Network: Supabase answered with empty results; every other host aborted (the remote answer log on balliq.app included, so the bundled log plays).
- Win: the script imports `getTrailAnswer` from `src/lib/trail.js` for the same day, types the player's full display name into the box and presses Enter (`enterGuess` accepts the answer even before the name list has loaded). Skips are taps on the last direct button of `.screen` ("Skip a guess and show the next club", `TransferTrail.jsx:630`). It waits for `.rc-act`.

Extra per state:
- `won-mid`: 2 skips. `won-last`: 4 skips (the limit is 5 attempts, `TRAIL_MAX_ATTEMPTS`). `won-reopen`, `won-streak`, `won-crowd`, `won-es`, `won-large-text`: 1 skip.
- `won-reopen`: win, then open `/play?game=trail` again (a reload lands on the front door, see the Footle notes).
- `won-streak`: seed `biq_login_streak` = `{"streak":6,"lastDay":<day before>,"best":9}`.
- `won-crowd`: answer `rpc/get_daily_distribution` with `{ n: 384, won: 323, buckets: {1:0, 2:88, 3:121, 4:74, 5:40, 0:61} }`. Test numbers.
- `won-es`: `biq_lang` = `es`. `won-large-text`: Large text is simulated by the harness as CSS zoom 1.3 on `<html>` plus a 130% root font size (the app's sizes are px, so a root font size alone changes nothing). It stands in for iOS Larger Text and Safari's page text size; it is not the same engine path, so the Mac run on a device or simulator should confirm.
- `won-foot`: win with one skip, then scroll to the bottom of the page.
- After every win the script scrolls back to the top: the guess box pulls the page down while playing (`useKeyboardAwareInput`), so without it the 320 pictures start part-way down the card.

Not captured: signed in, reminder lines, sweep, archive, challenge (same recipes as in `batch-2-footle.md`).

## 3. Capture script

`lib/batch-2/trail.mjs` (run by `capture-batch-2.mjs`, or alone with `BIQ_ONLY=trail`). It imports its helpers from `lib/batch-2/footle.mjs`.

Measured main elements: `header` (`.gh`), `streakChip` (`.dd-stk`), `card` (`.rc`), `score`, `verdict`, `clubs` (each `.rc-clubs li`), `nameLine`, `share`, `caption`, `list`, `listRows`, `xpCard`, `home`.

What the run measured (WebKit on Linux; the Mac run should confirm):
- Fonts: every visible text element in all 20 captures is Inter.
- Page errors: none.
- Text cut off: none that a sighted player sees. Only the streak chip's words at 320 (`.dd-stk-w`, clipped on purpose under 360) are flagged.
- Off the right edge: nothing.
- Taps under 44: "Stitch up a mate" is 98x15 as a box; its invisible box adds 13.5px above and 15.5px below (`dailyDone.css:242`), so 44 in effect. "Back to Home" is 138x40, 44 with its invisible box (`dailyDone.css:243`). The report link has `minHeight: 44` (`ResultFoot.jsx:25`). Club rows on the card are 44 tall and are not tappable.
- Positions at 393x852: header 60 tall at the top (the `.gh` with its padding). The card starts at y 66 and is 485 tall for a five-club career; Share at y 479. The list starts at y 615. The XP card is below the first screen. With a six-club career the card is 537 tall and Share is at y 531.
- Positions at 320x568: Share at y 479 to 529 for a five-club career. For a six-club career it is at y 529 to 579, so its bottom 11px are under the fold. One five-club row is 47 tall at 320 (a name and its label take two lines).
- Streak chip: 133px with its words at 393, 48px with the flame and number at 320.
- `won-large-text` (zoom 1.3, rerun with the updated harness): in the green row a short club name breaks one or two letters a line ("Z / e / n / it") because "return" and "Got him here" keep their width (`white-space:nowrap`, `resultCard.css:106`, `:108`) and the name takes what is left (`overflow-wrap:anywhere`, `resultCard.css:105`). A long name breaks inside the word in other rows ("Krasnoda / r"). At 320 the header name is cut to "Transfe..." (`.gh-name` text 169px in a 133px box, `app.css:4110`). The card is 714 tall at 393; Share at y 707. At 320 Share is below the first screen.

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:
- critique-rubric.md: "Establish clear hierarchy: one primary element, 2–3 secondary, everything else muted." Bears on the big score and the solid green row competing inside one card.
- critique-rubric.md: "Users shouldn't wonder whether different words, situations, or actions mean the same thing." Bears on a score where fewer is better printed in the same "N/M" form as Footle's and the Daily 7's (see section 5).
- critique-rubric.md: "Are touch targets at least 44×44pt?"
- craft-floor.md: "Contrast: body and placeholder text ≥4.5:1, large text ≥3:1."
- craft-floor.md: "Type: ... tracking floor -0.04em".
- colorize.md: "Keep the primary action easy to find; do not spend its color on decoration."
- colorize.md: "Information conveyed by color also needs text, shape, iconography, or position." The green row also says "Got him here" in words, which meets this.
- quieter.md: "Never gray on color ... transparency ties contrast to whatever sits behind the text". The card's row text is white at 0.6 over a black wash over the pitch.
- layout.md: "Long text, empty states, localization, zoom, and dynamic content do not break the structure."
- typeset.md: "What happens with long headings, localization expansion, zoom, narrow containers".

House rules:
- One loud thing a screen, and it is the card: `DailyDone.jsx:508`.
- The Share button is a white wash, never a second solid colour beside the score: `resultCard.css:57`.
- One accent: DESIGN.md:206. A solid green row is "you got it right" here.
- No gradients, flat: DESIGN.md:167, DESIGN.md:250.
- Names never cut: `resultCard.css:100` ("A long name takes a second line; it is never cut off."), `.rc-clubs li b { overflow-wrap:anywhere }` (`resultCard.css:105`). The header name is the exception: `.gh-name` has `white-space:nowrap; text-overflow:ellipsis` (`app.css:4110`).
- The score on the card counts clubs and fewer is better: `TransferTrail.jsx:352-356` ("on a button it would read as three quarters of something").
- Nothing readable under 12px: DESIGN.md:208.

## 5. What is already wrong from the code alone

Facts only.

Contrast (computed from the hexes and alphas):
- "Got him here" and "return" inside the green row: `rgba(6,35,12,0.72)` on `#58CC02` is 4.42:1, at 12.5px and 11px. Under 4.5:1. `resultCard.css:111` (with `:106`, `:108` for the sizes).
- Everything else on the card passes: row names white on black 0.42 over the pitch, "Not needed" white 0.6 on the same (6.9:1), dimmed names white 0.6 on black 0.26 (6.6:1), the default badge `#8A8E99` on `#232631` (4.6:1), "/5" white 0.5 at 27px (4.6:1).

Type sizes outside the house set (11 / 13.5 / 16 / 20 / 24) and, where noted, outside DESIGN.md's ramp:
- Score 72px and 27px (60 and 23 under 360): `resultCard.css:14-15`, `:69`. Outside both.
- Row badges 11px, "return" 11px: `resultCard.css:104`, `:106`. 11 is in the house set but under DESIGN.md's 12px floor (DESIGN.md:208).
- "Got him here" / "Not needed" 12.5px, 11.5px under 360: `resultCard.css:108`, `:136`. 11.5 is outside both and under 12.
- Row names 15px under 360: `resultCard.css:136`. In DESIGN.md's ramp, outside the house set.
- Name line under the clubs 13px: `resultCard.css:79`. Outside both.
- XP card 17px and 14px, caption 13px, hook line 13px, Back to Home 14px: `dailyDone.css:286-287`, `:191`, `:204`, `ResultFoot.jsx:42`. Outside both.
- "Career looks wrong? Tell us" 12.5px: `ResultFoot.jsx:27`.

Colours outside the tokens in `src/design/tokens.css`:
- Card pitch `#092B1B` / `#0B3421`: `resultCard.css:7`.
- Loan label `#FFD34D` (the token amber is `#FFC107`): `resultCard.css:107`.
- The green row is the token's value written as a literal `#58CC02`, with its ink as `#06230C`: `resultCard.css:109-110`.
- Club badges take each club's colour from data (`TransferTrail.jsx:324-330`, `crestPaint`); DESIGN.md allows club colour as data.
- XP card `#9AA0B4` and `#262A36`: `dailyDone.css:287-288`.

Green:
- A solid bright green row (`li.is-got`, `resultCard.css:109`) sits inside the card above the Share button. DESIGN.md:206 allows green for "you got it right"; the brief's house rule keeps solid bright green for the one main button only. Both rules are named here so the review can rule on it.

Surfaces:
- The card is a repeating linear gradient with a drop shadow: `resultCard.css:7`. DESIGN.md:167 and :250.
- Confetti on a fresh win: `TransferTrail.jsx:415`.

Tracking:
- Score letter spacing -0.05em: `resultCard.css:14` (craft-floor.md floor -0.04em).

Consistency:
- The score counts clubs used and fewer is better, but the card prints it as "N/M" the same way Footle prints guesses and the Daily 7 prints right answers (`TransferTrail.jsx:345`, `outOf: career.length`). The code already keeps it off the button for that reason (`TransferTrail.jsx:352-356`).
- The header is the shared `.gh` (back tile radius 14, no border, sub line 13.5px), while Footle's finish header is its own (`footle.css:18` back button with a 1px border and radius 10, sub line 12.5px).

Large text:
- All sizes are px, so only a page zoom makes text larger. Under zoom 1.3, club names on the card break mid-word and the header name is cut at 320 (measured, section 3). Both go against "names never cut" (`resultCard.css:100`).
