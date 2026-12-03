# Batch 2: Mystery Player won, the finish card (groundwork for an Impeccable review)

Source files:
- `src/screens/MysteryPlayer.jsx` (the game, `finishCard` with its own `render`, the finish block, the header slot)
- `src/screens/mystery.css` (`.mq-card`, `.mq-fin-*`, `.mq-face`)
- `src/screens/mysteryParts.jsx` (`Face`, `FlagImg`)
- `src/components/DailyDone.jsx` (layout "one": the card is drawn by Mystery's `card.render`, which is handed the one Share button; then the caption, the other dailies, the XP card)
- `src/components/GameHeader.jsx`, `src/components/StreakChip.jsx`, `src/components/dailyDone.css`, `src/components/ResultFoot.jsx`
- `src/lib/mysteryPlayer.js` (day index, schedule, save), `src/lib/mysteryCareer.js` (the career on the card), `src/lib/mysteryRules.js` (position word, first nation)
- App wiring: `src/App.jsx:8577-8579` (the route and its loading fallback)

Capture status: tested in WebKit (Playwright 1.64.1, WebKit 2370) on Linux on 2 December 2026 at 393x852 and 320x568. 9 states, 18 captures: 18 ok, 0 skipped. No page errors. Some states could not be reached in this harness and are listed as "not captured" in the table, with how to reach them.

The pictures show a past day's player. That is allowed by the spoiler rule (a past day, never today's or a future one), but the name is never typed into this file or any script. The script works it out at run time from the bundled schedule.

Player photos come from upload.wikimedia.org, which the harness aborts. Every capture therefore shows the no-photo face (a shirt in a ring, `.mq-face.is-none.is-ring`). On a phone with signal the photo is drawn in its place. To see the photo on the Mac, let `upload.wikimedia.org` through in `routeNetwork` for this screen only.

## 1. States the player can see

| State | Trigger | Code | Classes that draw it | Capture |
|---|---|---|---|---|
| Won on the first guess, just now | the answer picked from the suggestions as the first guess | `MysteryPlayer.jsx:304-345` (`submit`, rank 1 wins, `:323`), `:392` (card), `:477` (confetti only for a solve made now) | `.gh.is-over`, `.dd-stk`, `.mq-card.mq-fin`, `.mq-fin-face`, `.mq-face.is-ring`, `.mq-fin-name`, `.mq-fin-meta`, `.mq-fin-nat`, `.mq-flag`, `.mq-fin-res`, `.mq-fin-career li`, `.mq-fin .rc-act` | `mystery-won-1-<w>` |
| Won after several guesses | a starter, two other names, then the answer | same; `.mq-fin-res` says "Solved in 4 guesses · no hints" | same | `mystery-won-4-<w>` |
| Won with hints taken | one hint chosen after 4 guesses, or two after 8 | `MysteryPlayer.jsx:357` (`hintWords`), `:405-407` | `.mq-fin-res` says "1 hint" | not captured (needs four guesses and the hint sheet) |
| Already played (reopened) | open Mystery again on a day already won | `MysteryPlayer.jsx:137` (`loadMysteryResult`), `:477` (`wonNow` false: no confetti) | same card | `mystery-won-reopen-<w>` |
| Answer still loading on reopen | a finished day opened before the player list has loaded | `MysteryPlayer.jsx:478-480` ("mp.loadingAnswer", inline 13px in `--t3`) | inline style | not captured (the local build loads it at once; a slow network shows it) |
| Running streak | `biq_login_streak` at 6 | `MysteryPlayer.jsx:388`, `:447` | `.dd-stk` | `mystery-won-streak-<w>` |
| Crowd numbers | `get_daily_distribution` with n of 20 or more | `DailyDone.jsx:197`; Mystery's own card draws no verdict, so the crowd changes nothing on the card | | `mystery-won-crowd-<w>` (test numbers, n = 360) |
| Spanish | `biq_lang` = `es` | i18n | "Defensa · Inglaterra · nacido en 1989" style line, "Compartir mi resultado" | `mystery-won-es-<w>` |
| Large text | zoom 1.3 (see note in section 2) | the header name is cut at 320; the card grows to 836 (393) and 1017 (320) tall | `.gh-name` | `mystery-won-large-text-<w>` |
| Card scrolled to its foot | the same win, scrolled so Share is in view | `mystery.css:289-295` | `.mq-fin-career`, `.mq-fin .rc-act` | `mystery-won-scrolled-<w>` (matters at 320, where the card is taller than the screen) |
| Long name and long career | the longest player name in the last eight weeks (picked at run time) | `mystery.css:283` (`overflow-wrap:anywhere`, `text-wrap:balance`) | `.mq-fin-name` | `mystery-won-long-name-<w>` |
| 320 wide | every capture at 320 | `dailyDone.css:268` (the chip's slot floor) | | every `-320` file |
| No photo | the player has no photo, or the photo did not load | `mysteryParts.jsx:79-110` (retries, shirt meanwhile) | `.mq-face.is-none.is-ring` (`mystery.css:282`) | every capture here (see note above) |
| With photo | the photo loaded | `mysteryParts.jsx:79` | `.mq-face.is-ring img` | not captured |
| Guest (signed out) | the default here | `DailyDone.jsx:573` | `.dd-xpc.is-guest`, `.dd-xpc-go` | every capture |
| Signed in | a real account | `DailyDone.jsx:573` | no account row | not captured |
| Reminder lines | native app only | `DailyDone.jsx:679-697` | `.dd-line`, `.dd-pill`, `.dd-bell` | not captured |
| Every daily done (sweep) | Mystery is the last game of the day | `DailyDone.jsx:535`, `:651` | `.dd-li.is-sweep` | not captured |
| Archive day | a past Mystery from History | `MysteryPlayer.jsx:97`, `:470` ("archive" in the header line) | `.gh-sub` | not captured |
| Loading the screen | the lazy chunk is loading | `App.jsx:8578` (`ScreenLoading` "Loading Mystery Player") | | not captured |
| No puzzle that day | `answer` or `ranks` missing once ready | `MysteryPlayer.jsx:260-271` ("mp.none", inline styles, a bare back button) | inline styles | not applicable to a win |
| Error | the screen throws | `App.jsx:8578` (`TabErrorBoundary`) | | not applicable to a win |
| Offline | the finish needs the pool and careers, which are in the build; the photo and crowd fail quietly | | shirt face | covered by the default captures |
| Static page (`/mystery-player/`) | `embedded` | `MysteryPlayer.jsx:456-467` (`.mq-top`, `.mq-tile`) | | out of scope here |

Under the card, on every win: the caption ("Today 1 of 5", "New puzzles in"), the other dailies list, the XP card, then Back to Home (`MysteryPlayer.jsx:494`, `.rf-pill`). There is no report link on this finish.

## 2. How to reach each state

Every state, from the repository root after `npm run build`:

- Page: `/play?game=mystery` (`App.jsx:5460`).
- Clock: moved back 5 days, pinned to 12:00 Oslo time, still running. The long-name state picks its own day between 4 and 60 days back.
- Seeds on every state: `ballIQ_guestMode` = `true`, `biq_onboarded` = `1`, `biq_consent_analytics` = `denied`.
- Network: Supabase answered with empty results; every other host aborted (the remote schedule on balliq.app and the photos on upload.wikimedia.org included).
- Win: the script reads `src/data/mysterySchedule.json` and `src/data/mysteryPool.json`, takes the day's id with `mysteryDayIndex` and `answerIdForDay` from `src/lib/mysteryPlayer.js`, types the player's name into `.mq-search input` and taps the first suggestion (`.mq-sug .mq-row`). It waits for `.mq-fin` and `.rc-act`, then scrolls to the top (a win scrolls the game's top into view).
- Wrong guesses: the first is a suggested starter (`.mq-row.is-start`, never the answer, `MysteryPlayer.jsx:227-231`); the rest are the best-known players in the pool by `fame`, skipping the answer.

Extra per state:
- `won-4`: three wrong guesses. `won-reopen`, `won-streak`, `won-crowd`, `won-es`, `won-large-text`, `won-scrolled`, `won-long-name`: one.
- `won-reopen`: win, then open `/play?game=mystery` again.
- `won-streak`: `biq_login_streak` = `{"streak":6,"lastDay":<day before>,"best":9}`.
- `won-crowd`: `rpc/get_daily_distribution` = `{ n: 360, won: 316, buckets: {1:3, 2:9, 3:14, 4:22, 5:30, 6:41, 7:38, 8:52, 9:47, 10:60, 0:44} }`. Test numbers.
- `won-large-text`: Large text is simulated by the harness as CSS zoom 1.3 on `<html>` plus a 130% root font size (the app's sizes are px, so a root font size alone changes nothing). It stands in for iOS Larger Text and Safari's page text size; it is not the same engine path, so the Mac run on a device or simulator should confirm.
- `won-scrolled`: after the win, `.mq-fin .rc-act` is scrolled into view.

Not captured: hints taken (four guesses, then "Hint ready", then a card in the sheet), signed in, photo, sweep, archive.

## 3. Capture script

`lib/batch-2/mystery.mjs` (run by `capture-batch-2.mjs`, or alone with `BIQ_ONLY=mystery`). It imports its helpers from `lib/batch-2/footle.mjs`.

Measured main elements: `header` (`.gh`), `streakChip` (`.dd-stk`), `card` (`.mq-fin`), `face`, `name`, `meta`, `result` (`.mq-fin-res`), `career` (each `.mq-fin-career li`), `share`, `caption`, `list`, `listRows`, `xpCard`, `home`.

What the run measured (WebKit on Linux; the Mac run should confirm):
- Fonts: every visible text element in all 18 captures is Inter.
- Page errors: none.
- Text cut off: none that a sighted player sees. The streak chip's words (`.dd-stk-w`) are clipped at both 393 and 320: the chip shows the flame and the number only, 56px wide at 393 and 48px at 320. On Footle and Trail the words show at 393.
- Off the right edge: nothing.
- Taps under 44 on the first screen: none. "Back to Home" (138x40, 44 with its invisible box) is below the first screen in every capture.
- Positions at 393x852: header 52 tall. The card starts at y 70 and is 621 tall with a six-club career; Share at y 615 to 669. The caption is at y 713 and the list at y 741. For the longest name in the window the card is 797 tall and Share sits at y 791 to 845, the bottom edge of the screen.
- Positions at 320x568: the card is 643 tall (853 for the longest name), so Share is below the first screen in every capture except `won-scrolled`, where it is at y 257.
- `won-large-text` (zoom 1.3, rerun with the updated harness): at 393 the card is 836 tall and Share sits at y 828 to 898, past the bottom of the screen. At 320 the card is 1017 tall and the header name is cut to "Myster..." (`.gh-name` text 192px in a 133px box, `app.css:4110`). The player's name and the meta line wrap cleanly; career rows take two lines for long clubs. The streak chip is the flame and number only.

## 4. Impeccable rules that bear on it

From `.claude/skills/impeccable/reference/`:
- critique-rubric.md: "Establish clear hierarchy: one primary element, 2–3 secondary, everything else muted." The card has a 104px face, a 32px name, a 16px line, a result line and a full career list before the Share button.
- critique-rubric.md: "Same actions produce same results everywhere" and "Visual consistency (colors, typography, spacing, components)". Mystery's card is its own (`card.render`), not the shared `.rc` the other three finishes use: no score, a different green (`#123A24` to `#0C2A1A`) and a 54px Share button where the others have 50px.
- critique-rubric.md: "Are primary actions in the thumb zone (bottom half of screen)?" At 320x568 the Share button is below the fold (see section 3).
- craft-floor.md: "Contrast: body and placeholder text ≥4.5:1".
- craft-floor.md: "Unicode glyphs or emoji standing in for an icon system." The flag is an image (`FlagImg`), which is fine.
- colorize.md: "On colored surfaces, derive secondary text from the foreground or surface hue rather than using washed-out generic gray."
- quieter.md: "Never gray on color ... transparency ties contrast to whatever sits behind the text".
- layout.md: "Do long content, empty states, overlays, sticky elements, safe areas, and small touch targets expose structural failures?"
- typeset.md: "Set `text-wrap: balance` on headings and short centered blocks". The name and meta line already have it (`mystery.css:283-284`).

House rules:
- One loud thing a screen, and it is the card: `DailyDone.jsx:508`.
- The finish's own drawing and its measures: `MysteryPlayer.jsx:481-488` ("One green card: the face ... the name, "Position · flag Nation · born YEAR", one white line with only the XP in yellow, the career club by club, and the one Share button.").
- One accent: DESIGN.md:206. No green control on this card; the card itself is green.
- No gradients, flat: DESIGN.md:167, DESIGN.md:250.
- Names never cut: `.mq-fin-name` wraps (`mystery.css:283`), career clubs wrap (`mystery.css:292`). The header name is `.gh-name` with an ellipsis (`app.css:4110`).
- Taps 44: career rows have `min-height:44px` (`mystery.css:290`) but are not tappable.

## 5. What is already wrong from the code alone

Facts only.

Type sizes outside the house set (11 / 13.5 / 16 / 20 / 24) and, where noted, outside DESIGN.md's ramp:
- Player name 32px: `mystery.css:283`. Outside both.
- XP card 17px and 14px, caption 13px, hook line 13px, Back to Home 14px: `dailyDone.css:286-287`, `:191`, `:204`, `ResultFoot.jsx:42`. Outside both.
- "Loading the answer" line 13px inline: `MysteryPlayer.jsx:479`. Outside both.
- The card's own sizes (16 meta, 13.5 result, 16 and 13.5 career) are inside the house set.

Colours outside the tokens in `src/design/tokens.css`:
- Card green `#123A24` to `#0C2A1A` with white stripes at 0.035, ring `rgba(88,204,2,0.22)`: `mystery.css:46-49`. A different green from the shared result card (`#092B1B` / `#0B3421`, `resultCard.css:7`).
- Name `#fff` literal: `mystery.css:283`, `:292`.
- `.mq-face` fill `#1B1E27` and no-photo ring `#2A2E3A`, icon `#8A8E99`: `mystery.css:203-205` (the first and last match token values but are written as literals; `#2A2E3A` is not a token).
- `.mq-fin-res b` amber written as `#FFC107`: `mystery.css:288`.

Dead rule:
- `.mq-fin-res b` (`mystery.css:288`) styles a bold XP figure, but the result line renders plain text with no `<b>` (`MysteryPlayer.jsx:405-407`; the XP moved to the panel's XP card, `MysteryPlayer.jsx:389-391`).

Surfaces:
- The card is a linear gradient with stripes: `mystery.css:48`. The face has a drop shadow `0 10px 30px` and a 4px ring: `mystery.css:281`. DESIGN.md:167 and :250.
- Confetti on a fresh win: `MysteryPlayer.jsx:477`.

Consistency with the other finishes:
- Share button 54px tall, weight 700 (`mystery.css:295`) against 50px, weight 800 on the shared card (`resultCard.css:60`).
- The streak chip shows only the flame and the number at 393 wide here, while Footle and Trail show "Day N streak" at the same width (seen in the captures). The slot is narrower because "Mystery Player" is a longer name in the same header (`dailyDone.css:259`, the 150px container query).

Contrast (computed, worst stop of the card's gradient):
- Meta line white 0.8: 8.0:1. Result line white 0.86: 8.9:1. Career years white 0.62 on black 0.28 over the card: 6.5:1. No-photo shirt white 0.6: 6.2:1. All pass.

Not tappable but drawn like rows:
- Career rows are 44px tall with hairlines (`mystery.css:290-291`), the same rhythm as the tappable list rows under the card.

Large text:
- All sizes are px, so only a page zoom makes text larger. Under zoom 1.3 the header name is cut at 320 and Share leaves the first screen at 393 (measured, section 3).
